from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import CORS_ORIGINS
from app.database.connection import (
    check_database_connection,
    client,
    database,
    ensure_indexes,
)
from app.routers.ai import router as ai_router
from app.routers.assessment import router as assessment_router
from app.routers.auth import router as auth_router
from app.routers.career import router as career_router
from app.routers.dashboard import router as dashboard_router
from app.routers.growth import router as growth_router
from app.routers.interests import router as interests_router
from app.routers.resources import router as resources_router
from app.routers.study import router as study_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        check_database_connection()
        print("MongoDB connected successfully!")
        ensure_indexes()
        print("MongoDB indexes ensured!")
        app.state.database = database
    except Exception as error:
        print("MongoDB initialization failed:", repr(error))
        client.close()
        raise

    yield

    client.close()
    print("MongoDB connection closed.")


app = FastAPI(
    title="GENX API",
    description="AI-powered All-in-One Student Development Platform across Five Pillars",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=CORS_ORIGINS != ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "Welcome to GENX!",
        "status": "Backend is running successfully",
        "pillars": [
            "Academics & AI Tutor (Smart Study)",
            "Personal Growth (Tasks & Do It Tomorrow)",
            "Interests & Hobbies",
            "Career & Future",
            "Personal AI Mentor",
        ],
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


# ==========================================
# API ROUTERS
# ==========================================

app.include_router(auth_router, prefix="/api/auth", tags=["Authentication & Profile"])
app.include_router(study_router, prefix="/api/study", tags=["Pillar 1: Smart Study"])
app.include_router(
    assessment_router, prefix="/api/assessment", tags=["Pillar 1: Assessments & Analytics"]
)
app.include_router(
    resources_router, prefix="/api/resources", tags=["Pillar 1: Smart Resource Matching"]
)
app.include_router(
    growth_router, prefix="/api/growth", tags=["Pillar 2: Personal Growth"]
)
app.include_router(
    interests_router, prefix="/api/interests", tags=["Pillar 3: Interests & Hobbies"]
)
app.include_router(
    career_router, prefix="/api/career", tags=["Pillar 4: Career & Future"]
)
app.include_router(ai_router, prefix="/api/ai", tags=["Pillar 5: Personal AI Mentor"])
app.include_router(
    dashboard_router, prefix="/api/dashboard", tags=["Ecosystem Dashboard & Progress"]
)

FRONTEND_DIR = Path(__file__).resolve().parents[2] / "frontend" / "newwwedubuddy-bhalu" / "edubuddy"
if FRONTEND_DIR.is_dir():
    app.mount("/app", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
