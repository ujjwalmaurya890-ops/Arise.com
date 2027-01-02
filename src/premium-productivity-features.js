(function () {
  "use strict";
  function ariseIcon(name) {
    return window.AriseIcons ? window.AriseIcons.svg(name) : "";
  }
  if (window.__ARISE_PREMIUM_PRODUCTIVITY__) return;
  window.__ARISE_PREMIUM_PRODUCTIVITY__ = !0;
  var y = "home",
    q = null,
    Y = ["arise-", "arise_", "backupCenter:"],
    z = {
      "arise-resume-linkedin-readiness-v1": !0,
      "arise-today-revision-v1": !0,
      "arise-perf-mode": !0,
      "arise-chunks": !0,
      "arise-sidebar-collapsed": !0,
      "arise-dashboard-theme": !0,
      "arise-dashboard-theme-mode": !0
    },
    re = {
      dsaQuestions: !0,
      notes: !0,
      tasks: !0,
      devTasks: !0,
      projects: !0,
      studySessions: !0,
      interviewSheetsProgress: !0,
      "arise-notes-app-v1": !0,
      "arise-personal-wiki-v1": !0,
      "arise-cp-tracker-v1": !0,
      "arise-attendance-tracker-v1": !0,
      "arise-skills-timeline-v1": !0,
      "arise-career-readiness-history-v1": !0,
      "arise-weekly-ai-report-v1": !0,
      "arise-weekly-summary-snapshots-v1": !0,
      arise_exam_tracker_v1: !0,
      "backupCenter:lastBackupAt": !0,
      "arise-dashboard-theme": !0,
      "arise-dashboard-theme-mode": !0
    },
    ie = {
      dsaQuestions: !0,
      notes: !0,
      tasks: !0,
      devTasks: !0,
      projects: !0,
      studySessions: !0,
      interviewSheetsProgress: !0,
      "arise-notes-app-v1": !0,
      "arise-personal-wiki-v1": !0,
      "arise-cp-tracker-v1": !0,
      "arise-attendance-tracker-v1": !0,
      "arise-skills-timeline-v1": !0,
      "arise-career-readiness-history-v1": !0,
      "arise-weekly-ai-report-v1": !0,
      "arise-weekly-summary-snapshots-v1": !0,
      arise_exam_tracker_v1: !0
    },
    se = {
      dashboard: "Dashboard",
      learning: "Learning",
      "exam-tracker": "Exam Tracker",
      dsa: "DSA Tracker",
      dev: "Development",
      cp: "Competitive Programming",
      projects: "Projects",
      cgpa: "CGPA Tracker",
      "attendance-skills": "Attendance & Skills",
      "cse-syllabus": "CSE Syllabus",
      "placement-tracker": "Placement Tracker",
      "hackathon-tracker": "Hackathon Tracker",
      certificates: "Certificates",
      "social-media": "Social Media",
      notes: "Notes",
      expenses: "Expenses",
      resources: "Resources",
      analytics: "Analytics",
      achievements: "Achievements",
      settings: "Settings"
    },
    oe = [
      ["dashboard", "Dashboard", "Overview, readiness rings, streaks, and daily tasks", "home"],
      [
        "learning",
        "Learning & Focus",
        "Pomodoro timer, career command center, smart learning path, wellness",
        "clock"
      ],
      [
        "exam-tracker",
        "Exam Tracker",
        "Exam schedules, syllabus confidence, D-day countdown, and analytics",
        "clipboard"
      ],
      [
        "dsa",
        "DSA Tracker",
        "Problem bank, pattern playbook, mock OA, and interview sheets",
        "brain"
      ],
      ["dev", "Development", "Engineering roadmap, mastery radar, and portfolio readiness", "code"],
      [
        "cp",
        "Competitive Programming",
        "LeetCode, Codeforces, CodeChef & GFG sync + rating analytics",
        "trophy"
      ],
      [
        "projects",
        "Projects",
        "Portfolio project pipeline, milestones, and proof-of-work",
        "rocket"
      ],
      [
        "cgpa",
        "CGPA Tracker",
        "Semester SGPA/CGPA calculator, grade targets, and projections",
        "graduation"
      ],
      [
        "attendance-skills",
        "Attendance & Skills",
        "Subject attendance safety simulator and skill growth timeline",
        "calendar"
      ],
      [
        "cse-syllabus",
        "CSE Syllabus",
        "BTech CSE semester subjects, unit mastery, and readiness score",
        "book"
      ],
      [
        "placement-tracker",
        "Placement Tracker",
        "Application CRM, CTC analyzer, interview rounds, and upsolves",
        "briefcase"
      ],
      [
        "hackathon-tracker",
        "Hackathon Tracker",
        "Hackathon pipeline, team directory, budgets, and prize wall",
        "bolt"
      ],
      [
        "certificates",
        "Certificates",
        "Credential vault, verification links, and skill mapping",
        "medal"
      ],
      [
        "social-media",
        "Social Media & Brand",
        "Developer presence, LinkedIn/GitHub consistency, and content log",
        "globe"
      ],
      [
        "notes",
        "Notes & Personal Wiki",
        "Markdown workspace notes and structured engineering wiki",
        "pencil"
      ],
      ["expenses", "Expenses", "Student budget, category analytics, and weekly spend caps", "card"],
      [
        "resources",
        "Resources",
        "Curated CS learning links, references, and local files",
        "folders"
      ],
      [
        "analytics",
        "Analytics",
        "Weekly AI reports, session correlations, and study insights",
        "chart"
      ],
      [
        "achievements",
        "Achievements",
        "Unlocked milestones, XP progression, and consistency badges",
        "star"
      ],
      [
        "settings",
        "Settings & Backup",
        "Themes, Data Health Center, Backup Center, and preferences",
        "settings"
      ]
    ],
    m = 0,
    f = [],
    X = null,
    D = !1,
    Q = 0,
    S = null,
    A = null,
    h = null,
    O = !1,
    K =
      typeof navigator < "u" &&
      /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || "");
  function d(e) {
    return String(e ?? "").replace(/[&<>"']/g, function (t) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[t];
    });
  }
  function P(e, t) {
    var n = String(e ?? "")
      .replace(/<[^>]*>/g, " ")
      .replace(/[#*_`>\-[\]()]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return n ? (n.length > t ? n.slice(0, t - 1).trim() + "…" : n) : "Open in workspace";
  }
  function ce(e) {
    if (!e) return "Never";
    var t = new Date(e);
    if (isNaN(t.getTime())) return "Never";
    try {
      return t.toLocaleString(void 0, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return t.toISOString();
    }
  }
  function E(e, t) {
    try {
      var n = localStorage.getItem(e);
      if (n == null || n === "") return t;
      var s = JSON.parse(n);
      return s ?? t;
    } catch {
      return t;
    }
  }
  function C(e) {
    var t = E(e, []);
    return Array.isArray(t) ? t : [];
  }
  function k() {
    for (var e = [], t = 0; t < arguments.length; t++) {
      var n = arguments[t];
      Array.isArray(n)
        ? n.length && e.push(n.join(", "))
        : n != null && n !== !1 && String(n).trim() !== "" && e.push(String(n));
    }
    return e.join(" · ");
  }
  function Z() {
    var e =
      document.querySelector("main header .section-heading") ||
      document.querySelector("header .section-heading") ||
      document.querySelector("header h1") ||
      document.querySelector("main h1");
    return e ? (e.textContent || "").replace(/\s+/g, " ").trim() : "";
  }
  function M() {
    return (
      !!document.getElementById("arise-main") &&
      !document.documentElement.classList.contains("arise-focus-active")
    );
  }
  function j(e) {
    var t = document.getElementById(e);
    t && t.parentNode && t.parentNode.removeChild(t);
  }
  function ue() {
    (g(),
      j("upp-command-overlay"),
      j("upp-command-fab"),
      j("upp-bottom-nav"),
      document.body.classList.remove("upp-has-mobile-bottom-nav"),
      (f = []),
      (m = 0));
  }
  function G(e) {
    return e === "dashboard" ? "home" : e === "dsa" ? "dsa" : "more";
  }
  function le(e) {
    for (
      var t = se[e] || e,
        n =
          document.getElementById("arise-desktop-nav") ||
          document.getElementById("arise-mobile-nav") ||
          document,
        s = Array.prototype.slice.call(n.querySelectorAll("button.nav-item, button")),
        r = 0;
      r < s.length;
      r++
    ) {
      var c = s[r],
        u = (c.getAttribute("title") || c.getAttribute("aria-label") || "").trim(),
        i = (c.textContent || "").replace(/\s+/g, " ").trim();
      if (u === t || i === t || u.indexOf(t) !== -1 || i.indexOf(t) !== -1) return c;
    }
    return null;
  }
  function p(e, t) {
    t = t || {};
    var n = le(e);
    if (n) n.click();
    else if (e === "dashboard") {
      var s = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: s ? "auto" : "smooth" });
    }
    try {
      if (window.AriseNavState && typeof window.AriseNavState.setActive === "function")
        window.AriseNavState.setActive(e, { source: t.source || "palette" });
    } catch {}
    ((y = t.navKey || G(e)),
      B(),
      typeof t.after == "function" && setTimeout(t.after, t.delay || 320));
  }
  function R(e, t) {
    var n = document.querySelector(e);
    if (!n) return (T(t || "Section opened. Target panel is still initializing."), !1);
    var a = !1;
    try {
      a = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch {}
    if (
      (n.scrollIntoView({ behavior: a ? "auto" : "smooth", block: "start" }),
      typeof n.focus == "function")
    ) {
      n.setAttribute("tabindex", "-1");
      try {
        n.focus({ preventScroll: !0 });
      } catch {
        n.focus();
      }
    }
    return !0;
  }
  function de() {
    p("settings", {
      navKey: "health",
      after: function () {
        (I(!0), R("#upp-data-health-card", "Opened Settings — Data Health Center is loading."));
      },
      delay: 380
    });
  }
  function H() {
    p("settings", {
      navKey: "more",
      after: function () {
        document.querySelector(".bkc-wrap")
          ? R(".bkc-wrap", "Backup Center is ready.")
          : T("Opened Settings — scroll down for Backup Center.");
      },
      delay: 400
    });
  }
  function T(e) {
    var t = document.getElementById("upp-toast");
    t &&
      ((t.textContent = e),
      t.setAttribute("data-show", "true"),
      clearTimeout(X),
      (X = setTimeout(function () {
        t.setAttribute("data-show", "false");
      }, 3e3)));
  }
  function U() {
    if (!(h || O || typeof fetch != "function")) {
      O = !0;
      var e = window.__ARISE_WIDGET_UTILS__,
        t =
          e && typeof e.fetchInterviewSheets == "function"
            ? e.fetchInterviewSheets()
            : fetch("./assets/interview_sheets_data.json", { cache: "force-cache" }).then(
                function (n) {
                  return n && n.ok ? n.json() : null;
                }
              );
      t.then(function (n) {
        n && typeof n == "object" && ((h = n), _() && x());
      })
        .catch(function () {})
        .then(function () {
          O = !1;
        });
    }
  }
  var _scPrevFocus = null;
  function W() {
    var e = document.getElementById("upp-shortcuts-overlay");
    return !!(e && e.getAttribute("data-open") === "true");
  }
  function b() {
    var e = document.getElementById("upp-shortcuts-overlay");
    e &&
      e.getAttribute("data-open") === "true" &&
      (e.setAttribute("data-open", "false"),
      e.setAttribute("aria-hidden", "true"),
      _scPrevFocus && typeof _scPrevFocus.focus === "function" && _scPrevFocus.focus(),
      (_scPrevFocus = null));
  }
  function $() {
    ((_scPrevFocus = document.activeElement), g());
    var e = document.getElementById("upp-shortcuts-overlay");
    if (!e) {
      ((e = document.createElement("div")),
        (e.id = "upp-shortcuts-overlay"),
        (e.className = "upp-shortcuts-overlay"),
        e.setAttribute("data-open", "false"),
        e.setAttribute("aria-hidden", "true"));
      var t = K ? "⌘" : "Ctrl";
      ((e.innerHTML =
        "<div class='upp-shortcuts-dialog' role='dialog' aria-modal='true' aria-labelledby='upp-shortcuts-title'><div class='upp-shortcuts-head'><div><h3 id='upp-shortcuts-title'>Keyboard Shortcuts</h3><p>Navigate any module or run workspace commands without leaving your keyboard.</p></div><button type='button' class='upp-shortcuts-close' aria-label='Close keyboard shortcuts'>Esc</button></div><div class='upp-shortcuts-body'><div class='upp-shortcuts-group'><h4>Workspace Commands</h4><div class='upp-sc-row'><span>Open Command Palette</span><span class='upp-sc-keys'><kbd>" +
        t +
        "</kbd><kbd>K</kbd></span></div><div class='upp-sc-row'><span>Quick Search Workspace</span><span class='upp-sc-keys'><kbd>/</kbd></span></div><div class='upp-sc-row'><span>Collapse / Expand Sidebar</span><span class='upp-sc-keys'><kbd>[</kbd></span></div><div class='upp-sc-row'><span>Toggle Dark / Light Theme</span><span class='upp-sc-keys'><kbd>Alt</kbd><kbd>T</kbd></span></div><div class='upp-sc-row'><span>Keyboard Shortcuts Help</span><span class='upp-sc-keys'><kbd>?</kbd></span></div></div><div class='upp-shortcuts-group'><h4>Go-To Module Chords (Press G then…)</h4><div class='upp-sc-row'><span>Go to Dashboard</span><span class='upp-sc-keys'><kbd>G</kbd><span>then</span><kbd>D</kbd></span></div><div class='upp-sc-row'><span>Go to DSA Tracker</span><span class='upp-sc-keys'><kbd>G</kbd><span>then</span><kbd>S</kbd></span></div><div class='upp-sc-row'><span>Go to Learning &amp; Focus</span><span class='upp-sc-keys'><kbd>G</kbd><span>then</span><kbd>L</kbd></span></div><div class='upp-sc-row'><span>Go to Development</span><span class='upp-sc-keys'><kbd>G</kbd><span>then</span><kbd>V</kbd></span></div><div class='upp-sc-row'><span>Go to Competitive Programming</span><span class='upp-sc-keys'><kbd>G</kbd><span>then</span><kbd>C</kbd></span></div><div class='upp-sc-row'><span>Go to Projects</span><span class='upp-sc-keys'><kbd>G</kbd><span>then</span><kbd>P</kbd></span></div><div class='upp-sc-row'><span>Go to CSE Syllabus</span><span class='upp-sc-keys'><kbd>G</kbd><span>then</span><kbd>Y</kbd></span></div><div class='upp-sc-row'><span>Go to Placement Tracker</span><span class='upp-sc-keys'><kbd>G</kbd><span>then</span><kbd>J</kbd></span></div><div class='upp-sc-row'><span>Go to Notes &amp; Wiki</span><span class='upp-sc-keys'><kbd>G</kbd><span>then</span><kbd>N</kbd></span></div><div class='upp-sc-row'><span>Go to Analytics</span><span class='upp-sc-keys'><kbd>G</kbd><span>then</span><kbd>A</kbd></span></div></div></div></div>"),
        e.addEventListener("mousedown", function (n) {
          n.target === e && b();
        }),
        e.querySelector(".upp-shortcuts-close").addEventListener("click", b),
        document.body.appendChild(e));
    }
    (e.setAttribute("data-open", "true"), e.setAttribute("aria-hidden", "false"));
    var cb = e.querySelector(".upp-shortcuts-close");
    cb && cb.focus();
  }
  function pe() {
    var e = [];
    (function ariseNavGroups(base) {
      // Favourites and recently-visited destinations come from the shared
      // navigation state, so the palette shows the same list as the sidebar
      // and the resume banner instead of keeping a third copy.
      if (!window.AriseNavState || !window.AriseNavRegistry) return;
      var registry = window.AriseNavRegistry;
      var state = window.AriseNavState;
      var active = state.getActive();
      var seen = {};
      state.getFavorites().forEach(function (id) {
        var entry = registry.get(id);
        if (!entry) return;
        seen[id] = true;
        base.push({
          type: "Section",
          icon: entry.icon,
          title: entry.label,
          preview: "Favourite · " + (entry.description || entry.category || "Saved destination"),
          tag: "Favourite",
          action: function () {
            p(id, { navKey: G(id) });
          }
        });
      });
      state.getRecents().forEach(function (row) {
        var id = row.id;
        if (seen[id] || id === active) return;
        var entry = registry.get(id);
        if (!entry) return;
        seen[id] = true;
        base.push({
          type: "Section",
          icon: entry.icon,
          title: entry.label,
          preview: "Recently visited · " + (entry.description || entry.category || "Destination"),
          tag: "Recent",
          action: function () {
            p(id, { navKey: G(id) });
          }
        });
      });
    })(e);
    (oe.forEach(function (a) {
      e.push({
        type: "Section",
        icon: a[3],
        title: a[1],
        preview: a[2],
        tag: "Module",
        action: function () {
          p(a[0], { navKey: G(a[0]) });
        }
      });
    }),
      e.push({
        type: "Action",
        icon: "moon",
        title: "Toggle Dark / Light Theme",
        preview: "Switch instantly between dark and light workspace appearance",
        tag: "Command",
        action: function () {
          var a = document.querySelector(".arise-theme-quick-toggle");
          a && a.click();
        }
      }),
      e.push({
        type: "Action",
        icon: "palette",
        title: "Open Theme Studio",
        preview: "Customize workspace palette, accents, and scheduled themes",
        tag: "Command",
        action: function () {
          var a = document.querySelector(".theme-switcher-trigger");
          a && a.click();
        }
      }),
      e.push({
        type: "Action",
        icon: "sidebar",
        title: "Collapse / Expand Sidebar",
        preview: "Toggle desktop navigation rail width",
        tag: "Command",
        action: function () {
          var a = document.querySelector(".arise-sb-toggle");
          a && a.click();
        }
      }),
      e.push({
        type: "Action",
        icon: "download",
        title: "Export Workspace Backup",
        preview: "Jump to Backup Center in Settings to download your JSON/ZIP snapshot",
        tag: "Backup",
        action: H
      }),
      e.push({
        type: "Action",
        icon: "activity",
        title: "Inspect Storage & Data Health",
        preview: "Verify localStorage integrity, service worker status, and backup freshness",
        tag: "Health",
        action: de
      }),
      e.push({
        type: "Action",
        icon: "keyboard",
        title: "View Keyboard Shortcuts",
        preview: "Open the workspace shortcuts & Go-To chord cheatsheet (?)",
        tag: "Shortcut",
        action: $
      }),
      e.push({
        type: "Action",
        icon: "▤",
        title: "Toggle Compact / Comfortable Density",
        preview: "Switch card padding and table row density across all modules",
        tag: "View",
        action: function () {
          var a = document.documentElement,
            o = a.getAttribute("data-density") === "compact" ? "comfortable" : "compact";
          o === "compact"
            ? a.setAttribute("data-density", "compact")
            : a.removeAttribute("data-density");
          try {
            localStorage.setItem("arise-ui-density-v1", o);
          } catch {}
          T(
            o === "compact" ? "Compact SaaS density enabled." : "Comfortable SaaS density restored."
          );
        }
      }),
      e.push({
        type: "Action",
        icon: "bolt",
        title: "Toggle Performance Lite Mode",
        preview: "Reduce decorative motion and blur effects for low-power / battery mode",
        tag: "Perf",
        action: function () {
          var a = document.documentElement,
            o = !a.classList.contains("perf-lite");
          a.classList.toggle("perf-lite", o);
          try {
            localStorage.setItem("arise-perf-mode", o ? "lite" : "full");
          } catch {}
          T(o ? "Performance Lite mode enabled." : "Full visual mode restored.");
        }
      }));
    var t = [];
    C("notes").forEach(function (a) {
      a && t.push(a);
    });
    var n = E("arise-notes-app-v1", null);
    (n &&
      Array.isArray(n.notes) &&
      n.notes.forEach(function (a) {
        a && t.push(a);
      }),
      t.forEach(function (a) {
        e.push({
          type: "Note",
          icon: "pencil",
          title: a.title || "Untitled Note",
          preview: P(a.content || a.text || a.body || "Saved workspace note", 110),
          tag: "Note",
          action: function () {
            p("notes", { navKey: "more" });
          }
        });
      }));
    var s = E("arise-personal-wiki-v1", null);
    if (
      ((s && Array.isArray(s.pages) ? s.pages : []).forEach(function (a) {
        a &&
          e.push({
            type: "Wiki",
            icon: "book",
            title: a.title || "Wiki Page",
            preview: P(a.content || "Personal wiki entry", 110),
            tag: "Wiki",
            action: function () {
              p("notes", { navKey: "more" });
            }
          });
      }),
      C("dsaQuestions").forEach(function (a) {
        a &&
          e.push({
            type: "DSA",
            icon: "brain",
            title: a.title || a.name || a.problem || "DSA Problem",
            preview: k(
              a.category || a.topic,
              a.difficulty,
              a.solved || a.completed ? "Solved" : "Pending",
              a.notes
            ),
            tag: "DSA",
            action: function () {
              p("dsa", { navKey: "dsa" });
            }
          });
      }),
      h && typeof h == "object")
    ) {
      var r = E("interviewSheetsProgress", {});
      r = r && typeof r == "object" && !Array.isArray(r) ? r : {};
      var c = [],
        u = function (a, o, l, w) {
          l &&
            l.title &&
            c.push({
              sheetKey: a,
              sheetName: o,
              title: String(l.title || ""),
              topic: l.topic || "Interview",
              difficulty: l.difficulty || "",
              company: w || ""
            });
        };
      (["blind75", "neetcode150", "toptech150", "striverA2Z"].forEach(function (a) {
        var o = h[a];
        o &&
          Array.isArray(o.questions) &&
          o.questions.forEach(function (l) {
            u(a, o.name || a, l, "");
          });
      }),
        h.companies &&
          typeof h.companies == "object" &&
          Object.keys(h.companies).forEach(function (a) {
            var o = h.companies[a];
            Array.isArray(o) &&
              o.forEach(function (l) {
                u("companies::" + a, a + " Sheet", l, a);
              });
          }),
        c.slice(0, 350).forEach(function (a) {
          var o = !!r[a.sheetKey + "::" + a.title];
          e.push({
            type: "Interview",
            icon: "microphone",
            title: a.title,
            preview: k(a.sheetName, a.topic, a.difficulty, o ? "Solved" : "Unsolved", a.company),
            tag: "Sheet",
            action: function () {
              p("dsa", {
                navKey: "dsa",
                after: function () {
                  R(".ish-wrap", "Opened DSA Tracker — Interview Sheets ready.");
                },
                delay: 420
              });
            }
          });
        }));
    }
    (C("tasks").forEach(function (a) {
      a &&
        e.push({
          type: "Task",
          icon: "check",
          title: a.title || a.name || "Task",
          preview: k(a.priority, a.completed ? "Completed" : "Pending"),
          tag: "Task",
          action: function () {
            p("learning", { navKey: "more" });
          }
        });
    }),
      C("devTasks").forEach(function (a) {
        a &&
          e.push({
            type: "Task",
            icon: "code",
            title: a.title || "Development Task",
            preview: k(a.category, a.completed ? "Completed" : "Pending"),
            tag: "Dev",
            action: function () {
              p("dev", { navKey: "more" });
            }
          });
      }),
      C("projects").forEach(function (a) {
        a &&
          e.push({
            type: "Project",
            icon: "rocket",
            title: a.title || a.name || "Project",
            preview: P(k(a.status, a.tech || a.stack, a.description), 110),
            tag: "Project",
            action: function () {
              p("projects", { navKey: "more" });
            }
          });
      }));
    var i = E("arise_exam_tracker_v1", { exams: [] });
    return (
      (i && Array.isArray(i.exams) ? i.exams : []).forEach(function (a) {
        if (a) {
          var o = window.AriseExamCalculations
            ? window.AriseExamCalculations.examPreparation(a)
            : a.preparationPercentage || 0;
          e.push({
            type: "Exam",
            icon: "clipboard",
            title: a.examName || "Exam",
            preview: k(a.subjectName, a.subjectCode, a.examDate, o + "% prepared"),
            tag: "Exam",
            action: function () {
              window.__ARISE_EXAM_TRACKER_API__
                ? window.__ARISE_EXAM_TRACKER_API__.navigate(a.id)
                : p("exam-tracker", { navKey: "more" });
            }
          });
        }
      }),
      (function searchProviders(base) {
        function list(key) {
          var v = E(key, null);
          return Array.isArray(v) ? v : v && Array.isArray(v.items) ? v.items : [];
        }
        function push(type, icon, title, preview, tag, nav, extra) {
          if (title == null || String(title).trim() === "") return;
          var item = {
            type: type,
            icon: icon,
            title: String(title).trim().slice(0, 140),
            preview: P(preview, 110),
            tag: tag,
            action: function () {
              p(nav, { navKey: G(nav) });
            }
          };
          if (extra)
            for (var k in extra)
              if (Object.prototype.hasOwnProperty.call(extra, k)) item[k] = extra[k];
          base.push(item);
        }
        var i;
        var attendance = E("arise-attendance-tracker-v1", null);
        if (attendance && Array.isArray(attendance.subjects)) {
          attendance.subjects.slice(0, 80).forEach(function (subject) {
            if (!subject || !subject.name) return;
            var total = Number(subject.total) || 0,
              attended = Number(subject.attended) || 0;
            push(
              "Subject",
              "calendar",
              subject.name,
              k(
                total ? Math.round((attended / total) * 100) + "% attendance" : null,
                attended + "/" + total,
                "Attendance subject"
              ),
              "Attendance",
              "attendance-skills"
            );
          });
        }
        var cgpa = E("arise-cgpa-tracker-v1", null);
        if (cgpa && Array.isArray(cgpa.semesters))
          cgpa.semesters.forEach(function (sem) {
            if (!sem) return;
            (Array.isArray(sem.subjects) ? sem.subjects : []).slice(0, 40).forEach(function (sub) {
              if (!sub || !sub.name) return;
              push(
                "Grade",
                "graduation",
                sub.name,
                k(
                  sem.name,
                  sub.credits != null ? sub.credits + " credits" : null,
                  sub.grade ? "Grade " + sub.grade : "No grade yet"
                ),
                "CGPA",
                "cgpa"
              );
            });
          });
        var placement = E("arise_placement_tracker_v1", null);
        if (placement && typeof placement === "object") {
          [
            ["applications", "Application", "briefcase"],
            ["offers", "Offer", "star"],
            ["internships", "Internship", "briefcase"]
          ].forEach(function (group) {
            var listRows = Array.isArray(placement[group[0]]) ? placement[group[0]] : [];
            listRows.slice(0, 60).forEach(function (row) {
              if (!row) return;
              push(
                group[1],
                group[2],
                row.role || row.company || row.title,
                k(row.company, row.status, row.stage, "Placement tracker"),
                "Placement",
                "placement-tracker"
              );
            });
          });
        }
        var certs = E("arise_certificates_v1", null);
        if (certs && Array.isArray(certs.certificates))
          certs.certificates.slice(0, 60).forEach(function (cert) {
            if (!cert) return;
            push(
              "Certificate",
              "medal",
              cert.title || cert.name,
              k(cert.issuer, cert.category, cert.issueDate),
              "Certificates",
              "certificates"
            );
          });
        var hackathons = list("hackathonTrackerV1");
        for (i = 0; i < hackathons.length && i < 40; i++) {
          var hack = hackathons[i];
          if (hack)
            push(
              "Hackathon",
              "bolt",
              hack.name || hack.title,
              k(hack.status, hack.startDate, hack.mode),
              "Hackathon",
              "hackathon-tracker"
            );
        }
        var pipeline = E("hackathonPipelineV1", null);
        if (Array.isArray(pipeline))
          pipeline.slice(0, 40).forEach(function (entry) {
            if (entry)
              push(
                "Hackathon",
                "bolt",
                entry.name || entry.event,
                k(entry.status, entry.deadline, entry.platform, "Pipeline"),
                "Hackathon",
                "hackathon-tracker"
              );
          });
        var skills = E("arise-skills-timeline-v1", null);
        if (skills && Array.isArray(skills.skills))
          skills.skills.slice(0, 60).forEach(function (skill) {
            if (skill)
              push(
                "Skill",
                "star",
                skill.name,
                k(skill.category, skill.progress != null ? skill.progress + "% progress" : null),
                "Skills",
                "attendance-skills"
              );
          });
        var cp = E("arise-cp-tracker-v1", null);
        if (cp && typeof cp === "object") {
          (Array.isArray(cp.platforms) ? cp.platforms : [])
            .slice(0, 20)
            .forEach(function (platform) {
              if (platform && platform.handle)
                push(
                  "Coding profile",
                  "code",
                  platform.name,
                  k(platform.handle, platform.rating ? "Rating " + platform.rating : null),
                  "Competitive Programming",
                  "cp"
                );
            });
          (Array.isArray(cp.problems) ? cp.problems : []).slice(0, 60).forEach(function (problem) {
            if (problem)
              push(
                "Problem",
                "brain",
                problem.name || problem.title,
                k(problem.platform, problem.difficulty, problem.status),
                "Competitive Programming",
                "cp"
              );
          });
        }
        var syllabus =
          window.AriseCSEFullSyllabusConfig &&
          Array.isArray(window.AriseCSEFullSyllabusConfig.SEMESTERS)
            ? window.AriseCSEFullSyllabusConfig.SEMESTERS
            : [];
        for (i = 0; i < syllabus.length; i++) {
          var semRow = syllabus[i];
          if (!semRow || !Array.isArray(semRow.subjects)) continue;
          (function (meta) {
            meta.subjects.forEach(function (sub) {
              if (!sub || !sub.name) return;
              push(
                "Syllabus",
                "book",
                sub.name,
                k(meta.label, sub.credits + " credits", sub.type),
                "CSE Syllabus",
                "cse-syllabus"
              );
            });
          })(semRow);
        }
        var exams = E("arise_exam_tracker_v1", { exams: [] });
        if (exams && Array.isArray(exams.exams))
          exams.exams.slice(0, 40).forEach(function (exam) {
            if (!exam) return;
            (Array.isArray(exam.topics) ? exam.topics : []).slice(0, 30).forEach(function (topic) {
              if (topic || typeof topic === "string")
                push(
                  "Exam topic",
                  "clipboard",
                  typeof topic === "string" ? topic : topic.name || topic.title,
                  k(exam.examName, exam.subjectName, "Exam syllabus"),
                  "Exam",
                  "exam-tracker"
                );
            });
          });
        var expenseData = E("arise-expenses-v1", []),
          expenseRows = Array.isArray(expenseData)
            ? expenseData
            : Array.isArray(expenseData && expenseData.expenses)
              ? expenseData.expenses
              : [];
        expenseRows.slice(0, 60).forEach(function (expense) {
          if (expense && expense.title)
            push(
              "Expense",
              "card",
              expense.title,
              k(
                expense.category,
                expense.amount != null ? "₹" + expense.amount : null,
                expense.date
              ),
              "Expenses",
              "expenses"
            );
        });
        (E("arise-notes-app-v1", null) || {}).folders &&
          Array.isArray(E("arise-notes-app-v1", {}).folders) &&
          E("arise-notes-app-v1", {})
            .folders.slice(0, 30)
            .forEach(function (folder) {
              if (folder && folder.name)
                push("Folder", "folders", folder.name, k("Notes folder"), "Notes", "notes");
            });
        var wiki = E("arise-personal-wiki-v1", null);
        if (wiki && Array.isArray(wiki.categories))
          wiki.categories.slice(0, 30).forEach(function (category) {
            if (category && category.name)
              push("Wiki category", "book", category.name, k("Personal wiki"), "Wiki", "notes");
          });
        return base;
      })(e),
      e.push(
        {
          type: "Action",
          icon: "▤",
          title: "Personalize Dashboard",
          preview: "Reorder, hide or pin dashboard cards; preference is saved and reversible",
          tag: "View",
          action: function () {
            if (window.AriseDashboardLayout) window.AriseDashboardLayout.open();
            else T("Dashboard personalization is unavailable on this screen.");
          }
        },
        {
          type: "Action",
          icon: "🧭",
          title: "Open Knowledge Health",
          preview:
            "Backlinks, broken [[wiki links]], near-duplicate notes and weak spots across Notes & Wiki",
          tag: "Knowledge",
          action: function () {
            window.AriseKnowledge
              ? window.AriseKnowledge.open()
              : T("Knowledge health is unavailable on this screen.");
          }
        },
        {
          type: "Action",
          icon: "clock",
          title: "Clear Command History",
          preview: "Reset the recently-used list that is shown when the palette opens",
          tag: "Command",
          action: function () {
            _cmdRecents = [];
            _cmdIdx = null;
            try {
              localStorage.removeItem(_RECENTS_KEY);
            } catch {}
            T("Command history cleared.");
          }
        },
        {
          type: "Action",
          icon: "star",
          title: "Toggle Favourite for Current Page",
          preview: "Add or remove the page you are on from the Favourites group",
          tag: "Favourite",
          action: function () {
            var state = window.AriseNavState;
            var registry = window.AriseNavRegistry;
            if (!state || !registry) {
              T("Favourites are unavailable on this screen.");
              return;
            }
            var id = state.getActive();
            var entry = id ? registry.get(id) : null;
            if (!entry) {
              T("Open a module first, then favourite it.");
              return;
            }
            var favoured = state.toggleFavorite(entry.id);
            T(
              favoured
                ? "Added " + entry.label + " to favourites."
                : "Removed " + entry.label + " from favourites."
            );
          }
        },
        {
          type: "Action",
          icon: "star",
          title: "Clear All Favourites",
          preview: "Remove every favourited destination",
          tag: "Favourite",
          action: function () {
            var state = window.AriseNavState;
            if (!state) {
              T("Favourites are unavailable on this screen.");
              return;
            }
            state.clearFavorites();
            T("Favourites cleared.");
          }
        }
      ),
      e.forEach(function (a) {
        if (a && !a.recencyKey && a.title)
          a.recencyKey =
            String(a.type || "Item").toLowerCase() +
            ":" +
            String(a.title).toLowerCase().slice(0, 80);
      }),
      e
    );
  }
  function _() {
    var e = document.getElementById("upp-command-overlay");
    return !!(e && e.getAttribute("data-open") === "true");
  }
  var _cmdIdx = null;
  function N() {
    (J(), U());
    var e = document.getElementById("upp-command-overlay"),
      t = document.getElementById("upp-command-input");
    !e ||
      !t ||
      ((A = document.activeElement),
      e.setAttribute("data-open", "true"),
      e.setAttribute("aria-hidden", "false"),
      (t.value = ""),
      (m = 0),
      (_cmdIdx = null),
      requestAnimationFrame(function () {
        x();
        try {
          t.focus();
        } catch {}
      }));
  }
  function g() {
    _cmdIdx = null;
    var e = document.getElementById("upp-command-overlay");
    if (!(!e || e.getAttribute("data-open") !== "true")) {
      if (
        (e.setAttribute("data-open", "false"),
        e.setAttribute("aria-hidden", "true"),
        A && typeof A.focus == "function")
      )
        try {
          A.focus({ preventScroll: !0 });
        } catch {}
      A = null;
    }
  }
  function ee(e, ev) {
    var t = f[e ?? m];
    if (!(!t || typeof t.action != "function")) {
      recentsRemember(t);
      g();
      if (ev && ev.isTrusted) {
        requestAnimationFrame(function () {
          setTimeout(function () {
            try {
              t.action();
            } catch {}
          }, 0);
        });
        return;
      }
      try {
        t.action();
      } catch {}
    }
  }
  function me(e, t) {
    if (!t) return 1;
    var n = e._n !== void 0 ? e._n : (e._n = String(e.title || "").toLowerCase()),
      s = e._s !== void 0 ? e._s : (e._s = String(e.preview || "").toLowerCase()),
      r = e._r !== void 0 ? e._r : (e._r = String(e.tag || "").toLowerCase());
    if (n === t) return 120;
    if (n.indexOf(t) === 0) return 95;
    if (n.indexOf(t) !== -1) return 75;
    if (r.indexOf(t) !== -1) return 55;
    if (s.indexOf(t) !== -1) return 40;
    var c = t.split(/\s+/).filter(Boolean);
    if (c.length > 1) {
      var u = n + " " + s + " " + r,
        i = c.every(function (a) {
          return u.indexOf(a) !== -1;
        });
      if (i) return 32;
    }
    return 0;
  }
  var _RECENTS_KEY = "arise-command-recents-v1",
    _RECENTS_MAX = 5,
    _cmdRecents = null;
  function recentsLoad() {
    if (_cmdRecents) return _cmdRecents;
    var list = C(_RECENTS_KEY),
      _out = [];
    for (var i = 0; i < list.length && _out.length < _RECENTS_MAX; i++) {
      var raw = list[i],
        key = typeof raw === "string" ? raw : raw && typeof raw.key === "string" ? raw.key : null;
      if (key && _out.indexOf(key) === -1) _out.push(key);
    }
    return (_cmdRecents = _out);
  }
  function recentsRemember(item) {
    if (!item || !item.recencyKey) return;
    var list = recentsLoad().slice();
    var at = list.indexOf(item.recencyKey);
    if (at >= 0) list.splice(at, 1);
    list.unshift(item.recencyKey);
    if (list.length > _RECENTS_MAX) list.length = _RECENTS_MAX;
    _cmdRecents = list;
    _cmdIdx = null;
    try {
      localStorage.setItem(_RECENTS_KEY, JSON.stringify(list));
    } catch {}
  }
  function recentsApply(items, query) {
    if (query) return items;
    var order = recentsLoad();
    if (!order.length) return items;
    var rank = {},
      recent = [];
    order.forEach(function (key, i) {
      rank[key] = i;
    });
    items.forEach(function (item) {
      if (item.recencyKey && rank[item.recencyKey] !== undefined)
        recent[rank[item.recencyKey]] = item;
    });
    var rest = items.filter(function (item) {
      return !item.recencyKey || rank[item.recencyKey] === undefined;
    });
    return recent.filter(Boolean).concat(rest);
  }
  function highlight(text, query) {
    var safe = d(text);
    if (!query) return safe;
    var plain = String(text),
      lower = plain.toLowerCase(),
      at = lower.indexOf(query);
    if (at < 0) return safe;
    var end = at + query.length;
    return (
      d(plain.slice(0, at)) +
      "<mark class='upp-command-hit'>" +
      d(plain.slice(at, end)) +
      "</mark>" +
      d(plain.slice(end))
    );
  }
  function shortcutHint(index) {
    return index < 9
      ? "<kbd class='upp-command-key' aria-hidden='true'>Alt " + (index + 1) + "</kbd>"
      : "";
  }
  function x() {
    var e = document.getElementById("upp-command-list"),
      t = document.getElementById("upp-command-input");
    if (e) {
      var n = t
          ? String(t.value || "")
              .trim()
              .toLowerCase()
          : "",
        s = _cmdIdx || (_cmdIdx = pe());
      var total = s.length;
      if (
        (n
          ? (f = s
              .map(function (a) {
                return { item: a, score: me(a, n) };
              })
              .filter(function (a) {
                return a.score > 0;
              })
              .sort(function (a, o) {
                return o.score - a.score;
              })
              .slice(0, 40)
              .map(function (a) {
                return a.item;
              }))
          : (f = recentsApply(s, "").slice(0, 28)),
        m >= f.length && (m = Math.max(0, f.length - 1)),
        !f.length)
      ) {
        t && t.removeAttribute("aria-activedescendant");
        e.innerHTML =
          "<div class='upp-command-empty' role='status'>" +
          d(
            "No matches for \u201c" +
              (t ? t.value : "") +
              "\u201d across " +
              total +
              " workspace entries. Try a module name, a note title, or a command like \u201ctheme\u201d."
          ) +
          "</div>";
        return;
      }
      var r = {},
        c = [],
        recentKeys = recentsLoad();
      f.forEach(function (a, o) {
        var known = !n && a.recencyKey && recentKeys.indexOf(a.recencyKey) !== -1,
          l = known ? "Recently used" : a.type || "Results";
        (r[l] || ((r[l] = []), c.push(l)), r[l].push({ item: a, index: o }));
      });
      var u = "";
      (c.forEach(function (a) {
        ((u += "<div class='upp-command-section-title' role='presentation'>" + d(a) + "</div>"),
          r[a].forEach(function (o) {
            var l = o.item,
              w = o.index === m ? "true" : "false";
            u +=
              "<button type='button' class='upp-command-item' id='upp-command-item-" +
              o.index +
              "' data-upp-palette-item='" +
              o.index +
              "' data-selected='" +
              w +
              "' aria-selected='" +
              w +
              "' role='option'><span class='upp-command-icon' aria-hidden='true'>" +
              ariseIcon(l.icon || "info") +
              "</span><span><span class='upp-command-title'>" +
              highlight(l.title, n) +
              "</span><span class='upp-command-preview' style='display:block'>" +
              highlight(P(l.preview, 100), n) +
              "</span></span><span class='upp-command-meta'>" +
              shortcutHint(o.index) +
              "<span class='upp-command-tag'>" +
              d(l.tag || l.type) +
              "</span></span></button>";
          }));
      }),
        (e.innerHTML = u));
      var i = e.querySelector("[data-selected='true']");
      if (i && typeof i.scrollIntoView == "function")
        try {
          i.scrollIntoView({ block: "nearest" });
        } catch {}
      if (t) {
        var ac = t.getAttribute("aria-activedescendant");
        i && i.id && ac !== i.id
          ? t.setAttribute("aria-activedescendant", i.id)
          : i || t.removeAttribute("aria-activedescendant");
      }
    }
  }
  function fe(e) {
    if (!(e.key !== "Tab" || !_())) {
      var t = document.querySelector("#upp-command-overlay .upp-command-dialog");
      if (t) {
        var n = Array.prototype.slice
          .call(t.querySelectorAll("input,button,[href],[tabindex]:not([tabindex='-1'])"))
          .filter(function (c) {
            return !c.disabled && c.offsetParent !== null;
          });
        if (n.length) {
          var s = n[0],
            r = n[n.length - 1];
          e.shiftKey && document.activeElement === s
            ? (e.preventDefault(), r.focus())
            : !e.shiftKey && document.activeElement === r && (e.preventDefault(), s.focus());
        }
      }
    }
  }
  function he(e) {
    if (z[e] || re[e]) return !0;
    for (var t = 0; t < Y.length; t++) if (String(e).indexOf(Y[t]) === 0) return !0;
    return !1;
  }
  function ve(e, t) {
    if (z[e]) return !1;
    var n = String(t ?? "").trim();
    return !!ie[e] || n.charAt(0) === "{" || n.charAt(0) === "[";
  }
  function ye() {
    var e = (function () {
        var n = [],
          s = [],
          r = [],
          c = 0,
          u = !0;
        try {
          for (var i = 0; i < localStorage.length; i++) {
            var a = localStorage.key(i);
            if (a != null) {
              var o = localStorage.getItem(a);
              if (
                (n.push(a),
                (c += 2 * (String(a).length + String(o || "").length)),
                he(a) && (s.push(a), ve(a, o)))
              )
                try {
                  JSON.parse(o);
                } catch {
                  r.push(a);
                }
            }
          }
        } catch {
          u = !1;
        }
        var l = null;
        try {
          l = localStorage.getItem("backupCenter:lastBackupAt");
        } catch {}
        return { available: u, keys: n, appKeys: s, corrupted: r, usageBytes: c, lastBackupAt: l };
      })(),
      t = (function () {
        if (!("serviceWorker" in navigator))
          return Promise.resolve({
            swStatus: "Unavailable",
            cacheStatus: "Unavailable",
            cacheNames: []
          });
        var n = navigator.serviceWorker.controller ? "Active + controlling" : "Registered",
          s = navigator.serviceWorker.getRegistration
            ? navigator.serviceWorker
                .getRegistration()
                .then(function (r) {
                  return r
                    ? r.active && navigator.serviceWorker.controller
                      ? "Active + controlling"
                      : r.active
                        ? "Active (reload to attach)"
                        : r.installing || r.waiting
                          ? "Installing"
                          : n
                    : "Not registered";
                })
                .catch(function () {
                  return n;
                })
            : Promise.resolve(n);
        return s.then(function (r) {
          return "caches" in window && window.caches && window.caches.keys
            ? window.caches
                .keys()
                .then(function (c) {
                  return {
                    swStatus: r,
                    cacheStatus: c.length ? c.length + " cache(s) ready" : "Empty",
                    cacheNames: c
                  };
                })
                .catch(function () {
                  return { swStatus: r, cacheStatus: "Unavailable", cacheNames: [] };
                })
            : { swStatus: r, cacheStatus: "Unavailable", cacheNames: [] };
        });
      })();
    return t.then(function (n) {
      return (
        (e.swStatus = n.swStatus),
        (e.cacheStatus = n.cacheStatus),
        (e.cacheNames = n.cacheNames),
        e
      );
    });
  }
  function ge(e) {
    if (!isFinite(e) || e < 0) return "Unavailable";
    if (e < 1024) return e + " B";
    for (var t = ["KB", "MB", "GB"], n = e / 1024, s = 0; n >= 1024 && s < t.length - 1;)
      ((n /= 1024), s++);
    return n.toFixed(n < 10 ? 1 : 0) + " " + t[s];
  }
  function te(e) {
    var t = e.lastBackupAt ? ce(e.lastBackupAt) : "No backup exported yet",
      n = [];
    (e.available ||
      n.push(
        "Browser localStorage is restricted or unavailable (private browsing / strict storage settings)."
      ),
      e.usageBytes >= 4194304 &&
        n.push(
          "Workspace storage is approaching browser quota (>4 MB). Export a backup snapshot soon."
        ),
      e.corrupted &&
        e.corrupted.length &&
        n.push(
          "Malformed JSON detected in keys: " +
            e.corrupted.slice(0, 6).join(", ") +
            (e.corrupted.length > 6 ? "…" : "")
        ),
      e.lastBackupAt ||
        n.push(
          "No local backup export recorded yet. Export a snapshot from Backup Center to safeguard your progress."
        ));
    var s = n.length
      ? n
          .map(function (r) {
            return (
              "<div class='upp-health-warning'>" + ariseIcon("warning") + " " + d(r) + "</div>"
            );
          })
          .join("")
      : "<div class='upp-health-ok'>✓ All workspace storage keys validated with no integrity warnings.</div>";
    return (
      "<div class='upp-health-head'><div><div class='upp-health-kicker'>Workspace Diagnostics</div><h3>Storage &amp; Backup Health</h3><p>Read-only local storage and offline cache diagnostics. Never modifies or deletes your data.</p></div><button type='button' class='upp-health-recheck' data-upp-health-recheck>Run Check</button></div>" +
      s +
      "<div class='upp-health-grid'><div class='upp-health-stat'><strong>" +
      d(ge(e.usageBytes)) +
      "</strong><span>Storage footprint</span></div><div class='upp-health-stat'><strong>" +
      d(String(e.appKeys.length)) +
      "</strong><span>Active workspace keys</span></div><div class='upp-health-stat'><strong>" +
      d(t) +
      "</strong><span>Last backup snapshot</span></div><div class='upp-health-stat'><strong>" +
      d(e.swStatus || "Unavailable") +
      "</strong><span>Offline worker</span></div><div class='upp-health-stat'><strong>" +
      d(e.cacheStatus || "Unavailable") +
      "</strong><span>Asset cache</span></div><div class='upp-health-stat'><strong>" +
      d(String(e.corrupted.length)) +
      "</strong><span>Corrupted keys</span></div></div><div class='upp-health-actions'><button type='button' data-upp-health-export>Export JSON Snapshot</button><button type='button' data-upp-health-backup>Open Backup Center</button></div>"
    );
  }
  function ae() {
    var e = Z();
    return e === "Settings" || !!document.querySelector(".bkc-wrap");
  }
  function I(e) {
    if (!ae()) {
      document.getElementById("upp-data-health-card") && (Q++, j("upp-data-health-card"));
      return;
    }
    if (!(!e && !ae()) && ae()) {
      var t = (function () {
        var r = document.querySelector(".bkc-wrap");
        if (r) {
          var c = r.closest(".glass-card") || r.parentNode;
          if (c && c.parentNode) return { parent: c.parentNode, before: c };
        }
        var u = document.querySelector("main"),
          i =
            u &&
            (u.querySelector(".max-w-7xl") || u.querySelector(".space-y-6") || u.firstElementChild);
        return i ? { parent: i, before: i.firstElementChild } : null;
      })();
      if (!(!t || !t.parent)) {
        var n = document.getElementById("upp-data-health-card");
        if (
          (n ||
            ((n = document.createElement("section")),
            (n.id = "upp-data-health-card"),
            (n.className = "glass-card rounded-2xl p-5 upp-health-card"),
            n.setAttribute("aria-label", "Data Health Center"),
            n.addEventListener("click", function (r) {
              if (!(!r.target || !r.target.closest)) {
                if (r.target.closest("[data-upp-health-recheck]")) ((S = null), I(!0));
                else if (r.target.closest("[data-upp-health-backup]")) H();
                else if (r.target.closest("[data-upp-health-export]")) {
                  var c = document.querySelector(".bkc-wrap [data-act='export-json']");
                  c ? c.click() : (H(), T("Scrolled to Backup Center — click Export JSON."));
                }
              }
            })),
          (n.parentNode !== t.parent ||
            (t.before && t.before !== n && n.nextSibling !== t.before)) &&
            t.parent.insertBefore(n, t.before || t.parent.firstElementChild || null),
          S && !e)
        )
          n.innerHTML = te(S);
        else {
          n.innerHTML =
            "<div class='upp-health-loading'>Inspecting workspace storage health…</div>";
          var s = ++Q;
          ye()
            .then(function (r) {
              s === Q && ((S = r), n && document.contains(n) && (n.innerHTML = te(r)));
            })
            .catch(function () {
              n &&
                document.contains(n) &&
                (n.innerHTML =
                  "<div class='upp-health-warning'>Storage inspection encountered an error. Your data was not modified.</div>");
            });
        }
      }
    }
  }
  function J() {
    if (!M()) {
      ue();
      return;
    }
    if (!document.getElementById("upp-bottom-nav")) {
      var e = document.createElement("nav");
      ((e.id = "upp-bottom-nav"),
        (e.className = "upp-bottom-nav"),
        e.setAttribute("aria-label", "Mobile workspace navigation"),
        (e.innerHTML = [
          [
            "home",
            "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'><rect x='3' y='3' width='7' height='7' rx='1.5'/><rect x='14' y='3' width='7' height='7' rx='1.5'/><rect x='3' y='14' width='7' height='7' rx='1.5'/><rect x='14' y='14' width='7' height='7' rx='1.5'/></svg>",
            "Home",
            "Dashboard overview"
          ],
          [
            "dsa",
            "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'><polyline points='16 18 22 12 16 6'/><polyline points='8 6 2 12 8 18'/></svg>",
            "DSA",
            "DSA Tracker"
          ],
          [
            "notes",
            "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'><path d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z'/><polyline points='14 2 14 8 20 8'/></svg>",
            "Notes",
            "Notes & Personal Wiki"
          ],
          [
            "more",
            "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'><circle cx='11' cy='11' r='8'/><path d='m21 21-4.3-4.3'/></svg>",
            "Search",
            "Command Palette & All Modules"
          ]
        ]
          .map(function (i) {
            return (
              "<button type='button' data-upp-bottom='" +
              i[0] +
              "' aria-label='" +
              d(i[2]) +
              " — " +
              d(i[3]) +
              "'><span class='upp-nav-icon' aria-hidden='true'>" +
              i[1] +
              "</span><span class='upp-nav-label'>" +
              d(i[2]) +
              "</span></button>"
            );
          })
          .join("")),
        e.addEventListener("click", function (i) {
          var a = i.target && i.target.closest ? i.target.closest("[data-upp-bottom]") : null;
          if (a) {
            var o = a.getAttribute("data-upp-bottom");
            o === "home"
              ? p("dashboard", { navKey: "home" })
              : o === "dsa"
                ? p("dsa", { navKey: "dsa" })
                : o === "notes"
                  ? p("notes", { navKey: "notes" })
                  : o === "more" && ((y = "more"), B(), N());
          }
        }),
        document.body.appendChild(e));
    }
    document.body.classList.contains("upp-has-mobile-bottom-nav") ||
      document.body.classList.add("upp-has-mobile-bottom-nav");
    var t = q || document.getElementById("upp-command-fab");
    t ||
      ((t = document.createElement("button")),
      (t.id = "upp-command-fab"),
      (t.className = "upp-command-fab upp-command-fab--docked"),
      (t.type = "button"),
      t.setAttribute("aria-label", "Search workspace… " + (K ? "⌘K" : "Ctrl K")),
      (t.innerHTML =
        "<span class='upp-fab-left'><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><circle cx='11' cy='11' r='8'/><path d='m21 21-4.3-4.3'/></svg><span class='upp-fab-text'>Search workspace…</span></span><kbd>" +
        (K ? "⌘K" : "Ctrl K") +
        "</kbd>"),
      t.addEventListener("mouseenter", U, { passive: !0 }),
      t.addEventListener("focus", U, { passive: !0 }),
      t.addEventListener("click", N),
      (q = t));
    var n =
        document.querySelector("main header") ||
        document.querySelector("header.sticky.top-0") ||
        document.querySelector("header"),
      s = n && n.querySelector("h1") && n.lastElementChild ? n.lastElementChild : null;
    if (
      (s && t.parentNode !== s && s.insertBefore(t, s.firstChild),
      !document.getElementById("upp-command-overlay"))
    ) {
      var r = document.createElement("div");
      ((r.id = "upp-command-overlay"),
        (r.className = "upp-command-overlay"),
        r.setAttribute("data-open", "false"),
        r.setAttribute("aria-hidden", "true"),
        (r.innerHTML =
          "<div class='upp-command-dialog' role='dialog' aria-modal='true' aria-labelledby='upp-command-title'><div class='upp-command-top'><span class='upp-command-icon' aria-hidden='true'>⌘</span><label class='upp-sr-only' for='upp-command-input'>Search workspace modules, notes, DSA, tasks, and commands</label><input id='upp-command-input' class='upp-command-input' type='search' autocomplete='off' role='combobox' aria-expanded='true' aria-controls='upp-command-list' aria-autocomplete='list' placeholder='Jump to any module, search DSA sheets, notes, tasks, or run a command…'><span class='upp-command-kbd'>Esc</span></div><div id='upp-command-title' class='upp-sr-only'>Workspace Command Palette</div><div id='upp-command-list' class='upp-command-list' role='listbox' aria-label='Workspace results'></div><div class='upp-command-foot' aria-hidden='true'><span><kbd>↑</kbd><kbd>↓</kbd> navigate</span><span><kbd>Alt</kbd>+<kbd>1-9</kbd> quick pick</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div></div>"),
        r.addEventListener("mousedown", function (i) {
          i.target === r && g();
        }),
        r.addEventListener("click", function (i) {
          var a = i.target && i.target.closest ? i.target.closest("[data-upp-palette-item]") : null;
          if (a) {
            var o = Number(a.getAttribute("data-upp-palette-item"));
            Number.isFinite(o) && ee(o);
          }
        }),
        r.addEventListener("keydown", fe),
        document.body.appendChild(r));
      var c = r.querySelector("#upp-command-input");
      (c.addEventListener("input", function () {
        ((m = 0), x());
      }),
        c.addEventListener("keydown", function (i) {
          if (i.key === "ArrowDown") {
            i.preventDefault();
            f.length && ((m = Math.min(f.length - 1, m + 1)), x());
            return;
          }
          if (i.key === "ArrowUp") {
            i.preventDefault();
            f.length && ((m = Math.max(0, m - 1)), x());
            return;
          }
          if (i.key === "Home" && f.length) {
            i.preventDefault();
            ((m = 0), x());
            return;
          }
          if (i.key === "End" && f.length) {
            i.preventDefault();
            ((m = f.length - 1), x());
            return;
          }
          if (i.key === "PageDown" && f.length) {
            i.preventDefault();
            ((m = Math.min(f.length - 1, m + 6)), x());
            return;
          }
          if (i.key === "PageUp" && f.length) {
            i.preventDefault();
            ((m = Math.max(0, m - 6)), x());
            return;
          }
          if (i.key === "Enter") {
            i.preventDefault();
            ee();
            return;
          }
          if (i.key === "Escape") {
            i.preventDefault();
            g();
            return;
          }
          var slot = null;
          if (
            (i.altKey || i.ctrlKey || i.metaKey) &&
            !i.shiftKey &&
            /^[1-9]$/.test(String(i.key || ""))
          ) {
            slot = Number(i.key) - 1;
          }
          if (slot !== null && f.length) {
            i.preventDefault();
            if (slot < f.length) {
              ee(slot);
            }
          }
        }));
    }
    if (!document.getElementById("upp-toast")) {
      var u = document.createElement("div");
      ((u.id = "upp-toast"),
        (u.className = "upp-toast"),
        u.setAttribute("role", "status"),
        u.setAttribute("aria-live", "polite"),
        document.body.appendChild(u));
    }
    B();
  }
  function B() {
    var e = Z();
    e === "Dashboard"
      ? (y = "home")
      : e.indexOf("DSA") !== -1
        ? (y = "dsa")
        : e.indexOf("Notes") !== -1
          ? (y = "notes")
          : e && (y = "more");
    var t = document.getElementById("upp-bottom-nav");
    t &&
      t.querySelectorAll("[data-upp-bottom]").forEach(function (n) {
        var a = n.getAttribute("data-upp-bottom") === y ? "true" : "false";
        n.getAttribute("data-active") !== a && n.setAttribute("data-active", a);
      });
  }
  function v(e) {
    if (!document.hidden && !D) {
      if (Array.isArray(e) && e.length && document.getElementById("upp-command-fab")) {
        for (var t = !1, n = 0; n < e.length && !t; n++) {
          var s = e[n],
            r = s.addedNodes,
            o = s.removedNodes;
          if (r && r.length)
            for (var i = 0; i < r.length; i++)
              if (r[i] && r[i].nodeType === 1) {
                t = !0;
                break;
              }
          if (!t && o && o.length)
            for (var a = 0; a < o.length; a++)
              if (o[a] && o[a].nodeType === 1) {
                t = !0;
                break;
              }
        }
        if (!t) return;
      }
      ((D = !0),
        setTimeout(function () {
          D = !1;
          var c = window.__ARISE_MUTATION_BUS__;
          c && c.mute
            ? c.mute(function () {
                (J(), I(!1), B());
              })
            : (J(), I(!1), B());
        }, 120));
    }
  }
  var F = null,
    L = !1,
    V = {
      d: "dashboard",
      s: "dsa",
      l: "learning",
      e: "exam-tracker",
      v: "dev",
      c: "cp",
      p: "projects",
      j: "placement-tracker",
      h: "hackathon-tracker",
      n: "notes",
      x: "expenses",
      a: "analytics",
      y: "cse-syllabus",
      o: "settings"
    };
  function ne() {
    try {
      localStorage.getItem("arise-ui-density-v1") === "compact" &&
        document.documentElement.setAttribute("data-density", "compact");
    } catch {}
    if (
      (J(),
      I(!1),
      document.addEventListener("keydown", function (t) {
        var n = t.target,
          s =
            n &&
            (n.tagName === "INPUT" ||
              n.tagName === "TEXTAREA" ||
              n.tagName === "SELECT" ||
              n.isContentEditable);
        if (
          (t.ctrlKey || t.metaKey) &&
          !t.shiftKey &&
          !t.altKey &&
          String(t.key).toLowerCase() === "k"
        ) {
          if (!M()) return;
          (t.preventDefault(), b(), _() ? g() : N());
          return;
        }
        if (t.altKey && !t.ctrlKey && !t.metaKey && String(t.key).toLowerCase() === "t") {
          var r = document.querySelector(".arise-theme-quick-toggle");
          r && (t.preventDefault(), r.click());
          return;
        }
        if (t.key === "Escape") {
          if (W()) {
            (t.preventDefault(), b());
            return;
          }
          if (_()) {
            (t.preventDefault(), g());
            return;
          }
        }
        if (!(s || t.ctrlKey || t.metaKey || t.altKey || !M() || _())) {
          var c = String(t.key || "").toLowerCase();
          if (L && ((L = !1), clearTimeout(F), V[c])) {
            (t.preventDefault(), b(), p(V[c], { navKey: G(V[c]) }));
            return;
          }
          if (c === "g" && !t.shiftKey) {
            ((L = !0),
              clearTimeout(F),
              (F = setTimeout(function () {
                L = !1;
              }, 1100)));
            return;
          }
          if (t.key === "?") (t.preventDefault(), W() ? b() : $());
          else if (t.key === "/" && !W()) (t.preventDefault(), N());
          else if (t.key === "[") {
            var u = document.querySelector(".arise-sb-toggle");
            u && (t.preventDefault(), u.click());
          }
        }
      }),
      window.__ARISE_MUTATION_BUS__)
    )
      window.__ARISE_MUTATION_BUS__.subscribe(v);
    else if (typeof MutationObserver == "function" && document.body) {
      var e = new MutationObserver(v);
      (e.observe(document.body, { childList: !0, subtree: !0 }),
        window.addEventListener(
          "arise:widgets-ready",
          function () {
            window.__ARISE_MUTATION_BUS__ &&
              (e.disconnect(), window.__ARISE_MUTATION_BUS__.subscribe(v));
          },
          { once: !0 }
        ));
    }
    (window.addEventListener("storage", function () {
      ((S = null), v());
    }),
      window.addEventListener("focus", v),
      window.addEventListener("popstate", v),
      window.addEventListener("hashchange", v),
      document.addEventListener("visibilitychange", function () {
        document.hidden || v();
      }));
  }
  // Public navigation handle. AriseNavRegistry.go() delegates here so the
  // registry never grows a second navigation mechanism; this is the same
  // function the palette's own results use.
  window.ArisePalette = {
    version: "2.0.0",
    go: function (id, options) {
      if (typeof id !== "string" || !id) return false;
      p(id, options || {});
      return true;
    },
    open: N,
    close: g,
    isOpen: _
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", ne) : ne();
})();
