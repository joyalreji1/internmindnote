import json
import re
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from .auth import (
    create_access_token,
    get_current_user,
    get_optional_user,
    hash_password,
    require_admin,
    verify_password,
)
from .config import CORS_ORIGINS, GEMINI_API_KEY, OPENAI_API_KEY, UPLOAD_DIR
from .database import Base, SessionLocal, engine, get_db
from .models import (
    Branch,
    ExtractedQuestion,
    GeneratedNote,
    ImportanceScore,
    Module,
    PyqPaper,
    SavedNote,
    Scheme,
    Semester,
    StudentProfile,
    StudentProgress,
    StudyMaterialPdf,
    Subject,
    SyllabusDocument,
    Topic,
    TopicFrequency,
    User,
    YoutubeChannel,
    YoutubeVideo,
)
from .services.processing_service import (
    fetch_youtube_metadata,
    index_pdf_document,
    parse_and_index_pyq_pdf,
    process_youtube_video,
    recompute_subject_analytics,
)
from .services.rag_service import answer_study_question, generate_topic_note
from .services.seed_service import seed_initial_data


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="KTU MINDMAP AI API",
    version="1.0.0",
    description="Full-stack AI educational platform backend for KTU students.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=4, max_length=160)
    password: str = Field(min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: str
    password: str


class OnboardingRequest(BaseModel):
    scheme_code: str
    branch_code: str
    semester_code: str
    selected_subject_ids: list[int] = []


class NoteGenerateRequest(BaseModel):
    topic_id: int
    mode: str = "BEGINNER_FRIENDLY"
    force_regenerate: bool = False


class ChatRequest(BaseModel):
    subject_id: int
    module_id: int | None = None
    question: str = Field(min_length=2, max_length=1000)


class ProgressToggleRequest(BaseModel):
    completed: bool


class AdminBranchRequest(BaseModel):
    code: str = Field(min_length=2, max_length=20)
    name: str = Field(min_length=2, max_length=120)


class AdminSubjectRequest(BaseModel):
    scheme_code: str
    branch_code: str
    semester_code: str
    course_code: str
    title: str
    credits: int = 4
    category: str = "Core Theory"


class AdminModuleRequest(BaseModel):
    subject_id: int
    module_number: int
    title: str
    syllabus_summary: str = ""
    hours: int = 8


class AdminTopicRequest(BaseModel):
    module_id: int
    title: str
    syllabus_keywords: str = ""


class AdminChannelRequest(BaseModel):
    name: str
    channel_url: str
    branch_code: str | None = None
    description: str = ""


class AdminVideoRequest(BaseModel):
    subject_id: int
    module_id: int | None = None
    channel_id: int | None = None
    title: str = ""
    video_url: str
    duration_label: str = ""
    transcript_text: str = ""


class AdminNoteUpdateRequest(BaseModel):
    is_published: bool | None = None
    content_json: str | None = None


def _safe_filename(name: str) -> str:
    return re.sub(r"[^a-zA-Z0-9._-]", "_", name or "document.pdf")


def _serialize_user(user: User, db: Session) -> dict[str, Any]:
    prof = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role,
        "profile": {
            "university": prof.university if prof else "APJ Abdul Kalam Technological University (KTU)",
            "scheme_code": prof.scheme_code if prof else "KTU_2024",
            "branch_code": prof.branch_code if prof else "IT",
            "semester_code": prof.semester_code if prof else "S5",
            "selected_subject_ids": json.loads(prof.selected_subject_ids_json) if prof else [],
            "onboarding_completed": prof.onboarding_completed if prof else False,
        },
    }


@app.get("/api/health")
def health():
    llm_mode = "OPENAI" if OPENAI_API_KEY else ("GEMINI" if GEMINI_API_KEY else "LOCAL_RAG_DEMO")
    return {"status": "ok", "aiMode": llm_mode}


@app.post("/api/auth/register", status_code=status.HTTP_201_CREATED)
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    email_norm = req.email.strip().lower()
    if db.query(User).filter(User.email == email_norm).first():
        raise HTTPException(status_code=409, detail="Email is already registered.")
    user = User(
        full_name=req.full_name.strip(),
        email=email_norm,
        password_hash=hash_password(req.password),
        role="STUDENT",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    db.add(StudentProfile(user_id=user.id, onboarding_completed=False))
    db.commit()
    token = create_access_token(user)
    return {"access_token": token, "user": _serialize_user(user, db)}


@app.post("/api/auth/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    email_norm = req.email.strip().lower()
    user = db.query(User).filter(User.email == email_norm).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = create_access_token(user)
    return {"access_token": token, "user": _serialize_user(user, db)}


@app.get("/api/auth/me")
def me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _serialize_user(user, db)


@app.get("/api/catalog/options")
def get_catalog_options(
    scheme_code: str | None = None,
    branch_code: str | None = None,
    semester_code: str | None = None,
    db: Session = Depends(get_db),
):
    schemes = db.query(Scheme).all()
    branches = db.query(Branch).all()
    semesters = db.query(Semester).all()

    sub_q = db.query(Subject)
    if scheme_code:
        sub_q = sub_q.filter(Subject.scheme_code == scheme_code)
    if branch_code:
        sub_q = sub_q.filter(Subject.branch_code == branch_code)
    if semester_code:
        sub_q = sub_q.filter(Subject.semester_code == semester_code)

    subjects = sub_q.order_by(Subject.course_code).all()
    return {
        "schemes": [{"code": s.code, "name": s.name, "description": s.description} for s in schemes],
        "branches": [{"code": b.code, "name": b.name} for b in branches],
        "semesters": [{"code": s.code, "title": s.title} for s in semesters],
        "subjects": [
            {
                "id": sub.id,
                "scheme_code": sub.scheme_code,
                "branch_code": sub.branch_code,
                "semester_code": sub.semester_code,
                "course_code": sub.course_code,
                "title": sub.title,
                "credits": sub.credits,
                "category": sub.category,
                "is_sample_data": sub.is_sample_data,
            }
            for sub in subjects
        ],
    }


@app.put("/api/onboarding")
def update_onboarding(
    req: OnboardingRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prof = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if not prof:
        prof = StudentProfile(user_id=user.id)
        db.add(prof)
    prof.scheme_code = req.scheme_code
    prof.branch_code = req.branch_code
    prof.semester_code = req.semester_code
    prof.selected_subject_ids_json = json.dumps(req.selected_subject_ids)
    prof.onboarding_completed = True
    db.commit()
    return _serialize_user(user, db)


@app.get("/api/dashboard")
def get_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    prof = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    scheme = prof.scheme_code if prof else "KTU_2024"
    branch = prof.branch_code if prof else "IT"
    semester = prof.semester_code if prof else "S5"
    selected_ids = json.loads(prof.selected_subject_ids_json) if prof else []

    subjects_q = db.query(Subject).filter(
        Subject.scheme_code == scheme,
        Subject.branch_code == branch,
        Subject.semester_code == semester,
    )
    subjects = subjects_q.all()
    if selected_ids:
        filtered = [s for s in subjects if s.id in selected_ids]
        if filtered:
            subjects = filtered

    subject_ids = [s.id for s in subjects]
    modules = db.query(Module).filter(Module.subject_id.in_(subject_ids)).all() if subject_ids else []
    module_ids = [m.id for m in modules]
    topics = db.query(Topic).filter(Topic.module_id.in_(module_ids)).all() if module_ids else []
    notes = (
        db.query(GeneratedNote)
        .filter(GeneratedNote.subject_id.in_(subject_ids), GeneratedNote.is_published == True)
        .all()
        if subject_ids
        else []
    )
    scores = (
        db.query(ImportanceScore).filter(ImportanceScore.subject_id.in_(subject_ids)).all()
        if subject_ids
        else []
    )
    progress_rows = (
        db.query(StudentProgress)
        .filter(StudentProgress.user_id == user.id, StudentProgress.subject_id.in_(subject_ids))
        .all()
        if subject_ids
        else []
    )
    completed_module_ids = {p.module_id for p in progress_rows if p.completed}

    score_map = {sc.topic_id: sc for sc in scores}
    important_remaining = [
        t
        for t in topics
        if t.module_id not in completed_module_ids
        and score_map.get(t.id)
        and score_map[t.id].category in ("Very Important", "Important")
    ]

    # Exam Heatmap: per module topic breakdown
    heatmap = []
    for mod in sorted(modules, key=lambda x: (x.subject_id, x.module_number)):
        mod_topics = [t for t in topics if t.module_id == mod.id]
        subj = next((s for s in subjects if s.id == mod.subject_id), None)
        heatmap.append(
            {
                "module_id": mod.id,
                "subject_id": mod.subject_id,
                "subject_code": subj.course_code if subj else "",
                "module_number": mod.module_number,
                "module_title": mod.title,
                "completed": mod.id in completed_module_ids,
                "topics": [
                    {
                        "id": t.id,
                        "title": t.title,
                        "category": score_map[t.id].category if t.id in score_map else "Additional",
                        "score": score_map[t.id].score if t.id in score_map else 0,
                    }
                    for t in mod_topics
                ],
            }
        )

    # Smart Exam Preparation Planner: prioritize uncompleted high-importance modules
    planner = []
    priority_modules = sorted(
        [m for m in modules if m.id not in completed_module_ids],
        key=lambda m: max(
            [score_map[t.id].score for t in topics if t.module_id == m.id and t.id in score_map] or [0]
        ),
        reverse=True,
    )
    for idx, mod in enumerate(priority_modules[:5], start=1):
        subj = next((s for s in subjects if s.id == mod.subject_id), None)
        top_topic = max(
            [t for t in topics if t.module_id == mod.id],
            key=lambda t: score_map[t.id].score if t.id in score_map else 0,
            default=None,
        )
        planner.append(
            {
                "slot": f"Block {idx}",
                "subject_code": subj.course_code if subj else "",
                "subject_title": subj.title if subj else "",
                "module_id": mod.id,
                "module_number": mod.module_number,
                "module_title": mod.title,
                "focus_topic": top_topic.title if top_topic else mod.title,
                "estimated_hours": max(2, round(mod.hours / 3)),
            }
        )

    recent_notes = (
        db.query(GeneratedNote)
        .filter(GeneratedNote.subject_id.in_(subject_ids), GeneratedNote.is_published == True)
        .order_by(GeneratedNote.updated_at.desc())
        .limit(5)
        .all()
        if subject_ids
        else []
    )
    topic_lookup = {t.id: t for t in topics}

    total_modules = len(modules)
    completed_count = len(completed_module_ids)
    progress_pct = round((completed_count / total_modules) * 100, 1) if total_modules > 0 else 0.0

    return {
        "profile": _serialize_user(user, db)["profile"],
        "stats": {
            "total_subjects": len(subjects),
            "total_modules": total_modules,
            "notes_generated": len(notes),
            "completed_modules": completed_count,
            "study_progress_percent": progress_pct,
            "important_topics_remaining": len(important_remaining),
        },
        "subjects": [
            {
                "id": s.id,
                "course_code": s.course_code,
                "title": s.title,
                "credits": s.credits,
                "category": s.category,
                "is_sample_data": s.is_sample_data,
                "module_count": len([m for m in modules if m.subject_id == s.id]),
            }
            for s in subjects
        ],
        "heatmap": heatmap,
        "revision_planner": planner,
        "recently_viewed_notes": [
            {
                "id": n.id,
                "topic_id": n.topic_id,
                "subject_id": n.subject_id,
                "topic_title": topic_lookup[n.topic_id].title if n.topic_id in topic_lookup else "Topic",
                "mode": n.mode,
                "provider": n.generation_provider,
                "updated_at": n.updated_at.isoformat() if n.updated_at else "",
            }
            for n in recent_notes
        ],
    }


@app.get("/api/subjects/{subject_id}")
def get_subject_workspace(
    subject_id: int,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    subject = db.query(Subject).filter(Subject.id == subject_id).first()
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found.")

    modules = (
        db.query(Module)
        .filter(Module.subject_id == subject_id)
        .order_by(Module.module_number)
        .all()
    )
    module_ids = [m.id for m in modules]
    topics = (
        db.query(Topic)
        .filter(Topic.module_id.in_(module_ids))
        .order_by(Topic.order_index)
        .all()
        if module_ids
        else []
    )
    notes = (
        db.query(GeneratedNote)
        .filter(GeneratedNote.subject_id == subject_id, GeneratedNote.is_published == True)
        .all()
    )
    scores = db.query(ImportanceScore).filter(ImportanceScore.subject_id == subject_id).all()
    freqs = db.query(TopicFrequency).filter(TopicFrequency.subject_id == subject_id).all()
    videos = db.query(YoutubeVideo).filter(YoutubeVideo.subject_id == subject_id).all()
    papers = db.query(PyqPaper).filter(PyqPaper.subject_id == subject_id).all()
    questions = db.query(ExtractedQuestion).filter(ExtractedQuestion.subject_id == subject_id).all()
    syllabus_docs = db.query(SyllabusDocument).filter(SyllabusDocument.subject_id == subject_id).all()
    study_pdfs = db.query(StudyMaterialPdf).filter(StudyMaterialPdf.subject_id == subject_id).all()

    completed_module_ids: set[int] = set()
    saved_note_ids: set[int] = set()
    if user:
        prog_rows = (
            db.query(StudentProgress)
            .filter(StudentProgress.user_id == user.id, StudentProgress.subject_id == subject_id, StudentProgress.completed == True)
            .all()
        )
        completed_module_ids = {r.module_id for r in prog_rows}
        saved_rows = db.query(SavedNote).filter(SavedNote.user_id == user.id).all()
        saved_note_ids = {s.note_id for s in saved_rows}

    score_map = {s.topic_id: s for s in scores}
    freq_map = {f.topic_id: f for f in freqs}

    return {
        "subject": {
            "id": subject.id,
            "scheme_code": subject.scheme_code,
            "branch_code": subject.branch_code,
            "semester_code": subject.semester_code,
            "course_code": subject.course_code,
            "title": subject.title,
            "credits": subject.credits,
            "category": subject.category,
            "is_sample_data": subject.is_sample_data,
        },
        "modules": [
            {
                "id": m.id,
                "module_number": m.module_number,
                "title": m.title,
                "syllabus_summary": m.syllabus_summary,
                "hours": m.hours,
                "completed": m.id in completed_module_ids,
                "topics": [
                    {
                        "id": t.id,
                        "title": t.title,
                        "syllabus_keywords": t.syllabus_keywords,
                        "importance": {
                            "score": score_map[t.id].score,
                            "category": score_map[t.id].category,
                            "reason": score_map[t.id].reason,
                            "pyq_frequency_score": score_map[t.id].pyq_frequency_score,
                            "marks_weight_score": score_map[t.id].marks_weight_score,
                            "coverage_score": score_map[t.id].coverage_score,
                            "lecture_score": score_map[t.id].lecture_score,
                        }
                        if t.id in score_map
                        else None,
                        "pyq_frequency": {
                            "appearance_count": freq_map[t.id].appearance_count,
                            "total_marks_sum": freq_map[t.id].total_marks_sum,
                            "years": json.loads(freq_map[t.id].years_json),
                        }
                        if t.id in freq_map
                        else {"appearance_count": 0, "total_marks_sum": 0, "years": []},
                        "available_modes": [n.mode for n in notes if n.topic_id == t.id],
                    }
                    for t in topics
                    if t.module_id == m.id
                ],
            }
            for m in modules
        ],
        "notes": [
            {
                "id": n.id,
                "topic_id": n.topic_id,
                "mode": n.mode,
                "content": json.loads(n.content_json),
                "citations": json.loads(n.citations_json),
                "provider": n.generation_provider,
                "saved": n.id in saved_note_ids,
                "is_sample_data": n.is_sample_data,
                "updated_at": n.updated_at.isoformat() if n.updated_at else "",
            }
            for n in notes
        ],
        "youtube_videos": [
            {
                "id": v.id,
                "module_id": v.module_id,
                "title": v.title,
                "video_url": v.video_url,
                "video_id": v.video_id,
                "duration_label": v.duration_label,
                "transcript_status": v.transcript_status,
                "timestamps": json.loads(v.timestamps_json),
                "concepts": json.loads(v.concepts_json),
                "is_sample_data": v.is_sample_data,
            }
            for v in videos
        ],
        "pyq_papers": [
            {
                "id": p.id,
                "title": p.title,
                "exam_year": p.exam_year,
                "exam_session": p.exam_session,
                "processing_status": p.processing_status,
                "is_sample_data": p.is_sample_data,
            }
            for p in papers
        ],
        "questions": [
            {
                "id": q.id,
                "paper_id": q.paper_id,
                "module_id": q.module_id,
                "topic_id": q.topic_id,
                "question_text": q.question_text,
                "marks": q.marks,
                "part_label": q.part_label,
                "repeat_group": q.repeat_group,
                "exam_year": q.exam_year,
            }
            for q in questions
        ],
        "syllabus_documents": [
            {
                "id": d.id,
                "title": d.title,
                "file_name": d.file_name,
                "page_count": d.page_count,
                "processing_status": d.processing_status,
                "is_sample_data": d.is_sample_data,
            }
            for d in syllabus_docs
        ],
        "study_pdfs": [
            {
                "id": d.id,
                "module_id": d.module_id,
                "title": d.title,
                "file_name": d.file_name,
                "page_count": d.page_count,
                "processing_status": d.processing_status,
                "is_sample_data": d.is_sample_data,
            }
            for d in study_pdfs
        ],
    }


@app.post("/api/notes/generate")
def api_generate_note(
    req: NoteGenerateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    topic = db.query(Topic).filter(Topic.id == req.topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found.")
    note = generate_topic_note(db, topic, req.mode, force_regenerate=req.force_regenerate)
    saved = (
        db.query(SavedNote)
        .filter(SavedNote.user_id == user.id, SavedNote.note_id == note.id)
        .first()
        is not None
    )
    return {
        "id": note.id,
        "topic_id": note.topic_id,
        "mode": note.mode,
        "content": json.loads(note.content_json),
        "citations": json.loads(note.citations_json),
        "provider": note.generation_provider,
        "saved": saved,
        "is_sample_data": note.is_sample_data,
        "updated_at": note.updated_at.isoformat() if note.updated_at else "",
    }


@app.post("/api/notes/{note_id}/save")
def save_note(note_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not db.query(GeneratedNote).filter(GeneratedNote.id == note_id).first():
        raise HTTPException(status_code=404, detail="Note not found.")
    existing = db.query(SavedNote).filter(SavedNote.user_id == user.id, SavedNote.note_id == note_id).first()
    if not existing:
        db.add(SavedNote(user_id=user.id, note_id=note_id))
        db.commit()
    return {"saved": True}


@app.delete("/api/notes/{note_id}/save")
def unsave_note(note_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(SavedNote).filter(SavedNote.user_id == user.id, SavedNote.note_id == note_id).delete()
    db.commit()
    return {"saved": False}


@app.get("/api/saved-notes")
def list_saved_notes(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(SavedNote).filter(SavedNote.user_id == user.id).all()
    note_ids = [r.note_id for r in rows]
    notes = db.query(GeneratedNote).filter(GeneratedNote.id.in_(note_ids)).all() if note_ids else []
    topics = {t.id: t for t in db.query(Topic).all()}
    return [
        {
            "id": n.id,
            "topic_id": n.topic_id,
            "subject_id": n.subject_id,
            "topic_title": topics[n.topic_id].title if n.topic_id in topics else "Topic",
            "mode": n.mode,
            "content": json.loads(n.content_json),
            "citations": json.loads(n.citations_json),
            "provider": n.generation_provider,
        }
        for n in notes
    ]


@app.post("/api/modules/{module_id}/progress")
def set_module_progress(
    module_id: int,
    req: ProgressToggleRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    mod = db.query(Module).filter(Module.id == module_id).first()
    if not mod:
        raise HTTPException(status_code=404, detail="Module not found.")
    row = (
        db.query(StudentProgress)
        .filter(StudentProgress.user_id == user.id, StudentProgress.module_id == module_id)
        .first()
    )
    if not row:
        row = StudentProgress(user_id=user.id, subject_id=mod.subject_id, module_id=module_id)
        db.add(row)
    row.completed = req.completed
    row.last_viewed_at = datetime.now(timezone.utc)
    db.commit()
    return {"module_id": module_id, "completed": row.completed}


@app.get("/api/subjects/{subject_id}/pyq-analysis")
def get_pyq_analysis(subject_id: int, db: Session = Depends(get_db)):
    subject = db.query(Subject).filter(Subject.id == subject_id).first()
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found.")

    papers = db.query(PyqPaper).filter(PyqPaper.subject_id == subject_id).all()
    modules = {m.id: m for m in db.query(Module).filter(Module.subject_id == subject_id).all()}
    topics = {t.id: t for t in db.query(Topic).filter(Topic.module_id.in_(list(modules.keys()))).all()} if modules else {}
    freqs = db.query(TopicFrequency).filter(TopicFrequency.subject_id == subject_id).all()
    questions = db.query(ExtractedQuestion).filter(ExtractedQuestion.subject_id == subject_id).all()

    return {
        "disclaimer": (
            "Historical appearance frequency is computed strictly from the question papers listed below. "
            "Past appearance does not guarantee future university examination questions."
        ),
        "included_papers": [
            {
                "id": p.id,
                "title": p.title,
                "exam_year": p.exam_year,
                "exam_session": p.exam_session,
                "is_sample_data": p.is_sample_data,
            }
            for p in sorted(papers, key=lambda x: x.exam_year)
        ],
        "topic_frequencies": sorted(
            [
                {
                    "topic_id": f.topic_id,
                    "topic_title": topics[f.topic_id].title if f.topic_id in topics else "Topic",
                    "module_number": modules[topics[f.topic_id].module_id].module_number
                    if f.topic_id in topics and topics[f.topic_id].module_id in modules
                    else None,
                    "appearance_count": f.appearance_count,
                    "total_marks_sum": f.total_marks_sum,
                    "years": json.loads(f.years_json),
                    "questions": [
                        {
                            "id": q.id,
                            "question_text": q.question_text,
                            "marks": q.marks,
                            "exam_year": q.exam_year,
                        }
                        for q in questions
                        if q.topic_id == f.topic_id
                    ],
                }
                for f in freqs
            ],
            key=lambda x: (x["appearance_count"], x["total_marks_sum"]),
            reverse=True,
        ),
    }


@app.get("/api/subjects/{subject_id}/important-topics")
def get_important_topics(subject_id: int, db: Session = Depends(get_db)):
    modules = {m.id: m for m in db.query(Module).filter(Module.subject_id == subject_id).all()}
    topics = {t.id: t for t in db.query(Topic).filter(Topic.module_id.in_(list(modules.keys()))).all()} if modules else {}
    scores = db.query(ImportanceScore).filter(ImportanceScore.subject_id == subject_id).all()
    freqs = {f.topic_id: f for f in db.query(TopicFrequency).filter(TopicFrequency.subject_id == subject_id).all()}

    return sorted(
        [
            {
                "topic_id": sc.topic_id,
                "topic_title": topics[sc.topic_id].title if sc.topic_id in topics else "Topic",
                "module_id": topics[sc.topic_id].module_id if sc.topic_id in topics else None,
                "module_number": modules[topics[sc.topic_id].module_id].module_number
                if sc.topic_id in topics and topics[sc.topic_id].module_id in modules
                else None,
                "score": sc.score,
                "category": sc.category,
                "pyq_appearances": freqs[sc.topic_id].appearance_count if sc.topic_id in freqs else 0,
                "years": json.loads(freqs[sc.topic_id].years_json) if sc.topic_id in freqs else [],
                "breakdown": {
                    "pyq_frequency": sc.pyq_frequency_score,
                    "marks_distribution": sc.marks_weight_score,
                    "syllabus_material_coverage": sc.coverage_score,
                    "lecture_availability": sc.lecture_score,
                },
                "reason": sc.reason,
                "citations": json.loads(sc.citations_json),
            }
            for sc in scores
        ],
        key=lambda x: x["score"],
        reverse=True,
    )


@app.post("/api/assistant/chat")
def assistant_chat(
    req: ChatRequest,
    _user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not db.query(Subject).filter(Subject.id == req.subject_id).first():
        raise HTTPException(status_code=404, detail="Subject not found.")
    return answer_study_question(db, subject_id=req.subject_id, question=req.question, module_id=req.module_id)


# =============================================================================
# ADMIN CMS ROUTES
# =============================================================================
@app.get("/api/admin/overview")
def admin_overview(_admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    branches = db.query(Branch).all()
    subjects = db.query(Subject).all()
    modules = db.query(Module).all()
    topics = db.query(Topic).all()
    syllabus_docs = db.query(SyllabusDocument).all()
    study_pdfs = db.query(StudyMaterialPdf).all()
    pyqs = db.query(PyqPaper).all()
    channels = db.query(YoutubeChannel).all()
    videos = db.query(YoutubeVideo).all()
    notes = db.query(GeneratedNote).all()

    return {
        "branches": [{"id": b.id, "code": b.code, "name": b.name} for b in branches],
        "subjects": [
            {
                "id": s.id,
                "scheme_code": s.scheme_code,
                "branch_code": s.branch_code,
                "semester_code": s.semester_code,
                "course_code": s.course_code,
                "title": s.title,
                "is_sample_data": s.is_sample_data,
            }
            for s in subjects
        ],
        "modules": [
            {"id": m.id, "subject_id": m.subject_id, "module_number": m.module_number, "title": m.title}
            for m in modules
        ],
        "topics": [
            {"id": t.id, "module_id": t.module_id, "title": t.title, "syllabus_keywords": t.syllabus_keywords}
            for t in topics
        ],
        "documents": [
            *[
                {
                    "id": d.id,
                    "kind": "SYLLABUS",
                    "subject_id": d.subject_id,
                    "title": d.title,
                    "file_name": d.file_name,
                    "status": d.processing_status,
                    "note": d.processing_note,
                }
                for d in syllabus_docs
            ],
            *[
                {
                    "id": d.id,
                    "kind": "STUDY_PDF",
                    "subject_id": d.subject_id,
                    "title": d.title,
                    "file_name": d.file_name,
                    "status": d.processing_status,
                    "note": d.processing_note,
                }
                for d in study_pdfs
            ],
            *[
                {
                    "id": p.id,
                    "kind": "PYQ",
                    "subject_id": p.subject_id,
                    "title": f"{p.title} ({p.exam_year})",
                    "file_name": p.file_name,
                    "status": p.processing_status,
                    "note": p.processing_note,
                }
                for p in pyqs
            ],
        ],
        "channels": [
            {"id": c.id, "name": c.name, "channel_url": c.channel_url, "branch_code": c.branch_code}
            for c in channels
        ],
        "videos": [
            {
                "id": v.id,
                "subject_id": v.subject_id,
                "module_id": v.module_id,
                "title": v.title,
                "video_url": v.video_url,
                "transcript_status": v.transcript_status,
                "status": v.processing_status,
            }
            for v in videos
        ],
        "notes": [
            {
                "id": n.id,
                "topic_id": n.topic_id,
                "subject_id": n.subject_id,
                "mode": n.mode,
                "provider": n.generation_provider,
                "is_published": n.is_published,
            }
            for n in notes
        ],
    }


@app.post("/api/admin/branches", status_code=201)
def admin_add_branch(req: AdminBranchRequest, _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    code_up = req.code.strip().upper()
    if db.query(Branch).filter(Branch.code == code_up).first():
        raise HTTPException(status_code=409, detail="Branch already exists.")
    b = Branch(code=code_up, name=req.name.strip())
    db.add(b)
    db.commit()
    db.refresh(b)
    return {"id": b.id, "code": b.code, "name": b.name}


@app.post("/api/admin/subjects", status_code=201)
def admin_add_subject(req: AdminSubjectRequest, _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    sub = Subject(
        scheme_code=req.scheme_code,
        branch_code=req.branch_code.upper(),
        semester_code=req.semester_code.upper(),
        course_code=req.course_code.strip().upper(),
        title=req.title.strip(),
        credits=req.credits,
        category=req.category,
        is_sample_data=False,
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return {"id": sub.id, "course_code": sub.course_code, "title": sub.title}


@app.post("/api/admin/modules", status_code=201)
def admin_add_module(req: AdminModuleRequest, _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    if not db.query(Subject).filter(Subject.id == req.subject_id).first():
        raise HTTPException(status_code=404, detail="Subject not found.")
    mod = Module(
        subject_id=req.subject_id,
        module_number=req.module_number,
        title=req.title.strip(),
        syllabus_summary=req.syllabus_summary.strip(),
        hours=req.hours,
    )
    db.add(mod)
    db.commit()
    db.refresh(mod)
    return {"id": mod.id, "module_number": mod.module_number, "title": mod.title}


@app.post("/api/admin/topics", status_code=201)
def admin_add_topic(req: AdminTopicRequest, _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    mod = db.query(Module).filter(Module.id == req.module_id).first()
    if not mod:
        raise HTTPException(status_code=404, detail="Module not found.")
    count = db.query(Topic).filter(Topic.module_id == mod.id).count()
    topic = Topic(
        module_id=mod.id,
        title=req.title.strip(),
        syllabus_keywords=req.syllabus_keywords.strip(),
        order_index=count + 1,
        is_sample_data=False,
    )
    db.add(topic)
    db.commit()
    db.refresh(topic)
    recompute_subject_analytics(db, mod.subject_id)
    return {"id": topic.id, "title": topic.title}


@app.post("/api/admin/upload/syllabus", status_code=201)
async def admin_upload_syllabus(
    subject_id: int = Form(...),
    title: str = Form(...),
    file: UploadFile = File(...),
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if not db.query(Subject).filter(Subject.id == subject_id).first():
        raise HTTPException(status_code=404, detail="Subject not found.")
    safe = _safe_filename(file.filename or "syllabus.pdf")
    dest = UPLOAD_DIR / f"syl_{subject_id}_{int(datetime.now(timezone.utc).timestamp())}_{safe}"
    dest.write_bytes(await file.read())

    doc = SyllabusDocument(
        subject_id=subject_id,
        title=title.strip(),
        file_name=safe,
        file_path=str(dest),
        processing_status="Processing",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    status_label, note, page_count = index_pdf_document(
        db, subject_id, None, "SYLLABUS", doc.id, doc.title, dest
    )
    doc.processing_status = status_label
    doc.processing_note = note
    doc.page_count = page_count
    db.commit()
    recompute_subject_analytics(db, subject_id)
    return {"id": doc.id, "status": doc.processing_status, "note": doc.processing_note, "pages": page_count}


@app.post("/api/admin/upload/notes", status_code=201)
async def admin_upload_notes(
    subject_id: int = Form(...),
    title: str = Form(...),
    module_id: int | None = Form(None),
    file: UploadFile = File(...),
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if not db.query(Subject).filter(Subject.id == subject_id).first():
        raise HTTPException(status_code=404, detail="Subject not found.")
    safe = _safe_filename(file.filename or "notes.pdf")
    dest = UPLOAD_DIR / f"notes_{subject_id}_{int(datetime.now(timezone.utc).timestamp())}_{safe}"
    dest.write_bytes(await file.read())

    doc = StudyMaterialPdf(
        subject_id=subject_id,
        module_id=module_id,
        title=title.strip(),
        file_name=safe,
        file_path=str(dest),
        processing_status="Processing",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    status_label, note, page_count = index_pdf_document(
        db, subject_id, module_id, "STUDY_PDF", doc.id, doc.title, dest
    )
    doc.processing_status = status_label
    doc.processing_note = note
    doc.page_count = page_count
    db.commit()
    recompute_subject_analytics(db, subject_id)
    return {"id": doc.id, "status": doc.processing_status, "note": doc.processing_note, "pages": page_count}


@app.post("/api/admin/upload/pyq", status_code=201)
async def admin_upload_pyq(
    subject_id: int = Form(...),
    title: str = Form(...),
    exam_year: int = Form(...),
    exam_session: str = Form("Regular"),
    file: UploadFile = File(...),
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if not db.query(Subject).filter(Subject.id == subject_id).first():
        raise HTTPException(status_code=404, detail="Subject not found.")
    safe = _safe_filename(file.filename or "pyq.pdf")
    dest = UPLOAD_DIR / f"pyq_{subject_id}_{exam_year}_{int(datetime.now(timezone.utc).timestamp())}_{safe}"
    dest.write_bytes(await file.read())

    paper = PyqPaper(
        subject_id=subject_id,
        title=title.strip(),
        exam_year=exam_year,
        exam_session=exam_session.strip(),
        file_name=safe,
        file_path=str(dest),
        processing_status="Processing",
    )
    db.add(paper)
    db.commit()
    db.refresh(paper)

    status_label, note = parse_and_index_pyq_pdf(db, paper, dest)
    return {"id": paper.id, "status": status_label, "note": note}


@app.post("/api/admin/youtube/channels", status_code=201)
def admin_add_channel(req: AdminChannelRequest, _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    ch = YoutubeChannel(
        name=req.name.strip(),
        channel_url=req.channel_url.strip(),
        branch_code=req.branch_code,
        description=req.description.strip(),
    )
    db.add(ch)
    db.commit()
    db.refresh(ch)
    return {"id": ch.id, "name": ch.name}


@app.post("/api/admin/youtube/videos", status_code=201)
def admin_add_video(req: AdminVideoRequest, _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    if not db.query(Subject).filter(Subject.id == req.subject_id).first():
        raise HTTPException(status_code=404, detail="Subject not found.")
    meta = fetch_youtube_metadata(req.video_url)
    final_title = req.title.strip() or meta["title"] or "Uploaded Lecture Video"
    vid = YoutubeVideo(
        subject_id=req.subject_id,
        module_id=req.module_id,
        channel_id=req.channel_id,
        title=final_title,
        video_url=req.video_url.strip(),
        video_id=meta["video_id"],
        duration_label=req.duration_label.strip(),
        transcript_text=req.transcript_text.strip(),
        processing_status="Processing",
    )
    db.add(vid)
    db.commit()
    db.refresh(vid)
    process_youtube_video(db, vid)
    return {
        "id": vid.id,
        "title": vid.title,
        "transcript_status": vid.transcript_status,
        "status": vid.processing_status,
    }


@app.put("/api/admin/notes/{note_id}")
def admin_update_note(
    note_id: int,
    req: AdminNoteUpdateRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    note = db.query(GeneratedNote).filter(GeneratedNote.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found.")
    if req.is_published is not None:
        note.is_published = req.is_published
    if req.content_json is not None:
        note.content_json = req.content_json
    db.commit()
    return {"id": note.id, "is_published": note.is_published}
