import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

from app.core.security import get_current_user
from app.database.connection import saved_resources_collection, study_materials_collection
from app.models.resources import ResourceRecommendRequest, SaveResourceRequest
from app.services.resource_matcher import match_learning_resources

router = APIRouter()


@router.post("/recommend")
def recommend_resources(
    payload: ResourceRecommendRequest,
    current_user: dict = Depends(get_current_user),
):
    """Smart Resource Matching tailored to topic, knowledge level, and specific learning gap."""
    material_context = None
    if payload.material_id:
        material = study_materials_collection.find_one(
            {"material_id": payload.material_id, "user_id": current_user["id"]}
        )
        if not material:
            raise HTTPException(status_code=404, detail="Study material not found.")
        material_context = material.get("extracted_text")

    try:
        result = match_learning_resources(
            topic=payload.topic,
            knowledge_level=payload.knowledge_level,
            struggling_with=payload.struggling_with,
            preferred_types=payload.preferred_types,
            material_context=material_context,
        )
        return {"success": True, **result}
    except Exception as error:
        print("RESOURCE MATCH ERROR:", repr(error))
        raise HTTPException(
            status_code=502, detail="Unable to generate resource recommendations."
        )


@router.post("/save", status_code=201)
def save_resource(
    payload: SaveResourceRequest,
    current_user: dict = Depends(get_current_user),
):
    resource_id = str(uuid.uuid4())
    doc = {
        "resource_id": resource_id,
        "user_id": current_user["id"],
        "title": payload.title.strip(),
        "resource_type": payload.resource_type,
        "topic": payload.topic.strip(),
        "url": payload.url,
        "difficulty": payload.difficulty,
        "why_recommended": payload.why_recommended,
        "created_at": datetime.now(timezone.utc),
    }
    saved_resources_collection.insert_one(doc)
    return {
        "success": True,
        "resource_id": resource_id,
        "title": doc["title"],
    }


@router.get("/saved")
def list_saved_resources(current_user: dict = Depends(get_current_user)):
    cursor = saved_resources_collection.find({"user_id": current_user["id"]}).sort(
        "created_at", -1
    )
    items = [
        {
            "resource_id": r["resource_id"],
            "title": r["title"],
            "resource_type": r["resource_type"],
            "topic": r["topic"],
            "url": r.get("url"),
            "difficulty": r.get("difficulty"),
            "why_recommended": r.get("why_recommended"),
            "created_at": r["created_at"].isoformat() if r.get("created_at") else None,
        }
        for r in cursor
    ]
    return {"success": True, "count": len(items), "resources": items}


@router.delete("/saved/{resource_id}")
def delete_saved_resource(
    resource_id: str,
    current_user: dict = Depends(get_current_user),
):
    res = saved_resources_collection.delete_one(
        {"resource_id": resource_id, "user_id": current_user["id"]}
    )
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Saved resource not found.")
    return {"success": True, "message": "Saved resource removed."}
