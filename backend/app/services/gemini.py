import time
from typing import Optional

from google import genai
from google.genai import types

from app.core.config import GEMINI_API_KEY, GEMINI_MODEL

_client: Optional[genai.Client] = None
MODEL_NAME = GEMINI_MODEL
MAX_RETRIES = 3


def get_gemini_client() -> genai.Client:
    """Return a lazily initialized Google GenAI client."""
    global _client
    if _client is None:
        _client = genai.Client(api_key=GEMINI_API_KEY)
    return _client


def generate_response(
    prompt: str,
    system_instruction: Optional[str] = None,
) -> str:
    """Generate a text response from Google Gemini with transient-error retries."""
    client = get_gemini_client()
    config = (
        types.GenerateContentConfig(system_instruction=system_instruction)
        if system_instruction
        else None
    )

    for attempt in range(MAX_RETRIES):
        try:
            response = client.models.generate_content(
                model=MODEL_NAME,
                contents=prompt,
                config=config,
            )

            if not response.text:
                raise ValueError("Gemini returned an empty response.")

            return response.text

        except Exception as error:
            error_message = str(error)
            retryable = any(
                code in error_message
                for code in ["503", "UNAVAILABLE", "429", "500", "502"]
            )

            if not retryable or attempt == MAX_RETRIES - 1:
                raise

            wait_time = 2 ** attempt
            print(
                f"Gemini temporary error. "
                f"Retrying in {wait_time} seconds... "
                f"Attempt {attempt + 1}/{MAX_RETRIES}"
            )
            time.sleep(wait_time)

    raise RuntimeError("Gemini failed after all retry attempts.")
