from typing import Literal, Optional
from pydantic import BaseModel, Field


class ContextConsent(BaseModel):
    """Student-controlled privacy toggles for what the Personal AI Mentor can read."""

    study: bool = True
    growth: bool = True
    interests: bool = True
    career: bool = True


class UserRegister(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: str
    password: str


class UserProfileUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    college: Optional[str] = Field(default=None, max_length=150)
    course: Optional[str] = Field(default=None, max_length=120)
    year_of_study: Optional[str] = Field(default=None, max_length=40)
    target_exam_or_goal: Optional[str] = Field(default=None, max_length=200)
    bio: Optional[str] = Field(default=None, max_length=500)
    theme: Optional[int] = Field(default=None, ge=0, le=5)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=8, max_length=128)


class PlanUpdateRequest(BaseModel):
    plan: Literal["free", "premium"]
