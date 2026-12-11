from typing import Literal, Optional
from pydantic import BaseModel, Field


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = Field(default="", max_length=1000)
    subject: Optional[str] = Field(default="General", max_length=100)
    priority: Literal["low", "medium", "high"] = "medium"
    due_date: Optional[str] = Field(default=None, description="ISO date YYYY-MM-DD")
    estimated_minutes: Optional[int] = Field(default=30, ge=5, le=480)


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    subject: Optional[str] = Field(default=None, max_length=100)
    priority: Optional[Literal["low", "medium", "high"]] = None
    due_date: Optional[str] = None
    status: Optional[Literal["pending", "in_progress", "completed"]] = None
    estimated_minutes: Optional[int] = Field(default=None, ge=5, le=480)


class DoItTomorrowRequest(BaseModel):
    target_date: Optional[str] = Field(
        default=None,
        description="Optional ISO date YYYY-MM-DD; defaults to tomorrow.",
    )
    reason: Optional[str] = Field(default=None, max_length=300)


class GoalCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    category: Literal["academic", "personal", "habit", "career", "hobby"] = "academic"
    target_date: Optional[str] = None
    milestones: list[str] = Field(default_factory=list)


class GoalUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=200)
    status: Optional[Literal["active", "completed", "paused"]] = None
    milestones: Optional[list[dict]] = None
    target_date: Optional[str] = None


class HabitCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    frequency: Literal["daily", "weekdays", "weekly"] = "daily"
    target_per_week: int = Field(default=5, ge=1, le=7)


class HabitCheckinRequest(BaseModel):
    date: Optional[str] = Field(default=None, description="ISO date YYYY-MM-DD; defaults to today.")


class FocusSessionCreate(BaseModel):
    duration_minutes: int = Field(ge=1, le=180)
    label: str = Field(default="Study Focus", max_length=150)
    pillar: Literal["study", "growth", "interests", "career"] = "study"


class ReflectionCreate(BaseModel):
    went_well: str = Field(min_length=1, max_length=1000)
    to_improve: Optional[str] = Field(default="", max_length=1000)
    mood: Literal["energized", "calm", "tired", "stressed", "focused"] = "calm"


class StudyPlanRequest(BaseModel):
    exam_or_goal: str = Field(min_length=2, max_length=200)
    exam_date: Optional[str] = None
    daily_study_hours: float = Field(default=2.0, ge=0.5, le=12.0)
    subjects: list[str] = Field(default_factory=list)
    include_weak_topics: bool = True
