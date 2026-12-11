from datetime import date, datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, Depends

from app.core.security import get_current_user
from app.database.connection import (
    career_skills_collection,
    focus_sessions_collection,
    goals_collection,
    habits_collection,
    portfolio_projects_collection,
    saved_interests_collection,
    study_materials_collection,
    tasks_collection,
    test_results_collection,
    topic_mastery_collection,
    users_collection,
    xp_logs_collection,
)
from app.models.mentor import XPEventRequest

router = APIRouter()

DAILY_XP_CAP = 120
GARDEN_STAGES = [
    (600, "Blooming Plant", 5),
    (400, "Mature Plant", 4),
    (250, "Growing Plant", 3),
    (130, "Young Plant", 2),
    (50, "Sprout", 1),
    (0, "Seed", 0),
]


def _compute_garden_stage(xp: int) -> dict:
    for min_xp, name, stage in GARDEN_STAGES:
        if xp >= min_xp:
            return {"stage": stage, "name": name, "xp": xp}
    return {"stage": 0, "name": "Seed", "xp": xp}


@router.get("/overview")
def get_dashboard_overview(current_user: dict = Depends(get_current_user)):
    """Aggregate student progress across all 5 GENX pillars."""
    user_id = current_user["id"]
    today = date.today().isoformat()

    user_doc = users_collection.find_one({"_id": ObjectId(user_id)}) or {}
    total_xp = user_doc.get("xp", 0)

    materials_count = study_materials_collection.count_documents({"user_id": user_id})
    tests_completed = test_results_collection.count_documents({"user_id": user_id})
    weak_topics = list(
        topic_mastery_collection.find({"user_id": user_id, "status": "weak"})
        .sort("accuracy_pct", 1)
        .limit(5)
    )

    pending_tasks = tasks_collection.count_documents(
        {"user_id": user_id, "status": {"$ne": "completed"}}
    )
    due_today = tasks_collection.count_documents(
        {"user_id": user_id, "due_date": today, "status": {"$ne": "completed"}}
    )
    active_goals = goals_collection.count_documents(
        {"user_id": user_id, "status": "active"}
    )
    habits_count = habits_collection.count_documents({"user_id": user_id})
    focus_minutes = sum(
        s.get("duration_minutes", 0)
        for s in focus_sessions_collection.find({"user_id": user_id})
    )

    saved_interests_count = saved_interests_collection.count_documents(
        {"user_id": user_id}
    )
    skills_count = career_skills_collection.count_documents({"user_id": user_id})
    portfolio_count = portfolio_projects_collection.count_documents(
        {"user_id": user_id}
    )

    return {
        "success": True,
        "student": {
            "id": user_id,
            "name": current_user["name"],
            "plan": user_doc.get("plan", "free"),
            "target_career_path": user_doc.get("target_career_path"),
        },
        "garden": _compute_garden_stage(total_xp),
        "pillars": {
            "academics": {
                "study_materials": materials_count,
                "tests_completed": tests_completed,
                "weak_topics_count": len(weak_topics),
                "top_weak_topics": [
                    {"topic": w["topic"], "accuracy_pct": w["accuracy_pct"]}
                    for w in weak_topics
                ],
            },
            "personal_growth": {
                "pending_tasks": pending_tasks,
                "due_today": due_today,
                "active_goals": active_goals,
                "habits_tracked": habits_count,
                "total_focus_minutes": focus_minutes,
            },
            "interests": {
                "saved_interests": saved_interests_count,
            },
            "career": {
                "skills_tracked": skills_count,
                "portfolio_projects": portfolio_count,
            },
        },
    }


@router.post("/xp")
def record_xp_progress(
    payload: XPEventRequest,
    current_user: dict = Depends(get_current_user),
):
    """Record meaningful progress XP with a healthy 120 XP/day cap."""
    user_id = current_user["id"]
    today = date.today().isoformat()

    today_logs = list(xp_logs_collection.find({"user_id": user_id, "date": today}))
    earned_today = sum(log.get("awarded_xp", 0) for log in today_logs)
    remaining = max(0, DAILY_XP_CAP - earned_today)
    awarded = min(payload.amount, remaining)

    if awarded > 0:
        xp_logs_collection.insert_one(
            {
                "user_id": user_id,
                "date": today,
                "pillar": payload.pillar,
                "label": payload.label.strip(),
                "awarded_xp": awarded,
                "created_at": datetime.now(timezone.utc),
            }
        )
        users_collection.update_one(
            {"_id": ObjectId(user_id)},
            {"$inc": {"xp": awarded}},
        )

    user_doc = users_collection.find_one({"_id": ObjectId(user_id)}) or {}
    total_xp = user_doc.get("xp", 0)

    return {
        "success": True,
        "awarded_xp": awarded,
        "daily_xp_used": earned_today + awarded,
        "daily_xp_cap": DAILY_XP_CAP,
        "capped": awarded < payload.amount,
        "garden": _compute_garden_stage(total_xp),
    }
