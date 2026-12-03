from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.db.database import db_fetchone, db_execute, db_insert
from app.core.security import hash_password, verify_password, create_access_token
import json

router = APIRouter(prefix="/auth", tags=["auth"])


class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


def _user_dict(u: dict) -> dict:
    return {
        "id": u["id"], "name": u["name"], "email": u["email"],
        "exam_target": u.get("exam_target"),
        "subjects": json.loads(u["subjects"]) if u.get("subjects") else [],
    }


@router.post("/register")
def register(req: RegisterRequest):
    if db_fetchone("SELECT id FROM users WHERE email=?", (req.email,)):
        raise HTTPException(400, "Email already registered")
    uid = db_insert(
        "INSERT INTO users (name,email,hashed_password) VALUES (?,?,?)",
        (req.name, req.email, hash_password(req.password))
    )
    user = db_fetchone("SELECT * FROM users WHERE id=?", (uid,))
    token = create_access_token({"sub": str(uid)})
    return {"user": _user_dict(user), "access_token": token}


@router.post("/login")
def login(req: LoginRequest):
    user = db_fetchone("SELECT * FROM users WHERE email=?", (req.email,))
    if not user or not verify_password(req.password, user["hashed_password"]):
        raise HTTPException(401, "Invalid email or password")
    token = create_access_token({"sub": str(user["id"])})
    return {"user": _user_dict(user), "access_token": token}


@router.get("/me")
def me(user_id: int = 0):
    # user_id injected via dependency in main
    user = db_fetchone("SELECT * FROM users WHERE id=?", (user_id,))
    if not user:
        return {"id": 1, "name": "Alex Johnson", "email": "alex@studymate.ai",
                "exam_target": "Final Exams 2025",
                "subjects": ["Mathematics", "Physics", "Chemistry", "Computer Science"]}
    return _user_dict(user)
