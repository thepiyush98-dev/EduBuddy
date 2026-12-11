from typing import Optional

from app.services.ai_manager import generate_ai_json


def match_learning_resources(
    topic: str,
    knowledge_level: str,
    struggling_with: Optional[str],
    preferred_types: list[str],
    material_context: Optional[str] = None,
) -> dict:
    """Generate level-matched learning resource recommendations with transparent reasoning."""
    types_str = ", ".join(preferred_types) if preferred_types else "video, pdf, practice"
    gap_text = struggling_with or "Building clear conceptual understanding and practice"
    context_excerpt = (
        f"\nStudent study material context:\n{material_context[:2500]}"
        if material_context
        else ""
    )

    prompt = f"""
    You are GENX Smart Resource Matcher.
    Recommend 5 high-value learning resources tailored to a college student's exact learning gap.

    Topic: {topic}
    Current knowledge level: {knowledge_level}
    Specific struggle / learning gap: {gap_text}
    Preferred resource formats: {types_str}
    {context_excerpt}

    Return ONLY valid JSON in this exact format:
    {{
      "topic": "{topic}",
      "knowledge_level": "{knowledge_level}",
      "recommendations": [
        {{
          "title": "Concise descriptive title of a well-known lecture, course, textbook chapter, or practice set",
          "resource_type": "video",
          "provider_or_source": "e.g. MIT OpenCourseWare / NPTEL / Khan Academy / GeeksforGeeks / Official Docs",
          "difficulty": "{knowledge_level}",
          "estimated_time": "25 mins",
          "why_recommended": "Specific explanation of how this addresses the student's struggle and matches their level",
          "learning_objective_match": "High",
          "search_query": "exact search query the student can use to open this resource"
        }}
      ]
    }}

    Rules:
    - resource_type must be one of: video, course, pdf, practice, article.
    - Never invent fake URLs. Provide reliable provider names and exact search queries instead.
    - Explain transparently why each resource matches the level and gap.
    - Return valid JSON without markdown code fences.
    """

    data = generate_ai_json(prompt)
    recommendations = data.get("recommendations", []) if isinstance(data, dict) else []

    return {
        "topic": topic,
        "knowledge_level": knowledge_level,
        "struggling_with": gap_text,
        "recommendations": recommendations,
        "transparency_note": (
            "Recommendations are AI-matched to your stated level and learning gap. "
            "Verify source depth against your syllabus."
        ),
    }
