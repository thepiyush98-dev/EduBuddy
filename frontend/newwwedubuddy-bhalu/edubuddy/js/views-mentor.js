/* ==========================================================================
   GENX — PILLAR 5: PERSONAL AI MENTOR (Demo Context-Aware Adapter)
   Transparently labeled as a frontend demo engine; respects student context
   consent toggles and provides actionable ecosystem next-step cards.
   ========================================================================== */

(function (global) {
  "use strict";

  const { esc, confirmAction, notifyProgress, toast } = global.GENX_UI;
  const STATE = global.GENX_STATE;
  const DATA = global.GENX_DATA;

  const SUGGESTED_PROMPTS = [
    "Help me plan my week.",
    "Which subjects should I focus on?",
    "How can I improve my consistency?",
    "What skills should I develop?",
    "Help me choose a career direction.",
    "Analyse my learning progress."
  ];

  /**
   * Pluggable Mentor Response Adapter (Demo Implementation).
   * Future real backend/LLM API can replace generateReply(prompt, contextSnapshot).
   */
  function generateDemoReply(promptText) {
    const s = STATE.getState();
    const consent = s.mentor.contextConsent;
    const p = promptText.toLowerCase();

    // Build context snapshot ONLY from student-approved toggles
    const weakTopics = consent.study
      ? Object.entries(s.study.topicMastery || {}).sort((a, b) => a[1] - b[1])
      : [];
    const openTasks = consent.growth ? s.growth.tasks.filter(t => !t.done) : [];
    const targetCareer = consent.career
      ? DATA.CAREER_PATHS.find(c => c.id === s.profile.targetCareerId)
      : null;
    const devSkills = consent.career
      ? s.career.skills.filter(sk => sk.status !== "completed")
      : [];
    const savedInterests = consent.interests
      ? DATA.DISCOVER_ITEMS.filter(d => s.discover.bookmarkedIds.includes(d.id))
      : [];

    if (p.includes("plan") || p.includes("week") || p.includes("task")) {
      const topTasks = openTasks.slice(0, 2).map(t => `"${t.title}"`).join(" and ");
      return {
        text: consent.growth
          ? `Here is a calm weekly plan based on your active tasks:\n• Start with ${topTasks || "one small 15-minute study block"}.\n• Pair it with a single habit check-in today.\n• If today feels overloaded, use **Do It Tomorrow** on low-priority items without guilt.`
          : "Growth context is currently turned off in your privacy panel. Generally, pick 2 priority tasks per day, schedule a 15-minute focus sprint, and protect time for one hobby break.",
        actions: [
          { label: "Open Tasks & Do It Tomorrow →", type: "route", target: "growth" },
          { label: "Log Mentor Check-in (+12 XP)", type: "xp", key: "mentor-plan" }
        ]
      };
    }

    if (p.includes("subject") || p.includes("focus") || p.includes("analyse") || p.includes("progress") || p.includes("weak")) {
      if (consent.study && weakTopics.length) {
        const [topic, score] = weakTopics[0];
        return {
          text: `Looking at your local Smart Study mastery:\n• Your top opportunity right now is **${topic}** (${score}% mastery).\n• Completing a short Simplified Notes review followed by 4 targeted MCQs is the fastest way to push it above 75%.`,
          actions: [
            { label: `Practise ${topic} →`, type: "study-targeted" },
            { label: "Open Study Workspace", type: "route", target: "study" }
          ]
        };
      }
      return {
        text: "With Study context enabled, I highlight topics below 70% mastery. Try opening a study pack, running a 5-question MCQ check, and reviewing any missed explanations.",
        actions: [{ label: "Go to Smart Study →", type: "route", target: "study" }]
      };
    }

    if (p.includes("consistency") || p.includes("habit") || p.includes("streak")) {
      const streak = STATE.computeStreak();
      return {
        text: consent.growth
          ? `You currently have **${streak} day(s)** marked in your weekly rhythm and **${s.growth.habits.length} habits** tracked. Consistency grows best from smaller daily thresholds—aim for a 5-minute or 15-minute focus session rather than waiting for a 2-hour block.`
          : "Consistency thrives on tiny repeatable cues: link a 15-minute focus sprint to an existing daily routine and reflect in 2 lines each evening.",
        actions: [
          { label: "Start 15m Focus Timer →", type: "route", target: "growth" },
          { label: "Visit Living Garden", type: "route", target: "garden" }
        ]
      };
    }

    if (p.includes("skill") || p.includes("career") || p.includes("direction") || p.includes("job")) {
      if (consent.career && targetCareer) {
        const nextSkill = devSkills[0]?.name || targetCareer.requiredSkills[0];
        return {
          text: `Your selected target path is **${targetCareer.title}**.\n• Next skill to advance: **${nextSkill}**.\n• Pair it with a concrete portfolio entry and check off one item on your Resume Readiness checklist.`,
          actions: [
            { label: "Open Skills & Portfolio →", type: "route", target: "career" },
            { label: "Practise Interview Prep", type: "route", target: "career" }
          ]
        };
      }
      return {
        text: "Explore the 4 curated paths in Career & Future, pick one target direction, and document even small student projects to build momentum.",
        actions: [{ label: "Explore Career Paths →", type: "route", target: "career" }]
      };
    }

    if (p.includes("hobby") || p.includes("interest") || p.includes("break")) {
      return {
        text: savedInterests.length
          ? `You've bookmarked **${savedInterests.map(x => x.title).join(", ")}**! Taking 15 minutes for a creative hobby or Botanical Memory Match keeps burnout away while still nourishing your garden.`
          : "Balance academic study with curiosity! Try sketching, stargazing, or a 2-minute Botanical Memory Match in Discover.",
        actions: [{ label: "Open Discover →", type: "route", target: "discover" }]
      };
    }

    return {
      text: `Thanks for sharing that! (Demo Mentor response): You're at **${s.xp} XP** with **${STATE.getGardenStageInfo(s.garden.xp).current.name}** stage in your Living Garden. Pick one small action below to keep your momentum moving cleanly across pillars.`,
      actions: [
        { label: "Study Workspace →", type: "route", target: "study" },
        { label: "Today's Tasks →", type: "route", target: "growth" },
        { label: "Career Hub →", type: "route", target: "career" }
      ]
    };
  }

  let isMentorLoading = false;

  async function sendPrompt(text, onUpdate = null) {
    const s = STATE.getState();
    const clean = text.trim();
    if (!clean) return;

    let thread = s.mentor.threads.find(t => t.id === s.mentor.activeThreadId);
    if (!thread) {
      thread = { id: "th-" + Date.now(), title: clean.slice(0, 32), updatedAt: STATE.todayISO(0), messages: [] };
      s.mentor.threads.unshift(thread);
      s.mentor.activeThreadId = thread.id;
    }

    if (thread.messages.length <= 1 && thread.title === "New Conversation") {
      thread.title = clean.slice(0, 34) + (clean.length > 34 ? "…" : "");
    }

    thread.messages.push({ role: "user", text: clean });
    thread.updatedAt = STATE.todayISO(0);

    const API = global.GENX_API;
    if (API && API.isAuthenticated()) {
      isMentorLoading = true;
      STATE.save();
      if (typeof onUpdate === "function") onUpdate();
      try {
        const apiRes = await API.mentorChat({
          message: clean,
          threadId: thread.backendThreadId || null,
          useContext: true
        });
        thread.backendThreadId = apiRes.thread_id;
        const actions = (apiRes.suggested_actions || []).map(a => ({
          label: a.label,
          type: a.pillar === "study" && a.endpoint?.includes("targeted") ? "study-targeted" : "route",
          target: a.pillar === "study" ? "study" : a.pillar === "growth" ? "growth" : a.pillar === "career" ? "career" : "discover"
        }));
        thread.messages.push({
          role: "mentor",
          text: apiRes.ai_response,
          actions
        });
      } catch (err) {
        const fallback = generateDemoReply(clean);
        thread.messages.push({
          role: "mentor",
          text: `(Offline fallback — ${err.message})\n\n${fallback.text}`,
          actions: fallback.actions
        });
      } finally {
        isMentorLoading = false;
      }
    } else {
      const reply = generateDemoReply(clean);
      thread.messages.push({ role: "mentor", text: reply.text, actions: reply.actions });
    }

    const res = STATE.awardProgress({
      amount: 10,
      pillar: "mentor",
      label: "Reflected with Personal AI Mentor",
      dedupeKey: "mentor-chat",
      maxPerDay: 2
    });
    if (res.awarded > 0) notifyProgress(res, "Mentor check-in logged");
    else STATE.save();
    if (typeof onUpdate === "function") onUpdate();
  }

  function renderMentor(container) {
    const s = STATE.getState();
    const activeThread = s.mentor.threads.find(t => t.id === s.mentor.activeThreadId) || s.mentor.threads[0];
    const consent = s.mentor.contextConsent;

    container.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">PILLAR 5 · PERSONAL AI MENTOR</div>
          <h1>Your Growth Companion</h1>
          <p>Context-aware study, habit, and career guidance grounded in the data you explicitly choose to share.</p>
        </div>
        <div class="head-actions">
          <span class="badge-brutal ${global.GENX_API && global.GENX_API.isAuthenticated() ? "" : "lav"}">
            ${global.GENX_API && global.GENX_API.isAuthenticated() ? "Live Gemini AI Mentor" : "Demo Mode · Sign in for Gemini AI"}
          </span>
        </div>
      </div>

      <div class="split-workspace">
        <!-- Left Sidebar: Threads & Student-Approved Context -->
        <aside class="stack">
          <section class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
              <h2 style="font-size:1rem">Conversations</h2>
              <button type="button" class="primary" style="padding:6px 11px;font-size:0.8rem" id="newMentorThreadBtn">＋ New</button>
            </div>
            <div class="stack" style="gap:7px">
              ${s.mentor.threads.map(th => `
                <div class="task-item" style="padding:9px 11px;cursor:pointer;${th.id === activeThread?.id ? "background:var(--soft-green);border-color:var(--green)" : ""}" data-select-thread="${th.id}">
                  <div style="min-width:0;flex:1">
                    <b style="display:block;font-size:0.85rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(th.title)}</b>
                    <span class="muted" style="font-size:0.72rem">${th.messages.length} msgs · ${esc(th.updatedAt)}</span>
                  </div>
                </div>
              `).join("")}
            </div>
          </section>

          <section class="card">
            <div style="margin-bottom:10px">
              <span class="eyebrow">STUDENT-APPROVED CONTEXT</span>
              <h3 style="font-size:0.98rem;margin-top:3px">What Mentor Can See</h3>
              <p class="muted" style="font-size:0.78rem;margin-top:2px">Toggle which local pillars inform mentor suggestions.</p>
            </div>
            <div class="stack" style="gap:8px">
              ${[
                { key: "study", label: "Study & Weak Topics" },
                { key: "growth", label: "Goals, Tasks & Habits" },
                { key: "interests", label: "Discover Bookmarks" },
                { key: "career", label: "Career Path & Skills" }
              ].map(c => `
                <label class="switch-row" style="padding:8px 11px">
                  <span style="font-size:0.84rem;font-weight:650">${c.label}</span>
                  <span class="switch">
                    <input type="checkbox" ${consent[c.key] ? "checked" : ""} data-mentor-consent="${c.key}">
                    <span class="switch-slider"></span>
                  </span>
                </label>
              `).join("")}
            </div>
          </section>
        </aside>

        <!-- Main Chat Area -->
        <section class="card mentor-shell">
          <div class="mentor-header">
            <div style="display:flex;align-items:center;gap:10px">
              <div style="width:38px;height:38px;border-radius:12px;background:var(--soft-green);display:grid;place-items:center;font-size:18px;border:1px solid var(--green)">🌿</div>
              <div>
                <b style="font-size:0.95rem;display:block">GENX Personal AI Mentor</b>
                <span class="muted" style="font-size:0.75rem">${global.GENX_API && global.GENX_API.isAuthenticated() ? "Connected to Gemini AI + MongoDB context" : "Local demo mode · Sign in for live Gemini AI"}</span>
              </div>
            </div>
            <button type="button" class="ghost" style="padding:6px 11px;font-size:0.8rem" id="clearMentorThreadBtn">Clear Chat</button>
          </div>

          <div class="mentor-messages" id="mentorMsgFeed">
            ${activeThread ? activeThread.messages.map((m, idx) => `
              <div class="msg-row ${m.role === "user" ? "user" : ""}">
                <div style="width:32px;height:32px;border-radius:10px;background:${m.role === "user" ? "var(--surface2)" : "var(--soft-green)"};display:grid;place-items:center;font-size:15px;flex-shrink:0">
                  ${m.role === "user" ? "👤" : "🌱"}
                </div>
                <div class="msg-bubble">
                  <div style="white-space:pre-line;line-height:1.55">${formatMessageText(m.text)}</div>
                  ${m.actions && m.actions.length ? `
                    <div class="chip-row" style="margin-top:10px">
                      ${m.actions.map((act, ai) => `
                        <button type="button" class="secondary" style="padding:5px 10px;font-size:0.78rem" data-m-act="${idx}:${ai}">${esc(act.label)}</button>
                      `).join("")}
                    </div>
                  ` : ""}
                </div>
              </div>
            `).join("") : ""}
            ${isMentorLoading ? `
              <div class="msg-row">
                <div style="width:32px;height:32px;border-radius:10px;background:var(--soft-green);display:grid;place-items:center;font-size:15px;flex-shrink:0">🌱</div>
                <div class="msg-bubble"><span class="muted">Thinking with your GENX context...</span></div>
              </div>
            ` : ""}
          </div>

          <div class="mentor-composer">
            <div class="chip-row" style="margin-bottom:10px">
              ${SUGGESTED_PROMPTS.map(sp => `
                <button type="button" class="chip" data-suggest-prompt="${esc(sp)}">${esc(sp)}</button>
              `).join("")}
            </div>
            <form id="mentorChatForm" style="display:flex;gap:10px">
              <input class="input" id="mentorChatInput" placeholder="Ask your EduBuddy mentor (e.g. Help me plan my week)..." required maxlength="300">
              <button type="submit" class="primary">Send →</button>
            </form>
          </div>
        </section>
      </div>
    `;

    const feed = document.getElementById("mentorMsgFeed");
    if (feed) feed.scrollTop = feed.scrollHeight;

    bindMentorEvents(container, activeThread);
  }

  function formatMessageText(text) {
    return esc(text).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  }

  function bindMentorEvents(container, activeThread) {
    const s = STATE.getState();

    document.getElementById("newMentorThreadBtn").onclick = () => {
      const th = {
        id: "th-" + Date.now(),
        title: "New Conversation",
        updatedAt: STATE.todayISO(0),
        messages: [
          { role: "mentor", text: "Hi! What would you like to focus on today—academics, personal habits, interests, or career direction?" }
        ]
      };
      s.mentor.threads.unshift(th);
      s.mentor.activeThreadId = th.id;
      STATE.save();
      renderMentor(container);
    };

    document.getElementById("clearMentorThreadBtn").onclick = () => {
      if (!activeThread) return;
      confirmAction({
        title: "Clear conversation?",
        message: "Clear all messages in this mentor conversation?",
        confirmLabel: "Clear Chat",
        danger: true,
        onConfirm: () => {
          activeThread.messages = [
            { role: "mentor", text: "Conversation cleared. Ready whenever you want a fresh check-in!" }
          ];
          STATE.save();
          renderMentor(container);
        }
      });
    };

    container.querySelectorAll("[data-select-thread]").forEach(el => {
      el.onclick = async () => {
        s.mentor.activeThreadId = el.dataset.selectThread;
        const chosen = s.mentor.threads.find(t => t.id === s.mentor.activeThreadId);
        if (chosen && chosen.backendThreadId && chosen.messages.length === 0 && global.GENX_API?.isAuthenticated()) {
          try {
            const res = await global.GENX_API.getMentorThread(chosen.backendThreadId);
            chosen.messages = (res.messages || []).map(m => ({
              role: m.role === "assistant" ? "mentor" : "user",
              text: m.content
            }));
          } catch {
            // ignore
          }
        }
        STATE.save();
        renderMentor(container);
      };
    });

    container.querySelectorAll("[data-mentor-consent]").forEach(chk => {
      chk.onchange = () => {
        s.mentor.contextConsent[chk.dataset.mentorConsent] = chk.checked;
        STATE.save();
        if (global.GENX_API && global.GENX_API.isAuthenticated()) {
          global.GENX_API.updateConsent(s.mentor.contextConsent).catch(() => {});
        }
        toast(`Mentor context updated`);
      };
    });

    container.querySelectorAll("[data-suggest-prompt]").forEach(btn => {
      btn.onclick = () => {
        sendPrompt(btn.dataset.suggestPrompt, () => renderMentor(container));
      };
    });

    document.getElementById("mentorChatForm").onsubmit = e => {
      e.preventDefault();
      const input = document.getElementById("mentorChatInput");
      const val = input.value.trim();
      if (!val || isMentorLoading) return;
      input.value = "";
      sendPrompt(val, () => renderMentor(container));
    };

    container.querySelectorAll("[data-m-act]").forEach(btn => {
      btn.onclick = () => {
        const [mIdx, aIdx] = btn.dataset.mAct.split(":").map(Number);
        const act = activeThread?.messages[mIdx]?.actions?.[aIdx];
        if (!act) return;
        if (act.type === "route") {
          global.GENX_APP.navigate(act.target);
        } else if (act.type === "study-targeted") {
          s.study.activeAction = "targeted";
          STATE.save();
          global.GENX_APP.navigate("study");
        } else if (act.type === "xp") {
          const res = STATE.awardProgress({
            amount: 12,
            pillar: "mentor",
            label: "Committed to mentor next step",
            dedupeKey: act.key || "mentor-action",
            maxPerDay: 1
          });
          notifyProgress(res, "Action committed");
        }
      };
    });
  }

  function askAndNavigate(promptText) {
    global.GENX_APP.navigate("mentor");
    sendPrompt(promptText, () => {
      if (global.GENX_APP.getCurrentRoute() === "mentor") {
        renderMentor(document.getElementById("view-mentor"));
      }
    });
  }

  global.GENX_MENTOR = {
    renderMentor,
    askAndNavigate,
    SUGGESTED_PROMPTS
  };
})(window);
