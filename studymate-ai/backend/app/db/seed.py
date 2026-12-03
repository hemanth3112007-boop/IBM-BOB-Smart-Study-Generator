"""Seed the database with a demo user and sample data."""
import json
from datetime import datetime, timedelta
from app.db.database import AsyncSessionLocal
from app.db.models import (
    User, Document, Flashcard, QuizAttempt, TopicPerformance,
    StudyPlan, StudySession, TutorSession
)
from app.core.security import hash_password
from sqlalchemy import select


async def seed_demo_data():
    async with AsyncSessionLocal() as db:
        # Check if demo user already exists
        result = await db.execute(select(User).where(User.email == "alex@studymate.ai"))
        if result.scalar_one_or_none():
            return  # Already seeded

        # Create demo user
        demo_user = User(
            id=1,
            name="Alex Johnson",
            email="alex@studymate.ai",
            hashed_password=hash_password("demo123"),
            exam_target="Final Exams 2025",
            subjects=json.dumps(["Mathematics", "Physics", "Chemistry", "Computer Science"]),
        )
        db.add(demo_user)

        # Sample documents
        docs = [
            Document(id=1, user_id=1, filename="Physics_Thermodynamics.pdf", original_filename="Physics_Thermodynamics.pdf",
                file_path="./uploads/demo/thermodynamics.pdf", file_type="pdf", size_kb=1240, page_count=45,
                subject="Physics", topic="Thermodynamics", is_processed=True,
                overview="Comprehensive coverage of thermodynamics laws, heat engines, entropy, and Carnot cycle with solved examples.",
                created_at=datetime.utcnow() - timedelta(days=3)),
            Document(id=2, user_id=1, filename="Organic_Chemistry_Notes.docx", original_filename="Organic_Chemistry_Notes.docx",
                file_path="./uploads/demo/organic_chem.docx", file_type="docx", size_kb=892, page_count=32,
                subject="Chemistry", topic="Organic Chemistry", is_processed=True,
                overview="Functional groups, reaction mechanisms, isomerism, and named reactions.",
                created_at=datetime.utcnow() - timedelta(days=7)),
            Document(id=3, user_id=1, filename="Integration_Calculus.pdf", original_filename="Integration_Calculus.pdf",
                file_path="./uploads/demo/calculus.pdf", file_type="pdf", size_kb=1560, page_count=58,
                subject="Mathematics", topic="Calculus", is_processed=True,
                overview="Integration techniques, substitution, parts, partial fractions, area and volume applications.",
                created_at=datetime.utcnow() - timedelta(days=14)),
            Document(id=4, user_id=1, filename="Data_Structures_Notes.pdf", original_filename="Data_Structures_Notes.pdf",
                file_path="./uploads/demo/ds.pdf", file_type="pdf", size_kb=2100, page_count=78,
                subject="Computer Science", topic="Data Structures", is_processed=True,
                overview="Arrays, linked lists, trees, graphs, hash tables, sorting algorithms, and complexity analysis.",
                created_at=datetime.utcnow() - timedelta(days=2)),
        ]
        for doc in docs:
            db.add(doc)

        # Sample flashcards
        flashcards = [
            Flashcard(user_id=1, document_id=1, question="State the First Law of Thermodynamics.", answer="Energy cannot be created or destroyed; ΔU = Q – W.", card_type="concept", difficulty="medium", subject="Physics", review_count=3, correct_count=2),
            Flashcard(user_id=1, document_id=1, question="What is entropy?", answer="A measure of disorder or randomness in a system. The Second Law states it always increases in isolated systems.", card_type="definition", difficulty="medium", subject="Physics", review_count=5, correct_count=4),
            Flashcard(user_id=1, document_id=1, question="What is Carnot efficiency?", answer="η = 1 – (T_C / T_H), where T_C and T_H are cold and hot reservoir temperatures in Kelvin.", card_type="formula", difficulty="hard", subject="Physics", review_count=2, correct_count=1),
        ]
        for fc in flashcards:
            db.add(fc)

        # Sample quiz attempts
        attempts = [
            QuizAttempt(user_id=1, subject="Physics", topic="Mechanics", score=80, questions_total=10, questions_correct=8, created_at=datetime.utcnow() - timedelta(days=1)),
            QuizAttempt(user_id=1, subject="Chemistry", topic="Organic Chemistry", score=50, questions_total=8, questions_correct=4, created_at=datetime.utcnow() - timedelta(days=2)),
            QuizAttempt(user_id=1, subject="Mathematics", topic="Integration", score=90, questions_total=12, questions_correct=11, created_at=datetime.utcnow() - timedelta(days=3)),
            QuizAttempt(user_id=1, subject="Computer Science", topic="Sorting", score=94, questions_total=10, questions_correct=9, created_at=datetime.utcnow() - timedelta(days=4)),
        ]
        for a in attempts:
            db.add(a)

        # Topic performance
        topic_perfs = [
            TopicPerformance(user_id=1, subject="Physics", topic="Mechanics", attempts=10, correct=8, accuracy=80.0),
            TopicPerformance(user_id=1, subject="Physics", topic="Thermodynamics", attempts=12, correct=6, accuracy=50.0),
            TopicPerformance(user_id=1, subject="Chemistry", topic="Organic Chemistry", attempts=8, correct=3, accuracy=37.5),
            TopicPerformance(user_id=1, subject="Mathematics", topic="Integration", attempts=15, correct=12, accuracy=80.0),
            TopicPerformance(user_id=1, subject="Computer Science", topic="Data Structures", attempts=10, correct=9, accuracy=90.0),
        ]
        for tp in topic_perfs:
            db.add(tp)

        # Active study plan
        schedule = [
            {"date": datetime.utcnow().isoformat(), "day_label": "Today", "sessions": [
                {"id": 1, "subject": "Physics", "topic": "Thermodynamics — Laws Review", "duration": 90, "priority": "high", "done": False},
                {"id": 2, "subject": "Mathematics", "topic": "Integration Practice", "duration": 60, "priority": "medium", "done": True},
            ]},
            {"date": (datetime.utcnow() + timedelta(days=1)).isoformat(), "day_label": "Tomorrow", "sessions": [
                {"id": 3, "subject": "Chemistry", "topic": "Organic Reactions", "duration": 90, "priority": "high", "done": False},
                {"id": 4, "subject": "Physics", "topic": "Electrostatics", "duration": 60, "priority": "medium", "done": False},
            ]},
        ]
        plan = StudyPlan(
            user_id=1,
            exam_date=datetime.utcnow() + timedelta(days=30),
            daily_hours=4,
            preparation_level="intermediate",
            schedule_data=json.dumps(schedule),
            weekly_hours=json.dumps({"Mathematics": 8, "Physics": 10, "Chemistry": 7, "Computer Science": 5}),
            is_active=True,
        )
        db.add(plan)

        await db.commit()
        print("✅ Demo data seeded successfully")
