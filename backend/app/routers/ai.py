import uuid
from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException

from app.core.security import get_current_user
from app.database.connection import (
    career_skills_collection,
    mentor_threads_collection,
    saved_interests_collection,
    study_materials_collection,
    tasks_collection,
    topic_mastery_collection,
    users_collection,
)
from app.models.mentor import ChatRequest
from app.services.ai_manager import generate_ai_response

router = APIRouter()

DEFAULT_CONSENT = {
    "study": True,
    "growth": True,
    "interests": True,
    "career": True,
}


def _gather_consented_context(user_id: str) -> tuple[str, list[str], list[dict]]:
    """Build student context strictly from pillars the student approved."""
    user_doc = users_collection.find_one({"_id": ObjectId(user_id)}) or {}
    consent = user_doc.get("context_consent", DEFAULT_CONSENT)

    used_pillars = []
    context_sections = []
    suggested_actions = []

    if consent.get("study", True):
        used_pillars.append("study")
        weak = list(
            topic_mastery_collection.find({"user_id": user_id, "status": "weak"})
            .sort("accuracy_pct", 1)
            .limit(3)
        )
        materials = list(
            study_materials_collection.find({"user_id": user_id})
            .sort("created_at", -1)
            .limit(3)
        )
        weak_str = (
            ", ".join(f"{w['topic']} ({w['accuracy_pct']}%)" for w in weak)
            or "No weak topics flagged yet"
        )
        mat_str = ", ".join(m.get("title") or m.get("filename") or "Material" for m in materials) or "None"
        context_sections.append(f"- Study & Academics: Weak topics=[{weak_str}]; Materials=[{mat_str}]")
        if weak:
            suggested_actions.append(
                {
                    "pillar": "study",
                    "label": f"Practise weak topic: {weak[0]['topic']}",
                    "endpoint": "/api/assessment/targeted-practice",
                }
            )

    if consent.get("growth", True):
        used_pillars.append("growth")
        open_tasks = list(
            tasks_collection.find(
                {"user_id": user_id, "status": {"$ne": "completed"}}
            ).limit(5)
        )
        task_str = ", ".join(t["title"] for t in open_tasks) or "No pending tasks"
        context_sections.append(f"- Personal Growth: Pending tasks=[{task_str}]")
        if open_tasks:
            suggested_actions.append(
                {
                    "pillar": "growth",
                    "label": f"Review pending task: {open_tasks[0]['title']}",
                    "endpoint": "/api/growth/tasks",
                }
            )

    if consent.get("interests", True):
        used_pillars.append("interests")
        saved = list(saved_interests_collection.find({"user_id": user_id}).limit(4))
        interest_str = ", ".join(s["title"] for s in saved) or "None saved yet"
        context_sections.append(f"- Interests & Hobbies: Saved=[{interest_str}]")

    if consent.get("career", True):
        used_pillars.append("career")
        target_path = user_doc.get("target_career_path") or "Not selected yet"
        dev_skills = list(
            career_skills_collection.find(
                {"user_id": user_id, "status": {"$ne": "completed"}}
            ).limit(4)
        )
        skills_str = ", ".join(s["name"] for s in dev_skills) or "None added yet"
        context_sections.append(
            f"- Career & Future: Target path={target_path}; Skills in progress=[{skills_str}]"
        )

    return "\n".join(context_sections), used_pillars, suggested_actions


@router.post("/chat")
def chat_with_genx(
    request: ChatRequest,
    current_user: dict = Depends(get_current_user),
):
    """Pillar 5: Context-aware Personal AI Mentor chat respecting student consent."""
    user_id = current_user["id"]
    thread_id = request.thread_id or str(uuid.uuid4())
    now = datetime.now(timezone.utc)

    existing_thread = mentor_threads_collection.find_one(
        {"thread_id": thread_id, "user_id": user_id}
    )
    history_messages = existing_thread.get("messages", []) if existing_thread else []

    context_text = ""
    used_pillars = []
    suggested_actions = []
    if request.use_context:
        context_text, used_pillars, suggested_actions = _gather_consented_context(user_id)

    recent_history = "\n".join(
        f"{m['role'].upper()}: {m['content']}" for m in history_messages[-6:]
    )

    system_instruction = (
        "You are GENX Personal AI Mentor for college students. "
        "Support the student warmly, concisely, and practically across academics, personal growth, "
        "interests, and career readiness. Respect student autonomy—offer actionable next steps "
        "without pressuring or shaming."
    )

    prompt_parts = [f"Student name: {current_user['name']}"]
    if context_text:
        prompt_parts.append(f"Student-approved ecosystem context:\n{context_text}")
    if recent_history:
        prompt_parts.append(f"Recent conversation:\n{recent_history}")
    prompt_parts.append(f"Student message: {request.message}")

    try:
        answer = generate_ai_response(
            "\n\n".join(prompt_parts),
            system_instruction=system_instruction,
        )

        new_entries = [
            {"role": "user", "content": request.message, "timestamp": now.isoformat()},
            {"role": "assistant", "content": answer, "timestamp": datetime.now(timezone.utc).isoformat()},
        ]

        if existing_thread:
            mentor_threads_collection.update_one(
                {"thread_id": thread_id, "user_id": user_id},
                {
                    "$set": {"updated_at": datetime.now(timezone.utc)},
                    "$push": {"messages": {"$each": new_entries}},
                },
            )
        else:
            mentor_threads_collection.insert_one(
                {
                    "thread_id": thread_id,
                    "user_id": user_id,
                    "title": request.message[:60],
                    "messages": new_entries,
                    "created_at": now,
                    "updated_at": now,
                }
            )

        return {
            "success": True,
            "user_id": user_id,
            "thread_id": thread_id,
            "user_message": request.message,
            "ai_response": answer,
            "used_context_pillars": used_pillars,
            "suggested_actions": suggested_actions,
        }
    except HTTPException:
        raise
    except Exception as error:
        print("AI MENTOR ERROR:", repr(error))
        raise HTTPException(
            status_code=502,
            detail="GENX AI is temporarily unavailable",
        )


@router.get("/threads")
def list_mentor_threads(current_user: dict = Depends(get_current_user)):
    cursor = mentor_threads_collection.find(
        {"user_id": current_user["id"]},
        {"messages": 0},
    ).sort("updated_at", -1)
    threads = [
        {
            "thread_id": t["thread_id"],
            "title": t.get("title", "Mentor Conversation"),
            "updated_at": t["updated_at"].isoformat() if t.get("updated_at") else None,
        }
        for t in cursor
    ]
    return {"success": True, "threads": threads}


@router.get("/threads/{thread_id}")
def get_mentor_thread(
    thread_id: str,
    current_user: dict = Depends(get_current_user),
):
    thread = mentor_threads_collection.find_one(
        {"thread_id": thread_id, "user_id": current_user["id"]}
    )
    if not thread:
        raise HTTPException(status_code=404, detail="Conversation thread not found.")
    return {
        "success": True,
        "thread_id": thread["thread_id"],
        "title": thread.get("title"),
        "messages": thread.get("messages", []),
    }


@router.delete("/threads/{thread_id}")
def delete_mentor_thread(
    thread_id: str,
    current_user: dict = Depends(get_current_user),
):
    res = mentor_threads_collection.delete_one(
        {"thread_id": thread_id, "user_id": current_user["id"]}
    )
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Conversation thread not found.")
    return {"success": True, "message": "Thread deleted."}


@router.get("/mentor/insights")
def get_mentor_insights(current_user: dict = Depends(get_current_user)):
    """Provide non-intrusive, student-controlled next-step insights across consented pillars."""
    context_text, used_pillars, suggested_actions = _gather_consented_context(
        current_user["id"]
    )
    return {
        "success": True,
        "used_context_pillars": used_pillars,
        "context_summary": context_text,
        "recommendations": suggested_actions,
        "note": "You can turn context pillars on or off anytime via PATCH /api/auth/consent.",
    }
