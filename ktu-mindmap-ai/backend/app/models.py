from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from .database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(160), unique=True, index=True, nullable=False)
    password_hash = Column(String(256), nullable=False)
    role = Column(String(20), default="STUDENT", nullable=False)  # STUDENT | ADMIN
    created_at = Column(DateTime(timezone=True), default=utcnow)

    profile = relationship("StudentProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")


class Scheme(Base):
    __tablename__ = "schemes"

    id = Column(Integer, primary_key=True)
    code = Column(String(30), unique=True, nullable=False)  # e.g. KTU_2024, KTU_2019
    name = Column(String(100), nullable=False)
    description = Column(Text, default="")


class Branch(Base):
    __tablename__ = "branches"

    id = Column(Integer, primary_key=True)
    code = Column(String(20), unique=True, nullable=False)  # CSE, ECE, EEE, ME, CE, IT
    name = Column(String(120), nullable=False)


class Semester(Base):
    __tablename__ = "semesters"

    id = Column(Integer, primary_key=True)
    code = Column(String(10), unique=True, nullable=False)  # S1..S8
    title = Column(String(60), nullable=False)


class StudentProfile(Base):
    __tablename__ = "student_profiles"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    university = Column(String(120), default="APJ Abdul Kalam Technological University (KTU)")
    scheme_code = Column(String(30), default="KTU_2024", nullable=False)
    branch_code = Column(String(20), default="IT", nullable=False)
    semester_code = Column(String(10), default="S5", nullable=False)
    selected_subject_ids_json = Column(Text, default="[]")
    onboarding_completed = Column(Boolean, default=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="profile")


class Subject(Base):
    __tablename__ = "subjects"

    id = Column(Integer, primary_key=True, index=True)
    scheme_code = Column(String(30), nullable=False, index=True)
    branch_code = Column(String(20), nullable=False, index=True)
    semester_code = Column(String(10), nullable=False, index=True)
    course_code = Column(String(30), nullable=False)
    title = Column(String(180), nullable=False)
    credits = Column(Integer, default=4)
    category = Column(String(50), default="Core Theory")
    is_sample_data = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    modules = relationship("Module", back_populates="subject", cascade="all, delete-orphan")


class Module(Base):
    __tablename__ = "modules"

    id = Column(Integer, primary_key=True, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    module_number = Column(Integer, nullable=False)
    title = Column(String(180), nullable=False)
    syllabus_summary = Column(Text, default="")
    hours = Column(Integer, default=8)

    subject = relationship("Subject", back_populates="modules")
    topics = relationship("Topic", back_populates="module", cascade="all, delete-orphan")


class Topic(Base):
    __tablename__ = "topics"

    id = Column(Integer, primary_key=True, index=True)
    module_id = Column(Integer, ForeignKey("modules.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    syllabus_keywords = Column(Text, default="")
    order_index = Column(Integer, default=1)
    is_sample_data = Column(Boolean, default=False)

    module = relationship("Module", back_populates="topics")
    notes = relationship("GeneratedNote", back_populates="topic", cascade="all, delete-orphan")
    importance = relationship("ImportanceScore", back_populates="topic", uselist=False, cascade="all, delete-orphan")


class SyllabusDocument(Base):
    __tablename__ = "syllabus_documents"

    id = Column(Integer, primary_key=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    page_count = Column(Integer, default=0)
    processing_status = Column(String(30), default="Pending")  # Pending | Processing | Completed | Failed
    processing_note = Column(Text, default="")
    is_sample_data = Column(Boolean, default=False)
    uploaded_at = Column(DateTime(timezone=True), default=utcnow)


class StudyMaterialPdf(Base):
    __tablename__ = "study_material_pdfs"

    id = Column(Integer, primary_key=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    module_id = Column(Integer, ForeignKey("modules.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(200), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    page_count = Column(Integer, default=0)
    processing_status = Column(String(30), default="Pending")
    processing_note = Column(Text, default="")
    is_sample_data = Column(Boolean, default=False)
    uploaded_at = Column(DateTime(timezone=True), default=utcnow)


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(Integer, primary_key=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    module_id = Column(Integer, ForeignKey("modules.id", ondelete="SET NULL"), nullable=True)
    source_type = Column(String(40), nullable=False)  # SYLLABUS | STUDY_PDF | YOUTUBE | PYQ
    source_id = Column(Integer, nullable=False)
    source_title = Column(String(220), nullable=False)
    citation_ref = Column(String(120), default="")  # e.g. Page 4 or 04:20
    content = Column(Text, nullable=False)


class YoutubeChannel(Base):
    __tablename__ = "youtube_channels"

    id = Column(Integer, primary_key=True)
    name = Column(String(160), nullable=False)
    channel_url = Column(String(400), nullable=False)
    branch_code = Column(String(20), nullable=True)
    description = Column(Text, default="")
    added_at = Column(DateTime(timezone=True), default=utcnow)


class YoutubeVideo(Base):
    __tablename__ = "youtube_videos"

    id = Column(Integer, primary_key=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    module_id = Column(Integer, ForeignKey("modules.id", ondelete="SET NULL"), nullable=True)
    channel_id = Column(Integer, ForeignKey("youtube_channels.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(220), nullable=False)
    video_url = Column(String(400), nullable=False)
    video_id = Column(String(40), default="")
    duration_label = Column(String(40), default="")
    transcript_status = Column(String(40), default="UNAVAILABLE")  # AVAILABLE | UNAVAILABLE | USER_PROVIDED
    transcript_text = Column(Text, default="")
    timestamps_json = Column(Text, default="[]")
    concepts_json = Column(Text, default="[]")
    processing_status = Column(String(30), default="Pending")
    is_sample_data = Column(Boolean, default=False)
    added_at = Column(DateTime(timezone=True), default=utcnow)


class PyqPaper(Base):
    __tablename__ = "pyq_papers"

    id = Column(Integer, primary_key=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    exam_year = Column(Integer, nullable=False)
    exam_session = Column(String(60), default="Regular")
    file_name = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    processing_status = Column(String(30), default="Pending")
    processing_note = Column(Text, default="")
    is_sample_data = Column(Boolean, default=False)
    uploaded_at = Column(DateTime(timezone=True), default=utcnow)


class ExtractedQuestion(Base):
    __tablename__ = "extracted_questions"

    id = Column(Integer, primary_key=True)
    paper_id = Column(Integer, ForeignKey("pyq_papers.id", ondelete="CASCADE"), nullable=False, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    module_id = Column(Integer, ForeignKey("modules.id", ondelete="SET NULL"), nullable=True)
    topic_id = Column(Integer, ForeignKey("topics.id", ondelete="SET NULL"), nullable=True)
    question_text = Column(Text, nullable=False)
    marks = Column(Integer, default=7)
    part_label = Column(String(20), default="Part B")
    repeat_group = Column(String(120), default="")
    exam_year = Column(Integer, nullable=False)


class TopicFrequency(Base):
    __tablename__ = "topic_frequencies"

    id = Column(Integer, primary_key=True)
    topic_id = Column(Integer, ForeignKey("topics.id", ondelete="CASCADE"), unique=True, nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    appearance_count = Column(Integer, default=0)
    total_marks_sum = Column(Integer, default=0)
    years_json = Column(Text, default="[]")
    included_paper_ids_json = Column(Text, default="[]")
    updated_at = Column(DateTime(timezone=True), default=utcnow)


class ImportanceScore(Base):
    __tablename__ = "importance_scores"

    id = Column(Integer, primary_key=True)
    topic_id = Column(Integer, ForeignKey("topics.id", ondelete="CASCADE"), unique=True, nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    score = Column(Float, default=0.0)
    category = Column(String(30), default="Additional")  # Very Important | Important | Additional
    pyq_frequency_score = Column(Float, default=0.0)
    marks_weight_score = Column(Float, default=0.0)
    coverage_score = Column(Float, default=0.0)
    lecture_score = Column(Float, default=0.0)
    reason = Column(Text, default="")
    citations_json = Column(Text, default="[]")
    updated_at = Column(DateTime(timezone=True), default=utcnow)

    topic = relationship("Topic", back_populates="importance")


class GeneratedNote(Base):
    __tablename__ = "generated_notes"
    __table_args__ = (UniqueConstraint("topic_id", "mode", name="uq_topic_mode"),)

    id = Column(Integer, primary_key=True)
    topic_id = Column(Integer, ForeignKey("topics.id", ondelete="CASCADE"), nullable=False, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    mode = Column(String(30), nullable=False)  # QUICK_REVISION | BEGINNER_FRIENDLY | EXAM_READY
    content_json = Column(Text, nullable=False)
    citations_json = Column(Text, default="[]")
    generation_provider = Column(String(60), default="LOCAL_RAG_DEMO")  # OPENAI | GEMINI | LOCAL_RAG_DEMO
    is_published = Column(Boolean, default=True)
    is_sample_data = Column(Boolean, default=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    topic = relationship("Topic", back_populates="notes")


class StudentProgress(Base):
    __tablename__ = "student_progress"
    __table_args__ = (UniqueConstraint("user_id", "module_id", name="uq_user_module"),)

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False)
    module_id = Column(Integer, ForeignKey("modules.id", ondelete="CASCADE"), nullable=False)
    completed = Column(Boolean, default=False)
    last_viewed_at = Column(DateTime(timezone=True), default=utcnow)


class SavedNote(Base):
    __tablename__ = "saved_notes"
    __table_args__ = (UniqueConstraint("user_id", "note_id", name="uq_user_saved_note"),)

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    note_id = Column(Integer, ForeignKey("generated_notes.id", ondelete="CASCADE"), nullable=False)
    saved_at = Column(DateTime(timezone=True), default=utcnow)
