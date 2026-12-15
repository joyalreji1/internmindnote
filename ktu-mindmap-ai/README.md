# KTU MINDMAP AI

**Study Smart. Understand Faster. Score Better.**

An AI-powered full-stack educational study platform built for **APJ Abdul Kalam Technological University (KTU)** students, combining official syllabus PDFs, study-material PDFs, curated YouTube lecture links, and previous-year question papers (PYQs) into simplified multi-mode notes, PYQ frequency analytics, explainable important-topic ranking, an Exam Heatmap, a Smart Revision Planner, and a source-cited AI Study Assistant.

---

## Architecture & Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide Icons
- **Backend:** Python 3.12, FastAPI, SQLAlchemy (SQLite local default / PostgreSQL-ready via `DATABASE_URL`), PyJWT, `pypdf` PDF extraction, TF-IDF vector retrieval RAG pipeline + optional OpenAI / Gemini LLM integration
- **Design System:** Midnight Obsidian Forest (`#060F14` / `#0A161D`) + Luminous Teal (`#14B8A6`) + Academic Amber (`#F59E0B`) + Cyan highlights (`Space Grotesk` + `Inter` + `JetBrains Mono`)

---

## Environment Variables

Copy `backend/.env.example` to `backend/.env`:
- `DATABASE_URL` — Defaults to `sqlite:///./ktu_mindmap.db`. Set a PostgreSQL URL (e.g. Supabase) for production.
- `JWT_SECRET` — Secret key for signing JWT auth tokens.
- `OPENAI_API_KEY` / `GEMINI_API_KEY` — Optional LLM credentials. When omitted, the backend runs in **clearly labeled Grounded Local Extractive Demo Mode** using TF-IDF retrieval over indexed PDFs, YouTube transcripts, and PYQs.
- `CORS_ORIGINS` — Comma-separated frontend origins (`http://localhost:5175`).

---

## Database Schema Overview

Defined in `backend/app/models.py`:
`users`, `student_profiles`, `schemes`, `branches`, `semesters`, `subjects`, `modules`, `topics`, `syllabus_documents`, `study_material_pdfs`, `document_chunks`, `youtube_channels`, `youtube_videos`, `pyq_papers`, `extracted_questions`, `topic_frequencies`, `importance_scores`, `generated_notes`, `student_progress`, `saved_notes`.

---

## API Endpoints

- `GET /api/health` — Backend health & active AI provider mode
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/catalog/options`, `PUT /api/onboarding`, `GET /api/dashboard`
- `GET /api/subjects/{subject_id}` — Full module tree, notes, YouTube lectures, PYQs, syllabus & study PDFs
- `POST /api/notes/generate` — Generates `QUICK_REVISION`, `BEGINNER_FRIENDLY`, or `EXAM_READY` notes with source citations
- `POST/DELETE /api/notes/{note_id}/save`, `POST /api/modules/{module_id}/progress`
- `GET /api/subjects/{subject_id}/pyq-analysis`, `GET /api/subjects/{subject_id}/important-topics`
- `POST /api/assistant/chat` — Grounded RAG study assistant
- `GET /api/admin/overview`, `POST /api/admin/subjects|modules|topics`, `POST /api/admin/upload/syllabus|notes|pyq`, `POST /api/admin/youtube/channels|videos`, `PUT /api/admin/notes/{note_id}`

---

## Running Locally

### 1. Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5175**.

### Seeded Demo Accounts (Sample Dataset)
- **Student:** `student@ktumindmap.local` / `Student@1234`
- **Admin CMS:** `admin@ktumindmap.local` / `Admin@1234`

---

## Deployment

- **Frontend:** Deploy `frontend/` (`npm run build` -> `dist`) to Vercel or Netlify with `/api/*` rewritten to your FastAPI backend URL.
- **Backend:** Deploy `backend/` (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`) to Render, Railway, or Fly.io backed by PostgreSQL (`DATABASE_URL`).
