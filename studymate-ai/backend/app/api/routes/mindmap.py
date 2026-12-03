import json
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from app.db.database import db_fetchone, db_fetchall, db_execute, db_insert
from app.services.watsonx_service import watsonx_service

router = APIRouter(prefix="/mindmap", tags=["mindmap"])


class GenerateMindmapRequest(BaseModel):
    document_id: int


@router.post("/generate")
async def generate_mindmap(req: GenerateMindmapRequest, request: Request):
    user_id = request.state.user_id
    doc = db_fetchone("SELECT * FROM documents WHERE id=? AND user_id=?", (req.document_id, user_id))
    if not doc:
        raise HTTPException(404, "Document not found")

    topic = doc.get("topic") or doc.get("subject") or doc["filename"]
    context = (doc["extracted_text"] or "")[:5000]
    prompt = f"""Generate a mind map for "{topic}". Return ONLY valid JSON:
{{"title":"{topic}","nodes":[{{"id":"root","label":"Main Topic","type":"root","x":400,"y":300}},{{"id":"n1","label":"Subtopic","type":"main","x":200,"y":150}}],"edges":[["root","n1"]]}}
Include 1 root, 4-6 main nodes, 8-12 sub nodes. Spread x:50-750, y:50-550."""

    content, is_demo = await watsonx_service.generate(prompt, context)
    nodes, edges, mm_title = None, None, topic
    try:
        s, e = content.find("{"), content.rfind("}") + 1
        if s >= 0 and e > s:
            parsed = json.loads(content[s:e])
            nodes = parsed.get("nodes", [])
            edges = parsed.get("edges", [])
            mm_title = parsed.get("title", topic)
    except Exception:
        pass

    if not nodes:
        is_demo = True
        nodes = [
            {"id": "root", "label": topic, "type": "root", "x": 400, "y": 300},
            {"id": "n1", "label": "Core Concepts", "type": "main", "x": 200, "y": 150},
            {"id": "n2", "label": "Applications", "type": "main", "x": 600, "y": 150},
            {"id": "n3", "label": "Key Formulas", "type": "main", "x": 200, "y": 450},
            {"id": "n4", "label": "Examples", "type": "main", "x": 600, "y": 450},
            {"id": "n1a", "label": "Principle 1", "type": "sub", "x": 100, "y": 70},
            {"id": "n1b", "label": "Principle 2", "type": "sub", "x": 230, "y": 60},
            {"id": "n2a", "label": "Real-world Use", "type": "sub", "x": 700, "y": 80},
            {"id": "n3a", "label": "Formula A", "type": "sub", "x": 100, "y": 530},
            {"id": "n4a", "label": "Example 1", "type": "sub", "x": 700, "y": 530},
        ]
        edges = [["root","n1"],["root","n2"],["root","n3"],["root","n4"],
                 ["n1","n1a"],["n1","n1b"],["n2","n2a"],["n3","n3a"],["n4","n4a"]]

    mm_id = db_insert(
        "INSERT INTO mindmaps (user_id,document_id,title,nodes,edges) VALUES (?,?,?,?,?)",
        (user_id, doc["id"], mm_title, json.dumps(nodes), json.dumps(edges))
    )
    mm = db_fetchone("SELECT * FROM mindmaps WHERE id=?", (mm_id,))
    return {"mindmap": {"id": mm["id"], "title": mm["title"], "nodes": nodes, "edges": edges,
                        "created_at": mm["created_at"]}, "is_demo": is_demo}


@router.get("")
def list_mindmaps(request: Request):
    user_id = request.state.user_id
    rows = db_fetchall("SELECT * FROM mindmaps WHERE user_id=? ORDER BY created_at DESC", (user_id,))
    return {"mindmaps": [{"id": m["id"], "title": m["title"],
                          "nodes": json.loads(m["nodes"]) if m["nodes"] else [],
                          "edges": json.loads(m["edges"]) if m["edges"] else [],
                          "created_at": m["created_at"]} for m in rows]}
