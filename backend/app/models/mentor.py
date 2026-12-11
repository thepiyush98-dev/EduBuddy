from typing import Literal, Optional
from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=5000)
    thread_id: Optional[str] = None
    use_context: bool = True


class XPEventRequest(BaseModel):
    pillar: Literal["study", "growth", "interests", "career", "mentor"]
    amount: int = Field(ge=1, le=50)
    label: str = Field(min_length=2, max_length=200)
