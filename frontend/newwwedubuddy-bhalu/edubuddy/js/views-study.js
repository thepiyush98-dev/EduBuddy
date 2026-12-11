/* ==========================================================================
   GENX — PILLAR 1: SMART STUDY WORKFLOW
   STUDY → PRACTICE → EVALUATE → IDENTIFY WEAKNESSES → IMPROVE → REPEAT
   ========================================================================== */

(function (global) {
  "use strict";

  const { esc, openModal, closeModal, confirmAction, notifyProgress, toast } = global.GENX_UI;
  const STATE = global.GENX_STATE;

  // Ephemeral session state for PDF blob URLs and active quiz/test runners
  const pdfBlobUrls = {};
  let activeQuizSession = null;
  let mockTimerInterval = null;
  let flashcardIdx = 0;
  let flashcardFlipped = false;
  let aiBusyLabel = "";

  function isBackendReady() {
    return Boolean(global.GENX_API && global.GENX_API.isAuthenticated());
  }

  function renderAiMarkdown(text) {
    return esc(text || "")
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/\n/g, "<br>");
  }

  const ACTIONS = [
    { id: "shortSummary", icon: "📄", title: "Short Summary", sub: "1-min overview" },
    { id: "detailedSummary", icon: "📚", title: "Detailed Summary", sub: "Structured sections" },
    { id: "simplifiedNotes", icon: "✨", title: "Simplified Notes", sub: "Plain-language bullets" },
    { id: "explainTopic", icon: "💡", title: "Explain a Topic", sub: "Step-by-step intuition" },
    { id: "mcqs", icon: "📝", title: "Generate MCQs", sub: "Practice & check" },
    { id: "mockTest", icon: "⏱️", title: "Create Mock Test", sub: "Timed assessment" },
    { id: "revision", icon: "🪄", title: "Revision Material", sub: "Flashcards & recap" }
  ];

  function renderStudy(container) {
    const s = STATE.getState();
    const packs = STATE.getAllStudyPacks();
    let pack = packs.find(p => p.id === s.study.activePackId) || packs[0];
    if (pack && s.study.activePackId !== pack.id) {
      s.study.activePackId = pack.id;
      STATE.save();
    }

    const understoodList = s.study.understoodTopics[pack.id] || [];
    const progressPct = s.study.packProgress[pack.id] ?? pack.progress ?? 15;

    // Identify weak topics across studied mastery
    const weakTopics = Object.entries(s.study.topicMastery || {})
      .filter(([, score]) => score < 70)
      .sort((a, b) => a[1] - b[1]);

    container.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">PILLAR 1 · ACADEMICS & AI TUTOR</div>
          <h1>Smart Study Workspace</h1>
          <p>Select or upload material, study with structured modes, take practice checks, and close weak-topic gaps.</p>
        </div>
        <div class="head-actions">
          <span class="tag ${isBackendReady() ? "green" : ""}">${isBackendReady() ? "☁ Gemini AI Connected" : "Demo Mode · Sign in for AI"}</span>
          <button class="ghost" id="smartResourceBtn">🔎 Match Resources</button>
          <button class="secondary" id="addStudyMaterialBtn">＋ Add Topic / Notes</button>
          <label class="primary" for="studyPdfInput" style="cursor:pointer">Upload PDF +</label>
          <input type="file" id="studyPdfInput" accept=".pdf,application/pdf" hidden>
        </div>
      </div>

      <div class="split-workspace">
        <!-- Step 1: Material Library Sidebar -->
        <aside class="stack">
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
              <h2 style="font-size:1rem">1. Study Materials</h2>
              <span class="muted" style="font-size:0.76rem">${packs.length} packs</span>
            </div>
            <div class="stack" style="gap:8px" id="studyPackList">
              ${packs.map(p => {
                const isSelected = p.id === pack.id;
                const pct = s.study.packProgress[p.id] ?? p.progress ?? 10;
                const isCustom = p.sourceType !== "demo-pack";
                return `
                  <div class="task-item ${isSelected ? "just-moved" : ""}" style="flex-direction:column;gap:8px;cursor:pointer;${isSelected ? "border-color:var(--green);background:var(--soft-green)" : ""}" data-select-pack="${p.id}">
                    <div style="display:flex;align-items:center;gap:10px;width:100%">
                      <span style="font-size:20px">${p.icon}</span>
                      <div style="flex:1;min-width:0">
                        <b style="display:block;font-size:0.88rem">${esc(p.title)}</b>
                        <span class="muted" style="font-size:0.75rem">${esc(p.subject)} · ${p.pages}p</span>
                      </div>
                      ${isCustom ? `<button type="button" class="ghost" style="padding:3px 7px;font-size:0.72rem" data-delete-pack="${p.id}" title="Remove pack">✕</button>` : ""}
                    </div>
                    <div class="progress" style="width:100%;height:5px"><span style="width:${pct}%"></span></div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>

          <!-- Uploaded PDF Files List -->
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <h3 style="font-size:0.95rem">Uploaded PDFs (Local)</h3>
              <span class="tag">Client-only</span>
            </div>
            <p class="muted" style="font-size:0.78rem;margin-bottom:10px">
              PDFs can be previewed locally in your browser. Automated AI PDF parsing is not connected in this frontend demo.
            </p>
            ${s.study.uploadedPdfs.length ? `
              <div class="stack" style="gap:8px">
                ${s.study.uploadedPdfs.map(f => `
                  <div class="task-item" style="padding:9px 10px">
                    <div style="min-width:0;flex:1">
                      <b style="display:block;font-size:0.82rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(f.name)}</b>
                      <span class="muted" style="font-size:0.73rem">${f.sizeLabel} · ${f.addedAt}</span>
                    </div>
                    <div style="display:flex;gap:5px">
                      <button type="button" class="ghost" style="padding:4px 8px;font-size:0.75rem" data-preview-pdf="${f.id}">Preview</button>
                      <button type="button" class="danger-btn" style="padding:4px 8px;font-size:0.75rem" data-remove-pdf="${f.id}">✕</button>
                    </div>
                  </div>
                `).join("")}
              </div>
            ` : `<div class="empty-box" style="padding:18px 12px"><p class="muted" style="font-size:0.8rem">No PDFs selected yet. Use "Upload PDF +" above to test local preview.</p></div>`}
          </div>

          <!-- Weak Topics Tracker -->
          <div class="card warm">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <h3 style="font-size:0.95rem">Weak-Topic Radar</h3>
              <span class="badge-brutal warm">Improve Loop</span>
            </div>
            ${weakTopics.length ? `
              <div class="stack" style="gap:8px;margin-bottom:10px">
                ${weakTopics.slice(0, 4).map(([topic, score]) => `
                  <div>
                    <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:3px">
                      <span>${esc(topic)}</span>
                      <b>${score}%</b>
                    </div>
                    <div class="progress warn" style="height:6px"><span style="width:${score}%"></span></div>
                  </div>
                `).join("")}
              </div>
              <button class="primary" style="width:100%" id="startTargetedWeakBtn">Practise Weak Topics →</button>
            ` : `<p class="muted" style="font-size:0.82rem">All tracked topics are above 70% mastery! Take a mock test to challenge yourself.</p>`}
          </div>
        </aside>

        <!-- Step 2 & 3: Action Selector + Workspace -->
        <div class="stack">
          <section class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px">
              <div>
                <span class="eyebrow">2. CHOOSE STUDY ACTION · ${esc(pack.title.toUpperCase())}</span>
                <div style="display:flex;align-items:center;gap:10px;margin-top:4px">
                  <span class="muted" style="font-size:0.82rem">Material mastery: <b>${progressPct}%</b></span>
                  <span class="muted" style="font-size:0.82rem">· Topics understood: <b>${understoodList.length}/${pack.topics.length}</b></span>
                </div>
              </div>
              <button class="secondary" id="markPackStudiedBtn">✓ Complete Study Session (+15 XP)</button>
            </div>
            <div class="study-action-grid">
              ${ACTIONS.map(a => `
                <button type="button" class="study-action-btn ${s.study.activeAction === a.id ? "active" : ""}" data-study-action="${a.id}">
                  <span style="font-size:18px">${a.icon}</span>
                  <b style="font-size:0.86rem">${a.title}</b>
                  <span class="muted" style="font-size:0.74rem">${a.sub}</span>
                </button>
              `).join("")}
            </div>
          </section>

          <section class="card" id="studyWorkspaceArea">
            ${renderWorkspaceContent(pack, s)}
          </section>
        </div>
      </div>
    `;

    bindStudyEvents(container, pack);
  }

  function renderWorkspaceContent(pack, s) {
    const action = s.study.activeAction || "shortSummary";
    const understood = s.study.understoodTopics[pack.id] || [];

    if (action === "shortSummary") {
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap">
          <div>
            <span class="eyebrow">3. STUDY WORKSPACE · SHORT SUMMARY</span>
            <h2 style="font-size:1.25rem;margin-top:4px">${pack.icon} ${esc(pack.title)}</h2>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="tag">~${esc(pack.duration)} read</span>
            ${pack.backendMaterialId && isBackendReady() ? `<button type="button" class="secondary" data-ai-gen="shortSummary">${aiBusyLabel === "shortSummary" ? "Generating..." : "✨ Generate with AI"}</button>` : ""}
          </div>
        </div>
        <div class="neu-inset" style="padding:18px;margin-bottom:16px;font-size:0.96rem;line-height:1.7">
          ${renderAiMarkdown(pack.shortSummary)}
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
          <button class="ghost" data-switch-action="detailedSummary">Read Detailed Summary →</button>
          <button class="primary" data-switch-action="mcqs">Test Yourself with MCQs →</button>
        </div>
      `;
    }

    if (action === "detailedSummary") {
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px">
          <div>
            <span class="eyebrow">3. STUDY WORKSPACE · DETAILED SUMMARY</span>
            <h2 style="font-size:1.25rem;margin-top:4px">Structured Concept Breakdown</h2>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            ${pack.backendMaterialId && isBackendReady() ? `<button type="button" class="secondary" data-ai-gen="detailedSummary">${aiBusyLabel === "detailedSummary" ? "Generating..." : "✨ Generate with AI"}</button>` : ""}
            <button class="ghost" data-switch-action="shortSummary">← Back to Short Summary</button>
          </div>
        </div>
        <div class="stack" style="gap:12px;margin-bottom:16px">
          ${(pack.detailedSummary || []).length ? pack.detailedSummary.map((sec, i) => `
            <div style="padding:14px 16px;border-radius:15px;background:var(--bg);border:1px solid var(--line)">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
                <b style="font-size:0.96rem">${esc(sec.heading)}</b>
                ${pack.topics[i] ? `
                  <button type="button" class="chip ${understood.includes(pack.topics[i]) ? "active" : ""}" data-toggle-topic="${esc(pack.topics[i])}">
                    ${understood.includes(pack.topics[i]) ? "✓ Understood" : "Mark understood"}
                  </button>
                ` : ""}
              </div>
              <div class="muted" style="font-size:0.9rem;line-height:1.65">${renderAiMarkdown(sec.body)}</div>
            </div>
          `).join("") : `<div class="empty-box"><p class="muted">Click <b>✨ Generate with AI</b> above to create a detailed Gemini summary from this material.</p></div>`}
        </div>
        <button class="primary" data-switch-action="mcqs">Proceed to Practice MCQs →</button>
      `;
    }

    if (action === "simplifiedNotes") {
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px">
          <div>
            <span class="eyebrow">3. STUDY WORKSPACE · SIMPLIFIED NOTES</span>
            <h2 style="font-size:1.25rem;margin-top:4px">Plain-Language Takeaways</h2>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            ${pack.backendMaterialId && isBackendReady() ? `<button type="button" class="secondary" data-ai-gen="simplifiedNotes">${aiBusyLabel === "simplifiedNotes" ? "Generating..." : "✨ Generate with AI"}</button>` : ""}
            <button class="ghost" data-switch-action="revision">Flip Flashcards →</button>
          </div>
        </div>
        ${pack.aiNotesMarkdown ? `
          <div class="neu-inset" style="padding:18px;margin-bottom:16px;font-size:0.92rem;line-height:1.7">${renderAiMarkdown(pack.aiNotesMarkdown)}</div>
        ` : (pack.simplifiedNotes || []).length ? `
          <ul style="margin:0 0 18px;padding-left:20px;display:grid;gap:10px">
            ${pack.simplifiedNotes.map(n => `<li style="line-height:1.6">${esc(n)}</li>`).join("")}
          </ul>
        ` : `<div class="empty-box" style="margin-bottom:16px"><p class="muted">Click <b>✨ Generate with AI</b> above to turn this material into structured student notes.</p></div>`}
        <button class="primary" data-switch-action="mcqs">Check Understanding (MCQs) →</button>
      `;
    }

    if (action === "explainTopic") {
      const idx = Math.min(s.study.activeTopicIndex || 0, Math.max(0, (pack.topics || []).length - 1));
      const topicName = (pack.topics && pack.topics[idx]) || pack.title;
      const explanation = (pack.topicExplanations && pack.topicExplanations[topicName]) || "Explore how this concept works step by step.";
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px">
          <div>
            <span class="eyebrow">3. STUDY WORKSPACE · TOPIC TUTOR</span>
            <h2 style="font-size:1.25rem;margin-top:4px">Explain a Topic Intuitively</h2>
          </div>
          ${isBackendReady() ? `<button type="button" class="secondary" id="askCustomExplainBtn">💡 Ask AI Any Topic</button>` : ""}
        </div>
        <div class="chip-row" style="margin-bottom:16px">
          ${(pack.topics || [pack.title]).map((t, i) => `
            <button type="button" class="chip ${i === idx ? "active" : ""}" data-explain-idx="${i}">${esc(t)}</button>
          `).join("")}
        </div>
        <div class="card warm" style="margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:8px">
            <h3 style="font-size:1.05rem">${esc(topicName)}</h3>
            <div style="display:flex;gap:8px;align-items:center">
              <span class="tag green">Mastery: ${s.study.topicMastery[topicName] ?? 65}%</span>
              ${isBackendReady() ? `<button type="button" class="secondary" style="padding:5px 10px;font-size:0.78rem" data-ai-explain-topic="${esc(topicName)}">${aiBusyLabel === "explainTopic" ? "Explaining..." : "✨ AI Explain"}</button>` : ""}
            </div>
          </div>
          <div style="line-height:1.7;margin-bottom:12px">${renderAiMarkdown(explanation)}</div>
          <button type="button" class="chip ${understood.includes(topicName) ? "active" : ""}" data-toggle-topic="${esc(topicName)}">
            ${understood.includes(topicName) ? "✓ Marked as Understood" : "Mark Topic Understood"}
          </button>
        </div>
        <button class="primary" data-switch-action="mcqs">Practise Questions on ${esc(pack.title)} →</button>
      `;
    }

    if (action === "revision") {
      const deck = pack.flashcards || [];
      if (!deck.length) {
        return `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:10px">
            <div>
              <span class="eyebrow">3. REVISION MATERIAL · FLASHCARDS</span>
              <h2 style="font-size:1.25rem;margin-top:4px">Flashcards & Quick Recap</h2>
            </div>
            ${isBackendReady() ? `<button type="button" class="primary" data-ai-gen="revision">${aiBusyLabel === "revision" ? "Generating..." : "✨ Generate Flashcards with AI"}</button>` : ""}
          </div>
          <div class="empty-box"><p class="muted">${isBackendReady() ? "Click Generate Flashcards with AI to create a custom revision deck from this material." : "No flashcards in this pack yet."}</p></div>
        `;
      }
      const card = deck[flashcardIdx % deck.length];
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px">
          <div>
            <span class="eyebrow">3. REVISION MATERIAL · FLASHCARDS</span>
            <h2 style="font-size:1.25rem;margin-top:4px">Card ${(flashcardIdx % deck.length) + 1} of ${deck.length}</h2>
          </div>
          <span class="muted" style="font-size:0.82rem">Press Space/Enter or click to flip</span>
        </div>
        <div class="flashcard ${flashcardFlipped ? "flipped" : ""}" id="studyFlashcard" tabindex="0" role="button" aria-label="Flip flashcard">
          <div>
            <strong style="font-size:1.2rem;display:block;margin-bottom:8px">${esc(flashcardFlipped ? card.back : card.front)}</strong>
            <span class="muted" style="font-size:0.82rem">${flashcardFlipped ? "Answer · click to flip back" : "Prompt · click to reveal answer"}</span>
          </div>
        </div>
        <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap">
          <button class="ghost" id="prevFlashBtn">← Previous</button>
          <button class="secondary" id="againFlashBtn">Keep Reviewing</button>
          <button class="primary" style="flex:1" id="nextFlashBtn">Got It · Next →</button>
        </div>
      `;
    }

    if (action === "mcqs" || action === "mockTest" || action === "targeted") {
      return renderPracticeOrResults(pack, action);
    }

    return "";
  }

  function startSessionForAction(pack, mode) {
    clearInterval(mockTimerInterval);
    let questions = [];
    if (mode === "targeted") {
      const s = STATE.getState();
      const allPacks = STATE.getAllStudyPacks();
      const weakSet = new Set(
        Object.entries(s.study.topicMastery || {})
          .filter(([, score]) => score < 70)
          .map(([t]) => t)
      );
      allPacks.forEach(p => {
        p.questions.forEach(q => {
          if (weakSet.has(q.topic)) questions.push(q);
        });
      });
      if (!questions.length) questions = pack.questions.slice();
    } else if (mode === "mockTest") {
      const allPacks = STATE.getAllStudyPacks();
      const pool = [...pack.questions];
      allPacks.forEach(p => {
        if (p.id !== pack.id) pool.push(...p.questions);
      });
      questions = pool.slice(0, 8);
    } else {
      questions = pack.questions.slice(0, 5);
    }

    activeQuizSession = {
      packId: pack.id,
      packTitle: pack.title,
      mode,
      questions,
      answers: new Array(questions.length).fill(null),
      currentIdx: 0,
      submitted: false,
      secondsLeft: mode === "mockTest" ? 300 : null
    };

    if (mode === "mockTest") {
      mockTimerInterval = setInterval(() => {
        if (!activeQuizSession || activeQuizSession.submitted) {
          clearInterval(mockTimerInterval);
          return;
        }
        activeQuizSession.secondsLeft--;
        const timerEl = document.getElementById("mockTimerBadge");
        if (timerEl) {
          const m = Math.floor(activeQuizSession.secondsLeft / 60).toString().padStart(2, "0");
          const sec = (activeQuizSession.secondsLeft % 60).toString().padStart(2, "0");
          timerEl.textContent = `⏱️ ${m}:${sec}`;
        }
        if (activeQuizSession.secondsLeft <= 0) {
          clearInterval(mockTimerInterval);
          submitActiveQuiz();
        }
      }, 1000);
    }
  }

  function renderPracticeOrResults(pack, mode) {
    if (!activeQuizSession || activeQuizSession.packId !== pack.id || activeQuizSession.mode !== mode) {
      if (pack.backendMaterialId && isBackendReady()) {
        startBackendQuizSession(pack, mode);
        return `
          <div class="empty-box" style="padding:36px 20px">
            <h3 style="margin-bottom:6px">Generating ${mode === "mockTest" ? "Mock Test" : mode === "targeted" ? "Targeted Weak-Topic Practice" : "Practice MCQs"} with Gemini AI...</h3>
            <p class="muted">Analyzing <b>${esc(pack.title)}</b> and tailoring questions to your level.</p>
          </div>
        `;
      }
      startSessionForAction(pack, mode);
    }

    const sess = activeQuizSession;
    if (sess && sess.loading) {
      return `
        <div class="empty-box" style="padding:36px 20px">
          <h3 style="margin-bottom:6px">Generating questions with Gemini AI...</h3>
          <p class="muted">Please wait a moment.</p>
        </div>
      `;
    }

    if (sess.submitted) {
      return renderEvaluationReport(sess);
    }

    const q = sess.questions[sess.currentIdx];
    const chosen = sess.answers[sess.currentIdx];
    const answeredCount = sess.answers.filter(a => a !== null).length;

    let timerBadge = "";
    if (sess.secondsLeft !== null) {
      const m = Math.floor(sess.secondsLeft / 60).toString().padStart(2, "0");
      const sec = (sess.secondsLeft % 60).toString().padStart(2, "0");
      timerBadge = `<span class="badge-brutal warm" id="mockTimerBadge">⏱️ ${m}:${sec}</span>`;
    }

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
        <div>
          <span class="eyebrow">4. ${mode === "mockTest" ? "TIMED MOCK TEST" : mode === "targeted" ? "TARGETED WEAK-TOPIC PRACTICE" : "PRACTICE MCQS"}</span>
          <h2 style="font-size:1.2rem;margin-top:4px">Question ${sess.currentIdx + 1} of ${sess.questions.length}</h2>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          ${timerBadge}
          <span class="tag green">${esc(q.topic)}</span>
        </div>
      </div>

      <div class="progress" style="margin-bottom:14px"><span style="width:${Math.round(((sess.currentIdx + 1) / sess.questions.length) * 100)}%"></span></div>

      <div class="q-nav-grid" style="margin-bottom:14px" aria-label="Question navigator">
        ${sess.questions.map((_, i) => `
          <button type="button" class="q-dot ${i === sess.currentIdx ? "current" : sess.answers[i] !== null ? "answered" : ""}" data-q-jump="${i}">${i + 1}</button>
        `).join("")}
      </div>

      <div class="quiz-question">${esc(q.q)}</div>
      <div class="answers" style="margin-bottom:16px">
        ${q.a.map((opt, i) => `
          <button type="button" class="answer ${chosen === i ? "selected" : ""}" data-q-choose="${i}">
            <b>${String.fromCharCode(65 + i)}.</b> ${esc(opt)}
          </button>
        `).join("")}
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div style="display:flex;gap:8px">
          <button type="button" class="ghost" id="qPrevBtn" ${sess.currentIdx === 0 ? "disabled" : ""}>← Previous</button>
          <button type="button" class="secondary" id="qNextBtn" ${sess.currentIdx >= sess.questions.length - 1 ? "disabled" : ""}>Next →</button>
        </div>
        <button type="button" class="primary" id="qSubmitBtn">${answeredCount === sess.questions.length ? "Submit & Evaluate →" : `Submit (${answeredCount}/${sess.questions.length} answered)`}</button>
      </div>
    `;
  }

  async function startBackendQuizSession(pack, mode) {
    clearInterval(mockTimerInterval);
    activeQuizSession = {
      packId: pack.id,
      packTitle: pack.title,
      mode,
      loading: true,
      questions: [],
      answers: [],
      currentIdx: 0,
      submitted: false,
      secondsLeft: mode === "mockTest" ? 300 : null
    };

    try {
      const s = STATE.getState();
      let apiRes;
      if (mode === "targeted") {
        const weakTopics = Object.entries(s.study.topicMastery || {})
          .filter(([, score]) => score < 70)
          .map(([t]) => t);
        apiRes = await global.GENX_API.generateTargetedPractice({
          topics: weakTopics.length ? weakTopics : pack.topics,
          materialId: pack.backendMaterialId,
          numQuestions: 5,
          difficulty: "Medium"
        });
      } else {
        apiRes = await global.GENX_API.generateMockTestFromMaterial({
          materialId: pack.backendMaterialId,
          numQuestions: mode === "mockTest" ? 8 : 5,
          difficulty: "Mixed"
        });
      }

      const mappedQuestions = (apiRes.questions || []).map(q => {
        const keys = ["A", "B", "C", "D"];
        return {
          backendId: String(q.id),
          topic: q.topic || pack.subject || "General",
          q: q.question,
          a: keys.map(k => q.options?.[k] || ""),
          optionKeys: keys,
          correct: 0,
          why: ""
        };
      });

      if (!mappedQuestions.length) throw new Error("No questions returned.");

      activeQuizSession = {
        packId: pack.id,
        packTitle: pack.title,
        mode,
        loading: false,
        backendTestId: apiRes.test_id,
        questions: mappedQuestions,
        answers: new Array(mappedQuestions.length).fill(null),
        currentIdx: 0,
        submitted: false,
        secondsLeft: mode === "mockTest" ? 300 : null
      };

      if (mode === "mockTest") {
        mockTimerInterval = setInterval(() => {
          if (!activeQuizSession || activeQuizSession.submitted) {
            clearInterval(mockTimerInterval);
            return;
          }
          activeQuizSession.secondsLeft--;
          const timerEl = document.getElementById("mockTimerBadge");
          if (timerEl) {
            const m = Math.floor(activeQuizSession.secondsLeft / 60).toString().padStart(2, "0");
            const sec = (activeQuizSession.secondsLeft % 60).toString().padStart(2, "0");
            timerEl.textContent = `⏱️ ${m}:${sec}`;
          }
          if (activeQuizSession.secondsLeft <= 0) {
            clearInterval(mockTimerInterval);
            submitActiveQuiz();
          }
        }, 1000);
      }
    } catch (err) {
      toast(`Backend test fallback: ${err.message}`);
      startSessionForAction(pack, mode);
    }

    const viewEl = document.getElementById("view-study");
    if (viewEl && global.GENX_APP?.getCurrentRoute() === "study") {
      renderStudy(viewEl);
    }
  }

  async function submitActiveQuiz() {
    if (!activeQuizSession || activeQuizSession.submitted) return;
    clearInterval(mockTimerInterval);
    activeQuizSession.submitted = true;

    const s = STATE.getState();
    const sess = activeQuizSession;
    let correctCount = 0;
    const topicStats = {};

    if (sess.backendTestId && isBackendReady()) {
      try {
        const answersMap = {};
        sess.questions.forEach((q, i) => {
          const pickedIdx = sess.answers[i];
          if (pickedIdx !== null && q.optionKeys?.[pickedIdx]) {
            answersMap[q.backendId] = q.optionKeys[pickedIdx];
          }
        });
        const evalRes = await global.GENX_API.submitMockTest(sess.backendTestId, answersMap);
        correctCount = evalRes.correct_answers || 0;
        const resultById = new Map((evalRes.results || []).map(r => [String(r.question_id), r]));
        sess.questions.forEach((q, i) => {
          const r = resultById.get(q.backendId);
          if (r) {
            q.correct = Math.max(0, (q.optionKeys || ["A", "B", "C", "D"]).indexOf(r.correct_answer));
            q.why = r.explanation || "";
          }
        });
        (evalRes.topic_breakdown || []).forEach(tb => {
          topicStats[tb.topic] = { correct: tb.correct, total: tb.total_questions };
          s.study.topicMastery[tb.topic] = Math.round(tb.accuracy_pct);
        });
        sess.backendEvaluation = evalRes;
      } catch (err) {
        toast(`Could not submit to server: ${err.message}`);
      }
    } else {
      sess.questions.forEach((q, i) => {
        const isRight = sess.answers[i] === q.correct;
        if (isRight) correctCount++;
        if (!topicStats[q.topic]) topicStats[q.topic] = { correct: 0, total: 0 };
        topicStats[q.topic].total++;
        if (isRight) topicStats[q.topic].correct++;
      });

      // Update topic mastery & pack progress
      Object.entries(topicStats).forEach(([topic, st]) => {
        const pct = Math.round((st.correct / st.total) * 100);
        const prev = s.study.topicMastery[topic] ?? 60;
        s.study.topicMastery[topic] = Math.round((prev * 0.4) + (pct * 0.6));
      });
    }

    const scorePct = Math.round((correctCount / sess.questions.length) * 100);
    const prevPack = s.study.packProgress[sess.packId] ?? 20;
    s.study.packProgress[sess.packId] = Math.min(100, Math.max(prevPack, Math.round(prevPack * 0.5 + scorePct * 0.5)));

    s.study.quizHistory.unshift({
      date: STATE.todayISO(0),
      packTitle: sess.packTitle,
      mode: sess.mode,
      score: correctCount,
      total: sess.questions.length,
      pct: scorePct
    });
    s.study.quizHistory = s.study.quizHistory.slice(0, 15);

    const xpEarned = sess.mode === "mockTest" ? 25 : sess.mode === "targeted" ? 18 : 15;
    const res = STATE.awardProgress({
      amount: xpEarned,
      pillar: "academics",
      label: `Evaluated ${sess.packTitle} (${correctCount}/${sess.questions.length})`,
      dedupeKey: `study-quiz-${sess.packId}-${sess.mode}`,
      maxPerDay: 2
    });
    notifyProgress(res, `Quiz evaluated (${scorePct}%)`);

    const ws = document.getElementById("studyWorkspaceArea");
    if (ws) {
      const pack = STATE.getAllStudyPacks().find(p => p.id === sess.packId) || STATE.getAllStudyPacks()[0];
      ws.innerHTML = renderEvaluationReport(sess);
      bindStudyEvents(document.getElementById("view-study"), pack);
    }
  }

  function renderEvaluationReport(sess) {
    let correctCount = 0;
    const topicStats = {};
    sess.questions.forEach((q, i) => {
      const isRight = sess.answers[i] === q.correct;
      if (isRight) correctCount++;
      if (!topicStats[q.topic]) topicStats[q.topic] = { correct: 0, total: 0 };
      topicStats[q.topic].total++;
      if (isRight) topicStats[q.topic].correct++;
    });

    const pct = Math.round((correctCount / sess.questions.length) * 100);
    const weakList = Object.entries(topicStats).filter(([, st]) => (st.correct / st.total) < 0.7);

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px">
        <div>
          <span class="eyebrow">5. RESULTS & EVALUATION REPORT</span>
          <h2 style="font-size:1.3rem;margin-top:4px">Score: ${correctCount} / ${sess.questions.length} (${pct}%)</h2>
        </div>
        <span class="badge-brutal ${pct >= 70 ? "" : "warm"}">${pct >= 80 ? "Strong Mastery 🌟" : pct >= 60 ? "Solid Progress 🌱" : "Needs Targeted Review 🎯"}</span>
      </div>

      <div class="grid3" style="margin-bottom:16px">
        <div class="neu-inset" style="padding:12px">
          <strong style="font-size:1.3rem;color:var(--ok)">${correctCount}</strong>
          <div class="muted" style="font-size:0.78rem">Correct Answers</div>
        </div>
        <div class="neu-inset" style="padding:12px">
          <strong style="font-size:1.3rem;color:var(--danger)">${sess.questions.length - correctCount}</strong>
          <div class="muted" style="font-size:0.78rem">Incorrect / Unanswered</div>
        </div>
        <div class="neu-inset" style="padding:12px">
          <strong style="font-size:1.3rem">${weakList.length}</strong>
          <div class="muted" style="font-size:0.78rem">Topics to Improve</div>
        </div>
      </div>

      <h3 style="font-size:0.98rem;margin-bottom:8px">Topic-Wise Performance</h3>
      <div class="stack" style="gap:8px;margin-bottom:16px">
        ${Object.entries(topicStats).map(([topic, st]) => {
          const tp = Math.round((st.correct / st.total) * 100);
          return `
            <div style="padding:10px 12px;border-radius:12px;background:var(--bg);border:1px solid var(--line)">
              <div style="display:flex;justify-content:space-between;font-size:0.84rem;margin-bottom:5px">
                <b>${esc(topic)}</b>
                <span>${st.correct}/${st.total} (${tp}%)</span>
              </div>
              <div class="progress ${tp < 70 ? "warn" : ""}"><span style="width:${tp}%"></span></div>
            </div>
          `;
        }).join("")}
      </div>

      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:18px">
        ${weakList.length ? `<button type="button" class="primary" id="remediateWeakBtn">6. Practise Weak Topics →</button>` : ""}
        <button type="button" class="secondary" id="retakeQuizBtn">Retake Practice</button>
        <button type="button" class="ghost" data-switch-action="simplifiedNotes">Review Notes</button>
      </div>

      <h3 style="font-size:0.98rem;margin-bottom:8px">Answer Explanations</h3>
      <div class="stack" style="gap:10px">
        ${sess.questions.map((q, i) => {
          const picked = sess.answers[i];
          const ok = picked === q.correct;
          return `
            <div style="padding:12px 14px;border-radius:14px;border:1px solid ${ok ? "var(--ok)" : "var(--danger)"};background:${ok ? "var(--ok-bg)" : "var(--danger-bg)"}">
              <div style="font-weight:750;font-size:0.88rem;margin-bottom:4px">Q${i + 1}. ${esc(q.q)}</div>
              <div style="font-size:0.82rem;margin-bottom:4px">
                Your answer: <b>${picked !== null ? esc(q.a[picked]) : "Not answered"}</b> ·
                Correct: <b>${esc(q.a[q.correct])}</b>
              </div>
              <div class="muted" style="font-size:0.8rem">${esc(q.why)}</div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function bindStudyEvents(container, pack) {
    const s = STATE.getState();

    // Select study pack
    container.querySelectorAll("[data-select-pack]").forEach(card => {
      card.onclick = e => {
        if (e.target.closest("[data-delete-pack]")) return;
        s.study.activePackId = card.dataset.selectPack;
        s.study.activeTopicIndex = 0;
        activeQuizSession = null;
        flashcardIdx = 0;
        flashcardFlipped = false;
        STATE.save();
        renderStudy(container);
      };
    });

    // Delete custom study pack
    container.querySelectorAll("[data-delete-pack]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const id = btn.dataset.deletePack;
        const targetPack = s.study.customPacks.find(p => p.id === id);
        confirmAction({
          title: "Remove study pack?",
          message: "This will remove this custom study pack from your library.",
          confirmLabel: "Remove",
          danger: true,
          onConfirm: () => {
            if (targetPack?.backendMaterialId && isBackendReady()) {
              global.GENX_API.deleteMaterial(targetPack.backendMaterialId).catch(() => {});
            }
            s.study.customPacks = s.study.customPacks.filter(p => p.id !== id);
            if (s.study.activePackId === id) {
              s.study.activePackId = STATE.getAllStudyPacks()[0]?.id || "memory-science";
            }
            STATE.save();
            toast("Study pack removed");
            renderStudy(container);
          }
        });
      };
    });

    // Upload PDF (with real FastAPI + pypdf extraction when signed in)
    const pdfInput = document.getElementById("studyPdfInput");
    if (pdfInput) {
      pdfInput.onchange = async e => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
          toast("Please choose a valid PDF file.");
          e.target.value = "";
          return;
        }
        if (file.size > 10 * 1024 * 1024) {
          toast("PDF must be 10 MB or less.");
          e.target.value = "";
          return;
        }
        const id = "pdf-" + Date.now();
        pdfBlobUrls[id] = URL.createObjectURL(file);
        s.study.uploadedPdfs.unshift({
          id,
          name: file.name,
          sizeLabel: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
          addedAt: STATE.todayISO(0)
        });

        let newPack = null;
        if (isBackendReady()) {
          toast(`Uploading & extracting ${file.name}...`);
          try {
            const up = await global.GENX_API.uploadStudyPdf(file, "Uploaded PDF");
            newPack = STATE.createCustomStudyPack(
              file.name.replace(/\.pdf$/i, ""),
              up.subject || "Uploaded PDF",
              up.extracted_text
            );
            newPack.backendMaterialId = up.material_id;
            newPack.pages = up.total_pages || 1;
            newPack.sourceType = "backend-material";
            toast(`Uploaded ${file.name} (${up.total_pages} pages extracted)`);
          } catch (err) {
            toast(`Backend upload failed (${err.message}); using local preview.`);
          }
        }

        if (!newPack) {
          newPack = STATE.createCustomStudyPack(
            file.name.replace(/\.pdf$/i, ""),
            "Uploaded PDF (Local Preview)",
            `Local PDF selected: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB). Sign in to extract text and run Gemini AI.`
          );
          toast(`Selected ${file.name} for local preview`);
        }

        s.study.customPacks.unshift(newPack);
        s.study.activePackId = newPack.id;
        s.study.activeAction = "shortSummary";
        STATE.save();
        renderStudy(container);
        e.target.value = "";
      };
    }

    // Preview / Remove PDF
    container.querySelectorAll("[data-preview-pdf]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.previewPdf;
        const meta = s.study.uploadedPdfs.find(f => f.id === id);
        const url = pdfBlobUrls[id];
        if (!url) {
          openModal("PDF Preview Unavailable", `<p class="muted">Because browser security does not persist raw file blobs across page refreshes, please re-select <b>${esc(meta?.name || "this PDF")}</b> to view it again locally.</p>`);
          return;
        }
        openModal(
          `Local PDF Preview · ${meta?.name || ""}`,
          `<p class="muted" style="font-size:0.84rem;margin-bottom:10px">Client-side browser preview only. AI document extraction is not connected in this frontend demo.</p>
           <iframe src="${url}" title="Local PDF Preview" style="width:100%;height:62vh;border:1px solid var(--line);border-radius:14px"></iframe>`,
          { large: true }
        );
      };
    });

    container.querySelectorAll("[data-remove-pdf]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.removePdf;
        if (pdfBlobUrls[id]) {
          URL.revokeObjectURL(pdfBlobUrls[id]);
          delete pdfBlobUrls[id];
        }
        s.study.uploadedPdfs = s.study.uploadedPdfs.filter(f => f.id !== id);
        STATE.save();
        toast("PDF entry removed");
        renderStudy(container);
      };
    });

    // Add Custom Study Material modal
    const addBtn = document.getElementById("addStudyMaterialBtn");
    if (addBtn) {
      addBtn.onclick = () => {
        openModal(
          "Create Study Pack",
          `<form id="newStudyPackForm">
            <div class="formrow">
              <label for="spTitle">Topic or Chapter Title</label>
              <input id="spTitle" required maxlength="65" placeholder="e.g. Cellular Respiration">
            </div>
            <div class="formrow">
              <label for="spSubject">Subject</label>
              <input id="spSubject" maxlength="40" placeholder="e.g. Biology">
            </div>
            <div class="formrow">
              <label for="spNotes">Paste Your Notes (optional)</label>
              <textarea id="spNotes" placeholder="Paste key sentences from your notes to populate this local study pack..."></textarea>
            </div>
            <button type="submit" class="primary">Create Study Pack →</button>
          </form>`
        );
        document.getElementById("newStudyPackForm").onsubmit = async e => {
          e.preventDefault();
          const title = document.getElementById("spTitle").value.trim();
          const subject = document.getElementById("spSubject").value.trim() || "General";
          const notes = document.getElementById("spNotes").value.trim();
          if (!title) return;
          const newPack = STATE.createCustomStudyPack(title, subject, notes);
          if (isBackendReady() && notes.length >= 20) {
            try {
              const created = await global.GENX_API.createMaterial({
                title,
                subject,
                content: notes
              });
              newPack.backendMaterialId = created.material_id;
              newPack.sourceType = "backend-material";
            } catch (err) {
              toast(`Saved locally (${err.message})`);
            }
          }
          s.study.customPacks.unshift(newPack);
          s.study.activePackId = newPack.id;
          s.study.activeAction = "shortSummary";
          STATE.save();
          closeModal();
          toast(`Created study pack: ${title}`);
          renderStudy(container);
        };
      };
    }

    // Smart Resource Matching Modal
    const resourceBtn = document.getElementById("smartResourceBtn");
    if (resourceBtn) {
      resourceBtn.onclick = () => {
        if (!isBackendReady()) {
          global.GENX_API.openAuthModal("login");
          return;
        }
        const weakTopics = Object.entries(s.study.topicMastery || {}).sort((a, b) => a[1] - b[1]);
        const defaultTopic = weakTopics[0]?.[0] || pack.topics?.[0] || pack.title;
        openModal(
          "Smart Resource Matching",
          `<form id="resourceMatchForm">
             <div class="formrow">
               <label for="rmTopic">Topic or Concept</label>
               <input id="rmTopic" required value="${esc(defaultTopic)}" placeholder="e.g. Spaced Repetition">
             </div>
             <div class="grid2">
               <div class="formrow">
                 <label for="rmLevel">Your Knowledge Level</label>
                 <select id="rmLevel">
                   <option value="beginner">Beginner</option>
                   <option value="intermediate">Intermediate</option>
                   <option value="advanced">Advanced</option>
                 </select>
               </div>
               <div class="formrow">
                 <label for="rmStruggle">Specific Struggle (optional)</label>
                 <input id="rmStruggle" placeholder="e.g. Confused about practical examples">
               </div>
             </div>
             <button type="submit" class="primary" id="rmSubmitBtn">Find Best Resources →</button>
           </form>
           <div id="rmResultsBox" style="margin-top:16px"></div>`,
          { large: true }
        );

        document.getElementById("resourceMatchForm").onsubmit = async ev => {
          ev.preventDefault();
          const btn = document.getElementById("rmSubmitBtn");
          const out = document.getElementById("rmResultsBox");
          btn.disabled = true;
          btn.textContent = "Matching resources...";
          try {
            const res = await global.GENX_API.recommendResources({
              topic: document.getElementById("rmTopic").value.trim(),
              knowledgeLevel: document.getElementById("rmLevel").value,
              strugglingWith: document.getElementById("rmStruggle").value.trim() || null,
              materialId: pack.backendMaterialId || null
            });
            out.innerHTML = `
              <p class="muted" style="font-size:0.8rem;margin-bottom:10px">${esc(res.transparency_note || "")}</p>
              <div class="stack" style="gap:10px">
                ${(res.recommendations || []).map(r => `
                  <div class="card" style="padding:12px 14px;background:var(--bg)">
                    <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px">
                      <b>${esc(r.title)}</b>
                      <span class="tag green">${esc(r.resource_type)} · ${esc(r.estimated_time || "")}</span>
                    </div>
                    <div class="muted" style="font-size:0.78rem;margin-bottom:6px">${esc(r.provider_or_source || "")} · Level: ${esc(r.difficulty)}</div>
                    <p style="font-size:0.85rem;margin-bottom:6px">${esc(r.why_recommended)}</p>
                    <div class="muted" style="font-size:0.76rem">Search query: <code>${esc(r.search_query || r.title)}</code></div>
                  </div>
                `).join("")}
              </div>
            `;
          } catch (err) {
            out.innerHTML = `<p style="color:var(--danger)">${esc(err.message)}</p>`;
          } finally {
            btn.disabled = false;
            btn.textContent = "Find Best Resources →";
          }
        };
      };
    }

    // AI Content Generation Buttons for saved backend materials
    container.querySelectorAll("[data-ai-gen]").forEach(btn => {
      btn.onclick = async () => {
        if (!pack.backendMaterialId || !isBackendReady()) return;
        const mode = btn.dataset.aiGen;
        aiBusyLabel = mode;
        renderStudy(container);
        try {
          if (mode === "shortSummary") {
            const r = await global.GENX_API.summarizeMaterial(pack.backendMaterialId, "short");
            pack.shortSummary = r.summary;
          } else if (mode === "detailedSummary") {
            const r = await global.GENX_API.summarizeMaterial(pack.backendMaterialId, "detailed");
            pack.detailedSummary = [{ heading: "AI Detailed Breakdown", body: r.summary }];
          } else if (mode === "simplifiedNotes") {
            const r = await global.GENX_API.notesMaterial(pack.backendMaterialId);
            pack.aiNotesMarkdown = r.notes;
          } else if (mode === "revision") {
            const r = await global.GENX_API.generateRevision({
              materialId: pack.backendMaterialId,
              flashcardCount: 8
            });
            pack.flashcards = r.flashcards || [];
            flashcardIdx = 0;
            flashcardFlipped = false;
          }
          STATE.save();
          toast("Generated with Gemini AI!");
        } catch (err) {
          toast(`AI generation failed: ${err.message}`);
        } finally {
          aiBusyLabel = "";
          renderStudy(container);
        }
      };
    });

    container.querySelectorAll("[data-ai-explain-topic]").forEach(btn => {
      btn.onclick = async () => {
        if (!isBackendReady()) return;
        const topicName = btn.dataset.aiExplainTopic;
        aiBusyLabel = "explainTopic";
        renderStudy(container);
        try {
          const r = await global.GENX_API.explainTopic({
            topic: topicName,
            materialId: pack.backendMaterialId || null,
            level: "beginner"
          });
          if (!pack.topicExplanations) pack.topicExplanations = {};
          pack.topicExplanations[topicName] = r.explanation;
          STATE.save();
          toast(`Explained ${topicName}`);
        } catch (err) {
          toast(`Explain failed: ${err.message}`);
        } finally {
          aiBusyLabel = "";
          renderStudy(container);
        }
      };
    });

    const customExplainBtn = document.getElementById("askCustomExplainBtn");
    if (customExplainBtn) {
      customExplainBtn.onclick = () => {
        openModal(
          "Ask AI Tutor to Explain a Topic",
          `<form id="customExplainForm">
             <div class="formrow">
               <label for="ceTopic">Topic Name</label>
               <input id="ceTopic" required placeholder="e.g. Dynamic Programming">
             </div>
             <div class="formrow">
               <label for="ceDoubt">Specific Question (optional)</label>
               <textarea id="ceDoubt" placeholder="What part feels confusing?"></textarea>
             </div>
             <button type="submit" class="primary" id="ceSubmitBtn">Explain Simply →</button>
           </form>
           <div id="ceOutput" style="margin-top:14px"></div>`,
          { large: true }
        );
        document.getElementById("customExplainForm").onsubmit = async ev => {
          ev.preventDefault();
          const btn = document.getElementById("ceSubmitBtn");
          const out = document.getElementById("ceOutput");
          btn.disabled = true;
          btn.textContent = "Explaining...";
          try {
            const res = await global.GENX_API.explainTopic({
              topic: document.getElementById("ceTopic").value.trim(),
              question: document.getElementById("ceDoubt").value.trim() || null,
              materialId: pack.backendMaterialId || null
            });
            out.innerHTML = `<div class="neu-inset" style="padding:14px;line-height:1.65">${renderAiMarkdown(res.explanation)}</div>`;
          } catch (err) {
            out.innerHTML = `<p style="color:var(--danger)">${esc(err.message)}</p>`;
          } finally {
            btn.disabled = false;
            btn.textContent = "Explain Simply →";
          }
        };
      };
    }

    // Switch actions
    container.querySelectorAll("[data-study-action], [data-switch-action]").forEach(btn => {
      btn.onclick = () => {
        s.study.activeAction = btn.dataset.studyAction || btn.dataset.switchAction;
        if (s.study.activeAction !== "mockTest") clearInterval(mockTimerInterval);
        STATE.save();
        renderStudy(container);
      };
    });

    // Targeted practice button
    const weakBtn = document.getElementById("startTargetedWeakBtn");
    if (weakBtn) {
      weakBtn.onclick = () => {
        s.study.activeAction = "targeted";
        activeQuizSession = null;
        STATE.save();
        renderStudy(container);
      };
    }

    // Complete study session button
    const markStudied = document.getElementById("markPackStudiedBtn");
    if (markStudied) {
      markStudied.onclick = () => {
        s.study.packProgress[pack.id] = Math.min(100, (s.study.packProgress[pack.id] ?? pack.progress ?? 15) + 12);
        const res = STATE.awardProgress({
          amount: 15,
          pillar: "academics",
          label: `Completed study session: ${pack.title}`,
          dedupeKey: `study-pack-${pack.id}`,
          maxPerDay: 1
        });
        notifyProgress(res, `Studied ${pack.title}`);
        renderStudy(container);
      };
    }

    // Topic tutor chips & understood toggles
    container.querySelectorAll("[data-explain-idx]").forEach(btn => {
      btn.onclick = () => {
        s.study.activeTopicIndex = Number(btn.dataset.explainIdx);
        STATE.save();
        renderStudy(container);
      };
    });

    container.querySelectorAll("[data-toggle-topic]").forEach(btn => {
      btn.onclick = () => {
        const topic = btn.dataset.toggleTopic;
        if (!s.study.understoodTopics[pack.id]) s.study.understoodTopics[pack.id] = [];
        const list = s.study.understoodTopics[pack.id];
        const idx = list.indexOf(topic);
        if (idx >= 0) {
          list.splice(idx, 1);
        } else {
          list.push(topic);
          s.study.topicMastery[topic] = Math.max(s.study.topicMastery[topic] || 65, 80);
          const res = STATE.awardProgress({
            amount: 8,
            pillar: "academics",
            label: `Mastered topic: ${topic}`,
            dedupeKey: `topic-${topic}`,
            maxPerDay: 1
          });
          notifyProgress(res, `Topic understood: ${topic}`);
        }
        STATE.save();
        renderStudy(container);
      };
    });

    // Flashcard controls
    const fc = document.getElementById("studyFlashcard");
    if (fc) {
      const flip = () => {
        flashcardFlipped = !flashcardFlipped;
        renderStudy(container);
      };
      fc.onclick = flip;
      fc.onkeydown = e => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          flip();
        }
      };
      document.getElementById("prevFlashBtn").onclick = () => {
        flashcardIdx = Math.max(0, flashcardIdx - 1);
        flashcardFlipped = false;
        renderStudy(container);
      };
      document.getElementById("againFlashBtn").onclick = () => {
        toast("Kept in active revision deck");
        flashcardFlipped = false;
        renderStudy(container);
      };
      document.getElementById("nextFlashBtn").onclick = () => {
        flashcardIdx++;
        flashcardFlipped = false;
        if (flashcardIdx >= pack.flashcards.length) {
          flashcardIdx = 0;
          const res = STATE.awardProgress({
            amount: 12,
            pillar: "academics",
            label: `Completed flashcards for ${pack.title}`,
            dedupeKey: `flashcards-${pack.id}`,
            maxPerDay: 1
          });
          notifyProgress(res, "Flashcard deck reviewed");
        }
        renderStudy(container);
      };
    }

    // Quiz / Mock test controls
    container.querySelectorAll("[data-q-choose]").forEach(btn => {
      btn.onclick = () => {
        if (!activeQuizSession) return;
        activeQuizSession.answers[activeQuizSession.currentIdx] = Number(btn.dataset.qChoose);
        renderStudy(container);
      };
    });

    container.querySelectorAll("[data-q-jump]").forEach(btn => {
      btn.onclick = () => {
        if (!activeQuizSession) return;
        activeQuizSession.currentIdx = Number(btn.dataset.qJump);
        renderStudy(container);
      };
    });

    const qPrev = document.getElementById("qPrevBtn");
    if (qPrev) {
      qPrev.onclick = () => {
        if (activeQuizSession && activeQuizSession.currentIdx > 0) {
          activeQuizSession.currentIdx--;
          renderStudy(container);
        }
      };
    }

    const qNext = document.getElementById("qNextBtn");
    if (qNext) {
      qNext.onclick = () => {
        if (activeQuizSession && activeQuizSession.currentIdx < activeQuizSession.questions.length - 1) {
          activeQuizSession.currentIdx++;
          renderStudy(container);
        }
      };
    }

    const qSubmit = document.getElementById("qSubmitBtn");
    if (qSubmit) {
      qSubmit.onclick = () => {
        if (!activeQuizSession) return;
        const unanswered = activeQuizSession.answers.filter(a => a === null).length;
        if (unanswered > 0) {
          confirmAction({
            title: "Submit with unanswered questions?",
            message: `You still have ${unanswered} unanswered question${unanswered === 1 ? "" : "s"}. Submit and evaluate anyway?`,
            confirmLabel: "Submit & Evaluate",
            onConfirm: submitActiveQuiz
          });
        } else {
          submitActiveQuiz();
        }
      };
    }

    const remediateBtn = document.getElementById("remediateWeakBtn");
    if (remediateBtn) {
      remediateBtn.onclick = () => {
        s.study.activeAction = "targeted";
        activeQuizSession = null;
        STATE.save();
        renderStudy(container);
      };
    }

    const retakeBtn = document.getElementById("retakeQuizBtn");
    if (retakeBtn) {
      retakeBtn.onclick = () => {
        activeQuizSession = null;
        renderStudy(container);
      };
    }
  }

  global.GENX_STUDY = { renderStudy };
})(window);
