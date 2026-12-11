# EduBuddy — Student Growth Ecosystem

**EduBuddy** is a responsive, interactive, zero-dependency frontend student development ecosystem built around five connected pillars, a 6-stage **Living Garden**, and a subtle **pixel-botanical** visual environment.

---

## Quick Start & Run Instructions

No build step, package install, backend, or API key is required.

1. Open `index.html` directly in Chrome, Edge, or Firefox (works over `file://`), **or**
2. Serve locally with any static HTTP server:
   - Python: `python -m http.server 8080`
   - Node: `npx serve .`

---

## Project Structure

```text
genx/
├── index.html                   # Semantic app shell, navigation, views, modal & toast
├── README.md                    # Architecture, features, setup, and demo boundaries
├── assets/
│   ├── edubuddy-cap.png         # Graduation cap brand mark
│   ├── pixel-vine.svg           # Preserved pixel-art vine asset (theme-adapted via CSS mask)
│   └── mascots/                 # Transparent pixel companion sprites for all 6 themes
├── css/
│   ├── tokens.css               # Design tokens, spacing, radii, shadows, soft neumorphism
│   ├── base.css                 # Typography, pixel-vine corner environment, reduced motion
│   ├── layout.css               # Sticky topbar, mobile bottom nav, bento grids, modals
│   └── components.css           # Cards, 6-stage garden, timer ring, quiz, mentor chat
└── js/
    ├── data.js                  # 6 themes, study packs, quizzes, discover & career datasets
    ├── state.js                 # localStorage persistence, legacy genix* migration, daily XP cap
    ├── ui.js                    # Sanitization, accessible modal/confirm dialogs, toast, chimes
    ├── garden.js                # 6-stage pixel SVG plant renderer & milestone celebrations
    ├── views-home.js            # Asymmetric bento dashboard across all 5 pillars
    ├── views-study.js           # 6-step Smart Study cycle + local PDF preview
    ├── views-growth.js          # Goals, Tasks + "Do It Tomorrow", Habits, Focus Timer, Reflections
    ├── views-discover.js        # Interests/hobbies directory, search, filters, mini-games
    ├── views-career.js          # Career paths, skills matrix, portfolio CRUD, demo opps, prep
    ├── views-mentor.js          # Context-aware demo AI Mentor + privacy consent toggles
    ├── views-garden-profile.js  # Dedicated Living Garden sanctuary & Profile/Settings hub
    └── app.js                   # Router, 6-theme switcher, floating Quick Mentor, shell sync
```

---

## Implemented Features (Interactive & Persistent)

- **Six Preserved & Extended Themes**: Bhalu, Lavender Day, Ocean Calm, Peach & Blossom, Forest Notes, and Velvet Aubergine & Rose Gold (dark mode), dynamically updating every surface, pixel vine, transparent pixel companion, and Living Garden plant.
- **Signature Living Garden (6 Stages)**: Seed → Sprout → Young Plant → Growing Plant → Mature Plant → Blooming Plant. Includes a **120 XP/day healthy pacing cap**, per-action deduplication to prevent XP exploits, 5-pillar nourishment breakdown, milestone celebrations, and activity log.
- **Pillar 1 — Smart Study**: Material library, client-side PDF selection with local browser `<iframe src="blob:...">` preview, custom topic/notes pack creator, 7 study actions (Short Summary, Detailed Summary, Simplified Notes, Explain a Topic, Generate MCQs, Timed Mock Test, Revision Flashcards), topic-wise evaluation report, and Targeted Weak-Topic Practice.
- **Pillar 2 — Personal Growth**: Goals & milestone checklists, Task manager with priorities/due dates/filters and dedicated **"Do It Tomorrow" (`→ Tomorrow`)** rescheduling, 7-day Habit consistency tracker, Soft Neumorphic Focus Timer (5m / 15m / 25m presets with Start / Pause / Resume / Reset), and Daily Reflection journal.
- **Pillar 3 — Discover**: Searchable & filterable interest/hobby cards, bookmarks, explored progress tracking, Weekly Curiosity Quiz, Quick Flashcards, and interactive **Botanical Memory Match** brain break.
- **Pillar 4 — Career & Future**: Career Path explorer with target path binding, 3-column Skills Matrix (`To Learn`, `Developing`, `Completed`), full Portfolio Project CRUD, filterable Demo Opportunities, Resume Readiness checklist, and local Interview STAR answer drafting.
- **Pillar 5 — Personal AI Mentor**: Multi-thread chat interface, **Student-Approved Context** toggles per pillar, suggested prompts, clickable in-chat Action Cards, and a glassmorphic Floating Quick Mentor popover.
- **Profile, Settings & Privacy**: Editable profile, accessibility controls (reduced motion toggle, text scale), soft Web Audio completion chimes, JSON backup export, and Reset Demo Data with confirmation.

---

## Frontend Demo Limitations & Future Backend Integration

This release is **frontend-only** and stores state locally in browser `localStorage` (`genxState_v1`, with automatic migration from legacy `genix*` keys):

- **AI Reasoning & Tutor**: `js/views-mentor.js` uses a local rule-based mock adapter (`generateDemoReply`) grounded in locally stored state rather than a live LLM API.
- **PDF Extraction & Summarization**: Uploaded PDFs are validated and previewed locally via `URL.createObjectURL(file)` (`js/views-study.js`); server-side OCR/text extraction and automated AI question generation require a backend service.
- **Opportunities, Clubs & Events**: Listings in Discover and Career are illustrative sample datasets labeled as demo data, not live external feeds.
- **Authentication & Cloud Sync**: There is no user login, password storage, or cloud database; clearing browser storage or clicking **Reset Demo Data** restores the local defaults.
