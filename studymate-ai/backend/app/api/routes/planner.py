import json
from datetime import datetime, timedelta
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from app.db.database import db_fetchone, db_fetchall, db_execute, db_insert
from app.services.watsonx_service import watsonx_service

router = APIRouter(prefix="/planner", tags=["planner"])


class GeneratePlanRequest(BaseModel):
    subjects: list[str] = []
    exam_date: str = ""
    daily_hours: int = 4
    preparation_level: str = "intermediate"
    difficult_topics: str = ""


class UpdateTaskRequest(BaseModel):
    done: bool


@router.post("/generate")
async def generate_plan(req: GeneratePlanRequest, request: Request):
    user_id = request.state.user_id
    subjects_str = ", ".join(req.subjects) if req.subjects else "all subjects"
    exam_date_str = req.exam_date or (datetime.utcnow() + timedelta(days=30)).strftime("%Y-%m-%d")
    try:
        exam_dt = datetime.strptime(exam_date_str, "%Y-%m-%d")
    except Exception:
        exam_dt = datetime.utcnow() + timedelta(days=30)
    days_left = max(1, (exam_dt - datetime.utcnow()).days)

    prompt = f"""Create a 3-day study schedule for: {subjects_str}. Exam in {days_left} days.
Daily hours: {req.daily_hours}. Level: {req.preparation_level}. Hard topics: {req.difficult_topics or 'none'}.
Return ONLY valid JSON:
{{"schedule":[{{"date":"ISO","day_label":"Today","sessions":[{{"id":1,"subject":"...","topic":"...","duration":90,"priority":"high","done":false}}]}}],"weekly_hours":{{"Subject":8}}}}"""

    content, is_demo = await watsonx_service.generate(prompt)
    schedule_data, weekly_hours = None, {}
    try:
        s, e = content.find("{"), content.rfind("}") + 1
        if s >= 0 and e > s:
            parsed = json.loads(content[s:e])
            schedule_data = parsed.get("schedule", [])
            weekly_hours = parsed.get("weekly_hours", {})
    except Exception:
        pass

    if not schedule_data:
        is_demo = True
        days = ["Today", "Tomorrow", "Day 3"]
        schedule_data = []
        for i, label in enumerate(days):
            dt = (datetime.utcnow() + timedelta(days=i)).isoformat()
            sessions = [{"id": i*10+j+1, "subject": subj, "topic": f"{subj} — Core Review",
                         "duration": max(45, int(req.daily_hours*60/max(1,min(3,len(req.subjects))))),
                         "priority": "high" if req.difficult_topics and subj.lower() in req.difficult_topics.lower() else "medium",
                         "done": False} for j, subj in enumerate(req.subjects[:3])]
            schedule_data.append({"date": dt, "day_label": label, "sessions": sessions})
        weekly_hours = {s: req.daily_hours * 7 // max(1, len(req.subjects)) for s in req.subjects} if req.subjects else {}

    db_execute("UPDATE study_plans SET is_active=0 WHERE user_id=?", (user_id,))
    plan_id = db_insert(
        "INSERT INTO study_plans (user_id,exam_date,subjects,daily_hours,preparation_level,schedule_data,weekly_hours,is_active) VALUES (?,?,?,?,?,?,?,?)",
        (user_id, exam_dt.isoformat(), json.dumps(req.subjects), req.daily_hours, req.preparation_level,
         json.dumps(schedule_data), json.dumps(weekly_hours), 1)
    )
    return {"plan": {"id": plan_id, "exam_date": exam_dt.isoformat(), "created_at": datetime.utcnow().isoformat(),
                     "total_days": days_left, "days_remaining": days_left,
                     "schedule": schedule_data, "weekly_hours": weekly_hours}, "is_demo": is_demo}


@router.get("/active")
def get_active_plan(request: Request):
    user_id = request.state.user_id
    plan = db_fetchone("SELECT * FROM study_plans WHERE user_id=? AND is_active=1 ORDER BY created_at DESC LIMIT 1", (user_id,))
    if not plan:
        return None
    schedule_data = json.loads(plan["schedule_data"]) if plan["schedule_data"] else []
    weekly_hours = json.loads(plan["weekly_hours"]) if plan["weekly_hours"] else {}
    days_left = max(0, (datetime.fromisoformat(plan["exam_date"]) - datetime.utcnow()).days) if plan["exam_date"] else 30
    return {"id": plan["id"], "exam_date": plan["exam_date"], "created_at": plan["created_at"],
            "total_days": days_left, "days_remaining": days_left, "schedule": schedule_data, "weekly_hours": weekly_hours}


@router.put("/tasks/{task_id}")
def update_task(task_id: int, req: UpdateTaskRequest, request: Request):
    user_id = request.state.user_id
    plan = db_fetchone("SELECT * FROM study_plans WHERE user_id=? AND is_active=1", (user_id,))
    if not plan or not plan["schedule_data"]:
        raise HTTPException(404, "No active plan")
    schedule = json.loads(plan["schedule_data"])
    for day in schedule:
        for session in day.get("sessions", []):
            if session.get("id") == task_id:
                session["done"] = req.done
                if req.done:
                    db_insert("INSERT INTO study_sessions (user_id,plan_id,subject,topic,duration_minutes,done,completed_at) VALUES (?,?,?,?,?,?,?)",
                              (user_id, plan["id"], session.get("subject",""), session.get("topic",""),
                               session.get("duration",60), 1, datetime.utcnow().isoformat()))
                break
    db_execute("UPDATE study_plans SET schedule_data=? WHERE id=?", (json.dumps(schedule), plan["id"]))
    return {"message": "Task updated"}
