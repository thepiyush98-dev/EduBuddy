/* ==========================================================================
   GENX — UI HELPERS (Sanitization, Accessible Modals, Toasts, Sound Chime)
   ========================================================================== */

(function (global) {
  "use strict";

  let toastTimer = null;
  let lastFocusedEl = null;

  function esc(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function toast(msg, duration = 2600) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), duration);
  }

  function playChime(type = "soft") {
    const state = global.GENX_STATE.getState();
    if (!state.settings.soundEffects) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const notes = type === "milestone" ? [523.25, 659.25, 783.99] : [587.33, 783.99];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        gain.gain.setValueAtTime(0.001, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.06, now + i * 0.09 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.28);
      });
    } catch {
      // AudioContext blocked or unavailable; ignore gracefully
    }
  }

  function openModal(title, html, { large = false } = {}) {
    const overlay = document.getElementById("modalOverlay");
    const modal = overlay.querySelector(".modal");
    const titleEl = document.getElementById("modalTitle");
    const contentEl = document.getElementById("modalContent");
    if (!overlay || !modal || !titleEl || !contentEl) return;

    lastFocusedEl = document.activeElement;
    modal.classList.toggle("modal-lg", Boolean(large));
    titleEl.textContent = title;
    contentEl.innerHTML = html;
    overlay.classList.add("show");

    const closeBtn = document.getElementById("closeModal");
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    const overlay = document.getElementById("modalOverlay");
    if (!overlay) return;
    overlay.classList.remove("show");
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  function confirmAction({ title, message, confirmLabel = "Confirm", danger = false, onConfirm }) {
    openModal(
      title,
      `<p class="muted" style="margin-bottom:18px;line-height:1.6">${esc(message)}</p>
       <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap">
         <button type="button" class="ghost" id="confirmCancelBtn">Cancel</button>
         <button type="button" class="${danger ? "danger-btn" : "primary"}" id="confirmOkBtn">${esc(confirmLabel)}</button>
       </div>`
    );
    document.getElementById("confirmCancelBtn").onclick = closeModal;
    document.getElementById("confirmOkBtn").onclick = () => {
      closeModal();
      if (typeof onConfirm === "function") onConfirm();
    };
  }

  function notifyProgress(res, fallbackMsg) {
    if (!res) return;
    if (res.reason === "already-rewarded") {
      toast(`${fallbackMsg} (Daily XP already collected for this item)`);
      return;
    }
    if (res.awarded === 0) {
      toast(`${fallbackMsg} · Daily garden cap reached—rest well!`);
      return;
    }
    playChime(res.stageUp ? "milestone" : "soft");
    toast(`+${res.awarded} XP · ${fallbackMsg}`);
    if (global.GENX_GARDEN) {
      global.GENX_GARDEN.triggerWaterEffect(res.stageUp, res.newStage);
    }
  }

  function initModalEvents() {
    const closeBtn = document.getElementById("closeModal");
    const overlay = document.getElementById("modalOverlay");
    if (closeBtn) closeBtn.onclick = closeModal;
    if (overlay) {
      overlay.onclick = e => {
        if (e.target === overlay) closeModal();
      };
    }
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && overlay && overlay.classList.contains("show")) {
        closeModal();
      }
    });
  }

  global.GENX_UI = {
    esc,
    toast,
    playChime,
    openModal,
    closeModal,
    confirmAction,
    notifyProgress,
    initModalEvents
  };
})(window);
