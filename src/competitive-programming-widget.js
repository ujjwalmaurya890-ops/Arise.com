(function () {
  if (!window.__ARISE_CP_TRACKER__) {
    window.__ARISE_CP_TRACKER__ = !0;
    var Kt = "arise-cp-tracker-v1",
      we = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"],
      i =
        (function () {
          try {
            var e = localStorage.getItem(Kt);
            if (!e) return null;
            var t = JSON.parse(e);
            return t && typeof t == "object" ? t : null;
          } catch {
            return null;
          }
        })() || ne();
    (Array.isArray(i.platforms) || (i.platforms = ne().platforms),
      Array.isArray(i.ratings) || (i.ratings = []),
      Array.isArray(i.problems) || (i.problems = []),
      Array.isArray(i.contests) || (i.contests = []),
      i.contests.forEach(function (e) {
        (typeof e.joinUrl != "string" && (e.joinUrl = ""),
          typeof e.missReason != "string" && (e.missReason = ""));
      }),
      Array.isArray(i.customRatings) || (i.customRatings = []),
      Array.isArray(i.virtualContests) || (i.virtualContests = []),
      i.virtualContests.forEach(function (e) {
        (typeof e.name != "string" && (e.name = "Untitled Virtual Contest"),
          typeof e.startDate != "string" && (e.startDate = ""),
          typeof e.endDate != "string" && (e.endDate = e.startDate),
          typeof e.solved == "number" || isFinite(e.solved) || (e.solved = null),
          typeof e.ratingEstimate == "number" ||
            isFinite(e.ratingEstimate) ||
            (e.ratingEstimate = null),
          e.upsolved !== "yes" &&
            e.upsolved !== "no" &&
            e.upsolved !== "partial" &&
            (e.upsolved = "no"),
          typeof e.learning != "string" && (e.learning = ""),
          typeof e.mistakes != "string" && (e.mistakes = ""));
      }),
      Array.isArray(i.activities) || (i.activities = []),
      (i.activityView = "daily"),
      (i.goals && typeof i.goals == "object") ||
        (i.goals = { targetRating: 1600, targetDailyProblems: 1 }),
      (i.github && typeof i.github == "object") || (i.github = { username: "" }),
      (i.leetcode && typeof i.leetcode == "object") || (i.leetcode = { username: "" }),
      (i.integrations && typeof i.integrations == "object") || (i.integrations = ne().integrations),
      (i.integrations.codeforces && typeof i.integrations.codeforces == "object") ||
        (i.integrations.codeforces = { username: "" }),
      (i.integrations.codechef && typeof i.integrations.codechef == "object") ||
        (i.integrations.codechef = { username: "" }),
      (i.integrations.atcoder && typeof i.integrations.atcoder == "object") ||
        (i.integrations.atcoder = { username: "" }),
      (i.integrations.hackerrank && typeof i.integrations.hackerrank == "object") ||
        (i.integrations.hackerrank = { username: "", badges: "", stars: "" }),
      (i.integrations.codewars && typeof i.integrations.codewars == "object") ||
        (i.integrations.codewars = { username: "" }),
      (i.integrations.gfg && typeof i.integrations.gfg == "object") ||
        (i.integrations.gfg = { username: "" }),
      (i.activeTab = "overview"),
      i.lastSynced !== null && typeof i.lastSynced != "number" && (i.lastSynced = null),
      Array.isArray(i.projects) || (i.projects = []),
      i.projects.forEach(function (e) {
        ((e.checks && typeof e.checks == "object") || (e.checks = {}),
          typeof e.name != "string" && (e.name = "Untitled Project"));
      }),
      Array.isArray(i.customPlatforms) || (i.customPlatforms = []),
      (i.customPlatforms = i.customPlatforms.map(ht)),
      (i.readiness && typeof i.readiness == "object") || (i.readiness = ne().readiness),
      typeof i.readiness.resume != "boolean" && (i.readiness.resume = !1),
      typeof i.readiness.portfolioUrl != "string" && (i.readiness.portfolioUrl = ""),
      typeof i.readiness.linkedinUrl != "string" && (i.readiness.linkedinUrl = ""),
      typeof i.readiness.skills != "string" && (i.readiness.skills = ""),
      typeof i.readiness.targetRole != "string" && (i.readiness.targetRole = ""),
      (i.cpHistory && typeof i.cpHistory == "object") || (i.cpHistory = {}));
    var Q = null,
      ue = null,
      J = null,
      te = {
        github: { status: "idle", error: null },
        leetcode: { status: "idle", error: null },
        codeforces: { status: "idle", error: null },
        codechef: { status: "idle", error: null },
        atcoder: { status: "idle", error: null },
        codewars: { status: "idle", error: null },
        gfg: { status: "idle", error: null }
      },
      et = [
        { test: /codeforces/i, color: "chart-1" },
        { test: /codechef/i, color: "chart-2" },
        { test: /atcoder/i, color: "chart-3" },
        { test: /leetcode/i, color: "chart-4" },
        { test: /hackerrank/i, color: "chart-5" },
        { test: /geeksforgeeks|gfg/i, color: "chart-2" },
        { test: /topcoder/i, color: "chart-3" }
      ],
      $ = [
        { key: "dsa", label: "DSA Practice", color: "chart-1" },
        { key: "contest", label: "Contest", color: "chart-2" },
        { key: "project", label: "Project Building", color: "chart-3" },
        { key: "learning", label: "Learning / Tutorial", color: "chart-4" },
        { key: "revision", label: "Revision", color: "chart-5" },
        { key: "other", label: "Other", color: "chart-1" }
      ],
      dr = "arise-cp-github-cache-v1",
      ur = 9e5,
      ke = "https://api.github.com",
      D = { loading: !1, error: null, data: null },
      pr = "arise-cp-leetcode-cache-v1",
      Xt = 18e5,
      vr = Xt,
      xe = "/api/leetcode",
      E = { loading: !1, error: null, data: null },
      mr = 9e5,
      fr = K("arise-cp-codeforces-cache-v1"),
      Fe = "/api/public-api/codeforces/api",
      P = { loading: !1, error: null, data: null },
      gr = K("arise-cp-codechef-cache-v1"),
      tt = "/api/codechef",
      j = { loading: !1, error: null, data: null },
      hr = K("arise-cp-atcoder-cache-v1"),
      T = { loading: !1, error: null, data: null },
      br = K("arise-cp-codewars-cache-v1"),
      yr = "/api/public-api/codewars/api/v1",
      _ = { loading: !1, error: null, data: null },
      wr = K("arise-cp-gfg-cache-v1"),
      kr = "/api/gfg",
      L = { loading: !1, error: null, data: null },
      Qt = K(dr),
      $t = K(pr),
      xr = [
        "sync",
        "apiHealth",
        "overview",
        "ratings",
        "problems",
        "activity",
        "contests",
        "tier3",
        "analytics",
        "leetcode",
        "integrations",
        "customPlatforms",
        "github",
        "quality",
        "readiness",
        "settings"
      ],
      Cr = {
        sync: "🔄 Sync Center",
        apiHealth: "🔌 API Health",
        overview: "Overview",
        ratings: "Ratings & Platforms",
        problems: "Problems Solved",
        activity: "⏱️ Coding Activity",
        contests: "Contests & Calendar",
        tier3: "🎓 Tier-3 Reality",
        analytics: "📊 Analytics",
        leetcode: "🧩 LeetCode",
        integrations: "🔌 Integrations",
        customPlatforms: "🌐 Custom Platforms",
        github: "🔗 GitHub",
        quality: "🎯 Project Quality",
        readiness: "📄 Resume Readiness",
        settings: "Export & Settings"
      },
      Oe = [
        { key: "githubLink", label: "GitHub repo link" },
        { key: "liveDemo", label: "Live demo link" },
        { key: "readme", label: "README (setup / usage)" },
        { key: "screenshots", label: "Screenshots / preview" },
        { key: "techStack", label: "Tech stack listed" },
        { key: "authDbApi", label: "Auth / database / API" },
        { key: "responsiveUI", label: "Responsive UI" },
        { key: "tests", label: "Tests" },
        { key: "deployment", label: "Deployed / hosted" },
        { key: "resumeBullet", label: "Resume bullet written" }
      ],
      Ar = [
        {
          key: "resume",
          label: "Resume",
          editable: !1,
          missing: "Resume isn't marked ready yet.",
          action: "Finish and mark your resume ready."
        },
        {
          key: "github",
          label: "GitHub Profile",
          editable: !1,
          missing: "No GitHub username connected.",
          action: "Connect your GitHub username in the GitHub tab."
        },
        {
          key: "portfolio",
          label: "Portfolio Website",
          editable: !0,
          field: "portfolioUrl",
          placeholder: "https://yourportfolio.dev",
          missing: "No portfolio link added.",
          action: "Publish a portfolio site and add the link."
        },
        {
          key: "linkedin",
          label: "LinkedIn Profile",
          editable: !0,
          field: "linkedinUrl",
          placeholder: "https://linkedin.com/in/...",
          missing: "No LinkedIn link added.",
          action: "Add your LinkedIn profile URL."
        },
        {
          key: "strongProjects",
          label: "2+ Strong Projects",
          editable: !1,
          missing: "Fewer than 2 projects score 75+ in Project Quality.",
          action: "Push 1-2 projects on the Project Quality tab past 75."
        },
        {
          key: "liveDemos",
          label: "Live Demos",
          editable: !1,
          missing: "No project has a live demo checked yet.",
          action: "Deploy a project and check off its Live Demo item."
        },
        {
          key: "skills",
          label: "Skills Listed",
          editable: !0,
          field: "skills",
          placeholder: "e.g. React, Node.js, SQL",
          missing: "List at least 3 key skills, comma-separated.",
          action: "List 3+ core technical skills."
        },
        {
          key: "dsaProgress",
          label: "DSA Progress",
          editable: !1,
          missing: "DSA solve percentage is low.",
          action: "Keep solving DSA problems to raise this %."
        },
        {
          key: "targetRole",
          label: "Target Role",
          editable: !0,
          field: "targetRole",
          placeholder: "e.g. SDE-1 Backend",
          missing: "No target role set.",
          action: "Set the target role you're preparing for."
        }
      ],
      Zt = K("arise-cp-cf-upcoming-cache-v1"),
      U = { loading: !1, error: null, data: null },
      ea = K("arise-cp-cc-upcoming-cache-v1"),
      F = { loading: !1, error: null, data: null },
      ta = K("arise-cp-ac-upcoming-cache-v1"),
      O = { loading: !1, error: null, data: null },
      H = { search: "", platform: "", difficulty: "", tag: "" },
      at = K("arise-cp-custom-platform-cache-v1"),
      Ce = {};
    ((window.__mountCompetitiveProgramming = function (e) {
      if (e) {
        if (
          ((function () {
            if (!document.getElementById("cp-tracker-style")) {
              var s = document.createElement("style");
              ((s.id = "cp-tracker-style"),
                (s.textContent =
                  "#cp-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%) translateY(16px);background:var(--surface,#22262f);color:var(--text-primary,#fff);border:1px solid var(--border,rgba(255,255,255,.12));padding:.6rem 1.1rem;border-radius:.6rem;box-shadow:0 6px 20px rgba(0,0,0,.28);font-size:.82rem;font-weight:600;opacity:0;pointer-events:none;transition:opacity .2s ease,transform .2s ease;z-index:99999;max-width:90vw;text-align:center}#cp-toast.cp-toast-visible{opacity:1;transform:translateX(-50%) translateY(0)}.cp-wrap{display:flex;flex-direction:column;gap:1.25rem;font-family:var(--font-body)}.cp-header{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:1rem}.cp-title{font-family:var(--font-display);font-weight:800;font-size:1.35rem;color:var(--text-primary);display:flex;align-items:center;gap:.5rem}.cp-subtitle{font-size:.8rem;color:var(--text-tertiary);margin-top:.2rem;max-width:520px}.cp-sync-pill{display:inline-block;margin-top:.5rem;font-size:.7rem;font-weight:600;padding:.25rem .65rem;border-radius:999px;border:1px solid var(--border);color:var(--text-tertiary);background:var(--surface-muted)}.cp-sync-pill[data-sync='synced']{color:var(--success)}.cp-sync-pill[data-sync='syncing']{color:var(--info)}.cp-sync-pill[data-sync='failed']{color:var(--warning)}.cp-sync-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:1rem;min-width:0}.cp-sync-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg);padding:1rem;box-shadow:var(--shadow-sm);display:flex;flex-direction:column;min-width:0}.cp-sync-card-top{display:flex;justify-content:space-between;align-items:center;gap:.5rem;min-width:0}.cp-sync-card-name{font-weight:700;font-size:.85rem;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cp-sync-card-handle{font-size:.78rem;color:var(--text-secondary);margin-top:.4rem;word-break:break-word}.cp-sync-badge{font-size:.62rem;font-weight:700;padding:.2rem .55rem;border-radius:999px;border:1px solid var(--border);white-space:nowrap;flex-shrink:0}.cp-sync-badge[data-state='success']{color:var(--success);border-color:var(--success)}.cp-sync-badge[data-state='syncing']{color:var(--info);border-color:var(--info)}.cp-sync-badge[data-state='error']{color:var(--danger);border-color:var(--danger)}.cp-sync-badge[data-state='manual']{color:var(--warning);border-color:var(--warning)}.cp-sync-badge[data-state='disconnected']{color:var(--text-tertiary)}.cp-sync-error{font-size:.7rem;color:var(--danger);margin-top:.4rem;word-break:break-word}.cp-actions{display:flex;gap:.6rem;flex-wrap:wrap;align-items:center}.cp-btn{font-size:.75rem;font-weight:600;padding:.5rem .9rem;border-radius:999px;border:1px solid var(--border);background:var(--surface);color:var(--text-primary);cursor:pointer;transition:transform .15s,box-shadow .15s,background .15s}.cp-btn:hover{background:var(--surface-hover);transform:translateY(-1px)}.cp-btn-primary{background:var(--primary);color:var(--primary-contrast);border-color:var(--primary)}.cp-btn-danger{background:transparent;color:var(--danger);border-color:var(--danger)}.cp-btn-danger:hover{background:color-mix(in srgb, var(--danger) 12%, transparent)}.cp-tabs{display:flex;gap:.4rem;flex-wrap:wrap;border-bottom:1px solid var(--border);padding-bottom:.75rem}.cp-tab{font-size:.75rem;font-weight:600;padding:.5rem 1rem;border-radius:999px;border:1px solid transparent;color:var(--text-tertiary);cursor:pointer;background:transparent;transition:all .15s}.cp-tab:hover{color:var(--text-primary);background:var(--surface-hover)}.cp-tab[data-active='true']{background:var(--primary);color:var(--primary-contrast);box-shadow:var(--shadow-sm)}.cp-view-toggle{display:flex;gap:.4rem;flex-wrap:wrap;margin-bottom:.85rem}.cp-view-btn{border:1px solid var(--border);padding:.4rem .85rem}.cp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.15rem}@media(min-width:768px){.cp-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}@media(max-width:400px){.cp-grid{grid-template-columns:1fr}}.cp-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg);padding:1.25rem;box-shadow:var(--shadow-sm)}.cp-stat-label{font-size:.68rem;text-transform:uppercase;letter-spacing:.06em;color:var(--text-tertiary);font-weight:600}.cp-stat-value{font-family:'JetBrains Mono',monospace;font-size:1.6rem;font-weight:700;color:var(--text-primary);margin-top:.3rem}.cp-stat-value[data-tone='success']{color:var(--success)}.cp-stat-value[data-tone='warning']{color:var(--warning)}.cp-stat-value[data-tone='danger']{color:var(--danger)}.cp-stat-unit{font-size:.9rem;font-weight:500;color:var(--text-tertiary);margin-left:.25rem}.cp-stat-sub{font-size:.72rem;color:var(--text-tertiary);margin-top:.2rem}.cp-section-title{font-weight:700;font-size:.95rem;color:var(--text-primary);margin-bottom:.75rem;display:flex;flex-direction:column;gap:.15rem}.cp-sub-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:1.15rem}@media(max-width:400px){.cp-sub-grid{grid-template-columns:1fr}}.cp-sub-card{background:var(--surface);border:1px solid var(--border);border-left:3px solid var(--border);border-radius:var(--radius-lg);padding:1.1rem;box-shadow:var(--shadow-sm)}.cp-sub-head{display:flex;align-items:center;gap:.5rem;margin-bottom:.5rem;justify-content:space-between}.cp-name-input{font-weight:700;font-size:.9rem;border:1px solid transparent;background:transparent;padding:.3rem .35rem;flex:1;min-width:0}.cp-name-input:hover,.cp-name-input:focus{border-color:var(--border);background:var(--surface)}.cp-sub-pct{font-family:'JetBrains Mono',monospace;font-size:1.3rem;font-weight:800;color:var(--text-primary)}.cp-input{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:.45rem .65rem;font-size:.8rem;color:var(--text-primary);width:100%}.cp-input:focus{outline:none;border-color:var(--primary);box-shadow:0 0 0 3px color-mix(in srgb, var(--primary) 14%, transparent)}textarea.cp-input{resize:vertical;min-height:52px;font-family:inherit}.cp-form-row{display:flex;gap:.6rem;flex-wrap:wrap;margin-top:.25rem}.cp-form-row>div{flex:1;min-width:140px}.cp-form-row label{font-size:.68rem;color:var(--text-tertiary);font-weight:600;display:block;margin-bottom:.25rem}.cp-mini-btn{background:transparent;border:none;color:var(--text-tertiary);cursor:pointer;font-size:.85rem;padding:.35rem .5rem;border-radius:8px;flex-shrink:0}.cp-mini-btn:hover{color:var(--danger);background:var(--surface-hover)}.cp-insight{display:flex;gap:.5rem;align-items:flex-start;padding:.55rem .7rem;border-radius:12px;border:1px solid var(--border);background:var(--surface-muted);font-size:.72rem;color:var(--text-secondary);margin-top:.6rem}.cp-insight-dot{width:7px;height:7px;border-radius:999px;margin-top:.3rem;flex-shrink:0;background:var(--info)}.cp-empty{text-align:center;padding:2rem 1rem;color:var(--text-tertiary);font-size:.85rem}.cp-table{width:100%;border-collapse:collapse}.cp-table th{font-size:.66rem;text-transform:uppercase;letter-spacing:.05em;color:var(--text-tertiary);text-align:left;padding:.4rem .5rem;border-bottom:1px solid var(--border)}.cp-table td{padding:.4rem .5rem;border-bottom:1px solid var(--border);font-size:.8rem;color:var(--text-primary)}.cp-table td.num{width:90px}.cp-table td.action{width:40px;text-align:right}.cp-table a{color:var(--link);text-decoration:none}.cp-table a:hover{text-decoration:underline;color:var(--link-hover)}.cp-badge{display:inline-block;font-size:.68rem;font-weight:600;padding:.15rem .55rem;border-radius:999px;background:var(--surface-muted);color:var(--text-secondary);border:1px solid var(--border)}.cp-badge-warn{background:color-mix(in srgb, var(--warning) 15%, transparent);color:var(--warning);border-color:var(--warning)}.cp-badge-ok{background:color-mix(in srgb, var(--success) 15%, transparent);color:var(--success);border-color:var(--success)}.cp-activity-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.5rem}.cp-activity-list li{display:flex;align-items:center;gap:.6rem;font-size:.8rem;color:var(--text-primary);padding:.4rem 0;border-bottom:1px solid var(--border)}.cp-activity-list li:last-child{border-bottom:none}.cp-activity-date{font-family:'JetBrains Mono',monospace;font-size:.7rem;color:var(--text-tertiary);min-width:80px}.cp-legend{display:flex;gap:1rem;flex-wrap:wrap;margin-bottom:.75rem}.cp-legend-item{display:flex;align-items:center;gap:.4rem;font-size:.72rem;color:var(--text-secondary)}.cp-legend-dot{width:9px;height:9px;border-radius:999px;display:inline-block}.cp-chart-svg{width:100%;height:auto;display:block}.cp-gh-loading{text-align:center;padding:2rem 1rem;color:var(--text-tertiary);font-size:.85rem}.cp-gh-profile{display:flex;flex-wrap:wrap;align-items:center;gap:1.1rem}.cp-gh-avatar{display:flex;align-items:center;justify-content:center;width:64px;height:64px;border-radius:999px;border:1px solid var(--border);flex-shrink:0;background:var(--surface-muted);color:var(--primary-fg,var(--primary));font-size:1.2rem;font-weight:800}.cp-gh-avatar-fallback{user-select:none}.cp-gh-profile-info{flex:1;min-width:200px}.cp-gh-profile-name{font-weight:700;font-size:1.05rem;color:var(--text-primary)}.cp-gh-profile-meta{display:flex;gap:.9rem;flex-wrap:wrap;font-size:.72rem;color:var(--text-tertiary);margin-top:.4rem}.cp-gh-lang-row{display:flex;align-items:center;gap:.6rem;margin-top:.6rem}.cp-gh-lang-row:first-child{margin-top:0}.cp-gh-lang-name{width:110px;flex-shrink:0;font-size:.75rem;font-weight:600;color:var(--text-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cp-gh-lang-track{flex:1;height:8px;border-radius:999px;background:var(--surface-muted);overflow:hidden}.cp-gh-lang-fill{height:100%;border-radius:999px}.cp-gh-lang-pct{width:42px;flex-shrink:0;text-align:right;font-family:'JetBrains Mono',monospace;font-size:.72rem;color:var(--text-tertiary)}.cp-gh-repo-card{display:block;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg);padding:1rem;text-decoration:none;color:inherit;transition:transform .15s,box-shadow .15s}.cp-gh-repo-card:hover{transform:translateY(-2px);box-shadow:var(--shadow-sm)}.cp-gh-repo-name{font-weight:700;font-size:.9rem;color:var(--text-primary)}.cp-gh-repo-meta{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;font-size:.75rem;color:var(--text-tertiary)}.cp-check-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:.5rem;margin-bottom:.5rem}.cp-check-chip{display:flex;align-items:center;gap:.5rem;text-align:left;background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:.5rem .7rem;font-size:.76rem;color:var(--text-secondary);cursor:pointer}.cp-check-chip[data-active='true']{border-color:var(--success);color:var(--text-primary);background:color-mix(in srgb, var(--success) 10%, var(--surface))}.cp-check-mark{width:16px;height:16px;flex-shrink:0;border:1px solid var(--border);border-radius:5px;display:inline-flex;align-items:center;justify-content:center;font-size:.7rem;color:var(--success)}.cp-check-chip[data-active='true'] .cp-check-mark{border-color:var(--success);background:var(--success);color:var(--primary-contrast)}.cp-badge[data-tone='success']{background:color-mix(in srgb, var(--success) 14%, var(--surface-muted));color:var(--success)}.cp-badge[data-tone='danger']{background:color-mix(in srgb, var(--danger) 14%, var(--surface-muted));color:var(--danger)}.cp-badge[data-tone='neutral']{background:color-mix(in srgb, var(--text-tertiary) 14%, var(--surface-muted))}.cp-countdown{display:flex;gap:.4rem;flex-wrap:wrap;margin:.65rem 0}.cp-cd-unit{display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--surface-muted);border:1px solid var(--border);border-radius:10px;padding:.35rem .5rem;min-width:42px}.cp-cd-num{font-family:'JetBrains Mono',monospace;font-weight:800;font-size:.95rem;color:var(--text-primary)}.cp-cd-label{font-size:.56rem;text-transform:uppercase;letter-spacing:.04em;color:var(--text-tertiary);margin-top:.1rem}.cp-cd-today{font-size:.78rem;font-weight:700;color:var(--success);margin:.65rem 0}.cp-join-btn{display:inline-flex;align-items:center;gap:.3rem;margin-top:.6rem;font-size:.72rem;padding:.4rem .85rem;text-decoration:none}"),
                document.head.appendChild(s));
            }
          })(),
          (Q = e).addEventListener("click", gt),
          Q.addEventListener("change", Ca),
          g(),
          Ae(!1),
          i.activeTab !== "github" ||
            !i.github.username ||
            D.data ||
            D.loading ||
            De(i.github.username, !1),
          i.activeTab !== "leetcode" ||
            !i.leetcode.username ||
            E.data ||
            E.loading ||
            Ie(i.leetcode.username, !1),
          i.activeTab !== "contests" || U.data || U.loading || ut(!1),
          i.activeTab !== "contests" || F.data || F.loading || pt(!1),
          i.activeTab !== "contests" || O.data || O.loading || yt(!1),
          i.activeTab !== "apiHealth" || ja(),
          i.activeTab === "integrations")
        ) {
          var t = i.integrations.codeforces.username,
            a = i.integrations.codechef.username,
            r = i.integrations.atcoder.username,
            n = i.integrations.codewars.username,
            o = i.integrations.gfg.username;
          (!t || P.data || P.loading || je(t, !1),
            !a || j.data || j.loading || Te(a, !1),
            !r || T.data || T.loading || Ne(r, !1),
            !n || _.data || _.loading || Me(n, !1),
            !o || L.data || L.loading || Le(o, !1));
        }
        (He(!1),
          ue && clearInterval(ue),
          (ue = setInterval(function () {
            (Ae(!1), He(!1));
          }, 9e5)),
          J && clearInterval(J),
          (J = setInterval(function () {
            document.hidden || Aa();
          }, 1e3)),
          window.__cpVisGate ||
            ((window.__cpVisGate = !0),
            document.addEventListener("visibilitychange", function () {
              document.hidden
                ? J && (clearInterval(J), (J = null))
                : Q &&
                  (J ||
                    (J = setInterval(function () {
                      document.hidden || Aa();
                    }, 1e3)),
                  Ae(!1),
                  He(!1));
            })));
      }
    }),
      (window.__unmountCompetitiveProgramming = function (e) {
        e &&
          (e.removeEventListener("click", gt),
          e.removeEventListener("change", Ca),
          Q === e && (Q = null),
          ue && (clearInterval(ue), (ue = null)),
          J && (clearInterval(J), (J = null)),
          (e.innerHTML = ""));
      }));
  }
  function z() {
    return "id_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }
  function I() {
    return new Date().toISOString().slice(0, 10);
  }
  function ne() {
    return {
      version: 1,
      activeTab: "overview",
      platforms: [
        { id: z(), name: "Codeforces", handle: "", color: "chart-1" },
        { id: z(), name: "CodeChef", handle: "", color: "chart-2" },
        { id: z(), name: "AtCoder", handle: "", color: "chart-3" }
      ],
      ratings: [],
      problems: [],
      contests: [],
      virtualContests: [],
      activities: [],
      activityView: "daily",
      goals: { targetRating: 1600, targetDailyProblems: 1 },
      github: { username: "" },
      leetcode: { username: "" },
      projects: [],
      customPlatforms: [],
      customRatings: [],
      readiness: { resume: !1, portfolioUrl: "", linkedinUrl: "", skills: "", targetRole: "" },
      integrations: {
        codeforces: { username: "" },
        codechef: { username: "" },
        atcoder: { username: "" },
        hackerrank: { username: "", badges: "", stars: "" }
      },
      lastSynced: null,
      cpHistory: {}
    };
  }
  function A() {
    (function (e) {
      try {
        localStorage.setItem(Kt, JSON.stringify(e));
      } catch {}
    })(i);
  }
  function rt(e) {
    ((te[e].status = "syncing"), (te[e].error = null));
  }
  function nt(e) {
    ((te[e].status = "synced"), (te[e].error = null), (i.lastSynced = Date.now()), Rr(e), A());
  }
  function Sr(e) {
    try {
      if (e === "github" && D.data) {
        var t = D.data,
          a = t.profile || {};
        return {
          repos: a.public_repos != null ? a.public_repos : t.repoCount,
          stars: t.totalStars,
          followers: a.followers != null ? a.followers : null,
          streak: t.streak
        };
      }
      if (e === "leetcode" && E.data) {
        var t = E.data;
        return {
          totalSolved: t.solved && t.solved.totalSolved,
          rating: t.contest && t.contest.rating,
          streak: t.heatmap && t.heatmap.currentStreak
        };
      }
      if (e === "codeforces" && P.data) {
        var a = P.data.profile || {};
        return { rating: a.rating, maxRating: a.maxRating, solvedCount: a.solvedCount };
      }
      if (e === "codechef" && j.data) {
        var a = j.data.profile || {};
        return { rating: a.rating, maxRating: a.maxRating, stars: a.stars };
      }
      if (e === "atcoder" && T.data) {
        var a = T.data.profile || {};
        return { rating: a.rating, maxRating: a.maxRating };
      }
      if (e === "codewars" && _.data) {
        var a = _.data.profile || {};
        return { honor: a.honor, totalCompleted: a.totalCompleted, rankName: a.rankName };
      }
      if (e === "gfg" && L.data) {
        var a = L.data.profile || {};
        return {
          codingScore: a.codingScore,
          totalSolved: a.totalSolved,
          currentStreak: a.currentStreak
        };
      }
    } catch {}
    return null;
  }
  function Rr(e) {
    var t = Sr(e);
    if (t) {
      (i.cpHistory && typeof i.cpHistory == "object") || (i.cpHistory = {});
      var a = Array.isArray(i.cpHistory[e]) ? i.cpHistory[e] : [],
        r = I(),
        n = { date: r, metrics: t };
      (a.length && a[a.length - 1].date === r
        ? (a[a.length - 1] = n)
        : (a.push(n), a.length > 400 && (a = a.slice(a.length - 400))),
        (i.cpHistory[e] = a));
    }
  }
  function Er() {
    var e = [];
    return (
      E.data &&
        E.data.solved &&
        isFinite(E.data.solved.totalSolved) &&
        e.push({
          key: "leetcode",
          label: "LeetCode",
          value: E.data.solved.totalSolved,
          color: "chart-1"
        }),
      P.data &&
        P.data.profile &&
        isFinite(P.data.profile.solvedCount) &&
        e.push({
          key: "codeforces",
          label: "Codeforces",
          value: P.data.profile.solvedCount,
          color: "chart-2"
        }),
      L.data &&
        L.data.profile &&
        isFinite(L.data.profile.totalSolved) &&
        e.push({ key: "gfg", label: "GFG", value: L.data.profile.totalSolved, color: "chart-3" }),
      _.data &&
        _.data.profile &&
        isFinite(_.data.profile.totalCompleted) &&
        e.push({
          key: "codewars",
          label: "Codewars",
          value: _.data.profile.totalCompleted,
          color: "chart-4"
        }),
      i.problems.length &&
        e.push({
          key: "manual",
          label: "Manually logged",
          value: i.problems.length,
          color: "chart-5"
        }),
      e
    );
  }
  function Dr() {
    var e = [
        ["leetcode", "totalSolved", "LeetCode", "chart-1"],
        ["codeforces", "solvedCount", "Codeforces", "chart-2"],
        ["gfg", "totalSolved", "GFG", "chart-3"],
        ["codewars", "totalCompleted", "Codewars", "chart-4"]
      ],
      t = [];
    if (
      (e.forEach(function (s) {
        var c = i.cpHistory && Array.isArray(i.cpHistory[s[0]]) ? i.cpHistory[s[0]] : [],
          l = c
            .map(function (d) {
              var u = d.metrics && d.metrics[s[1]];
              return isFinite(u) ? { date: d.date, value: Number(u) } : null;
            })
            .filter(Boolean);
        l.length && t.push({ label: s[2], color: s[3], points: l });
      }),
      i.problems.length)
    ) {
      var a = {};
      i.problems.forEach(function (s) {
        s.date && (a[s.date] = (a[s.date] || 0) + 1);
      });
      var r = Object.keys(a).sort(),
        n = 0,
        o = r.map(function (s) {
          return ((n += a[s]), { date: s, value: n });
        });
      o.length && t.push({ label: "Manually logged", color: "chart-5", points: o });
    }
    return t;
  }
  function Ir() {
    var e = Dr(),
      t = {};
    e.forEach(function (w) {
      w.points.forEach(function (N) {
        t[N.date] = !0;
      });
    });
    var a = Object.keys(t).sort();
    if (a.length < 2)
      return "<div class='cp-empty' style='margin-top:.75rem'>Not enough sync history yet to chart a trend — check back after a few days of background syncing.</div>";
    var r = e.map(function (w) {
        var N = {};
        w.points.forEach(function (B) {
          N[B.date] = B.value;
        });
        var G = 0,
          V = a.map(function (B) {
            return N[B] != null ? (G = N[B]) : G;
          });
        return { label: w.label, color: w.color, values: V };
      }),
      n = a.map(function () {
        return 0;
      }),
      o = r.map(function (w) {
        var N = n.slice();
        return (
          (n = n.map(function (G, V) {
            return G + w.values[V];
          })),
          { label: w.label, color: w.color, bottom: N, top: n.slice() }
        );
      }),
      s = Math.max.apply(null, n.concat([1])),
      c = 720,
      l = 260,
      d = 36,
      u = 12,
      h = 16,
      b = 28,
      m = c - d - u,
      v = l - h - b;
    function y(w) {
      return a.length < 2 ? d : d + (m * w) / (a.length - 1);
    }
    function k(w) {
      return h + v - (v * w) / s;
    }
    var R = o
        .map(function (w) {
          var N = w.top
              .map(function (V, B) {
                return y(B).toFixed(1) + "," + k(V).toFixed(1);
              })
              .join(" "),
            G = w.bottom
              .map(function (V, B) {
                return y(B).toFixed(1) + "," + k(V).toFixed(1);
              })
              .reverse()
              .join(" ");
          return (
            "<polygon points='" +
            N +
            " " +
            G +
            "' fill='var(--" +
            w.color +
            ")' fill-opacity='.55' stroke='var(--" +
            w.color +
            ")' stroke-width='1' />"
          );
        })
        .join(""),
      x = [0, 0.5, 1]
        .map(function (w) {
          var N = (h + v * (1 - w)).toFixed(1);
          return (
            "<line x1='" +
            d +
            "' y1='" +
            N +
            "' x2='" +
            (c - u) +
            "' y2='" +
            N +
            "' stroke='var(--border)' stroke-width='1' /><text x='" +
            (d - 6) +
            "' y='" +
            N +
            "' font-size='9' text-anchor='end' dominant-baseline='middle' fill='var(--text-tertiary)'>" +
            Math.round(s * w) +
            "</text>"
          );
        })
        .join(""),
      C = [0, a.length - 1]
        .map(function (w) {
          return (
            "<text x='" +
            y(w).toFixed(1) +
            "' y='" +
            (l - 8) +
            "' font-size='9' text-anchor='" +
            (w === 0 ? "start" : "end") +
            "' fill='var(--text-tertiary)'>" +
            p(a[w]) +
            "</text>"
          );
        })
        .join(""),
      f =
        "<div class='cp-legend'>" +
        r
          .map(function (w) {
            return (
              "<span class='cp-legend-item'><span class='cp-legend-dot' style='background:var(--" +
              w.color +
              ")'></span>" +
              p(w.label) +
              "</span>"
            );
          })
          .join("") +
        "</div>";
    return (
      "<div style='margin-top:.75rem'>" +
      f +
      "<svg viewBox='0 0 " +
      c +
      " " +
      l +
      "' class='cp-chart-svg' preserveAspectRatio='xMidYMid meet'>" +
      x +
      R +
      C +
      "</svg></div>"
    );
  }
  function Pr() {
    var e = Er(),
      t = e.reduce(function (r, n) {
        return r + (Number(n.value) || 0);
      }, 0),
      a = e.length
        ? e
            .map(function (r) {
              return (
                "<span class='cp-badge' style='margin-right:.4rem;border-color:var(--" +
                r.color +
                ")'>" +
                p(r.label) +
                ": " +
                r.value +
                "</span>"
              );
            })
            .join("")
        : "<span class='cp-stat-sub'>Connect a platform in Integrations to see it here.</span>";
    return (
      "<div class='cp-card'><div class='cp-section-title'>🏆 Total Problems Solved<span class='cp-stat-sub' style='font-weight:500'>Combined across every connected platform</span></div><div class='cp-stat-value' style='font-size:2.2rem'>" +
      t +
      "</div><div style='margin-top:.5rem'>" +
      a +
      "</div><div class='cp-stat-sub' style='margin-top:.5rem'>CodeChef and AtCoder aren't counted here — their public APIs only expose rating, not a solved-problem count.</div>" +
      Ir() +
      "</div>"
    );
  }
  function it() {
    try {
      (Ae(!1), He(!1));
    } catch {}
  }
  ((window.__cpBackgroundSync = it),
    (function () {
      if (!window.__ARISE_CP_BG_SYNC_SCHEDULED__) {
        window.__ARISE_CP_BG_SYNC_SCHEDULED__ = !0;
        var e = function () {
          it();
        };
        (typeof window.requestIdleCallback == "function"
          ? window.requestIdleCallback(e, { timeout: 4e3 })
          : setTimeout(e, 2e3),
          "serviceWorker" in navigator &&
            (navigator.serviceWorker.addEventListener("message", function (t) {
              t && t.data && t.data.type === "arise-cp-periodic-sync" && it();
            }),
            navigator.serviceWorker.ready
              .then(function (t) {
                !t ||
                  !t.periodicSync ||
                  !navigator.permissions ||
                  !navigator.permissions.query ||
                  navigator.permissions
                    .query({ name: "periodic-background-sync" })
                    .then(function (a) {
                      a &&
                        a.state === "granted" &&
                        t.periodicSync
                          .register("cp-sync", { minInterval: 720 * 60 * 1e3 })
                          .catch(function () {});
                    })
                    .catch(function () {});
              })
              .catch(function () {})));
      }
    })());
  function st(e, t) {
    ((te[e].status = "failed"), (te[e].error = t || "Sync failed."));
  }
  function aa() {
    var e = [];
    return (
      i.github.username && e.push("github"),
      i.leetcode.username && e.push("leetcode"),
      i.integrations.codeforces.username && e.push("codeforces"),
      i.integrations.codechef.username && e.push("codechef"),
      i.integrations.atcoder.username && e.push("atcoder"),
      i.integrations.codewars.username && e.push("codewars"),
      i.integrations.gfg.username && e.push("gfg"),
      e
    );
  }
  function ot() {
    var e = aa();
    return e.length
      ? e.some(function (t) {
          return te[t].status === "syncing";
        })
        ? "syncing"
        : e.some(function (t) {
              return te[t].status === "failed";
            })
          ? "failed"
          : "synced"
      : "none";
  }
  function Ae(e) {
    (i.github.username && De(i.github.username, e),
      i.leetcode.username && Ie(i.leetcode.username, e));
    var t = i.integrations.codeforces.username,
      a = i.integrations.codechef.username,
      r = i.integrations.atcoder.username;
    (t && je(t, e), a && Te(a, e), r && Ne(r, e));
    var n = i.integrations.codewars.username,
      o = i.integrations.gfg.username;
    (n && Me(n, e), o && Le(o, e), aa().length || g());
  }
  function p(e) {
    return String(e ?? "").replace(/[&<>"']/g, function (t) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[t];
    });
  }
  function pe(e, t) {
    var a = window.__ARISE_WIDGET_UTILS__;
    return a ? a.loadingHTML(e, t) : "<div class='cp-gh-loading'>" + e + "</div>";
  }
  function ra() {
    var e = window.__ARISE_WIDGET_UTILS__;
    return e ? e.skeletonProfileHTML() : "";
  }
  function na(e, t) {
    var a = window.__ARISE_WIDGET_UTILS__;
    return a ? a.skeletonCardsHTML(e, t) : "";
  }
  function cpRefreshError(state) {
    return state && state.error
      ? "<div class='uxa-error-state' role='alert'><div class='uxa-state-title'>Refresh failed</div><div class='uxa-state-desc'>Showing the last available data. " +
          p(state.error) +
          " Use Refresh to try again.</div></div>"
      : "";
  }
  function cpEmptyContests(name, action, state) {
    return (
      "<div class='cp-card'><div class='cp-section-title'>Live " +
      p(name) +
      " Contests</div><div class='uxa-empty-state'><div class='uxa-state-title'>No upcoming contests</div><div class='uxa-state-desc'>No " +
      p(name) +
      " contests are currently listed.</div></div><div class='cp-actions' style='margin-top:.75rem'><button class='cp-btn' data-action='" +
      action +
      "'" +
      (state.loading ? " disabled aria-busy='true'" : "") +
      ">" +
      (state.loading
        ? "<span class='uxa-spinner uxa-spinner--xs' aria-hidden='true'></span> Refreshing…"
        : "⟳ Refresh") +
      "</button></div>" +
      cpRefreshError(state) +
      "</div>"
    );
  }
  function Ge(e) {
    var t = i.platforms.filter(function (a) {
      return a.id === e;
    })[0];
    return t ? t.name : "Unknown";
  }
  function lt(e) {
    return i.ratings
      .filter(function (t) {
        return t.platformId === e;
      })
      .slice()
      .sort(function (t, a) {
        return t.date < a.date ? -1 : t.date > a.date ? 1 : 0;
      });
  }
  function Be(e) {
    var t = lt(e);
    return t.length ? t[t.length - 1].rating : null;
  }
  function ie(e) {
    var t = lt(e);
    return t.length
      ? t.reduce(function (a, r) {
          return Math.max(a, Number(r.rating) || 0);
        }, -1 / 0)
      : null;
  }
  function ia() {
    var e = I();
    return i.contests
      .filter(function (t) {
        return t.type === "upcoming" && t.date >= e;
      })
      .sort(function (t, a) {
        return t.date < a.date ? -1 : t.date > a.date ? 1 : 0;
      });
  }
  function ze() {
    return i.contests
      .filter(function (e) {
        return e.type === "past" || e.date < I();
      })
      .sort(function (e, t) {
        return e.date < t.date ? 1 : e.date > t.date ? -1 : 0;
      });
  }
  function sa(e) {
    var t = new Date(I()),
      a = new Date(e);
    return Math.round((a - t) / 864e5);
  }
  function oa(e) {
    var t = (function (h) {
      var b = String(h || "").split("-");
      if (b.length !== 3) return null;
      var m = new Date(Number(b[0]), Number(b[1]) - 1, Number(b[2]), 0, 0, 0, 0);
      return isNaN(m.getTime()) ? null : m;
    })(e);
    if (!t) return null;
    var a = new Date();
    if (t.getTime() <= a.getTime()) return null;
    var r = t.getFullYear() - a.getFullYear(),
      n = t.getMonth() - a.getMonth(),
      o = t.getDate() - a.getDate(),
      s = t.getHours() - a.getHours(),
      c = t.getMinutes() - a.getMinutes(),
      l = t.getSeconds() - a.getSeconds();
    if ((l < 0 && ((l += 60), c--), c < 0 && ((c += 60), s--), s < 0 && ((s += 24), o--), o < 0)) {
      var d = t.getMonth() - 1,
        u = t.getFullYear();
      (d < 0 && ((d = 11), u--), (o += new Date(u, d + 1, 0).getDate()), n--);
    }
    return (
      n < 0 && ((n += 12), r--),
      { years: r, months: n, days: o, hours: s, minutes: c, seconds: l }
    );
  }
  function se(e) {
    return /^https?:\/\//i.test(String(e || "").trim());
  }
  function ct(e) {
    return Math.round(10 * (Number(e) || 0)) / 10;
  }
  function la(e) {
    return (
      $.filter(function (t) {
        return t.key === e;
      })[0] || $[$.length - 1]
    );
  }
  function ae(e) {
    var t = Math.max(0, Math.round(Number(e) || 0)),
      a = Math.floor(t / 60),
      r = t % 60;
    return a <= 0 ? r + "m" : r === 0 ? a + "h" : a + "h " + r + "m";
  }
  function ca() {
    return i.activities.slice().sort(function (e, t) {
      return e.date < t.date ? 1 : e.date > t.date ? -1 : 0;
    });
  }
  function oe(e, t) {
    return i.activities.filter(function (a) {
      return a.date >= e && a.date <= t;
    });
  }
  function le(e) {
    return e.reduce(function (t, a) {
      return t + (Number(a.minutes) || 0);
    }, 0);
  }
  function Ve(e) {
    var t = {};
    return (
      $.forEach(function (a) {
        t[a.key] = 0;
      }),
      e.forEach(function (a) {
        var r = t.hasOwnProperty(a.category) ? a.category : "other";
        t[r] += Number(a.minutes) || 0;
      }),
      t
    );
  }
  function Se(e, t) {
    var a = new Date(e + "T00:00:00");
    return (a.setDate(a.getDate() + t), a.toISOString().slice(0, 10));
  }
  function dt(e) {
    var t = new Date(e + "T00:00:00"),
      a = t.getDay(),
      r = a === 0 ? -6 : 1 - a;
    return (t.setDate(t.getDate() + r), t.toISOString().slice(0, 10));
  }
  function da(e) {
    for (var t = I(), a = [], r = e - 1; r >= 0; r--) {
      var n = Se(t, -r),
        o = oe(n, n);
      a.push({ key: n, label: n.slice(5), full: n, total: le(o), byCategory: Ve(o) });
    }
    return a;
  }
  function ua(e) {
    for (var t = dt(I()), a = [], r = e - 1; r >= 0; r--) {
      var n = Se(t, -7 * r),
        o = Se(n, 6),
        s = oe(n, o);
      a.push({ key: n, label: n.slice(5), full: n + " to " + o, total: le(s), byCategory: Ve(s) });
    }
    return a;
  }
  function pa(e) {
    for (var t = new Date(), a = [], r = e - 1; r >= 0; r--) {
      var n = new Date(t.getFullYear(), t.getMonth() - r, 1),
        o = n.getFullYear(),
        s = n.getMonth(),
        c = o + "-" + String(s + 1).padStart(2, "0") + "-01",
        l = oe(c, new Date(o, s + 1, 0).toISOString().slice(0, 10)),
        d = n.toLocaleDateString(void 0, { month: "short" });
      a.push({
        key: c,
        label: d,
        full: n.toLocaleDateString(void 0, { month: "long", year: "numeric" }),
        total: le(l),
        byCategory: Ve(l)
      });
    }
    return a;
  }
  function Re(e, t, a) {
    try {
      var r = new Blob([t], { type: a || "text/plain" }),
        n = URL.createObjectURL(r),
        o = document.createElement("a");
      ((o.href = n),
        (o.download = e),
        document.body.appendChild(o),
        o.click(),
        document.body.removeChild(o),
        setTimeout(function () {
          URL.revokeObjectURL(n);
        }, 1e3));
    } catch {}
  }
  function cpResetSlot(s) {
    if (s) {
      s.__seq = (s.__seq || 0) + 1;
      if (s.__ctrl) {
        try {
          s.__ctrl.abort();
        } catch (_) {}
        s.__ctrl = null;
      }
      ((s.__activeHandle = null), (s.data = null), (s.error = null), (s.loading = !1));
    }
  }
  function Ee(e, t) {
    t = t || {};
    var a = function () {
      var ctrl = typeof AbortController === "function" ? new AbortController() : null,
        up = t.signal,
        fOpts = ctrl
          ? Object.assign({}, t.fetchOptions || {}, { signal: ctrl.signal })
          : t.fetchOptions;
      return new Promise(function (resolve, reject) {
        var done = !1,
          tmr = setTimeout(function () {
            finish(new Error("Request timed out — please try again."));
            if (ctrl)
              try {
                ctrl.abort();
              } catch (_) {}
          }, 15e3);
        function finish(err, value) {
          if (done) return;
          done = !0;
          clearTimeout(tmr);
          up &&
            typeof up.removeEventListener === "function" &&
            up.removeEventListener("abort", onUp);
          err ? reject(err) : resolve(value);
        }
        function onUp() {
          var err = new Error("Request cancelled.");
          ((err.name = "AbortError"), finish(err));
          if (ctrl)
            try {
              ctrl.abort();
            } catch (_) {}
        }
        if (up) {
          if (up.aborted) return onUp();
          typeof up.addEventListener === "function" &&
            up.addEventListener("abort", onUp, { once: !0 });
        }
        Promise.resolve()
          .then(function () {
            return done ? null : fetch(e, fOpts);
          })
          .then(function (r) {
            if (done) return null;
            if (!r.ok) {
              var n = t.errorFor ? t.errorFor(r.status) : "API error (" + r.status + ").",
                o = new Error(n);
              throw ((o.status = r.status), o);
            }
            return r.json();
          })
          .then(function (value) {
            finish(null, value);
          }, finish);
      });
    };
    return t.retry ? va(a, 2, 700) : a();
  }
  function We(e, sig) {
    return Ee(e, {
      signal: sig,
      fetchOptions: { headers: { Accept: "application/vnd.github+json" } },
      errorFor: function (t) {
        return t === 404
          ? "GitHub user not found."
          : t === 403
            ? "GitHub API rate limit reached — please try again shortly."
            : "GitHub API error (" + t + ").";
      }
    });
  }
  function Z(e) {
    var t = new Date(e).getTime();
    if (!isFinite(t)) return "";
    var a = Math.max(0, Date.now() - t),
      r = Math.floor(a / 6e4);
    if (r < 1) return "just now";
    if (r < 60) return r + "m ago";
    var n = Math.floor(r / 60);
    if (n < 24) return n + "h ago";
    var o = Math.floor(n / 24);
    if (o < 30) return o + "d ago";
    var s = Math.floor(o / 30);
    return s < 12 ? s + "mo ago" : Math.floor(s / 12) + "y ago";
  }
  function jr(e) {
    var t = {},
      a = 0;
    e.forEach(function (n) {
      if (n.language && !n.fork) {
        var o = Number(n.size) || 0;
        ((t[n.language] = (t[n.language] || 0) + o), (a += o));
      }
    });
    var r = Object.keys(t).map(function (n) {
      return { language: n, bytes: t[n], pct: a ? Math.round((t[n] / a) * 1e3) / 10 : 0 };
    });
    return (
      r.sort(function (n, o) {
        return o.bytes - n.bytes;
      }),
      r.slice(0, 6)
    );
  }
  function Tr(e) {
    var t = {};
    e.forEach(function (s) {
      s.type === "PushEvent" && s.created_at && (t[s.created_at.slice(0, 10)] = !0);
    });
    var a = 0,
      r = new Date();
    r.setHours(0, 0, 0, 0);
    for (var n = r.toISOString().slice(0, 10); ;) {
      var o = r.toISOString().slice(0, 10);
      if (!t[o]) {
        if (o === n) {
          r.setDate(r.getDate() - 1);
          continue;
        }
        break;
      }
      (a++, r.setDate(r.getDate() - 1));
    }
    return a;
  }
  function Nr(e) {
    var t = (e.repo && e.repo.name) || "",
      a = Z(e.created_at),
      r = "https://github.com/" + t;
    switch (e.type) {
      case "PushEvent":
        var n = (e.payload && e.payload.commits && e.payload.commits.length) || 0;
        return {
          icon: "⬆",
          text: "Pushed " + n + (n === 1 ? " commit" : " commits") + " to " + t,
          when: a,
          url: r
        };
      case "PullRequestEvent":
        return {
          icon: "🔀",
          text: ((e.payload && e.payload.action) || "updated") + " a pull request in " + t,
          when: a,
          url: r + "/pulls"
        };
      case "IssuesEvent":
        return {
          icon: "🐛",
          text: ((e.payload && e.payload.action) || "updated") + " an issue in " + t,
          when: a,
          url: r + "/issues"
        };
      case "CreateEvent":
        return {
          icon: "✨",
          text: "Created " + ((e.payload && e.payload.ref_type) || "a ref") + " in " + t,
          when: a,
          url: r
        };
      case "WatchEvent":
        return { icon: "⭐", text: "Starred " + t, when: a, url: r };
      case "ForkEvent":
        return { icon: "🍴", text: "Forked " + t, when: a, url: r };
      case "PullRequestReviewEvent":
        return { icon: "👀", text: "Reviewed a pull request in " + t, when: a, url: r + "/pulls" };
      default:
        return {
          icon: "•",
          text: String(e.type || "").replace(/Event$/, "") + " in " + t,
          when: a,
          url: r
        };
    }
  }
  function De(e, t) {
    if (!e) return;
    if (D.loading && D.__activeHandle === e && !t) return;
    if (D.__ctrl) {
      try {
        D.__ctrl.abort();
      } catch (_) {}
      D.__ctrl = null;
    }
    var mySeq = (D.__seq = (D.__seq || 0) + 1);
    D.__activeHandle = e;
    var a = t ? null : Qt.read(e);
    if (a && Date.now() - a.fetchedAt < ur)
      return ((D.data = a), (D.loading = !1), (D.error = null), void g());
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    D.__ctrl = ctrl;
    var sig = ctrl ? ctrl.signal : void 0;
    (a && a.username === e && (D.data = a),
      (D.loading = !0),
      (D.error = null),
      rt("github"),
      g(),
      Promise.all([
        We(ke + "/users/" + encodeURIComponent(e), sig),
        We(ke + "/users/" + encodeURIComponent(e) + "/repos?per_page=100&sort=updated", sig),
        We(ke + "/users/" + encodeURIComponent(e) + "/events/public?per_page=100", sig)
      ])
        .then(function (r) {
          if (mySeq !== D.__seq) return;
          D.__ctrl = null;
          var n = r[0],
            o = Array.isArray(r[1]) ? r[1] : [],
            s = Array.isArray(r[2]) ? r[2] : [],
            c = o
              .slice()
              .filter(function (d) {
                return !d.fork;
              })
              .sort(function (d, u) {
                return (Number(u.stargazers_count) || 0) - (Number(d.stargazers_count) || 0);
              })
              .slice(0, 6),
            l = {
              fetchedAt: Date.now(),
              username: e,
              profile: n,
              repoCount: o.length,
              languages: jr(o),
              streak: Tr(s),
              totalStars: o.reduce(function (d, u) {
                return d + (Number(u.stargazers_count) || 0);
              }, 0),
              totalForks: o.reduce(function (d, u) {
                return d + (Number(u.forks_count) || 0);
              }, 0),
              recentPushCount: s.filter(function (d) {
                return d.type === "PushEvent";
              }).length,
              topRepos: c,
              activity: s.slice(0, 10).map(Nr)
            };
          (Qt.write(e, l), (D.data = l), (D.loading = !1), (D.error = null), nt("github"), g());
        })
        .catch(function (r) {
          if (mySeq !== D.__seq) return;
          ((D.__ctrl = null),
            (D.loading = !1),
            (D.error = (r && r.message) || "Couldn't reach GitHub."),
            st("github", D.error),
            g());
        }));
  }
  function va(e, t, a) {
    return (
      (t = t ?? 2),
      (a = a ?? 700),
      e().catch(function (r) {
        var n,
          o = !r || r.status == null || r.status === 429 || r.status >= 500;
        if (r && r.name === "AbortError") throw r;
        if (t > 0 && o)
          return ((n = a),
          new Promise(function (s) {
            setTimeout(s, n);
          })).then(function () {
            return va(e, t - 1, 2 * a);
          });
        throw r;
      })
    );
  }
  function Ye(e, sig) {
    return Ee(e, {
      signal: sig,
      retry: !0,
      errorFor: function (t) {
        return t === 404
          ? "LeetCode user not found — or the community LeetCode API is temporarily down. Double-check the username, or try again in a minute."
          : t === 429
            ? "LeetCode API rate limit reached — please try again shortly."
            : "LeetCode API error (" + t + ").";
      }
    });
  }
  function re(e) {
    var t = Number(e);
    return isFinite(t) ? t : 0;
  }
  function Mr(e) {
    return e ? (e <= 1 ? 1 : e <= 3 ? 2 : e <= 6 ? 3 : 4) : 0;
  }
  function Ie(e, t) {
    if (!e) return;
    if (E.loading && E.__activeHandle === e && !t) return;
    if (E.__ctrl) {
      try {
        E.__ctrl.abort();
      } catch (_) {}
      E.__ctrl = null;
    }
    var mySeq = (E.__seq = (E.__seq || 0) + 1);
    E.__activeHandle = e;
    var a = t ? null : $t.read(e);
    if (a && Date.now() - a.fetchedAt < vr)
      return ((E.data = a), (E.loading = !1), (E.error = null), void g());
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    E.__ctrl = ctrl;
    var sig = ctrl ? ctrl.signal : void 0;
    (a && a.username === e && (E.data = a),
      (E.loading = !0),
      (E.error = null),
      rt("leetcode"),
      g(),
      Promise.all([
        Ye(xe + "/userProfile/" + encodeURIComponent(e), sig),
        Ye(xe + "/" + encodeURIComponent(e) + "/contest", sig).catch(function () {
          return null;
        }),
        Ye(xe + "/" + encodeURIComponent(e) + "/calendar", sig).catch(function () {
          return null;
        })
      ])
        .then(function (r) {
          if (mySeq !== E.__seq) return;
          E.__ctrl = null;
          var n = r[0] || {},
            o = r[1] || {},
            s = r[2] || {},
            c = {
              totalSolved: re(n.totalSolved),
              totalQuestions: re(n.totalQuestions),
              easySolved: re(n.easySolved),
              totalEasy: re(n.totalEasy),
              mediumSolved: re(n.mediumSolved),
              totalMedium: re(n.totalMedium),
              hardSolved: re(n.hardSolved),
              totalHard: re(n.totalHard),
              acceptanceRate: n.acceptanceRate != null ? ct(n.acceptanceRate) : null,
              ranking: n.ranking != null ? n.ranking : null,
              reputation: n.reputation != null ? n.reputation : null,
              contributionPoints: n.contributionPoint != null ? n.contributionPoint : null
            },
            l = Array.isArray(o.contestParticipation) ? o.contestParticipation : [],
            d = {
              rating: o.contestRating != null ? Math.round(Number(o.contestRating)) : null,
              globalRanking: o.contestGlobalRanking != null ? o.contestGlobalRanking : null,
              topPercentage: o.contestTopPercentage != null ? ct(o.contestTopPercentage) : null,
              attended: o.contestAttend != null ? o.contestAttend : l.length,
              history: l
                .map(function (b) {
                  return {
                    title: (b.contest && b.contest.title) || "Contest",
                    date:
                      b.contest && b.contest.startTime
                        ? new Date(1e3 * Number(b.contest.startTime)).toISOString().slice(0, 10)
                        : "",
                    rating: b.rating != null ? Math.round(Number(b.rating)) : null,
                    ranking: b.ranking != null ? b.ranking : null
                  };
                })
                .filter(function (b) {
                  return b.rating != null && b.date;
                })
                .sort(function (b, m) {
                  return b.date < m.date ? -1 : b.date > m.date ? 1 : 0;
                })
            },
            u = (function (b) {
              var m = {};
              try {
                var v = typeof b == "string" ? JSON.parse(b) : b || {};
                Object.keys(v).forEach(function (ee) {
                  var X = 1e3 * Number(ee);
                  if (isFinite(X)) {
                    var fe = new Date(X).toISOString().slice(0, 10);
                    m[fe] = (m[fe] || 0) + (Number(v[ee]) || 0);
                  }
                });
              } catch {}
              var y = Object.keys(m).length,
                k = 0,
                R = new Date();
              R.setUTCHours(0, 0, 0, 0);
              for (var x = R.toISOString().slice(0, 10); ;) {
                var C = R.toISOString().slice(0, 10);
                if (!m[C]) {
                  if (C === x) {
                    R.setUTCDate(R.getUTCDate() - 1);
                    continue;
                  }
                  break;
                }
                (k++, R.setUTCDate(R.getUTCDate() - 1));
              }
              var f = 0,
                w = 0,
                N = new Date();
              (N.setUTCHours(0, 0, 0, 0), N.setUTCDate(N.getUTCDate() - 370));
              for (var G = 0; G < 371; G++) {
                var V = N.toISOString().slice(0, 10);
                (m[V] ? ++w > f && (f = w) : (w = 0), N.setUTCDate(N.getUTCDate() + 1));
              }
              k > f && (f = k);
              var B = [],
                M = new Date();
              (M.setUTCHours(0, 0, 0, 0), M.setUTCDate(M.getUTCDate() - 370));
              for (var W = 0; W < 371; W++) {
                var q = M.toISOString().slice(0, 10);
                (B.push({ date: q, count: m[q] || 0 }), M.setUTCDate(M.getUTCDate() + 1));
              }
              return { map: m, totalActiveDays: y, currentStreak: k, bestStreak: f, cells: B };
            })(s.submissionCalendar),
            h = {
              fetchedAt: Date.now(),
              username: e,
              profile: n,
              solved: c,
              contest: d,
              heatmap: u
            };
          ($t.write(e, h), (E.data = h), (E.loading = !1), (E.error = null), nt("leetcode"), g());
        })
        .catch(function (r) {
          if (mySeq !== E.__seq) return;
          ((E.__ctrl = null),
            (E.loading = !1),
            (E.error =
              (r && r.message) ||
              "Couldn't reach LeetCode's community API right now — it may be temporarily down. Please try again shortly."),
            st("leetcode", E.error),
            g());
        }));
  }
  function K(e) {
    return {
      read: function (t) {
        try {
          var a = localStorage.getItem(e);
          if (!a) return null;
          var r = JSON.parse(a);
          return (r && r[t.toLowerCase()]) || null;
        } catch {
          return null;
        }
      },
      write: function (t, a) {
        try {
          var r = localStorage.getItem(e),
            n = r ? JSON.parse(r) : {};
          ((n[t.toLowerCase()] = a), localStorage.setItem(e, JSON.stringify(n)));
        } catch {}
      }
    };
  }
  function ce(e, t, a) {
    return Ee(e, {
      retry: a,
      errorFor: function (r) {
        return r === 404
          ? a
            ? t +
              " (Could also mean this community-hosted API is temporarily down — try again shortly.)"
            : t
          : r === 429
            ? "Rate limit reached — please try again shortly."
            : "API error (" + r + ").";
      }
    });
  }
  function Pe(e, t, a, r, n, o, s) {
    if (!a) return;
    if (t.loading && t.__activeHandle === a && !r) return;
    var mySeq = (t.__seq = (t.__seq || 0) + 1);
    t.__activeHandle = a;
    var c = s ?? mr,
      l = r ? null : e.read(a);
    if (l && Date.now() - l.fetchedAt < c)
      return ((t.data = l), (t.loading = !1), (t.error = null), void g());
    (l && l.username === a && (t.data = l),
      (t.loading = !0),
      (t.error = null),
      o && rt(o),
      g(),
      n(a)
        .then(function (d) {
          if (mySeq !== t.__seq) return;
          ((d.fetchedAt = Date.now()),
            (d.username = a),
            e.write(a, d),
            (t.data = d),
            (t.loading = !1),
            (t.error = null),
            o && nt(o),
            g());
        })
        .catch(function (d) {
          if (mySeq !== t.__seq) return;
          ((t.loading = !1),
            (t.error =
              (d && d.message) ||
              (o === "codechef"
                ? "Couldn't reach CodeChef's community API right now — it may be temporarily down. Please try again shortly."
                : "Couldn't reach the platform right now.")),
            o && st(o, t.error),
            g());
        }));
  }
  function ma(e) {
    return Promise.all([
      ce(Fe + "/user.info?handles=" + encodeURIComponent(e), "Codeforces handle not found."),
      ce(Fe + "/user.rating?handle=" + encodeURIComponent(e), "Codeforces handle not found."),
      ce(
        Fe + "/user.status?handle=" + encodeURIComponent(e) + "&from=1&count=10000",
        "Codeforces handle not found."
      ).catch(function () {
        return { status: "FAILED", result: [] };
      })
    ]).then(function (t) {
      var a = t[0],
        r = t[1],
        n = t[2];
      if (a.status !== "OK" || !a.result || !a.result[0])
        throw new Error("Codeforces handle not found.");
      var o = a.result[0],
        s = (r.status === "OK" && Array.isArray(r.result) ? r.result : []).map(function (h) {
          return {
            title: h.contestName || "Contest",
            date: new Date(1e3 * Number(h.ratingUpdateTimeSeconds)).toISOString().slice(0, 10),
            rating: Number(h.newRating),
            ranking: h.rank != null ? h.rank : null,
            delta: Number(h.newRating) - Number(h.oldRating)
          };
        }),
        c = n.status === "OK" && Array.isArray(n.result) ? n.result : [],
        l = c.slice(0, 15).map(function (h) {
          var b = h.problem || {};
          return {
            id: h.id,
            name: b.name || "Problem",
            index: b.index || "",
            contestId: b.contestId || null,
            rating: b.rating != null ? Number(b.rating) : null,
            verdict: h.verdict || "UNKNOWN",
            language: h.programmingLanguage || "",
            time: 1e3 * Number(h.creationTimeSeconds)
          };
        }),
        d = {};
      c.forEach(function (h) {
        if (h && h.verdict === "OK") {
          var b = h.problem || {};
          d[(b.contestId != null ? b.contestId : "") + "-" + (b.index || "")] = !0;
        }
      });
      var u = n.status === "OK" ? Object.keys(d).length : null;
      return {
        profile: {
          rating: o.rating != null ? Number(o.rating) : null,
          maxRating: o.maxRating != null ? Number(o.maxRating) : null,
          rank: o.rank || null,
          maxRank: o.maxRank || null,
          avatar: o.titlePhoto || o.avatar || null,
          country: o.country || null,
          solvedCount: u
        },
        history: s,
        submissions: l
      };
    });
  }
  function je(e, t) {
    Pe(fr, P, e, t, ma, "codeforces");
  }
  function fa(e) {
    return ce(tt + "/handle/" + encodeURIComponent(e), "CodeChef handle not found.", !0).then(
      function (t) {
        if (t && t.success === !1) throw new Error(t.message || "CodeChef handle not found.");
        var a = (Array.isArray(t.ratingData) ? t.ratingData : [])
          .map(function (r) {
            var n = Number(r.getyear),
              o = Number(r.getmonth),
              s = Number(r.getday),
              c =
                isFinite(n) && isFinite(o) && isFinite(s)
                  ? n + "-" + String(o).padStart(2, "0") + "-" + String(s).padStart(2, "0")
                  : "";
            return {
              title: r.name || "Contest",
              date: c,
              rating: Number(r.rating),
              ranking: r.rank != null ? r.rank : null
            };
          })
          .filter(function (r) {
            return r.date && isFinite(r.rating);
          });
        return {
          profile: {
            rating: t.currentRating != null ? Number(t.currentRating) : null,
            maxRating: t.highestRating != null ? Number(t.highestRating) : null,
            stars: t.stars || null,
            globalRank: t.globalRank != null ? t.globalRank : null,
            countryRank: t.countryRank != null ? t.countryRank : null,
            avatar: t.profile || null,
            countryName: t.countryName || null
          },
          history: a
        };
      }
    );
  }
  function Te(e, t) {
    Pe(gr, j, e, t, fa, "codechef", Xt);
  }
  function ga(e) {
    return ce(
      "/api/public-api/atcoder/users/" + encodeURIComponent(e) + "/history/json",
      "AtCoder handle not found."
    ).then(function (t) {
      if (!Array.isArray(t)) throw new Error("AtCoder handle not found.");
      var a = t.filter(function (s) {
          return s && s.IsRated;
        }),
        r = a
          .map(function (s) {
            return {
              title: s.ContestNameEn || s.ContestName || "Contest",
              date: s.EndTime ? String(s.EndTime).slice(0, 10) : "",
              rating: Number(s.NewRating),
              ranking: s.Place != null ? s.Place : null,
              performance: s.Performance != null ? s.Performance : null
            };
          })
          .filter(function (s) {
            return s.date && isFinite(s.rating);
          }),
        n = r.length ? r[r.length - 1] : null,
        o = r.reduce(function (s, c) {
          return Math.max(s, c.rating);
        }, -1 / 0);
      return {
        profile: {
          rating: n ? n.rating : null,
          maxRating: isFinite(o) ? o : null,
          contestsAttended: a.length
        },
        history: r
      };
    });
  }
  function Ne(e, t) {
    Pe(hr, T, e, t, ga, "atcoder");
  }
  function ha(e) {
    return ce(yr + "/users/" + encodeURIComponent(e), "Codewars username not found.", !0).then(
      function (t) {
        var a = (t && t.ranks && t.ranks.overall) || {},
          r = (t && t.codeChallenges) || {};
        return {
          profile: {
            username: t.username || "",
            name: t.name || null,
            honor: isFinite(t.honor) ? t.honor : null,
            rank: a.rank != null ? a.rank : null,
            rankName: a.name || null,
            rankColor: a.color || null,
            leaderboardPosition: t.leaderboardPosition != null ? t.leaderboardPosition : null,
            totalCompleted: isFinite(r.totalCompleted) ? r.totalCompleted : null,
            totalAuthored: isFinite(r.totalAuthored) ? r.totalAuthored : null,
            clan: t.clan || null
          }
        };
      }
    );
  }
  function Me(e, t) {
    Pe(br, _, e, t, ha, "codewars");
  }
  function ba(e) {
    return ce(kr + "/user?userName=" + encodeURIComponent(e), "GFG username not found.", !0).then(
      function (t) {
        var a = (t && (t.info || t)) || {};
        return {
          profile: {
            username: a.userName || a.username || e,
            codingScore: isFinite(a.codingScore) ? a.codingScore : null,
            totalSolved: isFinite(a.totalProblemsSolved)
              ? a.totalProblemsSolved
              : isFinite(a.total_problems_solved)
                ? a.total_problems_solved
                : null,
            instituteRank: a.instituteRank != null ? a.instituteRank : null,
            currentStreak: isFinite(a.currentStreak) ? a.currentStreak : null,
            maxStreak: isFinite(a.maxStreak) ? a.maxStreak : null,
            monthlyScore: isFinite(a.monthlyScore) ? a.monthlyScore : null,
            institute: a.institute || null
          }
        };
      }
    );
  }
  function Le(e, t) {
    Pe(wr, L, e, t, ba, "gfg");
  }
  function ut(e) {
    if (!U.loading) {
      var t = e ? null : Zt.read("list");
      if (t && Date.now() - t.fetchedAt < 18e5)
        return ((U.data = t), (U.loading = !1), (U.error = null), void g());
      ((U.loading = !0),
        (U.error = null),
        g(),
        Ee(Fe + "/contest.list?gym=false", {
          errorFor: function () {
            return "Couldn't reach Codeforces.";
          }
        })
          .then(function (a) {
            if (a.status !== "OK") throw new Error("Couldn't load the Codeforces contest list.");
            var r = {
              fetchedAt: Date.now(),
              list: a.result
                .filter(function (n) {
                  return n.phase === "BEFORE";
                })
                .sort(function (n, o) {
                  return n.startTimeSeconds - o.startTimeSeconds;
                })
                .slice(0, 5)
                .map(function (n) {
                  return { id: n.id, name: n.name, startTimeSeconds: n.startTimeSeconds };
                })
            };
            (Zt.write("list", r), (U.data = r), (U.loading = !1), (U.error = null), g());
          })
          .catch(function (a) {
            ((U.loading = !1), (U.error = (a && a.message) || "Couldn't reach Codeforces."), g());
          }));
    }
  }
  function Lr() {
    var e = U;
    if (e.loading && !e.data)
      return (
        "<div class='cp-card'>" +
        na(3, { sub: !1 }) +
        pe("Fetching live Codeforces contests…", { inline: !0 }) +
        "</div>"
      );
    if (e.error && !e.data)
      return (
        "<div class='cp-card'><div class='cp-section-title'>Live Codeforces Contests</div><div class='cp-stat-sub' role='alert' style='margin-bottom:.5rem'>" +
        p(e.error) +
        "</div><button class='cp-btn' data-action='cf-upcoming-refresh'>Try again</button></div>"
      );
    var t = (e.data && e.data.list) || [];
    if (!t.length) return e.data ? cpEmptyContests("Codeforces", "cf-upcoming-refresh", e) : "";
    var a = {};
    i.contests.forEach(function (s) {
      s.cfId && (a[s.cfId] = !0);
    });
    var r = function (s) {
        var c = 1e3 * s - Date.now();
        if (c <= 0) return "Starting now";
        var l = Math.round(c / 6e4);
        if (l < 60) return "in " + l + (l === 1 ? " minute" : " minutes");
        var d = Math.round(c / 36e5);
        if (d < 48) return "in " + d + (d === 1 ? " hour" : " hours");
        var u = Math.round(c / 864e5);
        return "in " + u + (u === 1 ? " day" : " days");
      },
      n = t.length
        ? "<div class='cp-stat-sub' style='margin:-.35rem 0 .75rem;font-weight:600;color:var(--chart-1)'>⏳ Next contest — " +
          p(t[0].name) +
          " " +
          r(t[0].startTimeSeconds) +
          "</div>"
        : "",
      o = t
        .map(function (s) {
          var c = new Date(1e3 * s.startTimeSeconds).toISOString().slice(0, 10),
            l = r(s.startTimeSeconds),
            d = !!a[s.id];
          return (
            "<div class='cp-sub-card' style='border-left-color:var(--chart-1)'><div class='cp-sub-head'><strong>" +
            p(s.name) +
            "</strong></div><div class='cp-stat-sub' style='margin:0 0 .5rem'>" +
            c +
            " · Codeforces · <b>" +
            l +
            "</b></div>" +
            (d
              ? "<span class='cp-badge' data-tone='success'>✓ In your calendar</span>"
              : "<button class='cp-btn cp-btn-primary' data-action='cf-upcoming-add' data-cid='" +
                s.id +
                "'>+ Add to calendar</button>") +
            "</div>"
          );
        })
        .join("");
    return (
      "<div class='cp-card'><div class='cp-section-title'>Live Codeforces Contests<span class='cp-stat-sub' style='font-weight:500'>Next scheduled rounds, pulled straight from the Codeforces API</span></div><div class='cp-actions' style='margin-bottom:.75rem'><button class='cp-btn' data-action='cf-upcoming-refresh'" +
      (e.loading ? " disabled aria-busy='true'" : "") +
      ">" +
      (e.loading
        ? "<span class='uxa-spinner uxa-spinner--xs' aria-hidden='true'></span> Refreshing…"
        : "⟳ Refresh") +
      "</button></div>" +
      cpRefreshError(e) +
      n +
      "<div class='cp-sub-grid'>" +
      o +
      "</div></div>"
    );
  }
  function pt(e) {
    if (!F.loading) {
      var t = e ? null : ea.read("list");
      if (t && Date.now() - t.fetchedAt < 18e5)
        return ((F.data = t), (F.loading = !1), (F.error = null), void g());
      ((F.loading = !0),
        (F.error = null),
        g(),
        Ee(tt + "/contests", {
          errorFor: function () {
            return "Couldn't reach CodeChef.";
          }
        })
          .then(function (a) {
            var r = ((a && a.future_contests) || [])
                .map(function (o) {
                  var s = o.contest_start_date_iso || o.contest_start_date || "",
                    c = new Date(s);
                  return {
                    code: o.contest_code || o.code || "",
                    name: o.contest_name || o.name || "Contest",
                    startRaw: s,
                    startDate: isNaN(c.getTime())
                      ? String(s).slice(0, 10)
                      : c.toISOString().slice(0, 10)
                  };
                })
                .filter(function (o) {
                  return o.startDate && o.code;
                })
                .sort(function (o, s) {
                  return o.startDate < s.startDate ? -1 : 1;
                })
                .slice(0, 5),
              n = { fetchedAt: Date.now(), list: r };
            (ea.write("list", n), (F.data = n), (F.loading = !1), (F.error = null), g());
          })
          .catch(function (a) {
            ((F.loading = !1),
              (F.error =
                (a && a.message) ||
                "Couldn't reach CodeChef's community contest list right now — it may be temporarily down."),
              g());
          }));
    }
  }
  function _r() {
    var e = F;
    if (e.loading && !e.data)
      return (
        "<div class='cp-card'>" +
        na(3, { sub: !1 }) +
        pe("Fetching live CodeChef contests…", { inline: !0 }) +
        "</div>"
      );
    if (e.error && !e.data)
      return (
        "<div class='cp-card'><div class='cp-section-title'>Live CodeChef Contests</div><div class='cp-stat-sub' role='alert' style='margin-bottom:.5rem'>" +
        p(e.error) +
        "</div><button class='cp-btn' data-action='cc-upcoming-refresh'>Try again</button></div>"
      );
    var t = (e.data && e.data.list) || [];
    if (!t.length) return e.data ? cpEmptyContests("CodeChef", "cc-upcoming-refresh", e) : "";
    var a = {};
    wa().forEach(function (n) {
      n.ccCode && (a[n.ccCode] = !0);
    });
    var r = t
      .map(function (n) {
        var o = !!a[n.code];
        return (
          "<div class='cp-sub-card' style='border-left-color:var(--chart-2)'><div class='cp-sub-head'><strong>" +
          p(n.name) +
          "</strong></div><div class='cp-stat-sub' style='margin:0 0 .5rem'>" +
          p(n.startDate) +
          " · CodeChef</div>" +
          (o
            ? "<span class='cp-badge' data-tone='success'>✓ In your calendar</span>"
            : "<button class='cp-btn cp-btn-primary' data-action='cc-upcoming-add' data-ccode='" +
              p(n.code) +
              "'>+ Add to calendar</button>") +
          "</div>"
        );
      })
      .join("");
    return (
      "<div class='cp-card'><div class='cp-section-title'>Live CodeChef Contests<span class='cp-stat-sub' style='font-weight:500'>Next scheduled rounds, pulled from a community CodeChef contest-list API</span></div><div class='cp-actions' style='margin-bottom:.75rem'><button class='cp-btn' data-action='cc-upcoming-refresh'" +
      (e.loading ? " disabled aria-busy='true'" : "") +
      ">" +
      (e.loading
        ? "<span class='uxa-spinner uxa-spinner--xs' aria-hidden='true'></span> Refreshing…"
        : "⟳ Refresh") +
      "</button></div>" +
      cpRefreshError(e) +
      "<div class='cp-sub-grid'>" +
      r +
      "</div></div>"
    );
  }
  function ya(e) {
    return String(e ?? "")
      .replace(/[\\;,]/g, function (t) {
        return "\\" + t;
      })
      .replace(/\r?\n/g, "\\n");
  }
  function Hr(e) {
    var t = (e.date || I()).replace(/-/g, ""),
      a = e.id + "-cptracker";
    return (
      `BEGIN:VCALENDAR\r
VERSION:2.0\r
PRODID:-//CP Tracker//EN\r
CALSCALE:GREGORIAN\r
BEGIN:VEVENT\r
UID:` +
      a +
      `\r
DTSTAMP:` +
      t +
      `T000000Z\r
DTSTART;VALUE=DATE:` +
      t +
      `\r
SUMMARY:` +
      ya(e.name || "Contest") +
      `\r
DESCRIPTION:` +
      ya((e.platform || "") + (e.notes ? " - " + e.notes : "")) +
      `\r
` +
      (e.joinUrl
        ? "URL:" +
          e.joinUrl +
          `\r
`
        : "") +
      `END:VEVENT\r
END:VCALENDAR\r
`
    );
  }
  function Ur() {
    var e = {};
    return (
      i.problems.forEach(function (t) {
        (t.tags || []).forEach(function (a) {
          (a = (a || "").trim()) && (e[a] = (e[a] || 0) + 1);
        });
      }),
      Object.keys(e)
        .map(function (t) {
          return { tag: t, count: e[t] };
        })
        .sort(function (t, a) {
          return t.count - a.count;
        })
    );
  }
  function Fr() {
    var e = Ur();
    if (!e.length)
      return "<div class='cp-card'><div class='cp-section-title'>Weak Topics</div><div class='cp-empty'>Add tags to your problems (e.g. dp, graphs) to see which topics need more practice.</div></div>";
    function t(n) {
      return "<span class='cp-badge'>" + p(n.tag) + " · " + n.count + "</span>";
    }
    var a = e.slice(0, 5),
      r = e.slice(-5).reverse();
    return (
      "<div class='cp-card'><div class='cp-section-title'>Weak Topics<span class='cp-stat-sub' style='font-weight:500'>Based on tags logged on your solved problems — least practiced first</span></div><div style='display:flex;flex-wrap:wrap;gap:.4rem;margin-bottom:.75rem'>" +
      a.map(t).join("") +
      "</div><div class='cp-stat-sub' style='margin-bottom:.3rem'>Strongest areas</div><div style='display:flex;flex-wrap:wrap;gap:.4rem'>" +
      r.map(t).join("") +
      "</div></div>"
    );
  }
  function Or() {
    var e = H,
      t =
        "<option value=''>All platforms</option>" +
        i.platforms
          .map(function (r) {
            return (
              "<option value='" +
              r.id +
              "'" +
              (e.platform === r.id ? " selected" : "") +
              ">" +
              p(r.name) +
              "</option>"
            );
          })
          .join(""),
      a = ["", "Easy", "Medium", "Hard", "Unrated"]
        .map(function (r) {
          return (
            "<option value='" +
            r +
            "'" +
            (e.difficulty === r ? " selected" : "") +
            ">" +
            (r || "All difficulties") +
            "</option>"
          );
        })
        .join("");
    return (
      "<div class='cp-card'><div class='cp-section-title'>Search &amp; Filter</div><div class='cp-form-row'><div style='flex:2;min-width:200px'><label>Search title / tags</label><input class='cp-input' type='text' id='cp-prob-filter-search' value='" +
      p(e.search) +
      "' placeholder='e.g. binary search' /></div><div><label>Platform</label><select class='cp-input' id='cp-prob-filter-platform'>" +
      t +
      "</select></div><div><label>Difficulty</label><select class='cp-input' id='cp-prob-filter-difficulty'>" +
      a +
      "</select></div><div><label>Exact tag</label><input class='cp-input' type='text' id='cp-prob-filter-tag' value='" +
      p(e.tag) +
      "' placeholder='e.g. dp' /></div></div><div class='cp-actions' style='margin-top:.6rem'><button class='cp-btn cp-btn-primary' data-action='apply-problem-filter'>Apply Filter</button><button class='cp-btn' data-action='clear-problem-filters'>Clear</button></div></div>"
    );
  }
  function Gr(e) {
    for (var t = [], a = [], r = "", n = !1, o = 0; o < e.length; o++) {
      var s = e[o];
      n
        ? s === '"'
          ? e[o + 1] === '"'
            ? ((r += '"'), o++)
            : (n = !1)
          : (r += s)
        : s === '"'
          ? (n = !0)
          : s === ","
            ? (a.push(r), (r = ""))
            : s ===
                `
`
              ? (a.push(r), t.push(a), (a = []), (r = ""))
              : s !== "\r" && (r += s);
    }
    return ((r.length || a.length) && (a.push(r), t.push(a)), t);
  }
  function Br(e) {
    if (e) {
      var t = new FileReader();
      ((t.onload = function (a) {
        try {
          var r = Gr(String(a.target.result));
          if (!r.length) throw new Error("empty");
          for (
            var n = r[0].map(function (y) {
                return (y || "").trim().toLowerCase();
              }),
              o = {
                date: n.indexOf("date"),
                platform: n.indexOf("platform"),
                title: n.indexOf("title"),
                difficulty: n.indexOf("difficulty"),
                tags: n.indexOf("tags"),
                url: n.indexOf("url")
              },
              s = 0,
              c = 1;
            c < r.length;
            c++
          ) {
            var l = r[c];
            if (
              l.length &&
              !l.every(function (y) {
                return !y;
              })
            ) {
              var d = o.title > -1 ? l[o.title] : "";
              if (d) {
                var u = o.platform > -1 ? l[o.platform] : "",
                  h = i.platforms.filter(function (y) {
                    return y.name.toLowerCase() === String(u || "").toLowerCase();
                  })[0],
                  b = o.tags > -1 ? l[o.tags] : "",
                  m = b
                    ? b
                        .split("|")
                        .map(function (y) {
                          return y.trim();
                        })
                        .filter(Boolean)
                    : [],
                  v = o.difficulty > -1 ? l[o.difficulty] : "";
                (["Easy", "Medium", "Hard", "Unrated"].indexOf(v) === -1 && (v = "Unrated"),
                  i.problems.push({
                    id: z(),
                    date: (o.date > -1 && l[o.date]) || I(),
                    platform: h ? h.id : "",
                    difficulty: v,
                    title: d,
                    tags: m,
                    url: o.url > -1 ? l[o.url] : ""
                  }),
                  s++);
              }
            }
          }
          if (!s)
            return void alert(
              "No valid rows found in that CSV. Expected columns: Date, Platform, Title, Difficulty, Tags, URL."
            );
          (A(), g(), alert("Imported " + s + " problem(s)."));
        } catch {
          alert(
            "Couldn't read that CSV file. Make sure it matches the exported format (Date, Platform, Title, Difficulty, Tags, URL)."
          );
        }
      }),
        t.readAsText(e));
    }
  }
  function wa() {
    return i.contests;
  }
  function vt(e) {
    return e.length
      ? "<div style='overflow-x:auto'><table class='cp-table'><thead><tr><th>Contest</th><th>Date</th><th>Rank</th><th>Rating</th></tr></thead><tbody>" +
          e
            .slice()
            .reverse()
            .slice(0, 15)
            .map(function (t) {
              return (
                "<tr><td>" +
                p(t.title) +
                "</td><td class='num'>" +
                p(t.date) +
                "</td><td class='num'>" +
                (t.ranking != null ? "#" + t.ranking : "—") +
                "</td><td class='num'>" +
                t.rating +
                "</td></tr>"
              );
            })
            .join("") +
          "</tbody></table></div>"
      : "<div class='cp-empty'>No rated contests found yet for this account.</div>";
  }
  function _e(e) {
    var t = e.getUsername();
    if (!t)
      return (
        "<div class='cp-card'><div class='cp-section-title'>" +
        e.icon +
        " Connect " +
        e.label +
        "</div><div class='cp-stat-sub' style='margin-bottom:.75rem'>" +
        e.description +
        "</div><div class='cp-form-row'><div style='flex:2;min-width:220px'><label>" +
        e.label +
        " handle</label><input class='cp-input' type='text' id='" +
        e.inputId +
        "' placeholder='" +
        e.placeholder +
        "' /></div></div><button class='cp-btn cp-btn-primary' style='margin-top:.75rem' data-action='" +
        e.connectAction +
        "'>Connect " +
        e.label +
        "</button></div>"
      );
    if (e.integration.loading && !e.integration.data)
      return (
        "<div class='cp-card'>" +
        ra() +
        "</div><div class='cp-grid'>" +
        na(4) +
        "</div><div class='cp-card'>" +
        pe("Fetching " + e.label + " data for <b>" + p(t) + "</b>…", { inline: !0 }) +
        "</div>"
      );
    if (e.integration.error && !e.integration.data)
      return (
        "<div class='cp-card'><div class='cp-section-title' style='color:var(--danger)'>Couldn't load " +
        e.label +
        " data</div><div class='cp-stat-sub' style='margin-bottom:.75rem'>" +
        p(e.integration.error) +
        "</div><div class='cp-stat-sub' style='margin-bottom:.75rem'>You can still view the profile directly: <a href='" +
        e.profileUrl(t) +
        "' target='_blank' rel='noopener noreferrer'>" +
        e.profileUrl(t) +
        " ↗</a></div><div class='cp-actions'><button class='cp-btn cp-btn-primary' data-action='" +
        e.refreshAction +
        "'>Try again</button><button class='cp-btn' data-action='" +
        e.switchAction +
        "'>Use a different handle</button></div></div>"
      );
    var a = e.integration.data;
    return a
      ? cpRefreshError(e.integration) +
          "<div class='cp-card cp-gh-profile'><div class='cp-gh-profile-info'><div class='cp-gh-profile-name'>" +
          e.icon +
          " " +
          p(a.username) +
          " <a href='" +
          e.profileUrl(a.username) +
          "' target='_blank' rel='noopener noreferrer' style='font-size:.72rem;font-weight:600'>View profile ↗</a></div><div class='cp-gh-profile-meta'>" +
          e.metaHtml(a) +
          "</div></div><div class='cp-actions'><button class='cp-btn' data-action='" +
          e.refreshAction +
          "'" +
          (e.integration.loading ? " disabled aria-busy='true'" : "") +
          ">" +
          (e.integration.loading
            ? "<span class='uxa-spinner uxa-spinner--xs' aria-hidden='true'></span> Refreshing…"
            : "⟳ Refresh") +
          "</button><button class='cp-btn' data-action='" +
          e.switchAction +
          "'>Switch handle</button></div></div>" +
          e.bodyHtml(a) +
          "<div class='cp-stat-sub' style='text-align:right'>Last updated " +
          Z(new Date(a.fetchedAt).toISOString()) +
          " · cached for 15 min</div>"
      : "<div class='cp-empty'>No " + e.label + " data yet.</div>";
  }
  function zr() {
    return [
      {
        id: "github",
        name: "GitHub",
        logo: "🐙",
        username: i.github.username,
        profileLink: i.github.username
          ? "https://github.com/" + encodeURIComponent(i.github.username)
          : "",
        officialSite: "https://github.com",
        loading: D.loading,
        error: D.error,
        fetchedAt: D.data && D.data.fetchedAt,
        refreshAction: "gh-refresh",
        manageTab: "github",
        hasLiveSync: !0
      },
      {
        id: "leetcode",
        name: "LeetCode",
        logo: "🧩",
        username: i.leetcode.username,
        profileLink: i.leetcode.username
          ? "https://leetcode.com/" + encodeURIComponent(i.leetcode.username) + "/"
          : "",
        officialSite: "https://leetcode.com",
        loading: E.loading,
        error: E.error,
        fetchedAt: E.data && E.data.fetchedAt,
        refreshAction: "lc-refresh",
        manageTab: "leetcode",
        hasLiveSync: !0
      },
      {
        id: "codeforces",
        name: "Codeforces",
        logo: "🟦",
        username: i.integrations.codeforces.username,
        profileLink: i.integrations.codeforces.username
          ? "https://codeforces.com/profile/" +
            encodeURIComponent(i.integrations.codeforces.username)
          : "",
        officialSite: "https://codeforces.com",
        loading: P.loading,
        error: P.error,
        fetchedAt: P.data && P.data.fetchedAt,
        refreshAction: "cf-refresh",
        manageTab: "integrations",
        hasLiveSync: !0
      },
      {
        id: "codechef",
        name: "CodeChef",
        logo: "🟫",
        username: i.integrations.codechef.username,
        profileLink: i.integrations.codechef.username
          ? "https://www.codechef.com/users/" + encodeURIComponent(i.integrations.codechef.username)
          : "",
        officialSite: "https://www.codechef.com",
        loading: j.loading,
        error: j.error,
        fetchedAt: j.data && j.data.fetchedAt,
        refreshAction: "cc-refresh",
        manageTab: "integrations",
        hasLiveSync: !0
      },
      {
        id: "atcoder",
        name: "AtCoder",
        logo: "🟨",
        username: i.integrations.atcoder.username,
        profileLink: i.integrations.atcoder.username
          ? "https://atcoder.jp/users/" + encodeURIComponent(i.integrations.atcoder.username)
          : "",
        officialSite: "https://atcoder.jp",
        loading: T.loading,
        error: T.error,
        fetchedAt: T.data && T.data.fetchedAt,
        refreshAction: "ac-refresh",
        manageTab: "integrations",
        hasLiveSync: !0
      },
      {
        id: "hackerrank",
        name: "HackerRank",
        logo: "🟩",
        username: i.integrations.hackerrank.username,
        profileLink: i.integrations.hackerrank.username
          ? "https://www.hackerrank.com/profile/" +
            encodeURIComponent(i.integrations.hackerrank.username)
          : "",
        officialSite: "https://www.hackerrank.com",
        loading: !1,
        error: null,
        fetchedAt: null,
        refreshAction: null,
        manageTab: "integrations",
        hasLiveSync: !1,
        noSyncNote: "No public stats API — profile link + manual entry only"
      },
      {
        id: "codewars",
        name: "Codewars",
        logo: "⚔️",
        username: i.integrations.codewars.username,
        profileLink: i.integrations.codewars.username
          ? "https://www.codewars.com/users/" + encodeURIComponent(i.integrations.codewars.username)
          : "",
        officialSite: "https://www.codewars.com",
        loading: _.loading,
        error: _.error,
        fetchedAt: _.data && _.data.fetchedAt,
        refreshAction: "cw-refresh",
        manageTab: "integrations",
        hasLiveSync: !0
      },
      {
        id: "gfg",
        name: "GeeksforGeeks",
        logo: "🟩",
        username: i.integrations.gfg.username,
        profileLink: i.integrations.gfg.username
          ? "https://www.geeksforgeeks.org/user/" + encodeURIComponent(i.integrations.gfg.username)
          : "",
        officialSite: "https://www.geeksforgeeks.org",
        loading: L.loading,
        error: L.error,
        fetchedAt: L.data && L.data.fetchedAt,
        refreshAction: "gfg-refresh",
        manageTab: "integrations",
        hasLiveSync: !0
      }
    ];
  }
  function de(e) {
    try {
      var t = document.body;
      if (!t) return;
      var a = document.getElementById("cp-toast");
      (a || (((a = document.createElement("div")).id = "cp-toast"), t.appendChild(a)),
        (a.textContent = e),
        (a.className = "cp-toast-visible"),
        window.__cpToastTimer && clearTimeout(window.__cpToastTimer),
        (window.__cpToastTimer = setTimeout(function () {
          a.className = "";
        }, 2500)));
    } catch {}
  }
  function Vr(e) {
    try {
      if (!e || !/^https?:\/\//i.test(String(e).trim())) return void de("Unable to open website.");
      var t = window.open(e, "_blank", "noopener,noreferrer");
      t || de("Unable to open website.");
    } catch {
      de("Unable to open website.");
    }
  }
  function Wr(e) {
    var t = !!e.username,
      a = t
        ? e.hasLiveSync
          ? e.loading
            ? "syncing"
            : e.error
              ? "error"
              : "success"
          : "manual"
        : "disconnected",
      r = {
        disconnected: "Disconnected",
        syncing: "⟳ Syncing…",
        error: "⚠ Error",
        success: "● Synced",
        manual: "Manual link"
      }[a],
      n = e.hasLiveSync ? (e.fetchedAt ? Z(new Date(e.fetchedAt).toISOString()) : "Never") : "";
    return (
      "<div class='cp-sync-card' data-action='open-platform-site' data-site-url='" +
      p(e.officialSite || "") +
      "' style='cursor:pointer'><div class='cp-sync-card-top'><div class='cp-sync-card-name'>" +
      e.logo +
      " " +
      e.name +
      "</div><span class='cp-sync-badge' data-state='" +
      a +
      "'>" +
      r +
      "</span></div><div class='cp-sync-card-handle'>" +
      (t ? "@" + p(e.username) : "Not connected") +
      "</div><div class='cp-stat-sub'>" +
      (e.hasLiveSync ? "Last synced: " + n : p(e.noSyncNote || "")) +
      "</div>" +
      (e.error ? "<div class='cp-sync-error'>" + p(e.error) + "</div>" : "") +
      "<div class='cp-actions' style='margin-top:.6rem'>" +
      (t
        ? (e.hasLiveSync
            ? "<button class='cp-btn' data-action='" +
              e.refreshAction +
              "'" +
              (e.loading ? " disabled aria-busy='true'" : "") +
              ">" +
              (e.loading
                ? "<span class='uxa-spinner uxa-spinner--xs' aria-hidden='true'></span> Refreshing…"
                : "⟳ Refresh") +
              "</button>"
            : "") +
          (e.profileLink
            ? "<a class='cp-btn' href='" +
              p(e.profileLink) +
              "' target='_blank' rel='noopener noreferrer'>View profile ↗</a>"
            : "") +
          "<button class='cp-tab' data-tab='" +
          e.manageTab +
          "'>Manage</button>"
        : "<button class='cp-tab' data-tab='" + e.manageTab + "'>Connect →</button>") +
      "</div></div>"
    );
  }
  function Yr() {
    return (
      `<div class='cp-stat-sub' style='margin-bottom:.25rem'>Connect live Codeforces, CodeChef, AtCoder, Codewars and GeeksforGeeks handles for automatic sync, plus a HackerRank profile link. Everything here is additional to the manual platforms in the "Ratings & Platforms" tab.</div>` +
      _e({
        icon: "🟦",
        label: "Codeforces",
        inputId: "cf-username-input",
        placeholder: "e.g. tourist",
        connectAction: "cf-connect",
        refreshAction: "cf-refresh",
        switchAction: "cf-change-account",
        description:
          "Enter a Codeforces handle to pull in current & max rating, rank and full contest rating history. Data comes from the official Codeforces public API and is auto-refreshes every time you open this tab.",
        getUsername: function () {
          return i.integrations.codeforces.username;
        },
        integration: P,
        profileUrl: function (a) {
          return "https://codeforces.com/profile/" + encodeURIComponent(a);
        },
        metaHtml: function (a) {
          var r = a.profile;
          return (
            (r.rank ? "<span>🏷 " + p(r.rank) + "</span>" : "") +
            (r.rating != null ? "<span>📈 Rating " + r.rating + "</span>" : "") +
            (r.maxRating != null
              ? "<span>🏔 Max " +
                r.maxRating +
                (r.maxRank ? " (" + p(r.maxRank) + ")" : "") +
                "</span>"
              : "")
          );
        },
        bodyHtml: function (a) {
          return (
            "<div class='cp-card'><div class='cp-section-title'>Rating History</div>" +
            qe(a.history) +
            "</div><div class='cp-card'><div class='cp-section-title'>Contest History<span class='cp-stat-sub' style='font-weight:500'>" +
            a.history.length +
            " rated contest(s)</span></div>" +
            vt(a.history) +
            "</div><div class='cp-card'><div class='cp-section-title'>Recent Submissions<span class='cp-stat-sub' style='font-weight:500'>Last " +
            (a.submissions ? a.submissions.length : 0) +
            " pulled live from Codeforces</span></div>" +
            (function (r) {
              return r && r.length
                ? "<div style='overflow-x:auto'><table class='cp-table'><thead><tr><th>Problem</th><th>Verdict</th><th>Rating</th><th>When</th></tr></thead><tbody>" +
                    r
                      .slice(0, 10)
                      .map(function (n) {
                        return (
                          "<tr><td><a href='" +
                          (n.contestId
                            ? "https://codeforces.com/problemset/problem/" +
                              n.contestId +
                              "/" +
                              n.index
                            : "#") +
                          "' target='_blank' rel='noopener noreferrer'>" +
                          p((n.index ? n.index + " · " : "") + n.name) +
                          "</a></td><td><span class='cp-badge' data-tone='" +
                          (function (o) {
                            return o === "OK"
                              ? "success"
                              : o === "COMPILATION_ERROR" || o === "TESTING"
                                ? "neutral"
                                : "danger";
                          })(n.verdict) +
                          "'>" +
                          p(
                            (function (o) {
                              return (
                                {
                                  OK: "Accepted",
                                  WRONG_ANSWER: "Wrong Answer",
                                  TIME_LIMIT_EXCEEDED: "TLE",
                                  MEMORY_LIMIT_EXCEEDED: "MLE",
                                  RUNTIME_ERROR: "Runtime Error",
                                  COMPILATION_ERROR: "Compile Error",
                                  TESTING: "Testing…",
                                  CHALLENGED: "Hacked",
                                  SKIPPED: "Skipped"
                                }[o] || (o || "Unknown").replace(/_/g, " ")
                              );
                            })(n.verdict)
                          ) +
                          "</span></td><td class='num'>" +
                          (n.rating != null ? n.rating : "—") +
                          "</td><td class='num'>" +
                          Z(n.time) +
                          "</td></tr>"
                        );
                      })
                      .join("") +
                    "</tbody></table></div>"
                : "<div class='cp-empty'>No recent submissions found for this handle.</div>";
            })(a.submissions) +
            "</div>"
          );
        }
      }) +
      _e({
        icon: "🟫",
        label: "CodeChef",
        inputId: "cc-username-input",
        placeholder: "e.g. gennady.korotkevich",
        connectAction: "cc-connect",
        refreshAction: "cc-refresh",
        switchAction: "cc-change-account",
        description:
          "Enter a CodeChef username to pull in current & highest rating, stars and contest rating history. Data comes from a public CodeChef stats API and is auto-refreshes every time you open this tab. Note: this is a community-hosted API, not an official CodeChef endpoint, so it can occasionally be slow or briefly unavailable — see Settings for details.",
        getUsername: function () {
          return i.integrations.codechef.username;
        },
        integration: j,
        profileUrl: function (a) {
          return "https://www.codechef.com/users/" + encodeURIComponent(a);
        },
        metaHtml: function (a) {
          var r = a.profile;
          return (
            (r.stars ? "<span>⭐ " + p(r.stars) + "</span>" : "") +
            (r.rating != null ? "<span>📈 Rating " + r.rating + "</span>" : "") +
            (r.maxRating != null ? "<span>🏔 Max " + r.maxRating + "</span>" : "") +
            (r.globalRank != null ? "<span>🌍 Global #" + r.globalRank + "</span>" : "")
          );
        },
        bodyHtml: function (a) {
          return (
            "<div class='cp-card'><div class='cp-section-title'>Rating History</div>" +
            qe(a.history) +
            "</div><div class='cp-card'><div class='cp-section-title'>Contest History<span class='cp-stat-sub' style='font-weight:500'>" +
            a.history.length +
            " rated contest(s)</span></div>" +
            vt(a.history) +
            "</div>"
          );
        }
      }) +
      _e({
        icon: "🟧",
        label: "AtCoder",
        inputId: "ac-username-input",
        placeholder: "e.g. tourist",
        connectAction: "ac-connect",
        refreshAction: "ac-refresh",
        switchAction: "ac-change-account",
        description:
          "Enter an AtCoder username to pull in current & highest rating and full rated-contest history. Data comes from AtCoder's own per-user history endpoint and is auto-refreshes every time you open this tab.",
        getUsername: function () {
          return i.integrations.atcoder.username;
        },
        integration: T,
        profileUrl: function (a) {
          return "https://atcoder.jp/users/" + encodeURIComponent(a);
        },
        metaHtml: function (a) {
          var r = a.profile;
          return (
            (r.rating != null ? "<span>📈 Rating " + r.rating + "</span>" : "") +
            (r.maxRating != null ? "<span>🏔 Max " + r.maxRating + "</span>" : "") +
            "<span>🏁 " +
            r.contestsAttended +
            " rated contest(s)</span>"
          );
        },
        bodyHtml: function (a) {
          return (
            "<div class='cp-card'><div class='cp-section-title'>Rating History</div>" +
            qe(a.history) +
            "</div><div class='cp-card'><div class='cp-section-title'>Contest History<span class='cp-stat-sub' style='font-weight:500'>" +
            a.history.length +
            " rated contest(s)</span></div>" +
            vt(a.history) +
            "</div>"
          );
        }
      }) +
      _e({
        icon: "⚔️",
        label: "Codewars",
        inputId: "cw-username-input",
        placeholder: "e.g. jhoffner",
        connectAction: "cw-connect",
        refreshAction: "cw-refresh",
        switchAction: "cw-change-account",
        description:
          "Enter a Codewars username to pull in honor, rank and kata completion stats. Data comes from the public Codewars API and auto-refreshes every time you open this tab.",
        getUsername: function () {
          return i.integrations.codewars.username;
        },
        integration: _,
        profileUrl: function (a) {
          return "https://www.codewars.com/users/" + encodeURIComponent(a);
        },
        metaHtml: function (a) {
          var r = a.profile;
          return (
            (r.rankName ? "<span>🥋 " + p(r.rankName) + "</span>" : "") +
            (r.honor != null ? "<span>⭐ " + r.honor + " honor</span>" : "") +
            (r.totalCompleted != null ? "<span>✅ " + r.totalCompleted + " kata solved</span>" : "")
          );
        },
        bodyHtml: function (a) {
          var r = a.profile || {};
          return (
            "<div class='cp-card'><div class='cp-section-title'>Codewars Stats</div><div class='cp-stat-sub'>" +
            (r.leaderboardPosition
              ? "Leaderboard position #" + r.leaderboardPosition + "<br/>"
              : "") +
            (r.totalAuthored ? "Kata authored: " + r.totalAuthored + "<br/>" : "") +
            (r.clan ? "Clan: " + p(r.clan) : "") +
            "</div></div>"
          );
        }
      }) +
      _e({
        icon: "🟩",
        label: "GeeksforGeeks",
        inputId: "gfg-username-input",
        placeholder: "e.g. your_gfg_handle",
        connectAction: "gfg-connect",
        refreshAction: "gfg-refresh",
        switchAction: "gfg-change-account",
        description:
          "Enter a GeeksforGeeks username to pull in coding score and problems solved. Data comes from a community-hosted GFG stats API, not an official endpoint, so it can occasionally be slow or briefly unavailable.",
        getUsername: function () {
          return i.integrations.gfg.username;
        },
        integration: L,
        profileUrl: function (a) {
          return "https://www.geeksforgeeks.org/user/" + encodeURIComponent(a);
        },
        metaHtml: function (a) {
          var r = a.profile;
          return (
            (r.codingScore != null ? "<span>🏆 Score " + r.codingScore + "</span>" : "") +
            (r.totalSolved != null ? "<span>✅ " + r.totalSolved + " solved</span>" : "") +
            (r.instituteRank != null
              ? "<span>🎓 Institute rank #" + r.instituteRank + "</span>"
              : "")
          );
        },
        bodyHtml: function (a) {
          var r = a.profile || {};
          return (
            "<div class='cp-card'><div class='cp-section-title'>GFG Stats</div><div class='cp-stat-sub'>" +
            (r.currentStreak != null ? "Current streak: " + r.currentStreak + " day(s)<br/>" : "") +
            (r.maxStreak != null ? "Max streak: " + r.maxStreak + " day(s)<br/>" : "") +
            (r.monthlyScore != null ? "Monthly score: " + r.monthlyScore + "<br/>" : "") +
            (r.institute ? "Institute: " + p(r.institute) : "") +
            "</div></div>"
          );
        }
      }) +
      ((e = i.integrations.hackerrank),
      (t = "https://www.hackerrank.com/profile/" + encodeURIComponent(e.username || "")),
      e.username
        ? "<div class='cp-card cp-gh-profile'><div class='cp-gh-profile-info'><div class='cp-gh-profile-name'>🟩 " +
          p(e.username) +
          " <a href='" +
          t +
          "' target='_blank' rel='noopener noreferrer' style='font-size:.72rem;font-weight:600'>View profile ↗</a></div><div class='cp-gh-profile-meta'><span>No public API — badges/stars entered manually below</span></div></div><div class='cp-actions'><button class='cp-btn' data-action='hr-change-account'>Switch username</button></div></div><div class='cp-card'><div class='cp-section-title'>Manual Stats</div><div class='cp-form-row'><div><label>Badges earned</label><input class='cp-input' type='text' data-action='hr-update' data-field='badges' value='" +
          p(e.badges || "") +
          "' placeholder='e.g. 5-star Problem Solving' /></div><div><label>Stars / rank</label><input class='cp-input' type='text' data-action='hr-update' data-field='stars' value='" +
          p(e.stars || "") +
          "' placeholder='e.g. 5★ in SQL' /></div></div></div>"
        : "<div class='cp-card'><div class='cp-section-title'>🟩 Connect HackerRank</div><div class='cp-stat-sub' style='margin-bottom:.75rem'>HackerRank doesn't offer a public stats API, so this just saves your username for a quick profile link, plus optional badge/star counts you enter yourself.</div><div class='cp-form-row'><div style='flex:2;min-width:220px'><label>HackerRank username</label><input class='cp-input' type='text' id='hr-username-input' placeholder='e.g. hr_user' /></div></div><button class='cp-btn cp-btn-primary' style='margin-top:.75rem' data-action='hr-connect'>Save HackerRank</button></div>")
    );
    var e, t;
  }
  function qr() {
    var e,
      t,
      a,
      r,
      n =
        ((t = (e = i.virtualContests).filter(function (l) {
          return isFinite(l.solved);
        })),
        (a = e.filter(function (l) {
          return isFinite(l.ratingEstimate);
        })),
        (r = e.filter(function (l) {
          return l.upsolved === "yes";
        })),
        {
          count: e.length,
          avgSolved: t.length
            ? t.reduce(function (l, d) {
                return l + d.solved;
              }, 0) / t.length
            : null,
          avgRatingEstimate: a.length
            ? a.reduce(function (l, d) {
                return l + d.ratingEstimate;
              }, 0) / a.length
            : null,
          upsolvedCount: r.length
        }),
      o = i.virtualContests.slice().sort(function (l, d) {
        return l.startDate < d.startDate ? 1 : l.startDate > d.startDate ? -1 : 0;
      }),
      s = { yes: "Upsolved", no: "Not upsolved", partial: "Partially upsolved" },
      c = o
        .map(function (l) {
          var d =
            l.endDate && l.endDate !== l.startDate ? l.startDate + " → " + l.endDate : l.startDate;
          return (
            "<div class='cp-sub-card' style='border-left-color:var(--info)'><div class='cp-sub-head'><strong>" +
            p(l.name) +
            "</strong><button class='cp-mini-btn' data-action='delete-virtual-contest' data-vc='" +
            l.id +
            "' aria-label='Delete virtual contest'>✕</button></div><div style='display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;margin-bottom:.5rem'><span class='cp-stat-sub' style='margin:0'>" +
            p(d) +
            "</span><span class='cp-badge'>" +
            (isFinite(l.solved) ? l.solved + " solved" : "Solved: —") +
            "</span><span class='cp-badge'>" +
            (isFinite(l.ratingEstimate) ? "Est. rating " + l.ratingEstimate : "Est. rating: —") +
            "</span><span class='cp-badge'" +
            (l.upsolved === "yes" ? " data-tone='success'" : "") +
            ">" +
            s[l.upsolved] +
            "</span></div>" +
            (l.learning
              ? "<div class='cp-insight'><span class='cp-insight-dot'></span><span><strong>Learning:</strong> " +
                p(l.learning) +
                "</span></div>"
              : "") +
            (l.mistakes
              ? "<div class='cp-insight'><span class='cp-insight-dot' style='background:var(--danger, var(--info))'></span><span><strong>Mistakes:</strong> " +
                p(l.mistakes) +
                "</span></div>"
              : "") +
            "</div>"
          );
        })
        .join("");
    return (
      "<div class='cp-card'><div class='cp-section-title'>🎯 Virtual Contest Tracker</div><div class='cp-stat-sub' style='margin:-.25rem 0 .75rem'>Log virtual/practice contests separately from live ones, and capture what to upsolve and what went wrong.</div><div class='cp-form-row'><div style='flex:2;min-width:220px'><label>Contest name</label><input class='cp-input' type='text' id='cp-vc-name' placeholder='e.g. Codeforces Round 950 (Virtual)' /></div><div><label>Start date</label><input class='cp-input' type='date' id='cp-vc-start' value='" +
      I() +
      "' /></div><div><label>End date</label><input class='cp-input' type='date' id='cp-vc-end' value='" +
      I() +
      "' /></div></div><div class='cp-form-row'><div><label>Problems solved</label><input class='cp-input' type='number' min='0' id='cp-vc-solved' placeholder='e.g. 4' /></div><div><label>Rating estimate</label><input class='cp-input' type='number' id='cp-vc-rating' placeholder='e.g. 1550' /></div><div><label>Upsolved status</label><select class='cp-input' id='cp-vc-upsolved'><option value='no' selected>Not upsolved</option><option value='partial'>Partially upsolved</option><option value='yes'>Upsolved</option></select></div></div><div class='cp-form-row'><div style='flex:1;min-width:220px'><label>Learning</label><textarea class='cp-input' rows='2' id='cp-vc-learning' placeholder='What did you learn / new technique or pattern?'></textarea></div><div style='flex:1;min-width:220px'><label>Mistakes</label><textarea class='cp-input' rows='2' id='cp-vc-mistakes' placeholder='What went wrong — silly bug, wrong approach, time management?'></textarea></div></div><button class='cp-btn cp-btn-primary' style='margin-top:.75rem' data-action='add-virtual-contest'>+ Add Virtual Contest</button></div><div class='cp-grid'><div class='cp-card'><div class='cp-stat-label'>Virtual Contests</div><div class='cp-stat-value'>" +
      n.count +
      "</div><div class='cp-stat-sub'>Total logged</div></div><div class='cp-card'><div class='cp-stat-label'>Avg Solved</div><div class='cp-stat-value'>" +
      (n.avgSolved != null ? n.avgSolved.toFixed(1) : "—") +
      "</div><div class='cp-stat-sub'>Per virtual contest</div></div><div class='cp-card'><div class='cp-stat-label'>Avg Rating Estimate</div><div class='cp-stat-value'>" +
      (n.avgRatingEstimate != null ? Math.round(n.avgRatingEstimate) : "—") +
      "</div><div class='cp-stat-sub'>Across logged entries</div></div><div class='cp-card'><div class='cp-stat-label'>Upsolved</div><div class='cp-stat-value'>" +
      n.upsolvedCount +
      "<span class='cp-stat-unit'>/" +
      n.count +
      "</span></div><div class='cp-stat-sub'>Fully upsolved so far</div></div></div><div class='cp-card'><div class='cp-section-title'>Virtual Contest Log</div>" +
      (o.length
        ? "<div class='cp-sub-grid'>" + c + "</div>"
        : "<div class='cp-empty'>No virtual contests logged yet — add one above.</div>") +
      "</div>"
    );
  }
  function Jr() {
    var e = ia(),
      t = ze(),
      a = e
        .map(function (n) {
          return (
            "<div class='cp-sub-card' style='border-left-color:var(--info)'><div class='cp-sub-head'><strong>" +
            p(n.name) +
            "</strong><button class='cp-mini-btn' data-action='delete-contest' data-contest='" +
            n.id +
            "'>✕</button></div><div style='display:flex;align-items:center;gap:.5rem;flex-wrap:wrap'>" +
            (function (o) {
              if (!o) return "";
              var s = (function (c) {
                for (var l = String(c || ""), d = 0; d < et.length; d++)
                  if (et[d].test.test(l)) return et[d].color;
                return null;
              })(o);
              return (
                "<span class='cp-badge'" +
                (s ? " style='border-color:var(--" + s + ");color:var(--" + s + ")'" : "") +
                ">" +
                p(o) +
                "</span>"
              );
            })(n.platform) +
            "<span class='cp-stat-sub' style='margin:0'>" +
            n.date +
            " · in " +
            sa(n.date) +
            " day(s)</span></div>" +
            (function (o) {
              var s = oa(o);
              if (!s) return "<div class='cp-cd-today'>🔴 Contest day is here</div>";
              var c = [
                ["years", s.years, "Years"],
                ["months", s.months, "Months"],
                ["days", s.days, "Days"],
                ["hours", s.hours, "Hrs"],
                ["minutes", s.minutes, "Min"],
                ["seconds", s.seconds, "Sec"]
              ]
                .map(function (l) {
                  return (
                    "<div class='cp-cd-unit'><span class='cp-cd-num' data-cd-unit='" +
                    l[0] +
                    "'>" +
                    l[1] +
                    "</span><span class='cp-cd-label'>" +
                    l[2] +
                    "</span></div>"
                  );
                })
                .join("");
              return (
                "<div class='cp-countdown' data-contest-countdown data-contest-date='" +
                p(o) +
                "'>" +
                c +
                "</div>"
              );
            })(n.date) +
            (n.notes
              ? "<div class='cp-insight'><span class='cp-insight-dot'></span><span>" +
                p(n.notes) +
                "</span></div>"
              : "") +
            (n.missReason
              ? "<span class='cp-badge' style='margin-top:.4rem;display:inline-block'>" +
                Na(n.missReason) +
                "</span>"
              : "") +
            (n.joinUrl && se(n.joinUrl)
              ? "<a class='cp-btn cp-btn-primary cp-join-btn' href='" +
                p(n.joinUrl) +
                "' target='_blank' rel='noopener noreferrer'>Join Contest ↗</a>"
              : "") +
            "<button class='cp-btn cp-join-btn' data-action='export-contest-ics' data-contest='" +
            n.id +
            "'>📅 Add to Calendar</button></div>"
          );
        })
        .join(""),
      r = t
        .map(function (n) {
          return (
            "<tr><td>" +
            n.date +
            "</td><td>" +
            p(n.name) +
            "</td><td>" +
            p(n.platform || "") +
            "</td><td class='num'>" +
            (isFinite(n.rank) ? "#" + n.rank : "—") +
            "</td><td class='num'>" +
            (isFinite(n.ratingChange) ? (n.ratingChange > 0 ? "+" : "") + n.ratingChange : "—") +
            "</td><td class='num'>" +
            (isFinite(n.solved) ? n.solved : "—") +
            "</td><td>" +
            p(n.notes || "") +
            "</td><td>" +
            (n.missReason ? "<span class='cp-badge'>" + Na(n.missReason) + "</span>" : "—") +
            "</td><td class='action'><button class='cp-mini-btn' data-action='delete-contest' data-contest='" +
            n.id +
            "'>✕</button></td></tr>"
          );
        })
        .join("");
    return (
      Lr() +
      _r() +
      tn() +
      an() +
      "<div class='cp-card'><div class='cp-section-title'>Add a Contest</div><div class='cp-form-row'><div style='flex:2;min-width:220px'><label>Contest name</label><input class='cp-input' type='text' id='cp-contest-name' placeholder='e.g. Codeforces Round 999' /></div><div><label>Platform</label><input class='cp-input' type='text' id='cp-contest-platform' placeholder='Codeforces' /></div><div><label>Date</label><input class='cp-input' type='date' id='cp-contest-date' value='" +
      I() +
      "' /></div><div><label>Type</label><select class='cp-input' id='cp-contest-type'><option value='upcoming' selected>Upcoming</option><option value='past'>Past / Completed</option></select></div></div><div class='cp-form-row'><div style='flex:2;min-width:220px'><label>Join link (optional)</label><input class='cp-input' type='url' id='cp-contest-join' placeholder='https://codeforces.com/contests/...' /></div></div><div class='cp-form-row'><div><label>Rank (optional)</label><input class='cp-input' type='number' id='cp-contest-rank' placeholder='e.g. 1240' /></div><div><label>Rating change (optional)</label><input class='cp-input' type='number' id='cp-contest-rating-change' placeholder='e.g. 42 or -18' /></div><div><label>Problems solved (optional)</label><input class='cp-input' type='number' id='cp-contest-solved' placeholder='e.g. 3' /></div></div><div class='cp-form-row'><div style='flex:2;min-width:220px'><label>Notes (optional)</label><input class='cp-input' type='text' id='cp-contest-notes' placeholder='Reminder, goal, rank achieved...' /></div><div><label>Missed a live round because of...</label><select class='cp-input' id='cp-contest-missreason'>" +
      un("") +
      "</select></div></div><div class='cp-stat-sub' style='margin-top:.4rem'>Rank, rating change and problems solved are optional — fill them in on a past contest to power the Contest Analytics below.</div><button class='cp-btn cp-btn-primary' style='margin-top:.75rem' data-action='add-contest'>+ Add Contest</button></div>" +
      (function () {
        var n = (function () {
          var d = ze(),
            u = d.filter(function (x) {
              return isFinite(x.rank);
            }),
            h = d.filter(function (x) {
              return isFinite(x.ratingChange);
            }),
            b = d.filter(function (x) {
              return isFinite(x.solved);
            }),
            m = u.length
              ? u.reduce(function (x, C) {
                  return x + C.rank;
                }, 0) / u.length
              : null,
            v = h.length
              ? h.reduce(function (x, C) {
                  return x + C.ratingChange;
                }, 0) / h.length
              : null,
            y = b.length
              ? b.reduce(function (x, C) {
                  return x + C.solved;
                }, 0) / b.length
              : null,
            k = h.length
              ? h.reduce(function (x, C) {
                  return C.ratingChange > x.ratingChange ? C : x;
                })
              : null,
            R = h.length
              ? h.reduce(function (x, C) {
                  return C.ratingChange < x.ratingChange ? C : x;
                })
              : null;
          return {
            count: d.length,
            avgRank: m,
            avgGain: v,
            avgSolved: y,
            best: k,
            worst: R,
            gainedHistory: h.slice().sort(function (x, C) {
              return x.date < C.date ? -1 : x.date > C.date ? 1 : 0;
            })
          };
        })();
        if (!n.count)
          return "<div class='cp-card'><div class='cp-section-title'>Contest Analytics</div><div class='cp-empty'>Log a past contest below — add a rank, rating change and problems solved to unlock analytics here.</div></div>";
        function o(d) {
          return d == null ? "—" : (Math.round(10 * d) / 10).toString();
        }
        var s = n.avgGain == null ? "" : n.avgGain >= 0 ? "success" : "danger",
          c =
            "<div class='cp-sub-card' style='border-left-color:var(--success)'><div class='cp-sub-head'><strong>Best Contest</strong></div>" +
            (n.best
              ? "<div class='cp-stat-sub'>" +
                p(n.best.name) +
                (n.best.platform ? " · " + p(n.best.platform) : "") +
                " · " +
                n.best.date +
                "</div><div class='cp-insight'><span class='cp-insight-dot' style='background:var(--success)'></span><span>" +
                (n.best.ratingChange > 0 ? "+" : "") +
                n.best.ratingChange +
                " rating" +
                (isFinite(n.best.rank) ? " · Rank #" + n.best.rank : "") +
                "</span></div>"
              : "<div class='cp-empty'>No rating-change data yet.</div>") +
            "</div>",
          l =
            "<div class='cp-sub-card' style='border-left-color:var(--danger)'><div class='cp-sub-head'><strong>Worst Contest</strong></div>" +
            (n.worst
              ? "<div class='cp-stat-sub'>" +
                p(n.worst.name) +
                (n.worst.platform ? " · " + p(n.worst.platform) : "") +
                " · " +
                n.worst.date +
                "</div><div class='cp-insight'><span class='cp-insight-dot' style='background:var(--danger)'></span><span>" +
                (n.worst.ratingChange > 0 ? "+" : "") +
                n.worst.ratingChange +
                " rating" +
                (isFinite(n.worst.rank) ? " · Rank #" + n.worst.rank : "") +
                "</span></div>"
              : "<div class='cp-empty'>No rating-change data yet.</div>") +
            "</div>";
        return (
          "<div class='cp-card'><div class='cp-section-title'>Contest Analytics</div><div class='cp-grid'><div class='cp-card'><div class='cp-stat-label'>Contests Logged</div><div class='cp-stat-value'>" +
          n.count +
          "</div><div class='cp-stat-sub'>Past contests tracked</div></div><div class='cp-card'><div class='cp-stat-label'>Average Rank</div><div class='cp-stat-value'>" +
          (n.avgRank != null ? "#" + o(n.avgRank) : "—") +
          "</div><div class='cp-stat-sub'>" +
          (n.avgRank != null ? "Across contests with a logged rank" : "Add a rank to see this") +
          "</div></div><div class='cp-card'><div class='cp-stat-label'>Avg Rating Gain</div><div class='cp-stat-value'" +
          (s ? " data-tone='" + s + "'" : "") +
          ">" +
          (n.avgGain != null ? (n.avgGain > 0 ? "+" : "") + o(n.avgGain) : "—") +
          "</div><div class='cp-stat-sub'>" +
          (n.avgGain != null ? "Per contest, on average" : "Add a rating change to see this") +
          "</div></div><div class='cp-card'><div class='cp-stat-label'>Average Solved</div><div class='cp-stat-value'>" +
          (n.avgSolved != null ? o(n.avgSolved) : "—") +
          "</div><div class='cp-stat-sub'>" +
          (n.avgSolved != null ? "Problems per contest" : "Add a solved count to see this") +
          "</div></div></div><div class='cp-sub-grid' style='margin-top:1.15rem'>" +
          c +
          l +
          "</div><div class='cp-section-title' style='margin-top:1.15rem'>Rating Gain by Contest</div>" +
          (function (d) {
            if (!d.length)
              return "<div class='cp-empty'>Add a rating change to past contests to see this chart.</div>";
            var u = 640,
              h = d.reduce(function (k, R) {
                return Math.max(k, Math.abs(R.ratingChange));
              }, 10),
              b = 110,
              m = 580 / d.length,
              v = Math.max(6, Math.min(30, 0.6 * m)),
              y = d
                .map(function (k, R) {
                  var x = 30 + m * R + m / 2,
                    C = Math.max((Math.abs(k.ratingChange) / h) * 94, 1),
                    f = k.ratingChange >= 0 ? b - C : b,
                    w = k.ratingChange >= 0 ? "var(--success)" : "var(--danger)";
                  return (
                    "<rect x='" +
                    (x - v / 2).toFixed(1) +
                    "' y='" +
                    f.toFixed(1) +
                    "' width='" +
                    v.toFixed(1) +
                    "' height='" +
                    C.toFixed(1) +
                    "' rx='2' fill='" +
                    w +
                    "'><title>" +
                    p(k.name) +
                    " — " +
                    (k.ratingChange > 0 ? "+" : "") +
                    k.ratingChange +
                    " on " +
                    k.date +
                    "</title></rect>"
                  );
                })
                .join("");
            return (
              "<div style='overflow-x:auto'><svg viewBox='0 0 640 220' width='640' height='220' class='cp-chart-svg' style='width:auto;min-width:" +
              Math.min(u, Math.max(320, 40 * d.length)) +
              "px' preserveAspectRatio='xMidYMid meet'><line x1='30' y1='110' x2='610' y2='110' stroke='var(--border)' stroke-width='1' />" +
              y +
              "</svg></div>"
            );
          })(n.gainedHistory) +
          "</div>"
        );
      })() +
      "<div class='cp-card'><div class='cp-section-title'>Upcoming Contests</div>" +
      (e.length
        ? "<div class='cp-sub-grid'>" + a + "</div>"
        : "<div class='cp-empty'>No upcoming contests scheduled.</div>") +
      "</div>" +
      (t.length
        ? "<div class='cp-card'><div class='cp-section-title'>Past Contests</div><div style='overflow-x:auto'><table class='cp-table'><thead><tr><th>Date</th><th>Name</th><th>Platform</th><th>Rank</th><th>Rating Δ</th><th>Solved</th><th>Notes</th><th>Missed?</th><th></th></tr></thead><tbody>" +
          r +
          "</tbody></table></div></div>"
        : "") +
      qr()
    );
  }
  function qe(e) {
    if (!e.length)
      return "<div class='cp-empty'>No rated contests found yet for this account.</div>";
    var t = e.map(function (d) {
        return d.rating;
      }),
      a = Math.min.apply(null, t),
      r = Math.max.apply(null, t);
    a === r && ((a -= 50), (r += 50));
    var n = r - a;
    function o(d) {
      return e.length > 1 ? 36 + (d / (e.length - 1)) * 568 : 320;
    }
    var s = e.map(function (d, u) {
        return { x: o(u), y: ((h = d.rating), 180 - ((h - a) / n) * 160), hh: d };
        var h;
      }),
      c = s
        .map(function (d, u) {
          return (u === 0 ? "M" : "L") + d.x.toFixed(1) + "," + d.y.toFixed(1);
        })
        .join(" "),
      l = s
        .map(function (d) {
          return (
            "<circle cx='" +
            d.x.toFixed(1) +
            "' cy='" +
            d.y.toFixed(1) +
            "' r='4' fill='var(--chart-1)'><title>" +
            p(d.hh.title) +
            " — " +
            d.hh.rating +
            " on " +
            d.hh.date +
            "</title></circle>"
          );
        })
        .join("");
    return (
      "<svg viewBox='0 0 640 200' class='cp-chart-svg' preserveAspectRatio='xMidYMid meet'>" +
      [0, 0.5, 1]
        .map(function (d) {
          var u = 20 + 160 * d;
          return (
            "<line x1='36' y1='" +
            u.toFixed(1) +
            "' x2='604' y2='" +
            u.toFixed(1) +
            "' stroke='var(--border)' stroke-width='1' />"
          );
        })
        .join("") +
      "<path d='" +
      c +
      "' fill='none' stroke='var(--chart-1)' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round' />" +
      l +
      "</svg>"
    );
  }
  function mt(e) {
    var t = (e && e.checks) || {},
      a = 0;
    return (
      Oe.forEach(function (r) {
        t[r.key] && a++;
      }),
      10 * a
    );
  }
  function ft(e) {
    return e >= 75 ? "success" : e >= 40 ? "warning" : "danger";
  }
  function Kr() {
    try {
      var e = localStorage.getItem("dsaQuestions");
      if (!e) return 0;
      var t = JSON.parse(e);
      if (!Array.isArray(t) || !t.length) return 0;
      if (window.__READINESS_ENGINE__ && typeof window.__READINESS_ENGINE__.dsaScore == "function")
        return Math.round(window.__READINESS_ENGINE__.dsaScore(t));
      var a = t.filter(function (r) {
        return r && r.solved;
      }).length;
      return Math.round((a / t.length) * 100);
    } catch {
      return 0;
    }
  }
  function ka(e, t) {
    try {
      var a = new Date(e + "T00:00:00"),
        r = new Date(t + "T00:00:00");
      return isNaN(a.getTime()) || isNaN(r.getTime())
        ? null
        : Math.round((r.getTime() - a.getTime()) / 864e5);
    } catch {
      return null;
    }
  }
  function xa() {
    var e = I(),
      t = (Array.isArray(i.contests) ? i.contests : [])
        .filter(function (r) {
          return r && r.date && r.date >= e;
        })
        .map(function (r) {
          return {
            name: r.name || "Untitled Contest",
            date: r.date,
            platform: r.platform || "",
            kind: "live"
          };
        }),
      a = (Array.isArray(i.virtualContests) ? i.virtualContests : [])
        .filter(function (r) {
          return r && r.startDate && r.startDate >= e;
        })
        .map(function (r) {
          return {
            name: r.name || "Untitled Virtual Contest",
            date: r.startDate,
            platform: "Virtual practice",
            kind: "virtual"
          };
        });
    return t.concat(a).sort(function (r, n) {
      return r.date < n.date ? -1 : r.date > n.date ? 1 : 0;
    });
  }
  function Xr() {
    var e = (typeof window < "u" && window.AriseExamStorage) || null,
      t = null;
    if (e && typeof e.load == "function")
      try {
        t = e.load();
      } catch {
        t = null;
      }
    var a = I(),
      r = (t && Array.isArray(t.exams) ? t.exams : []).filter(function (y) {
        return y && y.examDate && y.examDate >= a;
      }),
      n = xa(),
      o = 3,
      s = n
        .map(function (y) {
          for (var k = null, R = 0; R < r.length; R++) {
            var x = r[R],
              C = ka(y.date, x.examDate);
            if (C !== null && C >= 0 && C <= o) {
              k = { examName: x.examName || x.subjectName || "an exam", days: C };
              break;
            }
          }
          var f = k
            ? "<span class='cp-badge cp-badge-warn'>⚠️ " +
              (k.days === 0 ? "Same day as " : k.days + "d before ") +
              p(k.examName) +
              "</span>"
            : e
              ? "<span class='cp-badge cp-badge-ok'>✓ Clear</span>"
              : "";
          return (
            "<div class='cp-sub-card' style='display:flex;justify-content:space-between;align-items:center;gap:.75rem;flex-wrap:wrap'><div><div style='font-weight:600'>" +
            p(y.name) +
            "</div><div class='cp-stat-sub' style='margin:0'>" +
            p(y.platform) +
            " · " +
            p(y.date) +
            "</div></div>" +
            f +
            "</div>"
          );
        })
        .join(""),
      c = e
        ? ""
        : "<div class='cp-empty' style='margin-bottom:.75rem'>Log your exam dates in the Exam Tracker widget to enable clash checking here — this reads them read-only and never writes anything back.</div>",
      l =
        "<div class='cp-card'><div class='cp-section-title'>📅 Contest–Exam Clash Radar</div><div class='cp-stat-sub' style='margin-bottom:.75rem'>Tier-3 colleges usually run fixed, strict exam schedules with little room to skip class for a contest — so a round landing right before an exam is a real conflict, not just noise. Checks every upcoming live and virtual contest against Exam Tracker's dates (read-only) and flags anything inside the " +
        o +
        " days before an exam.</div>" +
        c +
        (s ||
          "<div class='cp-empty'>No upcoming contests logged yet — add one in Contests & Calendar.</div>") +
        "</div>",
      d = (Array.isArray(i.contests) ? i.contests : []).filter(function (y) {
        return y && y.type === "past";
      }).length,
      u = Array.isArray(i.virtualContests) ? i.virtualContests.length : 0,
      h = d + u,
      b = h ? Math.round((d / h) * 100) : 0,
      m = h ? 100 - b : 0,
      v =
        "<div class='cp-card'><div class='cp-section-title'>🖥️ Live vs Virtual Practice Split</div><div class='cp-stat-sub' style='margin-bottom:.75rem'>Many tier-3 students end up leaning on virtual contests because live rounds clash with fixed lab hours, attendance-mandatory classes, or unreliable hostel/campus internet during the actual contest window — not because they're avoiding live pressure. This just tracks your own split so it's visible rather than invisible.</div>" +
        (h
          ? "<div style='display:flex;gap:1.5rem;flex-wrap:wrap'><div><div class='cp-stat-value'>" +
            b +
            "%</div><div class='cp-stat-sub' style='margin:0'>Live contests (" +
            d +
            ")</div></div><div><div class='cp-stat-value'>" +
            m +
            "%</div><div class='cp-stat-sub' style='margin:0'>Virtual practice (" +
            u +
            ")</div></div></div>"
          : "<div class='cp-empty'>Log a few past contests or virtual contests to see your live/virtual balance.</div>") +
        "</div>";
    return "<div style='display:flex;flex-direction:column;gap:1rem'>" + l + v + "</div>";
  }
  function Qr() {
    switch (i.activeTab) {
      case "sync":
        return (function () {
          return (
            "<div class='cp-stat-sub' style='margin-bottom:.75rem'>Live status for every platform connection, all in one place. Public APIs only, auto-refreshes every time you open this tab — GitHub shows public activity only and is never synced as private data without OAuth.</div><div class='cp-sync-grid'>" +
            zr().map(Wr).join("") +
            "</div>"
          );
        })();
      case "apiHealth":
        return Zr();
      case "tier3":
        return Xr();
      case "analytics":
        return Dn();
      case "ratings":
        return (function () {
          var e = i.platforms
              .map(function (r) {
                return "<option value='" + r.id + "'>" + p(r.name) + "</option>";
              })
              .join(""),
            t = i.platforms
              .map(function (r) {
                var n = Be(r.id),
                  o = ie(r.id);
                return (
                  "<div class='cp-sub-card' style='border-left-color:var(--" +
                  r.color +
                  ")'><div class='cp-sub-head'><input class='cp-name-input' type='text' value='" +
                  p(r.name) +
                  "' data-action='update-platform' data-field='name' data-platform='" +
                  r.id +
                  "' /><button class='cp-mini-btn' data-action='delete-platform' data-platform='" +
                  r.id +
                  "' aria-label='Delete platform'>✕</button></div><input class='cp-input' style='margin-bottom:.6rem' type='text' placeholder='Handle / username' value='" +
                  p(r.handle || "") +
                  "' data-action='update-platform' data-field='handle' data-platform='" +
                  r.id +
                  "' /><div class='cp-form-row'><div><label>Current</label><div class='cp-sub-pct' style='color:var(--" +
                  r.color +
                  ")'>" +
                  (n ?? "—") +
                  "</div></div><div><label>Peak</label><div class='cp-sub-pct'>" +
                  (o ?? "—") +
                  "</div></div></div></div>"
                );
              })
              .join(""),
            a = i.ratings
              .slice()
              .sort(function (r, n) {
                return r.date < n.date ? 1 : -1;
              })
              .map(function (r) {
                return (
                  "<tr><td>" +
                  r.date +
                  "</td><td>" +
                  p(Ge(r.platformId)) +
                  "</td><td class='num'>" +
                  r.rating +
                  "</td><td>" +
                  p(r.contest || "") +
                  "</td><td class='action'><button class='cp-mini-btn' data-action='delete-rating' data-rating='" +
                  r.id +
                  "'>✕</button></td></tr>"
                );
              })
              .join("");
          return (
            "<div class='cp-card'><div class='cp-section-title'>Rating Progress<span class='cp-stat-sub' style='font-weight:500'>Across all tracked platforms</span></div>" +
            (function () {
              var r = i.platforms
                .map(function (v) {
                  return { platform: v, points: lt(v.id) };
                })
                .filter(function (v) {
                  return v.points.length > 0;
                })
                .concat(
                  (function () {
                    function v(y, k, R) {
                      return R && R.length
                        ? [
                            {
                              platform: { name: y, color: k },
                              points: R.map(function (x) {
                                return { date: x.date, rating: x.rating, contest: x.title || "" };
                              })
                            }
                          ]
                        : [];
                    }
                    return v("Codeforces (live)", "chart-1", P.data && P.data.history)
                      .concat(v("CodeChef (live)", "chart-2", j.data && j.data.history))
                      .concat(v("AtCoder (live)", "chart-3", T.data && T.data.history));
                  })()
                );
              if (!r.length)
                return "<div class='cp-empty'>Log a rating entry below, or connect Codeforces / CodeChef / AtCoder in the Integrations tab, to see your progress graph.</div>";
              var n = [];
              (r.forEach(function (v) {
                v.points.forEach(function (y) {
                  n.indexOf(y.date) === -1 && n.push(y.date);
                });
              }),
                n.sort());
              var o = [];
              r.forEach(function (v) {
                v.points.forEach(function (y) {
                  o.push(Number(y.rating) || 0);
                });
              });
              var s = Math.min.apply(null, o),
                c = Math.max.apply(null, o);
              s === c && ((s -= 100), (c += 100));
              var l = 0.1 * (c - s);
              ((s -= l), (c += l));
              var d = n.length > 1 ? 632 / (n.length - 1) : 0;
              function u(v) {
                return 44 + d * n.indexOf(v);
              }
              var h = [0, 0.25, 0.5, 0.75, 1]
                  .map(function (v) {
                    var y = 44 + 172 * v,
                      k = Math.round(c - v * (c - s));
                    return (
                      "<line x1='44' y1='" +
                      y.toFixed(1) +
                      "' x2='676' y2='" +
                      y.toFixed(1) +
                      "' stroke='var(--border)' stroke-width='1' /><text x='36' y='" +
                      (y + 3).toFixed(1) +
                      "' font-size='10' text-anchor='end' fill='var(--text-tertiary)'>" +
                      k +
                      "</text>"
                    );
                  })
                  .join(""),
                b = n
                  .map(function (v, y) {
                    return n.length > 8 && y % Math.ceil(n.length / 8) !== 0
                      ? ""
                      : "<text x='" +
                          u(v).toFixed(1) +
                          "' y='248' font-size='9' text-anchor='middle' fill='var(--text-tertiary)'>" +
                          v.slice(5) +
                          "</text>";
                  })
                  .join(""),
                m = r
                  .map(function (v) {
                    var y = v.points.map(function (C) {
                        return {
                          x: u(C.date),
                          y: ((f = Number(C.rating) || 0), 216 - ((f - s) / (c - s)) * 172),
                          label: C
                        };
                        var f;
                      }),
                      k = y
                        .map(function (C, f) {
                          return (f === 0 ? "M" : "L") + C.x.toFixed(1) + "," + C.y.toFixed(1);
                        })
                        .join(" "),
                      R = "var(--" + v.platform.color + ")",
                      x = y
                        .map(function (C) {
                          return (
                            "<circle cx='" +
                            C.x.toFixed(1) +
                            "' cy='" +
                            C.y.toFixed(1) +
                            "' r='4' fill='" +
                            R +
                            "'><title>" +
                            p(v.platform.name) +
                            " — " +
                            C.label.rating +
                            " on " +
                            C.label.date +
                            (C.label.contest ? " (" + p(C.label.contest) + ")" : "") +
                            "</title></circle>"
                          );
                        })
                        .join("");
                    return (
                      "<path d='" +
                      k +
                      "' fill='none' stroke='" +
                      R +
                      "' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round' />" +
                      x
                    );
                  })
                  .join("");
              return (
                "<div class='cp-legend'>" +
                r
                  .map(function (v) {
                    return (
                      "<span class='cp-legend-item'><span class='cp-legend-dot' style='background:var(--" +
                      v.platform.color +
                      ")'></span>" +
                      p(v.platform.name) +
                      "</span>"
                    );
                  })
                  .join("") +
                "</div><svg viewBox='0 0 720 260' class='cp-chart-svg' preserveAspectRatio='xMidYMid meet'>" +
                h +
                m +
                b +
                "</svg>"
              );
            })() +
            "</div><div class='cp-sub-grid'>" +
            t +
            "</div><button class='cp-btn cp-btn-primary' data-action='add-platform'>+ Add Platform</button><div class='cp-card'><div class='cp-section-title'>Log a Rating Entry</div><div class='cp-form-row'><div><label>Platform</label><select class='cp-input' id='cp-rating-platform'>" +
            e +
            "</select></div><div><label>Date</label><input class='cp-input' type='date' id='cp-rating-date' value='" +
            I() +
            "' /></div><div><label>Rating</label><input class='cp-input' type='number' id='cp-rating-value' placeholder='e.g. 1450' /></div><div><label>Contest name</label><input class='cp-input' type='text' id='cp-rating-contest' placeholder='Optional' /></div></div><button class='cp-btn cp-btn-primary' style='margin-top:.75rem' data-action='add-rating'>+ Add Entry</button></div>" +
            (i.ratings.length
              ? "<div class='cp-card'><div class='cp-section-title'>Rating History</div><table class='cp-table'><thead><tr><th>Date</th><th>Platform</th><th>Rating</th><th>Contest</th><th></th></tr></thead><tbody>" +
                a +
                "</tbody></table></div>"
              : "")
          );
        })();
      case "problems":
        return (function () {
          var e,
            t =
              ((e = { Easy: 0, Medium: 0, Hard: 0, Unrated: 0 }),
              i.problems.forEach(function (s) {
                var c = s.difficulty || "Unrated";
                (e[c] == null && (e[c] = 0), e[c]++);
              }),
              e),
            a =
              "<option value=''>Other / manual</option>" +
              i.platforms
                .map(function (s) {
                  return "<option value='" + s.id + "'>" + p(s.name) + "</option>";
                })
                .join(""),
            r = i.problems.filter(function (s) {
              if (H.search) {
                var c = H.search.toLowerCase();
                if (
                  (s.title || "").toLowerCase().indexOf(c) === -1 &&
                  (s.tags || []).join(" ").toLowerCase().indexOf(c) === -1
                )
                  return !1;
              }
              return (
                !(H.platform && s.platform !== H.platform) &&
                !(H.difficulty && (s.difficulty || "Unrated") !== H.difficulty) &&
                !(
                  H.tag &&
                  !(s.tags || []).some(function (l) {
                    return l.toLowerCase() === H.tag.toLowerCase();
                  })
                )
              );
            }),
            n = !!(H.search || H.platform || H.difficulty || H.tag),
            o = r
              .slice()
              .sort(function (s, c) {
                return s.date < c.date ? 1 : -1;
              })
              .map(function (s) {
                var c = s.platform ? Ge(s.platform) : s.platformText || "—";
                return (
                  "<tr><td>" +
                  s.date +
                  "</td><td>" +
                  p(c) +
                  "</td><td>" +
                  (s.url
                    ? "<a href='" +
                      p(s.url) +
                      "' target='_blank' rel='noopener noreferrer'>" +
                      p(s.title || "Untitled") +
                      "</a>"
                    : p(s.title || "Untitled")) +
                  "</td><td><span class='cp-badge'>" +
                  p(s.difficulty || "Unrated") +
                  "</span></td><td>" +
                  p((s.tags || []).join(", ")) +
                  "</td><td class='action'><button class='cp-mini-btn' data-action='delete-problem' data-problem='" +
                  s.id +
                  "'>✕</button></td></tr>"
                );
              })
              .join("");
          return (
            "<div class='cp-grid'><div class='cp-card'><div class='cp-stat-label'>Total Solved</div><div class='cp-stat-value'>" +
            i.problems.length +
            "</div></div><div class='cp-card'><div class='cp-stat-label'>Easy</div><div class='cp-stat-value' data-tone='success'>" +
            (t.Easy || 0) +
            "</div></div><div class='cp-card'><div class='cp-stat-label'>Medium</div><div class='cp-stat-value' data-tone='warning'>" +
            (t.Medium || 0) +
            "</div></div><div class='cp-card'><div class='cp-stat-label'>Hard</div><div class='cp-stat-value' data-tone='danger'>" +
            (t.Hard || 0) +
            "</div></div></div><div class='cp-card'><div class='cp-section-title'>Log a Problem</div><div class='cp-form-row'><div><label>Date</label><input class='cp-input' type='date' id='cp-prob-date' value='" +
            I() +
            "' /></div><div><label>Platform</label><select class='cp-input' id='cp-prob-platform'>" +
            a +
            "</select></div><div><label>Difficulty</label><select class='cp-input' id='cp-prob-difficulty'><option>Easy</option><option selected>Medium</option><option>Hard</option><option>Unrated</option></select></div></div><div class='cp-form-row'><div style='flex:2;min-width:220px'><label>Problem title</label><input class='cp-input' type='text' id='cp-prob-title' placeholder='e.g. Two Pointers Practice' /></div><div><label>Tags (comma separated)</label><input class='cp-input' type='text' id='cp-prob-tags' placeholder='dp, graphs' /></div></div><div class='cp-form-row'><div style='flex:2;min-width:220px'><label>Problem URL (optional)</label><input class='cp-input' type='text' id='cp-prob-url' placeholder='https://...' /></div></div><div class='cp-actions' style='margin-top:.75rem'><button class='cp-btn cp-btn-primary' data-action='add-problem'>+ Add Problem</button><label class='cp-btn' style='display:inline-flex;align-items:center;cursor:pointer'>⬆ Import CSV<input type='file' accept='.csv,text/csv' data-action='import-problems-csv' style='display:none' /></label></div></div>" +
            Fr() +
            Or() +
            (r.length
              ? "<div class='cp-card'><div class='cp-section-title'>Problem Log" +
                (n
                  ? "<span class='cp-stat-sub' style='font-weight:500'>Showing " +
                    r.length +
                    " of " +
                    i.problems.length +
                    " problems</span>"
                  : "") +
                "</div><div style='overflow-x:auto'><table class='cp-table'><thead><tr><th>Date</th><th>Platform</th><th>Title</th><th>Difficulty</th><th>Tags</th><th></th></tr></thead><tbody>" +
                o +
                "</tbody></table></div></div>"
              : i.problems.length
                ? "<div class='cp-card cp-empty'>No problems match these filters. <button class='cp-btn' data-action='clear-problem-filters'>Clear filters</button></div>"
                : "<div class='cp-card cp-empty'>No problems logged yet.</div>")
          );
        })();
      case "activity":
        return (function () {
          var e = i.activityView,
            t = I(),
            a = dt(t),
            r = t.slice(0, 7) + "-01",
            n = le(oe(t, t)),
            o = le(oe(a, t)),
            s = le(oe(r, t)),
            c = (function () {
              var v = {};
              i.activities.forEach(function (R) {
                R.date && (Number(R.minutes) || 0) > 0 && (v[R.date] = !0);
              });
              for (var y = 0, k = I(); ;) {
                if (!v[k]) {
                  if (k === I()) {
                    k = Se(k, -1);
                    continue;
                  }
                  break;
                }
                (y++, (k = Se(k, -1)));
              }
              return y;
            })(),
            l = oe((e === "weekly" ? ua(8) : e === "monthly" ? pa(6) : da(14))[0].key, t),
            d = Ve(l),
            u = le(l),
            h = $.filter(function (v) {
              return (d[v.key] || 0) > 0;
            })
              .sort(function (v, y) {
                return d[y.key] - d[v.key];
              })
              .map(function (v) {
                var y = d[v.key] || 0,
                  k = u > 0 ? Math.round((y / u) * 100) : 0;
                return (
                  "<div class='cp-gh-lang-row'><div class='cp-gh-lang-name'>" +
                  p(v.label) +
                  "</div><div class='cp-gh-lang-track'><div class='cp-gh-lang-fill' style='width:" +
                  k +
                  "%;background:var(--" +
                  v.color +
                  ")'></div></div><div class='cp-gh-lang-pct'>" +
                  ae(y) +
                  "</div></div>"
                );
              })
              .join(""),
            b = $.map(function (v) {
              return "<option value='" + v.key + "'>" + p(v.label) + "</option>";
            }).join(""),
            m = ca()
              .slice(0, 25)
              .map(function (v) {
                var y = la(v.category);
                return (
                  "<tr><td>" +
                  v.date +
                  "</td><td><span class='cp-badge' style='border-color:var(--" +
                  y.color +
                  ")'>" +
                  p(y.label) +
                  "</span></td><td class='num'>" +
                  ae(v.minutes) +
                  "</td><td>" +
                  p(v.notes || "") +
                  "</td><td class='action'><button class='cp-mini-btn' data-action='delete-activity' data-activity='" +
                  v.id +
                  "'>✕</button></td></tr>"
                );
              })
              .join("");
          return (
            "<div class='cp-grid'><div class='cp-card'><div class='cp-stat-label'>Today</div><div class='cp-stat-value'>" +
            ae(n) +
            "</div><div class='cp-stat-sub'>Productive coding time logged today</div></div><div class='cp-card'><div class='cp-stat-label'>This Week</div><div class='cp-stat-value'>" +
            ae(o) +
            "</div><div class='cp-stat-sub'>Since Monday</div></div><div class='cp-card'><div class='cp-stat-label'>This Month</div><div class='cp-stat-value'>" +
            ae(s) +
            "</div><div class='cp-stat-sub'>Since the 1st</div></div><div class='cp-card'><div class='cp-stat-label'>Logging Streak</div><div class='cp-stat-value'>" +
            c +
            "<span class='cp-stat-unit'>" +
            (c === 1 ? " day" : " days") +
            "</span></div><div class='cp-stat-sub'>Consecutive days with time logged</div></div></div><div class='cp-card'><div class='cp-section-title'>Log Coding Time</div><div class='cp-form-row'><div><label>Date</label><input class='cp-input' type='date' id='cp-act-date' value='" +
            t +
            "' /></div><div><label>Category</label><select class='cp-input' id='cp-act-category'>" +
            b +
            "</select></div><div><label>Hours</label><input class='cp-input' type='number' min='0' step='1' id='cp-act-hours' placeholder='0' /></div><div><label>Minutes</label><input class='cp-input' type='number' min='0' max='59' step='5' id='cp-act-minutes' placeholder='30' /></div></div><div class='cp-form-row'><div style='flex:2;min-width:220px'><label>Notes (optional)</label><input class='cp-input' type='text' id='cp-act-notes' placeholder='What did you work on?' /></div></div><button class='cp-btn cp-btn-primary' style='margin-top:.75rem' data-action='add-activity'>+ Log Session</button></div><div class='cp-card'><div class='cp-section-title'>Coding Time<span class='cp-stat-sub' style='font-weight:500'>Total for period: " +
            ae(u) +
            "</span></div><div class='cp-view-toggle'>" +
            ["daily", "weekly", "monthly"]
              .map(function (v) {
                return (
                  "<button class='cp-tab cp-view-btn' data-view='" +
                  v +
                  "' data-active='" +
                  (e === v) +
                  "'>" +
                  (v === "daily"
                    ? "Daily (14d)"
                    : v === "weekly"
                      ? "Weekly (8w)"
                      : "Monthly (6m)") +
                  "</button>"
                );
              })
              .join("") +
            "</div>" +
            (function (v) {
              var y = v === "weekly" ? ua(8) : v === "monthly" ? pa(6) : da(14),
                k = y.some(function (M) {
                  return M.total > 0;
                }),
                R = $.filter(function (M) {
                  return y.some(function (W) {
                    return (W.byCategory[M.key] || 0) > 0;
                  });
                }),
                x = (R.length ? R : $)
                  .map(function (M) {
                    return (
                      "<span class='cp-legend-item'><span class='cp-legend-dot' style='background:var(--" +
                      M.color +
                      ")'></span>" +
                      p(M.label) +
                      "</span>"
                    );
                  })
                  .join("");
              if (!k)
                return (
                  "<div class='cp-legend'>" +
                  x +
                  "</div><div class='cp-empty'>No coding sessions logged for this period yet — add one below.</div>"
                );
              var C = Math.max.apply(
                  null,
                  y.map(function (M) {
                    return M.total;
                  })
                ),
                f = Math.max(1, Math.ceil(C / 60)),
                w = 60 * f,
                N = 672 / y.length,
                G = Math.min(38, 0.55 * N),
                V = [0, 0.25, 0.5, 0.75, 1]
                  .map(function (M) {
                    var W = 44 + 172 * M,
                      q = ct(f * (1 - M));
                    return (
                      "<line x1='44' y1='" +
                      W.toFixed(1) +
                      "' x2='716' y2='" +
                      W.toFixed(1) +
                      "' stroke='var(--border)' stroke-width='1' /><text x='36' y='" +
                      (W + 3).toFixed(1) +
                      "' font-size='10' text-anchor='end' fill='var(--text-tertiary)'>" +
                      q +
                      "h</text>"
                    );
                  })
                  .join(""),
                B = y
                  .map(function (M, W) {
                    var q = 44 + N * W + (N - G) / 2,
                      ee = 216,
                      X = "";
                    ($.forEach(function (ge) {
                      var he = M.byCategory[ge.key] || 0;
                      if (!(he <= 0)) {
                        var Qe = (he / w) * 172;
                        ((ee -= Qe),
                          (X +=
                            "<rect x='" +
                            q.toFixed(1) +
                            "' y='" +
                            ee.toFixed(1) +
                            "' width='" +
                            G.toFixed(1) +
                            "' height='" +
                            Qe.toFixed(1) +
                            "' fill='var(--" +
                            ge.color +
                            ")'><title>" +
                            p(M.full) +
                            " — " +
                            p(ge.label) +
                            ": " +
                            ae(he) +
                            "</title></rect>"));
                      }
                    }),
                      X ||
                        (X =
                          "<rect x='" +
                          q.toFixed(1) +
                          "' y='216' width='" +
                          G.toFixed(1) +
                          "' height='0' fill='transparent'><title>" +
                          p(M.full) +
                          " — no time logged</title></rect>"));
                    var fe =
                      y.length <= 14 || W % Math.ceil(y.length / 14) === 0
                        ? "<text x='" +
                          (q + G / 2).toFixed(1) +
                          "' y='248' font-size='9' text-anchor='middle' fill='var(--text-tertiary)'>" +
                          p(M.label) +
                          "</text>"
                        : "";
                    return X + fe;
                  })
                  .join("");
              return (
                "<div class='cp-legend'>" +
                x +
                "</div><svg viewBox='0 0 760 260' class='cp-chart-svg' preserveAspectRatio='xMidYMid meet'>" +
                V +
                B +
                "</svg>"
              );
            })(e) +
            "</div>" +
            (h
              ? "<div class='cp-card'><div class='cp-section-title'>Category Breakdown<span class='cp-stat-sub' style='font-weight:500'>Over the selected period</span></div>" +
                h +
                "</div>"
              : "") +
            "<div class='cp-card'><div class='cp-section-title'>Recent Sessions<span class='cp-stat-sub' style='font-weight:500'>" +
            i.activities.length +
            " total logged</span></div>" +
            (i.activities.length
              ? "<div style='overflow-x:auto'><table class='cp-table'><thead><tr><th>Date</th><th>Category</th><th>Duration</th><th>Notes</th><th></th></tr></thead><tbody>" +
                m +
                "</tbody></table><button class='cp-btn' style='margin-top:.75rem' data-action='export-activity-csv'>⬇ Export CSV</button></div>"
              : "<div class='cp-empty'>No coding sessions logged yet — use the form above to start tracking.</div>") +
            "</div>"
          );
        })();
      case "contests":
        return Jr();
      case "leetcode":
        return (function () {
          var e = i.leetcode.username;
          if (!e)
            return "<div class='cp-card'><div class='cp-section-title'>Connect your LeetCode</div><div class='cp-stat-sub' style='margin-bottom:.75rem'>Enter a LeetCode username to pull in solved problems, acceptance rate, contest rating history and your daily submission streak heatmap. Data comes from a public LeetCode stats API and is auto-refreshes every time you open this tab. Note: this is a community-hosted API, not an official LeetCode endpoint, so it can occasionally be slow or briefly unavailable — see Settings for details.</div><div class='cp-form-row'><div style='flex:2;min-width:220px'><label>LeetCode username</label><input class='cp-input' type='text' id='lc-username-input' placeholder='e.g. leetcode_user' /></div></div><button class='cp-btn cp-btn-primary' style='margin-top:.75rem' data-action='lc-connect'>Connect LeetCode</button></div>";
          if (E.loading && !E.data)
            return (
              "<div class='cp-card'>" +
              ra() +
              "</div><div class='cp-grid'>" +
              na(4) +
              "</div><div class='cp-card'>" +
              pe("Fetching LeetCode data for <b>" + p(e) + "</b>…", { inline: !0 }) +
              "</div>"
            );
          if (E.error && !E.data)
            return (
              "<div class='cp-card'><div class='cp-section-title' style='color:var(--danger)'>Couldn't load LeetCode data</div><div class='cp-stat-sub' style='margin-bottom:.75rem'>" +
              p(E.error) +
              "</div><div class='cp-actions'><button class='cp-btn cp-btn-primary' data-action='lc-refresh'>Try again</button><button class='cp-btn' data-action='lc-change-account'>Use a different username</button></div></div>"
            );
          var t = E.data;
          if (!t) return "<div class='cp-empty'>No LeetCode data yet.</div>";
          var a = t.solved,
            r = t.contest,
            n = t.heatmap,
            o = [
              { label: "Easy", solved: a.easySolved, total: a.totalEasy, tone: "success" },
              { label: "Medium", solved: a.mediumSolved, total: a.totalMedium, tone: "warning" },
              { label: "Hard", solved: a.hardSolved, total: a.totalHard, tone: "danger" }
            ]
              .map(function (s) {
                var c = s.total ? Math.round((s.solved / s.total) * 100) : 0;
                return (
                  "<div class='cp-gh-lang-row'><div class='cp-gh-lang-name'>" +
                  s.label +
                  "</div><div class='cp-gh-lang-track'><div class='cp-gh-lang-fill' style='width:" +
                  c +
                  "%;background:var(--" +
                  s.tone +
                  ")'></div></div><div class='cp-gh-lang-pct'>" +
                  s.solved +
                  "/" +
                  s.total +
                  "</div></div>"
                );
              })
              .join("");
          return (
            cpRefreshError(E) +
            "<div class='cp-card cp-gh-profile'><div class='cp-gh-profile-info'><div class='cp-gh-profile-name'>" +
            p((t.profile && (t.profile.realName || t.profile.name)) || t.username) +
            "<span class='cp-stat-sub'> @" +
            p(t.username) +
            "</span></div><div class='cp-gh-profile-meta'>" +
            (a.ranking != null ? "<span>🏅 Global rank #" + a.ranking + "</span>" : "") +
            (a.reputation != null ? "<span>⭐ " + a.reputation + " reputation</span>" : "") +
            "</div></div><div class='cp-actions'><button class='cp-btn' data-action='lc-refresh'" +
            (E.loading ? " disabled aria-busy='true'" : "") +
            ">" +
            (E.loading
              ? "<span class='uxa-spinner uxa-spinner--xs' aria-hidden='true'></span> Refreshing…"
              : "⟳ Refresh") +
            "</button><button class='cp-btn' data-action='lc-change-account'>Switch account</button></div></div><div class='cp-grid'><div class='cp-card'><div class='cp-stat-label'>Total Solved</div><div class='cp-stat-value'>" +
            a.totalSolved +
            "<span class='cp-stat-unit'>/" +
            a.totalQuestions +
            "</span></div><div class='cp-stat-sub'>Across all difficulties</div></div><div class='cp-card'><div class='cp-stat-label'>Acceptance Rate</div><div class='cp-stat-value'>" +
            (a.acceptanceRate != null ? a.acceptanceRate + "%" : "—") +
            "</div><div class='cp-stat-sub'>Across all submissions</div></div><div class='cp-card'><div class='cp-stat-label'>Contest Rating</div><div class='cp-stat-value' style='color:var(--chart-1)'>" +
            (r.rating != null ? r.rating : "—") +
            "</div><div class='cp-stat-sub'>" +
            (r.attended ? r.attended + " contest(s) attended" : "No contests yet") +
            "</div></div><div class='cp-card'><div class='cp-stat-label'>Submission Streak</div><div class='cp-stat-value'>" +
            n.currentStreak +
            "<span class='cp-stat-unit'>" +
            (n.currentStreak === 1 ? " day" : " days") +
            "</span></div><div class='cp-stat-sub'>Best " +
            n.bestStreak +
            " day(s)</div></div></div><div class='cp-card'><div class='cp-section-title'>Difficulty Progress<span class='cp-stat-sub' style='font-weight:500'>" +
            a.totalSolved +
            " of " +
            a.totalQuestions +
            " problems solved</span></div>" +
            o +
            "</div><div class='cp-card'><div class='cp-section-title'>Contest Rating History" +
            (r.globalRanking != null
              ? "<span class='cp-stat-sub' style='font-weight:500'>Global rank #" +
                r.globalRanking +
                (r.topPercentage != null ? " · top " + r.topPercentage + "%" : "") +
                "</span>"
              : "") +
            "</div>" +
            qe(r.history) +
            "</div><div class='cp-card'><div class='cp-section-title'>Submission Streak Heatmap<span class='cp-stat-sub' style='font-weight:500'>" +
            n.totalActiveDays +
            " active day(s) in the last year</span></div>" +
            (function (s) {
              for (
                var c = 14 * Math.ceil(s.length / 7) + 3,
                  l = [
                    "var(--surface-muted)",
                    "color-mix(in srgb, var(--success) 30%, var(--surface-muted))",
                    "color-mix(in srgb, var(--success) 55%, var(--surface-muted))",
                    "color-mix(in srgb, var(--success) 78%, var(--surface-muted))",
                    "var(--success)"
                  ],
                  d = "",
                  u = 0;
                u < s.length;
                u++
              )
                d +=
                  "<rect x='" +
                  (3 + 14 * Math.floor(u / 7)) +
                  "' y='" +
                  (3 + (u % 7) * 14) +
                  "' width='11' height='11' rx='2.5' fill='" +
                  l[Mr(s[u].count)] +
                  "'><title>" +
                  p(s[u].date) +
                  " — " +
                  s[u].count +
                  (s[u].count === 1 ? " submission" : " submissions") +
                  "</title></rect>";
              return (
                "<div style='overflow-x:auto'><svg viewBox='0 0 " +
                c +
                " 101' width='" +
                c +
                "' height='101' class='cp-chart-svg' style='width:auto;min-width:" +
                c +
                "px'>" +
                d +
                "</svg></div><div class='cp-legend' style='margin-top:.6rem'><span class='cp-legend-item'>Less</span>" +
                l
                  .map(function (h) {
                    return (
                      "<span class='cp-legend-dot' style='background:" +
                      h +
                      ";border-radius:2.5px'></span>"
                    );
                  })
                  .join("") +
                "<span class='cp-legend-item'>More</span></div>"
              );
            })(n.cells) +
            "</div><div class='cp-stat-sub' style='text-align:right'>Last updated " +
            Z(new Date(t.fetchedAt).toISOString()) +
            " · cached for 15 min</div>"
          );
        })();
      case "integrations":
        return Yr();
      case "customPlatforms":
        return en();
      case "github":
        return (function () {
          var e = i.github.username;
          if (!e)
            return "<div class='cp-card'><div class='cp-section-title'>Connect your GitHub</div><div class='cp-stat-sub' style='margin-bottom:.75rem'>Enter a GitHub username to pull in repositories, commit activity, contribution streak, top languages, profile stats and recent activity. Only GitHub's public API is called, and responses are auto-refreshes every time you open this tab.</div><div class='cp-stat-sub' style='margin-bottom:.75rem'>Public GitHub activity syncs automatically. Private activity (private repos, private contributions) requires GitHub token/OAuth.</div><div class='cp-form-row'><div style='flex:2;min-width:220px'><label>GitHub username</label><input class='cp-input' type='text' id='gh-username-input' placeholder='e.g. octocat' /></div></div><button class='cp-btn cp-btn-primary' style='margin-top:.75rem' data-action='gh-connect'>Connect GitHub</button></div>";
          if (D.loading && !D.data)
            return (
              "<div class='cp-card'>" +
              ra() +
              "</div><div class='cp-grid'>" +
              na(4) +
              "</div><div class='cp-card'>" +
              pe("Fetching GitHub data for <b>" + p(e) + "</b>…", { inline: !0 }) +
              "</div>"
            );
          if (D.error && !D.data)
            return (
              "<div class='cp-card'><div class='cp-section-title' style='color:var(--danger)'>Couldn't load GitHub data</div><div class='cp-stat-sub' style='margin-bottom:.75rem'>" +
              p(D.error) +
              "</div><div class='cp-actions'><button class='cp-btn cp-btn-primary' data-action='gh-refresh'>Try again</button><button class='cp-btn' data-action='gh-change-account'>Use a different username</button></div></div>"
            );
          var t = D.data;
          if (!t) return "<div class='cp-empty'>No GitHub data yet.</div>";
          var a = t.profile || {},
            r = t.languages.length ? t.languages[0].pct : 0,
            n = t.languages.length
              ? t.languages
                  .map(function (c, l) {
                    return (
                      "<div class='cp-gh-lang-row'><div class='cp-gh-lang-name'>" +
                      p(c.language) +
                      "</div><div class='cp-gh-lang-track'><div class='cp-gh-lang-fill' style='width:" +
                      (r ? Math.round((c.pct / r) * 100) : 0) +
                      "%;background:var(--" +
                      we[l % we.length] +
                      ")'></div></div><div class='cp-gh-lang-pct'>" +
                      c.pct +
                      "%</div></div>"
                    );
                  })
                  .join("")
              : "<div class='cp-empty'>No public repository languages detected yet.</div>",
            o = t.topRepos.length
              ? t.topRepos
                  .map(function (c) {
                    return (
                      "<a class='cp-gh-repo-card' href='" +
                      c.html_url +
                      "' target='_blank' rel='noopener'><div class='cp-gh-repo-name'>" +
                      p(c.name) +
                      "</div><div class='cp-stat-sub' style='margin:.25rem 0 .6rem'>" +
                      p(c.description || "No description") +
                      "</div><div class='cp-gh-repo-meta'>" +
                      (c.language ? "<span class='cp-badge'>" + p(c.language) + "</span>" : "") +
                      "<span>⭐ " +
                      (c.stargazers_count || 0) +
                      "</span><span>🍴 " +
                      (c.forks_count || 0) +
                      "</span></div></a>"
                    );
                  })
                  .join("")
              : "<div class='cp-empty'>No public repositories found.</div>",
            s = t.activity.length
              ? "<ul class='cp-activity-list'>" +
                t.activity
                  .map(function (c) {
                    return (
                      "<li><span class='cp-activity-date'>" +
                      p(c.when) +
                      "</span><a href='" +
                      c.url +
                      "' target='_blank' rel='noopener'>" +
                      p(c.icon + " " + c.text) +
                      "</a></li>"
                    );
                  })
                  .join("") +
                "</ul>"
              : "<div class='cp-empty'>No recent public activity.</div>";
          return (
            cpRefreshError(D) +
            "<div class='cp-card cp-gh-profile'><span class='cp-gh-avatar cp-gh-avatar-fallback' aria-hidden='true'>" +
            p((a.name || t.username || "?").trim().charAt(0).toUpperCase()) +
            "</span><div class='cp-gh-profile-info'><div class='cp-gh-profile-name'>" +
            p(a.name || t.username) +
            "<span class='cp-stat-sub'> @" +
            p(t.username) +
            "</span></div>" +
            (a.bio
              ? "<div class='cp-stat-sub' style='margin-top:.25rem'>" + p(a.bio) + "</div>"
              : "") +
            "<div class='cp-gh-profile-meta'>" +
            (a.company ? "<span>🏢 " + p(a.company) + "</span>" : "") +
            (a.location ? "<span>📍 " + p(a.location) + "</span>" : "") +
            "<span>📅 Joined " +
            (a.created_at ? a.created_at.slice(0, 10) : "—") +
            "</span></div></div><div class='cp-actions'><button class='cp-btn' data-action='gh-refresh'" +
            (D.loading ? " disabled aria-busy='true'" : "") +
            ">" +
            (D.loading
              ? "<span class='uxa-spinner uxa-spinner--xs' aria-hidden='true'></span> Refreshing…"
              : "⟳ Refresh") +
            "</button><button class='cp-btn' data-action='gh-change-account'>Switch account</button></div></div><div class='cp-grid'><div class='cp-card'><div class='cp-stat-label'>Public Repos</div><div class='cp-stat-value'>" +
            (a.public_repos != null ? a.public_repos : t.repoCount) +
            "</div><div class='cp-stat-sub'>" +
            (a.public_gists != null ? a.public_gists + " public gists" : "") +
            "</div></div><div class='cp-card'><div class='cp-stat-label'>Followers</div><div class='cp-stat-value'>" +
            (a.followers != null ? a.followers : "—") +
            "</div><div class='cp-stat-sub'>Following " +
            (a.following != null ? a.following : "—") +
            "</div></div><div class='cp-card'><div class='cp-stat-label'>Total Stars</div><div class='cp-stat-value'>" +
            t.totalStars +
            "</div><div class='cp-stat-sub'>" +
            t.totalForks +
            " total forks</div></div><div class='cp-card'><div class='cp-stat-label'>Recent Streak</div><div class='cp-stat-value'>" +
            t.streak +
            "<span class='cp-stat-unit'>" +
            (t.streak === 1 ? " day" : " days") +
            "</span></div><div class='cp-stat-sub'>Based on recent public push activity</div></div></div><div class='cp-card'><div class='cp-section-title'>Top Languages</div>" +
            n +
            "</div><div class='cp-card'><div class='cp-section-title'>Top Repositories</div><div class='cp-sub-grid'>" +
            o +
            "</div></div><div class='cp-card'><div class='cp-section-title'>Recent Activity</div>" +
            s +
            "</div><div class='cp-stat-sub'>Public activity syncs automatically every 15 minutes. Private repo/contribution activity requires GitHub token/OAuth.</div><div class='cp-stat-sub' style='text-align:right'>Last updated " +
            Z(new Date(t.fetchedAt).toISOString()) +
            " · cached for 15 min</div>"
          );
        })();
      case "quality":
        return (function () {
          var e = i.projects
            .map(function (t) {
              var a = mt(t),
                r = (function (s) {
                  var c = (s && s.checks) || {};
                  return Oe.filter(function (l) {
                    return !c[l.key];
                  });
                })(t),
                n = ft(a),
                o = Oe.map(function (s) {
                  var c = !(!t.checks || !t.checks[s.key]);
                  return (
                    "<button class='cp-check-chip' data-action='toggle-project-check' data-project='" +
                    t.id +
                    "' data-check='" +
                    s.key +
                    "' data-active='" +
                    c +
                    "'><span class='cp-check-mark'>" +
                    (c ? "✓" : "") +
                    "</span>" +
                    p(s.label) +
                    "</button>"
                  );
                }).join("");
              return (
                "<div class='cp-card' style='margin-bottom:1.15rem'><div class='cp-sub-head'><input class='cp-name-input' type='text' value='" +
                p(t.name) +
                "' data-action='update-project-name' data-project='" +
                t.id +
                "' /><button class='cp-mini-btn' data-action='delete-project' data-project='" +
                t.id +
                "' aria-label='Delete project'>✕</button></div><div style='display:flex;align-items:center;gap:.85rem;flex-wrap:wrap;margin-bottom:.85rem'><div class='cp-stat-value' data-tone='" +
                n +
                "' style='font-size:1.9rem'>" +
                a +
                "<span class='cp-stat-unit'>/100</span></div>" +
                (a >= 75
                  ? "<span class='cp-badge' data-tone='success' style='border-color:var(--success);color:var(--success)'>✓ Resume Ready</span>"
                  : "<span class='cp-badge'>Not resume-ready yet</span>") +
                "</div><div class='cp-check-grid'>" +
                o +
                "</div>" +
                (r.length
                  ? "<div class='cp-insight'><span class='cp-insight-dot' style='background:var(--warning)'></span><div>Missing: " +
                    r
                      .map(function (s) {
                        return p(s.label);
                      })
                      .join(", ") +
                    "</div></div>"
                  : "<div class='cp-insight'><span class='cp-insight-dot' style='background:var(--success)'></span><div>All quality checks complete for this project.</div></div>") +
                "</div>"
              );
            })
            .join("");
          return (
            "<div class='cp-stat-sub' style='margin-bottom:.85rem'>Score each project across 10 resume-relevant checks (10 points each). Projects scoring 75+ are marked Resume Ready.</div>" +
            (i.projects.length
              ? e
              : "<div class='cp-card cp-empty'>No projects yet. Add one to start scoring it.</div>") +
            "<button class='cp-btn cp-btn-primary' data-action='add-project'>+ Add Project</button>"
          );
        })();
      case "readiness":
        return (function () {
          var e,
            t,
            a,
            r,
            n,
            o,
            s,
            c,
            l =
              ((e = i.projects.filter(function (m) {
                return mt(m) >= 75;
              }).length),
              (t = i.projects.filter(function (m) {
                return m.checks && m.checks.liveDemo;
              }).length),
              (a = i.readiness.skills
                .split(",")
                .map(function (m) {
                  return m.trim();
                })
                .filter(Boolean).length),
              (r = {
                resume: i.readiness.resume ? 100 : 0,
                github: i.github.username ? 100 : 0,
                portfolio: i.readiness.portfolioUrl.trim() ? 100 : 0,
                linkedin: i.readiness.linkedinUrl.trim() ? 100 : 0,
                strongProjects: Math.min(100, Math.round((e / 2) * 100)),
                liveDemos: t > 0 ? 100 : 0,
                skills: Math.min(100, Math.round((a / 3) * 100)),
                dsaProgress: Kr(),
                targetRole: i.readiness.targetRole.trim() ? 100 : 0
              }),
              (n = Ar.map(function (m) {
                return {
                  key: m.key,
                  label: m.label,
                  score: r[m.key],
                  editable: m.editable,
                  field: m.field,
                  placeholder: m.placeholder,
                  missing: m.missing,
                  action: m.action
                };
              })),
              (o = Math.round(
                n.reduce(function (m, v) {
                  return m + v.score;
                }, 0) / n.length
              )),
              (s = n.filter(function (m) {
                return m.score < 100;
              })),
              (c = s
                .slice()
                .sort(function (m, v) {
                  return m.score - v.score;
                })
                .slice(0, 3)),
              { items: n, overall: o, missingItems: s, nextActions: c }),
            d = ft(l.overall),
            u = l.items
              .map(function (m) {
                var v,
                  y = ft(m.score);
                return (
                  (v = m.editable
                    ? "<input class='cp-input' type='text' placeholder='" +
                      p(m.placeholder) +
                      "' value='" +
                      p(i.readiness[m.field]) +
                      "' data-action='update-readiness-field' data-field='" +
                      m.field +
                      "' />"
                    : m.key === "resume"
                      ? "<button class='cp-btn" +
                        (i.readiness.resume ? " cp-btn-primary" : "") +
                        "' data-action='toggle-readiness-resume'>" +
                        (i.readiness.resume ? "✓ Marked ready" : "Mark resume ready") +
                        "</button>"
                      : m.key === "github"
                        ? "<div class='cp-stat-sub'>" +
                          (i.github.username
                            ? "Connected as " + p(i.github.username)
                            : "Not connected — set your username in the GitHub tab") +
                          "</div>"
                        : m.key === "strongProjects"
                          ? "<div class='cp-stat-sub'>" +
                            i.projects.filter(function (k) {
                              return mt(k) >= 75;
                            }).length +
                            " project(s) scoring 75+ (see Project Quality tab)</div>"
                          : m.key === "liveDemos"
                            ? "<div class='cp-stat-sub'>" +
                              i.projects.filter(function (k) {
                                return k.checks && k.checks.liveDemo;
                              }).length +
                              " project(s) with a live demo</div>"
                            : m.key === "dsaProgress"
                              ? "<div class='cp-stat-sub'>Read live from your DSA tracker</div>"
                              : ""),
                  "<div class='cp-sub-card'><div class='cp-sub-head'><div style='font-weight:700;font-size:.85rem'>" +
                    p(m.label) +
                    "</div><div class='cp-stat-value' data-tone='" +
                    y +
                    "' style='font-size:1rem'>" +
                    m.score +
                    "%</div></div>" +
                    v +
                    "</div>"
                );
              })
              .join(""),
            h = l.missingItems.length
              ? "<ul style='margin:0;padding-left:1.1rem;font-size:.8rem;color:var(--text-secondary);display:flex;flex-direction:column;gap:.3rem'>" +
                l.missingItems
                  .map(function (m) {
                    return "<li>" + p(m.missing) + "</li>";
                  })
                  .join("") +
                "</ul>"
              : "<div class='cp-stat-sub'>Nothing missing — every readiness area is fully covered.</div>",
            b = l.nextActions.length
              ? "<ol style='margin:0;padding-left:1.1rem;font-size:.82rem;color:var(--text-primary);display:flex;flex-direction:column;gap:.4rem'>" +
                l.nextActions
                  .map(function (m) {
                    return "<li>" + p(m.action) + "</li>";
                  })
                  .join("") +
                "</ol>"
              : "<div class='cp-stat-sub'>You're fully ready — nothing left to act on.</div>";
          return (
            "<div class='cp-card'><div class='cp-section-title'>Overall Readiness</div><div class='cp-stat-value' data-tone='" +
            d +
            "' style='font-size:2.4rem'>" +
            l.overall +
            "<span class='cp-stat-unit'>%</span></div><div class='cp-stat-sub'>Averaged across resume, GitHub, portfolio, LinkedIn, project strength, live demos, skills, DSA progress and target role.</div></div><div class='cp-sub-grid'>" +
            u +
            "</div><div class='cp-card'><div class='cp-section-title'>Missing Items</div>" +
            h +
            "</div><div class='cp-card'><div class='cp-section-title'>Next 3 Actions</div>" +
            b +
            "</div>"
          );
        })();
      case "settings":
        return (
          `<div class='cp-card'><div class='cp-section-title'>⚠️ Reliability of Third-Party APIs</div><div class='cp-stat-sub' style='margin-bottom:.6rem'>LeetCode now syncs through a server-side proxy (<code>/api/leetcode</code>) that queries LeetCode's own API directly and only falls back to a free community mirror if that's unreachable — so a sleeping third-party host no longer sits in the request path by default. CodeChef (<code>codechef-api.vercel.app</code>) still syncs through a free, community-hosted API directly from your browser — not an official endpoint — and can sleep, go down, or rate-limit without warning. Codeforces, AtCoder and GitHub use official APIs and tend to be far more reliable in comparison.</div><div class='cp-stat-sub' style='margin-bottom:.6rem'>To soften that further: responses are cached for a few minutes server-side (LeetCode) or locally for 30 minutes (CodeChef, vs. 15 for official sources) and reused while fresh, requests automatically retry with backoff before giving up, and a "not found" error now says so explicitly — it may just mean an upstream API is temporarily unreachable, not that the handle is wrong.</div><div class='cp-insight'><span class='cp-insight-dot' style='background:var(--warning)'></span><span>If a LeetCode or CodeChef sync fails, try again in a minute or two before assuming the username is wrong — you'll still see your last successfully-synced data in the meantime.</span></div></div><div class='cp-card'><div class='cp-section-title'>Goals</div><div class='cp-stat-sub' style='margin-bottom:.5rem'>Tracked live on the Overview tab — daily problems done vs. this target, and how far your best rating is from the target rating.</div><div class='cp-form-row'><div><label>Target rating</label><input class='cp-input' type='number' data-action='set-goal' data-field='targetRating' value='` +
          (Number(i.goals.targetRating) || 1600) +
          "' /></div><div><label>Daily problem goal</label><input class='cp-input' type='number' min='1' data-action='set-goal' data-field='targetDailyProblems' value='" +
          (Number(i.goals.targetDailyProblems) || 1) +
          "' /></div></div></div><div class='cp-card'><div class='cp-section-title'>Export &amp; Import</div><div class='cp-actions' style='margin-top:.5rem'><button class='cp-btn' data-action='export-json'>⬇ Export JSON</button><button class='cp-btn' data-action='export-csv'>⬇ Export Problems CSV</button><button class='cp-btn' data-action='copy-cp-summary'>📋 Copy Summary</button><button class='cp-btn cp-btn-primary' data-action='export-cp-report'>⬇️ Download Report</button><label class='cp-btn' style='display:inline-flex;align-items:center;cursor:pointer'>⬆ Import JSON<input type='file' accept='application/json' data-action='import-file' style='display:none' /></label></div></div><div class='cp-card'><div class='cp-section-title' style='color:var(--danger)'>Danger Zone</div><div class='cp-stat-sub' style='margin-bottom:.75rem'>This clears all Competitive Programming data on this device. This cannot be undone.</div><button class='cp-btn cp-btn-danger' data-action='reset-all'>Reset all CP data</button></div>"
        );
      default:
        return (function () {
          var e = (function () {
              var s = {};
              i.problems.forEach(function (u) {
                u.date && (s[u.date] = !0);
              });
              var c = 0,
                l = new Date();
              for (l.setHours(0, 0, 0, 0); ;) {
                var d = l.toISOString().slice(0, 10);
                if (!s[d]) {
                  if (d === I()) {
                    l.setDate(l.getDate() - 1);
                    continue;
                  }
                  break;
                }
                (c++, l.setDate(l.getDate() - 1));
              }
              return c;
            })(),
            t = (function () {
              var s = null;
              return (
                i.platforms.forEach(function (c) {
                  var l = ie(c.id);
                  l != null && (s == null || l > s.value) && (s = { value: l, name: c.name });
                }),
                s
              );
            })(),
            a = ia(),
            r = a.length ? a[0] : null,
            n = i.problems
              .slice()
              .sort(function (s, c) {
                return s.date < c.date ? 1 : -1;
              })
              .slice(0, 5),
            o = i.platforms
              .map(function (s) {
                var c = Be(s.id),
                  l = ie(s.id);
                return (
                  "<div class='cp-card'><div class='cp-stat-label'>" +
                  p(s.name) +
                  (s.handle ? " · " + p(s.handle) : "") +
                  "</div><div class='cp-stat-value' style='color:var(--" +
                  s.color +
                  ")'>" +
                  (c ?? "—") +
                  "</div><div class='cp-stat-sub'>" +
                  (l != null ? "Peak " + l : "No ratings logged yet") +
                  "</div></div>"
                );
              })
              .join("");
          return (
            "<div class='cp-grid'><div class='cp-card'><div class='cp-stat-label'>Current Streak</div><div class='cp-stat-value'>" +
            e +
            "<span class='cp-stat-unit'>" +
            (e === 1 ? " day" : " days") +
            "</span></div><div class='cp-stat-sub'>Solve today to keep it alive</div></div><div class='cp-card'><div class='cp-stat-label'>Problems Solved</div><div class='cp-stat-value'>" +
            i.problems.length +
            "</div><div class='cp-stat-sub'>Goal: " +
            (Number(i.goals.targetDailyProblems) || 1) +
            "/day</div></div><div class='cp-card'><div class='cp-stat-label'>Best Rating</div><div class='cp-stat-value'>" +
            (t ? t.value : "—") +
            "</div><div class='cp-stat-sub'>" +
            (t ? t.name : "Log a rating to begin") +
            "</div></div><div class='cp-card'><div class='cp-stat-label'>Next Contest</div><div class='cp-stat-value' style='font-size:1.1rem'>" +
            (r ? p(r.name) : "—") +
            "</div><div class='cp-stat-sub'>" +
            (r ? "in " + sa(r.date) + " day(s) · " + r.date : "None scheduled") +
            "</div></div></div>" +
            Pr() +
            "<div class='cp-grid' style='margin-top:-.35rem'>" +
            pn() +
            "</div><div class='cp-sub-grid'>" +
            o +
            "</div><div class='cp-card'><div class='cp-section-title'>Recent Activity</div>" +
            (n.length
              ? "<ul class='cp-activity-list'>" +
                n
                  .map(function (s) {
                    return (
                      "<li><span class='cp-activity-date'>" +
                      p(s.date || "—") +
                      "</span><span>" +
                      p(s.title || "Untitled problem") +
                      "</span><span class='cp-badge'>" +
                      p(s.difficulty || "Unrated") +
                      "</span></li>"
                    );
                  })
                  .join("") +
                "</ul>"
              : "<div class='cp-empty'>No problems logged yet — add one from the Problems Solved tab.</div>") +
            "</div>"
          );
        })();
    }
  }
  function gt(e) {
    var t = e.target.closest("[data-tab]");
    if (t) {
      if (
        ((i.activeTab = t.getAttribute("data-tab")),
        A(),
        g(),
        i.activeTab !== "github" ||
          !i.github.username ||
          D.data ||
          D.loading ||
          De(i.github.username, !1),
        i.activeTab !== "leetcode" ||
          !i.leetcode.username ||
          E.data ||
          E.loading ||
          Ie(i.leetcode.username, !1),
        i.activeTab !== "contests" || U.data || U.loading || ut(!1),
        i.activeTab !== "contests" || F.data || F.loading || pt(!1),
        i.activeTab !== "contests" || O.data || O.loading || yt(!1),
        i.activeTab !== "apiHealth" || ja(),
        i.activeTab === "integrations")
      ) {
        var a = i.integrations.codeforces.username,
          r = i.integrations.codechef.username,
          n = i.integrations.atcoder.username,
          o = i.integrations.codewars.username,
          s = i.integrations.gfg.username;
        (!a || P.data || P.loading || je(a, !1),
          !r || j.data || j.loading || Te(r, !1),
          !n || T.data || T.loading || Ne(n, !1),
          !o || _.data || _.loading || Me(o, !1),
          !s || L.data || L.loading || Le(s, !1));
      }
      He(!1);
    } else {
      var c = e.target.closest("[data-view]");
      if (c) {
        var l = c.getAttribute("data-view");
        (l !== "daily" && l !== "weekly" && l !== "monthly") || ((i.activityView = l), A(), g());
      } else {
        var d = e.target.closest("[data-action]");
        if (d) {
          var u = d.getAttribute("data-action");
          if (u) {
            if (u === "open-platform-site")
              return e.target.closest("a")
                ? void 0
                : void Vr(d.getAttribute("data-site-url") || "");
            if (u === "api-health-check") return void Ia(!0);
            if (u === "add-activity") {
              var h = document.getElementById("cp-act-date").value || I(),
                b = document.getElementById("cp-act-category").value || "other",
                m = Number(document.getElementById("cp-act-hours").value) || 0,
                v = Number(document.getElementById("cp-act-minutes").value) || 0,
                y = Math.round(60 * m + v),
                k = document.getElementById("cp-act-notes").value;
              return y <= 0
                ? void alert("Enter a duration greater than 0 (hours and/or minutes).")
                : (i.activities.push({ id: z(), date: h, category: b, minutes: y, notes: k }),
                  A(),
                  void g());
            }
            if (u === "delete-activity") {
              var R = d.getAttribute("data-activity");
              return (
                (i.activities = i.activities.filter(function (S) {
                  return S.id !== R;
                })),
                A(),
                void g()
              );
            }
            if (u === "export-activity-csv")
              return (
                (x = [["Date", "Category", "Minutes", "Duration", "Notes"]]),
                ca().forEach(function (S) {
                  x.push([
                    S.date || "",
                    la(S.category).label,
                    Number(S.minutes) || 0,
                    ae(S.minutes),
                    S.notes || ""
                  ]);
                }),
                void Re(
                  "cp-coding-activity.csv",
                  x.map(function (S) {
                    return S.map(function (Y) {
                      var ye = String(Y ?? "");
                      return /[",\n]/.test(ye) ? '"' + ye.replace(/"/g, '""') + '"' : ye;
                    }).join(",");
                  }).join(`
`),
                  "text/csv"
                )
              );
            var x;
            if (u === "add-platform") {
              var C = i.platforms.map(function (S) {
                  return S.color;
                }),
                f =
                  we.filter(function (S) {
                    return C.indexOf(S) === -1;
                  })[0] || we[i.platforms.length % we.length];
              return (
                i.platforms.push({ id: z(), name: "New Platform", handle: "", color: f }),
                A(),
                void g()
              );
            }
            if (u === "delete-platform") {
              var w = d.getAttribute("data-platform");
              return confirm("Delete this platform and its rating history?")
                ? ((i.platforms = i.platforms.filter(function (S) {
                    return S.id !== w;
                  })),
                  (i.ratings = i.ratings.filter(function (S) {
                    return S.platformId !== w;
                  })),
                  A(),
                  void g())
                : void 0;
            }
            if (u === "delete-rating") {
              var N = d.getAttribute("data-rating");
              return (
                (i.ratings = i.ratings.filter(function (S) {
                  return S.id !== N;
                })),
                A(),
                void g()
              );
            }
            if (u === "add-custom-platform") {
              var G = document.getElementById("cp-cplat-name"),
                V = document.getElementById("cp-cplat-username"),
                B = document.getElementById("cp-cplat-url"),
                M = G ? G.value.trim() : "",
                W = V ? V.value.trim() : "",
                q = B ? B.value.trim() : "";
              if (!M) return void alert("Give the platform a name.");
              if (q && !se(q)) return void alert("Profile URL must be a valid http(s) URL.");
              var ee = ht({ name: M, username: W, profileUrl: q, dateAdded: I() });
              return (i.customPlatforms.push(ee), A(), g(), void Je(ee, !1));
            }
            if (u === "delete-custom-platform") {
              var X = d.getAttribute("data-cplat");
              return (
                (i.customPlatforms = i.customPlatforms.filter(function (S) {
                  return S.id !== X;
                })),
                delete Ce[X],
                A(),
                void g()
              );
            }
            if (u === "sync-custom-platform") {
              var fe = d.getAttribute("data-cplat"),
                ge = i.customPlatforms.filter(function (S) {
                  return S.id === fe;
                })[0];
              return ge ? void Je(ge, !0) : void 0;
            }
            if (u === "add-project") {
              var he = {};
              return (
                Oe.forEach(function (S) {
                  he[S.key] = !1;
                }),
                i.projects.push({ id: z(), name: "New Project", checks: he }),
                A(),
                void g()
              );
            }
            if (u === "delete-project") {
              var Qe = d.getAttribute("data-project");
              return confirm("Delete this project and its quality checklist?")
                ? ((i.projects = i.projects.filter(function (S) {
                    return S.id !== Qe;
                  })),
                  A(),
                  void g())
                : void 0;
            }
            if (u === "toggle-project-check") {
              var In = d.getAttribute("data-project"),
                Ua = d.getAttribute("data-check"),
                be = i.projects.filter(function (S) {
                  return S.id === In;
                })[0];
              return be
                ? ((be.checks && typeof be.checks == "object") || (be.checks = {}),
                  (be.checks[Ua] = !be.checks[Ua]),
                  A(),
                  void g())
                : void 0;
            }
            if (u === "toggle-readiness-resume")
              return ((i.readiness.resume = !i.readiness.resume), A(), void g());
            if (u === "add-rating") {
              var Fa = document.getElementById("cp-rating-platform").value,
                Pn = document.getElementById("cp-rating-date").value || I(),
                Oa = Number(document.getElementById("cp-rating-value").value),
                jn = document.getElementById("cp-rating-contest").value;
              return Fa && isFinite(Oa)
                ? (i.ratings.push({ id: z(), platformId: Fa, date: Pn, rating: Oa, contest: jn }),
                  A(),
                  void g())
                : void alert("Pick a platform and enter a numeric rating.");
            }
            if (u === "delete-problem") {
              var Tn = d.getAttribute("data-problem");
              return (
                (i.problems = i.problems.filter(function (S) {
                  return S.id !== Tn;
                })),
                A(),
                void g()
              );
            }
            if (u === "add-problem") {
              var Nn = document.getElementById("cp-prob-date").value || I(),
                Ga = document.getElementById("cp-prob-platform").value,
                Ba = document.getElementById("cp-prob-difficulty").value,
                At = document.getElementById("cp-prob-title").value,
                za = document.getElementById("cp-prob-tags").value,
                Mn = document.getElementById("cp-prob-url").value;
              if (!At) return void alert("Give the problem a title.");
              var Ln = za
                ? za
                    .split(",")
                    .map(function (S) {
                      return S.trim();
                    })
                    .filter(Boolean)
                : [];
              return (
                i.problems.push({
                  id: z(),
                  date: Nn,
                  platform: Ga || "",
                  difficulty: Ba,
                  title: At,
                  tags: Ln,
                  url: Mn
                }),
                hn(At, Ba, Ga),
                A(),
                void g()
              );
            }
            if (u === "delete-contest") {
              var _n = d.getAttribute("data-contest");
              return (
                (i.contests = i.contests.filter(function (S) {
                  return S.id !== _n;
                })),
                A(),
                void g()
              );
            }
            if (u === "add-contest") {
              var St = document.getElementById("cp-contest-name").value,
                Hn = document.getElementById("cp-contest-platform").value,
                Va = document.getElementById("cp-contest-date").value || I(),
                Un = document.getElementById("cp-contest-type").value,
                Fn = document.getElementById("cp-contest-notes").value,
                Rt = document.getElementById("cp-contest-join").value.trim(),
                Et = document.getElementById("cp-contest-rank").value,
                Dt = document.getElementById("cp-contest-rating-change").value,
                It = document.getElementById("cp-contest-solved").value,
                Wa = document.getElementById("cp-contest-missreason"),
                On = Wa ? Wa.value : "",
                Gn = Et !== "" && isFinite(Number(Et)) ? Number(Et) : null,
                Bn = Dt !== "" && isFinite(Number(Dt)) ? Number(Dt) : null,
                zn = It !== "" && isFinite(Number(It)) ? Number(It) : null,
                Ya = se(Rt) ? Rt : "";
              return St
                ? Rt && !Ya
                  ? void alert("Join link must be a valid http(s) URL.")
                  : (i.contests.push({
                      id: z(),
                      name: St,
                      platform: Hn,
                      date: Va,
                      type: Un,
                      notes: Fn,
                      joinUrl: Ya,
                      rank: Gn,
                      ratingChange: Bn,
                      solved: zn,
                      missReason: On
                    }),
                    Ha(St, !1, Va),
                    A(),
                    void g())
                : void alert("Give the contest a name.");
            }
            if (u === "delete-virtual-contest") {
              var Vn = d.getAttribute("data-vc");
              return (
                (i.virtualContests = i.virtualContests.filter(function (S) {
                  return S.id !== Vn;
                })),
                A(),
                void g()
              );
            }
            if (u === "add-virtual-contest") {
              var Pt = document.getElementById("cp-vc-name").value,
                $e = document.getElementById("cp-vc-start").value || I(),
                qa = document.getElementById("cp-vc-end").value || $e,
                jt = document.getElementById("cp-vc-solved").value,
                Tt = document.getElementById("cp-vc-rating").value,
                Ue = document.getElementById("cp-vc-upsolved").value,
                Wn = document.getElementById("cp-vc-learning").value,
                Yn = document.getElementById("cp-vc-mistakes").value,
                qn = jt !== "" && isFinite(Number(jt)) ? Number(jt) : null,
                Jn = Tt !== "" && isFinite(Number(Tt)) ? Number(Tt) : null;
              return Pt
                ? qa < $e
                  ? void alert("End date can't be before the start date.")
                  : (Ue !== "yes" && Ue !== "no" && Ue !== "partial" && (Ue = "no"),
                    i.virtualContests.push({
                      id: z(),
                      name: Pt,
                      startDate: $e,
                      endDate: qa,
                      solved: qn,
                      ratingEstimate: Jn,
                      upsolved: Ue,
                      learning: Wn,
                      mistakes: Yn
                    }),
                    Ha(Pt, !0, $e),
                    A(),
                    void g())
                : void alert("Give the virtual contest a name.");
            }
            if (u === "cf-upcoming-refresh") return void ut(!0);
            if (u === "cf-upcoming-add") {
              var Nt = Number(d.getAttribute("data-cid")),
                Mt =
                  U.data &&
                  U.data.list &&
                  U.data.list.filter(function (S) {
                    return S.id === Nt;
                  })[0];
              if (!Mt) return;
              var Kn = new Date(1e3 * Mt.startTimeSeconds).toISOString().slice(0, 10);
              return (
                i.contests.push({
                  id: z(),
                  name: Mt.name,
                  platform: "Codeforces",
                  date: Kn,
                  type: "upcoming",
                  notes: "",
                  joinUrl: "https://codeforces.com/contests/" + Nt,
                  rank: null,
                  ratingChange: null,
                  solved: null,
                  cfId: Nt
                }),
                A(),
                void g()
              );
            }
            if (u === "cc-upcoming-refresh") return void pt(!0);
            if (u === "cc-upcoming-add") {
              var Lt = d.getAttribute("data-ccode"),
                _t =
                  F.data &&
                  F.data.list &&
                  F.data.list.filter(function (S) {
                    return S.code === Lt;
                  })[0];
              return _t
                ? (i.contests.push({
                    id: z(),
                    name: _t.name,
                    platform: "CodeChef",
                    date: _t.startDate,
                    type: "upcoming",
                    notes: "",
                    joinUrl: "https://www.codechef.com/" + Lt,
                    rank: null,
                    ratingChange: null,
                    solved: null,
                    ccCode: Lt
                  }),
                  A(),
                  void g())
                : void 0;
            }
            if (u === "ac-upcoming-refresh") return void yt(!0);
            if (u === "ac-upcoming-add") {
              var Ht = d.getAttribute("data-acid"),
                Ut =
                  O.data &&
                  O.data.list &&
                  O.data.list.filter(function (S) {
                    return S.id === Ht;
                  })[0];
              if (!Ut) return;
              var Xn = new Date(1e3 * Ut.startEpoch).toISOString().slice(0, 10);
              return (
                i.contests.push({
                  id: z(),
                  name: Ut.name,
                  platform: "AtCoder",
                  date: Xn,
                  type: "upcoming",
                  notes: "",
                  joinUrl: "https://atcoder.jp/contests/" + Ht,
                  rank: null,
                  ratingChange: null,
                  solved: null,
                  acId: Ht
                }),
                A(),
                void g()
              );
            }
            if (u === "export-cp-report") return void gn();
            if (u === "copy-cp-summary") return void fn();
            if (u === "delete-custom-rating") {
              var Qn = d.getAttribute("data-crating");
              return (
                (i.customRatings = i.customRatings.filter(function (S) {
                  return S.id !== Qn;
                })),
                A(),
                void g()
              );
            }
            if (u === "add-custom-rating") {
              var Ja = document.getElementById("cp-crating-platform"),
                Ka = document.getElementById("cp-crating-date"),
                Ze = document.getElementById("cp-crating-value"),
                Xa = document.getElementById("cp-crating-contest");
              return !Ja || !Ze || Ze.value === "" || !isFinite(Number(Ze.value))
                ? void alert("Enter a numeric rating to log.")
                : (i.customRatings.push({
                    id: z(),
                    customPlatformId: Ja.value,
                    date: (Ka && Ka.value) || I(),
                    rating: Number(Ze.value),
                    contest: (Xa && Xa.value) || ""
                  }),
                  A(),
                  void g());
            }
            if (u === "export-contest-ics") {
              var $n = d.getAttribute("data-contest"),
                Ft = i.contests.filter(function (S) {
                  return S.id === $n;
                })[0];
              return Ft
                ? void Re(
                    (Ft.name || "contest").replace(/[^a-z0-9]+/gi, "-").toLowerCase() + ".ics",
                    Hr(Ft),
                    "text/calendar"
                  )
                : void 0;
            }
            if (u === "apply-problem-filter") {
              var Qa = document.getElementById("cp-prob-filter-search"),
                $a = document.getElementById("cp-prob-filter-platform"),
                Za = document.getElementById("cp-prob-filter-difficulty"),
                er = document.getElementById("cp-prob-filter-tag");
              return (
                (H.search = Qa ? Qa.value : ""),
                (H.platform = $a ? $a.value : ""),
                (H.difficulty = Za ? Za.value : ""),
                (H.tag = er ? er.value : ""),
                void g()
              );
            }
            if (u === "clear-problem-filters")
              return (
                (H.search = ""),
                (H.platform = ""),
                (H.difficulty = ""),
                (H.tag = ""),
                void g()
              );
            if (u === "gh-connect") {
              var tr = document.getElementById("gh-username-input"),
                Ot = tr ? tr.value.trim().replace(/^@/, "") : "";
              return Ot
                ? ((i.github.username = Ot), cpResetSlot(D), A(), g(), void De(Ot, !1))
                : void alert("Enter a GitHub username first.");
            }
            if (u !== "gh-refresh") {
              if (u === "gh-change-account")
                return ((i.github.username = ""), cpResetSlot(D), A(), void g());
              if (u === "lc-connect") {
                var ar = document.getElementById("lc-username-input"),
                  Gt = ar ? ar.value.trim().replace(/^@/, "") : "";
                return Gt
                  ? ((i.leetcode.username = Gt), cpResetSlot(E), A(), g(), void Ie(Gt, !1))
                  : void alert("Enter a LeetCode username first.");
              }
              if (u !== "lc-refresh") {
                if (u === "lc-change-account")
                  return ((i.leetcode.username = ""), cpResetSlot(E), A(), void g());
                if (u === "cw-connect") {
                  var rr = document.getElementById("cw-username-input"),
                    Bt = rr ? rr.value.trim().replace(/^@/, "") : "";
                  return Bt
                    ? ((i.integrations.codewars.username = Bt),
                      cpResetSlot(_),
                      A(),
                      g(),
                      void Me(Bt, !1))
                    : void alert("Enter a Codewars username first.");
                }
                if (u === "cw-refresh")
                  return void (
                    i.integrations.codewars.username && Me(i.integrations.codewars.username, !0)
                  );
                if (u === "cw-change-account")
                  return ((i.integrations.codewars.username = ""), cpResetSlot(_), A(), void g());
                if (u === "gfg-connect") {
                  var nr = document.getElementById("gfg-username-input"),
                    zt = nr ? nr.value.trim().replace(/^@/, "") : "";
                  return zt
                    ? ((i.integrations.gfg.username = zt),
                      cpResetSlot(L),
                      A(),
                      g(),
                      void Le(zt, !1))
                    : void alert("Enter a GFG username first.");
                }
                if (u === "gfg-refresh")
                  return void (i.integrations.gfg.username && Le(i.integrations.gfg.username, !0));
                if (u === "gfg-change-account")
                  return ((i.integrations.gfg.username = ""), cpResetSlot(L), A(), void g());
                if (u === "cf-connect") {
                  var ir = document.getElementById("cf-username-input"),
                    Vt = ir ? ir.value.trim().replace(/^@/, "") : "";
                  return Vt
                    ? ((i.integrations.codeforces.username = Vt),
                      cpResetSlot(P),
                      A(),
                      g(),
                      void je(Vt, !1))
                    : void alert("Enter a Codeforces handle first.");
                }
                if (u !== "cf-refresh") {
                  if (u === "cf-change-account")
                    return (
                      (i.integrations.codeforces.username = ""),
                      cpResetSlot(P),
                      A(),
                      void g()
                    );
                  if (u === "cc-connect") {
                    var sr = document.getElementById("cc-username-input"),
                      Wt = sr ? sr.value.trim().replace(/^@/, "") : "";
                    return Wt
                      ? ((i.integrations.codechef.username = Wt),
                        cpResetSlot(j),
                        A(),
                        g(),
                        void Te(Wt, !1))
                      : void alert("Enter a CodeChef username first.");
                  }
                  if (u !== "cc-refresh") {
                    if (u === "cc-change-account")
                      return (
                        (i.integrations.codechef.username = ""),
                        cpResetSlot(j),
                        A(),
                        void g()
                      );
                    if (u === "ac-connect") {
                      var or = document.getElementById("ac-username-input"),
                        Yt = or ? or.value.trim().replace(/^@/, "") : "";
                      return Yt
                        ? ((i.integrations.atcoder.username = Yt),
                          cpResetSlot(T),
                          A(),
                          g(),
                          void Ne(Yt, !1))
                        : void alert("Enter an AtCoder username first.");
                    }
                    if (u !== "ac-refresh") {
                      if (u === "ac-change-account")
                        return (
                          (i.integrations.atcoder.username = ""),
                          cpResetSlot(T),
                          A(),
                          void g()
                        );
                      if (u === "hr-connect") {
                        var lr = document.getElementById("hr-username-input"),
                          cr = lr ? lr.value.trim().replace(/^@/, "") : "";
                        return cr
                          ? ((i.integrations.hackerrank.username = cr), A(), void g())
                          : void alert("Enter a HackerRank username first.");
                      }
                      if (u === "hr-change-account")
                        return ((i.integrations.hackerrank.username = ""), A(), void g());
                      if (u !== "sync-all")
                        if (u !== "export-json")
                          if (u !== "export-csv") {
                            if (u === "reset-all")
                              return confirm(
                                "This will permanently delete all Competitive Programming data on this device. Continue?"
                              )
                                ? ((i = ne()), A(), void g())
                                : void 0;
                          } else
                            (function () {
                              var S = [["Date", "Platform", "Title", "Difficulty", "Tags", "URL"]];
                              (i.problems.forEach(function (Y) {
                                S.push([
                                  Y.date || "",
                                  Ge(Y.platform) === "Unknown" ? Y.platform || "" : Ge(Y.platform),
                                  Y.title || "",
                                  Y.difficulty || "",
                                  (Y.tags || []).join("|"),
                                  Y.url || ""
                                ]);
                              }),
                                Re(
                                  "cp-problems.csv",
                                  S.map(function (Y) {
                                    return Y.map(function (ye) {
                                      var Jt = String(ye ?? "");
                                      return /[",\n]/.test(Jt)
                                        ? '"' + Jt.replace(/"/g, '""') + '"'
                                        : Jt;
                                    }).join(",");
                                  }).join(`
`),
                                  "text/csv"
                                ));
                            })();
                        else
                          Re(
                            "competitive-programming-data.json",
                            JSON.stringify(i, null, 2),
                            "application/json"
                          );
                      else {
                        var qt = window.__ARISE_WIDGET_UTILS__;
                        if (qt && qt.setIndeterminateBar && t) {
                          var Zn = t.querySelector(".cp-header");
                          qt.setIndeterminateBar(t, !0, {
                            after: Zn,
                            label: "Syncing all platforms"
                          });
                        }
                        Ae(!0);
                      }
                    } else
                      i.integrations.atcoder.username && Ne(i.integrations.atcoder.username, !0);
                  } else
                    i.integrations.codechef.username && Te(i.integrations.codechef.username, !0);
                } else
                  i.integrations.codeforces.username && je(i.integrations.codeforces.username, !0);
              } else i.leetcode.username && Ie(i.leetcode.username, !0);
            } else i.github.username && De(i.github.username, !0);
          }
        }
      }
    }
  }
  function Ca(e) {
    var t = e.target,
      a = t.getAttribute("data-action");
    if (a) {
      if (a === "import-problems-csv") {
        var r = t.files && t.files[0];
        return (r && Br(r), void (t.value = ""));
      }
      if (a === "update-platform") {
        var n = t.getAttribute("data-platform"),
          o = i.platforms.filter(function (x) {
            return x.id === n;
          })[0];
        if (!o) return;
        var s = t.getAttribute("data-field");
        return (
          s === "name" && (o.name = t.value || o.name),
          s === "handle" && (o.handle = t.value),
          A(),
          void g()
        );
      }
      if (a === "update-custom-platform") {
        var c = t.getAttribute("data-cplat"),
          l = i.customPlatforms.filter(function (x) {
            return x.id === c;
          })[0];
        if (!l) return;
        var d = t.getAttribute("data-field");
        if (
          (d === "name" && (l.name = t.value.trim() || "Untitled Platform"),
          d === "username" && (l.username = t.value),
          d === "profileUrl")
        ) {
          var u = t.value.trim();
          if (u && !se(u)) return (alert("Profile URL must be a valid http(s) URL."), void g());
          ((l.profileUrl = u), (l.icon = Sa(u)));
        }
        return (
          delete Ce[l.id],
          at.write(l.id, null),
          (l.syncStatus = "idle"),
          (l.lastSync = null),
          A(),
          g(),
          void Je(l, !1)
        );
      }
      if (a !== "hr-update") {
        if (a === "set-goal") {
          var h = t.getAttribute("data-field"),
            b = Number(t.value);
          return !isFinite(b) || b <= 0 ? void 0 : ((i.goals[h] = b), A(), void g());
        }
        if (a === "update-project-name") {
          var m = t.getAttribute("data-project"),
            v = i.projects.filter(function (x) {
              return x.id === m;
            })[0];
          return v ? ((v.name = t.value || "Untitled Project"), A(), void g()) : void 0;
        }
        if (a !== "update-readiness-field") {
          if (a === "import-file") {
            var y = t.files && t.files[0];
            return (
              y &&
                (function (x) {
                  if (x) {
                    var C = new FileReader();
                    ((C.onload = function () {
                      try {
                        var f = JSON.parse(String(C.result));
                        if (!f || typeof f != "object") throw new Error("bad shape");
                        (Array.isArray(f.platforms) || (f.platforms = ne().platforms),
                          Array.isArray(f.ratings) || (f.ratings = []),
                          Array.isArray(f.problems) || (f.problems = []),
                          Array.isArray(f.contests) || (f.contests = []),
                          Array.isArray(f.virtualContests) || (f.virtualContests = []),
                          f.virtualContests.forEach(function (w) {
                            (typeof w.name != "string" && (w.name = "Untitled Virtual Contest"),
                              typeof w.startDate != "string" && (w.startDate = ""),
                              typeof w.endDate != "string" && (w.endDate = w.startDate),
                              typeof w.solved == "number" ||
                                isFinite(w.solved) ||
                                (w.solved = null),
                              typeof w.ratingEstimate == "number" ||
                                isFinite(w.ratingEstimate) ||
                                (w.ratingEstimate = null),
                              w.upsolved !== "yes" &&
                                w.upsolved !== "no" &&
                                w.upsolved !== "partial" &&
                                (w.upsolved = "no"),
                              typeof w.learning != "string" && (w.learning = ""),
                              typeof w.mistakes != "string" && (w.mistakes = ""));
                          }),
                          Array.isArray(f.customPlatforms) || (f.customPlatforms = []),
                          (f.customPlatforms = f.customPlatforms.map(ht)),
                          Array.isArray(f.customRatings) || (f.customRatings = []),
                          Array.isArray(f.contests) &&
                            f.contests.forEach(function (w) {
                              typeof w.missReason != "string" && (w.missReason = "");
                            }),
                          Array.isArray(f.activities) || (f.activities = []),
                          f.activityView !== "daily" &&
                            f.activityView !== "weekly" &&
                            f.activityView !== "monthly" &&
                            (f.activityView = "daily"),
                          f.goals || (f.goals = { targetRating: 1600, targetDailyProblems: 1 }),
                          (f.github && typeof f.github == "object") ||
                            (f.github = { username: "" }),
                          (f.leetcode && typeof f.leetcode == "object") ||
                            (f.leetcode = { username: "" }),
                          (f.integrations && typeof f.integrations == "object") ||
                            (f.integrations = ne().integrations),
                          (f.integrations.codeforces &&
                            typeof f.integrations.codeforces == "object") ||
                            (f.integrations.codeforces = { username: "" }),
                          (f.integrations.codechef && typeof f.integrations.codechef == "object") ||
                            (f.integrations.codechef = { username: "" }),
                          (f.integrations.atcoder && typeof f.integrations.atcoder == "object") ||
                            (f.integrations.atcoder = { username: "" }),
                          (f.integrations.hackerrank &&
                            typeof f.integrations.hackerrank == "object") ||
                            (f.integrations.hackerrank = { username: "", badges: "", stars: "" }),
                          (f.integrations.codewars && typeof f.integrations.codewars == "object") ||
                            (f.integrations.codewars = { username: "" }),
                          (f.integrations.gfg && typeof f.integrations.gfg == "object") ||
                            (f.integrations.gfg = { username: "" }),
                          (f.cpHistory && typeof f.cpHistory == "object") || (f.cpHistory = {}),
                          (f.version = 1),
                          (f.activeTab = i.activeTab),
                          (i = f),
                          A(),
                          g());
                      } catch {
                        alert(
                          "That file doesn't look like a valid Competitive Programming export."
                        );
                      }
                    }),
                      C.readAsText(x));
                  }
                })(y),
              void (t.value = "")
            );
          }
        } else {
          var k = t.getAttribute("data-field");
          k &&
            Object.prototype.hasOwnProperty.call(i.readiness, k) &&
            ((i.readiness[k] = t.value), A(), g());
        }
      } else {
        var R = t.getAttribute("data-field");
        (R !== "badges" && R !== "stars") || ((i.integrations.hackerrank[R] = t.value), A(), g());
      }
    }
  }
  function Aa() {
    if (Q) {
      var e = Q.querySelectorAll("[data-contest-countdown]");
      if (e.length) {
        for (var t = !1, a = 0; a < e.length; a++) {
          var r = e[a],
            n = oa(r.getAttribute("data-contest-date"));
          n
            ? ["years", "months", "days", "hours", "minutes", "seconds"].forEach(function (o) {
                var s = r.querySelector("[data-cd-unit='" + o + "']");
                s && (s.textContent = n[o]);
              })
            : (t = !0);
        }
        t && i.activeTab === "contests" && g();
      }
    }
  }
  function g() {
    Q &&
      (Q.innerHTML =
        "<div class='cp-wrap'>" +
        (function () {
          return (
            "<div class='cp-header'><div><div class='cp-title'>🏆 Competitive Programming</div><div class='cp-subtitle'>Ratings, problems and contests across Codeforces, CodeChef, AtCoder & more — saved locally on this device.</div>" +
            ((e = ot()) === "none"
              ? "<span class='cp-sync-pill' data-sync='none'>Not connected — add a platform below to enable auto-sync</span>"
              : "<span class='cp-sync-pill' data-sync='" +
                e +
                "'>" +
                (e === "syncing"
                  ? "⟳ Syncing…"
                  : e === "failed"
                    ? "⚠ Sync failed — showing cached data"
                    : "● Synced") +
                (i.lastSynced ? " · Last synced " + Z(new Date(i.lastSynced).toISOString()) : "") +
                "</span>") +
            "</div><div class='cp-actions'><button class='cp-btn' data-action='sync-all'" +
            (ot() === "syncing" ? " disabled" : "") +
            ">" +
            (ot() === "syncing" ? "⟳ Syncing…" : "⟳ Refresh All Platforms") +
            "</button><button class='cp-btn' data-action='export-json'>⬇ JSON</button><button class='cp-btn' data-action='export-csv'>⬇ CSV</button><button class='cp-btn' data-action='export-cp-report'>📄 Report</button><label class='cp-btn' style='display:inline-flex;align-items:center;cursor:pointer'>⬆ Import<input type='file' accept='application/json' data-action='import-file' style='display:none' /></label></div></div><div class='cp-tabs' data-wnav-adopt='true'>" +
            xr
              .map(function (t) {
                return (
                  "<button class='cp-tab' data-tab='" +
                  t +
                  "' data-active='" +
                  (i.activeTab === t) +
                  "'>" +
                  Cr[t] +
                  "</button>"
                );
              })
              .join("") +
            "</div>" +
            dn()
          );
          var e;
        })() +
        Qr() +
        "</div>");
  }
  function Sa(e) {
    if (!se(e)) return null;
    try {
      var t = new URL(e).hostname;
      return t
        ? "https://www.google.com/s2/favicons?domain=" + encodeURIComponent(t) + "&sz=64"
        : null;
    } catch {
      return null;
    }
  }
  function ht(e) {
    e = e && typeof e == "object" ? e : {};
    var t = typeof e.profileUrl == "string" ? e.profileUrl.trim() : "";
    return {
      id: typeof e.id == "string" && e.id ? e.id : z(),
      name: typeof e.name == "string" && e.name.trim() ? e.name.trim() : "Untitled Platform",
      username: typeof e.username == "string" ? e.username : "",
      profileUrl: t,
      icon: Sa(t),
      dateAdded: typeof e.dateAdded == "string" && e.dateAdded ? e.dateAdded : I(),
      lastSync: typeof e.lastSync == "number" ? e.lastSync : null,
      syncStatus:
        ["idle", "syncing", "synced", "failed"].indexOf(e.syncStatus) !== -1 ? e.syncStatus : "idle"
    };
  }
  function Ra() {
    return [
      {
        key: "codeforces",
        label: "Codeforces",
        nameTest: /codeforces/,
        hostTest: /codeforces\.com$/,
        fetch: function (e) {
          return ma(e);
        },
        profileUrl: function (e) {
          return "https://codeforces.com/profile/" + encodeURIComponent(e);
        },
        summary: function (e) {
          var t = e.profile || {};
          return (
            (t.rating != null ? "Rating " + t.rating : "Unrated") + (t.rank ? " · " + t.rank : "")
          );
        }
      },
      {
        key: "codechef",
        label: "CodeChef",
        nameTest: /codechef/,
        hostTest: /codechef\.com$/,
        fetch: function (e) {
          return fa(e);
        },
        profileUrl: function (e) {
          return "https://www.codechef.com/users/" + encodeURIComponent(e);
        },
        summary: function (e) {
          var t = e.profile || {};
          return (
            (t.rating != null ? "Rating " + t.rating : "Unrated") + (t.stars ? " · " + t.stars : "")
          );
        }
      },
      {
        key: "atcoder",
        label: "AtCoder",
        nameTest: /atcoder/,
        hostTest: /atcoder\.jp$/,
        fetch: function (e) {
          return ga(e);
        },
        profileUrl: function (e) {
          return "https://atcoder.jp/users/" + encodeURIComponent(e);
        },
        summary: function (e) {
          var t = e.profile || {};
          return t.rating != null ? "Rating " + t.rating : "Unrated";
        }
      },
      {
        key: "github",
        label: "GitHub",
        nameTest: /^github$/,
        hostTest: /(^|\.)github\.com$/,
        fetch: function (e) {
          return We(ke + "/users/" + encodeURIComponent(e)).then(function (t) {
            return { profile: t };
          });
        },
        profileUrl: function (e) {
          return "https://github.com/" + encodeURIComponent(e);
        },
        summary: function (e) {
          var t = e.profile || {};
          return (
            (t.public_repos != null ? t.public_repos + " repos" : "") +
            (t.followers != null ? " · " + t.followers + " followers" : "")
          );
        }
      },
      {
        key: "leetcode",
        label: "LeetCode",
        nameTest: /leetcode/,
        hostTest: /leetcode\.com$/,
        fetch: function (e) {
          return Ye(xe + "/userProfile/" + encodeURIComponent(e)).then(function (t) {
            return { profile: t };
          });
        },
        profileUrl: function (e) {
          return "https://leetcode.com/" + encodeURIComponent(e);
        },
        summary: function (e) {
          var t = e.profile || {};
          return t.totalSolved != null ? t.totalSolved + " solved" : "";
        }
      },
      {
        key: "codewars",
        label: "Codewars",
        nameTest: /codewars/,
        hostTest: /codewars\.com$/,
        fetch: function (e) {
          return ha(e);
        },
        profileUrl: function (e) {
          return "https://www.codewars.com/users/" + encodeURIComponent(e);
        },
        summary: function (e) {
          var t = e.profile || {};
          return (
            (t.rankName ? t.rankName : "Unranked") +
            (t.honor != null ? " · " + t.honor + " honor" : "")
          );
        }
      },
      {
        key: "gfg",
        label: "GeeksforGeeks",
        nameTest: /geeksforgeeks|gfg/,
        hostTest: /geeksforgeeks\.org$/,
        fetch: function (e) {
          return ba(e);
        },
        profileUrl: function (e) {
          return "https://www.geeksforgeeks.org/user/" + encodeURIComponent(e);
        },
        summary: function (e) {
          var t = e.profile || {};
          return (
            (t.totalSolved != null ? t.totalSolved + " solved" : "") +
            (t.codingScore != null ? " · Score " + t.codingScore : "")
          );
        }
      }
    ];
  }
  function bt(e) {
    var t = ((e && e.name) || "").trim().toLowerCase(),
      a = "";
    try {
      e && e.profileUrl && se(e.profileUrl) && (a = new URL(e.profileUrl).hostname.toLowerCase());
    } catch {}
    for (var r = Ra(), n = 0; n < r.length; n++) {
      var o = r[n];
      if (o.nameTest.test(t) || (a && o.hostTest.test(a))) return o;
    }
    return null;
  }
  function Je(e, t) {
    var a = bt(e);
    if (!(!a || !e.username)) {
      var r = Ce[e.id] || (Ce[e.id] = { loading: !1, error: null, data: null });
      if (!r.loading) {
        var n = t ? null : at.read(e.id);
        if (n && Date.now() - n.fetchedAt < 9e5)
          return (
            (r.data = n),
            (r.loading = !1),
            (r.error = null),
            (e.syncStatus = "synced"),
            (e.lastSync = n.fetchedAt),
            void g()
          );
        (n && (r.data = n),
          (r.loading = !0),
          (r.error = null),
          (e.syncStatus = "syncing"),
          A(),
          g(),
          a
            .fetch(e.username)
            .then(function (o) {
              ((o.fetchedAt = Date.now()),
                at.write(e.id, o),
                (r.loading = !1),
                (r.error = null),
                (r.data = o),
                (e.syncStatus = "synced"),
                (e.lastSync = o.fetchedAt),
                A(),
                g());
            })
            .catch(function (o) {
              ((r.loading = !1),
                (r.error = (o && o.message) || "Sync failed."),
                (e.syncStatus = "failed"),
                A(),
                g());
            }));
      }
    }
  }
  function He(e) {
    i.customPlatforms.forEach(function (t) {
      bt(t) && t.username && Je(t, e);
    });
  }
  var ve = {
      github: { status: "idle", latencyMs: null, checkedAt: null, note: "" },
      codeforces: { status: "idle", latencyMs: null, checkedAt: null, note: "" },
      leetcode: { status: "idle", latencyMs: null, checkedAt: null, note: "" },
      codechef: { status: "idle", latencyMs: null, checkedAt: null, note: "" },
      atcoder: { status: "idle", latencyMs: null, checkedAt: null, note: "" }
    },
    Ea = !1;
  function Da() {
    return [
      {
        key: "github",
        label: "GitHub",
        icon: "🐙",
        kind: "Official API",
        url: ke + "/rate_limit",
        note: "Pings GitHub's own public rate-limit endpoint — no account needed."
      },
      {
        key: "codeforces",
        label: "Codeforces",
        icon: "🟦",
        kind: "Official API",
        url: Fe + "/contest.list?gym=false",
        note: "Same endpoint the Live Codeforces Contests card already calls."
      },
      {
        key: "leetcode",
        label: "LeetCode",
        icon: "🧩",
        kind: "Server proxy (official GraphQL, community mirror fallback)",
        url: xe + "/userProfile/tourist",
        note: "Checks the server-side proxy using a well-known handle."
      },
      {
        key: "codechef",
        label: "CodeChef",
        icon: "🟫",
        kind: "Community-hosted API",
        url: tt + "/contests",
        note: "Same generic endpoint the Live CodeChef Contests card already calls — not tied to any handle."
      },
      {
        key: "atcoder",
        label: "AtCoder",
        icon: "🟨",
        kind: "Official (undocumented) endpoint",
        url: "/api/public-api/atcoder/users/tourist/history/json",
        note: "Same per-user endpoint real syncs use, checked against a known active handle."
      }
    ];
  }
  function $r(e) {
    var t = {
      idle: { label: "Not checked yet", attr: "" },
      checking: { label: "⟳ Checking…", attr: "" },
      ok: { label: "● Online", attr: " data-tone='success'" },
      degraded: {
        label: "⚠ Responded with an error",
        attr: " style='border-color:var(--warning);color:var(--warning)'"
      },
      down: { label: "✖ Unreachable", attr: " data-tone='danger'" }
    }[e] || { label: e, attr: "" };
    return "<span class='cp-badge'" + t.attr + ">" + t.label + "</span>";
  }
  function Ia(e) {
    var t = Da();
    ((Ea = !0),
      t.forEach(function (a) {
        ve[a.key].status = "checking";
      }),
      g(),
      t.forEach(function (a) {
        var r = Date.now(),
          n = typeof AbortController < "u" ? new AbortController() : null,
          o =
            n &&
            setTimeout(function () {
              n.abort();
            }, 8e3);
        Promise.resolve()
          .then(function () {
            return fetch(a.url, n ? { signal: n.signal } : {});
          })
          .then(function (s) {
            o && clearTimeout(o);
            var c = Date.now() - r;
            ((ve[a.key] = s.ok
              ? { status: "ok", latencyMs: c, checkedAt: Date.now(), note: "" }
              : {
                  status: "degraded",
                  latencyMs: c,
                  checkedAt: Date.now(),
                  note: "Responded with HTTP " + s.status + "."
                }),
              Pa() === "apiHealth" && g());
          })
          .catch(function (s) {
            o && clearTimeout(o);
            var c = Date.now() - r;
            ((ve[a.key] = {
              status: "down",
              latencyMs: c,
              checkedAt: Date.now(),
              note:
                s && s.name === "AbortError"
                  ? "Timed out after 8s."
                  : "Request failed — likely blocked by an extension/CSP, offline, or the service is down."
            }),
              Pa() === "apiHealth" && g());
          });
      }));
  }
  function Pa() {
    return i.activeTab;
  }
  function ja() {
    Ea || Ia(!1);
  }
  function Zr() {
    var e = Da(),
      t = e.some(function (n) {
        return ve[n.key].status === "checking";
      }),
      a = e
        .map(function (n) {
          var o = ve[n.key],
            s = { ok: "success", degraded: "warning", down: "danger" }[o.status] || "border";
          return (
            "<div class='cp-sub-card' style='border-left-color:var(--" +
            s +
            ")'><div class='cp-sub-head'><strong>" +
            n.icon +
            " " +
            p(n.label) +
            "</strong>" +
            $r(o.status) +
            "</div><div class='cp-stat-sub' style='margin:0 0 .3rem'>" +
            p(n.kind) +
            "</div><div class='cp-stat-sub' style='margin:0 0 .3rem'>" +
            p(n.note) +
            "</div>" +
            (o.latencyMs != null
              ? "<div class='cp-stat-sub'>Response time: " + o.latencyMs + "ms</div>"
              : "") +
            (o.checkedAt
              ? "<div class='cp-stat-sub'>Last checked " +
                Z(new Date(o.checkedAt).toISOString()) +
                "</div>"
              : "") +
            (o.note && o.status !== "ok"
              ? "<div class='cp-sync-error'>" + p(o.note) + "</div>"
              : "") +
            "</div>"
          );
        })
        .join(""),
      r = e.filter(function (n) {
        return ve[n.key].status === "ok";
      }).length;
    return (
      "<div class='cp-stat-sub' style='margin-bottom:.75rem'>Checks whether each platform's API is reachable right now — independent of any connected account. If a platform shows Unreachable here, the service itself is likely down or blocked, not your username or handle.</div><div class='cp-actions' style='margin-bottom:.85rem'><button class='cp-btn cp-btn-primary' data-action='api-health-check'" +
      (t ? " disabled" : "") +
      ">" +
      (t ? "⟳ Checking all platforms…" : "⟳ Check All Platform APIs") +
      "</button>" +
      (r
        ? "<span class='cp-stat-sub' style='margin:0'>" + r + "/" + e.length + " online</span>"
        : "") +
      "</div><div class='cp-sub-grid'>" +
      a +
      "</div>"
    );
  }
  function en() {
    var e = i.customPlatforms,
      t = e
        .map(function (r) {
          var n = "<span style='font-size:1.15rem;flex-shrink:0'>🌐</span>",
            o =
              r.profileUrl && se(r.profileUrl)
                ? "<a href='" +
                  p(r.profileUrl) +
                  "' target='_blank' rel='noopener noreferrer' style='font-size:.72rem;font-weight:600'>Open profile ↗</a>"
                : "",
            s = bt(r),
            c = s ? Ce[r.id] : null,
            l = "";
          if (s) {
            var d = r.username
                ? c && c.loading
                  ? "Syncing…"
                  : r.syncStatus === "failed"
                    ? "Sync failed"
                    : r.syncStatus === "synced"
                      ? "Synced"
                      : "Not synced yet"
                : "Add a username to enable sync",
              u =
                r.syncStatus === "failed"
                  ? "danger"
                  : r.syncStatus === "synced"
                    ? "success"
                    : "neutral",
              h = r.username
                ? "<button class='cp-btn' data-action='sync-custom-platform' data-cplat='" +
                  r.id +
                  "'" +
                  (c && c.loading ? " disabled" : "") +
                  ">" +
                  (c && c.loading ? "⟳ Syncing…" : "⟳ Refresh") +
                  "</button>"
                : "",
              b =
                c && c.data
                  ? "<div class='cp-stat-sub' style='margin-top:.4rem'>" +
                    p(s.summary(c.data)) +
                    "</div>"
                  : "",
              m = c && c.error ? "<div class='cp-sync-error'>" + p(c.error) + "</div>" : "",
              v = r.lastSync
                ? "<div class='cp-stat-sub'>Last synced " +
                  p(Z(new Date(r.lastSync).toISOString())) +
                  "</div>"
                : "";
            l =
              "<div style='display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;margin-top:.5rem'><span class='cp-badge' data-tone='" +
              u +
              "'>" +
              p(s.label + " · auto-sync · " + d) +
              "</span>" +
              o +
              h +
              "</div>" +
              b +
              m +
              v;
          } else
            l =
              "<div style='display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;margin-top:.5rem'><span class='cp-badge'>Profile Only</span>" +
              o +
              "</div>";
          return (
            "<div class='cp-sub-card'><div class='cp-sub-head'>" +
            n +
            "<input class='cp-name-input' style='flex:1' type='text' value='" +
            p(r.name) +
            "' data-action='update-custom-platform' data-field='name' data-cplat='" +
            r.id +
            "' /><button class='cp-mini-btn' data-action='delete-custom-platform' data-cplat='" +
            r.id +
            "' aria-label='Delete platform'>✕</button></div><input class='cp-input' style='margin-bottom:.5rem' type='text' placeholder='Username / handle' value='" +
            p(r.username) +
            "' data-action='update-custom-platform' data-field='username' data-cplat='" +
            r.id +
            "' /><input class='cp-input' style='margin-bottom:.5rem' type='text' placeholder='Profile URL (https://...)' value='" +
            p(r.profileUrl) +
            "' data-action='update-custom-platform' data-field='profileUrl' data-cplat='" +
            r.id +
            "' /><div class='cp-stat-sub'>Added " +
            p(r.dateAdded) +
            "</div>" +
            l +
            on(r.id) +
            "</div>"
          );
        })
        .join(""),
      a = Ra()
        .map(function (r) {
          return r.label;
        })
        .join(", ");
    return (
      "<div class='cp-stat-sub' style='margin-bottom:.85rem'>Track any platform not covered above. Platforms matching a supported adapter (" +
      p(a) +
      ") sync automatically from their public API whenever you open this page — responses are cached, and you can refresh manually. Everything else is saved as a bookmark, marked “Profile Only,” with one-click access to the profile page. No scraping of unsupported sites is attempted.</div><div class='cp-card'><div class='cp-section-title'>Add a Custom Platform</div><div class='cp-form-row'><div><label>Platform name</label><input class='cp-input' type='text' id='cp-cplat-name' placeholder='e.g. HackerEarth' /></div><div><label>Username</label><input class='cp-input' type='text' id='cp-cplat-username' placeholder='e.g. your_handle' /></div><div style='flex:2;min-width:220px'><label>Profile URL (optional)</label><input class='cp-input' type='text' id='cp-cplat-url' placeholder='https://...' /></div></div><button class='cp-btn cp-btn-primary' style='margin-top:.75rem' data-action='add-custom-platform'>+ Add Platform</button></div>" +
      (e.length
        ? "<div class='cp-sub-grid'>" + t + "</div>"
        : "<div class='cp-card cp-empty'>No custom platforms yet — add one above.</div>") +
      ln()
    );
  }
  function yt(e) {
    if (!O.loading) {
      var t = e ? null : ta.read("list");
      if (t && Date.now() - t.fetchedAt < 18e5) {
        ((O.data = t), (O.loading = !1), (O.error = null), g());
        return;
      }
      ((O.loading = !0),
        (O.error = null),
        g(),
        Ee("/api/public-api/atcoder/resources/contests.json", {
          errorFor: function () {
            return "Couldn't reach AtCoder's public contest list.";
          }
        })
          .then(function (a) {
            var r = Date.now() / 1e3,
              n = (Array.isArray(a) ? a : [])
                .filter(function (s) {
                  return s && isFinite(s.start_epoch_second) && s.start_epoch_second > r;
                })
                .sort(function (s, c) {
                  return s.start_epoch_second - c.start_epoch_second;
                })
                .slice(0, 5)
                .map(function (s) {
                  return {
                    id: s.id || String(s.title || ""),
                    name: s.title || s.id || "Contest",
                    startEpoch: s.start_epoch_second,
                    durationSec: s.duration_second || 0,
                    rated: !!s.rate_change && s.rate_change !== "-"
                  };
                }),
              o = { fetchedAt: Date.now(), list: n };
            (ta.write("list", o), (O.data = o), (O.loading = !1), (O.error = null), g());
          })
          .catch(function (a) {
            ((O.loading = !1),
              (O.error =
                (a && a.message) ||
                "Couldn't reach AtCoder's public contest list right now — it may be temporarily unreachable."),
              g());
          }));
    }
  }
  function tn() {
    var e = O;
    if (e.loading && !e.data)
      return (
        "<div class='cp-card'>" +
        na(3, { sub: !1 }) +
        pe("Fetching live AtCoder contests…", { inline: !0 }) +
        "</div>"
      );
    if (e.error && !e.data)
      return (
        "<div class='cp-card'><div class='cp-section-title'>Live AtCoder Contests</div><div class='cp-stat-sub' role='alert' style='margin-bottom:.5rem'>" +
        p(e.error) +
        "</div><button class='cp-btn' data-action='ac-upcoming-refresh'>Try again</button></div>"
      );
    var t = (e.data && e.data.list) || [];
    if (!t.length) return e.data ? cpEmptyContests("AtCoder", "ac-upcoming-refresh", e) : "";
    var a = {};
    wa().forEach(function (n) {
      n.acId && (a[n.acId] = !0);
    });
    var r = t
      .map(function (n) {
        var o = !!a[n.id],
          s = new Date(1e3 * n.startEpoch).toISOString().slice(0, 10);
        return (
          "<div class='cp-sub-card' style='border-left-color:var(--chart-3)'><div class='cp-sub-head'><strong>" +
          p(n.name) +
          "</strong></div><div class='cp-stat-sub' style='margin:0 0 .5rem'>" +
          s +
          " · AtCoder" +
          (n.rated ? " · Rated" : "") +
          "</div>" +
          (o
            ? "<span class='cp-badge' data-tone='success'>✓ In your calendar</span>"
            : "<button class='cp-btn cp-btn-primary' data-action='ac-upcoming-add' data-acid='" +
              p(n.id) +
              "'>+ Add to calendar</button>") +
          "</div>"
        );
      })
      .join("");
    return (
      "<div class='cp-card'><div class='cp-section-title'>Live AtCoder Contests<span class='cp-stat-sub' style='font-weight:500'>Next scheduled rounds, pulled from the public AtCoder Problems contest list</span></div><div class='cp-actions' style='margin-bottom:.75rem'><button class='cp-btn' data-action='ac-upcoming-refresh'" +
      (e.loading ? " disabled aria-busy='true'" : "") +
      ">" +
      (e.loading
        ? "<span class='uxa-spinner uxa-spinner--xs' aria-hidden='true'></span> Refreshing…"
        : "⟳ Refresh") +
      "</button></div>" +
      cpRefreshError(e) +
      "<div class='cp-sub-grid'>" +
      r +
      "</div></div>"
    );
  }
  function an() {
    return `<div class='cp-card'><div class='cp-section-title'>Codewars &amp; GeeksforGeeks Contests</div><div class='cp-stat-sub'>Codewars doesn't run scheduled contests — it's kata-based practice — and GeeksforGeeks has no public contest-calendar API to pull from reliably, so neither gets an auto-populated "Live Contests" list here the way Codeforces, CodeChef and AtCoder do. If you're doing a GFG contest (Weekly/Job-a-thon) or a timed Codewars sprint, log it with the "Add a Contest" form above — it'll still show up in the Contest–Exam Clash Radar below and count toward your contest history.</div></div>`;
  }
  function wt(e) {
    return (i.customRatings || [])
      .filter(function (t) {
        return t.customPlatformId === e;
      })
      .slice()
      .sort(function (t, a) {
        return t.date < a.date ? -1 : t.date > a.date ? 1 : 0;
      });
  }
  function rn(e) {
    var t = wt(e);
    return t.length ? t[t.length - 1].rating : null;
  }
  function nn(e) {
    var t = wt(e);
    return t.length
      ? t.reduce(function (a, r) {
          return Math.max(a, Number(r.rating) || 0);
        }, -1 / 0)
      : null;
  }
  function sn(e) {
    var t = wt(e);
    if (t.length < 2) return "";
    var a = t.map(function (m) {
        return Number(m.rating) || 0;
      }),
      r = Math.min.apply(null, a),
      n = Math.max.apply(null, a);
    r === n && ((r -= 10), (n += 10));
    var o = 220,
      s = 60,
      c = 6;
    function l(m) {
      return t.length > 1 ? c + (m / (t.length - 1)) * (o - 2 * c) : o / 2;
    }
    function d(m) {
      return s - c - ((m - r) / (n - r)) * (s - 2 * c);
    }
    var u = t.map(function (m, v) {
        return { x: l(v), y: d(Number(m.rating) || 0), r: m };
      }),
      h = u
        .map(function (m, v) {
          return (v === 0 ? "M" : "L") + m.x.toFixed(1) + "," + m.y.toFixed(1);
        })
        .join(" "),
      b = u
        .map(function (m) {
          return (
            "<circle cx='" +
            m.x.toFixed(1) +
            "' cy='" +
            m.y.toFixed(1) +
            "' r='2.5' fill='var(--chart-4)'><title>" +
            p(m.r.rating) +
            " on " +
            p(m.r.date) +
            "</title></circle>"
          );
        })
        .join("");
    return (
      "<svg viewBox='0 0 " +
      o +
      " " +
      s +
      "' class='cp-chart-svg' style='margin-top:.5rem;max-width:220px' preserveAspectRatio='xMidYMid meet'><path d='" +
      h +
      "' fill='none' stroke='var(--chart-4)' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' />" +
      b +
      "</svg>"
    );
  }
  function on(e) {
    var t = rn(e),
      a = nn(e);
    return t == null
      ? ""
      : "<div style='display:flex;align-items:center;gap:.85rem;flex-wrap:wrap;margin-top:.5rem'><div><div class='cp-stat-label'>Rating</div><div class='cp-sub-pct'>" +
          t +
          "</div></div><div><div class='cp-stat-label'>Peak</div><div class='cp-sub-pct'>" +
          (a ?? "—") +
          "</div></div></div>" +
          sn(e);
  }
  function ln() {
    var e = Array.isArray(i.customPlatforms) ? i.customPlatforms : [];
    if (!e.length) return "";
    var t = e
        .map(function (r) {
          return "<option value='" + r.id + "'>" + p(r.name) + "</option>";
        })
        .join(""),
      a = (i.customRatings || [])
        .slice()
        .sort(function (r, n) {
          return r.date < n.date ? 1 : -1;
        })
        .map(function (r) {
          var n = e.filter(function (o) {
            return o.id === r.customPlatformId;
          })[0];
          return (
            "<tr><td>" +
            p(r.date) +
            "</td><td>" +
            p(n ? n.name : "Deleted platform") +
            "</td><td class='num'>" +
            p(r.rating) +
            "</td><td>" +
            p(r.contest || "") +
            "</td><td class='action'><button class='cp-mini-btn' data-action='delete-custom-rating' data-crating='" +
            r.id +
            "'>✕</button></td></tr>"
          );
        })
        .join("");
    return (
      "<div class='cp-card'><div class='cp-section-title'>Log a Rating Entry (Custom Platforms)<span class='cp-stat-sub' style='font-weight:500'>Works even without an auto-sync adapter — handy for a college's internal judge or any unlisted platform</span></div><div class='cp-form-row'><div><label>Platform</label><select class='cp-input' id='cp-crating-platform'>" +
      t +
      "</select></div><div><label>Date</label><input class='cp-input' type='date' id='cp-crating-date' value='" +
      I() +
      "' /></div><div><label>Rating</label><input class='cp-input' type='number' id='cp-crating-value' placeholder='e.g. 1450' /></div><div><label>Contest name</label><input class='cp-input' type='text' id='cp-crating-contest' placeholder='Optional' /></div></div><button class='cp-btn cp-btn-primary' style='margin-top:.75rem' data-action='add-custom-rating'>+ Add Entry</button>" +
      (a
        ? "<table class='cp-table' style='margin-top:1rem'><thead><tr><th>Date</th><th>Platform</th><th>Rating</th><th>Contest</th><th></th></tr></thead><tbody>" +
          a +
          "</tbody></table>"
        : "") +
      "</div>"
    );
  }
  function me() {
    var e = {};
    i.problems.forEach(function (n) {
      n.date && (e[n.date] = !0);
    });
    var t = 0,
      a = new Date();
    for (a.setHours(0, 0, 0, 0); ;) {
      var r = a.toISOString().slice(0, 10);
      if (!e[r]) {
        if (r === I()) {
          a.setDate(a.getDate() - 1);
          continue;
        }
        break;
      }
      (t++, a.setDate(a.getDate() - 1));
    }
    return t;
  }
  function Ta(e) {
    var t = (typeof window < "u" && window.AriseExamStorage) || null;
    if (!t || typeof t.load != "function") return null;
    var a = null;
    try {
      a = t.load();
    } catch {
      a = null;
    }
    for (
      var r = I(),
        n = (a && Array.isArray(a.exams) ? a.exams : []).filter(function (u) {
          return u && u.examDate && u.examDate >= r;
        }),
        o = 3,
        s = null,
        c = 0;
      c < n.length;
      c++
    ) {
      var l = n[c],
        d = ka(e, l.examDate);
      if (d !== null && d >= 0 && d <= o) {
        s = { examName: l.examName || l.subjectName || "an exam", days: d };
        break;
      }
    }
    return { hasExamData: !0, clash: s };
  }
  function cn() {
    for (var e = xa(), t = 0; t < e.length; t++) {
      var a = Ta(e[t].date);
      if (a && a.clash) return { contest: e[t], clash: a.clash };
    }
    return null;
  }
  function dn() {
    if (i.activeTab === "tier3") return "";
    var e = cn();
    if (!e) return "";
    var t =
      (e.clash.days === 0 ? "Same day as " : e.clash.days + "d before ") + p(e.clash.examName);
    return (
      "<div class='cp-insight' style='margin-top:.4rem;border-color:var(--warning)'><span class='cp-insight-dot' style='background:var(--warning)'></span><div>⚠️ <strong>" +
      p(e.contest.name) +
      "</strong> (" +
      p(e.contest.date) +
      ") clashes with your schedule — " +
      t +
      ". <button class='cp-tab' data-tab='tier3' style='margin-left:.4rem'>View Clash Radar →</button></div></div>"
    );
  }
  function un(e) {
    var t = [
      ["", "No specific reason"],
      ["lab", "Lab hours"],
      ["internet", "Unreliable internet"],
      ["attendance", "Attendance-mandatory class"],
      ["other", "Other campus conflict"]
    ];
    return t
      .map(function (a) {
        return (
          "<option value='" +
          a[0] +
          "'" +
          (e === a[0] ? " selected" : "") +
          ">" +
          a[1] +
          "</option>"
        );
      })
      .join("");
  }
  function Na(e) {
    return (
      {
        lab: "🏫 Lab hours",
        internet: "📶 Unreliable internet",
        attendance: "📋 Attendance-mandatory class",
        other: "⚠️ Other campus conflict"
      }[e] || ""
    );
  }
  function pn() {
    var e = I(),
      t = i.problems.filter(function (d) {
        return d.date === e;
      }).length,
      a = Number(i.goals.targetDailyProblems) || 1,
      r = t >= a ? "success" : t > 0 ? "warning" : "danger",
      n = null;
    i.platforms.forEach(function (d) {
      var u = ie(d.id);
      u != null && (n == null || u > n) && (n = u);
    });
    var o = [
      P.data && P.data.profile && P.data.profile.maxRating,
      j.data && j.data.profile && j.data.profile.maxRating,
      T.data && T.data.profile && T.data.profile.maxRating
    ];
    o.forEach(function (d) {
      isFinite(d) && (n == null || d > n) && (n = d);
    });
    var s = Number(i.goals.targetRating) || 1600,
      c = n != null ? s - n : null,
      l = c == null ? "" : c <= 0 ? "success" : c <= 150 ? "warning" : "danger";
    return (
      "<div class='cp-card'><div class='cp-stat-label'>Daily Problem Goal</div><div class='cp-stat-value' data-tone='" +
      r +
      "'>" +
      t +
      "<span class='cp-stat-unit'>/" +
      a +
      " today</span></div><div class='cp-stat-sub'>" +
      (t >= a ? "Goal met — nice work" : "Log " + (a - t) + " more to hit today's goal") +
      "</div></div><div class='cp-card'><div class='cp-stat-label'>Rating to Target</div><div class='cp-stat-value'" +
      (l ? " data-tone='" + l + "'" : "") +
      ">" +
      (c == null ? "—" : c <= 0 ? "🎯 Reached" : "+" + c) +
      "</div><div class='cp-stat-sub'>" +
      (n != null ? "Best " + n + " · target " + s : "Log or sync a rating to track this") +
      "</div></div>"
    );
  }
  function vn() {
    var e = [];
    (e.push("Competitive Programming Report — " + new Date().toLocaleDateString()),
      e.push(""),
      e.push(
        "Problems solved: " +
          i.problems.length +
          " (goal: " +
          (Number(i.goals.targetDailyProblems) || 1) +
          "/day)"
      ),
      e.push("Current solving streak: " + me() + " day(s)"),
      e.push(""),
      e.push("Ratings by platform:"),
      i.platforms.forEach(function (a) {
        var r = Be(a.id),
          n = ie(a.id);
        e.push(
          "- " +
            a.name +
            (a.handle ? " (" + a.handle + ")" : "") +
            ": " +
            (r ?? "—") +
            " (peak " +
            (n ?? "—") +
            ")"
        );
      }),
      P.data &&
        P.data.profile &&
        e.push(
          "- Codeforces (live): " +
            (P.data.profile.rating || "—") +
            " (peak " +
            (P.data.profile.maxRating || "—") +
            ")"
        ),
      j.data &&
        j.data.profile &&
        e.push(
          "- CodeChef (live): " +
            (j.data.profile.rating || "—") +
            " (peak " +
            (j.data.profile.maxRating || "—") +
            ")"
        ),
      T.data &&
        T.data.profile &&
        e.push(
          "- AtCoder (live): " +
            (T.data.profile.rating || "—") +
            " (peak " +
            (T.data.profile.maxRating || "—") +
            ")"
        ),
      e.push(""));
    var t = ze();
    return (
      e.push("Contest history: " + t.length + " past contest(s) logged"),
      t.slice(0, 10).forEach(function (a) {
        e.push(
          "- " +
            a.date +
            " " +
            a.name +
            (a.platform ? " (" + a.platform + ")" : "") +
            (isFinite(a.rank) ? " — rank #" + a.rank : "") +
            (isFinite(a.ratingChange)
              ? " — " + (a.ratingChange > 0 ? "+" : "") + a.ratingChange + " rating"
              : "")
        );
      }),
      e.join(`
`)
    );
  }
  function mn() {
    var e = i.platforms
        .map(function (r) {
          var n = Be(r.id),
            o = ie(r.id);
          return (
            "<tr><td style='padding:8px 12px;border-bottom:1px solid #e5e7eb'>" +
            p(r.name) +
            (r.handle ? " (" + p(r.handle) + ")" : "") +
            "</td><td style='padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right'>" +
            (n ?? "—") +
            "</td><td style='padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;color:#64748b'>" +
            (o ?? "—") +
            "</td></tr>"
          );
        })
        .join(""),
      t = ze(),
      a = t
        .slice(0, 15)
        .map(function (r) {
          return (
            "<tr><td style='padding:8px 12px;border-bottom:1px solid #e5e7eb'>" +
            p(r.date) +
            "</td><td style='padding:8px 12px;border-bottom:1px solid #e5e7eb'>" +
            p(r.name) +
            "</td><td style='padding:8px 12px;border-bottom:1px solid #e5e7eb'>" +
            p(r.platform || "") +
            "</td><td style='padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right'>" +
            (isFinite(r.rank) ? "#" + r.rank : "—") +
            "</td><td style='padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right'>" +
            (isFinite(r.ratingChange) ? (r.ratingChange > 0 ? "+" : "") + r.ratingChange : "—") +
            "</td></tr>"
          );
        })
        .join("");
    return (
      "<!doctype html><html><head><meta charset='utf-8'><title>Competitive Programming Report</title></head><body style='font-family:ui-sans-serif,system-ui,sans-serif;background:var(--text-primary);padding:2rem;color:var(--background)'><div style='max-width:680px;margin:0 auto;background:#fff;border-radius:16px;padding:1.75rem;box-shadow:0 1px 3px rgba(0,0,0,.08)'><div style='font-size:.75rem;text-transform:uppercase;letter-spacing:.05em;color:#64748b;font-weight:700'>Competitive Programming Report</div><div style='font-size:.8rem;color:var(--text-tertiary);margin-top:.15rem'>Generated " +
      p(new Date().toLocaleString()) +
      " — read-only</div><div style='display:flex;gap:1.5rem;flex-wrap:wrap;margin-top:1.25rem'><div><div style='font-size:.68rem;color:var(--text-tertiary);text-transform:uppercase'>Problems Solved</div><div style='font-size:1.6rem;font-weight:800'>" +
      i.problems.length +
      "</div></div><div><div style='font-size:.68rem;color:var(--text-tertiary);text-transform:uppercase'>Solving Streak</div><div style='font-size:1.6rem;font-weight:800'>" +
      me() +
      "</div></div><div><div style='font-size:.68rem;color:var(--text-tertiary);text-transform:uppercase'>Contests Logged</div><div style='font-size:1.6rem;font-weight:800'>" +
      t.length +
      "</div></div></div><div style='font-weight:700;margin-top:1.5rem;margin-bottom:.5rem'>Ratings by Platform</div><table style='width:100%;border-collapse:collapse;font-size:.85rem'><thead><tr><th style='text-align:left;padding:8px 12px;border-bottom:2px solid #e5e7eb;color:#64748b;font-size:.7rem;text-transform:uppercase'>Platform</th><th style='text-align:right;padding:8px 12px;border-bottom:2px solid #e5e7eb;color:#64748b;font-size:.7rem;text-transform:uppercase'>Current</th><th style='text-align:right;padding:8px 12px;border-bottom:2px solid #e5e7eb;color:#64748b;font-size:.7rem;text-transform:uppercase'>Peak</th></tr></thead><tbody>" +
      e +
      "</tbody></table>" +
      (a
        ? "<div style='font-weight:700;margin-top:1.5rem;margin-bottom:.5rem'>Contest History</div><table style='width:100%;border-collapse:collapse;font-size:.85rem'><thead><tr><th style='text-align:left;padding:8px 12px;border-bottom:2px solid #e5e7eb;color:#64748b;font-size:.7rem;text-transform:uppercase'>Date</th><th style='text-align:left;padding:8px 12px;border-bottom:2px solid #e5e7eb;color:#64748b;font-size:.7rem;text-transform:uppercase'>Contest</th><th style='text-align:left;padding:8px 12px;border-bottom:2px solid #e5e7eb;color:#64748b;font-size:.7rem;text-transform:uppercase'>Platform</th><th style='text-align:right;padding:8px 12px;border-bottom:2px solid #e5e7eb;color:#64748b;font-size:.7rem;text-transform:uppercase'>Rank</th><th style='text-align:right;padding:8px 12px;border-bottom:2px solid #e5e7eb;color:#64748b;font-size:.7rem;text-transform:uppercase'>Rating Δ</th></tr></thead><tbody>" +
          a +
          "</tbody></table>"
        : "") +
      "</div></body></html>"
    );
  }
  function fn() {
    var e = vn();
    navigator.clipboard && navigator.clipboard.writeText
      ? navigator.clipboard.writeText(e).then(
          function () {
            de("Summary copied to clipboard.");
          },
          function () {
            de("Couldn't copy automatically — select and copy manually.");
          }
        )
      : de("Clipboard isn't available in this browser.");
  }
  function gn() {
    (Re("cp-progress-report-" + I() + ".html", mn(), "text/html"),
      de("Report downloaded — safe to share, it's view-only."));
  }
  function Ma() {
    return typeof window < "u" &&
      window.__XP_ENGINE__ &&
      typeof window.__XP_ENGINE__.cpXP == "function"
      ? window.__XP_ENGINE__
      : null;
  }
  function hn(e, t, a) {
    var r = Ma();
    r && r.cpXP("problem", { title: e, difficulty: t || "Medium", platform: a || "" }, me());
  }
  function kt() {
    var e = [],
      t = new Date();
    t.setHours(0, 0, 0, 0);
    for (var a = 11; a >= 0; a--) {
      var r = new Date(t);
      r.setDate(r.getDate() - 7 * (a + 1) + 1);
      var n = new Date(t);
      n.setDate(n.getDate() - 7 * a);
      var o = r.toISOString().slice(0, 10),
        s = n.toISOString().slice(0, 10),
        c = "W" + (12 - a),
        l = i.problems.filter(function (d) {
          return d.date && d.date >= o && d.date <= s;
        }).length;
      e.push({ label: c, count: l, start: o, end: s });
    }
    return e;
  }
  function bn() {
    var e = kt(),
      t = Math.max.apply(
        null,
        e.map(function (b) {
          return b.count;
        })
      );
    if (!t)
      return "<div class='cp-empty'>Log problems across multiple weeks to see your solve velocity trend here.</div>";
    var a = 640,
      r = 160,
      n = 28,
      o = 8,
      s = 12,
      c = 28,
      l = a - n - o,
      d = r - s - c,
      u = Math.floor(l / e.length) - 4,
      h = e
        .map(function (b, m) {
          var v = n + m * (l / e.length) + (l / e.length - u) / 2,
            y = b.count ? Math.max(4, Math.round((b.count / t) * d)) : 0,
            k = s + d - y,
            R = b.count >= t ? "var(--chart-1)" : b.count > 0 ? "var(--chart-2)" : "var(--border)";
          return (
            "<rect x='" +
            v.toFixed(1) +
            "' y='" +
            k.toFixed(1) +
            "' width='" +
            u +
            "' height='" +
            y +
            "' rx='3' fill='" +
            R +
            "'><title>" +
            b.start +
            " to " +
            b.end +
            ": " +
            b.count +
            " solved</title></rect><text x='" +
            (v + u / 2).toFixed(1) +
            "' y='" +
            (r - 8) +
            "' font-size='8' text-anchor='middle' fill='var(--text-tertiary)'>" +
            p(b.label) +
            "</text>" +
            (b.count
              ? "<text x='" +
                (v + u / 2).toFixed(1) +
                "' y='" +
                (k - 3).toFixed(1) +
                "' font-size='8' text-anchor='middle' fill='var(--text-secondary)'>" +
                b.count +
                "</text>"
              : "")
          );
        })
        .join("");
    return (
      "<svg viewBox='0 0 " +
      a +
      " " +
      r +
      "' class='cp-chart-svg' preserveAspectRatio='xMidYMid meet'>" +
      h +
      "</svg>"
    );
  }
  function Ke() {
    var e = {};
    i.problems.forEach(function (a) {
      (a.tags || []).forEach(function (r) {
        ((r = r.trim()), r && (e[r] = (e[r] || 0) + 1));
      });
    });
    var t = Object.keys(e).map(function (a) {
      return { tag: a, count: e[a] };
    });
    return (
      t.sort(function (a, r) {
        return r.count - a.count;
      }),
      t
    );
  }
  function yn() {
    var e = Ke().slice(0, 12);
    if (!e.length)
      return "<div class='cp-empty'>Add tags to problems to see which topics you've covered most.</div>";
    var t = e[0].count,
      a = e
        .map(function (r, n) {
          var o = Math.round((r.count / t) * 100),
            s = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"][n % 5];
          return (
            "<div class='cp-gh-lang-row'><div class='cp-gh-lang-name'>" +
            p(r.tag) +
            "</div><div class='cp-gh-lang-track'><div class='cp-gh-lang-fill' style='width:" +
            o +
            "%;background:var(--" +
            s +
            ")'></div></div><div class='cp-gh-lang-pct'>" +
            r.count +
            "</div></div>"
          );
        })
        .join("");
    return a;
  }
  function wn() {
    var e = {};
    i.problems.forEach(function (s) {
      s.date && (e[s.date] = (e[s.date] || 0) + 1);
    });
    var t = [],
      a = new Date();
    a.setHours(0, 0, 0, 0);
    var r = new Date(a);
    r.setDate(r.getDate() - 364);
    for (var n = new Date(r); n <= a; n.setDate(n.getDate() + 1)) {
      var o = n.toISOString().slice(0, 10);
      t.push({ date: o, count: e[o] || 0 });
    }
    return t;
  }
  function kn() {
    var e = wn(),
      t = [
        "var(--surface-muted)",
        "color-mix(in srgb, var(--chart-1) 30%, var(--surface-muted))",
        "color-mix(in srgb, var(--chart-1) 55%, var(--surface-muted))",
        "color-mix(in srgb, var(--chart-1) 78%, var(--surface-muted))",
        "var(--chart-1)"
      ];
    function a(l) {
      return l === 0 ? 0 : l === 1 ? 1 : l <= 3 ? 2 : l <= 6 ? 3 : 4;
    }
    var r = Math.ceil(e.length / 7) + 1,
      n = r * 14 + 6,
      o = e
        .map(function (l, d) {
          var u = Math.floor(d / 7),
            h = d % 7;
          return (
            "<rect x='" +
            (6 + u * 14) +
            "' y='" +
            (3 + h * 14) +
            "' width='11' height='11' rx='2.5' fill='" +
            t[a(l.count)] +
            "'><title>" +
            p(l.date) +
            " — " +
            l.count +
            " problem" +
            (l.count !== 1 ? "s" : "") +
            "</title></rect>"
          );
        })
        .join(""),
      s = e.filter(function (l) {
        return l.count > 0;
      }).length,
      c = e.reduce(function (l, d) {
        return l + d.count;
      }, 0);
    return {
      svg:
        "<div style='overflow-x:auto'><svg viewBox='0 0 " +
        n +
        " 101' class='cp-chart-svg' style='min-width:" +
        n +
        "px'>" +
        o +
        "</svg></div>",
      activeDays: s,
      totalSolved: c
    };
  }
  function xn() {
    var e = kt(),
      t = ["Easy", "Medium", "Hard", "Unrated"];
    return e.map(function (a) {
      var r = {};
      return (
        t.forEach(function (n) {
          r[n] = 0;
        }),
        i.problems
          .filter(function (n) {
            return n.date && n.date >= a.start && n.date <= a.end;
          })
          .forEach(function (n) {
            var o = n.difficulty || "Unrated";
            r[o] = (r[o] || 0) + 1;
          }),
        {
          label: a.label,
          breakdown: r,
          total: Object.values(r).reduce(function (n, o) {
            return n + o;
          }, 0)
        }
      );
    });
  }
  function Cn() {
    var e = xn().slice(-8),
      t = Math.max.apply(
        null,
        e.map(function (v) {
          return v.total;
        })
      );
    if (!t)
      return "<div class='cp-empty'>Log problems across multiple weeks to see difficulty trends.</div>";
    var a = [
        { k: "Easy", c: "success" },
        { k: "Medium", c: "warning" },
        { k: "Hard", c: "danger" },
        { k: "Unrated", c: "chart-5" }
      ],
      r = 640,
      n = 160,
      o = 24,
      s = 8,
      c = 8,
      l = 28,
      d = r - o - s,
      u = n - c - l,
      h = Math.max(8, Math.floor(d / e.length) - 4),
      b = e
        .map(function (v, y) {
          var k = o + y * (d / e.length) + (d / e.length - h) / 2,
            R = c + u,
            x = "";
          return (
            a.forEach(function (C) {
              var f = v.breakdown[C.k] || 0;
              if (f) {
                var w = Math.round((f / t) * u);
                ((R -= w),
                  (x +=
                    "<rect x='" +
                    k.toFixed(1) +
                    "' y='" +
                    R.toFixed(1) +
                    "' width='" +
                    h +
                    "' height='" +
                    w +
                    "' fill='var(--" +
                    C.c +
                    ")'><title>" +
                    C.k +
                    ": " +
                    f +
                    " in " +
                    v.label +
                    "</title></rect>"));
              }
            }),
            x +
              "<text x='" +
              (k + h / 2).toFixed(1) +
              "' y='" +
              (n - 8) +
              "' font-size='8' text-anchor='middle' fill='var(--text-tertiary)'>" +
              p(v.label) +
              "</text>"
          );
        })
        .join(""),
      m = a
        .map(function (v) {
          return (
            "<span class='cp-legend-item'><span class='cp-legend-dot' style='background:var(--" +
            v.c +
            ")'></span>" +
            v.k +
            "</span>"
          );
        })
        .join("");
    return (
      "<div class='cp-legend'>" +
      m +
      "</div><svg viewBox='0 0 " +
      r +
      " " +
      n +
      "' class='cp-chart-svg' preserveAspectRatio='xMidYMid meet'>" +
      b +
      "</svg>"
    );
  }
  function Xe() {
    var e = {},
      t = [],
      a = i.problems.length,
      r = i.problems.filter(function (f) {
        return f.difficulty === "Hard";
      }).length,
      n = i.problems.filter(function (f) {
        return f.difficulty === "Medium";
      }).length,
      o = Math.min(
        30,
        Math.round(Math.min(1, a / 200) * 20 + Math.min(1, r / 30) * 6 + Math.min(1, n / 80) * 4)
      );
    ((e.dsa = o),
      t.push({
        label: "DSA Problems",
        score: o,
        max: 30,
        tip:
          a < 50
            ? "Aim for 150+ total; focus on Medium/Hard"
            : "Solid base — keep adding Hard problems"
      }));
    var s = me(),
      c = Math.min(10, Math.round((s / 7) * 10));
    ((e.streak = c),
      t.push({
        label: "Solve Streak",
        score: c,
        max: 10,
        tip: s < 3 ? "Solve at least 1 problem daily to build streak" : "Keep the streak alive!"
      }));
    var l = i.contests.filter(function (f) {
        return f.type === "past" || f.date < I();
      }).length,
      d = i.virtualContests.length,
      u = Math.min(20, Math.round(Math.min(1, l / 15) * 14 + Math.min(1, d / 10) * 6));
    ((e.contests = u),
      t.push({
        label: "Contest Participation",
        score: u,
        max: 20,
        tip: l < 5 ? "Participate in more live contests" : "Good contest history"
      }));
    var h = 0;
    (i.platforms.forEach(function (f) {
      var w = ie(f.id);
      w != null && w > h && (h = w);
    }),
      P.data && P.data.profile && P.data.profile.maxRating > h && (h = P.data.profile.maxRating),
      j.data && j.data.profile && j.data.profile.maxRating > h && (h = j.data.profile.maxRating),
      T.data && T.data.profile && T.data.profile.maxRating > h && (h = T.data.profile.maxRating));
    var b = h >= 1800 ? 15 : h >= 1500 ? 11 : h >= 1200 ? 7 : h >= 800 ? 4 : 0;
    ((e.rating = b),
      t.push({
        label: "Peak Rating",
        score: b,
        max: 15,
        tip:
          h < 1200
            ? "Reach 1200+ on any platform to earn points"
            : "Good rating — target 1500+ for full credit"
      }));
    var m = Ke().length,
      v = Math.min(10, Math.round((m / 10) * 10));
    ((e.topics = v),
      t.push({
        label: "Topic Coverage",
        score: v,
        max: 10,
        tip: m < 5 ? "Add tags to problems and cover more topics" : "Great variety"
      }));
    var y = E.data && E.data.solved ? E.data.solved.totalSolved : 0,
      k = Math.min(10, Math.round(Math.min(1, y / 100) * 10));
    ((e.leetcode = k),
      t.push({
        label: "LeetCode Solved",
        score: k,
        max: 10,
        tip:
          y < 30
            ? "LeetCode is checked in many company screens — aim for 100+"
            : "Good LeetCode presence"
      }));
    var R = L.data && L.data.profile ? L.data.profile.totalSolved : 0,
      x = Math.min(5, Math.round(Math.min(1, (R || 0) / 50) * 5));
    ((e.gfg = x),
      t.push({
        label: "GFG Solved",
        score: x,
        max: 5,
        tip:
          R < 20
            ? "Solve more GFG problems — especially company-specific ones"
            : "Good GFG presence"
      }));
    var C = Object.values(e).reduce(function (f, w) {
      return f + w;
    }, 0);
    return { overall: C, breakdown: t, bestRating: h, total: a, streak: s, topics: m };
  }
  function An() {
    var e = Xe(),
      t = e.overall >= 75 ? "success" : e.overall >= 50 ? "warning" : "danger",
      a = e.overall >= 75 ? "Interview Ready" : "Developing",
      r = e.breakdown
        .map(function (n) {
          var o = Math.round((n.score / n.max) * 100),
            s = n.score === n.max ? "success" : n.score >= n.max * 0.5 ? "warning" : "danger";
          return (
            "<div class='cp-sub-card' style='padding:.75rem 1rem'><div class='cp-sub-head'><span style='font-weight:600;font-size:.82rem'>" +
            p(n.label) +
            "</span><span class='cp-stat-value' data-tone='" +
            s +
            "' style='font-size:.95rem'>" +
            n.score +
            "<span class='cp-stat-unit'>/" +
            n.max +
            "</span></span></div><div class='cp-gh-lang-track' style='margin-top:.3rem'><div class='cp-gh-lang-fill' style='width:" +
            o +
            "%;background:var(--" +
            s +
            ")'></div></div>" +
            (n.score < n.max
              ? "<div class='cp-stat-sub' style='margin-top:.3rem'>" + p(n.tip) + "</div>"
              : "") +
            "</div>"
          );
        })
        .join("");
    return (
      "<div class='cp-card'><div class='cp-section-title'>🎯 CP Placement Score<span class='cp-stat-sub' style='font-weight:500'>Based on DSA volume, streaks, contest history, rating, topic breadth and platform presence</span></div><div style='display:flex;align-items:center;gap:1.5rem;flex-wrap:wrap;margin-bottom:1rem'><div class='cp-stat-value' data-tone='" +
      t +
      "' style='font-size:2.8rem'>" +
      e.overall +
      "<span class='cp-stat-unit'>/100</span></div><span class='cp-badge' data-tone='" +
      t +
      "' style='font-size:.8rem;padding:.3rem .75rem'>" +
      a +
      "</span></div><div class='cp-sub-grid'>" +
      r +
      "</div></div>"
    );
  }
  var xt = [
    {
      id: "p10",
      label: "10 Problems Solved",
      icon: "🌱",
      check: function () {
        return i.problems.length >= 10;
      }
    },
    {
      id: "p50",
      label: "50 Problems Solved",
      icon: "🌿",
      check: function () {
        return i.problems.length >= 50;
      }
    },
    {
      id: "p100",
      label: "100 Problems Solved",
      icon: "🌳",
      check: function () {
        return i.problems.length >= 100;
      }
    },
    {
      id: "p200",
      label: "200 Problems Solved",
      icon: "🏔️",
      check: function () {
        return i.problems.length >= 200;
      }
    },
    {
      id: "hard10",
      label: "10 Hard Problems",
      icon: "🔥",
      check: function () {
        return (
          i.problems.filter(function (e) {
            return e.difficulty === "Hard";
          }).length >= 10
        );
      }
    },
    {
      id: "streak7",
      label: "7-Day Solve Streak",
      icon: "⚡",
      check: function () {
        return me() >= 7;
      }
    },
    {
      id: "streak30",
      label: "30-Day Solve Streak",
      icon: "🌟",
      check: function () {
        return me() >= 30;
      }
    },
    {
      id: "contest5",
      label: "5 Live Contests",
      icon: "🏟️",
      check: function () {
        return (
          i.contests.filter(function (e) {
            return e.type === "past" || e.date < I();
          }).length >= 5
        );
      }
    },
    {
      id: "contest15",
      label: "15 Live Contests",
      icon: "🏆",
      check: function () {
        return (
          i.contests.filter(function (e) {
            return e.type === "past" || e.date < I();
          }).length >= 15
        );
      }
    },
    {
      id: "virtual10",
      label: "10 Virtual Contests",
      icon: "🎮",
      check: function () {
        return i.virtualContests.length >= 10;
      }
    },
    {
      id: "topics5",
      label: "5 Unique Topics Tagged",
      icon: "🗂️",
      check: function () {
        return Ke().length >= 5;
      }
    },
    {
      id: "topics10",
      label: "10 Unique Topics Tagged",
      icon: "📚",
      check: function () {
        return Ke().length >= 10;
      }
    },
    {
      id: "rating1200",
      label: "Rating 1200+",
      icon: "🥉",
      check: function () {
        var e = Xe();
        return e.bestRating >= 1200;
      }
    },
    {
      id: "rating1500",
      label: "Rating 1500+",
      icon: "🥈",
      check: function () {
        var e = Xe();
        return e.bestRating >= 1500;
      }
    },
    {
      id: "rating1800",
      label: "Rating 1800+",
      icon: "🥇",
      check: function () {
        var e = Xe();
        return e.bestRating >= 1800;
      }
    }
  ];
  function Sn() {
    var e = xt.filter(function (n) {
        try {
          return n.check();
        } catch {
          return !1;
        }
      }),
      t = xt.filter(function (n) {
        try {
          return !n.check();
        } catch {
          return !0;
        }
      }),
      a = e.length
        ? e
            .map(function (n) {
              return (
                "<div class='cp-check-chip' data-active='true' style='cursor:default'><span class='cp-check-mark'>✓</span><span>" +
                n.icon +
                " " +
                p(n.label) +
                "</span></div>"
              );
            })
            .join("")
        : "<div class='cp-stat-sub'>No milestones earned yet — keep solving!</div>",
      r = t
        .slice(0, 8)
        .map(function (n) {
          return (
            "<div class='cp-check-chip' style='cursor:default;opacity:.6'><span class='cp-check-mark'></span><span>" +
            n.icon +
            " " +
            p(n.label) +
            "</span></div>"
          );
        })
        .join("");
    return (
      "<div class='cp-card'><div class='cp-section-title'>🏅 Milestones<span class='cp-stat-sub' style='font-weight:500'>" +
      e.length +
      "/" +
      xt.length +
      " earned</span></div><div style='margin-bottom:.85rem'><div class='cp-stat-sub' style='margin-bottom:.4rem;font-weight:600'>Earned</div><div class='cp-check-grid'>" +
      a +
      "</div></div>" +
      (r
        ? "<div><div class='cp-stat-sub' style='margin-bottom:.4rem;font-weight:600'>Up next</div><div class='cp-check-grid'>" +
          r +
          "</div></div>"
        : "") +
      "</div>"
    );
  }
  function La() {
    return "arise-cp-studyplan-v1";
  }
  function Ct() {
    try {
      var e = localStorage.getItem(La());
      if (!e) return [];
      var t = JSON.parse(e);
      return Array.isArray(t) ? t : [];
    } catch {
      return [];
    }
  }
  function _a(e) {
    try {
      localStorage.setItem(La(), JSON.stringify(e));
    } catch {}
  }
  function Rn() {
    var e = Ct(),
      t = I(),
      a = dt(t),
      r = i.problems.filter(function (s) {
        return s.date && s.date >= a && s.date <= t;
      }),
      n = {};
    r.forEach(function (s) {
      (s.tags || []).forEach(function (c) {
        ((c = c.trim()), c && (n[c] = (n[c] || 0) + 1));
      });
    });
    var o = e
      .map(function (s, c) {
        var l = n[s.topic] || 0,
          d = s.target ? Math.min(100, Math.round((l / s.target) * 100)) : 0,
          u = l >= s.target ? "success" : l > 0 ? "warning" : "danger";
        return (
          "<div class='cp-sub-card' style='padding:.75rem 1rem'><div class='cp-sub-head'><strong style='font-size:.85rem'>" +
          p(s.topic) +
          "</strong><span class='cp-stat-value' data-tone='" +
          u +
          "' style='font-size:.95rem'>" +
          l +
          "<span class='cp-stat-unit'>/" +
          s.target +
          " this week</span></span><button class='cp-mini-btn' data-action='cp-studyplan-delete' data-idx='" +
          c +
          "'>✕</button></div><div class='cp-gh-lang-track' style='margin-top:.3rem'><div class='cp-gh-lang-fill' style='width:" +
          d +
          "%;background:var(--" +
          u +
          ")'></div></div></div>"
        );
      })
      .join("");
    return (
      "<div class='cp-card'><div class='cp-section-title'>📝 Weekly Study Plan<span class='cp-stat-sub' style='font-weight:500'>Set per-topic weekly targets — progress auto-fills from tagged problems logged this week</span></div><div class='cp-form-row' style='margin-bottom:.75rem'><div><label>Topic</label><input class='cp-input' type='text' id='cp-sp-topic' placeholder='e.g. dp, graphs, binary search' /></div><div><label>Problems / week target</label><input class='cp-input' type='number' min='1' id='cp-sp-target' placeholder='e.g. 5' /></div></div><button class='cp-btn cp-btn-primary' data-action='cp-studyplan-add'>+ Add Topic Goal</button>" +
      (e.length
        ? "<div style='margin-top:1rem;display:flex;flex-direction:column;gap:.6rem'>" +
          o +
          "</div>"
        : "<div class='cp-empty' style='margin-top:.75rem'>No topic goals yet — add one above to track weekly progress per topic.</div>") +
      "</div>"
    );
  }
  var ei = null;
  function En(e, t) {
    if (e === "cp-studyplan-add") {
      var a = document.getElementById("cp-sp-topic"),
        r = document.getElementById("cp-sp-target"),
        n = a ? a.value.trim() : "",
        o = r ? parseInt(r.value, 10) : 0;
      if (!n) return void alert("Enter a topic name.");
      if (!isFinite(o) || o < 1) return void alert("Enter a target (1 or more).");
      var s = Ct();
      return s.some(function (l) {
        return l.topic.toLowerCase() === n.toLowerCase();
      })
        ? void alert("That topic is already in your plan.")
        : (s.push({ topic: n, target: o }), _a(s), g());
    }
    if (e === "cp-studyplan-delete") {
      var c = parseInt(t.getAttribute("data-idx"), 10),
        s = Ct();
      return (isFinite(c) && c >= 0 && c < s.length && (s.splice(c, 1), _a(s)), g());
    }
  }
  (function () {
    window.__CP_ANALYTICS_CLICK_HOOKED__ ||
      ((window.__CP_ANALYTICS_CLICK_HOOKED__ = !0),
      document.addEventListener(
        "click",
        function (e) {
          var t = e.target.closest("[data-action]");
          if (t) {
            var a = t.getAttribute("data-action");
            (a === "cp-studyplan-add" || a === "cp-studyplan-delete") && En(a, t);
          }
        },
        !0
      ));
  })();
  function Dn() {
    var e = kt(),
      t = e.length
        ? Math.round(
            (e.reduce(function (n, o) {
              return n + o.count;
            }, 0) /
              e.length) *
              10
          ) / 10
        : 0,
      a = Math.max.apply(
        null,
        e.map(function (n) {
          return n.count;
        })
      ),
      r = kn();
    return (
      "<div style='display:flex;flex-direction:column;gap:1rem'>" +
      An() +
      Sn() +
      "<div class='cp-card'><div class='cp-section-title'>📈 Solve Velocity<span class='cp-stat-sub' style='font-weight:500'>Problems solved per week over the last 12 weeks</span></div><div class='cp-grid' style='margin-bottom:.85rem'><div class='cp-card'><div class='cp-stat-label'>Avg / Week</div><div class='cp-stat-value'>" +
      t +
      "</div><div class='cp-stat-sub'>Last 12 weeks</div></div><div class='cp-card'><div class='cp-stat-label'>Peak Week</div><div class='cp-stat-value'>" +
      a +
      "</div><div class='cp-stat-sub'>Best single week</div></div></div>" +
      bn() +
      "</div><div class='cp-card'><div class='cp-section-title'>🟩 Solve Heatmap — Full Year<span class='cp-stat-sub' style='font-weight:500'>" +
      r.activeDays +
      " active day(s) · " +
      r.totalSolved +
      " problems logged this year</span></div>" +
      r.svg +
      "<div class='cp-legend' style='margin-top:.5rem'><span class='cp-legend-item'>Less</span><span class='cp-legend-dot' style='background:var(--surface-muted);border-radius:2.5px'></span><span class='cp-legend-dot' style='background:color-mix(in srgb, var(--chart-1) 30%, var(--surface-muted));border-radius:2.5px'></span><span class='cp-legend-dot' style='background:color-mix(in srgb, var(--chart-1) 78%, var(--surface-muted));border-radius:2.5px'></span><span class='cp-legend-dot' style='background:var(--chart-1);border-radius:2.5px'></span><span class='cp-legend-item'>More</span></div></div><div class='cp-card'><div class='cp-section-title'>🎚️ Difficulty Distribution — Weekly<span class='cp-stat-sub' style='font-weight:500'>Last 8 weeks, stacked by Easy / Medium / Hard</span></div>" +
      Cn() +
      "</div><div class='cp-card'><div class='cp-section-title'>🗂️ Topic Coverage<span class='cp-stat-sub' style='font-weight:500'>Top 12 tags across all logged problems — most-practiced first</span></div>" +
      yn() +
      "</div>" +
      Rn() +
      "</div>"
    );
  }
  function Ha(e, t, a) {
    var r = Ma();
    if (r && (r.cpXP("contest", { name: e, virtual: !!t }), !t)) {
      var n = Ta(a);
      n && n.hasExamData && !n.clash && r.cpXP("clashClear", { name: e });
    }
  }
})();
