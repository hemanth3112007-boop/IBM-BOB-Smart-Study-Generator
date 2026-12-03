# STUDYMATE AI 🎓

## Your Autonomous Learning Companion — Powered by IBM watsonx.ai

STUDYMATE AI is a full-stack intelligent educational platform that transforms unorganized study materials into personalized, AI-powered learning experiences.

---

## ✨ Features

| Module | Description |
|--------|-------------|
| 📁 Smart Resource Upload | Upload PDF, DOCX, PPTX, TXT, images — AI extracts, indexes, and summarizes |
| 📝 AI Notes Generator | Generate summaries, key concepts, definitions, formulas, quick revision notes |
| 🃏 Flashcard Generator | Auto-generate Q&A flashcards with spaced repetition tracking |
| 🗺️ Visual Mind Maps | Interactive concept maps from your documents |
| 🏆 Exam Intelligence | Historical question frequency analysis from past papers |
| 📅 Adaptive Study Planner | AI-generated schedules that adapt to your performance |
| 💬 AI Personal Tutor | RAG-based conversational tutor grounded in your study materials |
| 📊 Performance Analytics | Track weak areas, streaks, quiz accuracy, readiness score |

---

## 🛠️ Technology Stack

**AI & Orchestration:**
- IBM watsonx.ai — IBM Granite 13B Instruct (language model)
- IBM watsonx.ai — IBM Slate 125M (embedding model)
- IBM Langflow — Visual AI workflow orchestration
- LangChain IBM — Python integration

**Backend:**
- Python 3.11+ with FastAPI
- SQLAlchemy (async) + SQLite / PostgreSQL
- ChromaDB — Vector database for RAG
- PyPDF2, python-docx, python-pptx — Document processing
- Pytesseract + Pillow — OCR for images

**Frontend:**
- React 18 + Vite
- Tailwind CSS (dark navy/purple theme)
- Recharts — Analytics charts
- Lucide Icons

---

## 🚀 Quick Start

### 1. Clone or extract the project

```bash
cd studymate-ai
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv

# Windows:
venv\Scripts\activate

# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt

# Configure environment
copy .env.example .env
# Edit .env with your IBM credentials (or leave blank for demo mode)

# Start the backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

### 4. Open in browser

```
http://localhost:5173
```

Click **"Try Demo"** for immediate access with sample data and simulated AI outputs.

---

## ⚙️ IBM Credentials Configuration

Edit `backend/.env`:

```env
WATSONX_API_KEY=your-ibm-cloud-api-key
WATSONX_PROJECT_ID=your-watsonx-project-id
WATSONX_URL=https://us-south.ml.cloud.ibm.com
WATSONX_MODEL_ID=ibm/granite-13b-instruct-v2
WATSONX_EMBED_MODEL_ID=ibm/slate-125m-english-rtrvr
```

**Get IBM Cloud API Key:** https://cloud.ibm.com/iam/apikeys

**Get watsonx Project ID:** https://dataplatform.cloud.ibm.com/projects

> ℹ️ Without credentials, the app runs in **Demo Mode** with clearly-labelled simulated AI outputs.

---

## 🤖 IBM Langflow Setup

1. Set up a Langflow instance (self-hosted or IBM Cloud)
2. Import flows from `langflow/flows/`
3. Add to your `.env`:
   ```
   LANGFLOW_URL=https://your-langflow-instance.com
   LANGFLOW_TOKEN=your-langflow-token
   ```
4. See `langflow/LANGFLOW_GUIDE.md` for detailed instructions

---

## 📁 Project Structure

```
studymate-ai/
├── frontend/               # React + Vite frontend
│   ├── src/
│   │   ├── pages/          # All 11 application pages
│   │   ├── components/     # Reusable UI components
│   │   ├── store/          # Zustand state management
│   │   └── utils/          # API client, helpers
│   └── package.json
├── backend/                # FastAPI backend
│   ├── app/
│   │   ├── api/routes/     # All API endpoints
│   │   ├── core/           # Config, security, auth
│   │   ├── db/             # Models, migrations, seed data
│   │   └── services/       # watsonx.ai, document processing
│   ├── requirements.txt
│   └── .env.example
└── langflow/               # IBM Langflow flow definitions
    ├── flows/              # Importable JSON flow files
    └── LANGFLOW_GUIDE.md
```

---

## 🔌 API Documentation

After starting the backend, visit:
- **Interactive Docs:** http://localhost:8000/docs
- **OpenAPI JSON:** http://localhost:8000/openapi.json

### Key Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | User login |
| POST | `/api/auth/register` | Register new user |
| POST | `/api/documents/upload` | Upload study material |
| GET | `/api/documents` | List uploaded documents |
| POST | `/api/notes/generate` | Generate AI study notes |
| POST | `/api/flashcards/generate` | Generate flashcards |
| POST | `/api/mindmap/generate` | Generate mind map |
| POST | `/api/exam/analyze` | Exam intelligence analysis |
| POST | `/api/planner/generate` | Generate study plan |
| POST | `/api/tutor/chat` | Chat with AI tutor |
| GET | `/api/performance/dashboard` | Get analytics dashboard |
| GET | `/api/agents/status` | AI agent status |

---

## 🎓 Demo Account

| Field | Value |
|-------|-------|
| Email | alex@studymate.ai |
| Password | demo123 |
| Or | Click "Try Demo" on the landing page |

---

## ⚠️ Important Notes

1. **AI outputs are for educational purposes only** — always verify critical information
2. **Exam Intelligence shows historical frequency only** — it does NOT predict future exams
3. **Demo mode** uses simulated AI outputs, clearly labelled — not actual IBM watsonx.ai
4. **API keys are never exposed in frontend code** — stored only in backend `.env`

---

## 🔧 OCR Setup (Optional)

For handwritten notes and scanned images:

```bash
# Windows
# Download from: https://github.com/UB-Mannheim/tesseract/wiki
# Set in .env: TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe

# Ubuntu/Debian
sudo apt install tesseract-ocr

# macOS
brew install tesseract
```

---

## 📦 Production Deployment

```bash
# Build frontend
cd frontend && npm run build

# Set production env vars
DATABASE_URL=postgresql+asyncpg://user:pass@host:5432/studymate
SECRET_KEY=<long-random-key>
DEBUG=false

# Run with Gunicorn
pip install gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

---

Built with ❤️ using **IBM watsonx.ai** and **IBM Langflow**
