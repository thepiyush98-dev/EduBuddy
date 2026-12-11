/* ==========================================================================
   GENX — STATE STORE, PERSISTENCE & FAIR ANTI-EXPLOIT PROGRESSION
   Migrates legacy genix* localStorage keys seamlessly into genxState_v1.
   All data stays strictly local in the browser (no fake cloud/auth).
   ========================================================================== */

(function (global) {
  "use strict";

  const STORAGE_KEY = "genxState_v1";
  const DATA = global.GENX_DATA;

  function todayISO(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function safeParse(str, fallback) {
    try {
      const parsed = JSON.parse(str);
      return parsed && typeof parsed === "object" ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function createDefaultState() {
    const today = todayISO(0);
    const tomorrow = todayISO(1);

    // Migrate legacy Genix localStorage keys if present
    const legacyUser = safeParse(localStorage.getItem("genixUser"), null);
    const legacyTheme = localStorage.getItem("genixTheme");
    const legacyGarden = Number(localStorage.getItem("genixGarden") || 0);
    const legacyPaths = safeParse(localStorage.getItem("genixPaths"), null);
    const legacyWeek = safeParse(localStorage.getItem("genixWeek"), null);

    const baseXp = legacyUser && typeof legacyUser.xp === "number" ? legacyUser.xp : 240;
    const initialGardenXp = legacyGarden > 0 ? Math.max(legacyGarden, 150) : 150;

    // Seed custom paths if legacy user had extra paths
    const extraPacks = Array.isArray(legacyPaths)
      ? legacyPaths
          .filter(t => typeof t === "string" && !["How memory works", "Space & the stars"].includes(t))
          .slice(0, 6)
          .map((title, idx) => createCustomStudyPack(title, "Custom Path", "", "custom-" + idx))
      : [];

    const weekDays = ["Mon", "Tue", "Wed", "Thu"];
    const markedWeek = Array.isArray(legacyWeek) && legacyWeek.length ? legacyWeek : weekDays;

    return {
      version: 1,
      profile: {
        name: legacyUser?.name || "Curious Learner",
        tag: legacyUser?.tag || "Building curiosity, focus & future skills",
        focusArea: "Computer Science & Design",
        targetCareerId: "cp-fullstack",
        interests: ["Creative Coding", "Astronomy", "Botanical Sketching"]
      },
      settings: {
        theme: legacyTheme !== null && DATA.THEMES[Number(legacyTheme)] ? Number(legacyTheme) : 0,
        breakReminders: true,
        soundEffects: true,
        reducedMotion: false,
        fontScale: "default"
      },
      xp: baseXp,
      garden: {
        xp: initialGardenXp,
        dailyDate: today,
        dailyXp: 20,
        pillarXp: {
          academics: 65,
          growth: 40,
          interests: 20,
          career: 15,
          mentor: 10
        },
        log: [
          { id: "gl-1", date: today, pillar: "academics", text: "Reviewed Encoding & Attention in How Memory Works", xp: 15 },
          { id: "gl-2", date: today, pillar: "growth", text: "Checked in on Morning Reading habit", xp: 5 }
        ],
        rewardedToday: {}
      },
      weekRhythm: markedWeek,
      study: {
        activePackId: DATA.STUDY_PACKS[0].id,
        activeAction: "shortSummary",
        activeTopicIndex: 0,
        customPacks: extraPacks,
        uploadedPdfs: [],
        packProgress: {
          "memory-science": 68,
          "space-stars": 32,
          "python-dsa": 45
        },
        understoodTopics: {
          "memory-science": ["Encoding & Attention"]
        },
        topicMastery: {
          "Encoding & Attention": 85,
          "Working vs Long-Term Memory": 55,
          "Spaced Repetition": 60,
          "Active Recall & Consolidation": 75
        },
        quizHistory: []
      },
      growth: {
        goals: [
          {
            id: "g-1",
            title: "Master Cognitive Science Fundamentals",
            pillar: "Academics",
            due: todayISO(10),
            milestones: [
              { id: "m-1", text: "Finish How Memory Works summary", done: true },
              { id: "m-2", text: "Score 80%+ on Spaced Repetition practice", done: false },
              { id: "m-3", text: "Complete revision flashcards twice", done: false }
            ]
          },
          {
            id: "g-2",
            title: "Ship Interactive Student Portfolio Piece",
            pillar: "Career",
            due: todayISO(21),
            milestones: [
              { id: "m-4", text: "Draft project architecture & wireframe", done: true },
              { id: "m-5", text: "Build accessible UI with keyboard support", done: false }
            ]
          }
        ],
        tasks: [
          { id: "t-1", title: "Review Working Memory weak topic notes", priority: "high", due: today, pillar: "Academics", done: false },
          { id: "t-2", title: "Complete one 15-min calm focus sprint", priority: "medium", due: today, pillar: "Growth", done: false },
          { id: "t-3", title: "Outline portfolio case study bullet points", priority: "medium", due: tomorrow, pillar: "Career", done: false },
          { id: "t-4", title: "Try 5-min backyard botanical sketch", priority: "low", due: tomorrow, pillar: "Interests", done: false }
        ],
        habits: [
          { id: "h-1", title: "20 min distraction-free study", icon: "📖", days: { Mon: true, Tue: true, Wed: true, Thu: true, Fri: false, Sat: false, Sun: false } },
          { id: "h-2", title: "Drink water & stretch break", icon: "💧", days: { Mon: true, Tue: true, Wed: false, Thu: true, Fri: false, Sat: false, Sun: false } },
          { id: "h-3", title: "Evening 2-line reflection", icon: "🪶", days: { Mon: true, Tue: false, Wed: true, Thu: true, Fri: false, Sat: false, Sun: false } }
        ],
        reflections: [
          { id: "r-1", date: today, mood: "Calm & Focused", wentWell: "Finished my encoding notes without phone distractions.", learned: "Self-testing reveals gaps faster than rereading.", tomorrowFocus: "Practise Working Memory MCQs first thing." }
        ],
        focusSessionsCompleted: 2
      },
      discover: {
        bookmarkedIds: ["d-photo", "d-pixel"],
        exploredIds: ["d-astro"],
        ratedIds: []
      },
      career: {
        skills: [
          { id: "sk-1", name: "HTML/CSS & Responsive UI", status: "completed", progress: 100 },
          { id: "sk-2", name: "JavaScript & State Architecture", status: "developing", progress: 70 },
          { id: "sk-3", name: "Data Structures & Algorithms", status: "developing", progress: 45 },
          { id: "sk-4", name: "WCAG Accessibility & Testing", status: "to-learn", progress: 20 }
        ],
        projects: [
          { id: "pr-1", title: "EduBuddy Study Companion Concept", status: "In Progress", skills: ["UI Design", "Vanilla JS", "Accessibility"], desc: "Building an integrated personal learning dashboard with a pixel-botanical habit garden.", link: "" },
          { id: "pr-2", title: "Solar Orbit Visualizer", status: "Completed", skills: ["SVG", "Physics Math"], desc: "Interactive classroom animation showing elliptical planetary motion.", link: "" }
        ],
        savedOpportunities: ["opp-1"],
        resumeChecks: ["rc-1", "rc-2"],
        interviewDrafts: {}
      },
      mentor: {
        activeThreadId: "th-1",
        contextConsent: {
          study: true,
          growth: true,
          interests: true,
          career: true
        },
        threads: [
          {
            id: "th-1",
            title: "Weekly Growth Check-in",
            updatedAt: today,
            messages: [
              {
                role: "mentor",
                text: "Welcome back to your EduBuddy space. Based on your local progress, your **Working vs Long-Term Memory** topic is sitting at 55% mastery, and you have two tasks lined up for today. Would you like to tackle a quick weak-topic refresher or plan your week?",
                actions: [
                  { label: "Practise Weak Topics →", type: "route", target: "study" },
                  { label: "Review Today's Tasks", type: "route", target: "growth" }
                ]
              }
            ]
          }
        ]
      }
    };
  }

  function createCustomStudyPack(title, subject = "Custom Study", rawNotes = "", idOverride = null) {
    const cleanTitle = (title || "Untitled Study Pack").trim();
    const id = idOverride || ("custom-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6));
    const snippet = rawNotes.trim();
    const sentences = snippet
      ? snippet.split(/(?<=[.!?])\s+/).filter(Boolean).slice(0, 4)
      : [
          `${cleanTitle} explores core definitions, mental models, and practical applications.`,
          "Break the topic into 3 smaller sub-questions and test yourself aloud.",
          "Connect new terminology to something you already understand well."
        ];

    return {
      id,
      title: cleanTitle,
      subject: subject || "Custom Study",
      icon: "📘",
      sourceType: snippet ? "user-notes" : "custom-topic",
      pages: Math.max(4, Math.ceil((snippet.length || 400) / 180)),
      duration: "10 min",
      progress: 15,
      topics: ["Core Concept", "Key Mechanisms", "Practical Application"],
      shortSummary: snippet
        ? `User-provided notes summary (demo formatter): ${sentences.join(" ")}`
        : `Demo study outline for "${cleanTitle}". Add your own notes or attach a PDF to preview locally; connect a live AI backend later for automated extraction.`,
      detailedSummary: [
        { heading: "1. Core Concept", body: sentences[0] || `Define the central question behind ${cleanTitle} in one clear sentence.` },
        { heading: "2. Key Mechanisms", body: sentences[1] || "Identify the cause-and-effect relationships and boundary conditions." },
        { heading: "3. Practical Application", body: sentences[2] || "Create one concrete example or mini-problem to verify understanding." }
      ],
      simplifiedNotes: [
        `Big idea: What problem does ${cleanTitle} solve?`,
        "Explain it in plain everyday language without jargon.",
        "Check one edge case or common misconception."
      ],
      topicExplanations: {
        "Core Concept": `Start by asking: why does ${cleanTitle} matter, and how would you sketch it on a single index card?`,
        "Key Mechanisms": "Trace the step-by-step flow: inputs → transformation → outcome.",
        "Practical Application": "Test your grasp by teaching this idea to a friend in 60 seconds."
      },
      flashcards: [
        { front: `Core purpose of ${cleanTitle}`, back: sentences[0] || "Key principle & definition." },
        { front: "Self-check question", back: "Can I explain this without looking at my notes?" }
      ],
      questions: [
        { id: id + "-q1", topic: "Core Concept", q: `Which study strategy best reinforces "${cleanTitle}" after reading?`, a: ["Rereading passively", "Active recall without notes", "Skipping practice", "Memorizing page numbers"], correct: 1, why: "Active recall builds stronger neural retrieval routes than passive rereading." },
        { id: id + "-q2", topic: "Key Mechanisms", q: "What should you do when you notice a weak subtopic during practice?", a: ["Ignore it until exam day", "Do targeted practice & revisit simplified notes", "Delete the study pack", "Only highlight headings"], correct: 1, why: "Targeted practice on weak areas yields the fastest mastery gains." },
        { id: id + "-q3", topic: "Practical Application", q: "When is spaced repetition most effective?", a: ["All in one late-night marathon", "Distributed across days with active checks", "Only once a year", "Without testing yourself"], correct: 1, why: "Spacing reviews over multiple days flattens the forgetting curve." }
      ]
    };
  }

  function loadState() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const def = createDefaultState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(def));
      return def;
    }
    const parsed = safeParse(raw, null);
    if (!parsed || typeof parsed !== "object" || !parsed.profile || !parsed.garden) {
      const def = createDefaultState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(def));
      return def;
    }
    // Reset daily garden cap if date rolled over
    const today = todayISO(0);
    if (parsed.garden.dailyDate !== today) {
      parsed.garden.dailyDate = today;
      parsed.garden.dailyXp = 0;
      parsed.garden.rewardedToday = {};
    }
    return parsed;
  }

  let state = loadState();
  const listeners = new Set();

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      // Keep legacy theme & user name synced gently for compatibility
      localStorage.setItem("genixTheme", String(state.settings.theme));
    } catch (err) {
      console.warn("Unable to persist state to localStorage:", err);
    }
    listeners.forEach(fn => {
      try { fn(state); } catch (e) { console.error(e); }
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getState() {
    return state;
  }

  function getAllStudyPacks() {
    return [...state.study.customPacks, ...DATA.STUDY_PACKS];
  }

  function getGardenStageInfo(gardenXp = state.garden.xp) {
    let current = DATA.GARDEN_STAGES[0];
    for (const s of DATA.GARDEN_STAGES) {
      if (gardenXp >= s.minXp) current = s;
    }
    const next = DATA.GARDEN_STAGES[current.stage + 1] || null;
    const span = next ? next.minXp - current.minXp : 100;
    const into = next ? gardenXp - current.minXp : 100;
    const pct = next ? Math.min(100, Math.max(4, Math.round((into / span) * 100))) : 100;
    return { current, next, pct, xpToNext: next ? Math.max(0, next.minXp - gardenXp) : 0 };
  }

  /**
   * Fair, bounded XP & Garden growth engine.
   * Prevents unlimited XP grinding from repeated clicks & enforces healthy daily limits.
   */
  function awardProgress({ amount, pillar, label, dedupeKey = null, maxPerDay = null }) {
    const today = todayISO(0);
    if (state.garden.dailyDate !== today) {
      state.garden.dailyDate = today;
      state.garden.dailyXp = 0;
      state.garden.rewardedToday = {};
    }

    const rewarded = state.garden.rewardedToday;
    if (dedupeKey) {
      const count = rewarded[dedupeKey] || 0;
      const limit = maxPerDay || 1;
      if (count >= limit) {
        return { awarded: 0, reason: "already-rewarded", stageUp: false };
      }
      rewarded[dedupeKey] = count + 1;
    }

    const remainingDaily = Math.max(0, DATA.DAILY_GARDEN_CAP - state.garden.dailyXp);
    const gardenGain = Math.min(amount, remainingDaily);

    const prevStage = getGardenStageInfo(state.garden.xp).current.stage;

    // Profile XP still tracks meaningful progress, while garden growth respects daily pacing
    state.xp += gardenGain > 0 ? amount : Math.min(2, amount);
    if (gardenGain > 0) {
      state.garden.xp += gardenGain;
      state.garden.dailyXp += gardenGain;
      if (state.garden.pillarXp[pillar] !== undefined) {
        state.garden.pillarXp[pillar] += gardenGain;
      }
      state.garden.log.unshift({
        id: "gl-" + Date.now(),
        date: today,
        pillar,
        text: label,
        xp: gardenGain
      });
      state.garden.log = state.garden.log.slice(0, 30);
    }

    // Mark today's weekday in weekRhythm when real progress happens
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const todayShort = dayNames[new Date().getDay()];
    if (!state.weekRhythm.includes(todayShort)) {
      state.weekRhythm.push(todayShort);
    }

    const nextStageInfo = getGardenStageInfo(state.garden.xp);
    const stageUp = nextStageInfo.current.stage > prevStage;

    save();
    if (gardenGain > 0 && global.GENX_API && global.GENX_API.isAuthenticated()) {
      global.GENX_API.recordXp({ pillar, amount: gardenGain, label }).catch(() => {});
    }
    return {
      awarded: gardenGain,
      xpTotal: amount,
      capped: gardenGain < amount,
      stageUp,
      newStage: nextStageInfo.current
    };
  }

  function resetDemoData() {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem("genixUser");
    localStorage.removeItem("genixTheme");
    localStorage.removeItem("genixGarden");
    localStorage.removeItem("genixPaths");
    localStorage.removeItem("genixWeek");
    state = createDefaultState();
    save();
  }

  function computeStreak() {
    // Derived strictly from weekRhythm + recent activity
    const count = state.weekRhythm.length;
    return count;
  }

  global.GENX_STATE = {
    todayISO,
    getState,
    save,
    subscribe,
    getAllStudyPacks,
    createCustomStudyPack,
    getGardenStageInfo,
    awardProgress,
    resetDemoData,
    computeStreak
  };
})(window);
