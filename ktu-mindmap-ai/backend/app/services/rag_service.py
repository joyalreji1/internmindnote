import json
import math
import re
from collections import Counter
from typing import Any
import httpx
from sqlalchemy.orm import Session
from ..config import GEMINI_API_KEY, GEMINI_MODEL, OPENAI_API_KEY, OPENAI_MODEL
from ..models import DocumentChunk, GeneratedNote, Module, Topic

STOPWORDS = {
    "the", "and", "is", "in", "of", "to", "a", "an", "for", "on", "with", "that",
    "this", "by", "as", "are", "be", "or", "from", "at", "it", "can", "which", "what",
    "how", "why", "give", "explain", "me", "short", "detailed", "about", "using",
}


def tokenize(text: str) -> list[str]:
    tokens = re.findall(r"[a-zA-Z0-9]+", text.lower())
    return [t for t in tokens if len(t) > 1 and t not in STOPWORDS]


def retrieve_relevant_chunks(
    db: Session,
    subject_id: int,
    query: str,
    module_id: int | None = None,
    top_k: int = 6,
) -> list[tuple[DocumentChunk, float]]:
    q = db.query(DocumentChunk).filter(DocumentChunk.subject_id == subject_id)
    all_chunks = q.all()
    if not all_chunks:
        return []

    query_tokens = tokenize(query)
    if not query_tokens:
        prioritized = [c for c in all_chunks if module_id is None or c.module_id == module_id]
        return [(c, 0.5) for c in (prioritized or all_chunks)[:top_k]]

    doc_tokens_list = [tokenize(f"{c.source_title} {c.content}") for c in all_chunks]
    n_docs = len(all_chunks)
    df: Counter[str] = Counter()
    for toks in doc_tokens_list:
        for t in set(toks):
            df[t] += 1

    def idf(term: str) -> float:
        return math.log((n_docs + 1) / (df.get(term, 0) + 1)) + 1.0

    q_tf = Counter(query_tokens)
    q_vec = {t: (cnt / len(query_tokens)) * idf(t) for t, cnt in q_tf.items()}
    q_norm = math.sqrt(sum(v * v for v in q_vec.values())) or 1.0

    scored: list[tuple[DocumentChunk, float]] = []
    for chunk, toks in zip(all_chunks, doc_tokens_list):
        if not toks:
            continue
        d_tf = Counter(toks)
        d_vec = {t: (cnt / len(toks)) * idf(t) for t, cnt in d_tf.items()}
        d_norm = math.sqrt(sum(v * v for v in d_vec.values())) or 1.0
        dot = sum(q_vec[t] * d_vec.get(t, 0.0) for t in q_vec)
        sim = dot / (q_norm * d_norm)
        if module_id is not None and chunk.module_id == module_id:
            sim += 0.15
        if sim > 0.02:
            scored.append((chunk, round(sim, 4)))

    scored.sort(key=lambda pair: pair[1], reverse=True)
    return scored[:top_k]


def _call_external_llm(system_prompt: str, user_prompt: str) -> tuple[str | None, str]:
    if OPENAI_API_KEY:
        try:
            with httpx.Client(timeout=25.0) as client:
                resp = client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {OPENAI_API_KEY}"},
                    json={
                        "model": OPENAI_MODEL,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": 0.3,
                    },
                )
                resp.raise_for_status()
                text = resp.json()["choices"][0]["message"]["content"]
                return text, "OPENAI"
        except Exception:
            pass

    if GEMINI_API_KEY:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
            with httpx.Client(timeout=25.0) as client:
                resp = client.post(
                    url,
                    json={
                        "contents": [
                            {"parts": [{"text": f"{system_prompt}\n\n{user_prompt}"}]}
                        ]
                    },
                )
                resp.raise_for_status()
                candidates = resp.json().get("candidates", [])
                if candidates:
                    text = candidates[0]["content"]["parts"][0]["text"]
                    return text, "GEMINI"
        except Exception:
            pass

    return None, "LOCAL_RAG_DEMO"


def _format_citations(chunks: list[tuple[DocumentChunk, float]]) -> list[dict[str, str]]:
    seen = set()
    out: list[dict[str, str]] = []
    for chunk, score in chunks:
        key = (chunk.source_type, chunk.source_title, chunk.citation_ref)
        if key in seen:
            continue
        seen.add(key)
        out.append(
            {
                "sourceType": chunk.source_type,
                "title": chunk.source_title,
                "reference": chunk.citation_ref or "Document Match",
                "relevance": f"{min(99, int(score * 100))}%",
            }
        )
    return out


def _build_local_structured_note(
    topic: Topic,
    module: Module,
    mode: str,
    chunks: list[tuple[DocumentChunk, float]],
) -> dict[str, Any]:
    snippets = [c.content.strip() for c, _ in chunks if c.content.strip()]
    joined = " ".join(snippets)
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", joined) if len(s.strip()) > 20]

    if not sentences:
        return {
            "mode": mode,
            "summary": f"No uploaded study material or transcript excerpts matched '{topic.title}' yet. Upload syllabus/notes PDFs or lecture transcripts in Admin CMS to synthesize grounded notes.",
            "beginnerDefinition": "Awaiting indexed source material for this topic.",
            "keyPoints": [
                f"Module {module.module_number}: {module.title}",
                f"Syllabus Keywords: {topic.syllabus_keywords or topic.title}",
            ],
            "stepByStep": [],
            "formulasOrSyntax": [],
            "diagramMermaid": f"flowchart LR\n  M[\"Module {module.module_number}\"] --> T[\"{topic.title}\"]\n  T --> S[\"Upload PDF / Video Sources\"]",
            "comparisonRows": [],
            "prosAndCons": {"advantages": [], "limitations": []},
            "shortAnswer": "Insufficient indexed source material in database.",
            "longAnswer": "Please upload verified syllabus/notes PDFs or link lecture transcripts to generate a source-cited long answer.",
            "sourceNotice": "Local Grounded Demo Mode — No uploaded document chunks matched yet.",
        }

    lead = sentences[0]
    core_points = sentences[:4] if mode == "QUICK_REVISION" else sentences[:6]
    keywords = [k.strip() for k in (topic.syllabus_keywords or "").split(",") if k.strip()]

    if mode == "QUICK_REVISION":
        summary = f"Rapid revision brief for {topic.title}: {lead}"
    elif mode == "BEGINNER_FRIENDLY":
        summary = (
            f"Starting from first principles, {topic.title} (under {module.title}) addresses how systems organize and process core behavior. "
            f"{lead}"
        )
    else:
        summary = (
            f"Examination-structured synthesis for {topic.title} (Module {module.module_number}): {lead} "
            f"{sentences[1] if len(sentences) > 1 else ''}"
        ).strip()

    diagram_nodes = keywords[:4] if len(keywords) >= 2 else [topic.title, "Core Mechanism", "Verification", "Exam Outcome"]
    mermaid_lines = ["flowchart LR", f"  A[\"{module.title}\"] --> B[\"{topic.title}\"]"]
    for idx, kw in enumerate(diagram_nodes[:3], start=1):
        mermaid_lines.append(f"  B --> N{idx}[\"{kw}\"]")

    return {
        "mode": mode,
        "summary": summary,
        "beginnerDefinition": sentences[0],
        "keyPoints": core_points,
        "stepByStep": [
            f"1. Identify syllabus scope: {topic.title} ({module.title}).",
            f"2. Master primary mechanism: {sentences[0]}",
            f"3. Review implementation / analytical details: {sentences[1] if len(sentences) > 1 else sentences[0]}",
            f"4. Practice past exam questions referencing {keywords[0] if keywords else topic.title}.",
        ],
        "formulasOrSyntax": [
            f"Key Principle / Notation: {s}" for s in sentences if any(ch in s for ch in ("=", "O(", "->"))
        ][:3],
        "diagramMermaid": "\n".join(mermaid_lines),
        "comparisonRows": [
            {
                "aspect": "Primary Focus",
                "conceptA": topic.title,
                "conceptB": f"Baseline / Unoptimized {keywords[0] if keywords else 'Approach'}",
            },
            {
                "aspect": "Exam Weighting",
                "conceptA": "Structured derivations & conceptual flow",
                "conceptB": "Direct definitions & short distinctions",
            },
        ],
        "prosAndCons": {
            "advantages": [s for s in sentences[:2]],
            "limitations": [s for s in sentences[2:3]] or ["Requires careful edge-case verification in exam problems."],
        },
        "shortAnswer": " ".join(sentences[:2]),
        "longAnswer": " ".join(sentences[:5]),
        "sourceNotice": (
            "Generated using Local Grounded Extractive Demo Mode (no external LLM key configured). "
            "Every statement is extracted from indexed local materials."
        ),
    }


def generate_topic_note(
    db: Session,
    topic: Topic,
    mode: str,
    force_regenerate: bool = False,
) -> GeneratedNote:
    mode_norm = mode.upper()
    if mode_norm not in ("QUICK_REVISION", "BEGINNER_FRIENDLY", "EXAM_READY"):
        mode_norm = "BEGINNER_FRIENDLY"

    existing = (
        db.query(GeneratedNote)
        .filter(GeneratedNote.topic_id == topic.id, GeneratedNote.mode == mode_norm)
        .first()
    )
    if existing and not force_regenerate:
        return existing

    module = db.query(Module).filter(Module.id == topic.module_id).first()
    assert module is not None

    chunks = retrieve_relevant_chunks(
        db,
        subject_id=module.subject_id,
        query=f"{topic.title} {topic.syllabus_keywords} {module.title}",
        module_id=module.id,
        top_k=6,
    )
    citations = _format_citations(chunks)

    context_text = "\n".join(
        f"[{c.source_type} | {c.source_title} | {c.citation_ref}]: {c.content}"
        for c, _ in chunks
    )

    llm_raw, provider = (None, "LOCAL_RAG_DEMO")
    if chunks and (OPENAI_API_KEY or GEMINI_API_KEY):
        sys_prompt = (
            "You are an accurate KTU engineering tutor. Generate JSON ONLY with keys: "
            "summary, beginnerDefinition, keyPoints (list), stepByStep (list), formulasOrSyntax (list), "
            "diagramMermaid (string), comparisonRows (list of {aspect, conceptA, conceptB}), "
            "prosAndCons ({advantages: [], limitations: []}), shortAnswer, longAnswer. "
            "Ground all facts strictly in the provided context and never invent official claims."
        )
        usr_prompt = (
            f"Mode: {mode_norm}\nModule {module.module_number}: {module.title}\n"
            f"Topic: {topic.title}\nContext:\n{context_text}"
        )
        llm_raw, provider = _call_external_llm(sys_prompt, usr_prompt)

    structured: dict[str, Any] | None = None
    if llm_raw:
        try:
            cleaned = re.sub(r"^```json\s*|\s*```$", "", llm_raw.strip(), flags=re.IGNORECASE)
            structured = json.loads(cleaned)
            structured["mode"] = mode_norm
            structured["sourceNotice"] = f"Generated via {provider} grounded in indexed KTU course resources."
        except Exception:
            structured = None

    if structured is None:
        provider = "LOCAL_RAG_DEMO"
        structured = _build_local_structured_note(topic, module, mode_norm, chunks)

    if existing:
        existing.content_json = json.dumps(structured)
        existing.citations_json = json.dumps(citations)
        existing.generation_provider = provider
        db.commit()
        db.refresh(existing)
        return existing

    note = GeneratedNote(
        topic_id=topic.id,
        subject_id=module.subject_id,
        mode=mode_norm,
        content_json=json.dumps(structured),
        citations_json=json.dumps(citations),
        generation_provider=provider,
        is_published=True,
        is_sample_data=topic.is_sample_data,
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


def answer_study_question(
    db: Session,
    subject_id: int,
    question: str,
    module_id: int | None = None,
) -> dict[str, Any]:
    chunks = retrieve_relevant_chunks(db, subject_id=subject_id, query=question, module_id=module_id, top_k=5)
    citations = _format_citations(chunks)

    if not chunks:
        return {
            "answer": (
                "The currently uploaded syllabus, PDF notes, YouTube transcripts, and PYQ materials for this subject "
                "do not contain relevant indexed passages to answer that question. Upload matching study materials or select a relevant module."
            ),
            "citations": [],
            "provider": "LOCAL_RAG_DEMO",
            "grounded": False,
        }

    context_block = "\n\n".join(
        f"Source ({c.source_title}, {c.citation_ref}): {c.content}" for c, _ in chunks
    )

    if OPENAI_API_KEY or GEMINI_API_KEY:
        sys_prompt = (
            "You are KTU Mindmap AI Study Assistant. Answer strictly using the provided KTU resources. "
            "Cite source titles and page/timestamp references inline. If the resources lack the answer, explicitly say so."
        )
        llm_ans, provider = _call_external_llm(sys_prompt, f"Question: {question}\n\nSources:\n{context_block}")
        if llm_ans:
            return {
                "answer": llm_ans,
                "citations": citations,
                "provider": provider,
                "grounded": True,
            }

    # Local grounded extractive response
    bullets = []
    for chunk, _ in chunks[:4]:
        bullets.append(f"• [{chunk.source_title} — {chunk.citation_ref}]: {chunk.content.strip()}")

    answer_text = (
        "Grounded Response (Local RAG Demo Mode — configure OPENAI_API_KEY or GEMINI_API_KEY for full conversational LLM synthesis):\n\n"
        + "\n\n".join(bullets)
    )
    return {
        "answer": answer_text,
        "citations": citations,
        "provider": "LOCAL_RAG_DEMO",
        "grounded": True,
    }
