/* ==========================================================================
   GENX — APPLICATION ROUTER, THEME ENGINE & SHELL CONTROLLER
   ========================================================================== */

(function (global) {
  "use strict";

  const DATA = global.GENX_DATA;
  const STATE = global.GENX_STATE;
  const { esc } = global.GENX_UI;

  let currentRoute = "home";

  const ROUTE_RENDERERS = {
    login: el => global.GENX_LOGIN.renderLogin(el),
    home: el => global.GENX_HOME.renderHome(el),
    study: el => global.GENX_STUDY.renderStudy(el),
    growth: el => global.GENX_GROWTH.renderGrowth(el),
    discover: el => global.GENX_DISCOVER.renderDiscover(el),
    career: el => global.GENX_CAREER.renderCareer(el),
    mentor: el => global.GENX_MENTOR.renderMentor(el),
    garden: el => global.GENX_GARDEN_PROFILE.renderGardenView(el),
    settings: el => global.GENX_GARDEN_PROFILE.renderSettingsView(el)
  };

  function applyTheme(index) {
    const s = STATE.getState();
    const idx = Math.max(0, Math.min(DATA.THEMES.length - 1, Number(index) || 0));
    const t = DATA.THEMES[idx];
    const v = t.vars;
    const root = document.documentElement.style;
    document.documentElement.dataset.theme = String(idx);

    root.setProperty("--bg", v.bg);
    root.setProperty("--surface", v.surface);
    root.setProperty("--surface2", v.surface2);
    root.setProperty("--ink", v.ink);
    root.setProperty("--muted", v.muted);
    root.setProperty("--line", v.line);
    root.setProperty("--green", v.green);
    root.setProperty("--deep", v.deep);
    root.setProperty("--brown", v.brown);
    root.setProperty("--lav", v.lav);
    root.setProperty("--hero-bg", v.heroBg);
    root.setProperty("--hero-ink", v.heroInk);
    root.setProperty("--hero-muted", v.heroMuted);
    root.setProperty("--hero-btn-bg", v.heroBtnBg);
    root.setProperty("--hero-btn-ink", v.heroBtnInk);
    root.setProperty("--accent-ink", v.accentInk || "#FFFFFF");
    root.setProperty("--soft-green", v.softGreen);
    root.setProperty("--soft-lav", v.softLav);
    root.setProperty("--soft-warm", v.softWarm);
    root.setProperty("--neu-hi", v.neuHi);
    root.setProperty("--neu-lo", v.neuLo);
    root.setProperty("--glass-bg", v.glassBg);

    document.querySelectorAll("[data-theme-mascot]").forEach(img => {
      img.src = t.mascot;
      img.alt = t.mascotAlt || "Pixel companion";
    });

    s.settings.theme = idx;
    STATE.save();
  }

  function applyPreferences() {
    const s = STATE.getState();
    document.documentElement.setAttribute("data-reduced-motion", s.settings.reducedMotion ? "true" : "false");
    document.documentElement.setAttribute("data-font-scale", s.settings.fontScale || "default");
  }

  function syncShellUI() {
    const s = STATE.getState();
    const initials = (s.profile.name || "C")
      .split(/\s+/)
      .map(w => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

    const xpEl = document.getElementById("topbarXp");
    const avatarEl = document.getElementById("avatarBtn");
    const gardenBadgeEl = document.getElementById("topbarGardenStage");
    const authBtn = document.getElementById("authStatusBtn");
    const info = STATE.getGardenStageInfo(s.garden.xp);

    if (xpEl) xpEl.textContent = `${s.xp} XP`;
    if (avatarEl) avatarEl.textContent = initials || "G";
    if (gardenBadgeEl) gardenBadgeEl.textContent = info.current.badge;
    if (authBtn && global.GENX_API) {
      if (global.GENX_API.isAuthenticated()) {
        const first = (s.profile.name || "Synced").split(/\s+/)[0];
        authBtn.textContent = `☁ ${first}`;
        authBtn.classList.remove("secondary");
        authBtn.classList.add("ghost");
        authBtn.title = "Connected to GENX Backend · Click to view Account Settings";
      } else {
        authBtn.textContent = "Sign In";
        authBtn.classList.remove("ghost");
        authBtn.classList.add("secondary");
        authBtn.title = "Sign in to connect FastAPI + Gemini AI + MongoDB";
      }
    }
  }

  function navigate(route) {
    const target = ROUTE_RENDERERS[route] ? route : "home";
    currentRoute = target;
    document.body.setAttribute("data-route", target);

    document.querySelectorAll(".pageview").forEach(sec => {
      sec.classList.toggle("active", sec.id === `view-${target}`);
    });

    document.querySelectorAll("[data-route-btn]").forEach(btn => {
      const isMatch = btn.dataset.routeBtn === target;
      btn.classList.toggle("active", isMatch);
      if (isMatch) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });

    const targetEl = document.getElementById(`view-${target}`);
    if (targetEl && ROUTE_RENDERERS[target]) {
      ROUTE_RENDERERS[target](targetEl);
    }

    // Close quick mentor popover on navigation
    const pop = document.getElementById("floatingMentorPopover");
    if (pop) pop.classList.remove("open");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function initFloatingMentor() {
    const btn = document.getElementById("floatingMentorBtn");
    const pop = document.getElementById("floatingMentorPopover");
    if (!btn || !pop) return;

    btn.onclick = () => {
      pop.classList.toggle("open");
    };

    pop.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <span class="eyebrow">QUICK AI MENTOR (DEMO)</span>
        <button type="button" class="close" style="width:28px;height:28px;font-size:15px" id="closeQuickMentor">×</button>
      </div>
      <p class="muted" style="font-size:0.82rem;margin-bottom:10px">Ask for a calm next step across your study, tasks, or career goals.</p>
      <div class="chip-row" style="margin-bottom:10px">
        ${global.GENX_MENTOR.SUGGESTED_PROMPTS.slice(0, 3).map(p => `
          <button type="button" class="chip" data-quick-ask="${esc(p)}">${esc(p)}</button>
        `).join("")}
      </div>
      <button type="button" class="primary" style="width:100%" id="openFullMentorBtn">Open Full Mentor Chat →</button>
    `;

    document.getElementById("closeQuickMentor").onclick = () => pop.classList.remove("open");
    document.getElementById("openFullMentorBtn").onclick = () => navigate("mentor");
    pop.querySelectorAll("[data-quick-ask]").forEach(b => {
      b.onclick = () => {
        pop.classList.remove("open");
        global.GENX_MENTOR.askAndNavigate(b.dataset.quickAsk);
      };
    });
  }

  function init() {
    global.GENX_UI.initModalEvents();

    const s = STATE.getState();
    applyTheme(s.settings.theme);
    applyPreferences();
    syncShellUI();
    STATE.subscribe(syncShellUI);

    document.querySelectorAll("[data-route-btn]").forEach(btn => {
      btn.onclick = () => navigate(btn.dataset.routeBtn);
    });

    const brand = document.getElementById("brandHome");
    if (brand) brand.onclick = () => navigate("home");

    const settingsBtn = document.getElementById("settingsBtn");
    if (settingsBtn) settingsBtn.onclick = () => navigate("settings");

    const avatarBtn = document.getElementById("avatarBtn");
    if (avatarBtn) avatarBtn.onclick = () => navigate("settings");

    const authStatusBtn = document.getElementById("authStatusBtn");
    if (authStatusBtn && global.GENX_API) {
      authStatusBtn.onclick = () => {
        if (global.GENX_API.isAuthenticated()) {
          navigate("settings");
        } else {
          global.GENX_API.openAuthModal("login");
        }
      };
    }

    initFloatingMentor();
    const shouldShowLogin =
      global.GENX_API &&
      !global.GENX_API.isAuthenticated() &&
      sessionStorage.getItem("genx_guest_mode") !== "1";

    navigate(shouldShowLogin ? "login" : "home");

    if (global.GENX_API) {
      global.GENX_API.checkHealth().then(ok => {
        if (ok && global.GENX_API.isAuthenticated()) {
          global.GENX_API.syncFromBackend().then(synced => {
            if (synced) {
              applyTheme(STATE.getState().settings.theme);
              syncShellUI();
              if (currentRoute !== "login") navigate(currentRoute);
            }
          });
        } else {
          syncShellUI();
        }
      });
    }
  }

  global.GENX_APP = {
    navigate,
    applyTheme,
    applyPreferences,
    syncShellUI,
    getCurrentRoute: () => currentRoute
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
