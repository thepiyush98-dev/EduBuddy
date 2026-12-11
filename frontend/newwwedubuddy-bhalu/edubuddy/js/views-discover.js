/* ==========================================================================
   GENX — PILLAR 3: DISCOVER (Interests, Hobbies, Clubs, Mini-Challenges)
   Includes Interactive Curiosity Quiz, Flashcards, and Brain Break Puzzle.
   ========================================================================== */

(function (global) {
  "use strict";

  const { esc, openModal, closeModal, notifyProgress, toast } = global.GENX_UI;
  const STATE = global.GENX_STATE;
  const DATA = global.GENX_DATA;

  let activeCat = "All";
  let searchQuery = "";
  let savedOnly = false;

  const CATEGORIES = ["All", "Creative Arts", "Science & Tech", "Sports & Outdoors", "Clubs & Communities", "Competitions & Events"];

  function renderDiscover(container) {
    const s = STATE.getState();

    const filtered = DATA.DISCOVER_ITEMS.filter(item => {
      if (activeCat !== "All" && item.category !== activeCat) return false;
      if (savedOnly && !s.discover.bookmarkedIds.includes(item.id)) return false;
      if (searchQuery) {
        const hay = `${item.title} ${item.category} ${item.desc} ${item.type}`.toLowerCase();
        if (!hay.includes(searchQuery.toLowerCase())) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">PILLAR 3 · INTERESTS & HOBBIES</div>
          <h1>Discover Beyond the Textbook</h1>
          <p>Explore creative hobbies, clubs, sample student challenges, and playful brain breaks at your own pace.</p>
        </div>
        <div class="head-actions">
          <button type="button" class="secondary" id="aiDiscoverBtn">✨ AI Interest Finder</button>
          <span class="tag">${s.discover.exploredIds.length} explored · ${s.discover.bookmarkedIds.length} saved</span>
        </div>
      </div>

      <!-- Interactive Play & Curiosity Row -->
      <div class="bento-3" style="margin-bottom:20px">
        <article class="card warm interactive" style="cursor:pointer" id="discWeeklyQuizCard">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <span class="badge-brutal">CHALLENGE</span>
            <span class="muted" style="font-size:0.78rem">5 Questions</span>
          </div>
          <h3 style="font-size:1.05rem;margin-bottom:5px">Curiosity Quiz ✨</h3>
          <p class="muted" style="font-size:0.84rem;margin-bottom:12px">Quick real-world trivia across astronomy, biology, earth science & code.</p>
          <button type="button" class="primary" style="width:100%">Take Weekly Quiz →</button>
        </article>

        <article class="card interactive" style="cursor:pointer" id="discFlashcardsCard">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <span class="badge-brutal lav">FLASHCARDS</span>
            <span class="muted" style="font-size:0.78rem">Flip Deck</span>
          </div>
          <h3 style="font-size:1.05rem;margin-bottom:5px">Essential Concept Deck 🪄</h3>
          <p class="muted" style="font-size:0.84rem;margin-bottom:12px">Tap-to-reveal flashcards for bite-sized curiosity bursts.</p>
          <button type="button" class="secondary" style="width:100%">Flip Cards →</button>
        </article>

        <article class="card interactive" style="cursor:pointer" id="discBrainBreakCard">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <span class="badge-brutal warm">MINI-PUZZLE</span>
            <span class="muted" style="font-size:0.78rem">2 min</span>
          </div>
          <h3 style="font-size:1.05rem;margin-bottom:5px">Botanical Memory Match ♟️</h3>
          <p class="muted" style="font-size:0.84rem;margin-bottom:12px">A tactile pixel-pair memory game to refresh your mind between sessions.</p>
          <button type="button" class="secondary" style="width:100%">Play Brain Break →</button>
        </article>
      </div>

      <!-- Search & Category Filters -->
      <section class="card" style="margin-bottom:18px">
        <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:12px">
          <input class="input" id="discoverSearch" style="max-width:340px" placeholder="Search hobbies, clubs, competitions..." value="${esc(searchQuery)}">
          <div style="display:flex;gap:8px;align-items:center">
            <button type="button" class="chip ${savedOnly ? "active" : ""}" id="discoverSavedToggle">★ Saved Only (${s.discover.bookmarkedIds.length})</button>
            <span class="tag">Sample Directory · Illustrative Events</span>
          </div>
        </div>
        <div class="chip-row">
          ${CATEGORIES.map(c => `
            <button type="button" class="chip ${activeCat === c ? "active" : ""}" data-disc-cat="${esc(c)}">${esc(c)}</button>
          `).join("")}
        </div>
      </section>

      <!-- Interest Cards Grid -->
      <div class="grid3">
        ${filtered.length ? filtered.map(item => {
          const isSaved = s.discover.bookmarkedIds.includes(item.id);
          const isExplored = s.discover.exploredIds.includes(item.id);
          return `
            <article class="card interactive" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:10px">
                  <div style="width:48px;height:48px;border-radius:14px;background:var(--soft-lav);display:grid;place-items:center;font-size:24px">${item.icon}</div>
                  <div style="display:flex;gap:6px;align-items:center">
                    <span class="tag">${esc(item.type)}</span>
                    <button type="button" class="iconbtn" style="width:34px;height:34px;font-size:15px" data-bookmark-disc="${item.id}" aria-label="${isSaved ? "Remove bookmark" : "Bookmark interest"}" title="${isSaved ? "Saved" : "Save"}">
                      ${isSaved ? "★" : "☆"}
                    </button>
                  </div>
                </div>
                <h3 style="font-size:1.03rem;margin-bottom:4px">${esc(item.title)}</h3>
                <div class="muted" style="font-size:0.78rem;margin-bottom:8px">${esc(item.category)} · ${esc(item.time)} · ${esc(item.level)}</div>
                <p class="muted" style="font-size:0.85rem;line-height:1.55">${esc(item.desc)}</p>
              </div>
              <div style="display:flex;gap:8px;align-items:center;padding-top:8px;border-top:1px solid var(--line)">
                <button type="button" class="secondary" style="flex:1" data-open-disc="${item.id}">Explore Details</button>
                <button type="button" class="chip ${isExplored ? "active" : ""}" data-explore-disc="${item.id}">
                  ${isExplored ? "✓ Explored" : "Try (+10 XP)"}
                </button>
              </div>
            </article>
          `;
        }).join("") : `
          <div class="empty-box" style="grid-column:1/-1">
            <h3 style="margin-bottom:6px">No matching interests found</h3>
            <p class="muted" style="margin-bottom:12px">Try clearing your search or switching back to All categories.</p>
            <button class="secondary" id="resetDiscFilters">Reset Filters</button>
          </div>
        `}
      </div>

      <!-- Community Pick (preserved & anti-exploit rated) -->
      <div class="section-head"><h2>Community Learning Pick</h2><span class="tag">Sample Resource</span></div>
      <article class="card" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
        <div style="width:58px;height:54px;border-radius:14px;background:var(--surface2);display:grid;place-items:center;font-size:24px">🌍</div>
        <div style="flex:1;min-width:200px">
          <b style="display:block;font-size:0.98rem">Why do planets orbit the Sun? & Earth Climate Basics</b>
          <span class="muted" style="font-size:0.82rem">Curated demo learning shelf · Beginner friendly</span>
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          <span style="font-weight:800;color:var(--brown)">★ 4.9</span>
          <button type="button" class="chip ${s.discover.ratedIds.includes("planet-pick") ? "active" : ""}" id="discRatePickBtn">
            ${s.discover.ratedIds.includes("planet-pick") ? "♥ Appreciated" : "♡ Appreciate (+2 XP)"}
          </button>
        </div>
      </article>
    `;

    bindDiscoverEvents(container);
  }

  function bindDiscoverEvents(container) {
    const s = STATE.getState();

    document.getElementById("discWeeklyQuizCard").onclick = openCuriosityQuiz;
    document.getElementById("discFlashcardsCard").onclick = openFlashcardsModal;
    document.getElementById("discBrainBreakCard").onclick = openBrainBreakModal;

    const searchEl = document.getElementById("discoverSearch");
    if (searchEl) {
      searchEl.oninput = e => {
        searchQuery = e.target.value;
        renderDiscover(container);
        // Restore focus and cursor
        const nextSearch = document.getElementById("discoverSearch");
        if (nextSearch) {
          nextSearch.focus();
          nextSearch.setSelectionRange(searchQuery.length, searchQuery.length);
        }
      };
    }

    document.getElementById("discoverSavedToggle").onclick = () => {
      savedOnly = !savedOnly;
      renderDiscover(container);
    };

    container.querySelectorAll("[data-disc-cat]").forEach(btn => {
      btn.onclick = () => {
        activeCat = btn.dataset.discCat;
        renderDiscover(container);
      };
    });

    const resetBtn = document.getElementById("resetDiscFilters");
    if (resetBtn) {
      resetBtn.onclick = () => {
        activeCat = "All";
        searchQuery = "";
        savedOnly = false;
        renderDiscover(container);
      };
    }

    const aiDiscBtn = document.getElementById("aiDiscoverBtn");
    if (aiDiscBtn) {
      aiDiscBtn.onclick = () => {
        if (!global.GENX_API || !global.GENX_API.isAuthenticated()) {
          global.GENX_API?.openAuthModal("login");
          return;
        }
        openModal(
          "✨ AI Interest & Hobby Discovery",
          `<form id="aiDiscoverForm">
             <div class="formrow">
               <label for="adInterests">Your Current Interests (comma-separated)</label>
               <input id="adInterests" value="${esc((s.profile.interests || []).join(", "))}" placeholder="e.g. coding, sketching, music">
             </div>
             <div class="grid2">
               <div class="formrow">
                 <label for="adCat">Preferred Category</label>
                 <select id="adCat">
                   <option value="any">Any</option>
                   <option value="creative">Creative</option>
                   <option value="technical">Technical</option>
                   <option value="cultural">Cultural</option>
                   <option value="community">Community</option>
                   <option value="wellness">Wellness</option>
                 </select>
               </div>
               <div class="formrow">
                 <label for="adHours">Weekly Free Hours</label>
                 <input id="adHours" type="number" step="0.5" min="0.5" max="30" value="3">
               </div>
             </div>
             <button type="submit" class="primary" id="adSubmitBtn">Discover Ideas →</button>
           </form>
           <div id="adResultBox" style="margin-top:14px"></div>`,
          { large: true }
        );
        document.getElementById("aiDiscoverForm").onsubmit = async ev => {
          ev.preventDefault();
          const btn = document.getElementById("adSubmitBtn");
          const out = document.getElementById("adResultBox");
          btn.disabled = true;
          btn.textContent = "Discovering...";
          try {
            const current_interests = document.getElementById("adInterests").value.split(",").map(x => x.trim()).filter(Boolean);
            const res = await global.GENX_API.discoverInterests({
              current_interests,
              preferred_category: document.getElementById("adCat").value,
              weekly_free_hours: Number(document.getElementById("adHours").value) || 3
            });
            out.innerHTML = `<div class="stack" style="gap:10px">${(res.suggestions || []).map(item => `
              <div class="card" style="padding:12px 14px;background:var(--bg)">
                <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px">
                  <b>${esc(item.title)}</b>
                  <span class="tag green">${esc(item.category)} · ${esc(item.item_type)}</span>
                </div>
                <p style="font-size:0.85rem;margin-bottom:6px">${esc(item.why_it_fits)}</p>
                <div class="muted" style="font-size:0.8rem">First step: ${esc(item.first_step)}</div>
              </div>
            `).join("")}</div>`;
          } catch (err) {
            out.innerHTML = `<p style="color:var(--danger)">${esc(err.message)}</p>`;
          } finally {
            btn.disabled = false;
            btn.textContent = "Discover Ideas →";
          }
        };
      };
    }

    container.querySelectorAll("[data-bookmark-disc]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.bookmarkDisc;
        const item = DATA.DISCOVER_ITEMS.find(d => d.id === id);
        const idx = s.discover.bookmarkedIds.indexOf(id);
        if (idx >= 0) {
          s.discover.bookmarkedIds.splice(idx, 1);
          if (global.GENX_API && global.GENX_API.isAuthenticated()) {
            global.GENX_API.removeSavedInterest(id).catch(() => {});
          }
          toast("Removed from saved interests");
        } else {
          s.discover.bookmarkedIds.push(id);
          if (global.GENX_API && global.GENX_API.isAuthenticated() && item) {
            global.GENX_API.bookmarkInterest({
              item_id: id,
              title: item.title,
              category: item.category,
              item_type: "hobby"
            }).catch(() => {});
          }
          toast("Interest saved to your bookmarks ★");
        }
        STATE.save();
        renderDiscover(container);
      };
    });

    container.querySelectorAll("[data-explore-disc]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.exploreDisc;
        const item = DATA.DISCOVER_ITEMS.find(d => d.id === id);
        if (!item) return;
        if (!s.discover.exploredIds.includes(id)) {
          s.discover.exploredIds.push(id);
          const res = STATE.awardProgress({
            amount: 10,
            pillar: "interests",
            label: `Explored interest: ${item.title}`,
            dedupeKey: `disc-${id}`,
            maxPerDay: 1
          });
          notifyProgress(res, `Explored ${item.title}`);
        } else {
          toast(`You already explored ${item.title}`);
        }
        renderDiscover(container);
      };
    });

    container.querySelectorAll("[data-open-disc]").forEach(btn => {
      btn.onclick = () => {
        const item = DATA.DISCOVER_ITEMS.find(d => d.id === btn.dataset.openDisc);
        if (!item) return;
        openModal(
          `${item.icon} ${item.title}`,
          `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
             <span class="tag green">${esc(item.category)}</span>
             <span class="tag">${esc(item.type)}</span>
             <span class="tag">${esc(item.time)}</span>
           </div>
           <p style="line-height:1.6;margin-bottom:14px">${esc(item.desc)}</p>
           <div class="card warm" style="padding:14px;margin-bottom:16px">
             <b style="display:block;margin-bottom:8px">3-Step Starter Activity</b>
             <ol style="margin:0;padding-left:18px;display:grid;gap:6px;font-size:0.9rem">
               ${item.starter.map(st => `<li>${esc(st)}</li>`).join("")}
             </ol>
           </div>
           <button type="button" class="primary" id="modalExploreDoneBtn">Mark Activity Explored (+10 XP)</button>`
        );
        document.getElementById("modalExploreDoneBtn").onclick = () => {
          if (!s.discover.exploredIds.includes(item.id)) {
            s.discover.exploredIds.push(item.id);
          }
          const res = STATE.awardProgress({
            amount: 10,
            pillar: "interests",
            label: `Completed starter activity: ${item.title}`,
            dedupeKey: `disc-${item.id}`,
            maxPerDay: 1
          });
          notifyProgress(res, `Explored ${item.title}`);
          closeModal();
          renderDiscover(container);
        };
      };
    });

    document.getElementById("discRatePickBtn").onclick = () => {
      if (s.discover.ratedIds.includes("planet-pick")) {
        toast("You already appreciated this pick!");
        return;
      }
      s.discover.ratedIds.push("planet-pick");
      const res = STATE.awardProgress({
        amount: 2,
        pillar: "interests",
        label: "Appreciated community learning pick",
        dedupeKey: "rate-planet-pick",
        maxPerDay: 1
      });
      notifyProgress(res, "Feedback recorded");
      renderDiscover(container);
    };
  }

  function openCuriosityQuiz() {
    let idx = 0;
    let score = 0;
    const questions = DATA.CURIOSITY_QUIZ;

    function step() {
      if (idx >= questions.length) {
        openModal(
          "Curiosity Quiz Complete!",
          `<div style="text-align:center;padding:8px 0">
             <div style="font-size:44px;margin-bottom:8px">🎉</div>
             <h3 style="margin-bottom:6px">You scored ${score} / ${questions.length}</h3>
             <p class="muted" style="margin-bottom:16px">Every question sparks a new connection across your learning world.</p>
             <button type="button" class="primary" id="curiosityFinishBtn">Collect Reward (+20 XP)</button>
           </div>`
        );
        document.getElementById("curiosityFinishBtn").onclick = () => {
          const res = STATE.awardProgress({
            amount: 20,
            pillar: "interests",
            label: `Finished Weekly Curiosity Quiz (${score}/${questions.length})`,
            dedupeKey: "curiosity-quiz",
            maxPerDay: 1
          });
          notifyProgress(res, "Curiosity quiz finished");
          closeModal();
        };
        return;
      }

      const q = questions[idx];
      openModal(
        `Curiosity Quiz · ${idx + 1} / ${questions.length}`,
        `<div class="progress" style="margin-bottom:12px"><span style="width:${((idx + 1) / questions.length) * 100}%"></span></div>
         <span class="tag green">${esc(q.topic)}</span>
         <div class="quiz-question">${esc(q.q)}</div>
         <div class="answers">
           ${q.a.map((opt, i) => `<button type="button" class="answer" data-cq-opt="${i}">${esc(opt)}</button>`).join("")}
         </div>
         <p id="cqFeedback" class="muted" style="min-height:38px;font-size:0.86rem;margin:12px 0"></p>
         <button type="button" class="primary" id="cqNextBtn" disabled>${idx + 1 === questions.length ? "See Results →" : "Next Question →"}</button>`
      );

      document.querySelectorAll("[data-cq-opt]").forEach(btn => {
        btn.onclick = () => {
          document.querySelectorAll("[data-cq-opt]").forEach(b => (b.disabled = true));
          const chosen = Number(btn.dataset.cqOpt);
          const ok = chosen === q.correct;
          if (ok) score++;
          btn.classList.add(ok ? "correct" : "wrong");
          document.querySelector(`[data-cq-opt="${q.correct}"]`).classList.add("correct");
          document.getElementById("cqFeedback").textContent = (ok ? "Correct! " : "Nice try. ") + q.why;
          document.getElementById("cqNextBtn").disabled = false;
        };
      });

      document.getElementById("cqNextBtn").onclick = () => {
        idx++;
        step();
      };
    }

    step();
  }

  function openFlashcardsModal() {
    const deck = [
      ["Photosynthesis", "Plants convert sunlight, water, and CO₂ into glucose and oxygen."],
      ["A Light-Year", "Distance light travels in one Earth year (~9.46 trillion km)."],
      ["Python Dictionary", "Key-value hash structure offering O(1) average lookup."],
      ["Active Recall", "Testing yourself from memory—far stronger than passive rereading."]
    ];
    let idx = 0;
    let flipped = false;

    function renderCard() {
      openModal(
        `Quick Flashcards · ${idx + 1} / ${deck.length}`,
        `<div class="flashcard ${flipped ? "flipped" : ""}" id="modalFlashCard" tabindex="0" role="button" aria-label="Flip flashcard">
           <div>
             <strong style="font-size:1.2rem;display:block;margin-bottom:8px">${esc(flipped ? deck[idx][1] : deck[idx][0])}</strong>
             <span class="muted" style="font-size:0.82rem">${flipped ? "Answer · tap to return" : "Tap or press Space to reveal"}</span>
           </div>
         </div>
         <div style="display:flex;gap:10px;margin-top:14px">
           <button type="button" class="secondary" id="mfAgainBtn">Flip Again</button>
           <button type="button" class="primary" style="flex:1" id="mfGotItBtn">${idx + 1 === deck.length ? "Finish Deck (+12 XP)" : "Got It · Next →"}</button>
         </div>`
      );
      const card = document.getElementById("modalFlashCard");
      const toggle = () => {
        flipped = !flipped;
        renderCard();
      };
      card.onclick = toggle;
      card.onkeydown = e => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          toggle();
        }
      };
      document.getElementById("mfAgainBtn").onclick = toggle;
      document.getElementById("mfGotItBtn").onclick = () => {
        idx++;
        flipped = false;
        if (idx >= deck.length) {
          const res = STATE.awardProgress({
            amount: 12,
            pillar: "interests",
            label: "Reviewed Discover flashcard deck",
            dedupeKey: "discover-flashcards",
            maxPerDay: 1
          });
          notifyProgress(res, "Flashcards practised");
          closeModal();
          return;
        }
        renderCard();
      };
    }

    renderCard();
  }

  function openBrainBreakModal() {
    const symbols = ["🌱", "🪐", "🎨", "💻", "🌿", "⭐"];
    const deck = [...symbols, ...symbols].sort(() => Math.random() - 0.5);
    let revealed = [];
    let matched = new Set();
    let moves = 0;
    let locked = false;

    function draw() {
      const won = matched.size === deck.length;
      openModal(
        "Botanical Memory Match",
        `<p class="muted" style="font-size:0.85rem;margin-bottom:12px">Match all 6 pairs to refresh your focus. Moves: <b>${moves}</b></p>
         <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px">
           ${deck.map((sym, i) => {
             const isOpen = revealed.includes(i) || matched.has(i);
             return `
               <button type="button" class="neu-btn" style="height:64px;font-size:24px;${matched.has(i) ? "background:var(--soft-green);border:1.5px solid var(--green)" : ""}" data-mem-idx="${i}" ${isOpen || locked ? "disabled" : ""}>
                 ${isOpen ? sym : "✦"}
               </button>
             `;
           }).join("")}
         </div>
         ${won ? `<button type="button" class="primary" style="width:100%" id="memCompleteBtn">Puzzle Complete · Collect +10 XP</button>` : ""}`
      );

      if (won) {
        document.getElementById("memCompleteBtn").onclick = () => {
          const res = STATE.awardProgress({
            amount: 10,
            pillar: "interests",
            label: `Solved Botanical Memory Match in ${moves} moves`,
            dedupeKey: "brain-break",
            maxPerDay: 2
          });
          notifyProgress(res, "Brain break complete");
          closeModal();
        };
      }

      document.querySelectorAll("[data-mem-idx]").forEach(btn => {
        btn.onclick = () => {
          if (locked) return;
          const idx = Number(btn.dataset.memIdx);
          if (revealed.includes(idx) || matched.has(idx)) return;
          revealed.push(idx);
          draw();
          if (revealed.length === 2) {
            moves++;
            const [a, b] = revealed;
            if (deck[a] === deck[b]) {
              matched.add(a);
              matched.add(b);
              revealed = [];
              draw();
            } else {
              locked = true;
              setTimeout(() => {
                revealed = [];
                locked = false;
                draw();
              }, 650);
            }
          }
        };
      });
    }

    draw();
  }

  global.GENX_DISCOVER = {
    renderDiscover,
    openCuriosityQuiz,
    openFlashcardsModal
  };
})(window);
