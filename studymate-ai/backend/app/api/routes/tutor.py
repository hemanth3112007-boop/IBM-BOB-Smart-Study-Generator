import json, uuid, logging
from fastapi import APIRouter, Request
from pydantic import BaseModel
from app.db.database import db_fetchone, db_fetchall, db_execute, db_insert
from app.services.watsonx_service import watsonx_service
from app.services.document_service import vector_store

router = APIRouter(prefix="/tutor", tags=["tutor"])
logger = logging.getLogger(__name__)


class ChatRequest(BaseModel):
    message: str
    session_id: str = ""


@router.post("/chat")
async def chat(req: ChatRequest, request: Request):
    user_id = request.state.user_id
    session_id = req.session_id or str(uuid.uuid4())

    if not db_fetchone("SELECT id FROM tutor_sessions WHERE session_id=?", (session_id,)):
        db_insert("INSERT INTO tutor_sessions (user_id,session_id,title) VALUES (?,?,?)",
                  (user_id, session_id, req.message[:80]))

    relevant_chunks = vector_store.retrieve_relevant(req.message, user_id, n_results=4)
    context = "\n\n".join(relevant_chunks) if relevant_chunks else ""

    recent = db_fetchall("SELECT role,content FROM tutor_messages WHERE session_id=? ORDER BY created_at DESC LIMIT 10", (session_id,))
    history = "\n".join([f"{m['role'].upper()}: {m['content'][:200]}" for m in reversed(recent)])

    prompt = f"""You are a helpful educational AI tutor. Answer clearly and educationally.
{f'History:{chr(10)}{history}' if history else ''}
Student: {req.message}
Use markdown. For math show step-by-step working. Cite sources when referencing study materials."""

    answer, is_demo = await watsonx_service.generate(prompt, context)
    sources = ["Study materials (semantic search)"] if relevant_chunks and not is_demo else []

    db_insert("INSERT INTO tutor_messages (session_id,role,content) VALUES (?,?,?)", (session_id, "user", req.message))
    db_insert("INSERT INTO tutor_messages (session_id,role,content,sources) VALUES (?,?,?,?)",
              (session_id, "assistant", answer, json.dumps(sources) if sources else None))

    return {"answer": answer, "session_id": session_id, "sources": sources, "is_demo": is_demo}


@router.post("/sessions")
def new_session(request: Request):
    user_id = request.state.user_id
    sid = str(uuid.uuid4())
    db_insert("INSERT INTO tutor_sessions (user_id,session_id) VALUES (?,?)", (user_id, sid))
    return {"session_id": sid}


@router.get("/sessions")
def list_sessions(request: Request):
    user_id = request.state.user_id
    rows = db_fetchall("SELECT session_id,title,created_at FROM tutor_sessions WHERE user_id=? ORDER BY created_at DESC LIMIT 20", (user_id,))
    return {"sessions": list(rows)}


@router.get("/history/{session_id}")
def get_history(session_id: str, request: Request):
    rows = db_fetchall("SELECT id,role,content,sources,created_at FROM tutor_messages WHERE session_id=? ORDER BY created_at ASC", (session_id,))
    return {"messages": [{"id": m["id"], "role": m["role"], "content": m["content"],
                          "sources": json.loads(m["sources"]) if m["sources"] else [],
                          "created_at": m["created_at"]} for m in rows]}
