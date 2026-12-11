from typing import Literal, Optional
from pydantic import BaseModel, Field


class InterestDiscoverRequest(BaseModel):
    current_interests: list[str] = Field(default_factory=list)
    preferred_category: Optional[
        Literal["creative", "technical", "cultural", "community", "wellness", "any"]
    ] = "any"
    weekly_free_hours: float = Field(default=3.0, ge=0.5, le=30.0)
    goal: Optional[str] = Field(default=None, max_length=300)


class BookmarkInterestRequest(BaseModel):
    item_id: str = Field(min_length=1, max_length=100)
    title: str = Field(min_length=1, max_length=200)
    category: str = Field(min_length=1, max_length=80)
    item_type: Literal["hobby", "club", "event", "competition", "challenge"] = "hobby"
    notes: Optional[str] = Field(default="", max_length=500)
