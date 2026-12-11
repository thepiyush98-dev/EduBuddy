import uuid
from datetime import datetime, timezone
from typing import Literal, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from pymongo.errors import DuplicateKeyError

from app.core.security import get_current_user
from app.database.connection import (
    mock_tests_collection,
    study_materials_collection,
    test_results_collection,
    topic_mastery_collection,
)
from app.models.assessment import (
    GenerateFromMaterialRequest,
    TargetedPracticeRequest,
    TestSubmission,
)
from app.services.ai_manager import generate_ai_json
from app.services.evaluation import evaluate_submission, update_user_topic_mastery
from app.services.pdf_processor import extract_text_from_pdf

router = APIRouter()

MAX_FILE_SIZE = 10 * 1024 * 1024
MAX_TEXT_LENGTH = 30000


def _build_test_generation_prompt(
    study_text: str,
    num_questions: int,
    difficulty: str,
    focus_topics: Optional[list[str]] = None,
) -> str:
    topics_instruction = (
        f"- Prioritize these specific topics: {', '.join(focus_topics)}."
        if focus_topics
        else "- Questions must cover different topics from the material."
    )
    return f"""
    You are GENX, an expert examination creator.

    Generate exactly {num_questions} multiple-choice questions based strictly on the content below.
    Target difficulty: {difficulty}.

    Return ONLY valid JSON in this format:
    {{
      "questions": [
        {{
          "id": "1",
          "topic": "Specific concept or topic name",
          "question": "Question text",
          "options": {{
            "A": "Option A",
            "B": "Option B",
            "C": "Option C",
            "D": "Option D"
          }},
          "correct_answer": "A",
          "explanation": "Explanation",
          "difficulty": "Easy"
        }}
      ]
    }}

    Rules:
    - Generate exactly {num_questions} questions.
    - Exactly four options (A, B, C, D) per question.
    - Exactly one correct answer (A, B, C, or D).
    - Include a concise "topic" string for every question so weak areas can be diagnosed.
    - Difficulty must be Easy, Medium, or Hard.
    {topics_instruction}
    - Return valid JSON without Markdown formatting.

    STUDY CONTENT:
    {study_text}
    """


def _store_generated_test(
    questions: list[dict],
    expected_count: int,
    user_id: str,
    filename: str,
    test_type: str = "mock_test",
    material_id: Optional[str] = None,
) -> dict:
    if len(questions) != expected_count:
        raise ValueError(f"AI did not generate exactly {expected_count} questions.")

    answer_key = {}
    public_questions = []

    for idx, question in enumerate(questions, start=1):
        question_id = str(question.get("id") or idx)
        options = question.get("options", {})
        correct_answer = question.get("correct_answer")
        topic = str(question.get("topic") or "General").strip() or "General"
        difficulty = str(question.get("difficulty") or "Medium")

        if set(options.keys()) != {"A", "B", "C", "D"}:
            raise ValueError("Invalid MCQ options.")
        if correct_answer not in options:
            raise ValueError("Invalid correct answer.")

        answer_key[question_id] = {
            "correct_answer": correct_answer,
            "explanation": question.get("explanation", ""),
            "topic": topic,
            "difficulty": difficulty,
        }

        public_questions.append(
            {
                "id": question_id,
                "topic": topic,
                "question": question["question"],
                "options": options,
                "difficulty": difficulty,
            }
        )

    test_id = str(uuid.uuid4())
    test_document = {
        "test_id": test_id,
        "user_id": user_id,
        "material_id": material_id,
        "filename": filename,
        "test_type": test_type,
        "questions": public_questions,
        "answer_key": answer_key,
        "total_questions": len(public_questions),
        "created_at": datetime.now(timezone.utc),
    }
    mock_tests_collection.insert_one(test_document)

    return {
        "success": True,
        "user_id": user_id,
        "test_id": test_id,
        "test_type": test_type,
        "filename": filename,
        "total_questions": len(public_questions),
        "questions": public_questions,
    }


# ==========================================
# GENERATE MOCK TEST (PDF UPLOAD)
# ==========================================


@router.post("/generate")
async def generate_mock_test(
    file: UploadFile = File(...),
    num_questions: int = Query(default=10, ge=1, le=25),
    difficulty: Literal["Easy", "Medium", "Hard", "Mixed"] = Query(default="Mixed"),
    current_user: dict = Depends(get_current_user),
):
    try:
        if not file.filename or not file.filename.lower().endswith(".pdf"):
            raise HTTPException(status_code=400, detail="Only PDF files are allowed.")

        if file.content_type and file.content_type != "application/pdf":
            raise HTTPException(status_code=400, detail="Invalid file type.")

        file_bytes = await file.read(MAX_FILE_SIZE + 1)

        if len(file_bytes) > MAX_FILE_SIZE:
            raise HTTPException(status_code=413, detail="PDF size must be 10 MB or less.")

        if not file_bytes.startswith(b"%PDF-"):
            raise HTTPException(status_code=400, detail="Invalid PDF file.")

        result = extract_text_from_pdf(file_bytes)
        pdf_text = result["extracted_text"][:MAX_TEXT_LENGTH]

        if not pdf_text.strip():
            raise HTTPException(status_code=400, detail="No readable text found in PDF.")

        prompt = _build_test_generation_prompt(pdf_text, num_questions, difficulty)
        data = generate_ai_json(prompt)
        questions = data.get("questions", []) if isinstance(data, dict) else []

        return _store_generated_test(
            questions=questions,
            expected_count=num_questions,
            user_id=current_user["id"],
            filename=file.filename,
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except HTTPException:
        raise
    except Exception as error:
        print("MOCK TEST GENERATION ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to generate mock test.")
    finally:
        await file.close()


@router.post("/generate-from-material")
def generate_mock_test_from_material(
    payload: GenerateFromMaterialRequest,
    current_user: dict = Depends(get_current_user),
):
    """Generate a configurable mock test directly from a previously uploaded study material."""
    material = study_materials_collection.find_one(
        {"material_id": payload.material_id, "user_id": current_user["id"]}
    )
    if not material:
        raise HTTPException(status_code=404, detail="Study material not found.")

    study_text = material["extracted_text"][:MAX_TEXT_LENGTH]
    try:
        prompt = _build_test_generation_prompt(
            study_text,
            payload.num_questions,
            payload.difficulty,
            payload.focus_topics,
        )
        data = generate_ai_json(prompt)
        questions = data.get("questions", []) if isinstance(data, dict) else []
        return _store_generated_test(
            questions=questions,
            expected_count=payload.num_questions,
            user_id=current_user["id"],
            filename=material.get("filename") or material.get("title") or "Study Material",
            material_id=payload.material_id,
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except Exception as error:
        print("MATERIAL MOCK TEST ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to generate mock test.")


# ==========================================
# TARGETED PRACTICE FOR WEAK TOPICS (STEP 6)
# ==========================================


@router.post("/targeted-practice")
def generate_targeted_practice(
    payload: TargetedPracticeRequest,
    current_user: dict = Depends(get_current_user),
):
    """Create a focused reassessment test targeting the student's weak topics."""
    user_id = current_user["id"]
    topics = [t.strip() for t in (payload.topics or []) if t.strip()]

    if not topics:
        weak_cursor = topic_mastery_collection.find(
            {"user_id": user_id, "status": "weak"}
        ).sort("accuracy_pct", 1)
        topics = [item["topic"] for item in weak_cursor][:5]

    if not topics:
        raise HTTPException(
            status_code=400,
            detail="No weak topics found yet. Provide topics explicitly or complete an assessment first.",
        )

    material_text = ""
    filename = "Targeted Weak-Topic Practice"
    if payload.material_id:
        material = study_materials_collection.find_one(
            {"material_id": payload.material_id, "user_id": user_id}
        )
        if not material:
            raise HTTPException(status_code=404, detail="Study material not found.")
        material_text = material["extracted_text"][:MAX_TEXT_LENGTH]
        filename = f"Targeted Practice — {material.get('title') or material.get('filename')}"
    else:
        material_text = (
            "Generate rigorous college-level conceptual and application MCQs focusing strictly "
            f"on these weak topics: {', '.join(topics)}."
        )

    try:
        prompt = _build_test_generation_prompt(
            material_text,
            payload.num_questions,
            payload.difficulty,
            focus_topics=topics,
        )
        data = generate_ai_json(prompt)
        questions = data.get("questions", []) if isinstance(data, dict) else []
        response = _store_generated_test(
            questions=questions,
            expected_count=payload.num_questions,
            user_id=user_id,
            filename=filename,
            test_type="targeted_practice",
            material_id=payload.material_id,
        )
        response["targeted_topics"] = topics
        return response
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except Exception as error:
        print("TARGETED PRACTICE ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to generate targeted practice.")


# ==========================================
# SUBMIT AND EVALUATE MOCK TEST
# ==========================================


@router.post("/submit")
async def submit_mock_test(
    submission: TestSubmission,
    current_user: dict = Depends(get_current_user),
):
    test_data = mock_tests_collection.find_one(
        {"test_id": submission.test_id, "user_id": current_user["id"]}
    )

    if not test_data:
        raise HTTPException(
            status_code=404,
            detail="Mock test not found or does not belong to you.",
        )

    evaluation = evaluate_submission(
        questions=test_data.get("questions", []),
        answer_key=test_data["answer_key"],
        submitted_answers=submission.answers,
    )
    mastery_updates = update_user_topic_mastery(
        current_user["id"], evaluation["topic_breakdown"]
    )

    result_document = {
        "test_id": submission.test_id,
        "user_id": current_user["id"],
        "test_type": test_data.get("test_type", "mock_test"),
        "material_id": test_data.get("material_id"),
        "filename": test_data["filename"],
        "total_questions": evaluation["total_questions"],
        "attempted": evaluation["attempted"],
        "correct_answers": evaluation["correct_answers"],
        "incorrect_answers": evaluation["incorrect_answers"],
        "score": evaluation["score"],
        "percentage": evaluation["percentage"],
        "topic_breakdown": evaluation["topic_breakdown"],
        "weak_topics": evaluation["weak_topics"],
        "strong_topics": evaluation["strong_topics"],
        "results": evaluation["results"],
        "submitted_at": datetime.now(timezone.utc),
    }

    try:
        saved_result = test_results_collection.insert_one(result_document)
        mock_tests_collection.delete_one(
            {"test_id": submission.test_id, "user_id": current_user["id"]}
        )

        return {
            "success": True,
            "result_id": str(saved_result.inserted_id),
            "test_id": submission.test_id,
            "user_id": current_user["id"],
            "total_questions": evaluation["total_questions"],
            "attempted": evaluation["attempted"],
            "correct_answers": evaluation["correct_answers"],
            "incorrect_answers": evaluation["incorrect_answers"],
            "score": evaluation["score"],
            "percentage": evaluation["percentage"],
            "topic_breakdown": evaluation["topic_breakdown"],
            "weak_topics": evaluation["weak_topics"],
            "strong_topics": evaluation["strong_topics"],
            "mastery_updates": mastery_updates,
            "results": evaluation["results"],
        }
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="This test has already been submitted.")
    except HTTPException:
        raise
    except Exception as error:
        print("TEST SUBMISSION ERROR:", repr(error))
        raise HTTPException(status_code=500, detail="Unable to save test result.")


# ==========================================
# ASSESSMENT HISTORY, DETAILS, WEAK TOPICS & ANALYTICS
# ==========================================


@router.get("/history")
async def get_assessment_history(
    current_user: dict = Depends(get_current_user),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=50),
):
    try:
        user_id = current_user["id"]
        skip = (page - 1) * limit
        query = {"user_id": user_id}

        total_results = test_results_collection.count_documents(query)
        history = (
            test_results_collection.find(query, {"results": 0})
            .sort("submitted_at", -1)
            .skip(skip)
            .limit(limit)
        )

        results = []
        for item in history:
            results.append(
                {
                    "result_id": str(item["_id"]),
                    "test_id": item["test_id"],
                    "test_type": item.get("test_type", "mock_test"),
                    "filename": item.get("filename"),
                    "total_questions": item["total_questions"],
                    "attempted": item["attempted"],
                    "correct_answers": item["correct_answers"],
                    "incorrect_answers": item["incorrect_answers"],
                    "score": item["score"],
                    "percentage": item["percentage"],
                    "weak_topic_names": [
                        w["topic"] for w in item.get("weak_topics", [])
                    ],
                    "submitted_at": (
                        item["submitted_at"].isoformat()
                        if item.get("submitted_at")
                        else None
                    ),
                }
            )

        return {
            "success": True,
            "total_results": total_results,
            "page": page,
            "limit": limit,
            "total_pages": (total_results + limit - 1) // limit,
            "history": results,
        }
    except Exception as error:
        print("ASSESSMENT HISTORY ERROR:", repr(error))
        raise HTTPException(
            status_code=500, detail="Unable to fetch assessment history."
        )


@router.get("/result/{test_id}")
def get_assessment_result_detail(
    test_id: str,
    current_user: dict = Depends(get_current_user),
):
    item = test_results_collection.find_one(
        {"test_id": test_id, "user_id": current_user["id"]}
    )
    if not item:
        raise HTTPException(status_code=404, detail="Test result not found.")

    return {
        "success": True,
        "result_id": str(item["_id"]),
        "test_id": item["test_id"],
        "test_type": item.get("test_type", "mock_test"),
        "filename": item.get("filename"),
        "total_questions": item["total_questions"],
        "attempted": item["attempted"],
        "correct_answers": item["correct_answers"],
        "incorrect_answers": item["incorrect_answers"],
        "score": item["score"],
        "percentage": item["percentage"],
        "topic_breakdown": item.get("topic_breakdown", []),
        "weak_topics": item.get("weak_topics", []),
        "strong_topics": item.get("strong_topics", []),
        "results": item.get("results", []),
        "submitted_at": (
            item["submitted_at"].isoformat() if item.get("submitted_at") else None
        ),
    }


@router.get("/weak-topics")
def get_weak_topics(current_user: dict = Depends(get_current_user)):
    """Return all diagnosed weak/developing topics with transparent reasoning."""
    cursor = topic_mastery_collection.find({"user_id": current_user["id"]}).sort(
        "accuracy_pct", 1
    )
    weak = []
    developing = []
    strong = []

    for item in cursor:
        entry = {
            "topic": item["topic"],
            "accuracy_pct": item["accuracy_pct"],
            "last_accuracy_pct": item.get("last_accuracy_pct"),
            "improvement_delta": item.get("improvement_delta", 0.0),
            "attempts": item.get("attempts", 1),
            "total_questions": item.get("total_questions", 0),
            "correct_answers": item.get("correct_answers", 0),
            "status": item["status"],
            "reason": item.get("reason", ""),
        }
        if item["status"] == "weak":
            weak.append(entry)
        elif item["status"] == "developing":
            developing.append(entry)
        else:
            strong.append(entry)

    return {
        "success": True,
        "weak_topics": weak,
        "developing_topics": developing,
        "strong_topics": strong,
    }


@router.get("/analytics")
def get_assessment_analytics(current_user: dict = Depends(get_current_user)):
    """Measure real learning improvement across initial and follow-up assessments."""
    user_id = current_user["id"]
    tests = list(
        test_results_collection.find({"user_id": user_id}, {"results": 0}).sort(
            "submitted_at", 1
        )
    )
    total_tests = len(tests)
    if total_tests == 0:
        return {
            "success": True,
            "total_tests": 0,
            "average_percentage": 0.0,
            "latest_percentage": None,
            "improvement_since_first": 0.0,
            "trend": [],
        }

    percentages = [t["percentage"] for t in tests]
    avg_pct = round(sum(percentages) / total_tests, 2)
    improvement = round(percentages[-1] - percentages[0], 2) if total_tests > 1 else 0.0

    trend = [
        {
            "test_id": t["test_id"],
            "filename": t.get("filename"),
            "test_type": t.get("test_type", "mock_test"),
            "percentage": t["percentage"],
            "submitted_at": (
                t["submitted_at"].isoformat() if t.get("submitted_at") else None
            ),
        }
        for t in tests[-10:]
    ]

    return {
        "success": True,
        "total_tests": total_tests,
        "average_percentage": avg_pct,
        "latest_percentage": percentages[-1],
        "improvement_since_first": improvement,
        "trend": trend,
    }
