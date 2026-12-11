/* ==========================================================================
   GENX — PILLAR 4: CAREER & FUTURE
   Career Paths, Skills Tracker, Portfolio CRUD, Demo Opportunities, Prep Hub
   ========================================================================== */

(function (global) {
  "use strict";

  const { esc, openModal, closeModal, confirmAction, notifyProgress, toast } = global.GENX_UI;
  const STATE = global.GENX_STATE;
  const DATA = global.GENX_DATA;

  let activeTab = "paths"; // paths | skills | portfolio | opportunities | prep
  let oppFilter = "All";

  function renderCareer(container) {
    const s = STATE.getState();
    const targetPath = DATA.CAREER_PATHS.find(c => c.id === s.profile.targetCareerId) || DATA.CAREER_PATHS[0];
    const readinessPct = Math.round((s.career.resumeChecks.length / DATA.RESUME_CHECKLIST.length) * 100);
    const completedSkills = s.career.skills.filter(sk => sk.status === "completed").length;

    container.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">PILLAR 4 · CAREER & FUTURE</div>
          <h1>Build Skills & Future Readiness</h1>
          <p>Explore career directions, track skill progression, document portfolio projects, and prepare for interviews.</p>
        </div>
        <div class="head-actions">
          <span class="tag green">Target: ${esc(targetPath.title)}</span>
          <button class="secondary" id="aiCareerGuideBtn">✨ AI Career Roadmap</button>
          <button class="primary" id="careerAddProjectQuick">＋ Add Project</button>
        </div>
      </div>

      <!-- Career Overview Bento -->
      <div class="bento-3" style="margin-bottom:18px">
        <article class="card">
          <div class="eyebrow">SKILLS IN MOTION</div>
          <h3 style="font-size:1.5rem;margin:6px 0 2px">${completedSkills} / ${s.career.skills.length}</h3>
          <p class="muted" style="font-size:0.82rem">Completed skills tracked</p>
        </article>
        <article class="card">
          <div class="eyebrow">PORTFOLIO PROJECTS</div>
          <h3 style="font-size:1.5rem;margin:6px 0 2px">${s.career.projects.length}</h3>
          <p class="muted" style="font-size:0.82rem">Documented builds & concepts</p>
        </article>
        <article class="card">
          <div class="eyebrow">JOB READINESS CHECKLIST</div>
          <h3 style="font-size:1.5rem;margin:6px 0 6px">${readinessPct}%</h3>
          <div class="progress"><span style="width:${readinessPct}%"></span></div>
        </article>
      </div>

      <!-- Sub-navigation Tabs -->
      <div class="chip-row" style="margin-bottom:18px">
        <button type="button" class="chip ${activeTab === "paths" ? "active" : ""}" data-ctab="paths">🧭 Career Paths</button>
        <button type="button" class="chip ${activeTab === "skills" ? "active" : ""}" data-ctab="skills">⚡ Skills Tracker</button>
        <button type="button" class="chip ${activeTab === "portfolio" ? "active" : ""}" data-ctab="portfolio">🗂️ Projects & Portfolio</button>
        <button type="button" class="chip ${activeTab === "opportunities" ? "active" : ""}" data-ctab="opportunities">🌱 Opportunities (Demo)</button>
        <button type="button" class="chip ${activeTab === "prep" ? "active" : ""}" data-ctab="prep">📝 Resume & Interview Prep</button>
      </div>

      <div id="careerTabContent">
        ${renderTab(activeTab, s, targetPath)}
      </div>
    `;

    bindCareerEvents(container);
  }

  function renderTab(tab, s, targetPath) {
    if (tab === "paths") {
      return `
        <div class="grid2">
          ${DATA.CAREER_PATHS.map(cp => {
            const isTarget = cp.id === targetPath.id;
            return `
              <article class="card ${isTarget ? "tinted-green" : ""}" style="${isTarget ? "border-color:var(--green)" : ""}">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:10px">
                  <div style="display:flex;align-items:center;gap:12px">
                    <div style="width:48px;height:48px;border-radius:14px;background:var(--surface2);display:grid;place-items:center;font-size:24px">${cp.icon}</div>
                    <div>
                      <span class="tag">${esc(cp.category)}</span>
                      <h3 style="font-size:1.08rem;margin-top:4px">${esc(cp.title)}</h3>
                    </div>
                  </div>
                  ${isTarget ? `<span class="badge-brutal">Active Target</span>` : ""}
                </div>
                <p class="muted" style="font-size:0.88rem;margin-bottom:12px">${esc(cp.summary)}</p>
                <div style="margin-bottom:12px">
                  <b style="font-size:0.8rem;display:block;margin-bottom:6px">Core Skills</b>
                  <div class="chip-row">
                    ${cp.requiredSkills.map(rs => `<span class="tag green">${esc(rs)}</span>`).join("")}
                  </div>
                </div>
                <div style="margin-bottom:14px">
                  <b style="font-size:0.8rem;display:block;margin-bottom:6px">Suggested Milestones</b>
                  <ul style="margin:0;padding-left:18px;font-size:0.83rem;color:var(--muted);display:grid;gap:4px">
                    ${cp.milestones.map(m => `<li>${esc(m)}</li>`).join("")}
                  </ul>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  <button type="button" class="${isTarget ? "secondary" : "primary"}" data-set-career="${cp.id}" ${isTarget ? "disabled" : ""}>
                    ${isTarget ? "✓ Current Target Path" : "Set as Target Path"}
                  </button>
                  <button type="button" class="ghost" data-import-skills="${cp.id}">Add Missing Skills to Tracker</button>
                </div>
              </article>
            `;
          }).join("")}
        </div>
      `;
    }

    if (tab === "skills") {
      const groups = [
        { key: "developing", title: "Currently Developing" },
        { key: "to-learn", title: "To Learn Next" },
        { key: "completed", title: "Completed Skills" }
      ];
      return `
        <section class="card" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
          <div>
            <h2 style="font-size:1.1rem">Your Skill Matrix</h2>
            <span class="muted" style="font-size:0.82rem">Move skills across stages as you practise and build projects.</span>
          </div>
          <button type="button" class="primary" id="addSkillBtn">＋ Add Skill</button>
        </section>
        <div class="grid3">
          ${groups.map(g => {
            const list = s.career.skills.filter(sk => sk.status === g.key);
            return `
              <section class="card">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                  <h3 style="font-size:1rem">${g.title}</h3>
                  <span class="tag">${list.length}</span>
                </div>
                <div class="stack" style="gap:10px">
                  ${list.length ? list.map(sk => `
                    <div style="padding:12px;border-radius:14px;background:var(--bg);border:1px solid var(--line)">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
                        <b style="font-size:0.9rem">${esc(sk.name)}</b>
                        <button type="button" class="danger-btn" style="padding:2px 7px;font-size:0.72rem" data-del-skill="${sk.id}" aria-label="Remove skill">✕</button>
                      </div>
                      <div class="progress" style="margin-bottom:8px"><span style="width:${sk.progress}%"></span></div>
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                        <span class="muted" style="font-size:0.76rem">${sk.progress}%</span>
                        <div style="display:flex;gap:5px">
                          ${sk.status !== "to-learn" ? `<button type="button" class="ghost" style="padding:3px 8px;font-size:0.72rem" data-skill-step="${sk.id}:back">←</button>` : ""}
                          ${sk.status !== "completed" ? `<button type="button" class="secondary" style="padding:3px 9px;font-size:0.72rem" data-skill-step="${sk.id}:advance">Advance →</button>` : ""}
                        </div>
                      </div>
                    </div>
                  `).join("") : `<div class="empty-box" style="padding:18px"><p class="muted" style="font-size:0.8rem">Empty column</p></div>`}
                </div>
              </section>
            `;
          }).join("")}
        </div>
      `;
    }

    if (tab === "portfolio") {
      return `
        <section class="card" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
          <div>
            <h2 style="font-size:1.1rem">Projects & Portfolio Showcase</h2>
            <span class="muted" style="font-size:0.82rem">Document projects with skills used and real outcomes.</span>
          </div>
          <button type="button" class="primary" id="addPortfolioBtn">＋ Add Project</button>
        </section>
        <div class="grid2">
          ${s.career.projects.length ? s.career.projects.map(pr => `
            <article class="card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px">
                <div>
                  <span class="tag ${pr.status === "Completed" ? "ok" : "warn"}">${esc(pr.status)}</span>
                  <h3 style="font-size:1.05rem;margin-top:5px">${esc(pr.title)}</h3>
                </div>
                <div style="display:flex;gap:6px">
                  <button type="button" class="ghost" style="padding:5px 9px;font-size:0.78rem" data-edit-proj="${pr.id}">Edit</button>
                  <button type="button" class="danger-btn" style="padding:5px 9px;font-size:0.78rem" data-del-proj="${pr.id}">✕</button>
                </div>
              </div>
              <p class="muted" style="font-size:0.88rem;line-height:1.55;margin-bottom:12px">${esc(pr.desc)}</p>
              <div class="chip-row" style="margin-bottom:10px">
                ${(pr.skills || []).map(sk => `<span class="tag green">${esc(sk)}</span>`).join("")}
              </div>
              ${pr.link ? `<a href="${esc(pr.link)}" target="_blank" rel="noopener noreferrer" style="font-size:0.82rem;font-weight:700">Project Link ↗</a>` : ""}
            </article>
          `).join("") : `<div class="empty-box" style="grid-column:1/-1"><p class="muted">No portfolio projects yet. Add one you're building or planning!</p></div>`}
        </div>
      `;
    }

    if (tab === "opportunities") {
      const types = ["All", "Internship", "Fellowship", "Competition", "Mentorship"];
      const filteredOpps = DATA.DEMO_OPPORTUNITIES.filter(o => oppFilter === "All" || o.type === oppFilter);
      return `
        <section class="card warm" style="margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px">
            <div>
              <span class="badge-brutal warm">SAMPLE DEMO LISTINGS</span>
              <h2 style="font-size:1.1rem;margin-top:6px">Internship & Opportunity Discovery</h2>
            </div>
            <span class="muted" style="font-size:0.8rem">Illustrative sample listings only (not a live job feed)</span>
          </div>
          <div class="chip-row">
            ${types.map(tp => `<button type="button" class="chip ${oppFilter === tp ? "active" : ""}" data-opp-filter="${tp}">${tp}</button>`).join("")}
          </div>
        </section>
        <div class="grid2">
          ${filteredOpps.map(o => {
            const saved = s.career.savedOpportunities.includes(o.id);
            return `
              <article class="card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px">
                  <div>
                    <span class="tag green">${esc(o.type)} · ${esc(o.mode)}</span>
                    <h3 style="font-size:1.03rem;margin-top:5px">${esc(o.title)}</h3>
                    <span class="muted" style="font-size:0.8rem">${esc(o.org)}</span>
                  </div>
                  <button type="button" class="iconbtn" data-save-opp="${o.id}" aria-label="Bookmark opportunity">${saved ? "★" : "☆"}</button>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 14px">
                  <span class="tag">${esc(o.tag)}</span>
                  <span class="tag">${esc(o.deadline)}</span>
                  <span class="tag">${esc(o.stipend)}</span>
                </div>
                <button type="button" class="secondary" data-opp-prep="${o.id}">View Prep Steps</button>
              </article>
            `;
          }).join("")}
        </div>
      `;
    }

    // Resume & Interview Prep
    return `
      <div class="grid2">
        <section class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <div>
              <span class="eyebrow">RESUME READINESS</span>
              <h2 style="font-size:1.1rem;margin-top:3px">Self-Review Checklist</h2>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              <button type="button" class="secondary" style="padding:5px 10px;font-size:0.78rem" id="aiResumeReviewBtn">✨ AI Review</button>
              <span class="badge-brutal">${s.career.resumeChecks.length}/${DATA.RESUME_CHECKLIST.length}</span>
            </div>
          </div>
          <div class="stack" style="gap:10px">
            ${DATA.RESUME_CHECKLIST.map(rc => {
              const checked = s.career.resumeChecks.includes(rc.id);
              return `
                <label style="display:flex;align-items:flex-start;gap:10px;padding:11px 12px;border-radius:13px;background:var(--bg);border:1px solid var(--line);cursor:pointer">
                  <input type="checkbox" ${checked ? "checked" : ""} data-resume-check="${rc.id}" style="width:18px;height:18px;margin-top:2px;accent-color:var(--green)">
                  <span style="font-size:0.88rem;${checked ? "text-decoration:line-through;color:var(--muted)" : ""}">${esc(rc.label)}</span>
                </label>
              `;
            }).join("")}
          </div>
        </section>

        <section class="card">
          <div style="margin-bottom:12px">
            <span class="eyebrow">INTERVIEW PRACTICE</span>
            <h2 style="font-size:1.1rem;margin-top:3px">Draft & Refine Answers Locally</h2>
          </div>
          <div class="stack" style="gap:12px">
            ${DATA.INTERVIEW_BANK.map(iq => {
              const draft = s.career.interviewDrafts[iq.id] || "";
              return `
                <div style="padding:12px;border-radius:14px;background:var(--bg);border:1px solid var(--line)">
                  <span class="tag lav" style="margin-bottom:5px">${esc(iq.category)}</span>
                  <b style="display:block;font-size:0.9rem;margin-bottom:5px">${esc(iq.q)}</b>
                  <p class="muted" style="font-size:0.78rem;margin-bottom:8px">Tip: ${esc(iq.tip)}</p>
                  <button type="button" class="secondary" style="padding:6px 12px;font-size:0.8rem" data-draft-iq="${iq.id}">
                    ${draft ? "Edit Saved Draft ✎" : "Draft Answer (+10 XP)"}
                  </button>
                </div>
              `;
            }).join("")}
          </div>
        </section>
      </div>
    `;
  }

  function openProjectModal(existing = null) {
    const s = STATE.getState();
    openModal(
      existing ? "Edit Portfolio Project" : "Add Portfolio Project",
      `<form id="projModalForm">
        <div class="formrow">
          <label for="pmTitle">Project Title</label>
          <input id="pmTitle" required maxlength="70" value="${esc(existing?.title || "")}" placeholder="e.g. Campus Study Buddy Web App">
        </div>
        <div class="grid2">
          <div class="formrow">
            <label for="pmStatus">Status</label>
            <select id="pmStatus">
              <option ${existing?.status === "Idea" ? "selected" : ""}>Idea</option>
              <option ${!existing || existing?.status === "In Progress" ? "selected" : ""}>In Progress</option>
              <option ${existing?.status === "Completed" ? "selected" : ""}>Completed</option>
            </select>
          </div>
          <div class="formrow">
            <label for="pmLink">Demo / Repo URL (optional)</label>
            <input id="pmLink" type="url" value="${esc(existing?.link || "")}" placeholder="https://...">
          </div>
        </div>
        <div class="formrow">
          <label for="pmSkills">Skills Used (comma-separated)</label>
          <input id="pmSkills" value="${esc((existing?.skills || []).join(", "))}" placeholder="HTML/CSS, JavaScript, Figma">
        </div>
        <div class="formrow">
          <label for="pmDesc">Description & Impact</label>
          <textarea id="pmDesc" required placeholder="What problem did you solve and what did you build?">${esc(existing?.desc || "")}</textarea>
        </div>
        <button type="submit" class="primary">${existing ? "Save Project" : "Save Project (+15 XP)"}</button>
      </form>`
    );

    document.getElementById("projModalForm").onsubmit = async e => {
      e.preventDefault();
      const title = document.getElementById("pmTitle").value.trim();
      const status = document.getElementById("pmStatus").value;
      const link = document.getElementById("pmLink").value.trim();
      const skills = document.getElementById("pmSkills").value.split(",").map(x => x.trim()).filter(Boolean);
      const desc = document.getElementById("pmDesc").value.trim();
      if (!title || !desc) return;

      const API = global.GENX_API;
      const statusMap = { "Idea": "planned", "In Progress": "in_progress", "Completed": "completed" };
      if (existing) {
        existing.title = title;
        existing.status = status;
        existing.link = link;
        existing.skills = skills;
        existing.desc = desc;
        if (API && API.isAuthenticated() && existing.backendProjectId) {
          API.updatePortfolioProject(existing.backendProjectId, {
            title,
            description: desc,
            skills_used: skills,
            link: link || null,
            status: statusMap[status] || "in_progress"
          }).catch(() => {});
        }
        toast("Project updated");
        STATE.save();
      } else {
        const localProj = {
          id: "pr-" + Date.now(),
          title,
          status,
          link,
          skills,
          desc
        };
        if (API && API.isAuthenticated()) {
          try {
            const res = await API.addPortfolioProject({
              title,
              description: desc,
              skills_used: skills,
              link: link || null,
              status: statusMap[status] || "in_progress"
            });
            if (res.project?.project_id) {
              localProj.id = res.project.project_id;
              localProj.backendProjectId = res.project.project_id;
            }
          } catch {
            // keep local
          }
        }
        s.career.projects.unshift(localProj);
        const res = STATE.awardProgress({
          amount: 15,
          pillar: "career",
          label: `Added portfolio project: ${title}`,
          dedupeKey: `project-add-${title}`,
          maxPerDay: 2
        });
        notifyProgress(res, "Project added to portfolio");
      }
      closeModal();
      activeTab = "portfolio";
      renderCareer(document.getElementById("view-career"));
    };
  }

  function bindCareerEvents(container) {
    const s = STATE.getState();

    document.getElementById("careerAddProjectQuick").onclick = () => openProjectModal();

    const aiGuideBtn = document.getElementById("aiCareerGuideBtn");
    if (aiGuideBtn) {
      aiGuideBtn.onclick = () => {
        if (!global.GENX_API || !global.GENX_API.isAuthenticated()) {
          global.GENX_API?.openAuthModal("login");
          return;
        }
        const targetPath = DATA.CAREER_PATHS.find(c => c.id === s.profile.targetCareerId) || DATA.CAREER_PATHS[0];
        openModal(
          "✨ AI Career Roadmap & Skill Guidance",
          `<form id="aiCareerGuideForm">
             <div class="formrow">
               <label for="cgRole">Target Role</label>
               <input id="cgRole" required value="${esc(targetPath.title)}">
             </div>
             <div class="formrow">
               <label for="cgQuestion">Specific Career Question (optional)</label>
               <input id="cgQuestion" placeholder="e.g. What projects will help me land an internship?">
             </div>
             <button type="submit" class="primary" id="cgSubmitBtn">Generate 30-Day Roadmap →</button>
           </form>
           <div id="cgResultBox" style="margin-top:14px"></div>`,
          { large: true }
        );
        document.getElementById("aiCareerGuideForm").onsubmit = async ev => {
          ev.preventDefault();
          const btn = document.getElementById("cgSubmitBtn");
          const out = document.getElementById("cgResultBox");
          btn.disabled = true;
          btn.textContent = "Generating roadmap...";
          try {
            const res = await global.GENX_API.getCareerGuidance({
              target_role: document.getElementById("cgRole").value.trim(),
              current_skills: s.career.skills.filter(x => x.status === "completed").map(x => x.name),
              question: document.getElementById("cgQuestion").value.trim() || null
            });
            const g = res.guidance || {};
            out.innerHTML = `
              <div class="card warm" style="padding:14px">
                <p style="margin-bottom:10px">${esc(g.role_overview || "")}</p>
                <b>Skill Gaps to Close:</b>
                <ul style="margin:4px 0 10px;padding-left:18px">${(g.skill_gaps_to_close || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>
                <b>Recommended Portfolio Projects:</b>
                <ul style="margin:4px 0 10px;padding-left:18px">${(g.recommended_projects || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>
                <b>Next 30 Days:</b>
                <ul style="margin:4px 0 0;padding-left:18px">${(g.next_30_days_plan || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>
              </div>
            `;
          } catch (err) {
            out.innerHTML = `<p style="color:var(--danger)">${esc(err.message)}</p>`;
          } finally {
            btn.disabled = false;
            btn.textContent = "Generate 30-Day Roadmap →";
          }
        };
      };
    }

    const aiResumeBtn = document.getElementById("aiResumeReviewBtn");
    if (aiResumeBtn) {
      aiResumeBtn.onclick = () => {
        if (!global.GENX_API || !global.GENX_API.isAuthenticated()) {
          global.GENX_API?.openAuthModal("login");
          return;
        }
        const targetPath = DATA.CAREER_PATHS.find(c => c.id === s.profile.targetCareerId) || DATA.CAREER_PATHS[0];
        openModal(
          "✨ AI Resume & Bullet Point Reviewer",
          `<form id="aiResumeForm">
             <div class="formrow">
               <label for="arRole">Target Role</label>
               <input id="arRole" required value="${esc(targetPath.title)}">
             </div>
             <div class="formrow">
               <label for="arText">Paste Resume Text / Project Bullets</label>
               <textarea id="arText" rows="6" required minlength="30" placeholder="Paste your education, projects, and skills..."></textarea>
             </div>
             <button type="submit" class="primary" id="arSubmitBtn">Review Resume →</button>
           </form>
           <div id="arResultBox" style="margin-top:14px"></div>`,
          { large: true }
        );
        document.getElementById("aiResumeForm").onsubmit = async ev => {
          ev.preventDefault();
          const btn = document.getElementById("arSubmitBtn");
          const out = document.getElementById("arResultBox");
          btn.disabled = true;
          btn.textContent = "Reviewing...";
          try {
            const res = await global.GENX_API.reviewResume({
              target_role: document.getElementById("arRole").value.trim(),
              resume_text: document.getElementById("arText").value.trim()
            });
            out.innerHTML = `<div class="neu-inset" style="padding:14px;line-height:1.65;white-space:pre-line">${esc(res.feedback)}</div>`;
          } catch (err) {
            out.innerHTML = `<p style="color:var(--danger)">${esc(err.message)}</p>`;
          } finally {
            btn.disabled = false;
            btn.textContent = "Review Resume →";
          }
        };
      };
    }

    container.querySelectorAll("[data-ctab]").forEach(btn => {
      btn.onclick = () => {
        activeTab = btn.dataset.ctab;
        renderCareer(container);
      };
    });

    // Career paths
    container.querySelectorAll("[data-set-career]").forEach(btn => {
      btn.onclick = () => {
        s.profile.targetCareerId = btn.dataset.setCareer;
        const cp = DATA.CAREER_PATHS.find(c => c.id === s.profile.targetCareerId);
        if (global.GENX_API && global.GENX_API.isAuthenticated()) {
          global.GENX_API.setTargetCareerPath(s.profile.targetCareerId, cp?.title || null).catch(() => {});
        }
        const res = STATE.awardProgress({
          amount: 10,
          pillar: "career",
          label: `Selected target path: ${cp?.title}`,
          dedupeKey: "career-path-select",
          maxPerDay: 1
        });
        notifyProgress(res, `Target set: ${cp?.title}`);
        renderCareer(container);
      };
    });

    container.querySelectorAll("[data-import-skills]").forEach(btn => {
      btn.onclick = () => {
        const cp = DATA.CAREER_PATHS.find(c => c.id === btn.dataset.importSkills);
        if (!cp) return;
        let added = 0;
        cp.requiredSkills.forEach(name => {
          if (!s.career.skills.some(sk => sk.name.toLowerCase() === name.toLowerCase())) {
            s.career.skills.push({ id: "sk-" + Date.now() + "-" + added, name, status: "to-learn", progress: 10 });
            added++;
          }
        });
        STATE.save();
        toast(added ? `Added ${added} skill${added === 1 ? "" : "s"} to your Skills Tracker` : "All skills for this path are already in your tracker!");
        activeTab = "skills";
        renderCareer(container);
      };
    });

    // Skills tracker
    const addSkillBtn = document.getElementById("addSkillBtn");
    if (addSkillBtn) {
      addSkillBtn.onclick = () => {
        openModal(
          "Add Skill to Track",
          `<form id="skillForm">
            <div class="formrow">
              <label for="skName">Skill name</label>
              <input id="skName" required maxlength="50" placeholder="e.g. SQL & Data Modeling">
            </div>
            <div class="formrow">
              <label for="skStage">Starting stage</label>
              <select id="skStage">
                <option value="to-learn">To Learn</option>
                <option value="developing">Currently Developing</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <button type="submit" class="primary">Add Skill →</button>
          </form>`
        );
        document.getElementById("skillForm").onsubmit = async e => {
          e.preventDefault();
          const name = document.getElementById("skName").value.trim();
          const status = document.getElementById("skStage").value;
          if (!name) return;
          const progress = status === "completed" ? 100 : status === "developing" ? 45 : 10;
          const localSkill = { id: "sk-" + Date.now(), name, status, progress };
          if (global.GENX_API && global.GENX_API.isAuthenticated()) {
            try {
              const res = await global.GENX_API.addSkill({
                name,
                status: status === "to-learn" ? "to_learn" : status
              });
              if (res.skill?.skill_id) {
                localSkill.id = res.skill.skill_id;
                localSkill.backendSkillId = res.skill.skill_id;
              }
            } catch {
              // keep local
            }
          }
          s.career.skills.push(localSkill);
          STATE.save();
          closeModal();
          toast("Skill added");
          renderCareer(container);
        };
      };
    }

    container.querySelectorAll("[data-skill-step]").forEach(btn => {
      btn.onclick = () => {
        const [id, dir] = btn.dataset.skillStep.split(":");
        const sk = s.career.skills.find(x => x.id === id);
        if (!sk) return;
        if (dir === "advance") {
          if (sk.status === "to-learn") {
            sk.status = "developing";
            sk.progress = Math.max(sk.progress, 50);
          } else if (sk.status === "developing") {
            sk.status = "completed";
            sk.progress = 100;
            const res = STATE.awardProgress({
              amount: 15,
              pillar: "career",
              label: `Completed skill: ${sk.name}`,
              dedupeKey: `skill-${sk.id}`,
              maxPerDay: 2
            });
            notifyProgress(res, `Skill completed: ${sk.name}`);
          }
        } else {
          if (sk.status === "completed") {
            sk.status = "developing";
            sk.progress = 60;
          } else if (sk.status === "developing") {
            sk.status = "to-learn";
            sk.progress = 15;
          }
        }
        if (global.GENX_API && global.GENX_API.isAuthenticated() && sk.backendSkillId) {
          global.GENX_API.updateSkill(sk.backendSkillId, {
            status: sk.status === "to-learn" ? "to_learn" : sk.status
          }).catch(() => {});
        }
        STATE.save();
        renderCareer(container);
      };
    });

    container.querySelectorAll("[data-del-skill]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.delSkill;
        const targetSk = s.career.skills.find(x => x.id === id);
        if (global.GENX_API && global.GENX_API.isAuthenticated() && targetSk?.backendSkillId) {
          global.GENX_API.deleteSkill(targetSk.backendSkillId).catch(() => {});
        }
        s.career.skills = s.career.skills.filter(x => x.id !== id);
        STATE.save();
        toast("Skill removed");
        renderCareer(container);
      };
    });

    // Portfolio
    const addPort = document.getElementById("addPortfolioBtn");
    if (addPort) addPort.onclick = () => openProjectModal();
    container.querySelectorAll("[data-edit-proj]").forEach(btn => {
      btn.onclick = () => {
        const pr = s.career.projects.find(p => p.id === btn.dataset.editProj);
        if (pr) openProjectModal(pr);
      };
    });
    container.querySelectorAll("[data-del-proj]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.delProj;
        const proj = s.career.projects.find(p => p.id === id);
        confirmAction({
          title: "Delete project?",
          message: "Remove this project from your portfolio?",
          confirmLabel: "Delete",
          danger: true,
          onConfirm: () => {
            if (global.GENX_API && global.GENX_API.isAuthenticated() && proj?.backendProjectId) {
              global.GENX_API.deletePortfolioProject(proj.backendProjectId).catch(() => {});
            }
            s.career.projects = s.career.projects.filter(p => p.id !== id);
            STATE.save();
            toast("Project deleted");
            renderCareer(container);
          }
        });
      };
    });

    // Opportunities
    container.querySelectorAll("[data-opp-filter]").forEach(btn => {
      btn.onclick = () => {
        oppFilter = btn.dataset.oppFilter;
        renderCareer(container);
      };
    });

    container.querySelectorAll("[data-save-opp]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.saveOpp;
        const idx = s.career.savedOpportunities.indexOf(id);
        if (idx >= 0) {
          s.career.savedOpportunities.splice(idx, 1);
          toast("Removed from saved opportunities");
        } else {
          s.career.savedOpportunities.push(id);
          toast("Opportunity bookmarked ★");
        }
        STATE.save();
        renderCareer(container);
      };
    });

    container.querySelectorAll("[data-opp-prep]").forEach(btn => {
      btn.onclick = () => {
        const o = DATA.DEMO_OPPORTUNITIES.find(x => x.id === btn.dataset.oppPrep);
        if (!o) return;
        openModal(
          `Prep Guide · ${o.title}`,
          `<p class="muted" style="margin-bottom:12px">Sample opportunity checklist for <b>${esc(o.tag)}</b>:</p>
           <ul style="padding-left:18px;display:grid;gap:8px;margin-bottom:16px">
             <li>Ensure 1–2 relevant portfolio projects highlight ${esc(o.tag)}.</li>
             <li>Complete your Resume Readiness checklist in the Prep tab.</li>
             <li>Draft a 60-second story on why this problem space excites you.</li>
           </ul>
           <button type="button" class="primary" id="jumpToPrepBtn">Open Resume & Interview Prep →</button>`
        );
        document.getElementById("jumpToPrepBtn").onclick = () => {
          closeModal();
          activeTab = "prep";
          renderCareer(container);
        };
      };
    });

    // Resume & Interview prep
    container.querySelectorAll("[data-resume-check]").forEach(chk => {
      chk.onchange = () => {
        const id = chk.dataset.resumeCheck;
        const list = s.career.resumeChecks;
        if (chk.checked && !list.includes(id)) {
          list.push(id);
          const res = STATE.awardProgress({
            amount: 6,
            pillar: "career",
            label: "Updated resume readiness checklist",
            dedupeKey: `resume-${id}`,
            maxPerDay: 1
          });
          notifyProgress(res, "Resume step checked");
        } else if (!chk.checked) {
          const idx = list.indexOf(id);
          if (idx >= 0) list.splice(idx, 1);
          STATE.save();
        }
        renderCareer(container);
      };
    });

    container.querySelectorAll("[data-draft-iq]").forEach(btn => {
      btn.onclick = () => {
        const iq = DATA.INTERVIEW_BANK.find(x => x.id === btn.dataset.draftIq);
        if (!iq) return;
        const existing = s.career.interviewDrafts[iq.id] || "";
        openModal(
          `Interview Practice · ${iq.category}`,
          `<p style="font-weight:750;margin-bottom:6px">${esc(iq.q)}</p>
           <p class="muted" style="font-size:0.84rem;margin-bottom:12px">Tip: ${esc(iq.tip)}</p>
           <form id="iqDraftForm">
             <div class="formrow">
               <label for="iqDraftText">Your STAR / Structured Draft</label>
               <textarea id="iqDraftText" rows="5" required placeholder="Situation, Task, Action, Result...">${esc(existing)}</textarea>
             </div>
             <div style="display:flex;gap:10px;flex-wrap:wrap">
               <button type="submit" class="primary">Save Answer Draft</button>
               ${global.GENX_API && global.GENX_API.isAuthenticated() ? `<button type="button" class="secondary" id="iqAiFeedbackBtn">✨ Get AI Feedback</button>` : ""}
             </div>
           </form>
           <div id="iqAiFeedbackBox" style="margin-top:14px"></div>`,
          { large: true }
        );
        const aiBtn = document.getElementById("iqAiFeedbackBtn");
        if (aiBtn) {
          aiBtn.onclick = async () => {
            const draft = document.getElementById("iqDraftText").value.trim();
            const out = document.getElementById("iqAiFeedbackBox");
            if (!draft) {
              toast("Write a draft answer first");
              return;
            }
            const targetPath = DATA.CAREER_PATHS.find(c => c.id === s.profile.targetCareerId) || DATA.CAREER_PATHS[0];
            aiBtn.disabled = true;
            aiBtn.textContent = "Evaluating...";
            try {
              const res = await global.GENX_API.interviewPrep({
                target_role: targetPath.title,
                interview_type: "mixed",
                question_being_answered: iq.q,
                draft_answer: draft
              });
              out.innerHTML = `<div class="neu-inset" style="padding:14px;line-height:1.6;white-space:pre-line">${esc(res.prep_response)}</div>`;
            } catch (err) {
              out.innerHTML = `<p style="color:var(--danger)">${esc(err.message)}</p>`;
            } finally {
              aiBtn.disabled = false;
              aiBtn.textContent = "✨ Get AI Feedback";
            }
          };
        }
        document.getElementById("iqDraftForm").onsubmit = e => {
          e.preventDefault();
          s.career.interviewDrafts[iq.id] = document.getElementById("iqDraftText").value.trim();
          const res = STATE.awardProgress({
            amount: 10,
            pillar: "career",
            label: `Drafted interview answer (${iq.category})`,
            dedupeKey: `iq-${iq.id}`,
            maxPerDay: 1
          });
          notifyProgress(res, "Interview draft saved");
          closeModal();
          renderCareer(container);
        };
      };
    });
  }

  global.GENX_CAREER = { renderCareer };
})(window);
