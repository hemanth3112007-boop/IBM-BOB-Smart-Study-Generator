import json
from datetime import datetime
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from app.db.database import db_fetchone, db_fetchall, db_execute, db_insert
from app.services.watsonx_service import watsonx_service

router = APIRouter(prefix="/flashcards", tags=["flashcards"])


class GenerateFlashcardsRequest(BaseModel):
    document_id: int
    card_count: int = 15


class ReviewRequest(BaseModel):
    result: str  # correct | wrong


@router.post("/generate")
async def generate_flashcards(req: GenerateFlashcardsRequest, request: Request):
    user_id = request.state.user_id
    doc = db_fetchone("SELECT * FROM documents WHERE id=? AND user_id=?", (req.document_id, user_id))
    if not doc:
        raise HTTPException(404, "Document not found")

    context = (doc["extracted_text"] or "")[:8000]
    prompt = f"""Generate exactly {req.card_count} study flashcards from the document content.
Include a mix of: basic, concept, formula, definition, application types.
Return ONLY a valid JSON array:
[{{"question":"...","answer":"...","type":"concept","difficulty":"medium"}}]"""

    content, is_demo = await watsonx_service.generate(prompt, context)
    try:
        start, end = content.find("["), content.rfind("]") + 1
        cards_data = json.loads(content[start:end]) if start >= 0 and end > start else []
    except Exception:
        cards_data = []

    if not cards_data:
        is_demo = True
        cards_data = [
            {"question": "What is the main topic of this document?", "answer": "Review the document content for the main topic.", "type": "basic", "difficulty": "easy"},
            {"question": "List the key concepts in this material.", "answer": "Review key terms and definitions in your uploaded document.", "type": "concept", "difficulty": "medium"},
        ]

    created = []
    for card in cards_data[:req.card_count]:
        cid = db_insert(
            "INSERT INTO flashcards (user_id,document_id,question,answer,card_type,difficulty,subject) VALUES (?,?,?,?,?,?,?)",
            (user_id, doc["id"], card.get("question",""), card.get("answer",""),
             card.get("type","basic"), card.get("difficulty","medium"), doc.get("subject"))
        )
        created.append(db_fetchone("SELECT * FROM flashcards WHERE id=?", (cid,)))

    return {"flashcards": [_card_dict(c) for c in created], "is_demo": is_demo}


@router.get("")
def list_flashcards(request: Request, subject: str = ""):
    user_id = request.state.user_id
    if subject:
        rows = db_fetchall("SELECT * FROM flashcards WHERE user_id=? AND subject=? ORDER BY created_at DESC", (user_id, subject))
    else:
        rows = db_fetchall("SELECT * FROM flashcards WHERE user_id=? ORDER BY created_at DESC", (user_id,))
    return {"flashcards": [_card_dict(r) for r in rows]}


@router.post("/{card_id}/review")
def review_flashcard(card_id: int, req: ReviewRequest, request: Request):
    user_id = request.state.user_id
    card = db_fetchone("SELECT * FROM flashcards WHERE id=? AND user_id=?", (card_id, user_id))
    if not card:
        raise HTTPException(404, "Flashcard not found")
    new_review = card["review_count"] + 1
    new_correct = card["correct_count"] + (1 if req.result == "correct" else 0)
    db_execute("UPDATE flashcards SET review_count=?,correct_count=?,last_reviewed=? WHERE id=?",
               (new_review, new_correct, datetime.utcnow().isoformat(), card_id))
    return {"message": "Review recorded"}


def _card_dict(c: dict) -> dict:
    return {"id": c["id"], "question": c["question"], "answer": c["answer"],
            "type": c["card_type"], "difficulty": c["difficulty"], "subject": c["subject"],
            "review_count": c["review_count"], "correct_count": c["correct_count"]}
