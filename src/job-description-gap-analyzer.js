/* ==========================================================================
   Job-Description Gap Analyzer (src/job-description-gap-analyzer.js)
   --------------------------------------------------------------------------
   Paste a real job description and compare it with evidence Arise already
   holds: project tech stacks, the skills timeline, development mastery,
   internships, certificates and DSA history. The result is a weighted match,
   an honest evidence breakdown and a focused seven-day preparation plan.

   It composes the existing placement engine
   (window.__ARISE_PLACEMENT_ENGINE__.computeJDMatch) rather than maintaining
   a second skill taxonomy. That engine reads the live trackers; this module
   adds the skills timeline, internship, certificate and DSA evidence it does
   not see, then persists only the user's analysis/plan state.

   Owned store (the only store this module writes):

     arise-jd-gap-analyzer-v1 (schemaVersion 1)
       settings: target role and weekly study budget
       draft:    the last pasted job description
       analyses: bounded history of analyses and their checkable plans

   Public API (window.AriseJobGap)
   --------------------------------
     settings() / saveSettings(patch)
     draft() / saveDraft(text)
     analyze({ jd, role, now })    -> { ok, analysis } | { ok: false, error }
     current() / history()
     loadAnalysis(id) / deleteAnalysis(id)
     toggleTask(taskId)            -> { ok, analysis }
     clear()
     planText(analysis) / copyPlan(analysis)
     open() / close() / mount() / unmount() / refresh()
     storageKey
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseJobGap) return;

  var STORE_KEY = "arise-jd-gap-analyzer-v1";
  var SCHEMA_VERSION = 1;
  var ROOT_ID = "jdg-root";
  var MAX_JD = 12000;
  var MAX_ANALYSES = 6;
  var MAX_TASKS = 7;

  var DEFAULT_SETTINGS = {
    targetRole: "",
    weeklyHours: 6
  };

  var SKILL_ACTIONS = {
    React:
      "Build a small React feature with state, tests and a README section, then link it from your strongest project.",
    "Next.js":
      "Ship one Next.js route with data loading and document the rendering choice in the README.",
    JavaScript:
      "Implement one non-trivial feature in vanilla JavaScript and explain the data flow in a short README note.",
    TypeScript:
      "Convert one module of your main project to TypeScript with real interfaces and strict checks.",
    "Node.js":
      "Build a small Node.js API with validation, error handling and a documented endpoint table.",
    Express: "Add a production-style Express route: validation, status codes, logging and tests.",
    Python: "Write a small Python tool or API with tests and a README that shows how to run it.",
    Java: "Implement one Java module with tests and a short design note in the repository.",
    SQL: "Model one real schema, write five non-trivial queries and save them in a project README.",
    PostgreSQL: "Move one project's persistence to PostgreSQL and document the schema and indexes.",
    MongoDB: "Model one project's data in MongoDB with indexes and document the trade-offs.",
    Docker:
      "Containerize your strongest API with a Dockerfile and docker-compose, then document the run steps.",
    AWS: "Deploy one project to AWS and write a short architecture note with the services used.",
    "REST API":
      "Harden one API: correct status codes, input validation, tests and an endpoint table.",
    GraphQL: "Add one GraphQL endpoint to an existing project and document when it beats REST.",
    "System Design":
      "Design one classic system end-to-end: requirements, data model, APIs, scaling and trade-offs.",
    DSA: "Solve five problems from your weakest topic and record the pattern, not just the answer.",
    "CI/CD": "Add a GitHub Actions workflow that runs tests on every push to your main project.",
    Testing: "Add ten meaningful tests to your main project and record what they protect against.",
    Git: "Clean up one repository: meaningful commits, a .gitignore and a README with setup steps.",
    "HTML/CSS":
      "Rebuild one page with semantic HTML and responsive CSS, then test it at mobile width.",
    Firebase: "Add one Firebase-backed feature with security rules and document the data model.",
    Linux:
      "Write a short runbook for deploying your project on a Linux VM, including logs and restarts.",
    Microservices: "Split one bounded feature into a small service and document the API contract."
  };

  function clean(value, limit) {
    var text = String(value == null ? "" : value)
      .replace(/\u0000/g, "")
      .trim();
    return limit && text.length > limit ? text.slice(0, limit) : text;
  }

  function oneLine(value, limit) {
    return clean(String(value == null ? "" : value).replace(/\s+/g, " "), limit);
  }

  function list(value) {
    return Array.isArray(value) ? value : [];
  }

  function object(value) {
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function safeGet(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function asDate(value) {
    if (value instanceof Date && !isNaN(value.getTime())) return new Date(value.getTime());
    var date = new Date(value == null ? Date.now() : value);
    return isNaN(date.getTime()) ? new Date() : date;
  }

  function unique(values) {
    var seen = Object.create(null);
    var out = [];
    list(values).forEach(function (value) {
      var text = oneLine(value, 120);
      var key = text.toLowerCase();
      if (!text || seen[key]) return;
      seen[key] = true;
      out.push(text);
    });
    return out;
  }

  function hash(value) {
    var text = String(value || "");
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h.toString(36);
  }

  function clampScore(value) {
    var number = Number(value);
    if (!isFinite(number)) return 0;
    return Math.max(0, Math.min(1, number));
  }

  function normalizeSettings(raw) {
    var source = object(raw);
    var hours = Number(source.weeklyHours);
    return {
      targetRole: oneLine(source.targetRole, 120),
      weeklyHours:
        isFinite(hours) && hours >= 1 && hours <= 40
          ? Math.round(hours)
          : DEFAULT_SETTINGS.weeklyHours
    };
  }

  function normalizeTask(raw) {
    var source = object(raw);
    var title = oneLine(source.title, 180);
    if (!title) return null;
    return {
      id: clean(source.id, 80) || "task_" + hash(title),
      day: Math.max(1, Math.min(7, Number(source.day) || 1)),
      title: title,
      detail: clean(source.detail, 600),
      minutes: Math.max(10, Math.min(180, Number(source.minutes) || 45)),
      kind: oneLine(source.kind, 30) || "practice",
      skill: oneLine(source.skill, 80),
      done: source.done === true
    };
  }

  function normalizeSkill(raw) {
    var source = object(raw);
    var name = oneLine(source.name, 80);
    if (!name) return null;
    var score = clampScore(source.score);
    var level =
      source.level === "strong" || source.level === "partial" || source.level === "missing"
        ? source.level
        : score >= 0.75
          ? "strong"
          : score >= 0.4
            ? "partial"
            : "missing";
    return {
      name: name,
      required: source.required !== false,
      weight: Math.max(0.1, Math.min(5, Number(source.weight) || 1)),
      score: score,
      level: level,
      evidence: unique(source.evidence).slice(0, 4)
    };
  }

  function normalizeAnalysis(raw) {
    var source = object(raw);
    var id = clean(source.id, 80);
    if (!id) return null;
    var skills = list(source.skills).map(normalizeSkill).filter(Boolean).slice(0, 30);
    var plan = list(source.plan).map(normalizeTask).filter(Boolean).slice(0, MAX_TASKS);
    return {
      id: id,
      createdAt: clean(source.createdAt, 40) || new Date().toISOString(),
      role: oneLine(source.role, 120),
      jdText: clean(source.jdText, MAX_JD),
      jdHash: clean(source.jdHash, 40),
      matchPct:
        source.matchPct == null || !isFinite(Number(source.matchPct))
          ? null
          : Math.max(0, Math.min(100, Math.round(Number(source.matchPct)))),
      required: unique(source.required).slice(0, 30),
      preferred: unique(source.preferred).slice(0, 30),
      skills: skills,
      strong: unique(source.strong).slice(0, 30),
      partial: unique(source.partial).slice(0, 30),
      missing: unique(source.missing).slice(0, 30),
      dsaExpected: source.dsaExpected === true,
      projectsExpected: source.projectsExpected === true,
      experienceSignals: oneLine(source.experienceSignals, 60),
      plan: plan
    };
  }

  function readStore() {
    var raw = safeGet(STORE_KEY, null);
    var source = object(raw);
    var analyses = list(source.analyses)
      .map(normalizeAnalysis)
      .filter(Boolean)
      .slice(0, MAX_ANALYSES);
    var currentId = clean(source.currentId, 80);
    if (
      !analyses.some(function (analysis) {
        return analysis.id === currentId;
      })
    ) {
      currentId = analyses.length ? analyses[0].id : "";
    }
    var draft = object(source.draft);
    return {
      settings: normalizeSettings(source.settings),
      draft: {
        text: clean(draft.text, MAX_JD),
        updatedAt: clean(draft.updatedAt, 40)
      },
      analyses: analyses,
      currentId: currentId
    };
  }

  function writeStore(store) {
    try {
      localStorage.setItem(
        STORE_KEY,
        JSON.stringify({
          __schemaVersion: SCHEMA_VERSION,
          settings: normalizeSettings(store.settings),
          draft: {
            text: clean(store.draft && store.draft.text, MAX_JD),
            updatedAt: clean(store.draft && store.draft.updatedAt, 40)
          },
          analyses: list(store.analyses).slice(0, MAX_ANALYSES),
          currentId: clean(store.currentId, 80),
          updatedAt: new Date().toISOString()
        })
      );
      return { ok: true };
    } catch {
      return { ok: false, error: "Could not save the analysis in this browser." };
    }
  }

  function settings() {
    return readStore().settings;
  }

  function saveSettings(patch) {
    var store = readStore();
    var source = object(patch);
    var current = store.settings;
    store.settings = normalizeSettings({
      targetRole: source.targetRole == null ? current.targetRole : source.targetRole,
      weeklyHours: source.weeklyHours == null ? current.weeklyHours : source.weeklyHours
    });
    var result = writeStore(store);
    return result.ok ? { ok: true, settings: store.settings } : result;
  }

  function draft() {
    return readStore().draft;
  }

  function saveDraft(text) {
    var store = readStore();
    store.draft = { text: clean(text, MAX_JD), updatedAt: new Date().toISOString() };
    var result = writeStore(store);
    return result.ok ? { ok: true, draft: store.draft } : result;
  }

  function current() {
    var store = readStore();
    return (
      store.analyses.find(function (analysis) {
        return analysis.id === store.currentId;
      }) || null
    );
  }

  function history() {
    return readStore().analyses;
  }

  function loadAnalysis(id) {
    var store = readStore();
    var found = store.analyses.find(function (analysis) {
      return analysis.id === id;
    });
    if (!found) return { ok: false, error: "That analysis is no longer saved." };
    store.currentId = found.id;
    var result = writeStore(store);
    return result.ok ? { ok: true, analysis: found } : result;
  }

  function deleteAnalysis(id) {
    var store = readStore();
    store.analyses = store.analyses.filter(function (analysis) {
      return analysis.id !== id;
    });
    if (store.currentId === id) {
      store.currentId = store.analyses.length ? store.analyses[0].id : "";
    }
    var result = writeStore(store);
    return result.ok ? { ok: true } : result;
  }

  function clear() {
    var store = readStore();
    store.draft = { text: "", updatedAt: new Date().toISOString() };
    store.analyses = [];
    store.currentId = "";
    var result = writeStore(store);
    return result.ok ? { ok: true } : result;
  }

  function aliasEntries(engine) {
    var entries = [];
    list(engine && engine.SKILL_DICT).forEach(function (skill) {
      if (!skill || !skill.name) return;
      list(skill.aliases).forEach(function (alias) {
        var text = String(alias || "")
          .toLowerCase()
          .trim();
        if (text) entries.push({ alias: text, name: skill.name });
      });
    });
    return entries;
  }

  function hasAlias(haystack, alias) {
    var escaped = String(alias).replace(/./g, function (ch) {
      return "\\^$.*+?()[]{}|".indexOf(ch) !== -1 ? "\\" + ch : ch;
    });
    return new RegExp("(^|[^a-z0-9+#.])" + escaped + "($|[^a-z0-9+#.])", "i").test(haystack);
  }

  function buildEvidence(context, engine) {
    var map = Object.create(null);

    function add(name, score, source) {
      var label = oneLine(name, 80);
      var key = label.toLowerCase();
      if (!key) return;
      var entry = map[key] || { name: label, score: 0, sources: [] };
      if (score > entry.score) entry.score = score;
      if (source && entry.sources.indexOf(source) === -1 && entry.sources.length < 4) {
        entry.sources.push(source);
      }
      map[key] = entry;
    }

    var coverage = object(context && context.skillCoverage);
    Object.keys(coverage).forEach(function (key) {
      var item = object(coverage[key]);
      var pct = Math.max(0, Math.min(100, Number(item.pct) || 0));
      add(key, pct / 100, oneLine(item.source, 100) || "Placement evidence");
    });

    var skillStore = object(safeGet("arise-skills-timeline-v1", null));
    list(skillStore.skills).forEach(function (skill) {
      if (!skill || !oneLine(skill.name, 80) || skill.status === "goal") return;
      var proficiency = oneLine(skill.proficiency, 30).toLowerCase();
      var score =
        skill.status === "completed"
          ? proficiency === "advanced"
            ? 0.9
            : proficiency === "intermediate"
              ? 0.8
              : 0.65
          : 0.5;
      add(
        skill.name,
        score,
        "Skills Timeline: " +
          (skill.status === "completed" ? "completed" : "current") +
          (proficiency ? " " + proficiency : "")
      );
    });

    var placement = object(safeGet("arise_placement_tracker_v1", null));
    list(placement.internships).forEach(function (internship) {
      if (!internship) return;
      var where = [oneLine(internship.role, 80), oneLine(internship.company, 80)]
        .filter(Boolean)
        .join(" at ");
      unique(
        String(internship.skills || "")
          .split(/[,;]/)
          .map(function (skill) {
            return oneLine(skill, 60);
          })
      ).forEach(function (skill) {
        add(skill, 0.88, "Internship: " + (where || "saved experience"));
      });
    });

    var aliases = aliasEntries(engine);
    function addFromText(text, score, source) {
      var haystack = String(text || "").toLowerCase();
      if (!haystack) return;
      aliases.forEach(function (entry) {
        if (hasAlias(haystack, entry.alias)) add(entry.name, score, source);
      });
    }

    var certificates = object(safeGet("arise_certificates_v1", null));
    var certList = Array.isArray(certificates.certificates)
      ? certificates.certificates
      : list(certificates.entities);
    certList.forEach(function (certificate) {
      if (!certificate || certificate.includeInPortfolio === false) return;
      if (certificate.verificationStatus === "invalid") return;
      var title = oneLine(certificate.title, 120) || "Certificate";
      addFromText(
        [certificate.title, certificate.issuer, list(certificate.tags).join(" ")].join(" "),
        certificate.verificationStatus === "verified" ? 0.8 : 0.6,
        "Certificate: " + title
      );
    });

    var projects = list(safeGet("projects", []));
    projects.forEach(function (project) {
      if (!project || project.archived) return;
      var title = oneLine(project.title, 100) || "Untitled project";
      addFromText(
        [project.title, project.description, project.category, project.resumeBulletText].join(" "),
        0.55,
        "Project: " + title
      );
    });

    var solved = list(safeGet("dsaQuestions", [])).filter(function (question) {
      return question && question.solved === true;
    });
    if (solved.length) {
      add(
        "DSA",
        solved.length >= 30 ? 0.95 : solved.length >= 15 ? 0.85 : solved.length >= 5 ? 0.6 : 0.4,
        "DSA tracker: " + solved.length + " solved"
      );
    }

    return map;
  }

  function actionFor(skill) {
    return (
      SKILL_ACTIONS[skill] ||
      "Create one small, documented " + skill + " proof and link it from your strongest project."
    );
  }

  function buildPlan(data) {
    var tasks = [];
    var skills = list(data.skills);
    var context = object(data.context);
    var dsaIsExpected = data.dsaExpected === true;
    var missing = skills.filter(function (skill) {
      return skill.level === "missing" && !(dsaIsExpected && skill.name === "DSA");
    });
    var partial = skills.filter(function (skill) {
      return skill.level === "partial" && !(dsaIsExpected && skill.name === "DSA");
    });
    var projects = list(safeGet("projects", [])).filter(function (project) {
      return project && !project.archived;
    });
    var projectTitle = projects.length ? oneLine(projects[0].title, 100) : "";

    function add(task) {
      if (tasks.length >= MAX_TASKS) return;
      var entry = {
        id: "task_" + hash((task.skill || "") + "|" + task.title + "|" + tasks.length),
        day: tasks.length + 1,
        title: oneLine(task.title, 180),
        detail: clean(task.detail, 600),
        minutes: Math.max(10, Math.min(180, Number(task.minutes) || 45)),
        kind: oneLine(task.kind, 30) || "practice",
        skill: oneLine(task.skill, 80),
        done: false
      };
      tasks.push(entry);
    }

    missing.slice(0, 3).forEach(function (skill) {
      add({
        title: "Build " + skill.name + " evidence",
        detail: actionFor(skill.name),
        minutes: 60,
        kind: "build",
        skill: skill.name
      });
    });

    partial.slice(0, 2).forEach(function (skill) {
      add({
        title: "Strengthen " + skill.name,
        detail:
          "You have " +
          (skill.evidence.length ? skill.evidence[0].toLowerCase() : "some exposure") +
          ". Turn it into a measurable project result: " +
          actionFor(skill.name),
        minutes: 45,
        kind: "practice",
        skill: skill.name
      });
    });

    if (data.dsaExpected && tasks.length < MAX_TASKS) {
      var next = object(context.nextBestAction);
      var topic = oneLine(next.topic, 80) || "your weakest DSA topic";
      var count = Math.max(3, Math.min(6, Number(next.count) || 5));
      add({
        title: "Practice " + topic + " under interview conditions",
        detail:
          "Solve " +
          count +
          " problems, then explain one solution out loud. Log each solve so the next plan can adapt.",
        minutes: 60,
        kind: "dsa",
        skill: "DSA"
      });
    }

    if (data.projectsExpected && tasks.length < MAX_TASKS) {
      var target = missing.length ? missing[0].name : partial.length ? partial[0].name : "the role";
      add({
        title: "Make a project prove the job description",
        detail: projectTitle
          ? "Add a small " +
            target +
            " feature to “" +
            projectTitle +
            "”, update its README and write one resume bullet with the result."
          : "Ship one small " +
            target +
            " project with a README, tests and a live or recorded demo.",
        minutes: 75,
        kind: "project",
        skill: target
      });
    }

    var hasInternship =
      list(object(safeGet("arise_placement_tracker_v1", null)).internships).length > 0;
    if (
      /experienced/.test(data.experienceSignals || "") &&
      !hasInternship &&
      tasks.length < MAX_TASKS
    ) {
      add({
        title: "Close the experience-signal gap",
        detail:
          "Write one production-style case study: the problem, your decisions, measurable outcome and what you would improve.",
        minutes: 45,
        kind: "evidence",
        skill: ""
      });
    }

    if (!tasks.length) {
      add({
        title: "Rehearse the strongest match",
        detail:
          "Your evidence covers this description. Do one mock interview and one project-defense session, then update your resume bullet.",
        minutes: 30,
        kind: "interview",
        skill: ""
      });
    }

    return tasks;
  }

  function buildAnalysis(jd, role, now, engine, context, base) {
    var evidence = buildEvidence(context, engine);
    var weights = Object.create(null);
    list(engine.SKILL_DICT).forEach(function (skill) {
      if (skill && skill.name)
        weights[String(skill.name).toLowerCase()] = Number(skill.weight) || 1;
    });
    var required = unique(base.required);
    var preferred = unique(base.preferred);
    var names = unique(required.concat(preferred));
    var skills = names.map(function (name) {
      var isRequired = required.indexOf(name) !== -1;
      var baseWeight = weights[name.toLowerCase()] || 1;
      var weight = baseWeight * (isRequired ? 1 : 0.6);
      var found = evidence[name.toLowerCase()];
      var score = found ? clampScore(found.score) : 0;
      return {
        name: name,
        required: isRequired,
        weight: Math.round(weight * 100) / 100,
        score: Math.round(score * 100) / 100,
        level: score >= 0.75 ? "strong" : score >= 0.4 ? "partial" : "missing",
        evidence: found ? found.sources.slice(0, 4) : []
      };
    });
    skills.sort(function (a, b) {
      return (
        Number(b.required) - Number(a.required) ||
        b.weight - a.weight ||
        a.score - b.score ||
        a.name.localeCompare(b.name)
      );
    });
    var totalWeight = skills.reduce(function (sum, skill) {
      return sum + skill.weight;
    }, 0);
    var earned = skills.reduce(function (sum, skill) {
      return sum + skill.weight * skill.score;
    }, 0);
    var matchPct = totalWeight > 0 ? Math.round((earned / totalWeight) * 100) : null;
    var strong = skills
      .filter(function (skill) {
        return skill.level === "strong";
      })
      .map(function (skill) {
        return skill.name;
      });
    var partial = skills
      .filter(function (skill) {
        return skill.level === "partial";
      })
      .map(function (skill) {
        return skill.name;
      });
    var missing = skills
      .filter(function (skill) {
        return skill.level === "missing";
      })
      .map(function (skill) {
        return skill.name;
      });
    var analysis = {
      id: "jd_" + hash(jd.toLowerCase()) + "_" + now.getTime().toString(36),
      createdAt: now.toISOString(),
      role: role,
      jdText: jd,
      jdHash: hash(jd.toLowerCase()),
      matchPct: matchPct,
      required: required,
      preferred: preferred,
      skills: skills,
      strong: strong,
      partial: partial,
      missing: missing,
      dsaExpected: base.dsaExpected === true,
      projectsExpected: base.projectsExpected === true,
      experienceSignals: oneLine(base.experienceSignals, 60),
      plan: []
    };
    analysis.plan = buildPlan({
      skills: skills,
      dsaExpected: analysis.dsaExpected,
      projectsExpected: analysis.projectsExpected,
      experienceSignals: analysis.experienceSignals,
      context: context
    });
    return analysis;
  }

  function analyze(options) {
    var opts = object(options);
    var now = asDate(opts.now);
    var store = readStore();
    var jd = clean(opts.jd != null ? opts.jd : store.draft.text, MAX_JD);
    if (jd.trim().length < 30) {
      return { ok: false, error: "Paste a fuller job description (at least a few lines)." };
    }
    var role = oneLine(opts.role != null ? opts.role : store.settings.targetRole, 120);
    var engine = window.__ARISE_PLACEMENT_ENGINE__;
    if (!engine || typeof engine.computeJDMatch !== "function") {
      return {
        ok: false,
        error: "The placement analysis engine is still loading. Try again in a moment."
      };
    }
    var context;
    var base;
    try {
      context = engine.collectContext(now.getTime());
      base = engine.computeJDMatch(jd, context);
    } catch {
      return { ok: false, error: "Could not read your Arise evidence for this analysis." };
    }
    if (!base) return { ok: false, error: "Could not find any skills in that description." };
    var analysis = buildAnalysis(jd, role, now, engine, context, base);
    store.draft = { text: jd, updatedAt: now.toISOString() };
    store.analyses = [analysis]
      .concat(
        store.analyses.filter(function (item) {
          return item.jdHash !== analysis.jdHash;
        })
      )
      .slice(0, MAX_ANALYSES);
    store.currentId = analysis.id;
    if (role)
      store.settings = normalizeSettings({
        targetRole: role,
        weeklyHours: store.settings.weeklyHours
      });
    var saved = writeStore(store);
    if (!saved.ok) return saved;
    return { ok: true, analysis: analysis };
  }

  function toggleTask(taskId) {
    var store = readStore();
    var analysis = store.analyses.find(function (item) {
      return item.id === store.currentId;
    });
    if (!analysis) return { ok: false, error: "Analyze a job description first." };
    var task = analysis.plan.find(function (item) {
      return item.id === taskId;
    });
    if (!task) return { ok: false, error: "That task is no longer in the plan." };
    task.done = !task.done;
    var result = writeStore(store);
    return result.ok ? { ok: true, analysis: analysis } : result;
  }

  function planText(analysis) {
    var model = analysis && analysis.id ? analysis : current();
    if (!model) return "";
    var lines = [
      "Job match: " +
        (model.matchPct == null ? "—" : model.matchPct + "%") +
        (model.role ? " — " + model.role : ""),
      "Strong: " + (model.strong.join(", ") || "none yet"),
      "Partial: " + (model.partial.join(", ") || "none"),
      "Missing: " + (model.missing.join(", ") || "none"),
      "",
      "Focused preparation plan"
    ];
    model.plan.forEach(function (task) {
      lines.push(
        "Day " +
          task.day +
          ": " +
          task.title +
          " (" +
          task.minutes +
          " min)" +
          (task.done ? " [done]" : "")
      );
      if (task.detail) lines.push("  " + task.detail);
    });
    return lines.join("\n");
  }

  function copyPlan(analysis) {
    var text = planText(analysis);
    if (!text) return Promise.resolve(false);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return Promise.resolve()
        .then(function () {
          return navigator.clipboard.writeText(text);
        })
        .then(function () {
          return true;
        })
        .catch(function () {
          return false;
        });
    }
    return Promise.resolve(false);
  }

  /* ------------------------------------------------------------------ UI -- */

  var host = null;
  var launcher = null;
  var launcherHtmlCache = "";
  var launcherStatus = "";
  var overlay = null;
  var lastFocused = null;
  var scrollLock = null;
  var statusMessage = "";

  function routeIsDashboard() {
    var main = document.getElementById("arise-main");
    var heading = main && main.querySelector("header h1");
    return !!heading && /dashboard/i.test(heading.textContent || "");
  }

  function dashboardStack() {
    var main = document.getElementById("arise-main");
    if (!main) return null;
    var found = main.querySelector(".space-y-6");
    if (found) return found;
    var routeState = main.querySelector(":scope > div.flex-1 > .arise-route-state");
    return routeState ? routeState.firstElementChild : null;
  }

  function runMuted(fn) {
    var bus = window.__ARISE_MUTATION_BUS__;
    if (bus && typeof bus.mute === "function") return bus.mute(fn);
    return fn();
  }

  function scoreTone(score) {
    if (score == null) return "muted";
    if (score >= 70) return "success";
    if (score >= 45) return "warning";
    return "danger";
  }

  function launcherHtml(model) {
    var done = model
      ? model.plan.filter(function (task) {
          return task.done;
        }).length
      : 0;
    var summary = model
      ? [
          model.matchPct == null ? "Match pending" : model.matchPct + "% match",
          model.missing.length + " gap" + (model.missing.length === 1 ? "" : "s"),
          done + "/" + model.plan.length + " plan steps done"
        ].join(" · ")
      : "Paste a job description to compare it with your real evidence";
    return (
      '<div class="jdg-launcher-head"><div>' +
      '<p class="jdg-kicker">Job-Description Gap Analyzer</p>' +
      '<h2 class="jdg-launcher-title" id="jdg-launcher-title">Know the gap before you apply.</h2>' +
      '<p class="jdg-launcher-sub">Compare a pasted job description with your projects, skills, internships, certificates and DSA history. Get a weighted match and a focused seven-day plan.</p>' +
      "</div>" +
      '<span class="jdg-badge" data-tone="' +
      (model ? scoreTone(model.matchPct) : "muted") +
      '">' +
      (model ? esc(model.matchPct == null ? "Analyzed" : model.matchPct + "% match") : "Ready") +
      "</span></div>" +
      '<div class="jdg-launcher-stats"><span>' +
      esc(summary) +
      "</span></div>" +
      '<div class="jdg-launcher-actions">' +
      '<button type="button" class="jdg-btn jdg-btn-primary" data-jdg-open>' +
      (model ? "Open analysis" : "Analyze a job description") +
      "</button>" +
      (model ? '<button type="button" class="jdg-btn" data-jdg-copy>Copy plan</button>' : "") +
      "</div>" +
      '<p class="jdg-status" role="status" aria-live="polite">' +
      esc(launcherStatus) +
      "</p>"
    );
  }

  function renderLauncher() {
    if (!launcher || !launcher.isConnected) return;
    var html = launcherHtml(current());
    if (html === launcherHtmlCache && launcher.firstChild) return;
    launcherHtmlCache = html;
    runMuted(function () {
      launcher.innerHTML = html;
    });
  }

  function removeLauncher() {
    if (launcher) {
      launcher.removeEventListener("click", onLauncherClick);
      if (launcher.parentNode) launcher.parentNode.removeChild(launcher);
    }
    launcher = null;
    launcherHtmlCache = "";
  }

  function ensureLauncher() {
    if (!routeIsDashboard()) {
      removeLauncher();
      return null;
    }
    var stack = dashboardStack();
    if (!stack) return null;
    if (!launcher || !launcher.isConnected) {
      launcher = document.createElement("section");
      launcher.id = "jdg-launcher";
      launcher.className = "glass-card rounded-2xl p-5 jdg-launcher-card";
      launcher.setAttribute("aria-labelledby", "jdg-launcher-title");
      launcher.addEventListener("click", onLauncherClick);
      launcherHtmlCache = "";
    }
    if (launcher.parentElement !== stack) {
      runMuted(function () {
        stack.appendChild(launcher);
      });
    }
    renderLauncher();
    return launcher;
  }

  function setLauncherStatus(message) {
    launcherStatus = message || "";
    if (!launcher) return;
    var status = launcher.querySelector(".jdg-status");
    if (status) status.textContent = launcherStatus;
  }

  function onLauncherClick(event) {
    var target = event.target;
    if (target.closest && target.closest("[data-jdg-open]")) {
      openBuilder();
      return;
    }
    if (target.closest && target.closest("[data-jdg-copy]")) {
      copyPlan().then(function (copied) {
        setLauncherStatus(copied ? "Plan copied." : "Could not copy the plan.");
      });
    }
  }

  function lockPageScroll() {
    if (scrollLock) return;
    scrollLock = {
      body: document.body.style.overflow,
      root: document.documentElement.style.overflow
    };
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
  }

  function unlockPageScroll() {
    if (!scrollLock) return;
    document.body.style.overflow = scrollLock.body;
    document.documentElement.style.overflow = scrollLock.root;
    scrollLock = null;
  }

  function openBuilder() {
    if (overlay && overlay.isConnected) {
      var existing = overlay.querySelector("[data-jdg-close]");
      if (existing) existing.focus();
      return true;
    }
    lastFocused = document.activeElement;
    overlay = document.createElement("div");
    overlay.className = "jdg-overlay";
    overlay.setAttribute("data-jdg-overlay", "");
    overlay.innerHTML =
      '<div class="jdg-dialog" role="dialog" aria-modal="true" aria-labelledby="jdg-dialog-title">' +
      '<div class="jdg-dialog-bar"><div><p class="jdg-kicker">Job-Description Gap Analyzer</p>' +
      '<h2 id="jdg-dialog-title">Compare the role with your evidence</h2></div>' +
      '<button type="button" class="jdg-btn" data-jdg-close>Close</button></div>' +
      '<div id="' +
      ROOT_ID +
      '"></div></div>';
    overlay.addEventListener("click", onOverlayClick);
    overlay.addEventListener("keydown", onOverlayKeydown);
    document.addEventListener("keydown", onDocumentKeydown);
    document.body.appendChild(overlay);
    lockPageScroll();
    ensureHost();
    render();
    var close = overlay.querySelector("[data-jdg-close]");
    if (close) close.focus();
    return true;
  }

  function closeBuilder() {
    if (!overlay) return false;
    if (host) {
      var textarea = host.querySelector('textarea[name="jd"]');
      if (textarea) saveDraft(textarea.value);
    }
    detachHost();
    overlay.removeEventListener("click", onOverlayClick);
    overlay.removeEventListener("keydown", onOverlayKeydown);
    document.removeEventListener("keydown", onDocumentKeydown);
    if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null;
    unlockPageScroll();
    if (lastFocused && typeof lastFocused.focus === "function") {
      try {
        lastFocused.focus();
      } catch {}
    }
    lastFocused = null;
    renderLauncher();
    return true;
  }

  function onOverlayClick(event) {
    var target = event.target;
    if (target === overlay) {
      closeBuilder();
      return;
    }
    if (target.closest && target.closest("[data-jdg-close]")) closeBuilder();
  }

  function onDocumentKeydown(event) {
    if (!overlay || !overlay.isConnected) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeBuilder();
    }
  }

  function onOverlayKeydown(event) {
    if (event.key !== "Tab" || !overlay) return;
    var dialog = overlay.querySelector('[role="dialog"]');
    if (!dialog) return;
    var focusable = Array.prototype.slice.call(
      dialog.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function ensureHost() {
    var root = document.getElementById(ROOT_ID);
    if (!root) {
      host = null;
      return null;
    }
    if (host !== root) {
      host = root;
      host.addEventListener("click", onClick);
      host.addEventListener("submit", onSubmit);
      host.addEventListener("change", onChange);
    }
    return host;
  }

  function detachHost() {
    if (host) {
      host.removeEventListener("click", onClick);
      host.removeEventListener("submit", onSubmit);
      host.removeEventListener("change", onChange);
    }
    host = null;
  }

  function scoreHtml(model) {
    var tone = scoreTone(model.matchPct);
    return (
      '<div class="jdg-score" data-tone="' +
      tone +
      '">' +
      '<div class="jdg-score-top"><div><span class="jdg-score-value">' +
      (model.matchPct == null ? "—" : model.matchPct + "%") +
      '</span><span class="jdg-score-label">weighted evidence match</span></div>' +
      '<span class="jdg-badge" data-tone="' +
      tone +
      '">' +
      (model.matchPct == null
        ? "No skills found"
        : model.matchPct >= 70
          ? "Strong match"
          : model.matchPct >= 45
            ? "Workable gap"
            : "Large gap") +
      "</span></div>" +
      '<div class="jdg-meter" role="img" aria-label="Match ' +
      (model.matchPct == null ? "unknown" : model.matchPct + " percent") +
      '"><span style="width:' +
      (model.matchPct == null ? 0 : model.matchPct) +
      '%" data-tone="' +
      tone +
      '"></span></div>' +
      '<div class="jdg-score-meta">' +
      "<span>" +
      model.strong.length +
      " strong</span><span>" +
      model.partial.length +
      " partial</span><span>" +
      model.missing.length +
      " missing</span>" +
      (model.dsaExpected ? "<span>DSA tested</span>" : "") +
      (model.projectsExpected ? "<span>Projects expected</span>" : "") +
      (model.experienceSignals ? "<span>" + esc(model.experienceSignals) + "</span>" : "") +
      "</div></div>"
    );
  }

  function skillsHtml(model) {
    if (!model.skills.length) {
      return '<p class="jdg-empty">No known skills were found in this description. Paste the full requirements section for a better comparison.</p>';
    }
    return (
      '<div class="jdg-skill-list">' +
      model.skills
        .map(function (skill) {
          return (
            '<div class="jdg-skill" data-level="' +
            skill.level +
            '">' +
            '<div class="jdg-skill-main"><div class="jdg-skill-name">' +
            esc(skill.name) +
            '<span class="jdg-chip" data-required="' +
            skill.required +
            '">' +
            (skill.required ? "required" : "preferred") +
            "</span></div>" +
            '<div class="jdg-skill-evidence">' +
            (skill.evidence.length ? esc(skill.evidence.join(" · ")) : "No Arise evidence yet") +
            "</div></div>" +
            '<span class="jdg-level" data-level="' +
            skill.level +
            '">' +
            skill.level +
            "</span></div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function planHtml(model) {
    if (!model.plan.length) return '<p class="jdg-empty">No plan generated yet.</p>';
    return (
      '<ol class="jdg-plan">' +
      model.plan
        .map(function (task) {
          return (
            '<li class="jdg-task' +
            (task.done ? " jdg-task-done" : "") +
            '">' +
            '<label class="jdg-task-check"><input type="checkbox" data-jdg-task="' +
            esc(task.id) +
            '"' +
            (task.done ? " checked" : "") +
            '><span class="jdg-task-day">Day ' +
            task.day +
            "</span></label>" +
            '<div class="jdg-task-body"><div class="jdg-task-title">' +
            esc(task.title) +
            "</div>" +
            (task.detail ? '<p class="jdg-task-detail">' + esc(task.detail) + "</p>" : "") +
            '<span class="jdg-task-meta">' +
            task.minutes +
            " min · " +
            esc(task.kind) +
            "</span></div></li>"
          );
        })
        .join("") +
      "</ol>"
    );
  }

  function historyHtml(store) {
    if (store.analyses.length < 2) return "";
    return (
      '<section class="jdg-card"><div class="jdg-card-head"><h3>Recent analyses</h3></div>' +
      '<div class="jdg-history">' +
      store.analyses
        .map(function (analysis) {
          return (
            '<button type="button" class="jdg-history-item' +
            (analysis.id === store.currentId ? " jdg-history-active" : "") +
            '" data-jdg-load="' +
            esc(analysis.id) +
            '">' +
            "<span>" +
            esc(analysis.role || "Untitled role") +
            "</span>" +
            "<span>" +
            (analysis.matchPct == null ? "—" : analysis.matchPct + "%") +
            "</span></button>"
          );
        })
        .join("") +
      "</div></section>"
    );
  }

  function panelHtml() {
    var store = readStore();
    var model = store.analyses.find(function (analysis) {
      return analysis.id === store.currentId;
    });
    var draftText = store.draft.text || (model ? model.jdText : "");
    return (
      '<div class="jdg-shell">' +
      '<div class="jdg-intro"><div><p class="jdg-kicker">Evidence before applications</p>' +
      '<h2 class="jdg-title">See what the job asks — and what to do next.</h2>' +
      '<p class="jdg-sub">Skills are extracted from the job description, then checked against your real projects, skills timeline, development mastery, internships, certificates and DSA history. Missing means "no evidence in Arise yet", not "you cannot do it".</p></div></div>' +
      '<div class="jdg-layout">' +
      '<div class="jdg-main">' +
      '<form id="jdg-form" class="jdg-form">' +
      '<div class="jdg-form-row"><label>Target role (optional)<input type="text" name="role" maxlength="120" value="' +
      esc(store.settings.targetRole) +
      '" placeholder="e.g. Frontend Engineer"></label>' +
      '<label class="jdg-jd-label">Job description<textarea name="jd" rows="7" maxlength="' +
      MAX_JD +
      '" placeholder="Paste the full job description, including required and preferred skills…">' +
      esc(draftText) +
      "</textarea></label></div>" +
      '<div class="jdg-form-actions"><button type="submit" class="jdg-btn jdg-btn-primary">Analyze match</button>' +
      '<button type="button" class="jdg-btn" data-jdg-action="clear">Clear</button>' +
      (model
        ? '<button type="button" class="jdg-btn" data-jdg-action="copy">Copy plan</button>'
        : "") +
      "</div></form>" +
      (model
        ? scoreHtml(model) +
          '<section class="jdg-card"><div class="jdg-card-head"><h3>Skill evidence</h3><span>required skills weigh more</span></div>' +
          skillsHtml(model) +
          "</section>" +
          '<section class="jdg-card"><div class="jdg-card-head"><h3>Focused preparation plan</h3><span>' +
          model.plan.filter(function (task) {
            return task.done;
          }).length +
          "/" +
          model.plan.length +
          " done</span></div>" +
          planHtml(model) +
          "</section>"
        : '<div class="jdg-empty-state"><h3>Paste a job description to begin</h3><p>The analyzer will show which requirements are backed by evidence, which are partial, and the highest-value next steps.</p></div>') +
      "</div>" +
      '<aside class="jdg-side" aria-label="Analysis details">' +
      '<section class="jdg-card"><h3>How the match is calculated</h3><p class="jdg-muted">Required skills use their full weight; preferred skills use 60%. Strong evidence earns full credit, partial evidence half credit, and missing evidence none. Development mastery, project progress, completed skills, internships and verified certificates all count.</p>' +
      '<p class="jdg-muted">This is a preparation signal, not a hiring prediction. A gap is an invitation to build evidence, not a verdict.</p></section>' +
      historyHtml(store) +
      "</aside></div>" +
      '<p class="jdg-status" role="status" aria-live="polite">' +
      esc(statusMessage) +
      "</p></div>"
    );
  }

  function render() {
    var target = ensureHost();
    if (!target) return null;
    target.innerHTML = panelHtml();
    return current();
  }

  function setStatus(message) {
    statusMessage = message || "";
    if (!host) return;
    var status = host.querySelector(".jdg-status");
    if (status) status.textContent = statusMessage;
  }

  function onSubmit(event) {
    if (!event.target || event.target.id !== "jdg-form") return;
    event.preventDefault();
    var data = new FormData(event.target);
    var result = analyze({ jd: data.get("jd"), role: data.get("role") });
    if (!result.ok) {
      setStatus(result.error);
      return;
    }
    statusMessage = "Analysis updated from your Arise evidence.";
    render();
    renderLauncher();
  }

  function onClick(event) {
    var target = event.target;
    var load = target.closest ? target.closest("[data-jdg-load]") : null;
    if (load) {
      var loaded = loadAnalysis(load.getAttribute("data-jdg-load"));
      statusMessage = loaded.ok ? "Saved analysis loaded." : loaded.error;
      if (loaded.ok) render();
      else setStatus(statusMessage);
      return;
    }
    var control = target.closest ? target.closest("[data-jdg-action]") : null;
    if (!control) return;
    var action = control.getAttribute("data-jdg-action");
    if (action === "clear") {
      clear();
      statusMessage = "Job description and saved analyses cleared.";
      render();
      renderLauncher();
      return;
    }
    if (action === "copy") {
      copyPlan().then(function (copied) {
        setStatus(copied ? "Plan copied." : "Could not copy the plan.");
      });
    }
  }

  function onChange(event) {
    var target = event.target;
    var taskId = target && target.getAttribute ? target.getAttribute("data-jdg-task") : "";
    if (!taskId) return;
    var result = toggleTask(taskId);
    if (!result.ok) {
      setStatus(result.error);
      return;
    }
    statusMessage = "Plan progress saved.";
    render();
    renderLauncher();
  }

  function mount() {
    if (document.getElementById(ROOT_ID)) {
      ensureHost();
      render();
      return true;
    }
    return !!ensureLauncher();
  }

  function unmount() {
    closeBuilder();
    removeLauncher();
    detachHost();
  }

  function refresh() {
    var model = null;
    if (document.getElementById(ROOT_ID)) model = render();
    if (launcher && launcher.isConnected) {
      renderLauncher();
      if (!model) model = current();
    }
    return model;
  }

  var started = false;
  var scheduled = null;

  function tick() {
    try {
      var root = document.getElementById(ROOT_ID);
      if (root) {
        if (host !== root) {
          ensureHost();
          render();
        }
      } else if (host && (!overlay || !overlay.isConnected)) {
        detachHost();
      }
      if (routeIsDashboard()) ensureLauncher();
      else removeLauncher();
    } catch {}
  }

  function schedule() {
    if (scheduled) return;
    scheduled = setTimeout(function () {
      scheduled = null;
      tick();
      if (!overlay || !overlay.isConnected || !host) return;
      var active = document.activeElement;
      if (
        active &&
        host.contains(active) &&
        (active.tagName === "INPUT" || active.tagName === "TEXTAREA")
      ) {
        return;
      }
      render();
    }, 240);
  }

  function start() {
    if (started) return;
    started = true;
    tick();
    function onMutations(records) {
      if (
        Array.isArray(records) &&
        records.length &&
        records.every(function (record) {
          return (
            (launcher && launcher.contains(record.target)) ||
            (overlay && overlay.contains(record.target))
          );
        })
      ) {
        return;
      }
      schedule();
    }
    var bus = window.__ARISE_MUTATION_BUS__;
    if (bus && typeof bus.subscribe === "function") {
      bus.subscribe(onMutations);
    } else if (typeof MutationObserver === "function" && document.body) {
      new MutationObserver(onMutations).observe(document.body, { childList: true, subtree: true });
    }
    var watch = window.__ARISE_STORAGE_WATCH_BUS__;
    var keys = [
      STORE_KEY,
      "projects",
      "arise-skills-timeline-v1",
      "arise_placement_tracker_v1",
      "arise_certificates_v1",
      "dsaQuestions",
      "devTasks"
    ];
    if (watch && typeof watch.watch === "function") {
      keys.forEach(function (key) {
        try {
          watch.watch(key, schedule);
        } catch {}
      });
    }
    window.addEventListener("storage", function (event) {
      if (!event.key || keys.indexOf(event.key) !== -1) schedule();
    });
  }

  window.AriseJobGap = {
    storageKey: STORE_KEY,
    settings: settings,
    saveSettings: saveSettings,
    draft: draft,
    saveDraft: saveDraft,
    analyze: analyze,
    current: current,
    history: history,
    loadAnalysis: loadAnalysis,
    deleteAnalysis: deleteAnalysis,
    toggleTask: toggleTask,
    clear: clear,
    planText: planText,
    copyPlan: copyPlan,
    open: openBuilder,
    close: closeBuilder,
    mount: mount,
    unmount: unmount,
    refresh: refresh
  };
  window.AriseJDGap = window.AriseJobGap;

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
