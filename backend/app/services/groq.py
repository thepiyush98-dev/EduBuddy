from typing import Optional

from groq import Groq

from app.core.config import GROQ_API_KEY, GROQ_MODEL

_groq_client: Optional[Groq] = None


def is_configured() -> bool:
    return bool(GROQ_API_KEY)


def get_groq_client() -> Groq:
    global _groq_client
    if not GROQ_API_KEY:
        raise RuntimeError("GROQ_API_KEY is not configured.")
    if _groq_client is None:
        _groq_client = Groq(api_key=GROQ_API_KEY)
    return _groq_client


def generate_response(
    prompt: str,
    system_instruction: Optional[str] = None,
) -> str:
    """Generate a text completion using Groq as an optional fallback provider."""
    client = get_groq_client()
    messages = []
    if system_instruction:
        messages.append({"role": "system", "content": system_instruction})
    messages.append({"role": "user", "content": prompt})

    completion = client.chat.completions.create(
        model=GROQ_MODEL,
        messages=messages,
    )
    text = completion.choices[0].message.content if completion.choices else None
    if not text:
        raise ValueError("Groq returned an empty response.")
    return text
