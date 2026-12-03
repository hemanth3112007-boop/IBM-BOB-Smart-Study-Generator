import logging
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.core.config import get_settings
from app.core.security import decode_token
from app.db.database import init_db
from app.api.routes import auth, documents, notes, flashcards, tutor, performance, planner, exam, mindmap, agents

logging.basicConfig(level=logging.INFO, format="%(levelname)s — %(name)s — %(message)s")
logger = logging.getLogger(__name__)
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(f"Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    logger.info(f"Demo mode: {settings.demo_mode}")
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    os.makedirs(settings.CHROMA_PERSIST_DIR, exist_ok=True)
    init_db()
    logger.info("Database ready")
    yield
    logger.info("Shutting down")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="STUDYMATE AI — Autonomous Learning Platform powered by IBM watsonx.ai",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Auth middleware — extracts user_id from JWT and sets request.state.user_id
@app.middleware("http")
async def auth_middleware(request: Request, call_next):
    # Public paths that don't need auth
    public = {"/api/auth/login", "/api/auth/register", "/api/health", "/docs", "/openapi.json", "/redoc"}
    if request.url.path in public or request.method == "OPTIONS":
        return await call_next(request)

    auth_header = request.headers.get("Authorization", "")
    demo_header = request.headers.get("X-Demo-Mode", "")

    if auth_header == "Bearer demo-token" or demo_header == "true":
        request.state.user_id = 1  # demo user
        return await call_next(request)

    if auth_header.startswith("Bearer "):
        token = auth_header[7:]
        payload = decode_token(token)
        if payload and "sub" in payload:
            request.state.user_id = int(payload["sub"])
            return await call_next(request)

    return JSONResponse({"detail": "Not authenticated"}, status_code=401)


# API Routes
app.include_router(auth.router, prefix="/api")
app.include_router(documents.router, prefix="/api")
app.include_router(notes.router, prefix="/api")
app.include_router(flashcards.router, prefix="/api")
app.include_router(tutor.router, prefix="/api")
app.include_router(performance.router, prefix="/api")
app.include_router(planner.router, prefix="/api")
app.include_router(exam.router, prefix="/api")
app.include_router(mindmap.router, prefix="/api")
app.include_router(agents.router, prefix="/api")


@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "demo_mode": settings.demo_mode,
        "watsonx_model": settings.WATSONX_MODEL_ID,
    }
