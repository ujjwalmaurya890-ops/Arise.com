/* ============================================================================
   ARISE · Navigation Registry 1.0
   ----------------------------------------------------------------------------
   One shared source of truth for every navigable destination in the workspace.

   Before this module the destination list was duplicated in at least three
   places: the React shell's sidebar array, the command palette's module list,
   and the go-to chord map. Each copy drifted independently, so a widget could
   be reachable from one surface and missing from another. The registry is the
   single list; the sidebar, the palette and the breadcrumbs all read from it.

   A destination is plain data, so a widget can register itself at load time
   without touching the global navigation system:

     window.AriseNavRegistry.register({
       id: "my-widget",            // unique, stable
       label: "My Widget",         // accessible name
       description: "What it does",
       category: "Tools",          // grouping used by the sidebar / palette
       icon: "rocket",             // an AriseIcons name
       route: "my-widget",         // destination key (the shell's section id)
       keywords: ["widget", "mine"],
       visible: true,
       shortcut: "G M"             // display hint only; never a second chord engine
     });

   `route` intentionally matches the shell's internal section key rather than a
   URL: ARISE is a single-page shell with no URL router, so introducing one here
   would duplicate routing. The registry stays router-agnostic and `go()` hands
   the destination to whatever navigation owner is live (the shell's own nav
   button, or the command palette).

   Search is dependency-free and ranked: exact label > label prefix > label
   substring > exact keyword/alias > keyword substring > description/category >
   fuzzy subsequence. Case and whitespace are normalised, so "  dsa  " and
   "DSA" behave identically.
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseNavRegistry) return;

  var VERSION = "1.0.0";
  var MAX_LABEL = 80;
  var entries = new Map();
  var listeners = [];
  var seq = 0;

  /* The canonical destination list. It mirrors the shell's primary sidebar
     (Main / Practice / Academics / Career / Tools / Insights / System) so the
     registry never invents a section the workspace does not have. */
  var SEED = [
    {
      id: "dashboard",
      label: "Dashboard",
      description: "Overview, readiness rings, streaks, and daily tasks",
      category: "Main",
      icon: "home",
      keywords: ["home", "overview", "start", "today", "summary"]
    },
    {
      id: "learning",
      label: "Learning & Focus",
      description: "Pomodoro timer, career command center, smart learning path, wellness",
      category: "Main",
      icon: "clock",
      keywords: ["focus", "pomodoro", "timer", "study", "burnout", "water", "coach"]
    },
    {
      id: "exam-tracker",
      label: "Exam Tracker",
      description: "Exam schedules, syllabus confidence, D-day countdown, and analytics",
      category: "Main",
      icon: "clipboard",
      keywords: ["exam", "midterm", "endsem", "countdown", "d-day", "schedule"]
    },
    {
      id: "dsa",
      label: "DSA Tracker",
      description: "Problem bank, pattern playbook, mock OA, and interview sheets",
      category: "Practice",
      icon: "brain",
      keywords: [
        "dsa",
        "data structures",
        "algorithms",
        "leetcode",
        "problems",
        "sheets",
        "blind75"
      ]
    },
    {
      id: "dev",
      label: "Development",
      description: "Engineering roadmap, mastery radar, and portfolio readiness",
      category: "Practice",
      icon: "code",
      keywords: ["development", "dev", "mastery", "roadmap", "portfolio", "projects"]
    },
    {
      id: "cp",
      label: "Competitive Programming",
      description: "LeetCode, Codeforces, CodeChef & GFG sync + rating analytics",
      category: "Practice",
      icon: "trophy",
      keywords: ["cp", "competitive", "codeforces", "codechef", "gfg", "rating", "contest"]
    },
    {
      id: "projects",
      label: "Projects",
      description: "Portfolio project pipeline, milestones, and proof-of-work",
      category: "Practice",
      icon: "rocket",
      keywords: ["projects", "portfolio", "milestones", "hackathon", "proof"]
    },
    {
      id: "cgpa",
      label: "CGPA Tracker",
      description: "Semester SGPA/CGPA calculator, grade targets, and projections",
      category: "Academics",
      icon: "graduation",
      keywords: ["cgpa", "sgpa", "grades", "semester", "credits", "pointer"]
    },
    {
      id: "attendance-skills",
      label: "Attendance & Skills",
      description: "Subject attendance safety simulator and skill growth timeline",
      category: "Academics",
      icon: "calendar",
      keywords: ["attendance", "skills", "subjects", "classes", "timeline", "shortage"]
    },
    {
      id: "cse-syllabus",
      label: "CSE Syllabus",
      description: "BTech CSE semester subjects, unit mastery, and readiness score",
      category: "Academics",
      icon: "book",
      keywords: ["syllabus", "cse", "subjects", "units", "readiness", "semester"]
    },
    {
      id: "placement-tracker",
      label: "Placement Tracker",
      description: "Application CRM, CTC analyzer, interview rounds, and upsolves",
      category: "Career",
      icon: "briefcase",
      keywords: ["placement", "job", "application", "ctc", "interview", "offer", "crm"]
    },
    {
      id: "hackathon-tracker",
      label: "Hackathon Tracker",
      description: "Hackathon pipeline, team directory, budgets, and prize wall",
      category: "Career",
      icon: "bolt",
      keywords: ["hackathon", "pipeline", "team", "prize", "budget", "event"]
    },
    {
      id: "certificates",
      label: "Certificates",
      description: "Credential vault, verification links, and skill mapping",
      category: "Career",
      icon: "medal",
      keywords: ["certificates", "credentials", "badges", "verification", "courses"]
    },
    {
      id: "social-media",
      label: "Social Media",
      description: "Developer presence, LinkedIn/GitHub consistency, and content log",
      category: "Career",
      icon: "globe",
      keywords: ["social", "linkedin", "github", "brand", "content", "presence"]
    },
    {
      id: "notes",
      label: "Notes & Wiki",
      description: "Markdown workspace notes and structured engineering wiki",
      category: "Tools",
      icon: "pencil",
      keywords: ["notes", "wiki", "markdown", "pages", "folders", "knowledge"]
    },
    {
      id: "expenses",
      label: "Expenses",
      description: "Student budget, category analytics, and weekly spend caps",
      category: "Tools",
      icon: "card",
      keywords: ["expenses", "budget", "spending", "money", "finance", "caps"]
    },
    {
      id: "resources",
      label: "Resources",
      description: "Curated CS learning links, references, and local files",
      category: "Tools",
      icon: "folders",
      keywords: ["resources", "links", "files", "local", "reading", "bookmarks"]
    },
    {
      id: "analytics",
      label: "Analytics",
      description: "Weekly AI reports, session correlations, and study insights",
      category: "Insights",
      icon: "chart",
      keywords: ["analytics", "reports", "insights", "stats", "correlation", "weekly"]
    },
    {
      id: "achievements",
      label: "Achievements",
      description: "Unlocked milestones, XP progression, and consistency badges",
      category: "Insights",
      icon: "star",
      keywords: ["achievements", "xp", "badges", "milestones", "levels", "rewards"]
    },
    {
      id: "settings",
      label: "Settings & Backup",
      description: "Themes, Data Health Center, Backup Center, and preferences",
      category: "System",
      icon: "settings",
      keywords: ["settings", "backup", "theme", "data", "health", "preferences", "sync"]
    }
  ];

  function warn() {
    try {
      if (window.console && console.warn) console.warn.apply(console, arguments);
    } catch {}
  }

  function normalizeText(value) {
    return String(value == null ? "" : value)
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function toStringArray(value) {
    if (!Array.isArray(value)) return [];
    var out = [];
    for (var i = 0; i < value.length; i++) {
      var item = value[i];
      if (typeof item === "string") {
        var trimmed = item.trim();
        if (trimmed && out.indexOf(trimmed) === -1) out.push(trimmed);
      }
    }
    return out;
  }

  /* Validate and normalize a destination. Returns null for an unusable entry
     rather than throwing: a widget registering bad metadata must not break the
     whole navigation surface. */
  function normalize(raw) {
    if (!raw || typeof raw !== "object") return null;
    var id = typeof raw.id === "string" ? raw.id.trim() : "";
    if (!id) return null;
    var label = typeof raw.label === "string" ? raw.label.trim() : "";
    if (!label) return null;
    var category =
      typeof raw.category === "string" && raw.category.trim() ? raw.category.trim() : "General";
    var route = typeof raw.route === "string" && raw.route.trim() ? raw.route.trim() : id;
    var parent = typeof raw.parent === "string" && raw.parent.trim() ? raw.parent.trim() : null;
    var entry = {
      id: id,
      label: label.slice(0, MAX_LABEL),
      description: typeof raw.description === "string" ? raw.description.trim().slice(0, 240) : "",
      category: category,
      icon: typeof raw.icon === "string" && raw.icon.trim() ? raw.icon.trim() : "dot",
      route: route,
      keywords: toStringArray(raw.keywords),
      aliases: toStringArray(raw.aliases),
      parent: parent,
      visible: raw.visible !== false,
      nav: raw.nav !== false,
      type: raw.type === "section" ? "section" : "page",
      shortcut: typeof raw.shortcut === "string" ? raw.shortcut : null,
      badge: typeof raw.badge === "string" ? raw.badge : null,
      meta: raw.meta && typeof raw.meta === "object" ? raw.meta : {}
    };
    return entry;
  }

  function emit(reason, payload) {
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i]({ type: reason, payload: payload, at: Date.now() });
      } catch (error) {
        warn("[AriseNavRegistry] listener failed", error);
      }
    }
  }

  function register(raw) {
    var entry = normalize(raw);
    if (!entry) {
      warn("[AriseNavRegistry] ignored an invalid destination", raw);
      return null;
    }
    var existed = entries.has(entry.id);
    entries.set(entry.id, entry);
    seq += 1;
    emit(existed ? "update" : "register", entry);
    return entry;
  }

  function registerMany(list) {
    var added = [];
    if (!Array.isArray(list)) return added;
    for (var i = 0; i < list.length; i++) {
      var entry = register(list[i]);
      if (entry) added.push(entry);
    }
    return added;
  }

  function unregister(id) {
    var key = typeof id === "string" ? id : "";
    if (!entries.has(key)) return false;
    var entry = entries.get(key);
    entries.delete(key);
    seq += 1;
    emit("unregister", entry);
    return true;
  }

  function get(id) {
    return entries.get(typeof id === "string" ? id : "") || null;
  }

  function has(id) {
    return entries.has(typeof id === "string" ? id : "");
  }

  function all(options) {
    options = options || {};
    var out = [];
    entries.forEach(function (entry) {
      if (options.visibleOnly && entry.visible === false) return;
      if (options.navOnly && entry.nav === false) return;
      if (options.category && entry.category !== options.category) return;
      out.push(entry);
    });
    out.sort(function (a, b) {
      if (a.category !== b.category) return a.category < b.category ? -1 : 1;
      return a.label < b.label ? -1 : a.label > b.label ? 1 : 0;
    });
    return out;
  }

  function categories() {
    var seen = {};
    var out = [];
    entries.forEach(function (entry) {
      if (!seen[entry.category]) {
        seen[entry.category] = true;
        out.push(entry.category);
      }
    });
    return out;
  }

  function byCategory(category) {
    return all({ category: category });
  }

  function children(id) {
    var out = [];
    entries.forEach(function (entry) {
      if (entry.parent === id && entry.visible !== false) out.push(entry);
    });
    out.sort(function (a, b) {
      return a.label < b.label ? -1 : a.label > b.label ? 1 : 0;
    });
    return out;
  }

  /* Subsequence fuzzy score in the range 0..1, rewarding consecutive runs.
     Returns 0 when the query is not a subsequence of the text. */
  function fuzzyScore(text, query) {
    var t = normalizeText(text);
    var q = normalizeText(query);
    if (!q) return 0;
    var ti = 0;
    var score = 0;
    var consecutive = 0;
    var matched = 0;
    for (var qi = 0; qi < q.length; qi++) {
      var ch = q.charAt(qi);
      if (ch === " ") continue;
      var found = -1;
      for (var i = ti; i < t.length; i++) {
        if (t.charAt(i) === ch) {
          found = i;
          break;
        }
      }
      if (found === -1) return 0;
      consecutive = found === ti ? consecutive + 1 : 0;
      score += 1 + consecutive * 0.6;
      matched += 1;
      ti = found + 1;
    }
    if (!matched) return 0;
    return score / (q.replace(/ /g, "").length || 1);
  }

  /* Ranked, case-insensitive search across label, keywords, aliases,
     description and category. */
  function search(query, options) {
    options = options || {};
    var limit = options.limit > 0 ? Math.floor(options.limit) : 12;
    var q = normalizeText(query);
    var results = [];
    if (!q) {
      return all({ visibleOnly: true, navOnly: !!options.navOnly })
        .slice(0, limit)
        .map(function (entry) {
          return { entry: entry, score: 0, matched: "all" };
        });
    }
    entries.forEach(function (entry) {
      if (entry.visible === false) return;
      if (options.navOnly && entry.nav === false) return;
      var label = normalizeText(entry.label);
      var score = 0;
      var matched = "";
      if (label === q) {
        score = 1000;
        matched = "label";
      } else if (label.indexOf(q) === 0) {
        score = 800;
        matched = "label";
      } else if (label.indexOf(q) !== -1) {
        score = 600 + Math.max(0, 24 - label.indexOf(q));
        matched = "label";
      }
      var keywordExact = false;
      var keywordPartial = false;
      var secondary = entry.keywords.concat(entry.aliases);
      for (var i = 0; i < secondary.length; i++) {
        var key = normalizeText(secondary[i]);
        if (key === q) keywordExact = true;
        else if (key.indexOf(q) !== -1) keywordPartial = true;
      }
      if (keywordExact) {
        score = Math.max(score, 500);
        matched = matched || "keyword";
      } else if (keywordPartial) {
        score = Math.max(score, 420);
        matched = matched || "keyword";
      }
      var description = normalizeText(entry.description);
      if (description && description.indexOf(q) !== -1) {
        score = Math.max(score, 300);
        matched = matched || "description";
      }
      var category = normalizeText(entry.category);
      if (category && category.indexOf(q) !== -1) {
        score = Math.max(score, 240);
        matched = matched || "category";
      }
      var fuzzy = fuzzyScore(entry.label, q);
      if (fuzzy > 0) {
        score = Math.max(score, Math.round(140 * fuzzy));
        matched = matched || "fuzzy";
      }
      if (score > 0) results.push({ entry: entry, score: score, matched: matched });
    });
    results.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.entry.label < b.entry.label ? -1 : a.entry.label > b.entry.label ? 1 : 0;
    });
    return results.slice(0, limit);
  }

  /* Resolve an unknown destination to the closest visible registry entry, or
     null. Used to keep a stale stored destination from becoming a dead link. */
  function resolve(id) {
    var key = typeof id === "string" ? id.trim() : "";
    if (!key) return null;
    if (entries.has(key)) return entries.get(key);
    var lower = key.toLowerCase();
    var fallback = null;
    entries.forEach(function (entry) {
      if (fallback) return;
      if (entry.id.toLowerCase() === lower || normalizeText(entry.label) === lower) {
        fallback = entry;
      }
    });
    return fallback;
  }

  /* Hand a destination to the live navigation owner. The shell owns routing, so
     this never changes the URL itself; it activates the shell's own nav control
     when one exists, and falls back to a click on a matching nav button. */
  function go(id, options) {
    options = options || {};
    var entry = resolve(id);
    if (!entry) {
      warn("[AriseNavRegistry] cannot navigate to unknown destination", id);
      return false;
    }
    var handled = false;
    try {
      if (window.ArisePalette && typeof window.ArisePalette.go === "function") {
        handled = !!window.ArisePalette.go(entry.id, options);
      }
    } catch (error) {
      warn("[AriseNavRegistry] palette navigation failed", error);
    }
    if (!handled) {
      var root =
        document.getElementById("arise-desktop-nav") ||
        document.getElementById("arise-mobile-nav") ||
        document;
      var buttons = root.querySelectorAll("button.nav-item, button[data-arise-nav]");
      for (var i = 0; i < buttons.length; i++) {
        var button = buttons[i];
        var attr = button.getAttribute("data-arise-nav");
        if (attr === entry.id) {
          button.click();
          handled = true;
          break;
        }
        if (!attr) {
          var name = (
            button.getAttribute("title") ||
            button.getAttribute("aria-label") ||
            button.textContent ||
            ""
          )
            .replace(/\s+/g, " ")
            .trim();
          if (name === entry.label || name.indexOf(entry.label) !== -1) {
            button.click();
            handled = true;
            break;
          }
        }
      }
    }
    if (!handled) {
      try {
        document.dispatchEvent(
          new CustomEvent("arise:nav-go", {
            detail: { id: entry.id, route: entry.route, options: options }
          })
        );
        handled = true;
      } catch (error) {
        warn("[AriseNavRegistry] navigation event failed", error);
      }
    }
    if (handled) {
      try {
        if (window.AriseNavState && typeof window.AriseNavState.setActive === "function") {
          window.AriseNavState.setActive(entry.id, { source: "registry" });
        }
      } catch (error) {
        warn("[AriseNavRegistry] state update failed", error);
      }
      emit("go", entry);
    }
    return handled;
  }

  function onChange(listener) {
    if (typeof listener !== "function") return function () {};
    listeners.push(listener);
    return function () {
      var index = listeners.indexOf(listener);
      if (index !== -1) listeners.splice(index, 1);
    };
  }

  function seed() {
    registerMany(SEED);
  }

  seed();

  window.AriseNavRegistry = {
    version: VERSION,
    register: register,
    registerMany: registerMany,
    unregister: unregister,
    get: get,
    has: has,
    all: all,
    categories: categories,
    byCategory: byCategory,
    children: children,
    search: search,
    resolve: resolve,
    go: go,
    onChange: onChange,
    seed: seed,
    fuzzyScore: fuzzyScore,
    get size() {
      return entries.size;
    }
  };
})();
