from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status
from pwdlib import PasswordHash
from pymongo.errors import DuplicateKeyError

from app.core.security import create_access_token, get_current_user
from app.database.connection import users_collection
from app.models.user import (
    ChangePasswordRequest,
    ContextConsent,
    PlanUpdateRequest,
    UserLogin,
    UserProfileUpdate,
    UserRegister,
)

router = APIRouter()

password_hash = PasswordHash.recommended()

DEFAULT_CONSENT = {
    "study": True,
    "growth": True,
    "interests": True,
    "career": True,
}


def _serialize_user(user_doc: dict) -> dict:
    return {
        "id": str(user_doc["_id"]),
        "name": user_doc["name"],
        "email": user_doc["email"],
        "role": user_doc.get("role", "student"),
        "plan": user_doc.get("plan", "free"),
        "college": user_doc.get("college"),
        "course": user_doc.get("course"),
        "year_of_study": user_doc.get("year_of_study"),
        "target_exam_or_goal": user_doc.get("target_exam_or_goal"),
        "bio": user_doc.get("bio"),
        "theme": user_doc.get("theme", 0),
        "target_career_path": user_doc.get("target_career_path"),
        "context_consent": user_doc.get("context_consent", DEFAULT_CONSENT.copy()),
    }


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_user(user: UserRegister):
    email = user.email.strip().lower()

    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(
            status_code=400,
            detail="Invalid email address.",
        )

    hashed_password = password_hash.hash(user.password)

    new_user = {
        "name": user.name.strip(),
        "email": email,
        "password_hash": hashed_password,
        "role": "student",
        "plan": "free",
        "theme": 0,
        "context_consent": DEFAULT_CONSENT.copy(),
        "created_at": datetime.now(timezone.utc),
    }

    try:
        result = users_collection.insert_one(new_user)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=409,
            detail="Email already registered.",
        )

    return {
        "success": True,
        "message": "User registered successfully!",
        "user_id": str(result.inserted_id),
        "name": new_user["name"],
        "email": new_user["email"],
        "plan": new_user["plan"],
    }


@router.post("/login")
def login_user(user: UserLogin):
    email = user.email.strip().lower()

    existing_user = users_collection.find_one({"email": email})

    if not existing_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not password_hash.verify(user.password, existing_user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    access_token = create_access_token(
        {
            "sub": str(existing_user["_id"]),
            "role": existing_user.get("role", "student"),
        }
    )

    return {
        "success": True,
        "message": "Login successful!",
        "access_token": access_token,
        "token_type": "bearer",
        "user": _serialize_user(existing_user),
    }


@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    user_doc = users_collection.find_one({"_id": ObjectId(current_user["id"])})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found.")

    return {
        "success": True,
        "message": "User authenticated successfully!",
        "user": _serialize_user(user_doc),
    }


@router.patch("/profile")
def update_profile(
    payload: UserProfileUpdate,
    current_user: dict = Depends(get_current_user),
):
    updates = {
        key: value
        for key, value in payload.model_dump(exclude_unset=True).items()
        if value is not None
    }
    if not updates:
        raise HTTPException(status_code=400, detail="No profile fields provided.")

    if "name" in updates:
        updates["name"] = updates["name"].strip()
    updates["updated_at"] = datetime.now(timezone.utc)

    users_collection.update_one(
        {"_id": ObjectId(current_user["id"])},
        {"$set": updates},
    )
    updated_user = users_collection.find_one({"_id": ObjectId(current_user["id"])})
    return {
        "success": True,
        "message": "Profile updated successfully.",
        "user": _serialize_user(updated_user),
    }


@router.patch("/consent")
def update_context_consent(
    consent: ContextConsent,
    current_user: dict = Depends(get_current_user),
):
    """Update student-approved context sharing toggles for the Personal AI Mentor."""
    consent_dict = consent.model_dump()
    users_collection.update_one(
        {"_id": ObjectId(current_user["id"])},
        {
            "$set": {
                "context_consent": consent_dict,
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )
    return {
        "success": True,
        "message": "AI Mentor privacy preferences updated.",
        "context_consent": consent_dict,
    }


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: dict = Depends(get_current_user),
):
    user_doc = users_collection.find_one({"_id": ObjectId(current_user["id"])})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found.")

    if not password_hash.verify(payload.current_password, user_doc["password_hash"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")

    new_hash = password_hash.hash(payload.new_password)
    users_collection.update_one(
        {"_id": ObjectId(current_user["id"])},
        {
            "$set": {
                "password_hash": new_hash,
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )
    return {"success": True, "message": "Password updated successfully."}


@router.patch("/plan")
def update_subscription_plan(
    payload: PlanUpdateRequest,
    current_user: dict = Depends(get_current_user),
):
    users_collection.update_one(
        {"_id": ObjectId(current_user["id"])},
        {"$set": {"plan": payload.plan, "updated_at": datetime.now(timezone.utc)}},
    )
    return {
        "success": True,
        "message": f"Subscription plan updated to {payload.plan}.",
        "plan": payload.plan,
    }
