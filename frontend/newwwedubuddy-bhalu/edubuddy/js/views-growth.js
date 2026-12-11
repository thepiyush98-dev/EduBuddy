/* ==========================================================================
   GENX — PILLAR 2: PERSONAL GROWTH
   Goals & Milestones, Tasks + "Do It Tomorrow", Habits, Focus Timer, Reflection
   ========================================================================== */

(function (global) {
  "use strict";

  const { esc, openModal, closeModal, confirmAction, notifyProgress, toast } = global.GENX_UI;
  const STATE = global.GENX_STATE;

  let taskFilter = "all"; // all | today | tomorrow | high | done
  let lastMovedTaskId = null;

  // Persistent Focus Timer state across page switches
  const focusTimer = {
    presetSeconds: 900, // 15 min default
    remaining: 900,
    running: false,
    interval: null,
    label: "Deep Study Sprint"
  };

  function formatSec(sec) {
    const m = Math.floor(sec / 60).toString().padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }

  function updateFocusDom() {
    const readout = document.getElementById("focusTimerReadout");
    const ring = document.getElementById("focusTimerRing");
    const toggleBtn = document.getElementById("focusStartBtn");
    if (readout) readout.textContent = formatSec(focusTimer.remaining);
    if (ring) {
      const circumference = 2 * Math.PI * 72;
      const pct = focusTimer.presetSeconds > 0 ? focusTimer.remaining / focusTimer.presetSeconds : 0;
      ring.style.strokeDasharray = `${circumference}`;
      ring.style.strokeDashoffset = `${circumference * (1 - pct)}`;
    }
    if (toggleBtn) {
      toggleBtn.textContent = focusTimer.running
        ? "Pause"
        : focusTimer.remaining < focusTimer.presetSeconds
        ? "Resume"
        : "Start Focus";
    }
  }

  function startOrPauseFocus() {
    if (focusTimer.running) {
      clearInterval(focusTimer.interval);
      focusTimer.running = false;
      updateFocusDom();
      return;
    }
    focusTimer.running = true;
    updateFocusDom();
    focusTimer.interval = setInterval(() => {
      focusTimer.remaining--;
      updateFocusDom();
      if (focusTimer.remaining <= 0) {
        clearInterval(focusTimer.interval);
        focusTimer.running = false;
        focusTimer.remaining = focusTimer.presetSeconds;
        const s = STATE.getState();
        s.growth.focusSessionsCompleted = (s.growth.focusSessionsCompleted || 0) + 1;
        const mins = Math.round(focusTimer.presetSeconds / 60);
        if (global.GENX_API && global.GENX_API.isAuthenticated()) {
          global.GENX_API.logFocusSession({
            duration_minutes: mins,
            label: focusTimer.label || "Deep Study Sprint",
            pillar: "growth"
          }).catch(() => {});
        }
        const res = STATE.awardProgress({
          amount: 15,
          pillar: "growth",
          label: `Completed ${mins}-min focus session`,
          dedupeKey: "focus-session",
          maxPerDay: 4
        });
        notifyProgress(res, "Focus session complete!");
        updateFocusDom();
        const countEl = document.getElementById("focusCountBadge");
        if (countEl) countEl.textContent = `${s.growth.focusSessionsCompleted} sessions`;
      }
    }, 1000);
  }

  function resetFocus(newPresetSeconds = null) {
    clearInterval(focusTimer.interval);
    focusTimer.running = false;
    if (newPresetSeconds) focusTimer.presetSeconds = newPresetSeconds;
    focusTimer.remaining = focusTimer.presetSeconds;
    updateFocusDom();
  }

  function renderGrowth(container) {
    const s = STATE.getState();
    const today = STATE.todayISO(0);
    const tomorrow = STATE.todayISO(1);

    const filteredTasks = s.growth.tasks.filter(t => {
      if (taskFilter === "today") return t.due === today && !t.done;
      if (taskFilter === "tomorrow") return t.due === tomorrow && !t.done;
      if (taskFilter === "high") return t.priority === "high" && !t.done;
      if (taskFilter === "done") return t.done;
      return true;
    });

    const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    container.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">PILLAR 2 · PERSONAL GROWTH</div>
          <h1>Consistency, Focus & Balance</h1>
          <p>Break ambitions into milestones, organise daily tasks without burnout, and reschedule calmly with <b>Do It Tomorrow</b>.</p>
        </div>
        <div class="head-actions">
          <button class="ghost" id="aiStudyPlanBtn">✨ AI Study Plan</button>
          <button class="secondary" id="newGoalBtn">＋ New Goal</button>
          <button class="primary" id="newTaskBtn">＋ Add Task</button>
        </div>
      </div>

      <div class="split-wide">
        <!-- Left Column: Tasks + Goals + Habits -->
        <div class="stack">
          <!-- Tasks & Do It Tomorrow -->
          <section class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
              <div>
                <h2 style="font-size:1.15rem">Tasks & Priorities</h2>
                <span class="muted" style="font-size:0.8rem">Need breathing room? Tap <b>→ Tomorrow</b> to reschedule guilt-free.</span>
              </div>
              <button class="ghost" id="inlineAddTaskBtn">＋ Quick Task</button>
            </div>

            <div class="chip-row" style="margin-bottom:14px">
              <button type="button" class="chip ${taskFilter === "all" ? "active" : ""}" data-task-filter="all">All (${s.growth.tasks.length})</button>
              <button type="button" class="chip ${taskFilter === "today" ? "active" : ""}" data-task-filter="today">Today</button>
              <button type="button" class="chip ${taskFilter === "tomorrow" ? "active" : ""}" data-task-filter="tomorrow">Tomorrow</button>
              <button type="button" class="chip ${taskFilter === "high" ? "active" : ""}" data-task-filter="high">High Priority</button>
              <button type="button" class="chip ${taskFilter === "done" ? "active" : ""}" data-task-filter="done">Completed</button>
            </div>

            <div class="stack" style="gap:9px">
              ${filteredTasks.length ? filteredTasks.map(t => {
                const isTomorrow = t.due === tomorrow;
                const dueLabel = t.due === today ? "Today" : isTomorrow ? "Tomorrow" : t.due;
                const priClass = t.priority === "high" ? "danger" : t.priority === "medium" ? "warn" : "green";
                return `
                  <div class="task-item ${t.done ? "done" : ""} ${lastMovedTaskId === t.id ? "just-moved" : ""}">
                    <button type="button" class="task-check ${t.done ? "checked" : ""}" data-toggle-task="${t.id}" aria-label="Toggle task complete">
                      ${t.done ? "✓" : ""}
                    </button>
                    <div style="flex:1;min-width:0">
                      <div class="task-title" style="font-weight:750;font-size:0.93rem">${esc(t.title)}</div>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:5px">
                        <span class="tag ${priClass}">${esc(t.priority)}</span>
                        <span class="tag">${esc(dueLabel)}</span>
                        <span class="tag">${esc(t.pillar || "Growth")}</span>
                      </div>
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                      ${!t.done && !isTomorrow ? `<button type="button" class="secondary" style="padding:6px 10px;font-size:0.78rem" data-do-tomorrow="${t.id}" title="Reschedule to tomorrow">→ Tomorrow</button>` : ""}
                      <button type="button" class="ghost" style="padding:6px 9px;font-size:0.78rem" data-edit-task="${t.id}" aria-label="Edit task">✎</button>
                      <button type="button" class="danger-btn" style="padding:6px 9px;font-size:0.78rem" data-delete-task="${t.id}" aria-label="Delete task">✕</button>
                    </div>
                  </div>
                `;
              }).join("") : `
                <div class="empty-box">
                  <p class="muted">No tasks match this filter. Add a small, doable step above.</p>
                </div>
              `}
            </div>
          </section>

          <!-- Personal Goals & Milestones -->
          <section class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
              <div>
                <h2 style="font-size:1.15rem">Personal Goals & Milestones</h2>
                <span class="muted" style="font-size:0.8rem">Track larger outcomes one milestone at a time.</span>
              </div>
              <button class="ghost" id="addGoalCardBtn">＋ Add Goal</button>
            </div>
            <div class="grid2">
              ${s.growth.goals.length ? s.growth.goals.map(g => {
                const doneM = g.milestones.filter(m => m.done).length;
                const totalM = g.milestones.length || 1;
                const pct = Math.round((doneM / totalM) * 100);
                return `
                  <article class="card" style="background:var(--bg);padding:16px">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:8px">
                      <div>
                        <span class="tag green" style="margin-bottom:5px">${esc(g.pillar)}</span>
                        <h3 style="font-size:0.98rem">${esc(g.title)}</h3>
                      </div>
                      <div style="display:flex;gap:4px">
                        <button type="button" class="ghost" style="padding:4px 7px;font-size:0.74rem" data-edit-goal="${g.id}" aria-label="Edit goal">✎</button>
                        <button type="button" class="danger-btn" style="padding:4px 7px;font-size:0.74rem" data-delete-goal="${g.id}" aria-label="Delete goal">✕</button>
                      </div>
                    </div>
                    <div class="progress" style="margin-bottom:8px"><span style="width:${pct}%"></span></div>
                    <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:var(--muted);margin-bottom:10px">
                      <span>${doneM}/${g.milestones.length} milestones</span>
                      <span>Target: ${esc(g.due)}</span>
                    </div>
                    <div class="stack" style="gap:6px">
                      ${g.milestones.map(m => `
                        <label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;cursor:pointer">
                          <input type="checkbox" ${m.done ? "checked" : ""} data-toggle-milestone="${g.id}:${m.id}" style="width:16px;height:16px;accent-color:var(--green)">
                          <span style="${m.done ? "text-decoration:line-through;color:var(--muted)" : ""}">${esc(m.text)}</span>
                        </label>
                      `).join("")}
                    </div>
                  </article>
                `;
              }).join("") : `<div class="empty-box" style="grid-column:1/-1"><p class="muted">No goals yet. Create your first personal milestone goal!</p></div>`}
            </div>
          </section>

          <!-- Habits Tracker -->
          <section class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px">
              <div>
                <h2 style="font-size:1.15rem">Habit Consistency</h2>
                <span class="muted" style="font-size:0.8rem">Tap any day pill to log consistency across the week.</span>
              </div>
              <button class="ghost" id="newHabitBtn">＋ New Habit</button>
            </div>
            <div class="stack" style="gap:10px">
              ${s.growth.habits.length ? s.growth.habits.map(h => {
                const doneCount = weekDays.filter(d => h.days[d]).length;
                const pct = Math.round((doneCount / 7) * 100);
                return `
                  <div class="habit-row">
                    <div style="display:flex;align-items:center;gap:10px;min-width:190px;flex:1">
                      <span style="font-size:20px">${esc(h.icon || "🌿")}</span>
                      <div>
                        <b style="font-size:0.9rem;display:block">${esc(h.title)}</b>
                        <span class="muted" style="font-size:0.75rem">${doneCount}/7 days · ${pct}% consistency</span>
                      </div>
                    </div>
                    <div class="habit-days">
                      ${weekDays.map(d => `
                        <button type="button" class="habit-day-btn ${h.days[d] ? "done" : ""}" data-habit-day="${h.id}:${d}" title="${d}">${d[0]}</button>
                      `).join("")}
                      <button type="button" class="danger-btn" style="padding:4px 8px;font-size:0.74rem;margin-left:4px" data-delete-habit="${h.id}" aria-label="Delete habit">✕</button>
                    </div>
                  </div>
                `;
              }).join("") : `<div class="empty-box"><p class="muted">No habits yet. Add one gentle daily routine!</p></div>`}
            </div>
          </section>
        </div>

        <!-- Right Column: Neumorphic Focus Timer + Reflection Journal -->
        <aside class="stack">
          <section class="card neu-box" style="text-align:center">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <span class="eyebrow">NEUMORPHIC FOCUS TIMER</span>
              <span class="tag green" id="focusCountBadge">${s.growth.focusSessionsCompleted || 0} sessions</span>
            </div>
            <p class="muted" style="font-size:0.82rem;margin-bottom:8px">Stay present for one calm block at a time.</p>

            <div class="timer-ring-wrap neu-inset">
              <svg class="timer-ring-svg" viewBox="0 0 170 170" aria-hidden="true">
                <circle class="timer-ring-track" cx="85" cy="85" r="72"></circle>
                <circle class="timer-ring-fill" id="focusTimerRing" cx="85" cy="85" r="72"></circle>
              </svg>
              <div>
                <div class="timer-readout" id="focusTimerReadout">${formatSec(focusTimer.remaining)}</div>
                <span class="muted" style="font-size:0.72rem">${Math.round(focusTimer.presetSeconds / 60)} min preset</span>
              </div>
            </div>

            <div class="chip-row" style="justify-content:center;margin-bottom:14px">
              <button type="button" class="chip ${focusTimer.presetSeconds === 300 ? "active" : ""}" data-timer-preset="300">5m Quick</button>
              <button type="button" class="chip ${focusTimer.presetSeconds === 900 ? "active" : ""}" data-timer-preset="900">15m Calm</button>
              <button type="button" class="chip ${focusTimer.presetSeconds === 1500 ? "active" : ""}" data-timer-preset="1500">25m Deep</button>
            </div>

            <div style="display:flex;gap:10px;justify-content:center">
              <button type="button" class="primary" style="flex:1" id="focusStartBtn">Start Focus</button>
              <button type="button" class="neu-btn" id="focusResetBtn">Reset</button>
            </div>
          </section>

          <!-- Personal Reflection Journal -->
          <section class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
              <div>
                <span class="eyebrow">PERSONAL REFLECTION</span>
                <h3 style="font-size:1.05rem;margin-top:2px">Progress Check-In</h3>
              </div>
            </div>
            <form id="reflectionForm">
              <div class="formrow">
                <label for="refMood">How are you feeling?</label>
                <select id="refMood">
                  <option>Calm & Focused</option>
                  <option>Energised</option>
                  <option>A bit stretched</option>
                  <option>Curious & Inspired</option>
                </select>
              </div>
              <div class="formrow">
                <label for="refWell">What went well today?</label>
                <input id="refWell" required maxlength="140" placeholder="e.g. Finished 20 min study without phone">
              </div>
              <div class="formrow">
                <label for="refLearn">One insight or tomorrow's priority</label>
                <input id="refLearn" required maxlength="140" placeholder="e.g. Review flashcards before dinner">
              </div>
              <button type="submit" class="primary" style="width:100%">Save Reflection (+12 XP)</button>
            </form>

            <div class="stack" style="gap:8px;margin-top:14px">
              ${s.growth.reflections.slice(0, 3).map(r => `
                <div style="padding:10px 12px;border-radius:12px;background:var(--bg);border:1px solid var(--line);font-size:0.8rem">
                  <div style="display:flex;justify-content:space-between;margin-bottom:4px">
                    <b>${esc(r.mood)}</b>
                    <span class="muted">${esc(r.date)}</span>
                  </div>
                  <div>${esc(r.wentWell)}</div>
                  <div class="muted" style="margin-top:3px">Next: ${esc(r.learned || r.tomorrowFocus || "")}</div>
                </div>
              `).join("")}
            </div>
          </section>
        </aside>
      </div>
    `;

    updateFocusDom();
    bindGrowthEvents(container);
  }

  function openTaskModal(existingTask = null) {
    const today = STATE.todayISO(0);
    const s = STATE.getState();
    openModal(
      existingTask ? "Edit Task" : "Add Task",
      `<form id="taskModalForm">
        <div class="formrow">
          <label for="tmTitle">Task title</label>
          <input id="tmTitle" required maxlength="80" value="${esc(existingTask?.title || "")}" placeholder="e.g. Summarise chapter 3 notes">
        </div>
        <div class="grid2">
          <div class="formrow">
            <label for="tmPriority">Priority</label>
            <select id="tmPriority">
              <option value="high" ${existingTask?.priority === "high" ? "selected" : ""}>High</option>
              <option value="medium" ${!existingTask || existingTask.priority === "medium" ? "selected" : ""}>Medium</option>
              <option value="low" ${existingTask?.priority === "low" ? "selected" : ""}>Low</option>
            </select>
          </div>
          <div class="formrow">
            <label for="tmDue">Due date</label>
            <input type="date" id="tmDue" value="${esc(existingTask?.due || today)}" required>
          </div>
        </div>
        <div class="formrow">
          <label for="tmPillar">Pillar</label>
          <select id="tmPillar">
            ${["Academics", "Growth", "Interests", "Career"].map(p => `<option ${existingTask?.pillar === p ? "selected" : ""}>${p}</option>`).join("")}
          </select>
        </div>
        <button type="submit" class="primary">${existingTask ? "Save Changes" : "Create Task →"}</button>
      </form>`
    );

    document.getElementById("taskModalForm").onsubmit = async e => {
      e.preventDefault();
      const title = document.getElementById("tmTitle").value.trim();
      const priority = document.getElementById("tmPriority").value;
      const due = document.getElementById("tmDue").value;
      const pillar = document.getElementById("tmPillar").value;
      if (!title) return;

      const API = global.GENX_API;
      if (existingTask) {
        existingTask.title = title;
        existingTask.priority = priority;
        existingTask.due = due;
        existingTask.pillar = pillar;
        if (API && API.isAuthenticated() && existingTask.backendTaskId) {
          API.updateTask(existingTask.backendTaskId, {
            title,
            priority,
            due_date: due,
            subject: pillar
          }).catch(() => {});
        }
        toast("Task updated");
      } else {
        const localTask = {
          id: "t-" + Date.now(),
          title,
          priority,
          due,
          pillar,
          done: false
        };
        if (API && API.isAuthenticated()) {
          try {
            const res = await API.createTask({
              title,
              priority,
              due_date: due,
              subject: pillar
            });
            if (res.task?.task_id) {
              localTask.id = res.task.task_id;
              localTask.backendTaskId = res.task.task_id;
            }
          } catch {
            // keep local task
          }
        }
        s.growth.tasks.unshift(localTask);
        toast("Task added");
      }
      STATE.save();
      closeModal();
      renderGrowth(document.getElementById("view-growth"));
    };
  }

  function openGoalModal(existingGoal = null) {
    const s = STATE.getState();
    const milestonesText = existingGoal ? existingGoal.milestones.map(m => m.text).join("\n") : "Research core outline\nComplete first practice draft\nReview & reflect";
    openModal(
      existingGoal ? "Edit Goal" : "Create Personal Goal",
      `<form id="goalModalForm">
        <div class="formrow">
          <label for="gmTitle">Goal title</label>
          <input id="gmTitle" required maxlength="70" value="${esc(existingGoal?.title || "")}" placeholder="e.g. Build a 30-day reading habit">
        </div>
        <div class="grid2">
          <div class="formrow">
            <label for="gmPillar">Pillar</label>
            <select id="gmPillar">
              ${["Academics", "Growth", "Interests", "Career"].map(p => `<option ${existingGoal?.pillar === p ? "selected" : ""}>${p}</option>`).join("")}
            </select>
          </div>
          <div class="formrow">
            <label for="gmDue">Target date</label>
            <input type="date" id="gmDue" required value="${esc(existingGoal?.due || STATE.todayISO(14))}">
          </div>
        </div>
        <div class="formrow">
          <label for="gmMilestones">Milestones (one per line)</label>
          <textarea id="gmMilestones" rows="4" required>${esc(milestonesText)}</textarea>
        </div>
        <button type="submit" class="primary">${existingGoal ? "Update Goal" : "Create Goal →"}</button>
      </form>`
    );

    document.getElementById("goalModalForm").onsubmit = async e => {
      e.preventDefault();
      const title = document.getElementById("gmTitle").value.trim();
      const pillar = document.getElementById("gmPillar").value;
      const due = document.getElementById("gmDue").value;
      const lines = document.getElementById("gmMilestones").value.split("\n").map(x => x.trim()).filter(Boolean);
      if (!title || !lines.length) return;

      const API = global.GENX_API;
      const catMap = { Academics: "academic", Growth: "personal", Interests: "hobby", Career: "career" };
      if (existingGoal) {
        const oldMap = new Map(existingGoal.milestones.map(m => [m.text, m.done]));
        existingGoal.title = title;
        existingGoal.pillar = pillar;
        existingGoal.due = due;
        existingGoal.milestones = lines.map((text, i) => ({ id: "m-" + Date.now() + "-" + i, text, done: Boolean(oldMap.get(text)) }));
        if (API && API.isAuthenticated() && existingGoal.backendGoalId) {
          API.updateGoal(existingGoal.backendGoalId, {
            title,
            target_date: due,
            milestones: existingGoal.milestones.map(m => ({ id: m.id, title: m.text, done: m.done }))
          }).catch(() => {});
        }
        toast("Goal updated");
      } else {
        const localGoal = {
          id: "g-" + Date.now(),
          title,
          pillar,
          due,
          milestones: lines.map((text, i) => ({ id: "m-" + Date.now() + "-" + i, text, done: false }))
        };
        if (API && API.isAuthenticated()) {
          try {
            const res = await API.createGoal({
              title,
              category: catMap[pillar] || "academic",
              target_date: due,
              milestones: lines
            });
            if (res.goal?.goal_id) {
              localGoal.id = res.goal.goal_id;
              localGoal.backendGoalId = res.goal.goal_id;
              localGoal.milestones = (res.goal.milestones || []).map(m => ({
                id: m.id,
                text: m.title,
                done: m.done
              }));
            }
          } catch {
            // keep local goal
          }
        }
        s.growth.goals.unshift(localGoal);
        toast("Goal created");
      }
      STATE.save();
      closeModal();
      renderGrowth(document.getElementById("view-growth"));
    };
  }

  function bindGrowthEvents(container) {
    const s = STATE.getState();

    document.getElementById("newTaskBtn").onclick = () => openTaskModal();
    document.getElementById("inlineAddTaskBtn").onclick = () => openTaskModal();
    document.getElementById("newGoalBtn").onclick = () => openGoalModal();
    document.getElementById("addGoalCardBtn").onclick = () => openGoalModal();

    const aiPlanBtn = document.getElementById("aiStudyPlanBtn");
    if (aiPlanBtn) {
      aiPlanBtn.onclick = () => {
        if (!global.GENX_API || !global.GENX_API.isAuthenticated()) {
          global.GENX_API?.openAuthModal("login");
          return;
        }
        openModal(
          "✨ Generate Personalized AI Study Plan",
          `<form id="aiStudyPlanForm">
             <div class="formrow">
               <label for="spGoal">Exam or Study Goal</label>
               <input id="spGoal" required placeholder="e.g. Semester Finals & DBMS Revision">
             </div>
             <div class="grid2">
               <div class="formrow">
                 <label for="spDate">Target Date</label>
                 <input id="spDate" type="date" value="${STATE.todayISO(7)}">
               </div>
               <div class="formrow">
                 <label for="spHours">Daily Hours Available</label>
                 <input id="spHours" type="number" step="0.5" min="0.5" max="12" value="2.5">
               </div>
             </div>
             <div class="formrow">
               <label for="spSubjects">Subjects (comma-separated)</label>
               <input id="spSubjects" placeholder="e.g. DBMS, Operating Systems, Linear Algebra">
             </div>
             <button type="submit" class="primary" id="spSubmitBtn">Generate 7-Day Plan →</button>
           </form>
           <div id="spResultBox" style="margin-top:14px"></div>`,
          { large: true }
        );
        document.getElementById("aiStudyPlanForm").onsubmit = async ev => {
          ev.preventDefault();
          const btn = document.getElementById("spSubmitBtn");
          const out = document.getElementById("spResultBox");
          btn.disabled = true;
          btn.textContent = "Creating plan...";
          try {
            const subjects = document.getElementById("spSubjects").value.split(",").map(x => x.trim()).filter(Boolean);
            const res = await global.GENX_API.generateStudyPlan({
              exam_or_goal: document.getElementById("spGoal").value.trim(),
              exam_date: document.getElementById("spDate").value || null,
              daily_study_hours: Number(document.getElementById("spHours").value) || 2.0,
              subjects,
              include_weak_topics: true
            });
            const p = res.plan || {};
            out.innerHTML = `
              <div class="card warm" style="padding:14px">
                <h3 style="margin-bottom:4px">${esc(p.plan_title || "Your 7-Day Study Plan")}</h3>
                <p class="muted" style="font-size:0.84rem;margin-bottom:10px">${esc(p.strategy_summary || "")}</p>
                <div class="stack" style="gap:8px">
                  ${(p.schedule || []).map(d => `
                    <div style="padding:10px;border-radius:10px;background:var(--surface);border:1px solid var(--line)">
                      <b>${esc(d.day)}: ${esc(d.focus_topic)}</b>
                      <ul style="margin:4px 0 0;padding-left:18px;font-size:0.83rem">
                        ${(d.tasks || []).map(t => `<li>${esc(t)}</li>`).join("")}
                      </ul>
                    </div>
                  `).join("")}
                </div>
              </div>
            `;
          } catch (err) {
            out.innerHTML = `<p style="color:var(--danger)">${esc(err.message)}</p>`;
          } finally {
            btn.disabled = false;
            btn.textContent = "Generate 7-Day Plan →";
          }
        };
      };
    }

    // Task filters
    container.querySelectorAll("[data-task-filter]").forEach(btn => {
      btn.onclick = () => {
        taskFilter = btn.dataset.taskFilter;
        renderGrowth(container);
      };
    });

    // Toggle task done
    container.querySelectorAll("[data-toggle-task]").forEach(btn => {
      btn.onclick = () => {
        const t = s.growth.tasks.find(x => x.id === btn.dataset.toggleTask);
        if (!t) return;
        t.done = !t.done;
        if (global.GENX_API && global.GENX_API.isAuthenticated() && t.backendTaskId) {
          global.GENX_API.updateTask(t.backendTaskId, {
            status: t.done ? "completed" : "pending"
          }).catch(() => {});
        }
        if (t.done) {
          const res = STATE.awardProgress({
            amount: 10,
            pillar: "growth",
            label: `Completed task: ${t.title}`,
            dedupeKey: `task-${t.id}`,
            maxPerDay: 1
          });
          notifyProgress(res, "Task completed");
        } else {
          STATE.save();
        }
        renderGrowth(container);
      };
    });

    // Do It Tomorrow
    container.querySelectorAll("[data-do-tomorrow]").forEach(btn => {
      btn.onclick = () => {
        const t = s.growth.tasks.find(x => x.id === btn.dataset.doTomorrow);
        if (!t) return;
        t.due = STATE.todayISO(1);
        lastMovedTaskId = t.id;
        if (global.GENX_API && global.GENX_API.isAuthenticated() && t.backendTaskId) {
          global.GENX_API.doItTomorrow(t.backendTaskId, {
            target_date: t.due,
            reason: "Moved via Do It Tomorrow"
          }).catch(() => {});
        }
        STATE.save();
        toast(`"${t.title}" moved to tomorrow 🌱`);
        renderGrowth(container);
        setTimeout(() => { lastMovedTaskId = null; }, 1600);
      };
    });

    // Edit & Delete task
    container.querySelectorAll("[data-edit-task]").forEach(btn => {
      btn.onclick = () => {
        const t = s.growth.tasks.find(x => x.id === btn.dataset.editTask);
        if (t) openTaskModal(t);
      };
    });

    container.querySelectorAll("[data-delete-task]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.deleteTask;
        const targetTask = s.growth.tasks.find(x => x.id === id);
        confirmAction({
          title: "Delete task?",
          message: "Are you sure you want to remove this task?",
          confirmLabel: "Delete",
          danger: true,
          onConfirm: () => {
            if (global.GENX_API && global.GENX_API.isAuthenticated() && targetTask?.backendTaskId) {
              global.GENX_API.deleteTask(targetTask.backendTaskId).catch(() => {});
            }
            s.growth.tasks = s.growth.tasks.filter(x => x.id !== id);
            STATE.save();
            toast("Task deleted");
            renderGrowth(container);
          }
        });
      };
    });

    // Goal milestones + edit/delete
    container.querySelectorAll("[data-toggle-milestone]").forEach(chk => {
      chk.onchange = () => {
        const [gid, mid] = chk.dataset.toggleMilestone.split(":");
        const goal = s.growth.goals.find(g => g.id === gid);
        const ms = goal?.milestones.find(m => m.id === mid);
        if (!ms) return;
        ms.done = chk.checked;
        const allDone = goal.milestones.every(m => m.done);
        if (global.GENX_API && global.GENX_API.isAuthenticated() && goal.backendGoalId) {
          global.GENX_API.updateGoal(goal.backendGoalId, {
            status: allDone ? "completed" : "active",
            milestones: goal.milestones.map(m => ({ id: m.id, title: m.text, done: m.done }))
          }).catch(() => {});
        }
        if (ms.done) {
          const res = STATE.awardProgress({
            amount: allDone ? 30 : 15,
            pillar: "growth",
            label: allDone ? `Completed goal: ${goal.title}` : `Milestone: ${ms.text}`,
            dedupeKey: `ms-${gid}-${mid}`,
            maxPerDay: 1
          });
          notifyProgress(res, allDone ? "Goal completed!" : "Milestone checked off");
        } else {
          STATE.save();
        }
        renderGrowth(container);
      };
    });

    container.querySelectorAll("[data-edit-goal]").forEach(btn => {
      btn.onclick = () => {
        const g = s.growth.goals.find(x => x.id === btn.dataset.editGoal);
        if (g) openGoalModal(g);
      };
    });

    container.querySelectorAll("[data-delete-goal]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.deleteGoal;
        confirmAction({
          title: "Delete goal?",
          message: "This will delete the goal and its milestone checklist.",
          confirmLabel: "Delete Goal",
          danger: true,
          onConfirm: () => {
            s.growth.goals = s.growth.goals.filter(g => g.id !== id);
            STATE.save();
            toast("Goal deleted");
            renderGrowth(container);
          }
        });
      };
    });

    // Habits
    document.getElementById("newHabitBtn").onclick = () => {
      openModal(
        "Create Daily Habit",
        `<form id="habitModalForm">
          <div class="formrow">
            <label for="hmTitle">Habit title</label>
            <input id="hmTitle" required maxlength="55" placeholder="e.g. Read 10 pages before sleep">
          </div>
          <div class="formrow">
            <label for="hmIcon">Icon</label>
            <select id="hmIcon">
              <option value="🌿">🌿 Botanical</option>
              <option value="📖">📖 Reading</option>
              <option value="💧">💧 Hydration</option>
              <option value="🏃">🏃 Movement</option>
              <option value="🪶">🪶 Journaling</option>
            </select>
          </div>
          <button type="submit" class="primary">Add Habit →</button>
        </form>`
      );
      document.getElementById("habitModalForm").onsubmit = async e => {
        e.preventDefault();
        const title = document.getElementById("hmTitle").value.trim();
        const icon = document.getElementById("hmIcon").value;
        if (!title) return;
        const localHabit = {
          id: "h-" + Date.now(),
          title,
          icon,
          days: { Mon: false, Tue: false, Wed: false, Thu: false, Fri: false, Sat: false, Sun: false }
        };
        if (global.GENX_API && global.GENX_API.isAuthenticated()) {
          try {
            const res = await global.GENX_API.createHabit({ name: title, frequency: "daily", target_per_week: 5 });
            if (res.habit?.habit_id) {
              localHabit.id = res.habit.habit_id;
              localHabit.backendHabitId = res.habit.habit_id;
            }
          } catch {
            // keep local
          }
        }
        s.growth.habits.push(localHabit);
        STATE.save();
        closeModal();
        toast("Habit added");
        renderGrowth(container);
      };
    };

    container.querySelectorAll("[data-habit-day]").forEach(btn => {
      btn.onclick = () => {
        const [hid, day] = btn.dataset.habitDay.split(":");
        const h = s.growth.habits.find(x => x.id === hid);
        if (!h) return;
        h.days[day] = !h.days[day];
        if (h.days[day]) {
          if (global.GENX_API && global.GENX_API.isAuthenticated() && h.backendHabitId) {
            global.GENX_API.checkinHabit(h.backendHabitId).catch(() => {});
          }
          const res = STATE.awardProgress({
            amount: 8,
            pillar: "growth",
            label: `Habit check-in (${day}): ${h.title}`,
            dedupeKey: `habit-${hid}-${day}`,
            maxPerDay: 1
          });
          notifyProgress(res, `${h.title} (${day})`);
        } else {
          STATE.save();
        }
        renderGrowth(container);
      };
    });

    container.querySelectorAll("[data-delete-habit]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.deleteHabit;
        confirmAction({
          title: "Remove habit?",
          message: "Remove this habit from your weekly tracker?",
          confirmLabel: "Remove",
          danger: true,
          onConfirm: () => {
            s.growth.habits = s.growth.habits.filter(h => h.id !== id);
            STATE.save();
            toast("Habit removed");
            renderGrowth(container);
          }
        });
      };
    });

    // Focus Timer controls
    document.getElementById("focusStartBtn").onclick = startOrPauseFocus;
    document.getElementById("focusResetBtn").onclick = () => {
      resetFocus();
      toast("Focus timer reset");
    };
    container.querySelectorAll("[data-timer-preset]").forEach(btn => {
      btn.onclick = () => {
        resetFocus(Number(btn.dataset.timerPreset));
        renderGrowth(container);
      };
    });

    // Reflection form
    document.getElementById("reflectionForm").onsubmit = e => {
      e.preventDefault();
      const mood = document.getElementById("refMood").value;
      const wentWell = document.getElementById("refWell").value.trim();
      const learned = document.getElementById("refLearn").value.trim();
      if (!wentWell || !learned) return;
      if (global.GENX_API && global.GENX_API.isAuthenticated()) {
        const moodMap = {
          "Calm & Focused": "calm",
          "Energised": "energized",
          "A bit stretched": "stressed",
          "Curious & Inspired": "focused"
        };
        global.GENX_API.createReflection({
          went_well: wentWell,
          to_improve: learned,
          mood: moodMap[mood] || "calm"
        }).catch(() => {});
      }
      s.growth.reflections.unshift({
        id: "r-" + Date.now(),
        date: STATE.todayISO(0),
        mood,
        wentWell,
        learned
      });
      s.growth.reflections = s.growth.reflections.slice(0, 20);
      const res = STATE.awardProgress({
        amount: 12,
        pillar: "growth",
        label: "Saved daily personal reflection",
        dedupeKey: "reflection",
        maxPerDay: 1
      });
      notifyProgress(res, "Reflection saved");
      renderGrowth(container);
    };
  }

  global.GENX_GROWTH = { renderGrowth };
})(window);
