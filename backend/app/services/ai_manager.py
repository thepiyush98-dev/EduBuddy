import json
from typing import Any, Optional

from app.services import gemini, groq, openrouter


def strip_markdown_fences(raw_text: str) -> str:
    """Remove optional ```json ... ``` markdown code fences from AI output."""
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.splitlines()
        if lines:
            lines = lines[1:]
        if lines and lines[-1].strip().startswith("```"):
            lines = lines[:-1]
        cleaned = "\n".join(lines).strip()
    return cleaned


def generate_ai_response(
    prompt: str,
    system_instruction: Optional[str] = None,
) -> str:
    """Call Google Gemini as primary AI provider, falling back to Groq/OpenRouter if configured."""
    errors: list[str] = []

    try:
        result = gemini.generate_response(prompt, system_instruction=system_instruction)
        if result and result.strip():
            return result.strip()
    except Exception as err:
        errors.append(f"gemini: {err!r}")

    if groq.is_configured():
        try:
            result = groq.generate_response(prompt, system_instruction=system_instruction)
            if result and result.strip():
                return result.strip()
        except Exception as err:
            errors.append(f"groq: {err!r}")

    if openrouter.is_configured():
        try:
            result = openrouter.generate_response(
                prompt, system_instruction=system_instruction
            )
            if result and result.strip():
                return result.strip()
        except Exception as err:
            errors.append(f"openrouter: {err!r}")

    raise RuntimeError("All configured AI providers failed: " + "; ".join(errors))


def generate_ai_json(
    prompt: str,
    system_instruction: Optional[str] = None,
) -> Any:
    """Generate and parse structured JSON from the AI manager."""
    raw = generate_ai_response(prompt, system_instruction=system_instruction)
    cleaned = strip_markdown_fences(raw)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        # Attempt to slice the outermost JSON object or array if extra prose was added
        first_brace = cleaned.find("{")
        last_brace = cleaned.rfind("}")
        if first_brace != -1 and last_brace > first_brace:
            return json.loads(cleaned[first_brace : last_brace + 1])
        first_bracket = cleaned.find("[")
        last_bracket = cleaned.rfind("]")
        if first_bracket != -1 and last_bracket > first_bracket:
            return json.loads(cleaned[first_bracket : last_bracket + 1])
        raise ValueError("AI response could not be parsed as valid JSON.")
