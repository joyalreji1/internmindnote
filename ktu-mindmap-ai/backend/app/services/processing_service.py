import json
import re
from pathlib import Path
from urllib.parse import parse_qs, urlparse
import httpx
from pypdf import PdfReader
from sqlalchemy.orm import Session
from ..models import (
    DocumentChunk,
    ExtractedQuestion,
    ImportanceScore,
    Module,
    PyqPaper,
    StudyMaterialPdf,
    SyllabusDocument,
    Topic,
    TopicFrequency,
    YoutubeVideo,
)


def extract_pdf_pages(file_path: Path) -> tuple[list[tuple[int, str]], str]:
    try:
        reader = PdfReader(str(file_path))
        pages: list[tuple[int, str]] = []
        for idx, page in enumerate(reader.pages, start=1):
            text = (page.extract_text() or "").strip()
            if text:
                pages.append((idx, re.sub(r"\s+", " ", text)))
        if not pages:
            return [], (
                "No extractable text layer found in PDF (likely scanned image PDF). "
                "OCR pipeline is required for scanned documents."
            )
        return pages, f"Extracted text from {len(pages)} of {len(reader.pages)} page(s)."
    except Exception as exc:
        return [], f"PDF extraction error: {exc}"


def index_pdf_document(
    db: Session,
    subject_id: int,
    module_id: int | None,
    source_type: str,
    source_id: int,
    source_title: str,
    file_path: Path,
) -> tuple[str, str, int]:
    pages, note = extract_pdf_pages(file_path)
    if not pages:
        return "Failed", note, 0

    db.query(DocumentChunk).filter(
        DocumentChunk.source_type == source_type,
        DocumentChunk.source_id == source_id,
    ).delete()

    for page_num, text in pages:
        # Split long page text into 850-character overlapping chunks
        step = 750
        for start in range(0, len(text), step):
            snippet = text[start : start + 900].strip()
            if not snippet:
                continue
            db.add(
                DocumentChunk(
                    subject_id=subject_id,
                    module_id=module_id,
                    source_type=source_type,
                    source_id=source_id,
                    source_title=source_title,
                    citation_ref=f"Page {page_num}",
                    content=snippet,
                )
            )
    db.commit()
    return "Completed", note, len(pages)


def parse_and_index_pyq_pdf(db: Session, paper: PyqPaper, file_path: Path) -> tuple[str, str]:
    pages, note = extract_pdf_pages(file_path)
    if not pages:
        paper.processing_status = "Failed"
        paper.processing_note = note
        db.commit()
        return "Failed", note

    full_text = "\n".join(text for _, text in pages)
    topics = (
        db.query(Topic)
        .join(Module, Module.id == Topic.module_id)
        .filter(Module.subject_id == paper.subject_id)
        .all()
    )

    # Split candidate questions using numbered markers or question marks
    candidates = re.split(r"(?=\bQ\d+|\b\d+\.\s+[A-Z])", full_text)
    cleaned_questions = [c.strip() for c in candidates if len(c.strip()) > 25]
    if not cleaned_questions:
        cleaned_questions = [s.strip() for s in re.split(r"(?<=[?])\s+", full_text) if len(s.strip()) > 25]

    db.query(ExtractedQuestion).filter(ExtractedQuestion.paper_id == paper.id).delete()
    db.query(DocumentChunk).filter(
        DocumentChunk.source_type == "PYQ",
        DocumentChunk.source_id == paper.id,
    ).delete()

    for idx, q_text in enumerate(cleaned_questions[:40], start=1):
        q_lower = q_text.lower()
        matched_topic = None
        best_hits = 0
        for topic in topics:
            kws = [
                k.strip().lower()
                for k in (f"{topic.title},{topic.syllabus_keywords}").split(",")
                if len(k.strip()) > 2
            ]
            hits = sum(1 for kw in kws if kw in q_lower)
            if hits > best_hits:
                best_hits = hits
                matched_topic = topic

        marks_match = re.search(r"\((\d{1,2})\s*(?:marks?|m)\)", q_text, flags=re.IGNORECASE)
        marks = int(marks_match.group(1)) if marks_match else 7

        db.add(
            ExtractedQuestion(
                paper_id=paper.id,
                subject_id=paper.subject_id,
                module_id=matched_topic.module_id if matched_topic else None,
                topic_id=matched_topic.id if matched_topic else None,
                question_text=q_text[:900],
                marks=marks,
                part_label="Part A" if marks <= 3 else "Part B",
                repeat_group=matched_topic.title if matched_topic else f"Extracted Q{idx}",
                exam_year=paper.exam_year,
            )
        )
        db.add(
            DocumentChunk(
                subject_id=paper.subject_id,
                module_id=matched_topic.module_id if matched_topic else None,
                source_type="PYQ",
                source_id=paper.id,
                source_title=paper.title,
                citation_ref=f"Exam {paper.exam_year}",
                content=q_text[:900],
            )
        )

    paper.processing_status = "Completed"
    paper.processing_note = f"{note} Extracted {len(cleaned_questions[:40])} question block(s)."
    db.commit()
    recompute_subject_analytics(db, paper.subject_id)
    return "Completed", paper.processing_note


def recompute_subject_analytics(db: Session, subject_id: int) -> None:
    modules = db.query(Module).filter(Module.subject_id == subject_id).all()
    topics = (
        db.query(Topic)
        .join(Module, Module.id == Topic.module_id)
        .filter(Module.subject_id == subject_id)
        .all()
    )
    papers = db.query(PyqPaper).filter(PyqPaper.subject_id == subject_id).all()
    questions = db.query(ExtractedQuestion).filter(ExtractedQuestion.subject_id == subject_id).all()
    chunks = db.query(DocumentChunk).filter(DocumentChunk.subject_id == subject_id).all()
    videos = db.query(YoutubeVideo).filter(YoutubeVideo.subject_id == subject_id).all()

    total_papers = max(1, len(papers))
    max_marks_baseline = max(14, max((q.marks for q in questions), default=14) * 2)

    for topic in topics:
        topic_qs = [q for q in questions if q.topic_id == topic.id]
        paper_ids = sorted({q.paper_id for q in topic_qs})
        years = sorted({q.exam_year for q in topic_qs})
        marks_sum = sum(q.marks for q in topic_qs)
        appearances = len(paper_ids)

        freq_row = db.query(TopicFrequency).filter(TopicFrequency.topic_id == topic.id).first()
        if not freq_row:
            freq_row = TopicFrequency(topic_id=topic.id, subject_id=subject_id)
            db.add(freq_row)
        freq_row.appearance_count = appearances
        freq_row.total_marks_sum = marks_sum
        freq_row.years_json = json.dumps(years)
        freq_row.included_paper_ids_json = json.dumps(paper_ids)

        # Compute explainable importance score (0..100)
        pyq_freq_score = min(1.0, appearances / total_papers) * 40.0
        marks_weight_score = min(1.0, marks_sum / max_marks_baseline) * 25.0

        mod_chunks = [c for c in chunks if c.module_id == topic.module_id and c.source_type in ("SYLLABUS", "STUDY_PDF")]
        topic_words = [w.lower() for w in topic.title.split() if len(w) > 3]
        matching_chunks = [
            c for c in mod_chunks if any(w in c.content.lower() for w in topic_words)
        ]
        coverage_score = min(1.0, len(matching_chunks) / 2.0) * 20.0

        mod_videos = [v for v in videos if v.module_id == topic.module_id]
        lecture_score = (15.0 if mod_videos else 0.0)

        total_score = round(pyq_freq_score + marks_weight_score + coverage_score + lecture_score, 1)
        if total_score >= 65:
            category = "Very Important"
        elif total_score >= 38:
            category = "Important"
        else:
            category = "Additional"

        reasons = []
        if appearances > 0:
            reasons.append(f"Appeared in {appearances} available PYQ paper(s) ({', '.join(map(str, years))}) totaling {marks_sum} marks.")
        else:
            reasons.append("No direct PYQ match among currently uploaded papers.")
        if matching_chunks:
            reasons.append(f"Backed by {len(matching_chunks)} indexed syllabus/study PDF section(s).")
        if mod_videos:
            reasons.append(f"Supported by {len(mod_videos)} mapped lecture video(s).")

        citations = [
            {"sourceType": c.source_type, "title": c.source_title, "reference": c.citation_ref}
            for c in matching_chunks[:3]
        ]

        imp_row = db.query(ImportanceScore).filter(ImportanceScore.topic_id == topic.id).first()
        if not imp_row:
            imp_row = ImportanceScore(topic_id=topic.id, subject_id=subject_id)
            db.add(imp_row)
        imp_row.score = total_score
        imp_row.category = category
        imp_row.pyq_frequency_score = round(pyq_freq_score, 1)
        imp_row.marks_weight_score = round(marks_weight_score, 1)
        imp_row.coverage_score = round(coverage_score, 1)
        imp_row.lecture_score = round(lecture_score, 1)
        imp_row.reason = " ".join(reasons)
        imp_row.citations_json = json.dumps(citations)

    db.commit()


def extract_youtube_video_id(url: str) -> str:
    parsed = urlparse(url.strip())
    if parsed.hostname in ("youtu.be",):
        return parsed.path.lstrip("/")
    if parsed.hostname and "youtube.com" in parsed.hostname:
        if parsed.path.startswith("/embed/"):
            return parsed.path.split("/embed/")[1].split("/")[0]
        qs = parse_qs(parsed.query)
        if "v" in qs:
            return qs["v"][0]
    return ""


def fetch_youtube_metadata(url: str) -> dict[str, str]:
    video_id = extract_youtube_video_id(url)
    title = ""
    author = ""
    try:
        with httpx.Client(timeout=6.0) as client:
            resp = client.get(
                "https://www.youtube.com/oembed",
                params={"url": url, "format": "json"},
            )
            if resp.status_code == 200:
                data = resp.json()
                title = data.get("title", "")
                author = data.get("author_name", "")
    except Exception:
        pass
    return {"video_id": video_id, "title": title, "author": author}


def process_youtube_video(db: Session, video: YoutubeVideo) -> None:
    db.query(DocumentChunk).filter(
        DocumentChunk.source_type == "YOUTUBE",
        DocumentChunk.source_id == video.id,
    ).delete()

    if video.transcript_text and video.transcript_text.strip():
        video.transcript_status = "USER_PROVIDED" if video.transcript_status != "AVAILABLE" else "AVAILABLE"
        text = video.transcript_text.strip()
        for start in range(0, len(text), 800):
            db.add(
                DocumentChunk(
                    subject_id=video.subject_id,
                    module_id=video.module_id,
                    source_type="YOUTUBE",
                    source_id=video.id,
                    source_title=video.title,
                    citation_ref="Video Transcript",
                    content=text[start : start + 900],
                )
            )
        video.processing_status = "Completed"
    else:
        # Honest fallback when automatic caption retrieval isn't legally/technically accessible
        video.transcript_status = "UNAVAILABLE"
        video.processing_status = "Completed"

    db.commit()
    recompute_subject_analytics(db, video.subject_id)
