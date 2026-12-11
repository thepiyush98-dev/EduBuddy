import uuid
from datetime import datetime, timezone
from typing import Optional

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.security import get_current_user
from app.database.connection import (
    career_skills_collection,
    portfolio_projects_collection,
    users_collection,
)
from app.models.career import (
    CareerGuidanceRequest,
    CareerSkillCreate,
    CareerSkillUpdate,
    InterviewPrepRequest,
    PortfolioProjectCreate,
    PortfolioProjectUpdate,
    ResumeReviewRequest,
    TargetCareerPathRequest,
)
from app.services.ai_manager import generate_ai_json, generate_ai_response

router = APIRouter()

CAREER_PATHS = [
    {
        "path_id": "swe-backend",
        "title": "Backend & API Software Engineer",
        "summary": "Design reliable APIs, databases, authentication, and scalable backend services.",
        "required_skills": ["Python / FastAPI", "SQL & MongoDB", "REST API Design", "Git & Testing", "System Design Basics"],
        "starter_project": "Student Task & Study Ecosystem API with JWT Auth and Analytics",
    },
    {
        "path_id": "ai-ml-engineer",
        "title": "Applied AI & Machine Learning Engineer",
        "summary": "Build intelligent applications using LLMs, embeddings, evaluation loops, and Python.",
        "required_skills": ["Python", "Prompt & Context Engineering", "LLM Evaluation", "Data Processing", "FastAPI"],
        "starter_project": "Smart Study Assistant with Weak-Topic Diagnosis and RAG",
    },
    {
        "path_id": "data-analyst",
        "title": "Data Analyst & Product Insights",
        "summary": "Turn raw academic and product datasets into actionable visual insights.",
        "required_skills": ["SQL", "Python (Pandas)", "Statistics", "Data Visualization", "Storytelling"],
        "starter_project": "Learning Outcome & Exam Performance Dashboard",
    },
    {
        "path_id": "product-designer-builder",
        "title": "Product Engineer & UX Builder",
        "summary": "Bridge user empathy, rapid prototyping, and full-stack implementation.",
        "required_skills": ["HTML/CSS/JS", "User Research", "API Integration", "Accessibility", "Rapid Prototyping"],
        "starter_project": "Accessible Student Productivity & Habit Web App",
    },
]

DEMO_OPPORTUNITIES = [
    {
        "opportunity_id": "opp-summer-swe-intern",
        "title": "Summer Software Engineering Internship",
        "type": "internship",
        "domain": "Engineering",
        "mode": "Hybrid / Remote",
        "skills": ["Python", "APIs", "Git"],
    },
    {
        "opportunity_id": "opp-ai-fellowship",
        "title": "Student Applied AI Fellowship",
        "type": "fellowship",
        "domain": "AI & ML",
        "mode": "Remote",
        "skills": ["Python", "Gemini API", "Evaluation"],
    },
    {
        "opportunity_id": "opp-campus-hackathon",
        "title": "National EdTech Student Buildathon",
        "type": "hackathon",
        "domain": "EdTech",
        "mode": "Online",
        "skills": ["Full-Stack", "Product Thinking", "Pitching"],
    },
]


@router.get("/paths")
def list_career_paths():
    return {"success": True, "paths": CAREER_PATHS}


@router.post("/target-path")
def set_target_career_path(
    payload: TargetCareerPathRequest,
    current_user: dict = Depends(get_current_user),
):
    matched = next((p for p in CAREER_PATHS if p["path_id"] == payload.path_id), None)
    label = payload.title or (matched["title"] if matched else payload.path_id)

    users_collection.update_one(
        {"_id": ObjectId(current_user["id"])},
        {
            "$set": {
                "target_career_path": label,
                "target_career_path_id": payload.path_id,
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )
    return {
        "success": True,
        "target_career_path": label,
        "path_id": payload.path_id,
    }


# ==========================================
# SKILLS MATRIX CRUD
# ==========================================


@router.post("/skills", status_code=201)
def add_career_skill(
    payload: CareerSkillCreate,
    current_user: dict = Depends(get_current_user),
):
    skill_id = str(uuid.uuid4())
    doc = {
        "skill_id": skill_id,
        "user_id": current_user["id"],
        "name": payload.name.strip(),
        "category": payload.category.strip(),
        "status": payload.status,
        "notes": (payload.notes or "").strip(),
        "created_at": datetime.now(timezone.utc),
    }
    career_skills_collection.insert_one(doc)
    return {
        "success": True,
        "skill": {
            "skill_id": skill_id,
            "name": doc["name"],
            "category": doc["category"],
            "status": doc["status"],
            "notes": doc["notes"],
        },
    }


@router.get("/skills")
def list_career_skills(current_user: dict = Depends(get_current_user)):
    cursor = career_skills_collection.find({"user_id": current_user["id"]})
    skills = [
        {
            "skill_id": s["skill_id"],
            "name": s["name"],
            "category": s.get("category", "Technical"),
            "status": s.get("status", "to_learn"),
            "notes": s.get("notes", ""),
        }
        for s in cursor
    ]
    return {"success": True, "skills": skills}


@router.patch("/skills/{skill_id}")
def update_career_skill(
    skill_id: str,
    payload: CareerSkillUpdate,
    current_user: dict = Depends(get_current_user),
):
    updates = {
        k: v
        for k, v in payload.model_dump(exclude_unset=True).items()
        if v is not None
    }
    if not updates:
        raise HTTPException(status_code=400, detail="No skill updates provided.")
    res = career_skills_collection.update_one(
        {"skill_id": skill_id, "user_id": current_user["id"]},
        {"$set": updates},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Skill not found.")
    s = career_skills_collection.find_one(
        {"skill_id": skill_id, "user_id": current_user["id"]}
    )
    return {
        "success": True,
        "skill": {
            "skill_id": s["skill_id"],
            "name": s["name"],
            "category": s.get("category", "Technical"),
            "status": s["status"],
            "notes": s.get("notes", ""),
        },
    }


@router.delete("/skills/{skill_id}")
def delete_career_skill(
    skill_id: str,
    current_user: dict = Depends(get_current_user),
):
    res = career_skills_collection.delete_one(
        {"skill_id": skill_id, "user_id": current_user["id"]}
    )
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Skill not found.")
    return {"success": True, "message": "Skill removed."}


# ==========================================
# PORTFOLIO PROJECTS CRUD
# ==========================================


@router.post("/portfolio", status_code=201)
def create_portfolio_project(
    payload: PortfolioProjectCreate,
    current_user: dict = Depends(get_current_user),
):
    project_id = str(uuid.uuid4())
    doc = {
        "project_id": project_id,
        "user_id": current_user["id"],
        "title": payload.title.strip(),
        "description": payload.description.strip(),
        "skills_used": payload.skills_used,
        "link": payload.link,
        "status": payload.status,
        "created_at": datetime.now(timezone.utc),
    }
    portfolio_projects_collection.insert_one(doc)
    return {
        "success": True,
        "project": {
            "project_id": project_id,
            "title": doc["title"],
            "description": doc["description"],
            "skills_used": doc["skills_used"],
            "link": doc["link"],
            "status": doc["status"],
        },
    }


@router.get("/portfolio")
def list_portfolio_projects(current_user: dict = Depends(get_current_user)):
    cursor = portfolio_projects_collection.find({"user_id": current_user["id"]}).sort(
        "created_at", -1
    )
    projects = [
        {
            "project_id": p["project_id"],
            "title": p["title"],
            "description": p["description"],
            "skills_used": p.get("skills_used", []),
            "link": p.get("link"),
            "status": p.get("status", "in_progress"),
        }
        for p in cursor
    ]
    return {"success": True, "projects": projects}


@router.patch("/portfolio/{project_id}")
def update_portfolio_project(
    project_id: str,
    payload: PortfolioProjectUpdate,
    current_user: dict = Depends(get_current_user),
):
    updates = {
        k: v
        for k, v in payload.model_dump(exclude_unset=True).items()
        if v is not None
    }
    if not updates:
        raise HTTPException(status_code=400, detail="No project updates provided.")
    res = portfolio_projects_collection.update_one(
        {"project_id": project_id, "user_id": current_user["id"]},
        {"$set": updates},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Portfolio project not found.")
    p = portfolio_projects_collection.find_one(
        {"project_id": project_id, "user_id": current_user["id"]}
    )
    return {
        "success": True,
        "project": {
            "project_id": p["project_id"],
            "title": p["title"],
            "description": p["description"],
            "skills_used": p.get("skills_used", []),
            "link": p.get("link"),
            "status": p.get("status", "in_progress"),
        },
    }


@router.delete("/portfolio/{project_id}")
def delete_portfolio_project(
    project_id: str,
    current_user: dict = Depends(get_current_user),
):
    res = portfolio_projects_collection.delete_one(
        {"project_id": project_id, "user_id": current_user["id"]}
    )
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Portfolio project not found.")
    return {"success": True, "message": "Portfolio project deleted."}


# ==========================================
# OPPORTUNITIES, GUIDANCE, RESUME & INTERVIEW PREP
# ==========================================


@router.get("/opportunities")
def list_opportunities(
    opportunity_type: Optional[str] = Query(default=None),
    domain: Optional[str] = Query(default=None),
):
    items = DEMO_OPPORTUNITIES
    if opportunity_type:
        items = [i for i in items if i["type"].lower() == opportunity_type.lower()]
    if domain:
        items = [i for i in items if domain.lower() in i["domain"].lower()]
    return {"success": True, "opportunities": items}


@router.post("/guidance")
def career_guidance(
    payload: CareerGuidanceRequest,
    current_user: dict = Depends(get_current_user),
):
    skills_str = ", ".join(payload.current_skills) if payload.current_skills else "Beginner level"
    question_part = f"\nSpecific question: {payload.question}" if payload.question else ""
    prompt = f"""
    You are GENX Career & Future Mentor.
    Provide a structured learning roadmap and portfolio advice for a college student.

    Target role: {payload.target_role}
    Year of study: {payload.year_of_study}
    Current skills: {skills_str}{question_part}

    Return ONLY valid JSON:
    {{
      "role_overview": "Concise overview",
      "skill_gaps_to_close": ["Skill 1", "Skill 2", "Skill 3"],
      "recommended_projects": ["Portfolio project idea 1", "Portfolio project idea 2"],
      "next_30_days_plan": ["Week 1 action", "Week 2 action", "Week 3 action", "Week 4 action"]
    }}
    """
    try:
        guidance = generate_ai_json(prompt)
        return {"success": True, "target_role": payload.target_role, "guidance": guidance}
    except Exception as error:
        print("CAREER GUIDANCE ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to generate career guidance.")


@router.post("/resume-review")
def review_resume(
    payload: ResumeReviewRequest,
    current_user: dict = Depends(get_current_user),
):
    prompt = f"""
    You are GENX Career Coach reviewing a student resume for the role: {payload.target_role}.

    Resume Text:
    {payload.resume_text}

    Provide constructive, encouraging, actionable feedback covering:
    1. Strengths
    2. Missing keywords or skills for {payload.target_role}
    3. 3 bullet-point rewrites using measurable impact
    4. Formatting & clarity suggestions
    """
    try:
        feedback = generate_ai_response(prompt)
        return {"success": True, "target_role": payload.target_role, "feedback": feedback}
    except Exception as error:
        print("RESUME REVIEW ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to review resume.")


@router.post("/interview-prep")
def interview_preparation(
    payload: InterviewPrepRequest,
    current_user: dict = Depends(get_current_user),
):
    if payload.draft_answer:
        prompt = f"""
        You are GENX Interview Coach for {payload.target_role} ({payload.interview_type} interview).
        Question: {payload.question_being_answered or "Tell me about a challenging project you built."}
        Student Draft Answer:
        {payload.draft_answer}

        Evaluate using the STAR framework (Situation, Task, Action, Result), highlight strengths,
        and provide an improved sample answer.
        """
    else:
        prompt = f"""
        You are GENX Interview Coach for {payload.target_role} ({payload.interview_type} interview).
        Provide 5 likely interview questions (mix of conceptual and behavioral) with concise hints
        on how a college student should structure strong answers.
        """
    try:
        prep = generate_ai_response(prompt)
        return {
            "success": True,
            "target_role": payload.target_role,
            "interview_type": payload.interview_type,
            "prep_response": prep,
        }
    except Exception as error:
        print("INTERVIEW PREP ERROR:", repr(error))
        raise HTTPException(status_code=502, detail="Unable to generate interview prep.")
