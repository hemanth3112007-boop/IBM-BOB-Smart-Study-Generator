import json
from datetime import datetime, timedelta
from fastapi import APIRouter, Request
from pydantic import BaseModel
from app.db.database import db_fetchone, db_fetchall, db_execute, db_insert

router = APIRouter(prefix="/performance", tags=["performance"])


class SubmitQuizRequest(BaseModel):
    subject: str
    topic: str
    score: float
    questions_total: int
    questions_correct: int
    time_taken_minutes: int = 0


@router.get("/dashboard")
def get_dashboard(request: Request):
    user_id = request.state.user_id

    attempts = db_fetchall("SELECT * FROM quiz_attempts WHERE user_id=? ORDER BY created_at DESC", (user_id,))
    topics = db_fetchall("SELECT * FROM topic_performance WHERE user_id=?", (user_id,))
    sessions = db_fetchall("SELECT * FROM study_sessions WHERE user_id=? AND done=1", (user_id,))
    docs = db_fetchall("SELECT id FROM documents WHERE user_id=?", (user_id,))
    fcs = db_fetchall("SELECT id FROM flashcards WHERE user_id=? AND review_count>0", (user_id,))

    total_mins = sum(s["duration_minutes"] for s in sessions)
    avg_acc = round(sum(a["score"] for a in attempts) / len(attempts)) if attempts else 0
    topics_done = len([t for t in topics if t["attempts"] > 0])

    weak = [t["topic"] for t in sorted(topics, key=lambda x: x["accuracy"])[:5] if t["accuracy"] < 60]
    strong = [{"topic": t["topic"], "accuracy": t["accuracy"]}
              for t in sorted(topics, key=lambda x: x["accuracy"], reverse=True)[:3] if t["accuracy"] >= 80]

    subject_map = {}
    for a in attempts:
        s = a.get("subject") or "Other"
        if s not in subject_map:
            subject_map[s] = {"scores": [], "questions": 0, "correct": 0}
        subject_map[s]["scores"].append(a["score"])
        subject_map[s]["questions"] += a["questions_total"]
        subject_map[s]["correct"] += a["questions_correct"]

    subject_perf = [{"subject": s, "score": round(sum(v["scores"]) / len(v["scores"])),
                     "questions": v["questions"], "correct": v["correct"]}
                    for s, v in subject_map.items()]

    weekly = [{"week": f"Week {i+1}", "hours": round(total_mins / 60 / 4, 1), "quizzes": max(1, len(attempts) // 4)} for i in range(4)]
    radar = [{"topic": t["topic"], "score": t["accuracy"]} for t in topics[:8]]
    recent_quizzes = [{"subject": a["subject"], "topic": a["topic"], "score": a["score"],
                       "questions": a["questions_total"], "date": a["created_at"]} for a in attempts[:5]]

    readiness = min(100, max(0, int(avg_acc * 0.6 + (topics_done / max(1, len(topics))) * 40)))

    return {
        "stats": {"total_study_hours": round(total_mins / 60, 1), "topics_completed": topics_done,
                  "quiz_accuracy": avg_acc, "study_streak": 7,
                  "documents_uploaded": len(docs), "flashcards_reviewed": len(fcs)},
        "weekly_progress": [{"day": d, "hours": round(total_mins / 60 / 7, 1)}
                            for d in ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]],
        "subject_performance": subject_perf, "radar": radar,
        "weak_topics": weak, "strong_topics": strong,
        "recent_quizzes": recent_quizzes, "readiness_score": readiness,
        "upcoming_sessions": [], "weekly": weekly,
    }


@router.post("/quiz")
def submit_quiz(req: SubmitQuizRequest, request: Request):
    user_id = request.state.user_id
    db_insert("INSERT INTO quiz_attempts (user_id,subject,topic,score,questions_total,questions_correct,time_taken_minutes) VALUES (?,?,?,?,?,?,?)",
              (user_id, req.subject, req.topic, req.score, req.questions_total, req.questions_correct, req.time_taken_minutes))

    tp = db_fetchone("SELECT * FROM topic_performance WHERE user_id=? AND topic=?", (user_id, req.topic))
    if tp:
        new_att = tp["attempts"] + req.questions_total
        new_cor = tp["correct"] + req.questions_correct
        db_execute("UPDATE topic_performance SET attempts=?,correct=?,accuracy=?,last_attempted=? WHERE id=?",
                   (new_att, new_cor, round(new_cor / new_att * 100, 1), datetime.utcnow().isoformat(), tp["id"]))
    else:
        db_insert("INSERT INTO topic_performance (user_id,subject,topic,attempts,correct,accuracy,last_attempted) VALUES (?,?,?,?,?,?,?)",
                  (user_id, req.subject, req.topic, req.questions_total, req.questions_correct,
                   round(req.questions_correct / max(1, req.questions_total) * 100, 1), datetime.utcnow().isoformat()))
    return {"message": "Quiz recorded", "accuracy": req.score}


@router.get("/topics")
def get_topics(request: Request):
    user_id = request.state.user_id
    rows = db_fetchall("SELECT * FROM topic_performance WHERE user_id=?", (user_id,))
    return {"topics": [{"topic": t["topic"], "subject": t["subject"], "attempts": t["attempts"],
                        "accuracy": t["accuracy"], "correct": t["correct"]} for t in rows]}
