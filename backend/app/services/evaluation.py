from datetime import datetime, timezone

from app.database.connection import topic_mastery_collection

WEAK_TOPIC_THRESHOLD = 70.0


def evaluate_submission(
    questions: list[dict],
    answer_key: dict,
    submitted_answers: dict[str, str],
) -> dict:
    """Evaluate submitted answers and produce topic-level weakness diagnostics."""
    question_meta = {str(q.get("id")): q for q in questions}
    score = 0
    results = []
    topic_stats: dict[str, dict] = {}

    for question_id, correct_data in answer_key.items():
        correct_answer = correct_data["correct_answer"]
        selected_answer = submitted_answers.get(question_id)
        is_correct = selected_answer == correct_answer
        meta = question_meta.get(str(question_id), {})
        topic = (
            correct_data.get("topic")
            or meta.get("topic")
            or "General"
        ).strip() or "General"
        difficulty = correct_data.get("difficulty") or meta.get("difficulty") or "Medium"

        if is_correct:
            score += 1

        bucket = topic_stats.setdefault(
            topic,
            {"topic": topic, "total": 0, "correct": 0, "incorrect": 0, "missed_ids": []},
        )
        bucket["total"] += 1
        if is_correct:
            bucket["correct"] += 1
        else:
            bucket["incorrect"] += 1
            bucket["missed_ids"].append(question_id)

        results.append(
            {
                "question_id": question_id,
                "topic": topic,
                "difficulty": difficulty,
                "selected_answer": selected_answer,
                "correct_answer": correct_answer,
                "is_correct": is_correct,
                "explanation": correct_data["explanation"],
            }
        )

    total_questions = len(answer_key)
    percentage = round((score / total_questions) * 100, 2) if total_questions else 0.0
    attempted = sum(1 for answer in submitted_answers.values() if answer)
    incorrect = max(0, attempted - score)

    topic_breakdown = []
    weak_topics = []
    strong_topics = []

    for stats in topic_stats.values():
        accuracy_pct = round((stats["correct"] / stats["total"]) * 100, 2)
        if accuracy_pct < WEAK_TOPIC_THRESHOLD:
            status = "weak"
        elif accuracy_pct < 85.0:
            status = "needs_review"
        else:
            status = "strong"

        entry = {
            "topic": stats["topic"],
            "total_questions": stats["total"],
            "correct": stats["correct"],
            "incorrect": stats["incorrect"],
            "accuracy_pct": accuracy_pct,
            "status": status,
        }
        topic_breakdown.append(entry)

        if accuracy_pct < WEAK_TOPIC_THRESHOLD:
            weak_topics.append(
                {
                    **entry,
                    "reason": (
                        f"Scored {stats['correct']}/{stats['total']} ({accuracy_pct}%) "
                        f"on '{stats['topic']}' — below the {int(WEAK_TOPIC_THRESHOLD)}% mastery target."
                    ),
                    "recommended_action": (
                        f"Review simplified notes for '{stats['topic']}' and take a targeted 5-question practice set."
                    ),
                }
            )
        else:
            strong_topics.append(entry)

    weak_topics.sort(key=lambda item: item["accuracy_pct"])
    topic_breakdown.sort(key=lambda item: item["accuracy_pct"])

    return {
        "total_questions": total_questions,
        "attempted": attempted,
        "correct_answers": score,
        "incorrect_answers": incorrect,
        "score": f"{score}/{total_questions}",
        "percentage": percentage,
        "results": results,
        "topic_breakdown": topic_breakdown,
        "weak_topics": weak_topics,
        "strong_topics": strong_topics,
    }


def update_user_topic_mastery(user_id: str, topic_breakdown: list[dict]) -> list[dict]:
    """Persist cumulative per-topic mastery in MongoDB to track improvement over time."""
    updated_records = []
    now = datetime.now(timezone.utc)

    for entry in topic_breakdown:
        topic_name = entry["topic"]
        topic_key = topic_name.strip().lower()
        existing = topic_mastery_collection.find_one(
            {"user_id": user_id, "topic_key": topic_key}
        )

        prev_total = existing.get("total_questions", 0) if existing else 0
        prev_correct = existing.get("correct_answers", 0) if existing else 0
        prev_accuracy = existing.get("accuracy_pct") if existing else None

        new_total = prev_total + entry["total_questions"]
        new_correct = prev_correct + entry["correct"]
        cumulative_pct = round((new_correct / new_total) * 100, 2) if new_total else 0.0
        improvement_delta = (
            round(entry["accuracy_pct"] - prev_accuracy, 2)
            if prev_accuracy is not None
            else 0.0
        )

        if cumulative_pct < WEAK_TOPIC_THRESHOLD:
            status = "weak"
            reason = (
                f"Cumulative mastery is {cumulative_pct}% ({new_correct}/{new_total} correct), "
                f"below {int(WEAK_TOPIC_THRESHOLD)}%."
            )
        elif cumulative_pct < 85.0:
            status = "developing"
            reason = f"Cumulative mastery is {cumulative_pct}% — improving with practice."
        else:
            status = "strong"
            reason = f"Strong mastery at {cumulative_pct}% ({new_correct}/{new_total} correct)."

        doc = {
            "user_id": user_id,
            "topic_key": topic_key,
            "topic": topic_name,
            "total_questions": new_total,
            "correct_answers": new_correct,
            "accuracy_pct": cumulative_pct,
            "last_accuracy_pct": entry["accuracy_pct"],
            "improvement_delta": improvement_delta,
            "attempts": (existing.get("attempts", 0) if existing else 0) + 1,
            "status": status,
            "reason": reason,
            "updated_at": now,
        }

        if existing:
            topic_mastery_collection.update_one(
                {"user_id": user_id, "topic_key": topic_key},
                {"$set": doc},
            )
        else:
            topic_mastery_collection.insert_one(doc)

        updated_records.append(
            {
                "topic": topic_name,
                "accuracy_pct": cumulative_pct,
                "last_accuracy_pct": entry["accuracy_pct"],
                "improvement_delta": improvement_delta,
                "status": status,
                "reason": reason,
            }
        )

    return updated_records
