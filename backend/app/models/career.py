from typing import Literal, Optional
from pydantic import BaseModel, Field


class TargetCareerPathRequest(BaseModel):
    path_id: str = Field(min_length=1, max_length=100)
    title: Optional[str] = Field(default=None, max_length=150)


class CareerSkillCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    category: str = Field(default="Technical", max_length=80)
    status: Literal["to_learn", "developing", "completed"] = "to_learn"
    notes: Optional[str] = Field(default="", max_length=500)


class CareerSkillUpdate(BaseModel):
    status: Optional[Literal["to_learn", "developing", "completed"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class PortfolioProjectCreate(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    description: str = Field(min_length=5, max_length=1500)
    skills_used: list[str] = Field(default_factory=list)
    link: Optional[str] = Field(default=None, max_length=400)
    status: Literal["planned", "in_progress", "completed"] = "in_progress"


class PortfolioProjectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=150)
    description: Optional[str] = Field(default=None, min_length=5, max_length=1500)
    skills_used: Optional[list[str]] = None
    link: Optional[str] = Field(default=None, max_length=400)
    status: Optional[Literal["planned", "in_progress", "completed"]] = None


class CareerGuidanceRequest(BaseModel):
    target_role: str = Field(min_length=2, max_length=150)
    current_skills: list[str] = Field(default_factory=list)
    year_of_study: Optional[str] = Field(default="Undergraduate", max_length=60)
    question: Optional[str] = Field(default=None, max_length=1000)


class ResumeReviewRequest(BaseModel):
    target_role: str = Field(min_length=2, max_length=150)
    resume_text: str = Field(min_length=30, max_length=15000)


class InterviewPrepRequest(BaseModel):
    target_role: str = Field(min_length=2, max_length=150)
    interview_type: Literal["technical", "behavioral", "mixed"] = "mixed"
    draft_answer: Optional[str] = Field(default=None, max_length=3000)
    question_being_answered: Optional[str] = Field(default=None, max_length=500)
