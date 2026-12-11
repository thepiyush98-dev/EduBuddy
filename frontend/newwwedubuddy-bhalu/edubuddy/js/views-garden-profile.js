/* ==========================================================================
   GENX — MY GARDEN SANCTUARY & PROFILE / SETTINGS VIEWS
   ========================================================================== */

(function (global) {
  "use strict";

  const { esc, confirmAction, toast } = global.GENX_UI;
  const STATE = global.GENX_STATE;
  const DATA = global.GENX_DATA;

  function renderGardenView(container) {
    const s = STATE.getState();
    const info = STATE.getGardenStageInfo(s.garden.xp);
    const dailyPct = Math.min(100, Math.round((s.garden.dailyXp / DATA.DAILY_GARDEN_CAP) * 100));

    const pillars = [
      { key: "academics", label: "Academics & Study", icon: "📘" },
      { key: "growth", label: "Personal Growth", icon: "⏳" },
      { key: "interests", label: "Discover & Hobbies", icon: "🎨" },
      { key: "career", label: "Career & Skills", icon: "🛠️" },
      { key: "mentor", label: "AI Mentor Check-ins", icon: "🌿" }
    ];
    const maxPillar = Math.max(10, ...pillars.map(p => s.garden.pillarXp[p.key] || 0));

    container.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">SIGNATURE FEATURE · LIVING GARDEN</div>
          <h1>Your Digital Sanctuary</h1>
          <p>Meaningful actions across all five EduBuddy pillars nourish your pixel-botanical companion with healthy daily pacing.</p>
        </div>
        <div class="head-actions">
          <span class="badge-brutal">${info.current.badge} Stage ${info.current.stage + 1} / 6 · ${esc(info.current.name)}</span>
        </div>
      </div>

      <div class="bento-hero">
        <!-- Terrarium Showcase -->
        <section class="card tinted-green" style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px">
          <div class="garden-stage-box large" id="gardenMainTerrarium">
            ${global.GENX_GARDEN.renderPlantSVG(info.current.stage)}
          </div>
          <div style="width:100%;max-width:440px">
            <h2 style="font-size:1.35rem;margin-bottom:4px">${info.current.badge} ${esc(info.current.name)}</h2>
            <p class="muted" style="font-size:0.88rem;margin-bottom:12px">${esc(info.current.desc)}</p>
            <div class="progress" style="margin-bottom:6px"><span style="width:${info.pct}%"></span></div>
            <div style="display:flex;justify-content:space-between;font-size:0.8rem;color:var(--muted)">
              <span><b>${s.garden.xp}</b> Garden XP</span>
              <span>${info.next ? `${info.xpToNext} XP until ${info.next.name}` : "Maximum Bloom Stage Reached 🌸"}</span>
            </div>
          </div>
        </section>

        <!-- Daily Nourishment Cap + Pillar Contributions -->
        <div class="stack">
          <section class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <span class="eyebrow">HEALTHY PACING</span>
              <span class="tag green">${s.garden.dailyXp} / ${DATA.DAILY_GARDEN_CAP} XP today</span>
            </div>
            <h3 style="font-size:1.05rem;margin-bottom:6px">Daily Nourishment Limit</h3>
            <p class="muted" style="font-size:0.83rem;margin-bottom:10px">
              To discourage mindless clicking and late-night grinding, your garden absorbs up to ${DATA.DAILY_GARDEN_CAP} XP per day across meaningful activities.
            </p>
            <div class="progress"><span style="width:${dailyPct}%"></span></div>
          </section>

          <section class="card">
            <span class="eyebrow">5-PILLAR NOURISHMENT</span>
            <h3 style="font-size:1.05rem;margin:4px 0 12px">Where Growth Came From</h3>
            <div class="stack" style="gap:9px">
              ${pillars.map(p => {
                const val = s.garden.pillarXp[p.key] || 0;
                const w = Math.round((val / maxPillar) * 100);
                return `
                  <div>
                    <div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:4px">
                      <span>${p.icon} ${p.label}</span>
                      <b>${val} XP</b>
                    </div>
                    <div class="progress" style="height:6px"><span style="width:${w}%"></span></div>
                  </div>
                `;
              }).join("")}
            </div>
          </section>
        </div>
      </div>

      <!-- 6-Stage Evolution Timeline -->
      <div class="section-head"><h2>6-Stage Growth Progression</h2></div>
      <div class="stage-timeline" style="margin-bottom:22px">
        ${DATA.GARDEN_STAGES.map(st => {
          const unlocked = s.garden.xp >= st.minXp;
          const isCurrent = st.stage === info.current.stage;
          return `
            <div class="stage-step ${unlocked ? "unlocked" : ""} ${isCurrent ? "current" : ""}">
              <div style="font-size:26px;margin-bottom:4px">${st.badge}</div>
              <b style="display:block;font-size:0.85rem">${esc(st.name)}</b>
              <span class="muted" style="font-size:0.73rem">${st.minXp} XP</span>
              <div style="margin-top:5px">${isCurrent ? `<span class="tag green">Current</span>` : unlocked ? `<span class="tag ok">Unlocked</span>` : `<span class="tag">Locked</span>`}</div>
            </div>
          `;
        }).join("")}
      </div>

      <!-- Recent Garden Activity Log -->
      <section class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <div>
            <span class="eyebrow">GARDEN HISTORY</span>
            <h2 style="font-size:1.1rem;margin-top:3px">Recent Nourishment Moments</h2>
          </div>
          <button class="secondary" data-nav="study">Earn More in Study →</button>
        </div>
        <div class="stack" style="gap:8px">
          ${s.garden.log.length ? s.garden.log.slice(0, 8).map(item => `
            <div class="task-item" style="padding:10px 13px">
              <div style="flex:1">
                <b style="font-size:0.88rem">${esc(item.text)}</b>
                <div class="muted" style="font-size:0.75rem">${esc(item.date)} · ${esc(item.pillar)}</div>
              </div>
              <span class="badge-brutal">+${item.xp} XP</span>
            </div>
          `).join("") : `<p class="muted">Complete a study session, task, habit, or career step to see your garden log!</p>`}
        </div>
      </section>
    `;

    container.querySelectorAll("[data-nav]").forEach(el => {
      el.onclick = () => global.GENX_APP.navigate(el.dataset.nav);
    });
  }

  function renderSettingsView(container) {
    const s = STATE.getState();

    container.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">PROFILE & PREFERENCES</div>
          <h1>Your Space, Your Rules</h1>
          <p>Customise your profile, switch between all six EduBuddy botanical themes, and manage local demo storage transparently.</p>
        </div>
      </div>

      <div class="grid2">
        <!-- Profile Details -->
        <section class="card">
          <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px">
            <div class="avatar" style="width:58px;height:58px;font-size:22px">${esc((s.profile.name || "C").slice(0, 2).toUpperCase())}</div>
            <div>
              <h2 style="font-size:1.15rem">${esc(s.profile.name)}</h2>
              <p class="muted" style="font-size:0.84rem">${esc(s.profile.tag)}</p>
            </div>
          </div>

          <form id="profileSettingsForm">
            <div class="formrow">
              <label for="profName">Display Name</label>
              <input id="profName" required maxlength="35" value="${esc(s.profile.name)}">
            </div>
            <div class="formrow">
              <label for="profTag">Bio / Tagline</label>
              <input id="profTag" maxlength="65" value="${esc(s.profile.tag)}">
            </div>
            <div class="formrow">
              <label for="profFocus">Study & Learning Focus</label>
              <input id="profFocus" maxlength="55" value="${esc(s.profile.focusArea || "")}" placeholder="e.g. Computer Science & Design">
            </div>
            <div class="formrow">
              <label for="profInterests">Interests (comma-separated)</label>
              <input id="profInterests" maxlength="100" value="${esc((s.profile.interests || []).join(", "))}">
            </div>
            <div class="formrow">
              <label for="profCareer">Target Career Path</label>
              <select id="profCareer">
                ${DATA.CAREER_PATHS.map(cp => `<option value="${cp.id}" ${s.profile.targetCareerId === cp.id ? "selected" : ""}>${esc(cp.title)}</option>`).join("")}
              </select>
            </div>
            <button type="submit" class="primary">Save Profile Details</button>
          </form>
        </section>

        <!-- Themes & Appearance -->
        <div class="stack">
          <section class="card">
            <span class="eyebrow">COLOUR SYSTEM</span>
            <h2 style="font-size:1.15rem;margin:4px 0 6px">Six EduBuddy Botanical Themes</h2>
            <p class="muted" style="font-size:0.83rem;margin-bottom:14px">Every card, chart, pixel vine, and garden stage adapts automatically.</p>
            <div class="themes-grid">
              ${DATA.THEMES.map((t, i) => {
                const isSelected = Number(s.settings.theme) === i;
                return `
                  <button type="button" class="theme-tile ${isSelected ? "selected" : ""}" data-pick-theme="${i}" aria-pressed="${isSelected}">
                    <span class="swatches">${t.c.map(col => `<i style="background:${col}"></i>`).join("")}</span>
                    <span class="theme-tile-meta">
                      <img class="theme-tile-mascot" src="${esc(t.mascot)}" alt="${esc(t.mascotAlt || t.name)}">
                      <span>
                        <b class="theme-tile-title">${esc(t.name)}</b>
                        ${isSelected ? `<span class="theme-tile-status">Active Theme</span>` : ""}
                      </span>
                    </span>
                  </button>
                `;
              }).join("")}
            </div>
          </section>

          <section class="card">
            <span class="eyebrow">PREFERENCES & ACCESSIBILITY</span>
            <h2 style="font-size:1.1rem;margin:4px 0 12px">Comfort & Notifications (Frontend)</h2>
            <div class="stack" style="gap:9px">
              <label class="switch-row">
                <div>
                  <b style="font-size:0.88rem;display:block">Gentle Break Reminders</b>
                  <span class="muted" style="font-size:0.76rem">Frontend preference saved locally</span>
                </div>
                <span class="switch">
                  <input type="checkbox" id="prefBreaks" ${s.settings.breakReminders ? "checked" : ""}>
                  <span class="switch-slider"></span>
                </span>
              </label>

              <label class="switch-row">
                <div>
                  <b style="font-size:0.88rem;display:block">Soft Completion Chimes</b>
                  <span class="muted" style="font-size:0.76rem">Gentle Web Audio feedback on XP milestones</span>
                </div>
                <span class="switch">
                  <input type="checkbox" id="prefSound" ${s.settings.soundEffects ? "checked" : ""}>
                  <span class="switch-slider"></span>
                </span>
              </label>

              <label class="switch-row">
                <div>
                  <b style="font-size:0.88rem;display:block">Reduced Motion Mode</b>
                  <span class="muted" style="font-size:0.76rem">Disables ambient vine sway & transitions</span>
                </div>
                <span class="switch">
                  <input type="checkbox" id="prefMotion" ${s.settings.reducedMotion ? "checked" : ""}>
                  <span class="switch-slider"></span>
                </span>
              </label>

              <div class="formrow" style="margin-top:6px;margin-bottom:0">
                <label for="prefFontScale">Text Size Comfort</label>
                <select id="prefFontScale">
                  <option value="compact" ${s.settings.fontScale === "compact" ? "selected" : ""}>Compact</option>
                  <option value="default" ${!s.settings.fontScale || s.settings.fontScale === "default" ? "selected" : ""}>Balanced (Default)</option>
                  <option value="large" ${s.settings.fontScale === "large" ? "selected" : ""}>Large & Relaxed</option>
                </select>
              </div>
            </div>
          </section>
        </div>
      </div>

      <!-- Data, Cloud Account & Privacy -->
      <section class="card warm" style="margin-top:16px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:16px">
          <div style="max-width:640px">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
              <span class="eyebrow">DATA & CLOUD SYNC</span>
              <span class="tag ${global.GENX_API && global.GENX_API.isAuthenticated() ? "green" : ""}">
                ${global.GENX_API && global.GENX_API.isAuthenticated() ? "☁ Backend Connected" : "Local Demo Mode"}
              </span>
            </div>
            <h2 style="font-size:1.1rem;margin:4px 0 6px">
              ${global.GENX_API && global.GENX_API.isAuthenticated()
                ? `Signed in as ${esc(s.profile.email || s.profile.name)} (${esc((s.profile.plan || "free").toUpperCase())})`
                : "Connect to GENX FastAPI + MongoDB + Gemini"}
            </h2>
            <p class="muted" style="font-size:0.86rem;line-height:1.6">
              ${global.GENX_API && global.GENX_API.isAuthenticated()
                ? "Your study materials, assessments, weak topics, tasks, habits, career portfolio, and AI Mentor conversations sync securely with your FastAPI + MongoDB backend."
                : "Currently running in local browser mode. Sign in or register to unlock Gemini AI PDF processing, mock tests, smart resource matching, and MongoDB cloud persistence."}
              <br><span style="font-size:0.78rem">API Endpoint: <code>${esc(global.GENX_API ? global.GENX_API.getApiBase() : "http://127.0.0.1:8000")}</code></span>
            </p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
            ${global.GENX_API && global.GENX_API.isAuthenticated()
              ? `<button type="button" class="primary" id="syncNowBtn">↻ Sync Now</button>
                 <button type="button" class="secondary" id="signOutBtn">Sign Out</button>`
              : `<button type="button" class="primary" id="openSignInBtn">Sign In / Register →</button>`}
            <button type="button" class="ghost" id="configApiUrlBtn">API URL</button>
            <button type="button" class="secondary" id="exportDataBtn">Export JSON</button>
            <button type="button" class="danger-btn" id="resetDemoBtn">Reset Demo Data</button>
          </div>
        </div>
      </section>
    `;

    bindSettingsEvents(container);
  }

  function bindSettingsEvents(container) {
    const s = STATE.getState();

    document.getElementById("profileSettingsForm").onsubmit = e => {
      e.preventDefault();
      s.profile.name = document.getElementById("profName").value.trim() || "Curious Learner";
      s.profile.tag = document.getElementById("profTag").value.trim() || "Your EduBuddy profile";
      s.profile.focusArea = document.getElementById("profFocus").value.trim();
      s.profile.interests = document.getElementById("profInterests").value.split(",").map(x => x.trim()).filter(Boolean);
      s.profile.targetCareerId = document.getElementById("profCareer").value;
      STATE.save();
      global.GENX_APP.syncShellUI();
      if (global.GENX_API && global.GENX_API.isAuthenticated()) {
        global.GENX_API.updateProfile({
          name: s.profile.name,
          bio: s.profile.tag,
          course: s.profile.focusArea
        }).catch(() => {});
        global.GENX_API.setTargetCareerPath(s.profile.targetCareerId).catch(() => {});
      }
      toast("Profile saved");
      renderSettingsView(container);
    };

    container.querySelectorAll("[data-pick-theme]").forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.pickTheme);
        global.GENX_APP.applyTheme(idx);
        if (global.GENX_API && global.GENX_API.isAuthenticated()) {
          global.GENX_API.updateProfile({ theme: idx }).catch(() => {});
        }
        toast(`Theme switched to ${DATA.THEMES[idx].name}`);
        renderSettingsView(container);
      };
    });

    const openSignInBtn = document.getElementById("openSignInBtn");
    if (openSignInBtn && global.GENX_API) {
      openSignInBtn.onclick = () => global.GENX_API.openAuthModal("login");
    }

    const syncNowBtn = document.getElementById("syncNowBtn");
    if (syncNowBtn && global.GENX_API) {
      syncNowBtn.onclick = async () => {
        syncNowBtn.disabled = true;
        syncNowBtn.textContent = "Syncing...";
        const ok = await global.GENX_API.syncFromBackend();
        global.GENX_APP.syncShellUI();
        toast(ok ? "Synced with GENX Backend!" : "Could not reach backend");
        renderSettingsView(container);
      };
    }

    const signOutBtn = document.getElementById("signOutBtn");
    if (signOutBtn && global.GENX_API) {
      signOutBtn.onclick = () => {
        global.GENX_API.logout();
        sessionStorage.removeItem("genx_guest_mode");
        global.GENX_APP.syncShellUI();
        toast("Signed out");
        global.GENX_APP.navigate("login");
      };
    }

    const configApiUrlBtn = document.getElementById("configApiUrlBtn");
    if (configApiUrlBtn && global.GENX_API) {
      configApiUrlBtn.onclick = () => {
        global.GENX_UI.openModal(
          "Configure Backend API URL",
          `<form id="apiUrlForm">
             <div class="formrow">
               <label for="apiUrlInput">FastAPI Base URL</label>
               <input id="apiUrlInput" type="url" required value="${esc(global.GENX_API.getApiBase())}" placeholder="http://127.0.0.1:8000">
             </div>
             <button type="submit" class="primary">Save API URL</button>
           </form>`
        );
        document.getElementById("apiUrlForm").onsubmit = async e => {
          e.preventDefault();
          global.GENX_API.setApiBase(document.getElementById("apiUrlInput").value);
          const ok = await global.GENX_API.checkHealth();
          global.GENX_UI.closeModal();
          toast(ok ? "Backend reachable!" : "Saved URL (backend not reachable yet)");
          renderSettingsView(container);
        };
      };
    }

    document.getElementById("prefBreaks").onchange = e => {
      s.settings.breakReminders = e.target.checked;
      STATE.save();
      toast("Break reminder preference saved");
    };

    document.getElementById("prefSound").onchange = e => {
      s.settings.soundEffects = e.target.checked;
      STATE.save();
      if (e.target.checked) global.GENX_UI.playChime("soft");
      toast("Sound preference saved");
    };

    document.getElementById("prefMotion").onchange = e => {
      s.settings.reducedMotion = e.target.checked;
      STATE.save();
      global.GENX_APP.applyPreferences();
      toast("Motion preference updated");
    };

    document.getElementById("prefFontScale").onchange = e => {
      s.settings.fontScale = e.target.value;
      STATE.save();
      global.GENX_APP.applyPreferences();
      toast("Text scale updated");
    };

    document.getElementById("exportDataBtn").onclick = () => {
      const blob = new Blob([JSON.stringify(s, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `genx-local-backup-${STATE.todayISO(0)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast("Exported local JSON backup");
    };

    document.getElementById("resetDemoBtn").onclick = () => {
      confirmAction({
        title: "Reset all demo data?",
        message: "This will clear your locally saved tasks, goals, study packs, XP, and Living Garden progress back to the initial EduBuddy demo state.",
        confirmLabel: "Reset Everything",
        danger: true,
        onConfirm: () => {
          STATE.resetDemoData();
          global.GENX_APP.applyTheme(STATE.getState().settings.theme);
          global.GENX_APP.applyPreferences();
          global.GENX_APP.syncShellUI();
          toast("Demo data reset to defaults");
          renderSettingsView(container);
        }
      });
    };
  }

  global.GENX_GARDEN_PROFILE = {
    renderGardenView,
    renderSettingsView
  };
})(window);
