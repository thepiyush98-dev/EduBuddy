from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.security import get_current_user
from app.database.connection import saved_interests_collection
from app.models.interests import BookmarkInterestRequest, InterestDiscoverRequest
from app.services.ai_manager import generate_ai_json

router = APIRouter()

CURATED_INTEREST_ITEMS = [
    {
        "item_id": "int-creative-writing",
        "title": "Micro-Story & Technical Blogging",
        "category": "creative",
        "item_type": "hobby",
        "time_commitment": "2 hrs/week",
        "description": "Sharpen clarity and storytelling by writing 300-word weekly reflections or explainers.",
    },
    {
        "item_id": "int-open-source",
        "title": "Campus Open-Source Builders Club",
        "category": "technical",
        "item_type": "club",
        "time_commitment": "3 hrs/week",
        "description": "Collaborate with peers on student tools, documentation, and beginner-friendly issues.",
    },
    {
        "item_id": "int-hackathon-sprint",
        "title": "Weekend Student Innovation Hackathon",
        "category": "technical",
        "item_type": "competition",
        "time_commitment": "Weekend event",
        "description": "Build a working prototype with a small team to solve a real campus or community challenge.",
    },
    {
        "item_id": "int-sketching",
        "title": "Observational Sketching & Mind-Mapping",
        "category": "creative",
        "item_type": "hobby",
        "time_commitment": "15 mins/day",
        "description": "Unwind between study blocks while strengthening visual thinking and memory.",
    },
    {
        "item_id": "int-debate-society",
        "title": "Public Speaking & Debate Circle",
        "category": "cultural",
        "item_type": "club",
        "time_commitment": "2 hrs/week",
        "description": "Practise structured argumentation, active listening, and confident presentation.",
    },
    {
        "item_id": "int-astronomy",
        "title": "Night-Sky Stargazing & Citizen Science",
        "category": "community",
        "item_type": "challenge",
        "time_commitment": "1 hr/week",
        "description": "Explore constellations and contribute observations to open astronomy projects.",
    },
]


@router.get("/explore")
def explore_interests(
    category: Optional[str] = Query(default=None),
    item_type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
):
    """Pillar 3: Browse curated hobbies, clubs, events, and student challenges."""
    items = CURATED_INTEREST_ITEMS
    if category:
        items = [i for i in items if i["category"].lower() == category.lower()]
    if item_type:
        items = [i for i in items if i["item_type"].lower() == item_type.lower()]
    if search:
        q = search.strip().lower()
        items = [
            i
            for i in items
            if q in i["title"].lower() or q in i["description"].lower()
        ]
    return {"success": True, "count": len(items), "items": items}


@router.post("/discover")
def discover_personalized_interests(
    payload: InterestDiscoverRequest,
    current_user: dict = Depends(get_current_user),
):
    """AI-assisted discovery of hobbies, clubs, competitions, and collaborative activities."""
    interests_str = (
        ", ".join(payload.current_interests)
        if payload.current_interests
        else "curious college student open to new experiences"
    )
    prompt = f"""
    You are GENX Pillar 3 Guide (Interests & Hobbies).
    Suggest 4 engaging extracurriculars, hobbies, clubs, or student competitions tailored to this student.

    Current interests: {interests_str}
    Preferred category: {payload.preferred_category}
    Weekly free hours: {payload.weekly_free_hours}
    Personal goal: {payload.goal or "Explore balanced creative and collaborative activities"}

    Return ONLY valid JSON:
    {{
      "suggestions": [
        {{
          "title": "Activity or hobby name",
          "category": "creative | technical | cultural | community | wellness",
          "item_type": "hobby | club | event | competition | challenge",
          "why_it_fits": "Why this fits the student's interests and weekly time budget",
          "first_step": "One concrete 15-minute way to start this week"
        }}
      ]
    }}
    """
    try:
        data = generate_ai_json(prompt)
        return {
            "success": True,
            "suggestions": data.get("suggestions", []),
        }
    except Exception as error:
        print("INTEREST DISCOVER ERROR:", repr(error))
        raise HTTPException(
            status_code=502, detail="Unable to generate interest suggestions."
        )


@router.post("/bookmark", status_code=201)
def bookmark_interest(
    payload: BookmarkInterestRequest,
    current_user: dict = Depends(get_current_user),
):
    doc = {
        "user_id": current_user["id"],
        "item_id": payload.item_id.strip(),
        "title": payload.title.strip(),
        "category": payload.category.strip(),
        "item_type": payload.item_type,
        "notes": (payload.notes or "").strip(),
        "saved_at": datetime.now(timezone.utc),
    }
    saved_interests_collection.update_one(
        {"user_id": current_user["id"], "item_id": doc["item_id"]},
        {"$set": doc},
        upsert=True,
    )
    return {"success": True, "message": "Interest bookmarked.", "item": doc["title"]}


@router.get("/saved")
def list_saved_interests(current_user: dict = Depends(get_current_user)):
    cursor = saved_interests_collection.find({"user_id": current_user["id"]}).sort(
        "saved_at", -1
    )
    items = [
        {
            "item_id": i["item_id"],
            "title": i["title"],
            "category": i["category"],
            "item_type": i.get("item_type", "hobby"),
            "notes": i.get("notes", ""),
            "saved_at": i["saved_at"].isoformat() if i.get("saved_at") else None,
        }
        for i in cursor
    ]
    return {"success": True, "count": len(items), "saved_interests": items}


@router.delete("/saved/{item_id}")
def remove_saved_interest(
    item_id: str,
    current_user: dict = Depends(get_current_user),
):
    res = saved_interests_collection.delete_one(
        {"user_id": current_user["id"], "item_id": item_id}
    )
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Saved interest not found.")
    return {"success": True, "message": "Interest removed from saved list."}
