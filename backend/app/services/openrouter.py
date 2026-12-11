from typing import Optional

import httpx

from app.core.config import OPENROUTER_API_KEY, OPENROUTER_MODEL

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"


def is_configured() -> bool:
    return bool(OPENROUTER_API_KEY)


def generate_response(
    prompt: str,
    system_instruction: Optional[str] = None,
) -> str:
    """Generate a text completion via OpenRouter as an optional fallback provider."""
    if not OPENROUTER_API_KEY:
        raise RuntimeError("OPENROUTER_API_KEY is not configured.")

    messages = []
    if system_instruction:
        messages.append({"role": "system", "content": system_instruction})
    messages.append({"role": "user", "content": prompt})

    response = httpx.post(
        OPENROUTER_URL,
        headers={
            "Authorization": f"Bearer {OPENROUTER_API_KEY}",
            "Content-Type": "application/json",
        },
        json={
            "model": OPENROUTER_MODEL,
            "messages": messages,
        },
        timeout=30.0,
    )
    response.raise_for_status()
    data = response.json()
    choices = data.get("choices") or []
    text = choices[0].get("message", {}).get("content") if choices else None
    if not text:
        raise ValueError("OpenRouter returned an empty response.")
    return text
