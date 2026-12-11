from typing import Any, Optional
from pymongo import MongoClient

from app.core.config import MONGODB_URL, MONGODB_DB_NAME


# ==========================================
# LAZY MONGODB CONNECTION MANAGEMENT
# ==========================================

_client: Optional[MongoClient] = None
_db_override: Any = None


def get_client() -> MongoClient:
    """Return a lazily initialized MongoClient instance."""
    global _client
    if _client is None:
        _client = MongoClient(
            MONGODB_URL,
            serverSelectionTimeoutMS=5000,
        )
    return _client


def get_database():
    """Return the active database (or test override if configured)."""
    if _db_override is not None:
        return _db_override
    return get_client()[MONGODB_DB_NAME]


def set_database_override(db: Any) -> None:
    """Inject a mock or alternate database instance (primarily for tests)."""
    global _db_override
    _db_override = db


def reset_database_override() -> None:
    """Clear any injected database override."""
    global _db_override
    _db_override = None


def close_database_connection() -> None:
    """Close the active MongoClient if one has been created."""
    global _client
    if _client is not None:
        _client.close()
        _client = None


def check_database_connection():
    """Verify MongoDB reachability using the admin ping command."""
    if _db_override is not None:
        return {"ok": 1}
    return get_client().admin.command("ping")


class _LazyClientProxy:
    """Proxy forwarding client attribute access (e.g. close()) lazily."""

    def close(self) -> None:
        close_database_connection()

    def __getattr__(self, name: str) -> Any:
        return getattr(get_client(), name)


class _LazyDatabaseProxy:
    """Proxy forwarding database attribute/item access lazily."""

    def __getitem__(self, key: str) -> Any:
        return get_database()[key]

    def __getattr__(self, name: str) -> Any:
        return getattr(get_database(), name)


class _LazyCollectionProxy:
    """Proxy forwarding collection operations to the active MongoDB database."""

    def __init__(self, collection_name: str) -> None:
        self._collection_name = collection_name

    def __getattr__(self, name: str) -> Any:
        collection = get_database()[self._collection_name]
        return getattr(collection, name)


client = _LazyClientProxy()
database = _LazyDatabaseProxy()


# ==========================================
# COLLECTIONS
# ==========================================

users_collection = _LazyCollectionProxy("users")
study_materials_collection = _LazyCollectionProxy("study_materials")
mock_tests_collection = _LazyCollectionProxy("mock_tests")
test_results_collection = _LazyCollectionProxy("test_results")
topic_mastery_collection = _LazyCollectionProxy("topic_mastery")
saved_resources_collection = _LazyCollectionProxy("saved_resources")

# Pillar 2: Personal Growth
tasks_collection = _LazyCollectionProxy("tasks")
goals_collection = _LazyCollectionProxy("goals")
habits_collection = _LazyCollectionProxy("habits")
focus_sessions_collection = _LazyCollectionProxy("focus_sessions")
reflections_collection = _LazyCollectionProxy("reflections")
study_plans_collection = _LazyCollectionProxy("study_plans")

# Pillar 3: Interests & Hobbies
saved_interests_collection = _LazyCollectionProxy("saved_interests")

# Pillar 4: Career & Future
career_skills_collection = _LazyCollectionProxy("career_skills")
portfolio_projects_collection = _LazyCollectionProxy("portfolio_projects")

# Pillar 5: Personal AI Mentor & Progress
mentor_threads_collection = _LazyCollectionProxy("mentor_threads")
xp_logs_collection = _LazyCollectionProxy("xp_logs")


def ensure_indexes() -> None:
    """Create required MongoDB indexes across all GENX collections."""
    users_collection.create_index("email", unique=True)

    study_materials_collection.create_index("material_id", unique=True)
    study_materials_collection.create_index("user_id")

    mock_tests_collection.create_index("test_id", unique=True)
    mock_tests_collection.create_index("user_id")

    test_results_collection.create_index("test_id", unique=True)
    test_results_collection.create_index("user_id")

    topic_mastery_collection.create_index(
        [("user_id", 1), ("topic_key", 1)],
        unique=True,
    )

    saved_resources_collection.create_index("resource_id", unique=True)
    saved_resources_collection.create_index("user_id")

    tasks_collection.create_index("task_id", unique=True)
    tasks_collection.create_index("user_id")

    goals_collection.create_index("goal_id", unique=True)
    goals_collection.create_index("user_id")

    habits_collection.create_index("habit_id", unique=True)
    habits_collection.create_index("user_id")

    focus_sessions_collection.create_index("user_id")
    reflections_collection.create_index("user_id")
    study_plans_collection.create_index("plan_id", unique=True)
    study_plans_collection.create_index("user_id")

    saved_interests_collection.create_index(
        [("user_id", 1), ("item_id", 1)],
        unique=True,
    )

    career_skills_collection.create_index("skill_id", unique=True)
    career_skills_collection.create_index("user_id")

    portfolio_projects_collection.create_index("project_id", unique=True)
    portfolio_projects_collection.create_index("user_id")

    mentor_threads_collection.create_index("thread_id", unique=True)
    mentor_threads_collection.create_index("user_id")

    xp_logs_collection.create_index("user_id")
