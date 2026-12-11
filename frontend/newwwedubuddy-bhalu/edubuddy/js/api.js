/* ==========================================================================
   GENX — FASTAPI BACKEND API CLIENT & CLOUD SYNC ADAPTER
   Connects EduBuddy/GENX frontend with FastAPI + MongoDB + Gemini backend,
   while preserving graceful local demo mode when offline or signed out.
   ========================================================================== */

(function (global) {
  "use strict";

  const TOKEN_KEY = "genx_access_token";
  const API_BASE_KEY = "genx_api_base";

  let backendReachable = false;

  function detectDefaultApiBase() {
    const saved = localStorage.getItem(API_BASE_KEY);
    if (saved) return saved.replace(/\/+$/, "");
    if (
      global.location &&
      (global.location.protocol === "http:" || global.location.protocol === "https:") &&
      global.location.pathname.startsWith("/app")
    ) {
      return global.location.origin;
    }
    return "http://127.0.0.1:8000";
  }

  function getApiBase() {
    return detectDefaultApiBase();
  }

  function setApiBase(url) {
    const clean = String(url || "").trim().replace(/\/+$/, "");
    if (clean) localStorage.setItem(API_BASE_KEY, clean);
    else localStorage.removeItem(API_BASE_KEY);
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || "";
  }

  function setToken(token) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  }

  function isAuthenticated() {
    return Boolean(getToken());
  }

  function isBackendReachable() {
    return backendReachable;
  }

  async function request(path, options = {}) {
    const base = getApiBase();
    const url = `${base}${path}`;
    const headers = new Headers(options.headers || {});
    const token = getToken();

    if (token && !options.skipAuth) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    let body = options.body;
    if (body && !(body instanceof FormData) && typeof body === "object") {
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      body = JSON.stringify(body);
    }

    const response = await fetch(url, {
      method: options.method || "GET",
      headers,
      body
    });

    const contentType = response.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
      ? await response.json().catch(() => ({}))
      : await response.text().catch(() => "");

    if (!response.ok) {
      if (response.status === 401 && !options.skipAuth) {
        setToken("");
      }
      const message =
        (payload && typeof payload === "object" && (payload.detail || payload.message)) ||
        (typeof payload === "string" && payload) ||
        `Request failed (${response.status})`;
      const err = new Error(message);
      err.status = response.status;
      err.payload = payload;
      throw err;
    }

    backendReachable = true;
    return payload;
  }

  async function checkHealth() {
    try {
      const res = await request("/health", { skipAuth: true });
      backendReachable = res && res.status === "healthy";
      return backendReachable;
    } catch {
      backendReachable = false;
      return false;
    }
  }

  // ==========================================
  // AUTH & PROFILE
  // ==========================================

  async function register({ name, email, password }) {
    return request("/api/auth/register", {
      method: "POST",
      skipAuth: true,
      body: { name, email, password }
    });
  }

  async function login({ email, password }) {
    const res = await request("/api/auth/login", {
      method: "POST",
      skipAuth: true,
      body: { email, password }
    });
    if (res.access_token) {
      setToken(res.access_token);
    }
    return res;
  }

  function logout() {
    setToken("");
  }

  function getMe() {
    return request("/api/auth/me");
  }

  function updateProfile(data) {
    return request("/api/auth/profile", { method: "PATCH", body: data });
  }

  function updateConsent(consent) {
    return request("/api/auth/consent", { method: "PATCH", body: consent });
  }

  function updatePlan(plan) {
    return request("/api/auth/plan", { method: "PATCH", body: { plan } });
  }

  // ==========================================
  // PILLAR 1: SMART STUDY & ASSESSMENTS & RESOURCES
  // ==========================================

  function uploadStudyPdf(file, subject = "General") {
    const form = new FormData();
    form.append("file", file);
    const qs = new URLSearchParams({ subject }).toString();
    return request(`/api/study/upload?${qs}`, { method: "POST", body: form });
  }

  function createMaterial({ title, subject, content }) {
    return request("/api/study/materials", {
      method: "POST",
      body: { title, subject, content }
    });
  }

  function listMaterials() {
    return request("/api/study/materials");
  }

  function getMaterial(materialId) {
    return request(`/api/study/materials/${encodeURIComponent(materialId)}`);
  }

  function deleteMaterial(materialId) {
    return request(`/api/study/materials/${encodeURIComponent(materialId)}`, {
      method: "DELETE"
    });
  }

  function summarizeMaterial(materialId, mode = "detailed") {
    return request(`/api/study/materials/${encodeURIComponent(materialId)}/summarize`, {
      method: "POST",
      body: { mode }
    });
  }

  function notesMaterial(materialId) {
    return request(`/api/study/materials/${encodeURIComponent(materialId)}/notes`, {
      method: "POST"
    });
  }

  function topicsMaterial(materialId) {
    return request(`/api/study/materials/${encodeURIComponent(materialId)}/topics`, {
      method: "POST"
    });
  }

  function mcqsMaterial(materialId, count = 5, difficulty = "Mixed") {
    return request(`/api/study/materials/${encodeURIComponent(materialId)}/mcqs`, {
      method: "POST",
      body: { count, difficulty }
    });
  }

  function explainTopic({ topic, materialId = null, level = "beginner", question = null }) {
    return request("/api/study/explain", {
      method: "POST",
      body: {
        topic,
        material_id: materialId,
        level,
        question
      }
    });
  }

  function generateRevision({ materialId = null, topic = null, content = null, flashcardCount = 8 }) {
    return request("/api/study/revision", {
      method: "POST",
      body: {
        material_id: materialId,
        topic,
        content,
        flashcard_count: flashcardCount
      }
    });
  }

  function generateMockTestFromMaterial({ materialId, numQuestions = 5, difficulty = "Mixed", focusTopics = null }) {
    return request("/api/assessment/generate-from-material", {
      method: "POST",
      body: {
        material_id: materialId,
        num_questions: numQuestions,
        difficulty,
        focus_topics: focusTopics
      }
    });
  }

  function generateTargetedPractice({ topics = null, materialId = null, numQuestions = 5, difficulty = "Medium" }) {
    return request("/api/assessment/targeted-practice", {
      method: "POST",
      body: {
        topics,
        material_id: materialId,
        num_questions: numQuestions,
        difficulty
      }
    });
  }

  function submitMockTest(testId, answers) {
    return request("/api/assessment/submit", {
      method: "POST",
      body: { test_id: testId, answers }
    });
  }

  function getWeakTopics() {
    return request("/api/assessment/weak-topics");
  }

  function getAssessmentHistory(page = 1, limit = 10) {
    return request(`/api/assessment/history?page=${page}&limit=${limit}`);
  }

  function recommendResources({ topic, knowledgeLevel = "beginner", strugglingWith = null, preferredTypes = ["video", "pdf", "practice"], materialId = null }) {
    return request("/api/resources/recommend", {
      method: "POST",
      body: {
        topic,
        knowledge_level: knowledgeLevel,
        struggling_with: strugglingWith,
        preferred_types: preferredTypes,
        material_id: materialId
      }
    });
  }

  // ==========================================
  // PILLAR 2: PERSONAL GROWTH
  // ==========================================

  function listTasks() {
    return request("/api/growth/tasks");
  }

  function createTask(payload) {
    return request("/api/growth/tasks", { method: "POST", body: payload });
  }

  function updateTask(taskId, payload) {
    return request(`/api/growth/tasks/${encodeURIComponent(taskId)}`, {
      method: "PATCH",
      body: payload
    });
  }

  function doItTomorrow(taskId, payload = {}) {
    return request(`/api/growth/tasks/${encodeURIComponent(taskId)}/do-it-tomorrow`, {
      method: "POST",
      body: payload
    });
  }

  function deleteTask(taskId) {
    return request(`/api/growth/tasks/${encodeURIComponent(taskId)}`, {
      method: "DELETE"
    });
  }

  function listGoals() {
    return request("/api/growth/goals");
  }

  function createGoal(payload) {
    return request("/api/growth/goals", { method: "POST", body: payload });
  }

  function updateGoal(goalId, payload) {
    return request(`/api/growth/goals/${encodeURIComponent(goalId)}`, {
      method: "PATCH",
      body: payload
    });
  }

  function deleteGoal(goalId) {
    return request(`/api/growth/goals/${encodeURIComponent(goalId)}`, {
      method: "DELETE"
    });
  }

  function listHabits() {
    return request("/api/growth/habits");
  }

  function createHabit(payload) {
    return request("/api/growth/habits", { method: "POST", body: payload });
  }

  function checkinHabit(habitId, date = null) {
    return request(`/api/growth/habits/${encodeURIComponent(habitId)}/checkin`, {
      method: "POST",
      body: date ? { date } : {}
    });
  }

  function deleteHabit(habitId) {
    return request(`/api/growth/habits/${encodeURIComponent(habitId)}`, {
      method: "DELETE"
    });
  }

  function logFocusSession(payload) {
    return request("/api/growth/focus-sessions", { method: "POST", body: payload });
  }

  function listReflections() {
    return request("/api/growth/reflections");
  }

  function createReflection(payload) {
    return request("/api/growth/reflections", { method: "POST", body: payload });
  }

  function generateStudyPlan(payload) {
    return request("/api/growth/study-plan", { method: "POST", body: payload });
  }

  // ==========================================
  // PILLAR 3: INTERESTS & HOBBIES
  // ==========================================

  function discoverInterests(payload) {
    return request("/api/interests/discover", { method: "POST", body: payload });
  }

  function bookmarkInterest(payload) {
    return request("/api/interests/bookmark", { method: "POST", body: payload });
  }

  function listSavedInterests() {
    return request("/api/interests/saved");
  }

  function removeSavedInterest(itemId) {
    return request(`/api/interests/saved/${encodeURIComponent(itemId)}`, {
      method: "DELETE"
    });
  }

  // ==========================================
  // PILLAR 4: CAREER & FUTURE
  // ==========================================

  function setTargetCareerPath(pathId, title = null) {
    return request("/api/career/target-path", {
      method: "POST",
      body: { path_id: pathId, title }
    });
  }

  function listSkills() {
    return request("/api/career/skills");
  }

  function addSkill(payload) {
    return request("/api/career/skills", { method: "POST", body: payload });
  }

  function updateSkill(skillId, payload) {
    return request(`/api/career/skills/${encodeURIComponent(skillId)}`, {
      method: "PATCH",
      body: payload
    });
  }

  function deleteSkill(skillId) {
    return request(`/api/career/skills/${encodeURIComponent(skillId)}`, {
      method: "DELETE"
    });
  }

  function listPortfolio() {
    return request("/api/career/portfolio");
  }

  function addPortfolioProject(payload) {
    return request("/api/career/portfolio", { method: "POST", body: payload });
  }

  function updatePortfolioProject(projectId, payload) {
    return request(`/api/career/portfolio/${encodeURIComponent(projectId)}`, {
      method: "PATCH",
      body: payload
    });
  }

  function deletePortfolioProject(projectId) {
    return request(`/api/career/portfolio/${encodeURIComponent(projectId)}`, {
      method: "DELETE"
    });
  }

  function getCareerGuidance(payload) {
    return request("/api/career/guidance", { method: "POST", body: payload });
  }

  function reviewResume(payload) {
    return request("/api/career/resume-review", { method: "POST", body: payload });
  }

  function interviewPrep(payload) {
    return request("/api/career/interview-prep", { method: "POST", body: payload });
  }

  // ==========================================
  // PILLAR 5: PERSONAL AI MENTOR & DASHBOARD
  // ==========================================

  function mentorChat({ message, threadId = null, useContext = true }) {
    return request("/api/ai/chat", {
      method: "POST",
      body: {
        message,
        thread_id: threadId,
        use_context: useContext
      }
    });
  }

  function listMentorThreads() {
    return request("/api/ai/threads");
  }

  function getMentorThread(threadId) {
    return request(`/api/ai/threads/${encodeURIComponent(threadId)}`);
  }

  function deleteMentorThread(threadId) {
    return request(`/api/ai/threads/${encodeURIComponent(threadId)}`, {
      method: "DELETE"
    });
  }

  function getDashboardOverview() {
    return request("/api/dashboard/overview");
  }

  function recordXp({ pillar, amount, label }) {
    const mappedPillar = pillar === "academics" ? "study" : pillar;
    return request("/api/dashboard/xp", {
      method: "POST",
      body: { pillar: mappedPillar, amount, label }
    });
  }

  // ==========================================
  // STATE SYNCHRONIZATION FROM MONGODB
  // ==========================================

  async function syncFromBackend() {
    if (!isAuthenticated()) return false;
    const STATE = global.GENX_STATE;
    const s = STATE.getState();

    try {
      const meRes = await getMe();
      const user = meRes.user;
      if (user) {
        s.profile.name = user.name || s.profile.name;
        s.profile.email = user.email;
        s.profile.plan = user.plan || "free";
        if (user.bio) s.profile.tag = user.bio;
        if (user.course) s.profile.focusArea = user.course;
        if (user.target_career_path) s.profile.targetCareerTitle = user.target_career_path;
        if (user.context_consent) {
          s.mentor.contextConsent = { ...s.mentor.contextConsent, ...user.context_consent };
        }
        if (typeof user.theme === "number") {
          s.settings.theme = user.theme;
        }
      }

      const [
        materialsRes,
        weakRes,
        tasksRes,
        goalsRes,
        habitsRes,
        reflectionsRes,
        interestsRes,
        skillsRes,
        portfolioRes,
        threadsRes,
        overviewRes
      ] = await Promise.allSettled([
        listMaterials(),
        getWeakTopics(),
        listTasks(),
        listGoals(),
        listHabits(),
        listReflections(),
        listSavedInterests(),
        listSkills(),
        listPortfolio(),
        listMentorThreads(),
        getDashboardOverview()
      ]);

      // Sync Study Materials into customPacks (preserving cached AI content if already generated)
      if (materialsRes.status === "fulfilled" && Array.isArray(materialsRes.value.materials)) {
        const existingByMatId = new Map(
          (s.study.customPacks || [])
            .filter(p => p.backendMaterialId)
            .map(p => [p.backendMaterialId, p])
        );
        const syncedPacks = materialsRes.value.materials.map(m => {
          const prev = existingByMatId.get(m.material_id);
          return {
            id: prev ? prev.id : `mat-${m.material_id}`,
            backendMaterialId: m.material_id,
            title: m.title || m.filename || "Study Material",
            subject: m.subject || "General",
            icon: m.source_type === "pdf" ? "📄" : "📝",
            sourceType: "backend-material",
            pages: m.total_pages || 1,
            duration: "AI-ready",
            progress: prev?.progress ?? 20,
            topics: prev?.topics || [m.subject || "Core Concept"],
            shortSummary: prev?.shortSummary || m.preview || "Click 'Generate with AI' to summarize this material.",
            detailedSummary: prev?.detailedSummary || [],
            simplifiedNotes: prev?.simplifiedNotes || [],
            topicExplanations: prev?.topicExplanations || {},
            flashcards: prev?.flashcards || [],
            questions: prev?.questions || [],
            rawPreview: m.preview || ""
          };
        });
        const localOnlyPacks = (s.study.customPacks || []).filter(p => !p.backendMaterialId);
        s.study.customPacks = [...syncedPacks, ...localOnlyPacks];
      }

      // Sync Weak Topics
      if (weakRes.status === "fulfilled") {
        const allMastery = [
          ...(weakRes.value.weak_topics || []),
          ...(weakRes.value.developing_topics || []),
          ...(weakRes.value.strong_topics || [])
        ];
        allMastery.forEach(item => {
          s.study.topicMastery[item.topic] = Math.round(item.accuracy_pct);
        });
      }

      // Sync Tasks (when user has backend tasks, mirror them)
      if (tasksRes.status === "fulfilled" && Array.isArray(tasksRes.value.tasks) && tasksRes.value.tasks.length) {
        s.growth.tasks = tasksRes.value.tasks.map(t => ({
          id: t.task_id,
          backendTaskId: t.task_id,
          title: t.title,
          priority: t.priority || "medium",
          due: t.due_date || STATE.todayISO(0),
          pillar: t.subject || "Growth",
          done: t.status === "completed",
          rescheduleCount: t.reschedule_count || 0
        }));
      }

      // Sync Goals
      if (goalsRes.status === "fulfilled" && Array.isArray(goalsRes.value.goals) && goalsRes.value.goals.length) {
        s.growth.goals = goalsRes.value.goals.map(g => ({
          id: g.goal_id,
          backendGoalId: g.goal_id,
          title: g.title,
          pillar: g.category || "Academic",
          due: g.target_date || STATE.todayISO(14),
          milestones: (g.milestones || []).map(m => ({
            id: m.id,
            text: m.title || m.text,
            done: Boolean(m.done)
          }))
        }));
      }

      // Sync Habits
      if (habitsRes.status === "fulfilled" && Array.isArray(habitsRes.value.habits) && habitsRes.value.habits.length) {
        const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
        s.growth.habits = habitsRes.value.habits.map(h => {
          const daysObj = { Mon: false, Tue: false, Wed: false, Thu: false, Fri: false, Sat: false, Sun: false };
          (h.completed_dates || []).forEach(iso => {
            const d = new Date(iso + "T00:00:00");
            const idx = (d.getDay() + 6) % 7;
            if (weekDays[idx]) daysObj[weekDays[idx]] = true;
          });
          return {
            id: h.habit_id,
            backendHabitId: h.habit_id,
            title: h.name,
            icon: "🌿",
            days: daysObj,
            completedDates: h.completed_dates || []
          };
        });
      }

      // Sync Reflections
      if (reflectionsRes.status === "fulfilled" && Array.isArray(reflectionsRes.value.reflections) && reflectionsRes.value.reflections.length) {
        s.growth.reflections = reflectionsRes.value.reflections.map(r => ({
          id: r.reflection_id,
          date: r.date || STATE.todayISO(0),
          mood: r.mood || "calm",
          wentWell: r.went_well,
          learned: r.to_improve || "Daily check-in"
        }));
      }

      // Sync Bookmarked Interests
      if (interestsRes.status === "fulfilled" && Array.isArray(interestsRes.value.saved_interests)) {
        const ids = interestsRes.value.saved_interests.map(i => i.item_id);
        if (ids.length) s.discover.bookmarkedIds = ids;
      }

      // Sync Career Skills
      if (skillsRes.status === "fulfilled" && Array.isArray(skillsRes.value.skills) && skillsRes.value.skills.length) {
        s.career.skills = skillsRes.value.skills.map(sk => ({
          id: sk.skill_id,
          backendSkillId: sk.skill_id,
          name: sk.name,
          status: sk.status === "to_learn" ? "to-learn" : sk.status,
          progress: sk.status === "completed" ? 100 : sk.status === "developing" ? 50 : 15
        }));
      }

      // Sync Portfolio Projects
      if (portfolioRes.status === "fulfilled" && Array.isArray(portfolioRes.value.projects) && portfolioRes.value.projects.length) {
        s.career.projects = portfolioRes.value.projects.map(p => ({
          id: p.project_id,
          backendProjectId: p.project_id,
          title: p.title,
          desc: p.description,
          skills: p.skills_used || [],
          link: p.link || "",
          status: p.status === "completed" ? "Completed" : p.status === "planned" ? "Planned" : "In Progress"
        }));
      }

      // Sync Mentor Threads metadata
      if (threadsRes.status === "fulfilled" && Array.isArray(threadsRes.value.threads) && threadsRes.value.threads.length) {
        const firstThread = await getMentorThread(threadsRes.value.threads[0].thread_id).catch(() => null);
        s.mentor.threads = threadsRes.value.threads.map((th, idx) => ({
          id: th.thread_id,
          backendThreadId: th.thread_id,
          title: th.title || "Mentor Conversation",
          updatedAt: (th.updated_at || "").slice(0, 10) || STATE.todayISO(0),
          messages:
            idx === 0 && firstThread && Array.isArray(firstThread.messages)
              ? firstThread.messages.map(m => ({
                  role: m.role === "assistant" ? "mentor" : "user",
                  text: m.content
                }))
              : []
        }));
        s.mentor.activeThreadId = s.mentor.threads[0].id;
      }

      // Sync Garden XP
      if (overviewRes.status === "fulfilled" && overviewRes.value.garden) {
        const gXp = overviewRes.value.garden.xp || 0;
        if (gXp > s.garden.xp) {
          s.garden.xp = gXp;
          s.xp = Math.max(s.xp, gXp);
        }
      }

      STATE.save();
      return true;
    } catch (err) {
      console.warn("Backend sync skipped:", err.message);
      return false;
    }
  }

  // ==========================================
  // AUTH MODAL (LOGIN / REGISTER)
  // ==========================================

  function openAuthModal(initialMode = "login") {
    if (global.GENX_LOGIN && global.GENX_APP) {
      if (global.GENX_UI?.closeModal) global.GENX_UI.closeModal();
      global.GENX_LOGIN.setMode(initialMode);
      global.GENX_APP.navigate("login");
      return;
    }
    const { esc, openModal, closeModal, toast } = global.GENX_UI;
    let mode = initialMode;

    function render() {
      const isReg = mode === "register";
      openModal(
        isReg ? "Create GENX Account" : "Sign In to GENX Backend",
        `
        <p class="muted" style="font-size:0.86rem;margin-bottom:14px">
          Connect your account to unlock <b>Gemini AI</b> (PDF summaries, mock tests, weak-topic practice, resource matching, and Personal AI Mentor) and save everything in <b>MongoDB</b>.
        </p>
        <form id="genxAuthForm">
          ${isReg ? `
            <div class="formrow">
              <label for="authName">Full Name</label>
              <input id="authName" required minlength="2" maxlength="100" placeholder="e.g. Piyush Maurya">
            </div>
          ` : ""}
          <div class="formrow">
            <label for="authEmail">Email Address</label>
            <input id="authEmail" type="email" required placeholder="student@college.edu">
          </div>
          <div class="formrow">
            <label for="authPassword">Password ${isReg ? "(min 8 chars)" : ""}</label>
            <input id="authPassword" type="password" required ${isReg ? 'minlength="8"' : ""} placeholder="••••••••">
          </div>
          <div id="authErrorMsg" class="muted" style="color:var(--danger);font-size:0.83rem;margin-bottom:10px;display:none"></div>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
            <button type="submit" class="primary" id="authSubmitBtn" style="flex:1">
              ${isReg ? "Register & Connect →" : "Sign In →"}
            </button>
            <button type="button" class="ghost" id="authSwitchModeBtn">
              ${isReg ? "Already have an account? Sign In" : "New student? Register"}
            </button>
          </div>
        </form>
        <div class="muted" style="font-size:0.75rem;margin-top:14px;padding-top:10px;border-top:1px solid var(--line)">
          Backend API: <code>${esc(getApiBase())}</code>
        </div>
        `
      );

      document.getElementById("authSwitchModeBtn").onclick = () => {
        mode = isReg ? "login" : "register";
        render();
      };

      document.getElementById("genxAuthForm").onsubmit = async e => {
        e.preventDefault();
        const errBox = document.getElementById("authErrorMsg");
        const submitBtn = document.getElementById("authSubmitBtn");
        errBox.style.display = "none";
        submitBtn.disabled = true;
        submitBtn.textContent = isReg ? "Creating account..." : "Signing in...";

        try {
          const email = document.getElementById("authEmail").value.trim();
          const password = document.getElementById("authPassword").value;
          if (isReg) {
            const name = document.getElementById("authName").value.trim();
            await register({ name, email, password });
          }
          await login({ email, password });
          await syncFromBackend();
          closeModal();
          if (global.GENX_APP) {
            global.GENX_APP.applyTheme(global.GENX_STATE.getState().settings.theme);
            global.GENX_APP.syncShellUI();
            global.GENX_APP.navigate(global.GENX_APP.getCurrentRoute());
          }
          toast("Connected to GENX Backend!");
        } catch (err) {
          errBox.textContent = err.message || "Authentication failed.";
          errBox.style.display = "block";
          submitBtn.disabled = false;
          submitBtn.textContent = isReg ? "Register & Connect →" : "Sign In →";
        }
      };
    }

    render();
  }

  global.GENX_API = {
    getApiBase,
    setApiBase,
    getToken,
    setToken,
    isAuthenticated,
    isBackendReachable,
    checkHealth,
    register,
    login,
    logout,
    getMe,
    updateProfile,
    updateConsent,
    updatePlan,
    uploadStudyPdf,
    createMaterial,
    listMaterials,
    getMaterial,
    deleteMaterial,
    summarizeMaterial,
    notesMaterial,
    topicsMaterial,
    mcqsMaterial,
    explainTopic,
    generateRevision,
    generateMockTestFromMaterial,
    generateTargetedPractice,
    submitMockTest,
    getWeakTopics,
    getAssessmentHistory,
    recommendResources,
    listTasks,
    createTask,
    updateTask,
    doItTomorrow,
    deleteTask,
    listGoals,
    createGoal,
    updateGoal,
    deleteGoal,
    listHabits,
    createHabit,
    checkinHabit,
    deleteHabit,
    logFocusSession,
    listReflections,
    createReflection,
    generateStudyPlan,
    discoverInterests,
    bookmarkInterest,
    listSavedInterests,
    removeSavedInterest,
    setTargetCareerPath,
    listSkills,
    addSkill,
    updateSkill,
    deleteSkill,
    listPortfolio,
    addPortfolioProject,
    updatePortfolioProject,
    deletePortfolioProject,
    getCareerGuidance,
    reviewResume,
    interviewPrep,
    mentorChat,
    listMentorThreads,
    getMentorThread,
    deleteMentorThread,
    getDashboardOverview,
    recordXp,
    syncFromBackend,
    openAuthModal
  };
})(window);
