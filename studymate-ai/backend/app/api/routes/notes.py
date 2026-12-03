from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from app.db.database import db_fetchone, db_fetchall, db_execute, db_insert
from app.services.watsonx_service import watsonx_service

router = APIRouter(prefix="/notes", tags=["notes"])

NOTE_TYPE_PROMPTS = {
    "summary": "Write a comprehensive chapter summary with main topics and key points.",
    "key_concepts": "List the most important concepts. Format as a numbered list with brief explanations.",
    "definitions": "Extract all important terms and definitions as a markdown table.",
    "formulas": "Extract and explain all mathematical formulas with variables and meaning.",
    "examples": "Provide real-world examples and practical applications of the main concepts.",
    "quick_revision": "Create bullet-point quick revision notes with headers for each topic.",
    "beginner": "Explain this content in simple beginner-friendly language using analogies.",
}
DETAIL_MODIFIERS = {
    "short": "Keep the response concise — approximately 200 words.",
    "medium": "Provide a thorough response — approximately 500 words.",
    "detailed": "Provide a comprehensive, detailed response — approximately 1000+ words.",
}


class GenerateNotesRequest(BaseModel):
    document_id: int
    note_type: str = "summary"
    detail_level: str = "medium"
    custom_instructions: str = ""


@router.post("/generate")
async def generate_notes(req: GenerateNotesRequest, request: Request):
    user_id = request.state.user_id
    doc = db_fetchone("SELECT * FROM documents WHERE id=? AND user_id=?", (req.document_id, user_id))
    if not doc:
        raise HTTPException(404, "Document not found")

    note_instruction = NOTE_TYPE_PROMPTS.get(req.note_type, NOTE_TYPE_PROMPTS["summary"])
    detail_instruction = DETAIL_MODIFIERS.get(req.detail_level, DETAIL_MODIFIERS["medium"])
    context = (doc["extracted_text"] or "")[:8000]

    prompt = f"""{note_instruction}\n{detail_instruction}\nDocument: {doc['filename']}\nSubject: {doc.get('subject') or 'General'}\n{req.custom_instructions}\nUse markdown formatting."""
    content, is_demo = await watsonx_service.generate(prompt, context)

    note_id = db_insert(
        "INSERT INTO notes (user_id,document_id,note_type,detail_level,content,document_name,is_demo) VALUES (?,?,?,?,?,?,?)",
        (user_id, doc["id"], req.note_type, req.detail_level, content, doc["filename"], int(is_demo))
    )
    note = db_fetchone("SELECT * FROM notes WHERE id=?", (note_id,))
    return {"note": {"id": note["id"], "type": note["note_type"], "detail_level": note["detail_level"],
                     "content": note["content"], "document_name": note["document_name"],
                     "is_demo": bool(note["is_demo"]), "created_at": note["created_at"]}}


@router.get("")
def list_notes(request: Request):
    user_id = request.state.user_id
    rows = db_fetchall("SELECT * FROM notes WHERE user_id=? ORDER BY created_at DESC", (user_id,))
    return {"notes": [{"id": n["id"], "type": n["note_type"], "detail_level": n["detail_level"],
                       "document_name": n["document_name"], "is_demo": bool(n["is_demo"]),
                       "created_at": n["created_at"]} for n in rows]}


@router.delete("/{note_id}")
def delete_note(note_id: int, request: Request):
    user_id = request.state.user_id
    if not db_fetchone("SELECT id FROM notes WHERE id=? AND user_id=?", (note_id, user_id)):
        raise HTTPException(404, "Note not found")
    db_execute("DELETE FROM notes WHERE id=?", (note_id,))
    return {"message": "Note deleted"}
