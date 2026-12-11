from typing import Literal, Optional
from pydantic import BaseModel, Field


class TestSubmission(BaseModel):
    test_id: str
    answers: dict[str, str]


class GenerateFromMaterialRequest(BaseModel):
    material_id: str
    num_questions: int = Field(default=10, ge=1, le=25)
    difficulty: Literal["Easy", "Medium", "Hard", "Mixed"] = "Mixed"
    focus_topics: Optional[list[str]] = None


class TargetedPracticeRequest(BaseModel):
    topics: Optional[list[str]] = None
    material_id: Optional[str] = None
    num_questions: int = Field(default=5, ge=3, le=15)
    difficulty: Literal["Easy", "Medium", "Hard", "Mixed"] = "Medium"
