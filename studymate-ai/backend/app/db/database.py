"""
Lightweight database layer using Python's built-in sqlite3.
No SQLAlchemy / compiled extensions required.
"""
import sqlite3
import os
import json
import threading
from pathlib import Path
from app.core.config import get_settings

settings = get_settings()
_local = threading.local()

DB_PATH = settings.DATABASE_URL.replace("sqlite+aiosqlite:///", "").replace("sqlite:///", "")


def get_conn() -> sqlite3.Connection:
    """Return a thread-local SQLite connection with row_factory."""
    if not hasattr(_local, "conn") or _local.conn is None:
        Path(DB_PATH).parent.mkdir(parents=True, exist_ok=True)
        _local.conn = sqlite3.connect(DB_PATH, check_same_thread=False)
        _local.conn.row_factory = sqlite3.Row
        _local.conn.execute("PRAGMA journal_mode=WAL")
        _local.conn.execute("PRAGMA foreign_keys=ON")
    return _local.conn


def db_execute(sql: str, params=()) -> sqlite3.Cursor:
    conn = get_conn()
    cur = conn.execute(sql, params)
    conn.commit()
    return cur


def db_fetchall(sql: str, params=()) -> list[dict]:
    cur = get_conn().execute(sql, params)
    rows = cur.fetchall()
    return [dict(r) for r in rows]


def db_fetchone(sql: str, params=()) -> dict | None:
    cur = get_conn().execute(sql, params)
    row = cur.fetchone()
    return dict(row) if row else None


def db_insert(sql: str, params=()) -> int:
    conn = get_conn()
    cur = conn.execute(sql, params)
    conn.commit()
    return cur.lastrowid


DDL = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    hashed_password TEXT NOT NULL,
    exam_target TEXT,
    subjects TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    is_active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    filename TEXT NOT NULL,
    original_filename TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_type TEXT NOT NULL,
    size_kb REAL,
    page_count INTEGER,
    subject TEXT,
    topic TEXT,
    overview TEXT,
    extracted_text TEXT,
    is_processed INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    document_id INTEGER,
    note_type TEXT NOT NULL,
    detail_level TEXT NOT NULL,
    content TEXT NOT NULL,
    document_name TEXT,
    is_demo INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS flashcards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    document_id INTEGER,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    card_type TEXT DEFAULT 'basic',
    difficulty TEXT DEFAULT 'medium',
    subject TEXT,
    review_count INTEGER DEFAULT 0,
    correct_count INTEGER DEFAULT 0,
    last_reviewed TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mindmaps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    document_id INTEGER,
    title TEXT NOT NULL,
    nodes TEXT,
    edges TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    subject TEXT,
    topic TEXT NOT NULL,
    score REAL NOT NULL,
    questions_total INTEGER NOT NULL,
    questions_correct INTEGER NOT NULL,
    time_taken_minutes INTEGER,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS study_plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    exam_date TEXT,
    subjects TEXT,
    daily_hours INTEGER DEFAULT 4,
    preparation_level TEXT DEFAULT 'intermediate',
    schedule_data TEXT,
    weekly_hours TEXT,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS study_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    plan_id INTEGER,
    subject TEXT NOT NULL,
    topic TEXT NOT NULL,
    duration_minutes INTEGER NOT NULL,
    done INTEGER DEFAULT 0,
    priority TEXT DEFAULT 'medium',
    scheduled_at TEXT,
    completed_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS topic_performance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    subject TEXT NOT NULL,
    topic TEXT NOT NULL,
    attempts INTEGER DEFAULT 0,
    correct INTEGER DEFAULT 0,
    accuracy REAL DEFAULT 0.0,
    last_attempted TEXT,
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tutor_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    session_id TEXT UNIQUE NOT NULL,
    title TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tutor_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    sources TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS exam_analyses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    exam_name TEXT NOT NULL,
    topic_frequencies TEXT,
    sample_questions TEXT,
    syllabus_coverage REAL,
    total_questions_analyzed INTEGER,
    years_analyzed INTEGER,
    disclaimer TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agent_activity (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    agent_name TEXT NOT NULL,
    action TEXT,
    input_summary TEXT,
    output_summary TEXT,
    duration_ms INTEGER,
    is_demo INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
);
"""


def init_db():
    """Create all tables and seed demo data."""
    for statement in DDL.strip().split(";"):
        s = statement.strip()
        if s:
            db_execute(s)
    _seed_demo()


def _seed_demo():
    """Insert demo user and sample data if not already present."""
    existing = db_fetchone("SELECT id FROM users WHERE email = ?", ("alex@studymate.ai",))
    if existing:
        return

    from app.core.security import hash_password
    from datetime import datetime, timedelta

    # Demo user
    db_execute(
        "INSERT INTO users (name, email, hashed_password, exam_target, subjects) VALUES (?,?,?,?,?)",
        ("Alex Johnson", "alex@studymate.ai", hash_password("demo123"),
         "Final Exams 2025", json.dumps(["Mathematics", "Physics", "Chemistry", "Computer Science"]))
    )
    uid = db_fetchone("SELECT id FROM users WHERE email=?", ("alex@studymate.ai",))["id"]

    now = datetime.utcnow()

    # Documents
    docs = [
        (uid, "Physics_Thermodynamics.pdf", "Physics_Thermodynamics.pdf", "./uploads/demo/thermo.pdf", "pdf", 1240, 45, "Physics", "Thermodynamics",
         "Comprehensive coverage of thermodynamics laws, heat engines, entropy, and Carnot cycle with solved examples.", "", 1,
         (now - timedelta(days=3)).isoformat()),
        (uid, "Organic_Chemistry_Notes.docx", "Organic_Chemistry_Notes.docx", "./uploads/demo/organic.docx", "docx", 892, 32, "Chemistry", "Organic Chemistry",
         "Functional groups, reaction mechanisms, isomerism, and named reactions.", "", 1,
         (now - timedelta(days=7)).isoformat()),
        (uid, "Integration_Calculus.pdf", "Integration_Calculus.pdf", "./uploads/demo/calculus.pdf", "pdf", 1560, 58, "Mathematics", "Calculus",
         "Integration techniques, substitution, parts, partial fractions, area and volume applications.", "", 1,
         (now - timedelta(days=14)).isoformat()),
        (uid, "Data_Structures_Notes.pdf", "Data_Structures_Notes.pdf", "./uploads/demo/ds.pdf", "pdf", 2100, 78, "Computer Science", "Data Structures",
         "Arrays, linked lists, trees, graphs, hash tables, sorting algorithms, complexity analysis.", "", 1,
         (now - timedelta(days=2)).isoformat()),
    ]
    for d in docs:
        db_execute("INSERT INTO documents (user_id,filename,original_filename,file_path,file_type,size_kb,page_count,subject,topic,overview,extracted_text,is_processed,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)", d)

    # Flashcards
    cards = [
        (uid, 1, "State the First Law of Thermodynamics.", "Energy cannot be created or destroyed; ΔU = Q – W.", "concept", "medium", "Physics", 3, 2),
        (uid, 1, "What is entropy?", "A measure of disorder in a system. The Second Law states it always increases in isolated systems.", "definition", "medium", "Physics", 5, 4),
        (uid, 1, "What is Carnot efficiency?", "η = 1 – (T_C / T_H), where temperatures are in Kelvin.", "formula", "hard", "Physics", 2, 1),
    ]
    for c in cards:
        db_execute("INSERT INTO flashcards (user_id,document_id,question,answer,card_type,difficulty,subject,review_count,correct_count) VALUES (?,?,?,?,?,?,?,?,?)", c)

    # Quiz attempts
    attempts = [
        (uid, "Physics", "Mechanics", 80, 10, 8, (now - timedelta(days=1)).isoformat()),
        (uid, "Chemistry", "Organic Chemistry", 50, 8, 4, (now - timedelta(days=2)).isoformat()),
        (uid, "Mathematics", "Integration", 90, 12, 11, (now - timedelta(days=3)).isoformat()),
        (uid, "Computer Science", "Sorting", 94, 10, 9, (now - timedelta(days=4)).isoformat()),
    ]
    for a in attempts:
        db_execute("INSERT INTO quiz_attempts (user_id,subject,topic,score,questions_total,questions_correct,created_at) VALUES (?,?,?,?,?,?,?)", a)

    # Topic performance
    tps = [
        (uid, "Physics", "Mechanics", 10, 8, 80.0),
        (uid, "Physics", "Thermodynamics", 12, 6, 50.0),
        (uid, "Chemistry", "Organic Chemistry", 8, 3, 37.5),
        (uid, "Mathematics", "Integration", 15, 12, 80.0),
        (uid, "Computer Science", "Data Structures", 10, 9, 90.0),
    ]
    for t in tps:
        db_execute("INSERT INTO topic_performance (user_id,subject,topic,attempts,correct,accuracy) VALUES (?,?,?,?,?,?)", t)

    # Active study plan
    schedule = [
        {"date": now.isoformat(), "day_label": "Today", "sessions": [
            {"id": 1, "subject": "Physics", "topic": "Thermodynamics — Laws Review", "duration": 90, "priority": "high", "done": False},
            {"id": 2, "subject": "Mathematics", "topic": "Integration Practice", "duration": 60, "priority": "medium", "done": True},
        ]},
        {"date": (now + timedelta(days=1)).isoformat(), "day_label": "Tomorrow", "sessions": [
            {"id": 3, "subject": "Chemistry", "topic": "Organic Reactions", "duration": 90, "priority": "high", "done": False},
            {"id": 4, "subject": "Physics", "topic": "Electrostatics", "duration": 60, "priority": "medium", "done": False},
        ]},
        {"date": (now + timedelta(days=2)).isoformat(), "day_label": "Day 3", "sessions": [
            {"id": 5, "subject": "Mathematics", "topic": "Differential Equations", "duration": 120, "priority": "high", "done": False},
            {"id": 6, "subject": "Chemistry", "topic": "Thermochemistry", "duration": 60, "priority": "medium", "done": False},
        ]},
    ]
    db_execute(
        "INSERT INTO study_plans (user_id,exam_date,subjects,daily_hours,preparation_level,schedule_data,weekly_hours,is_active) VALUES (?,?,?,?,?,?,?,?)",
        (uid, (now + timedelta(days=30)).isoformat(),
         json.dumps(["Mathematics", "Physics", "Chemistry", "Computer Science"]),
         4, "intermediate", json.dumps(schedule),
         json.dumps({"Mathematics": 8, "Physics": 10, "Chemistry": 7, "Computer Science": 5}), 1)
    )
    print("Demo data seeded OK")
