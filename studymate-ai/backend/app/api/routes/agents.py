from fastapi import APIRouter, Request
from app.core.config import get_settings
from app.services.watsonx_service import watsonx_service

router = APIRouter(prefix="/agents", tags=["agents"])
settings = get_settings()


@router.get("/status")
def agent_status(request: Request):
    watsonx_ok = not settings.demo_mode
    return {
        "demo_mode": settings.demo_mode,
        "agents": [
            {"name": n, "status": "active", "model": settings.WATSONX_MODEL_ID if watsonx_ok else "demo"}
            for n in ["ResourceAnalyzerAgent", "StudyMaterialAgent", "ExamIntelligenceAgent",
                      "StudyPlannerAgent", "PersonalTutorAgent", "PerformanceAgent", "CoordinatorAgent"]
        ],
        "watsonx_configured": watsonx_ok,
        "langflow_configured": bool(settings.LANGFLOW_URL and settings.LANGFLOW_TOKEN),
        "vector_store": "chromadb",
        "embed_model": settings.WATSONX_EMBED_MODEL_ID if watsonx_ok else "demo",
    }


@router.post("/{agent_name}")
async def invoke_agent(agent_name: str, payload: dict, request: Request):
    if settings.LANGFLOW_URL and settings.LANGFLOW_TOKEN:
        try:
            import httpx
            flow_map = {"resource_analyzer": "document-processing", "study_material": "smart-notes",
                        "exam_intelligence": "exam-intelligence", "study_planner": "adaptive-planner",
                        "personal_tutor": "ai-tutor", "performance": "knowledge-gap", "coordinator": "coordinator"}
            flow_id = flow_map.get(agent_name, agent_name)
            async with httpx.AsyncClient(timeout=60) as client:
                res = await client.post(
                    f"{settings.LANGFLOW_URL}/api/v1/run/{flow_id}",
                    headers={"Authorization": f"Bearer {settings.LANGFLOW_TOKEN}"},
                    json={"inputs": payload, "tweaks": {}},
                )
                if res.status_code == 200:
                    return res.json()
        except Exception:
            pass
    prompt = payload.get("prompt", str(payload))
    response, is_demo = await watsonx_service.generate(prompt)
    return {"response": response, "agent": agent_name, "is_demo": is_demo}
