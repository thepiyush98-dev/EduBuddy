import uuid
from datetime import date, datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.security import get_current_user
from app.database.connection import (
    focus_sessions_collection,
    goals_collection,
    habits_collection,
    reflections_collection,
    study_plans_collection,
    tasks_collection,
    topic_mastery_collection,
)
from app.models.growth import (
    DoItTomorrowRequest,
    FocusSessionCreate,
    GoalCreate,
    GoalUpdate,
    HabitCheckinRequest,
    HabitCreate,
    ReflectionCreate,
    StudyPlanRequest,
    TaskCreate,
    TaskUpdate,
)
from app.services.ai_manager import generate_ai_json

router = APIRouter()


def _today_iso() -> str:
    return date.today().isoformat()


def _tomorrow_iso() -> str:
    return (date.today() + timedelta(days=1)).isoformat()


def _serialize_task(t: dict) -> dict:
    return {
        "task_id": t["task_id"],
        "title": t["title"],
        "description": t.get("description", ""),
        "subject": t.get("subject", "General"),
        "priority": t.get("priority", "medium"),
        "due_date": t.get("due_date"),
        "status": t.get("status", "pending"),
        "estimated_minutes": t.get("estimated_minutes", 30),
        "reschedule_count": t.get("reschedule_count", 0),
        "last_rescheduled_reason": t.get("last_rescheduled_reason"),
        "created_at": t["created_at"].isoformat() if t.get("created_at") else None,
    }


# ==========================================
# TASKS & "DO IT TOMORROW"
# ==========================================


@router.post("/tasks", status_code=201)
def create_task(
    payload: TaskCreate,
    current_user: dict = Depends(get_current_user),
):
    task_id = str(uuid.uuid4())
    doc = {
        "task_id": task_id,
        "user_id": current_user["id"],
        "title": payload.title.strip(),
        "description": (payload.description or "").strip(),
        "subject": (payload.subject or "General").strip(),
        "priority": payload.priority,
        "due_date": payload.due_date or _today_iso(),
        "status": "pending",
        "estimated_minutes": payload.estimated_minutes or 30,
        "reschedule_count": 0,
        "reschedule_history": [],
        "created_at": datetime.now(timezone.utc),
    }
    tasks_collection.insert_one(doc)
    return {"success": True, "task": _serialize_task(doc)}


@router.get("/tasks")
def list_tasks(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    due_date: Optional[str] = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    query: dict = {"user_id": current_user["id"]}
    if status:
        query["status"] = status
    if priority:
        query["priority"] = priority
    if due_date:
        query["due_date"] = due_date

    cursor = tasks_collection.find(query).sort("due_date", 1)
    tasks = [_serialize_task(t) for t in cursor]
    return {"success": True, "count": len(tasks), "tasks": tasks}


@router.patch("/tasks/{task_id}")
def update_task(
    task_id: str,
    payload: TaskUpdate,
    current_user: dict = Depends(get_current_user),
):
    updates = {
        k: v
        for k, v in payload.model_dump(exclude_unset=True).items()
        if v is not None
    }
    if not updates:
        raise HTTPException(status_code=400, detail="No task updates provided.")
    updates["updated_at"] = datetime.now(timezone.utc)

    res = tasks_collection.update_one(
        {"task_id": task_id, "user_id": current_user["id"]},
        {"$set": updates},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Task not found.")
    updated = tasks_collection.find_one(
        {"task_id": task_id, "user_id": current_user["id"]}
    )
    return {"success": True, "task": _serialize_task(updated)}


@router.post("/tasks/{task_id}/do-it-tomorrow")
def do_it_tomorrow(
    task_id: str,
    payload: DoItTomorrowRequest = DoItTomorrowRequest(),
    current_user: dict = Depends(get_current_user),
):
    """Reschedule an unfinished task to tomorrow (or chosen date) without stress."""
    task = tasks_collection.find_one(
        {"task_id": task_id, "user_id": current_user["id"]}
    )
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")

    if task.get("status") == "completed":
        raise HTTPException(
            status_code=400, detail="Completed tasks do not need rescheduling."
        )

    new_date = payload.target_date or _tomorrow_iso()
    previous_date = task.get("due_date")
    reason = (payload.reason or "Moved intentionally to manage workload").strip()
    now = datetime.now(timezone.utc)

    tasks_collection.update_one(
        {"task_id": task_id, "user_id": current_user["id"]},
        {
            "$set": {
                "due_date": new_date,
                "last_rescheduled_reason": reason,
                "updated_at": now,
            },
            "$inc": {"reschedule_count": 1},
            "$push": {
                "reschedule_history": {
                    "from_date": previous_date,
                    "to_date": new_date,
                    "reason": reason,
                    "rescheduled_at": now.isoformat(),
                }
            },
        },
    )

    updated = tasks_collection.find_one(
        {"task_id": task_id, "user_id": current_user["id"]}
    )
    return {
        "success": True,
        "message": f"Task moved to {new_date}. Focus on today's priorities!",
        "task": _serialize_task(updated),
    }


@router.delete("/tasks/{task_id}")
def delete_task(
    task_id: str,
    current_user: dict = Depends(get_current_user),
):
    res = tasks_collection.delete_one(
        {"task_id": task_id, "user_id": current_user["id"]}
    )
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found.")
    return {"success": True, "message": "Task deleted."}


# ==========================================
# GOALS & MILESTONES
# ==========================================


@router.post("/goals", status_code=201)
def create_goal(
    payload: GoalCreate,
    current_user: dict = Depends(get_current_user),
):
    goal_id = str(uuid.uuid4())
    milestones = [
        {"id": str(uuid.uuid4())[:8], "title": m.strip(), "done": False}
        for m in payload.milestones
        if m.strip()
    ]
    doc = {
        "goal_id": goal_id,
        "user_id": current_user["id"],
        "title": payload.title.strip(),
        "category": payload.category,
        "target_date": payload.target_date,
        "status": "active",
        "milestones": milestones,
        "created_at": datetime.now(timezone.utc),
    }
    goals_collection.insert_one(doc)
    doc.pop("_id", None)
    doc["created_at"] = doc["created_at"].isoformat()
    return {"success": True, "goal": doc}


@router.get("/goals")
def list_goals(current_user: dict = Depends(get_current_user)):
    cursor = goals_collection.find({"user_id": current_user["id"]}).sort(
        "created_at", -1
    )
    goals = []
    for g in cursor:
        goals.append(
            {
                "goal_id": g["goal_id"],
                "title": g["title"],
                "category": g.get("category", "academic"),
                "target_date": g.get("target_date"),
                "status": g.get("status", "active"),
                "milestones": g.get("milestones", []),
                "created_at": g["created_at"].isoformat() if g.get("created_at") else None,
            }
        )
    return {"success": True, "goals": goals}


@router.patch("/goals/{goal_id}")
def update_goal(
    goal_id: str,
    payload: GoalUpdate,
    current_user: dict = Depends(get_current_user),
):
    updates = {
        k: v
        for k, v in payload.model_dump(exclude_unset=True).items()
        if v is not None
    }
    if not updates:
        raise HTTPException(status_code=400, detail="No goal updates provided.")
    res = goals_collection.update_one(
        {"goal_id": goal_id, "user_id": current_user["id"]},
        {"$set": updates},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Goal not found.")
    g = goals_collection.find_one({"goal_id": goal_id, "user_id": current_user["id"]})
    return {
        "success": True,
        "goal": {
            "goal_id": g["goal_id"],
            "title": g["title"],
            "category": g.get("category", "academic"),
            "target_date": g.get("target_date"),
            "status": g.get("status", "active"),
            "milestones": g.get("milestones", []),
        },
    }


@router.delete("/goals/{goal_id}")
def delete_goal(goal_id: str, current_user: dict = Depends(get_current_user)):
    res = goals_collection.delete_one(
        {"goal_id": goal_id, "user_id": current_user["id"]}
    )
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Goal not found.")
    return {"success": True, "message": "Goal deleted."}


# ==========================================
# HABITS & CHECK-INS
# ==========================================


@router.post("/habits", status_code=201)
def create_habit(
    payload: HabitCreate,
    current_user: dict = Depends(get_current_user),
):
    habit_id = str(uuid.uuid4())
    doc = {
        "habit_id": habit_id,
        "user_id": current_user["id"],
        "name": payload.name.strip(),
        "frequency": payload.frequency,
        "target_per_week": payload.target_per_week,
        "completed_dates": [],
        "created_at": datetime.now(timezone.utc),
    }
    habits_collection.insert_one(doc)
    return {
        "success": True,
        "habit": {
            "habit_id": habit_id,
            "name": doc["name"],
            "frequency": doc["frequency"],
            "target_per_week": doc["target_per_week"],
            "completed_dates": [],
        },
    }


@router.get("/habits")
def list_habits(current_user: dict = Depends(get_current_user)):
    cursor = habits_collection.find({"user_id": current_user["id"]})
    habits = [
        {
            "habit_id": h["habit_id"],
            "name": h["name"],
            "frequency": h.get("frequency", "daily"),
            "target_per_week": h.get("target_per_week", 5),
            "completed_dates": h.get("completed_dates", []),
            "total_checkins": len(h.get("completed_dates", [])),
        }
        for h in cursor
    ]
    return {"success": True, "habits": habits}


@router.post("/habits/{habit_id}/checkin")
def checkin_habit(
    habit_id: str,
    payload: HabitCheckinRequest = HabitCheckinRequest(),
    current_user: dict = Depends(get_current_user),
):
    habit = habits_collection.find_one(
        {"habit_id": habit_id, "user_id": current_user["id"]}
    )
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found.")

    checkin_date = payload.date or _today_iso()
    dates = set(habit.get("completed_dates", []))
    dates.add(checkin_date)
    sorted_dates = sorted(dates)

    habits_collection.update_one(
        {"habit_id": habit_id, "user_id": current_user["id"]},
        {"$set": {"completed_dates": sorted_dates}},
    )
    return {
        "success": True,
        "habit_id": habit_id,
        "completed_dates": sorted_dates,
        "total_checkins": len(sorted_dates),
    }


@router.delete("/habits/{habit_id}")
def delete_habit(habit_id: str, current_user: dict = Depends(get_current_user)):
    res = habits_collection.delete_one(
        {"habit_id": habit_id, "user_id": current_user["id"]}
    )
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Habit not found.")
    return {"success": True, "message": "Habit deleted."}


# ==========================================
# FOCUS SESSIONS & REFLECTIONS
# ==========================================


@router.post("/focus-sessions", status_code=201)
def log_focus_session(
    payload: FocusSessionCreate,
    current_user: dict = Depends(get_current_user),
):
    doc = {
        "session_id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "duration_minutes": payload.duration_minutes,
        "label": payload.label.strip(),
        "pillar": payload.pillar,
        "completed_at": datetime.now(timezone.utc),
    }
    focus_sessions_collection.insert_one(doc)
    return {
        "success": True,
        "session_id": doc["session_id"],
        "duration_minutes": doc["duration_minutes"],
        "label": doc["label"],
        "pillar": doc["pillar"],
    }


@router.get("/focus-sessions")
def list_focus_sessions(current_user: dict = Depends(get_current_user)):
    cursor = focus_sessions_collection.find({"user_id": current_user["id"]}).sort(
        "completed_at", -1
    )
    sessions = [
        {
            "session_id": s["session_id"],
            "duration_minutes": s["duration_minutes"],
            "label": s["label"],
            "pillar": s["pillar"],
            "completed_at": s["completed_at"].isoformat() if s.get("completed_at") else None,
        }
        for s in cursor
    ]
    total_minutes = sum(s["duration_minutes"] for s in sessions)
    return {
        "success": True,
        "total_minutes": total_minutes,
        "sessions": sessions,
    }


@router.post("/reflections", status_code=201)
def create_reflection(
    payload: ReflectionCreate,
    current_user: dict = Depends(get_current_user),
):
    doc = {
        "reflection_id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "date": _today_iso(),
        "went_well": payload.went_well.strip(),
        "to_improve": (payload.to_improve or "").strip(),
        "mood": payload.mood,
        "created_at": datetime.now(timezone.utc),
    }
    reflections_collection.insert_one(doc)
    return {
        "success": True,
        "reflection": {
            "reflection_id": doc["reflection_id"],
            "date": doc["date"],
            "went_well": doc["went_well"],
            "to_improve": doc["to_improve"],
            "mood": doc["mood"],
        },
    }


@router.get("/reflections")
def list_reflections(current_user: dict = Depends(get_current_user)):
    cursor = reflections_collection.find({"user_id": current_user["id"]}).sort(
        "created_at", -1
    )
    reflections = [
        {
            "reflection_id": r["reflection_id"],
            "date": r.get("date"),
            "went_well": r["went_well"],
            "to_improve": r.get("to_improve", ""),
            "mood": r.get("mood", "calm"),
        }
        for r in cursor
    ]
    return {"success": True, "reflections": reflections}


# ==========================================
# AI PERSONALIZED STUDY & REVISION PLAN
# ==========================================


@router.post("/study-plan", status_code=201)
def generate_study_plan(
    payload: StudyPlanRequest,
    current_user: dict = Depends(get_current_user),
):
    """Generate a personalized study & revision schedule combining weak topics and deadlines."""
    user_id = current_user["id"]
    weak_topics = []
    if payload.include_weak_topics:
        weak_cursor = topic_mastery_collection.find(
            {"user_id": user_id, "status": "weak"}
        ).sort("accuracy_pct", 1)
        weak_topics = [f"{w['topic']} ({w['accuracy_pct']}%)" for w in weak_cursor][:5]

    subjects_str = ", ".join(payload.subjects) if payload.subjects else "Core academic subjects"
    weak_str = ", ".join(weak_topics) if weak_topics else "None identified yet"

    prompt = f"""
    You are GENX Personal Study & Revision Planner.
    Create a realistic, non-overwhelming 7-day study & revision plan for a college student.

    Goal / Exam: {payload.exam_or_goal}
    Target Date: {payload.exam_date or "Next 7 days"}
    Daily Study Hours Available: {payload.daily_study_hours}
    Subjects: {subjects_str}
    Diagnosed Weak Topics to Prioritize: {weak_str}

    Return ONLY valid JSON:
    {{
      "plan_title": "Concise plan title",
      "strategy_summary": "Brief supportive approach",
      "schedule": [
        {{
          "day": "Day 1",
          "focus_topic": "Primary topic",
          "tasks": ["Specific task 1", "Specific task 2"],
          "revision_tip": "Short technique tip"
        }}
      ]
    }}
    """
    try:
        plan_data = generate_ai_json(prompt)
        plan_id = str(uuid.uuid4())
        doc = {
            "plan_id": plan_id,
            "user_id": user_id,
            "exam_or_goal": payload.exam_or_goal,
            "exam_date": payload.exam_date,
            "daily_study_hours": payload.daily_study_hours,
            "plan": plan_data,
            "created_at": datetime.now(timezone.utc),
        }
        study_plans_collection.insert_one(doc)
        return {"success": True, "plan_id": plan_id, "plan": plan_data}
    except Exception as error:
        print("STUDY PLAN ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to generate study plan.")
