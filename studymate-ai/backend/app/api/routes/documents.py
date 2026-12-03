import os
import json
import logging
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Request
from app.db.database import db_fetchone, db_fetchall, db_execute, db_insert
from app.core.config import get_settings
from app.services.document_service import document_processor, vector_store

router = APIRouter(prefix="/documents", tags=["documents"])
logger = logging.getLogger(__name__)
settings = get_settings()

ALLOWED_EXTS = {"pdf", "docx", "pptx", "txt", "jpg", "jpeg", "png", "gif"}


@router.post("/upload")
async def upload_document(request: Request, file: UploadFile = File(...), subject: str = Form(default="")):
    user_id = request.state.user_id
    ext = Path(file.filename).suffix.lower().lstrip(".")
    if ext not in ALLOWED_EXTS:
        raise HTTPException(400, "Unsupported file type")
    file_type = "jpg" if ext == "jpeg" else ext

    upload_dir = Path(settings.UPLOAD_DIR) / str(user_id)
    upload_dir.mkdir(parents=True, exist_ok=True)
    stem = Path(file.filename).stem
    file_path = upload_dir / f"{stem}_{user_id}.{file_type}"

    content = await file.read()
    if len(content) > settings.MAX_FILE_SIZE_MB * 1024 * 1024:
        raise HTTPException(400, f"File exceeds {settings.MAX_FILE_SIZE_MB}MB")
    with open(file_path, "wb") as f:
        f.write(content)

    extracted_text = document_processor.extract_text(str(file_path), file_type)
    page_count = document_processor.get_page_count(str(file_path), file_type)

    from app.services.watsonx_service import watsonx_service
    overview_prompt = f"Write a 2-sentence overview of this document:\n{extracted_text[:2000]}"
    overview, _ = await watsonx_service.generate(overview_prompt)
    if not overview or len(overview) > 1000:
        overview = (extracted_text[:300] + "...") if len(extracted_text) > 300 else extracted_text or "No overview available."

    doc_id = db_insert(
        """INSERT INTO documents (user_id,filename,original_filename,file_path,file_type,size_kb,page_count,
           subject,overview,extracted_text,is_processed) VALUES (?,?,?,?,?,?,?,?,?,?,?)""",
        (user_id, file.filename, file.filename, str(file_path), file_type,
         round(len(content) / 1024, 2), page_count, subject or None,
         overview, extracted_text[:50000], 1)
    )
    if extracted_text:
        try:
            chunks = document_processor.chunk_text(extracted_text)
            vector_store.add_document_chunks(doc_id, user_id, chunks, subject)
        except Exception as e:
            logger.warning(f"Vector indexing skipped: {e}")

    doc = db_fetchone("SELECT * FROM documents WHERE id=?", (doc_id,))
    return {"document": _doc_dict(doc), "message": "Document processed successfully"}


@router.get("")
def list_documents(request: Request, subject: str = ""):
    user_id = request.state.user_id
    if subject:
        rows = db_fetchall("SELECT * FROM documents WHERE user_id=? AND subject=? ORDER BY created_at DESC", (user_id, subject))
    else:
        rows = db_fetchall("SELECT * FROM documents WHERE user_id=? ORDER BY created_at DESC", (user_id,))
    return {"documents": [_doc_dict(r) for r in rows]}


@router.get("/subjects")
def list_subjects(request: Request):
    user_id = request.state.user_id
    rows = db_fetchall("SELECT DISTINCT subject FROM documents WHERE user_id=? AND subject IS NOT NULL", (user_id,))
    return {"subjects": [r["subject"] for r in rows]}


@router.get("/{doc_id}")
def get_document(doc_id: int, request: Request):
    user_id = request.state.user_id
    doc = db_fetchone("SELECT * FROM documents WHERE id=? AND user_id=?", (doc_id, user_id))
    if not doc:
        raise HTTPException(404, "Document not found")
    return _doc_dict(doc)


@router.delete("/{doc_id}")
def delete_document(doc_id: int, request: Request):
    user_id = request.state.user_id
    doc = db_fetchone("SELECT * FROM documents WHERE id=? AND user_id=?", (doc_id, user_id))
    if not doc:
        raise HTTPException(404, "Document not found")
    if os.path.exists(doc["file_path"]):
        os.remove(doc["file_path"])
    db_execute("DELETE FROM documents WHERE id=?", (doc_id,))
    return {"message": "Document deleted"}


def _doc_dict(d: dict) -> dict:
    return {
        "id": d["id"], "filename": d["filename"], "original_filename": d["original_filename"],
        "file_type": d["file_type"], "size_kb": d["size_kb"], "page_count": d["page_count"],
        "subject": d["subject"], "topic": d.get("topic"), "overview": d["overview"],
        "is_processed": bool(d["is_processed"]), "created_at": d["created_at"],
    }
