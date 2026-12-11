from typing import Literal, Optional
from pydantic import BaseModel, Field


class CreateStudyMaterialRequest(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    subject: str = Field(default="General", min_length=1, max_length=100)
    content: str = Field(min_length=20, max_length=100000)


class StudySummarizeRequest(BaseModel):
    mode: Literal["short", "detailed"] = "detailed"


class StudyMCQRequest(BaseModel):
    count: int = Field(default=10, ge=1, le=25)
    difficulty: Literal["Easy", "Medium", "Hard", "Mixed"] = "Mixed"


class ExplainTopicRequest(BaseModel):
    topic: str = Field(min_length=2, max_length=200)
    material_id: Optional[str] = None
    level: Literal["beginner", "intermediate", "advanced"] = "beginner"
    question: Optional[str] = Field(default=None, max_length=1000)


class RevisionMaterialRequest(BaseModel):
    material_id: Optional[str] = None
    topic: Optional[str] = Field(default=None, max_length=200)
    content: Optional[str] = Field(default=None, max_length=30000)
    flashcard_count: int = Field(default=8, ge=3, le=20)
