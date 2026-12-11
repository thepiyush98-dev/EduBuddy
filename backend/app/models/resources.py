from typing import Literal, Optional
from pydantic import BaseModel, Field


class ResourceRecommendRequest(BaseModel):
    topic: str = Field(min_length=2, max_length=200)
    knowledge_level: Literal["beginner", "intermediate", "advanced"] = "beginner"
    struggling_with: Optional[str] = Field(default=None, max_length=400)
    preferred_types: list[Literal["video", "course", "pdf", "practice", "article"]] = Field(
        default_factory=lambda: ["video", "pdf", "practice"]
    )
    material_id: Optional[str] = None


class SaveResourceRequest(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    resource_type: Literal["video", "course", "pdf", "practice", "article"] = "article"
    topic: str = Field(min_length=1, max_length=150)
    url: Optional[str] = Field(default=None, max_length=500)
    difficulty: Literal["beginner", "intermediate", "advanced"] = "beginner"
    why_recommended: Optional[str] = Field(default=None, max_length=500)
