/* ==========================================================================
   GENX — SPLIT-CARD AUTHENTICATION PAGE (SIGN IN & CREATE ACCOUNT)
   Matches EduBuddy / GENX visual design and integrates directly with FastAPI JWT.
   ========================================================================== */

(function (global) {
  "use strict";

  const { esc, toast } = global.GENX_UI;
  const DATA = global.GENX_DATA;
  const STATE = global.GENX_STATE;

  let authMode = "login"; // "login" | "register"

  function renderLogin(container) {
    const s = STATE.getState();
    const themeIdx = Number(s.settings.theme) || 0;
    const activeTheme = DATA.THEMES[themeIdx] || DATA.THEMES[0];
    const isReg = authMode === "register";

    container.innerHTML = `
      <div class="login-stage">
        <div class="login-card">
          <!-- Left Form Pane -->
          <div class="login-left">
            <div class="login-eyebrow">EDUBUDDY ACCOUNT</div>
            <h1 class="login-title">${isReg ? "Create account" : "Sign in"}</h1>
            <p class="login-sub">
              ${isReg
                ? "Start your connected learning, growth, and career journey."
                : "Pick up right where your growth journey paused."}
            </p>

            <form id="splitLoginForm">
              ${isReg ? `
                <div class="login-field">
                  <div class="login-label-row">
                    <label for="loginNameInput">Full name</label>
                  </div>
                  <input class="login-input" id="loginNameInput" type="text" required minlength="2" maxlength="100" placeholder="e.g. Piyush Maurya">
                </div>
              ` : ""}

              <div class="login-field">
                <div class="login-label-row">
                  <label for="loginEmailInput">Email address</label>
                </div>
                <input class="login-input" id="loginEmailInput" type="email" required placeholder="you@example.com">
              </div>

              <div class="login-field">
                <div class="login-label-row">
                  <label for="loginPasswordInput">Password</label>
                  <span class="login-hint">Your details stay private</span>
                </div>
                <input class="login-input" id="loginPasswordInput" type="password" required ${isReg ? 'minlength="8"' : ""} placeholder="${isReg ? "Create a password (min 8 chars)" : "Enter your password"}">
              </div>

              <button type="submit" class="login-submit-btn" id="loginSubmitBtn">
                ${isReg ? "Create account →" : "Log in →"}
              </button>

              <div class="login-error" id="loginErrorMsg" style="display:none"></div>
            </form>

            <div class="login-switch-row">
              <div>
                <span>${isReg ? "Already have an account?" : "New to EduBuddy?"}</span>
                <button type="button" class="login-link-btn" id="toggleAuthModeBtn">
                  ${isReg ? "Sign in" : "Create account"}
                </button>
              </div>
              <button type="button" class="login-link-btn" id="guestDemoBtn" title="Explore offline demo without signing in">
                Continue as Guest →
              </button>
            </div>

            <div class="login-divider">MADE FOR YOUR GROWTH</div>
            <p class="login-footnote">
              Connected to GENX Backend · Your study packs, tasks, and mentor stay synced.
            </p>
          </div>

          <!-- Right Botanical Hero Pane -->
          <div class="login-right">
            <div>
              <img class="login-cap" src="assets/edubuddy-cap.png" alt="EduBuddy graduation cap">
              <div class="login-right-eyebrow">YOUR NEXT CHAPTER STARTS HERE</div>
              <h2 class="login-hero-heading">
                ${isReg ? "Build<br>your<br><span class=\"login-accent\">momentum.</span>" : "Welcome<br>back,<br><span class=\"login-accent\">learner.</span>"}
              </h2>
              <p class="login-right-sub">
                A calmer space to study, grow, and explore what you can become.
              </p>
            </div>

            <div class="login-mascot-stage" aria-hidden="true">
              <span class="login-sparkle s1">✦</span>
              <span class="login-sparkle s2">✧</span>
              <span class="login-sparkle s3">✿</span>
              <img data-theme-mascot src="${esc(activeTheme.mascot)}" alt="${esc(activeTheme.mascotAlt || "EduBuddy companion")}">
            </div>

            <div class="login-right-foot">
              <span>✦</span>
              <span>Your progress grows one small step at a time.</span>
            </div>
          </div>
        </div>
      </div>
    `;

    bindLoginEvents(container);
  }

  function bindLoginEvents(container) {
    const form = document.getElementById("splitLoginForm");
    const errBox = document.getElementById("loginErrorMsg");
    const submitBtn = document.getElementById("loginSubmitBtn");
    const toggleBtn = document.getElementById("toggleAuthModeBtn");
    const guestBtn = document.getElementById("guestDemoBtn");

    toggleBtn.onclick = () => {
      authMode = authMode === "login" ? "register" : "login";
      renderLogin(container);
    };

    guestBtn.onclick = () => {
      sessionStorage.setItem("genx_guest_mode", "1");
      global.GENX_APP.navigate("home");
      toast("Entered Guest Demo Mode");
    };

    form.onsubmit = async e => {
      e.preventDefault();
      errBox.style.display = "none";
      const isReg = authMode === "register";
      submitBtn.disabled = true;
      submitBtn.textContent = isReg ? "Creating account..." : "Signing in...";

      try {
        const email = document.getElementById("loginEmailInput").value.trim();
        const password = document.getElementById("loginPasswordInput").value;
        const API = global.GENX_API;

        if (isReg) {
          const name = document.getElementById("loginNameInput").value.trim();
          await API.register({ name, email, password });
        }
        await API.login({ email, password });
        sessionStorage.removeItem("genx_guest_mode");
        await API.syncFromBackend();

        global.GENX_APP.applyTheme(global.GENX_STATE.getState().settings.theme);
        global.GENX_APP.syncShellUI();
        global.GENX_APP.navigate("home");
        toast("Welcome back to EduBuddy!");
      } catch (err) {
        errBox.textContent = err.message || "Unable to sign in. Please check your credentials.";
        errBox.style.display = "block";
        submitBtn.disabled = false;
        submitBtn.textContent = isReg ? "Create account →" : "Log in →";
      }
    };
  }

  function setMode(mode) {
    authMode = mode === "register" ? "register" : "login";
  }

  global.GENX_LOGIN = {
    renderLogin,
    setMode
  };
})(window);
