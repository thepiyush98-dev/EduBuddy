/* ==========================================================================
   GENX — HOME BENTO DASHBOARD
   Connects all 5 pillars + Living Garden on one balanced bento canvas.
   ========================================================================== */

(function (global) {
  "use strict";

  const { esc, notifyProgress, toast } = global.GENX_UI;
  const STATE = global.GENX_STATE;
  const DATA = global.GENX_DATA;

  function renderHome(container) {
    const s = STATE.getState();
    const firstName = (s.profile.name || "Learner").split(/\s+/)[0];
    const gardenInfo = STATE.getGardenStageInfo(s.garden.xp);
    const today = STATE.todayISO(0);
    const tomorrow = STATE.todayISO(1);
    const packs = STATE.getAllStudyPacks();
    const activePack = packs.find(p => p.id === s.study.activePackId) || packs[0];

    // Identify weakest topic
    const masteryEntries = Object.entries(s.study.topicMastery || {});
    masteryEntries.sort((a, b) => a[1] - b[1]);
    const weakest = masteryEntries[0];

    // Today's active tasks
    const openTasks = s.growth.tasks.filter(t => !t.done).slice(0, 3);
    const completedGoals = s.growth.goals.filter(g => g.milestones.length && g.milestones.every(m => m.done)).length;

    // Habits today
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const todayShort = dayNames[new Date().getDay()];
    const habitsDoneToday = s.growth.habits.filter(h => h.days[todayShort]).length;

    // Active career path
    const targetCareer = DATA.CAREER_PATHS.find(c => c.id === s.profile.targetCareerId) || DATA.CAREER_PATHS[0];
    const skillsDone = s.career.skills.filter(sk => sk.status === "completed").length;

    // Featured Discover item
    const featuredDiscover = DATA.DISCOVER_ITEMS.find(d => !s.discover.exploredIds.includes(d.id)) || DATA.DISCOVER_ITEMS[0];

    // Weekly rhythm buttons
    const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const streak = STATE.computeStreak();

    container.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">YOUR STUDENT ECOSYSTEM</div>
          <h1>Hey, ${esc(firstName)}! 👋</h1>
          <p>Study with clarity, build daily momentum, and grow your living garden across all five pillars.</p>
        </div>
        <div class="head-actions">
          <div class="date-pill">✦ ${new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</div>
          <button class="ghost" id="homeQuickQuizBtn">📝 Quick Quiz</button>
          <button class="primary" data-nav="study">Start Studying →</button>
        </div>
      </div>

      <!-- Row 1 Asymmetric Bento: Hero + Living Garden -->
      <div class="bento-hero">
        <section class="hero">
          <div class="hero-copy">
            <div class="eyebrow">CONTINUE YOUR JOURNEY</div>
            <h2>Curiosity looks good on you.</h2>
            <p>${weakest && weakest[1] < 70
              ? `Next gentle step: boost <b>${esc(weakest[0])}</b> (${weakest[1]}% mastery) in ${esc(activePack.title)}.`
              : `Pick up <b>${esc(activePack.title)}</b> or tackle your ${openTasks.length} open task${openTasks.length === 1 ? "" : "s"} for today.`}</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap">
              <button class="primary" id="heroResumeStudy">Resume ${esc(activePack.title)} →</button>
              <button class="secondary hero-secondary" data-nav="growth">Focus Timer ⏳</button>
            </div>
          </div>
          <div class="pixel-mascot" aria-hidden="true">
            <img data-theme-mascot src="${DATA.THEMES[Number(s.settings.theme) || 0].mascot}" alt="${esc(DATA.THEMES[Number(s.settings.theme) || 0].mascotAlt || "Pixel companion")}" />
          </div>
        </section>

        <section class="card growth-card interactive" aria-label="Living Garden summary">
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
              <span class="eyebrow">LIVING GARDEN</span>
              <span class="badge-brutal">${gardenInfo.current.badge} Stage ${gardenInfo.current.stage + 1}/6 · ${esc(gardenInfo.current.name)}</span>
            </div>
            <h2 style="font-size:1.15rem;margin-bottom:4px">Grow through real progress</h2>
            <p class="muted" style="font-size:0.84rem;margin-bottom:10px">${esc(gardenInfo.current.desc)}</p>
            <div class="progress" style="margin-bottom:6px"><span style="width:${gardenInfo.pct}%"></span></div>
            <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--muted);margin-bottom:10px">
              <span>${gardenInfo.next ? `${gardenInfo.xpToNext} XP to ${gardenInfo.next.name}` : "Full Bloom Achieved!"}</span>
              <span>Today: <b>${s.garden.dailyXp}/${DATA.DAILY_GARDEN_CAP} XP</b></span>
            </div>
            <button class="secondary" data-nav="garden">Visit My Garden ↗</button>
          </div>
          <div class="garden-stage-box" data-nav="garden" title="Open My Garden">
            ${global.GENX_GARDEN.renderPlantSVG(gardenInfo.current.stage)}
          </div>
        </section>
      </div>

      <!-- Row 2 Bento: Progress Rhythm, Smart Study, Personal Growth -->
      <div class="bento-asymmetric">
        <!-- Progress & Weekly Rhythm -->
        <article class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <div>
              <div class="eyebrow">PROGRESS OVERVIEW</div>
              <h3 style="font-size:1.05rem;margin-top:3px">Weekly Rhythm & Streak</h3>
            </div>
            <span class="tag green">🔥 ${streak} day${streak === 1 ? "" : "s"}</span>
          </div>

          <div class="grid2" style="gap:10px;margin-bottom:14px">
            <div class="neu-inset" style="padding:11px 12px">
              <strong style="font-size:1.25rem;display:block">${s.xp} XP</strong>
              <span class="muted" style="font-size:0.76rem">Total Earned</span>
            </div>
            <div class="neu-inset" style="padding:11px 12px">
              <strong style="font-size:1.25rem;display:block">${completedGoals}/${s.growth.goals.length}</strong>
              <span class="muted" style="font-size:0.76rem">Goals Completed</span>
            </div>
          </div>

          <div style="display:flex;gap:5px;margin-bottom:8px" id="homeWeekTracker">
            ${weekDays.map(d => {
              const marked = s.weekRhythm.includes(d);
              return `<button type="button" class="habit-day-btn ${marked ? "done" : ""}" data-week-day="${d}" style="flex:1;height:36px">${marked ? "✓" : "+"}<br><span style="font-size:9px">${d}</span></button>`;
            }).join("")}
          </div>
          <p class="muted" style="font-size:0.76rem">Tap a day to mark your study rhythm.</p>
        </article>

        <!-- Smart Study Snapshot -->
        <article class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <div>
              <div class="eyebrow">PILLAR 1 · ACADEMICS</div>
              <h3 style="font-size:1.05rem;margin-top:3px">Smart Study</h3>
            </div>
            <button class="textbtn" data-nav="study">Open ↗</button>
          </div>
          <div style="display:flex;align-items:center;gap:12px;padding:12px;border-radius:14px;background:var(--bg);border:1px solid var(--line);margin-bottom:12px">
            <div style="width:44px;height:44px;border-radius:12px;background:var(--soft-green);display:grid;place-items:center;font-size:21px;flex-shrink:0">${activePack.icon}</div>
            <div style="min-width:0;flex:1">
              <b style="display:block;font-size:0.92rem">${esc(activePack.title)}</b>
              <span class="muted" style="font-size:0.78rem">${esc(activePack.subject)} · ${s.study.packProgress[activePack.id] || activePack.progress}% studied</span>
            </div>
          </div>
          ${weakest ? `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px">
              <span class="tag warn">Weak focus: ${esc(weakest[0])} (${weakest[1]}%)</span>
            </div>
          ` : ""}
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="primary" style="flex:1" id="homeContinueNotes">Study Notes</button>
            <button class="secondary" id="homePracticeWeak">Targeted Practice</button>
          </div>
        </article>

        <!-- Personal Growth Snapshot -->
        <article class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <div>
              <div class="eyebrow">PILLAR 2 · GROWTH</div>
              <h3 style="font-size:1.05rem;margin-top:3px">Today's Tasks & Habits</h3>
            </div>
            <button class="textbtn" data-nav="growth">Manage ↗</button>
          </div>
          <div class="stack" style="gap:8px;margin-bottom:12px">
            ${openTasks.length ? openTasks.map(t => `
              <div class="task-item" style="padding:9px 11px">
                <button type="button" class="task-check" data-home-toggle-task="${t.id}" aria-label="Complete task"> </button>
                <div style="flex:1;min-width:0">
                  <div class="task-title" style="font-size:0.84rem;font-weight:700">${esc(t.title)}</div>
                  <span class="muted" style="font-size:0.74rem">${t.due === today ? "Today" : t.due === tomorrow ? "Tomorrow" : t.due} · ${esc(t.priority)}</span>
                </div>
                ${t.due !== tomorrow ? `<button type="button" class="ghost" style="padding:4px 8px;font-size:0.72rem" data-home-tomorrow="${t.id}" title="Move to Tomorrow">→ Tomorrow</button>` : ""}
              </div>
            `).join("") : `<p class="muted" style="font-size:0.85rem">All tasks done! Add a gentle goal in Growth.</p>`}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.8rem">
            <span class="muted">Habits today: <b>${habitsDoneToday}/${s.growth.habits.length}</b></span>
            <button class="textbtn" data-nav="growth">Focus Timer ⏳</button>
          </div>
        </article>
      </div>

      <!-- Row 3 Bento: Discover, Career, AI Mentor -->
      <div class="bento-3" style="margin-top:16px">
        <!-- Discover -->
        <article class="card interactive">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <span class="eyebrow">PILLAR 3 · DISCOVER</span>
            <button class="textbtn" data-nav="discover">Explore all ↗</button>
          </div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
            <div style="width:46px;height:46px;border-radius:14px;background:var(--soft-lav);display:grid;place-items:center;font-size:22px">${featuredDiscover.icon}</div>
            <div>
              <h3 style="font-size:0.98rem">${esc(featuredDiscover.title)}</h3>
              <span class="muted" style="font-size:0.78rem">${esc(featuredDiscover.category)} · ${esc(featuredDiscover.time)}</span>
            </div>
          </div>
          <p class="muted" style="font-size:0.84rem;margin-bottom:12px">${esc(featuredDiscover.desc)}</p>
          <div style="display:flex;gap:8px">
            <button class="secondary" style="flex:1" data-nav="discover">Try an Interest</button>
            <button class="ghost" id="homeFlashcardsBtn">🪄 Flashcards</button>
          </div>
        </article>

        <!-- Career -->
        <article class="card interactive">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <span class="eyebrow">PILLAR 4 · CAREER</span>
            <button class="textbtn" data-nav="career">Career hub ↗</button>
          </div>
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
            <span style="font-size:24px">${targetCareer.icon}</span>
            <div>
              <h3 style="font-size:0.98rem">${esc(targetCareer.title)}</h3>
              <span class="muted" style="font-size:0.78rem">${skillsDone}/${s.career.skills.length} skills completed · ${s.career.projects.length} projects</span>
            </div>
          </div>
          <p class="muted" style="font-size:0.84rem;margin-bottom:12px">${esc(targetCareer.summary)}</p>
          <div class="progress lav" style="margin-bottom:12px"><span style="width:${Math.round((s.career.resumeChecks.length / DATA.RESUME_CHECKLIST.length) * 100)}%"></span></div>
          <button class="secondary" style="width:100%" data-nav="career">Build Skills & Portfolio →</button>
        </article>

        <!-- AI Mentor -->
        <article class="card warm interactive" style="border-color:color-mix(in srgb, var(--lav) 45%, var(--line))">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <span class="eyebrow">PILLAR 5 · AI MENTOR</span>
            <span class="tag lav">${global.GENX_API && global.GENX_API.isAuthenticated() ? "Gemini Live" : "Demo Mode"}</span>
          </div>
          <h3 style="font-size:1rem;margin-bottom:6px">Personal Guidance</h3>
          <p class="muted" style="font-size:0.84rem;margin-bottom:12px">
            "${weakest ? `Let's turn ${esc(weakest[0])} into a strength in 10 minutes today.` : "Ready to plan your study rhythm and next career milestone?"}"
          </p>
          <div class="chip-row" style="margin-bottom:12px">
            <button class="chip" data-mentor-prompt="Help me plan my week.">Plan my week</button>
            <button class="chip" data-mentor-prompt="Which subjects should I focus on?">Focus subjects</button>
          </div>
          <button class="primary" style="width:100%" data-nav="mentor">Open AI Mentor →</button>
        </article>
      </div>
    `;

    // Wire Home Actions
    container.querySelectorAll("[data-nav]").forEach(el => {
      el.onclick = () => global.GENX_APP.navigate(el.dataset.nav);
    });

    const heroBtn = document.getElementById("heroResumeStudy");
    if (heroBtn) {
      heroBtn.onclick = () => {
        s.study.activeAction = "shortSummary";
        STATE.save();
        global.GENX_APP.navigate("study");
      };
    }

    const contNotes = document.getElementById("homeContinueNotes");
    if (contNotes) {
      contNotes.onclick = () => {
        s.study.activeAction = "simplifiedNotes";
        STATE.save();
        global.GENX_APP.navigate("study");
      };
    }

    const pracWeak = document.getElementById("homePracticeWeak");
    if (pracWeak) {
      pracWeak.onclick = () => {
        s.study.activeAction = "mcqs";
        STATE.save();
        global.GENX_APP.navigate("study");
      };
    }

    document.getElementById("homeQuickQuizBtn").onclick = () => {
      global.GENX_DISCOVER.openCuriosityQuiz();
    };

    document.getElementById("homeFlashcardsBtn").onclick = () => {
      global.GENX_DISCOVER.openFlashcardsModal();
    };

    // Weekly rhythm click
    container.querySelectorAll("[data-week-day]").forEach(btn => {
      btn.onclick = () => {
        const d = btn.dataset.weekDay;
        const idx = s.weekRhythm.indexOf(d);
        if (idx >= 0) {
          s.weekRhythm.splice(idx, 1);
          toast(`${d} unmarked from weekly rhythm.`);
        } else {
          s.weekRhythm.push(d);
          const res = STATE.awardProgress({
            amount: 5,
            pillar: "growth",
            label: `Marked ${d} learning rhythm`,
            dedupeKey: `rhythm-${d}`,
            maxPerDay: 1
          });
          notifyProgress(res, `${d} rhythm logged`);
        }
        STATE.save();
        renderHome(container);
      };
    });

    // Quick task completion
    container.querySelectorAll("[data-home-toggle-task]").forEach(btn => {
      btn.onclick = () => {
        const task = s.growth.tasks.find(t => t.id === btn.dataset.homeToggleTask);
        if (!task) return;
        task.done = !task.done;
        if (global.GENX_API && global.GENX_API.isAuthenticated() && task.backendTaskId) {
          global.GENX_API.updateTask(task.backendTaskId, {
            status: task.done ? "completed" : "pending"
          }).catch(() => {});
        }
        if (task.done) {
          const res = STATE.awardProgress({
            amount: 10,
            pillar: "growth",
            label: `Completed task: ${task.title}`,
            dedupeKey: `task-${task.id}`,
            maxPerDay: 1
          });
          notifyProgress(res, "Task completed");
        } else {
          STATE.save();
        }
        renderHome(container);
      };
    });

    // Quick Do It Tomorrow from dashboard
    container.querySelectorAll("[data-home-tomorrow]").forEach(btn => {
      btn.onclick = () => {
        const task = s.growth.tasks.find(t => t.id === btn.dataset.homeTomorrow);
        if (!task) return;
        task.due = STATE.todayISO(1);
        if (global.GENX_API && global.GENX_API.isAuthenticated() && task.backendTaskId) {
          global.GENX_API.doItTomorrow(task.backendTaskId, {
            target_date: task.due,
            reason: "Moved from home dashboard"
          }).catch(() => {});
        }
        STATE.save();
        toast(`"${task.title}" moved to tomorrow — guilt-free reset 🌱`);
        renderHome(container);
      };
    });

    // Mentor prompt shortcuts
    container.querySelectorAll("[data-mentor-prompt]").forEach(btn => {
      btn.onclick = () => {
        global.GENX_MENTOR.askAndNavigate(btn.dataset.mentorPrompt);
      };
    });
  }

  global.GENX_HOME = { renderHome };
})(window);
