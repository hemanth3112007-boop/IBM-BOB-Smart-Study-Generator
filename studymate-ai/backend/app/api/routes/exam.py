import json
from fastapi import APIRouter, Request
from pydantic import BaseModel
from app.db.database import db_fetchone, db_fetchall, db_execute, db_insert
from app.services.watsonx_service import watsonx_service

router = APIRouter(prefix="/exam", tags=["exam"])

DISCLAIMER = ("This analysis is based on historical question frequency only. It does NOT predict actual future exam content. "
              "Topic frequency is derived from past papers provided and may not represent official exam patterns.")


class AnalyzeRequest(BaseModel):
    exam_name: str = "Exam"
    document_ids: list[int] = []


@router.post("/analyze")
async def analyze_exam(req: AnalyzeRequest, request: Request):
    user_id = request.state.user_id
    combined_text = ""
    if req.document_ids:
        for doc_id in req.document_ids:
            doc = db_fetchone("SELECT extracted_text FROM documents WHERE id=? AND user_id=?", (doc_id, user_id))
            if doc and doc["extracted_text"]:
                combined_text += doc["extracted_text"][:3000] + "\n\n"

    prompt = f"""Analyze exam papers and return topic frequency JSON:
{{
  "topic_frequencies":[{{"topic":"...","frequency":15,"years_appeared":[2021,2022],"rank":1,"avg_marks":10}}],
  "total_questions_analyzed":100,"years_analyzed":4,"syllabus_coverage":85,
  "sample_questions":[{{"topic":"...","question":"...","marks":5,"type":"numerical"}}]
}}
Content: {combined_text[:5000] or '[No content — generating example]'}
Output ONLY valid JSON."""

    content, is_demo = await watsonx_service.generate(prompt)
    data = None
    try:
        s, e = content.find("{"), content.rfind("}") + 1
        if s >= 0 and e > s:
            data = json.loads(content[s:e])
    except Exception:
        pass

    if not data:
        is_demo = True
        data = {"topic_frequencies": [
            {"topic": "Core Concepts", "frequency": 15, "years_appeared": [2021,2022,2023,2024], "rank": 1, "avg_marks": 10},
            {"topic": "Applied Problems", "frequency": 12, "years_appeared": [2021,2022,2024], "rank": 2, "avg_marks": 8},
            {"topic": "Theory", "frequency": 10, "years_appeared": [2020,2022,2023], "rank": 3, "avg_marks": 6},
        ], "total_questions_analyzed": 80, "years_analyzed": 4, "syllabus_coverage": 75,
            "sample_questions": [{"topic": "Core Concepts", "question": "Explain the fundamental principles.", "marks": 10, "type": "theory"}]}

    aid = db_insert(
        "INSERT INTO exam_analyses (user_id,exam_name,topic_frequencies,sample_questions,syllabus_coverage,total_questions_analyzed,years_analyzed,disclaimer) VALUES (?,?,?,?,?,?,?,?)",
        (user_id, req.exam_name, json.dumps(data.get("topic_frequencies",[])),
         json.dumps(data.get("sample_questions",[])), data.get("syllabus_coverage"),
         data.get("total_questions_analyzed"), data.get("years_analyzed"), DISCLAIMER)
    )
    a = db_fetchone("SELECT * FROM exam_analyses WHERE id=?", (aid,))
    return {"analysis": _analysis_dict(a), "is_demo": is_demo}


@router.get("/analyses")
def list_analyses(request: Request):
    user_id = request.state.user_id
    rows = db_fetchall("SELECT * FROM exam_analyses WHERE user_id=? ORDER BY created_at DESC", (user_id,))
    return {"analyses": [_analysis_dict(a) for a in rows]}


def _analysis_dict(a: dict) -> dict:
    return {"id": a["id"], "exam_name": a["exam_name"], "analyzed_at": a["created_at"],
            "topic_frequencies": json.loads(a["topic_frequencies"]) if a["topic_frequencies"] else [],
            "sample_questions": json.loads(a["sample_questions"]) if a["sample_questions"] else [],
            "syllabus_coverage": a["syllabus_coverage"], "total_questions_analyzed": a["total_questions_analyzed"],
            "years_analyzed": a["years_analyzed"], "disclaimer": DISCLAIMER}
