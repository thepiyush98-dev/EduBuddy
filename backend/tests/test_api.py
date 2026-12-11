import io
import unittest
from datetime import date, timedelta
from unittest.mock import patch

from bson import ObjectId
from fastapi.testclient import TestClient
from pymongo.errors import DuplicateKeyError

from app.database.connection import (
    reset_database_override,
    set_database_override,
)
from app.main import app


# ==========================================
# LIGHTWEIGHT IN-MEMORY MONGODB TEST DOUBLE
# ==========================================


class FakeInsertResult:
    def __init__(self, inserted_id):
        self.inserted_id = inserted_id


class FakeUpdateResult:
    def __init__(self, matched_count: int):
        self.matched_count = matched_count


class FakeDeleteResult:
    def __init__(self, deleted_count: int):
        self.deleted_count = deleted_count


class FakeCursor:
    def __init__(self, docs: list[dict], projection: dict | None = None):
        self._docs = docs
        self._projection = projection

    def sort(self, field: str, direction: int = 1):
        reverse = direction == -1
        self._docs.sort(key=lambda d: str(d.get(field) or ""), reverse=reverse)
        return self

    def skip(self, count: int):
        self._docs = self._docs[count:]
        return self

    def limit(self, count: int):
        self._docs = self._docs[:count]
        return self

    def __iter__(self):
        for d in self._docs:
            copy_doc = dict(d)
            if self._projection:
                for key, include in self._projection.items():
                    if include == 0:
                        copy_doc.pop(key, None)
            yield copy_doc


class FakeCollection:
    def __init__(self):
        self.docs: list[dict] = []
        self.unique_indexes: list[tuple[str, ...]] = []

    def create_index(self, keys, unique: bool = False):
        if not unique:
            return
        if isinstance(keys, str):
            self.unique_indexes.append((keys,))
        else:
            self.unique_indexes.append(tuple(k for k, _ in keys))

    def _matches(self, doc: dict, query: dict) -> bool:
        for key, val in query.items():
            if isinstance(val, dict) and "$ne" in val:
                if doc.get(key) == val["$ne"]:
                    return False
            elif doc.get(key) != val:
                return False
        return True

    def _check_unique(self, candidate: dict, ignore_id=None):
        for idx_fields in self.unique_indexes:
            for existing in self.docs:
                if ignore_id is not None and existing.get("_id") == ignore_id:
                    continue
                if all(
                    existing.get(f) == candidate.get(f) and candidate.get(f) is not None
                    for f in idx_fields
                ):
                    raise DuplicateKeyError(f"Duplicate key for {idx_fields}")

    def insert_one(self, doc: dict):
        new_doc = dict(doc)
        new_doc.setdefault("_id", ObjectId())
        self._check_unique(new_doc)
        self.docs.append(new_doc)
        return FakeInsertResult(new_doc["_id"])

    def find_one(self, query: dict, projection: dict | None = None):
        for d in self.docs:
            if self._matches(d, query):
                res = dict(d)
                if projection:
                    for key, include in projection.items():
                        if include == 0:
                            res.pop(key, None)
                return res
        return None

    def find(self, query: dict | None = None, projection: dict | None = None):
        q = query or {}
        matched = [dict(d) for d in self.docs if self._matches(d, q)]
        return FakeCursor(matched, projection)

    def count_documents(self, query: dict | None = None) -> int:
        q = query or {}
        return sum(1 for d in self.docs if self._matches(d, q))

    def update_one(self, query: dict, update: dict, upsert: bool = False):
        for idx, d in enumerate(self.docs):
            if self._matches(d, query):
                updated = dict(d)
                for k, v in update.get("$set", {}).items():
                    updated[k] = v
                for k, v in update.get("$inc", {}).items():
                    updated[k] = updated.get(k, 0) + v
                for k, v in update.get("$push", {}).items():
                    lst = list(updated.get(k, []))
                    if isinstance(v, dict) and "$each" in v:
                        lst.extend(v["$each"])
                    else:
                        lst.append(v)
                    updated[k] = lst
                self._check_unique(updated, ignore_id=d.get("_id"))
                self.docs[idx] = updated
                return FakeUpdateResult(1)

        if upsert:
            base = dict(query)
            base.update(update.get("$set", {}))
            self.insert_one(base)
            return FakeUpdateResult(1)
        return FakeUpdateResult(0)

    def delete_one(self, query: dict):
        for idx, d in enumerate(self.docs):
            if self._matches(d, query):
                self.docs.pop(idx)
                return FakeDeleteResult(1)
        return FakeDeleteResult(0)


class FakeDatabase:
    def __init__(self):
        self._collections: dict[str, FakeCollection] = {}

    def __getitem__(self, name: str) -> FakeCollection:
        if name not in self._collections:
            self._collections[name] = FakeCollection()
        return self._collections[name]


class GenxBackendTestCase(unittest.TestCase):
    def setUp(self):
        self.fake_db = FakeDatabase()
        set_database_override(self.fake_db)
        self._ctx = TestClient(app)
        self.client = self._ctx.__enter__()

    def tearDown(self):
        self._ctx.__exit__(None, None, None)
        reset_database_override()

    def _register_and_login(self) -> dict:
        reg = self.client.post(
            "/api/auth/register",
            json={
                "name": "Piyush Student",
                "email": "piyush@college.edu",
                "password": "StrongPassword123",
            },
        )
        self.assertEqual(reg.status_code, 201)
        login = self.client.post(
            "/api/auth/login",
            json={"email": "piyush@college.edu", "password": "StrongPassword123"},
        )
        self.assertEqual(login.status_code, 200)
        token = login.json()["access_token"]
        return {"Authorization": f"Bearer {token}"}

    def test_health_and_root(self):
        r_root = self.client.get("/")
        self.assertEqual(r_root.status_code, 200)
        self.assertEqual(len(r_root.json()["pillars"]), 5)

        r_health = self.client.get("/health")
        self.assertEqual(r_health.status_code, 200)
        self.assertEqual(r_health.json(), {"status": "healthy"})

        r_app = self.client.get("/app/")
        self.assertEqual(r_app.status_code, 200)
        self.assertIn("js/api.js", r_app.text)

        r_api_js = self.client.get("/app/js/api.js")
        self.assertEqual(r_api_js.status_code, 200)
        self.assertIn("GENX_API", r_api_js.text)

    def test_auth_profile_consent_and_plan(self):
        headers = self._register_and_login()

        me = self.client.get("/api/auth/me", headers=headers)
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()["user"]["email"], "piyush@college.edu")

        prof = self.client.patch(
            "/api/auth/profile",
            headers=headers,
            json={"college": "IIT Demo", "course": "B.Tech CS", "theme": 2},
        )
        self.assertEqual(prof.status_code, 200)
        self.assertEqual(prof.json()["user"]["college"], "IIT Demo")

        consent = self.client.patch(
            "/api/auth/consent",
            headers=headers,
            json={"study": True, "growth": False, "interests": True, "career": False},
        )
        self.assertEqual(consent.status_code, 200)
        self.assertFalse(consent.json()["context_consent"]["growth"])

        plan = self.client.patch(
            "/api/auth/plan", headers=headers, json={"plan": "premium"}
        )
        self.assertEqual(plan.status_code, 200)
        self.assertEqual(plan.json()["plan"], "premium")

    def test_smart_study_library_pdf_and_actions(self):
        headers = self._register_and_login()

        with patch(
            "app.routers.study.extract_text_from_pdf",
            return_value={
                "total_pages": 3,
                "extracted_text": "Spaced repetition improves long-term retention.",
                "character_count": 48,
            },
        ):
            pdf_res = self.client.post(
                "/api/study/upload?subject=Neuroscience",
                headers=headers,
                files={
                    "file": (
                        "memory.pdf",
                        io.BytesIO(b"%PDF-1.4 sample content"),
                        "application/pdf",
                    )
                },
            )
        self.assertEqual(pdf_res.status_code, 200)
        self.assertIn("material_id", pdf_res.json())

        mat = self.client.post(
            "/api/study/materials",
            headers=headers,
            json={
                "title": "Memory & Spaced Repetition",
                "subject": "Cognitive Science",
                "content": "Working memory holds about four chunks. Spaced repetition flattens the forgetting curve.",
            },
        )
        self.assertEqual(mat.status_code, 201)
        material_id = mat.json()["material_id"]

        listed = self.client.get("/api/study/materials", headers=headers)
        self.assertEqual(listed.status_code, 200)
        self.assertEqual(listed.json()["count"], 2)

        with patch(
            "app.routers.study.generate_ai_response",
            return_value="Concise summary output",
        ), patch(
            "app.routers.study.generate_ai_json",
            return_value={
                "quick_recap": ["Point 1"],
                "flashcards": [{"front": "Q1", "back": "A1", "topic": "Memory"}],
            },
        ):
            summary = self.client.post(
                f"/api/study/materials/{material_id}/summarize",
                headers=headers,
                json={"mode": "short"},
            )
            self.assertEqual(summary.status_code, 200)
            self.assertEqual(summary.json()["mode"], "short")

            explain = self.client.post(
                "/api/study/explain",
                headers=headers,
                json={
                    "topic": "Spaced Repetition",
                    "material_id": material_id,
                    "level": "beginner",
                },
            )
            self.assertEqual(explain.status_code, 200)

            revision = self.client.post(
                "/api/study/revision",
                headers=headers,
                json={"material_id": material_id, "flashcard_count": 5},
            )
            self.assertEqual(revision.status_code, 200)
            self.assertEqual(len(revision.json()["flashcards"]), 1)

    def test_assessment_weak_topic_loop_and_targeted_practice(self):
        headers = self._register_and_login()

        mat = self.client.post(
            "/api/study/materials",
            headers=headers,
            json={
                "title": "DBMS Normalization",
                "subject": "DBMS",
                "content": "1NF eliminates repeating groups. 2NF removes partial dependencies. 3NF removes transitive dependencies.",
            },
        )
        material_id = mat.json()["material_id"]

        mock_questions = {
            "questions": [
                {
                    "id": "1",
                    "topic": "1NF",
                    "question": "What does 1NF enforce?",
                    "options": {
                        "A": "Atomic values",
                        "B": "Foreign keys",
                        "C": "Indexes",
                        "D": "Views",
                    },
                    "correct_answer": "A",
                    "explanation": "1NF requires atomic column values.",
                    "difficulty": "Easy",
                },
                {
                    "id": "2",
                    "topic": "3NF",
                    "question": "What does 3NF remove?",
                    "options": {
                        "A": "Primary keys",
                        "B": "Transitive dependencies",
                        "C": "Nulls",
                        "D": "Joins",
                    },
                    "correct_answer": "B",
                    "explanation": "3NF removes transitive dependency on non-prime attributes.",
                    "difficulty": "Medium",
                },
            ]
        }

        with patch("app.routers.assessment.generate_ai_json", return_value=mock_questions):
            gen = self.client.post(
                "/api/assessment/generate-from-material",
                headers=headers,
                json={
                    "material_id": material_id,
                    "num_questions": 2,
                    "difficulty": "Mixed",
                },
            )
        self.assertEqual(gen.status_code, 200)
        test_id = gen.json()["test_id"]

        sub = self.client.post(
            "/api/assessment/submit",
            headers=headers,
            json={"test_id": test_id, "answers": {"1": "A", "2": "A"}},
        )
        self.assertEqual(sub.status_code, 200)
        body = sub.json()
        self.assertEqual(body["score"], "1/2")
        self.assertEqual(body["percentage"], 50.0)
        self.assertEqual(len(body["weak_topics"]), 1)
        self.assertEqual(body["weak_topics"][0]["topic"], "3NF")
        self.assertIn("below", body["weak_topics"][0]["reason"].lower())

        weak = self.client.get("/api/assessment/weak-topics", headers=headers)
        self.assertEqual(weak.status_code, 200)
        self.assertEqual(weak.json()["weak_topics"][0]["topic"], "3NF")

        detail = self.client.get(f"/api/assessment/result/{test_id}", headers=headers)
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.json()["test_id"], test_id)

        targeted_q = {
            "questions": [
                {
                    "id": str(idx),
                    "topic": "3NF",
                    "question": "Which dependency violates 3NF?",
                    "options": {
                        "A": "Transitive",
                        "B": "Reflexive",
                        "C": "Trivial",
                        "D": "None",
                    },
                    "correct_answer": "A",
                    "explanation": "Transitive dependency violates 3NF.",
                    "difficulty": "Medium",
                }
                for idx in range(1, 4)
            ]
        }

        with patch("app.routers.assessment.generate_ai_json", return_value=targeted_q):
            tp = self.client.post(
                "/api/assessment/targeted-practice",
                headers=headers,
                json={"material_id": material_id, "num_questions": 3},
            )
        self.assertEqual(tp.status_code, 200)
        self.assertIn("3NF", tp.json()["targeted_topics"])

        analytics = self.client.get("/api/assessment/analytics", headers=headers)
        self.assertEqual(analytics.status_code, 200)
        self.assertEqual(analytics.json()["total_tests"], 1)

    def test_resources_growth_interests_career_mentor_and_dashboard(self):
        headers = self._register_and_login()

        fake_rec = {
            "recommendations": [
                {
                    "title": "DBMS Normalization Explained",
                    "resource_type": "video",
                    "provider_or_source": "NPTEL",
                    "difficulty": "beginner",
                    "estimated_time": "20 mins",
                    "why_recommended": "Explains 3NF with step-by-step table examples.",
                    "learning_objective_match": "High",
                    "search_query": "NPTEL DBMS 3NF normalization",
                }
            ]
        }
        with patch("app.services.resource_matcher.generate_ai_json", return_value=fake_rec):
            rec = self.client.post(
                "/api/resources/recommend",
                headers=headers,
                json={
                    "topic": "3NF",
                    "knowledge_level": "beginner",
                    "struggling_with": "Transitive dependency",
                },
            )
        self.assertEqual(rec.status_code, 200)
        self.assertEqual(len(rec.json()["recommendations"]), 1)

        task_res = self.client.post(
            "/api/growth/tasks",
            headers=headers,
            json={"title": "Revise Biology Chapter 4", "priority": "high"},
        )
        self.assertEqual(task_res.status_code, 201)
        task_id = task_res.json()["task"]["task_id"]

        dit = self.client.post(
            f"/api/growth/tasks/{task_id}/do-it-tomorrow",
            headers=headers,
            json={"reason": "Assignment due today"},
        )
        self.assertEqual(dit.status_code, 200)
        expected_tomorrow = (date.today() + timedelta(days=1)).isoformat()
        self.assertEqual(dit.json()["task"]["due_date"], expected_tomorrow)
        self.assertEqual(dit.json()["task"]["reschedule_count"], 1)

        habit = self.client.post(
            "/api/growth/habits",
            headers=headers,
            json={"name": "15m Active Recall"},
        )
        self.assertEqual(habit.status_code, 201)
        habit_id = habit.json()["habit"]["habit_id"]
        chk = self.client.post(
            f"/api/growth/habits/{habit_id}/checkin", headers=headers, json={}
        )
        self.assertEqual(chk.status_code, 200)
        self.assertEqual(chk.json()["total_checkins"], 1)

        focus = self.client.post(
            "/api/growth/focus-sessions",
            headers=headers,
            json={"duration_minutes": 25, "label": "DBMS Practice", "pillar": "study"},
        )
        self.assertEqual(focus.status_code, 201)

        refl = self.client.post(
            "/api/growth/reflections",
            headers=headers,
            json={"went_well": "Completed 25m sprint", "mood": "focused"},
        )
        self.assertEqual(refl.status_code, 201)

        with patch(
            "app.routers.growth.generate_ai_json",
            return_value={"plan_title": "7-Day DBMS Plan", "schedule": []},
        ):
            sp = self.client.post(
                "/api/growth/study-plan",
                headers=headers,
                json={"exam_or_goal": "Midterm Exam", "daily_study_hours": 2.5},
            )
        self.assertEqual(sp.status_code, 201)

        explore = self.client.get("/api/interests/explore?category=creative")
        self.assertEqual(explore.status_code, 200)
        self.assertGreaterEqual(explore.json()["count"], 1)

        bm = self.client.post(
            "/api/interests/bookmark",
            headers=headers,
            json={
                "item_id": "int-sketching",
                "title": "Sketching",
                "category": "creative",
            },
        )
        self.assertEqual(bm.status_code, 201)

        paths = self.client.get("/api/career/paths")
        self.assertEqual(paths.status_code, 200)
        tp = self.client.post(
            "/api/career/target-path", headers=headers, json={"path_id": "swe-backend"}
        )
        self.assertEqual(tp.status_code, 200)

        sk = self.client.post(
            "/api/career/skills",
            headers=headers,
            json={"name": "FastAPI", "status": "developing"},
        )
        self.assertEqual(sk.status_code, 201)
        proj = self.client.post(
            "/api/career/portfolio",
            headers=headers,
            json={
                "title": "GENX Backend",
                "description": "Built FastAPI + MongoDB API",
                "skills_used": ["Python", "FastAPI"],
            },
        )
        self.assertEqual(proj.status_code, 201)

        self.client.patch(
            "/api/auth/consent",
            headers=headers,
            json={"study": True, "growth": False, "interests": True, "career": True},
        )
        with patch(
            "app.routers.ai.generate_ai_response",
            return_value="Focus on one small step today!",
        ):
            chat = self.client.post(
                "/api/ai/chat",
                headers=headers,
                json={"message": "What should I focus on today?"},
            )
        self.assertEqual(chat.status_code, 200)
        chat_data = chat.json()
        self.assertNotIn("growth", chat_data["used_context_pillars"])
        self.assertIn("study", chat_data["used_context_pillars"])
        thread_id = chat_data["thread_id"]

        thread = self.client.get(f"/api/ai/threads/{thread_id}", headers=headers)
        self.assertEqual(thread.status_code, 200)
        self.assertEqual(len(thread.json()["messages"]), 2)

        xp1 = self.client.post(
            "/api/dashboard/xp",
            headers=headers,
            json={"pillar": "study", "amount": 50, "label": "Quiz"},
        )
        self.assertEqual(xp1.status_code, 200)
        self.assertEqual(xp1.json()["awarded_xp"], 50)

        ov = self.client.get("/api/dashboard/overview", headers=headers)
        self.assertEqual(ov.status_code, 200)
        self.assertEqual(ov.json()["garden"]["name"], "Sprout")
        self.assertEqual(
            ov.json()["pillars"]["personal_growth"]["total_focus_minutes"], 25
        )
        self.assertEqual(ov.json()["pillars"]["career"]["portfolio_projects"], 1)


if __name__ == "__main__":
    unittest.main()
