/* ==========================================================================
   GENX — 6-STAGE PIXEL LIVING GARDEN ENGINE
   Stages: 0 Seed → 1 Sprout → 2 Young → 3 Growing → 4 Mature → 5 Blooming
   ========================================================================== */

(function (global) {
  "use strict";

  /**
   * Renders crisp pixel-art SVG for stages 0..5 using theme CSS variables.
   */
  function renderPlantSVG(stage) {
    const s = Math.max(0, Math.min(5, Number(stage) || 0));

    // Common Pot + Soil base (pixel grid 32x32 scaled cleanly)
    const potAndSoil = `
      <!-- Soil & Rim -->
      <rect x="10" y="22" width="12" height="2" fill="var(--deep)" opacity="0.85"/>
      <rect x="9" y="23" width="14" height="2" fill="var(--brown)"/>
      <rect x="9" y="23" width="14" height="1" fill="var(--lav)" opacity="0.55"/>
      <!-- Pot Body -->
      <rect x="10" y="25" width="12" height="2" fill="var(--brown)"/>
      <rect x="11" y="27" width="10" height="3" fill="var(--brown)" opacity="0.92"/>
      <rect x="12" y="26" width="2" height="3" fill="var(--surface2)" opacity="0.25"/>
      <!-- Pebbles -->
      <rect x="11" y="22" width="1" height="1" fill="var(--muted)" opacity="0.7"/>
      <rect x="19" y="22" width="2" height="1" fill="var(--muted)" opacity="0.6"/>
    `;

    let flora = "";

    if (s === 0) {
      // Stage 0: Seed
      flora = `
        <rect x="15" y="20" width="2" height="2" fill="var(--brown)"/>
        <rect x="14" y="21" width="4" height="1" fill="var(--brown)"/>
        <rect x="15" y="20" width="1" height="1" fill="var(--surface2)" opacity="0.7"/>
        <rect x="15" y="17" width="1" height="1" fill="var(--lav)" opacity="0.7"/>
      `;
    } else if (s === 1) {
      // Stage 1: Sprout
      flora = `
        <rect x="15" y="17" width="2" height="5" fill="var(--green)"/>
        <rect x="13" y="16" width="2" height="2" fill="var(--green)"/>
        <rect x="12" y="16" width="1" height="1" fill="var(--deep)" opacity="0.35"/>
        <rect x="17" y="15" width="2" height="2" fill="var(--green)"/>
        <rect x="19" y="15" width="1" height="1" fill="var(--lav)" opacity="0.8"/>
      `;
    } else if (s === 2) {
      // Stage 2: Young Plant
      flora = `
        <rect x="15" y="14" width="2" height="8" fill="var(--green)"/>
        <!-- Left lower leaf -->
        <rect x="11" y="17" width="4" height="2" fill="var(--green)"/>
        <rect x="10" y="17" width="2" height="1" fill="var(--deep)" opacity="0.4"/>
        <!-- Right mid leaf -->
        <rect x="17" y="15" width="4" height="2" fill="var(--green)"/>
        <rect x="20" y="15" width="2" height="1" fill="var(--lav)" opacity="0.7"/>
        <!-- Top shoot -->
        <rect x="14" y="12" width="4" height="2" fill="var(--green)"/>
        <rect x="15" y="11" width="2" height="1" fill="var(--lav)"/>
      `;
    } else if (s === 3) {
      // Stage 3: Growing Plant
      flora = `
        <rect x="15" y="11" width="2" height="11" fill="var(--deep)" opacity="0.8"/>
        <rect x="15" y="10" width="2" height="8" fill="var(--green)"/>
        <!-- Left branch & leaves -->
        <rect x="10" y="16" width="5" height="2" fill="var(--green)"/>
        <rect x="9" y="15" width="3" height="2" fill="var(--green)"/>
        <rect x="11" y="11" width="4" height="2" fill="var(--green)"/>
        <rect x="10" y="10" width="2" height="2" fill="var(--lav)" opacity="0.85"/>
        <!-- Right branch & leaves -->
        <rect x="17" y="14" width="5" height="2" fill="var(--green)"/>
        <rect x="20" y="13" width="3" height="2" fill="var(--green)"/>
        <rect x="17" y="10" width="4" height="2" fill="var(--green)"/>
        <!-- Bud -->
        <rect x="15" y="8" width="2" height="2" fill="var(--lav)"/>
      `;
    } else if (s === 4) {
      // Stage 4: Mature Plant
      flora = `
        <!-- Trunk & branches -->
        <rect x="15" y="13" width="2" height="9" fill="var(--brown)"/>
        <rect x="13" y="14" width="2" height="1" fill="var(--brown)"/>
        <rect x="17" y="12" width="2" height="1" fill="var(--brown)"/>
        <!-- Lush canopy -->
        <rect x="9" y="11" width="14" height="4" fill="var(--green)"/>
        <rect x="11" y="8" width="10" height="4" fill="var(--green)"/>
        <rect x="13" y="6" width="6" height="3" fill="var(--deep)" opacity="0.55"/>
        <rect x="8" y="13" width="3" height="2" fill="var(--green)"/>
        <rect x="21" y="12" width="3" height="2" fill="var(--green)"/>
        <!-- Blossoms -->
        <rect x="11" y="9" width="2" height="2" fill="var(--lav)"/>
        <rect x="19" y="10" width="2" height="2" fill="var(--lav)"/>
        <rect x="15" y="6" width="2" height="2" fill="var(--surface2)"/>
        <!-- Firefly -->
        <rect x="6" y="7" width="1" height="1" fill="var(--lav)"/>
        <rect x="25" y="8" width="1" height="1" fill="var(--green)"/>
      `;
    } else {
      // Stage 5: Blooming Plant
      flora = `
        <!-- Trunk & sturdy stems -->
        <rect x="15" y="13" width="2" height="9" fill="var(--brown)"/>
        <rect x="12" y="14" width="3" height="1" fill="var(--brown)"/>
        <rect x="17" y="13" width="3" height="1" fill="var(--brown)"/>
        <!-- Rich botanical foliage -->
        <rect x="8" y="11" width="16" height="4" fill="var(--green)"/>
        <rect x="10" y="8" width="12" height="4" fill="var(--green)"/>
        <rect x="12" y="6" width="8" height="3" fill="var(--green)"/>
        <rect x="7" y="13" width="3" height="2" fill="var(--deep)" opacity="0.5"/>
        <rect x="22" y="12" width="3" height="2" fill="var(--deep)" opacity="0.5"/>
        <!-- Radiant Pixel Flowers -->
        <g>
          <rect x="10" y="7" width="3" height="3" fill="var(--lav)"/>
          <rect x="11" y="8" width="1" height="1" fill="var(--surface2)"/>
          <rect x="19" y="7" width="3" height="3" fill="var(--lav)"/>
          <rect x="20" y="8" width="1" height="1" fill="var(--surface2)"/>
          <rect x="14" y="4" width="4" height="3" fill="var(--surface2)"/>
          <rect x="15" y="5" width="2" height="1" fill="var(--brown)"/>
          <rect x="8" y="12" width="2" height="2" fill="var(--lav)"/>
          <rect x="22" y="11" width="2" height="2" fill="var(--lav)"/>
        </g>
        <!-- Pixel Butterfly & Sparkles -->
        <rect x="5" y="5" width="1" height="1" fill="var(--lav)"/>
        <rect x="6" y="6" width="1" height="1" fill="var(--brown)"/>
        <rect x="7" y="5" width="1" height="1" fill="var(--lav)"/>
        <rect x="25" y="4" width="1" height="1" fill="var(--green)"/>
        <rect x="26" y="9" width="1" height="1" fill="var(--lav)"/>
      `;
    }

    return `
      <svg class="garden-svg" viewBox="0 0 32 32" shape-rendering="crispEdges" role="img" aria-label="Living Garden Stage ${s}">
        ${flora}
        ${potAndSoil}
      </svg>
    `;
  }

  function triggerWaterEffect(stageUp, newStage) {
    document.querySelectorAll(".garden-stage-box").forEach(box => {
      box.classList.remove("watered");
      void box.offsetWidth;
      box.classList.add("watered");

      let particleLayer = box.querySelector(".garden-particles");
      if (!particleLayer) {
        particleLayer = document.createElement("div");
        particleLayer.className = "garden-particles";
        box.appendChild(particleLayer);
      }
      particleLayer.innerHTML = "";
      const count = stageUp ? 14 : 6;
      for (let i = 0; i < count; i++) {
        const p = document.createElement("span");
        p.className = "garden-particle";
        p.style.left = `${30 + Math.random() * 40}%`;
        p.style.top = `${35 + Math.random() * 30}%`;
        p.style.background = i % 2 === 0 ? "var(--green)" : "var(--lav)";
        p.style.setProperty("--dx", `${Math.round((Math.random() - 0.5) * 70)}px`);
        p.style.setProperty("--dy", `${Math.round(-25 - Math.random() * 45)}px`);
        particleLayer.appendChild(p);
      }
    });

    if (stageUp && newStage) {
      setTimeout(() => {
        global.GENX_UI.openModal(
          "Garden Milestone Unlocked!",
          `<div style="text-align:center;padding:8px 0">
             <div class="badge-brutal" style="margin-bottom:14px">${newStage.badge} STAGE ${newStage.stage + 1} · ${newStage.name.toUpperCase()}</div>
             <div class="garden-stage-box large" style="max-width:220px;height:190px;margin-bottom:14px">${renderPlantSVG(newStage.stage)}</div>
             <h3 style="margin-bottom:6px">Your Living Garden evolved to ${newStage.name}!</h3>
             <p class="muted" style="margin-bottom:18px">${global.GENX_UI.esc(newStage.desc)}</p>
             <button class="primary" id="gardenCelebrateDone">Keep Growing 🌱</button>
           </div>`
        );
        document.getElementById("gardenCelebrateDone").onclick = global.GENX_UI.closeModal;
      }, 350);
    }
  }

  global.GENX_GARDEN = {
    renderPlantSVG,
    triggerWaterEffect
  };
})(window);
