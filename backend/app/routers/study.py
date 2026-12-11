import uuid
from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile

from app.core.security import get_current_user
from app.database.connection import study_materials_collection
from app.models.study import (
    CreateStudyMaterialRequest,
    ExplainTopicRequest,
    RevisionMaterialRequest,
    StudyMCQRequest,
    StudySummarizeRequest,
)
from app.services.ai_manager import generate_ai_json, generate_ai_response
from app.services.pdf_processor import extract_text_from_pdf

router = APIRouter()

MAX_FILE_SIZE = 10 * 1024 * 1024
MAX_SUMMARY_TEXT = 30000


async def process_pdf(file: UploadFile) -> dict:
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed.")

    if file.content_type and file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Invalid file type.")

    file_bytes = await file.read(MAX_FILE_SIZE + 1)

    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="PDF size must be 10 MB or less.")

    if not file_bytes.startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="Invalid PDF file.")

    return extract_text_from_pdf(file_bytes)


def _get_user_material_or_404(material_id: str, user_id: str) -> dict:
    material = study_materials_collection.find_one(
        {"material_id": material_id, "user_id": user_id}
    )
    if not material:
        raise HTTPException(status_code=404, detail="Study material not found.")
    return material


def _build_summary_prompt(pdf_text: str, mode: str) -> str:
    if mode == "short":
        return f"""
        You are GENX, an intelligent AI study mentor.
        Create a concise, 1-minute overview summary of the study material below.

        Requirements:
        1. Clear title
        2. Core takeaway in 3-4 sentences
        3. Top 5 bullet points to remember
        4. Do not invent information not present in the content.

        STUDY CONTENT:
        {pdf_text}
        """
    return f"""
    You are GENX, an intelligent AI study mentor.
    Analyze the following study content and create a structured, student-friendly detailed summary.

    Requirements:
    1. Give a clear title.
    2. Explain the main idea in simple language.
    3. Identify important topics.
    4. Explain key concepts clearly.
    5. Include important points for exam preparation.
    6. Use headings and bullet points.
    7. Do not invent information that is not present in the content.

    STUDY CONTENT:
    {pdf_text}
    """


def _build_topics_prompt(pdf_text: str) -> str:
    return f"""
    You are GENX, an expert AI study mentor.
    Analyze the following study content and identify its most important topics for learning and exam preparation.

    For each topic provide:
    1. Topic name
    2. Short explanation
    3. Important concepts to understand
    4. Priority: High, Medium, or Low
    5. Why this topic matters

    Instructions:
    - List the most important topics first.
    - Use simple student-friendly language.
    - Do not invent topics outside the content.
    - Avoid unnecessary repetition.
    - Use clear headings and bullet points.

    STUDY CONTENT:
    {pdf_text}
    """


def _build_notes_prompt(pdf_text: str) -> str:
    return f"""
    You are GENX, an expert AI study mentor.
    Convert the following content into detailed, well-structured simplified study notes for college students.

    Follow this structure:
    1. Chapter or Topic Title
    2. Introduction
    3. Topic-wise explanations with headings
    4. Important definitions
    5. Key concepts
    6. Examples wherever relevant
    7. Important formulas, if present
    8. Quick revision points

    Rules:
    - Use simple and understandable English.
    - Explain concepts clearly using bullet points and numbered lists.
    - Preserve important technical terms.
    - Do not invent information.

    STUDY CONTENT:
    {pdf_text}
    """


# ==========================================
# 1. PDF UPLOAD & SAVED STUDY LIBRARY
# ==========================================


@router.post("/upload")
async def upload_study_pdf(
    file: UploadFile = File(...),
    subject: str = Query(default="General", max_length=100),
    current_user: dict = Depends(get_current_user),
):
    try:
        result = await process_pdf(file)
        material_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc)

        material_doc = {
            "material_id": material_id,
            "user_id": current_user["id"],
            "title": file.filename.rsplit(".", 1)[0],
            "filename": file.filename,
            "subject": subject,
            "source_type": "pdf",
            "total_pages": result["total_pages"],
            "character_count": result["character_count"],
            "extracted_text": result["extracted_text"],
            "created_at": now,
        }
        study_materials_collection.insert_one(material_doc)

        return {
            "success": True,
            "material_id": material_id,
            "user_id": current_user["id"],
            "filename": file.filename,
            "subject": subject,
            "total_pages": result["total_pages"],
            "character_count": result["character_count"],
            "extracted_text": result["extracted_text"],
        }
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except HTTPException:
        raise
    except Exception as error:
        print("PDF UPLOAD ERROR:", repr(error))
        raise HTTPException(status_code=500, detail="Unable to process this PDF.")
    finally:
        await file.close()


@router.post("/materials", status_code=201)
def create_text_study_material(
    payload: CreateStudyMaterialRequest,
    current_user: dict = Depends(get_current_user),
):
    """Save pasted notes or custom topic material into the student's study library."""
    material_id = str(uuid.uuid4())
    clean_text = payload.content.strip()
    doc = {
        "material_id": material_id,
        "user_id": current_user["id"],
        "title": payload.title.strip(),
        "filename": None,
        "subject": payload.subject.strip(),
        "source_type": "text",
        "total_pages": 1,
        "character_count": len(clean_text),
        "extracted_text": clean_text,
        "created_at": datetime.now(timezone.utc),
    }
    study_materials_collection.insert_one(doc)
    return {
        "success": True,
        "material_id": material_id,
        "title": doc["title"],
        "subject": doc["subject"],
        "character_count": doc["character_count"],
    }


@router.get("/materials")
def list_study_materials(current_user: dict = Depends(get_current_user)):
    cursor = study_materials_collection.find({"user_id": current_user["id"]}).sort(
        "created_at", -1
    )
    materials = []
    for item in cursor:
        text = item.get("extracted_text", "")
        materials.append(
            {
                "material_id": item["material_id"],
                "title": item.get("title") or item.get("filename"),
                "filename": item.get("filename"),
                "subject": item.get("subject", "General"),
                "source_type": item.get("source_type", "pdf"),
                "total_pages": item.get("total_pages", 1),
                "character_count": item.get("character_count", len(text)),
                "preview": text[:240],
                "created_at": (
                    item["created_at"].isoformat() if item.get("created_at") else None
                ),
            }
        )
    return {"success": True, "count": len(materials), "materials": materials}


@router.get("/materials/{material_id}")
def get_study_material(
    material_id: str,
    current_user: dict = Depends(get_current_user),
):
    item = _get_user_material_or_404(material_id, current_user["id"])
    return {
        "success": True,
        "material": {
            "material_id": item["material_id"],
            "title": item.get("title") or item.get("filename"),
            "filename": item.get("filename"),
            "subject": item.get("subject", "General"),
            "source_type": item.get("source_type", "pdf"),
            "total_pages": item.get("total_pages", 1),
            "character_count": item.get("character_count", 0),
            "extracted_text": item.get("extracted_text", ""),
            "created_at": (
                item["created_at"].isoformat() if item.get("created_at") else None
            ),
        },
    }


@router.delete("/materials/{material_id}")
def delete_study_material(
    material_id: str,
    current_user: dict = Depends(get_current_user),
):
    res = study_materials_collection.delete_one(
        {"material_id": material_id, "user_id": current_user["id"]}
    )
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Study material not found.")
    return {"success": True, "message": "Study material deleted."}


# ==========================================
# 2. AI PDF SUMMARY (DIRECT + SAVED)
# ==========================================


@router.post("/summarize")
async def summarize_study_pdf(
    file: UploadFile = File(...),
    mode: Literal["short", "detailed"] = Query(default="detailed"),
    current_user: dict = Depends(get_current_user),
):
    try:
        result = await process_pdf(file)
        pdf_text = result["extracted_text"][:MAX_SUMMARY_TEXT]
        summary = generate_ai_response(_build_summary_prompt(pdf_text, mode))

        if not summary:
            raise HTTPException(status_code=502, detail="AI returned an empty summary.")

        return {
            "success": True,
            "user_id": current_user["id"],
            "filename": file.filename,
            "mode": mode,
            "total_pages": result["total_pages"],
            "summary": summary,
        }
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except HTTPException:
        raise
    except Exception as error:
        print("SUMMARY GENERATION ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to generate PDF summary.")
    finally:
        await file.close()


@router.post("/materials/{material_id}/summarize")
def summarize_saved_material(
    material_id: str,
    payload: StudySummarizeRequest = StudySummarizeRequest(),
    current_user: dict = Depends(get_current_user),
):
    item = _get_user_material_or_404(material_id, current_user["id"])
    text = item["extracted_text"][:MAX_SUMMARY_TEXT]
    try:
        summary = generate_ai_response(_build_summary_prompt(text, payload.mode))
        return {
            "success": True,
            "material_id": material_id,
            "mode": payload.mode,
            "summary": summary,
        }
    except Exception as error:
        print("SAVED SUMMARY ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to generate summary.")


# ==========================================
# 3. IMPORTANT TOPICS EXTRACTION
# ==========================================


@router.post("/topics")
async def extract_important_topics(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    try:
        result = await process_pdf(file)
        pdf_text = result["extracted_text"][:MAX_SUMMARY_TEXT]
        topics = generate_ai_response(_build_topics_prompt(pdf_text))

        if not topics:
            raise HTTPException(status_code=502, detail="AI returned empty topics.")

        return {
            "success": True,
            "user_id": current_user["id"],
            "filename": file.filename,
            "total_pages": result["total_pages"],
            "important_topics": topics,
        }
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except HTTPException:
        raise
    except Exception as error:
        print("TOPICS EXTRACTION ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to extract important topics.")
    finally:
        await file.close()


@router.post("/materials/{material_id}/topics")
def extract_topics_from_saved_material(
    material_id: str,
    current_user: dict = Depends(get_current_user),
):
    item = _get_user_material_or_404(material_id, current_user["id"])
    text = item["extracted_text"][:MAX_SUMMARY_TEXT]
    try:
        topics = generate_ai_response(_build_topics_prompt(text))
        return {
            "success": True,
            "material_id": material_id,
            "important_topics": topics,
        }
    except Exception as error:
        print("SAVED TOPICS ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to extract important topics.")


# ==========================================
# 4. AI NOTES GENERATOR
# ==========================================


@router.post("/notes")
async def generate_study_notes(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    try:
        result = await process_pdf(file)
        pdf_text = result["extracted_text"][:MAX_SUMMARY_TEXT]
        notes = generate_ai_response(_build_notes_prompt(pdf_text))

        if not notes:
            raise HTTPException(status_code=502, detail="AI returned empty notes.")

        return {
            "success": True,
            "user_id": current_user["id"],
            "filename": file.filename,
            "total_pages": result["total_pages"],
            "notes": notes,
        }
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except HTTPException:
        raise
    except Exception as error:
        print("NOTES GENERATION ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to generate study notes.")
    finally:
        await file.close()


@router.post("/materials/{material_id}/notes")
def generate_notes_from_saved_material(
    material_id: str,
    current_user: dict = Depends(get_current_user),
):
    item = _get_user_material_or_404(material_id, current_user["id"])
    text = item["extracted_text"][:MAX_SUMMARY_TEXT]
    try:
        notes = generate_ai_response(_build_notes_prompt(text))
        return {"success": True, "material_id": material_id, "notes": notes}
    except Exception as error:
        print("SAVED NOTES ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to generate study notes.")


# ==========================================
# 5. AI MCQ GENERATOR (CONFIGURABLE)
# ==========================================


@router.post("/mcqs")
async def generate_mcqs(
    file: UploadFile = File(...),
    count: int = Query(default=10, ge=1, le=25),
    difficulty: Literal["Easy", "Medium", "Hard", "Mixed"] = Query(default="Mixed"),
    current_user: dict = Depends(get_current_user),
):
    try:
        result = await process_pdf(file)
        pdf_text = result["extracted_text"][:MAX_SUMMARY_TEXT]

        prompt = f"""
        You are GENX, an expert AI exam preparation mentor.

        Generate {count} high-quality multiple-choice questions
        based strictly on the following PDF content.
        Target difficulty: {difficulty}.

        For every question provide:
        1. Question number
        2. Topic name
        3. Question statement
        4. Four options (A, B, C, D)
        5. Correct answer
        6. Short explanation of the correct answer
        7. Difficulty level: Easy, Medium, or Hard

        Rules:
        - Generate exactly {count} questions.
        - Questions must cover different topics in the PDF.
        - Only use information supported by the PDF.
        - Ensure exactly one correct answer per question.
        - Do not reveal the correct answer before the options.

        PDF CONTENT:
        {pdf_text}
        """

        mcqs = generate_ai_response(prompt)

        if not mcqs:
            raise HTTPException(status_code=502, detail="AI returned empty MCQs.")

        return {
            "success": True,
            "user_id": current_user["id"],
            "filename": file.filename,
            "total_pages": result["total_pages"],
            "total_questions": count,
            "difficulty": difficulty,
            "mcqs": mcqs,
        }
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except HTTPException:
        raise
    except Exception as error:
        print("MCQ GENERATION ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to generate MCQs.")
    finally:
        await file.close()


@router.post("/materials/{material_id}/mcqs")
def generate_structured_mcqs_from_material(
    material_id: str,
    payload: StudyMCQRequest = StudyMCQRequest(),
    current_user: dict = Depends(get_current_user),
):
    """Generate structured JSON practice MCQs from a saved study material."""
    item = _get_user_material_or_404(material_id, current_user["id"])
    text = item["extracted_text"][:MAX_SUMMARY_TEXT]
    prompt = f"""
    You are GENX, an expert exam preparation mentor.
    Generate exactly {payload.count} MCQs from the content below at {payload.difficulty} difficulty.
    Return ONLY valid JSON:
    {{
      "questions": [
        {{
          "id": "1",
          "topic": "Short topic name",
          "question": "Question text",
          "options": {{"A": "...", "B": "...", "C": "...", "D": "..."}},
          "correct_answer": "A",
          "explanation": "Why this option is correct",
          "difficulty": "Medium"
        }}
      ]
    }}

    STUDY CONTENT:
    {text}
    """
    try:
        data = generate_ai_json(prompt)
        questions = data.get("questions", []) if isinstance(data, dict) else []
        return {
            "success": True,
            "material_id": material_id,
            "total_questions": len(questions),
            "difficulty": payload.difficulty,
            "questions": questions,
        }
    except Exception as error:
        print("STRUCTURED MCQ ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to generate MCQs.")


# ==========================================
# 6. TOPIC-WISE EXPLANATION & REVISION FLASHCARDS
# ==========================================


@router.post("/explain")
def explain_topic(
    payload: ExplainTopicRequest,
    current_user: dict = Depends(get_current_user),
):
    """AI tutor explanation for a specific topic or student doubt."""
    material_excerpt = ""
    if payload.material_id:
        material = _get_user_material_or_404(payload.material_id, current_user["id"])
        material_excerpt = (
            f"\nReference study material ({material.get('title')}):\n"
            f"{material['extracted_text'][:12000]}"
        )

    doubt_line = f"\nStudent's specific question: {payload.question}" if payload.question else ""
    prompt = f"""
    You are GENX AI Tutor. Explain the topic below step by step at a {payload.level} college level.

    Topic: {payload.topic}{doubt_line}{material_excerpt}

    Include:
    1. Simple intuitive explanation (analogy if helpful)
    2. Core mechanism / key steps
    3. Concrete example
    4. Common mistake students make
    5. One quick self-check question (with answer hidden at the bottom)
    """
    try:
        explanation = generate_ai_response(prompt)
        return {
            "success": True,
            "topic": payload.topic,
            "level": payload.level,
            "explanation": explanation,
        }
    except Exception as error:
        print("TOPIC EXPLAIN ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to explain topic.")


@router.post("/revision")
def generate_revision_material(
    payload: RevisionMaterialRequest,
    current_user: dict = Depends(get_current_user),
):
    """Generate flashcards and quick recap points from saved material, topic, or raw content."""
    source_text = ""
    if payload.material_id:
        material = _get_user_material_or_404(payload.material_id, current_user["id"])
        source_text = material["extracted_text"][:MAX_SUMMARY_TEXT]
    elif payload.content:
        source_text = payload.content[:MAX_SUMMARY_TEXT]
    elif payload.topic:
        source_text = f"Topic: {payload.topic}"
    else:
        raise HTTPException(
            status_code=400,
            detail="Provide material_id, content, or topic to generate revision material.",
        )

    prompt = f"""
    You are GENX Smart Study Assistant.
    Create revision flashcards and a rapid recap sheet based on the study material below.

    Return ONLY valid JSON:
    {{
      "quick_recap": ["Key takeaway 1", "Key takeaway 2"],
      "flashcards": [
        {{
          "front": "Question or concept prompt",
          "back": "Clear concise answer",
          "topic": "Topic tag"
        }}
      ]
    }}

    Rules:
    - Generate {payload.flashcard_count} flashcards.
    - Keep answers crisp and exam-oriented.
    - Return valid JSON without markdown fences.

    MATERIAL:
    {source_text}
    """
    try:
        data = generate_ai_json(prompt)
        return {
            "success": True,
            "material_id": payload.material_id,
            "quick_recap": data.get("quick_recap", []),
            "flashcards": data.get("flashcards", []),
        }
    except Exception as error:
        print("REVISION MATERIAL ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to generate revision material.")
