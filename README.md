# EduBuddy (GENX)

An AI-powered, all-in-one student development ecosystem built around five connected pillars:
1. **Academics & AI Tutor (Smart Study)** — PDF & notes library, summaries, simplified notes, topic tutor, flashcards, configurable MCQs, timed mock tests, weak-topic diagnosis, targeted practice, and Smart Resource Matching.
2. **Personal Growth** — Tasks & **Do It Tomorrow** rescheduling, goals & milestones, habit consistency tracker, focus timer, reflections, and AI 7-day study plans.
3. **Interests & Hobbies** — Curated discovery catalog, bookmarks, and AI interest finder.
4. **Career & Future** — Career paths, skills matrix, portfolio project tracker, AI career roadmap, resume review, and interview prep.
5. **Personal AI Mentor** — Context-aware Gemini AI companion with student-approved pillar consent controls.

## Tech Stack
- **Backend**: Python 3.12, FastAPI, MongoDB (PyMongo), Pydantic, JWT (`python-jose`), `pwdlib`, Google Gemini API (`google-genai`), Uvicorn
- **Frontend**: Vanilla HTML/CSS/JS with 6 botanical themes, 6-stage Living Garden, and split-card Auth UI

## Local Setup

1. Create `backend/.env` based on `backend/.env.example`.
2. Install dependencies and start the server:
   ```powershell
   cd backend
   python -m venv venv
   .\venv\Scripts\pip install -r requirements.txt
   .\venv\Scripts\python.exe -m uvicorn app.main:app --reload
   ```
3. Open `http://127.0.0.1:8000/app/` for the integrated app (or `http://127.0.0.1:8000/docs` for Swagger API docs).

## Tests
```powershell
cd backend
.\venv\Scripts\python.exe -m unittest discover -s tests -v
```
