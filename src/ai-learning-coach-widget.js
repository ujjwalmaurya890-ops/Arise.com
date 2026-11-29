/* ==========================================================================
   AI Learning Coach (src/ai-learning-coach-widget.js)
   --------------------------------------------------------------------------
   The Career Mentor (ai-career-mentor-widget.js + ai-real-insights-widget.js)
   already narrates placement readiness. What nothing did was answer the
   studying questions: "which concept is actually weak?", "what should I do
   this week?", "give me questions on this topic", "explain this to me".

   This module upgrades the existing AI path instead of adding a parallel
   chatbot:

     * every AI call goes through window.__ariseAI.ask(), which posts to
       /api/ai-ask. That endpoint enforces the approved-account check, the
       per-UID rate limit and the token cap server-side. No key ever reaches
       the browser and no new endpoint is introduced.
     * the prompt is a compact evidence snapshot built from the student's own
       stores, so recommendations can be traced to a number.

   Safeguards this module is responsible for
   -----------------------------------------
     * it never invents progress: the snapshot is read-only, and every fact
       rendered under "From your saved data" names the store it came from;
     * it never claims work was done — it reports counts, not verdicts;
     * stored facts and AI output are rendered in separate, differently
       labelled blocks, so a suggestion can never be mistaken for a record;
     * only aggregate numbers and short topic labels are sent. `safeLabel()`
       strips anything outside [A-Za-z0-9 .+#/()-] and caps the length, and
       `redact()` drops any field containing "@", "://" or an over-long
       string, so note bodies, links and addresses cannot enter a prompt;
     * when the AI service is unavailable, rate-limited, offline or
       unsigned-in, the deterministic parts (weak topics, weekly plan) still
       work and the AI block says plainly that no AI was used. It never
       fabricates a response.

   Storage
   -------
     arise-ai-learning-coach-v1 (schemaVersion 1)
       { cache: [{ id, mode, subject, text, generatedAt, model, evidenceId }],
         prefs: { mode } }
     The cache is keyed by an evidence digest, so advice recorded against
     older data is not served as if it were current. Nothing from any other
     widget is copied in.

   Public API (window.AriseCoach)
   ------------------------------
   evidence({ now })     -> the redacted snapshot actually sent to the model
   weakTopics({ now })   -> [{ topic, source, store, pct, solved, total, reason }]
   plan({ now })         -> [{ day, key, focus, minutes, reason }]  (no AI)
   ask(options)          -> Promise<{ text, mode, subject, generatedAt, model, cached, offline }>
   cacheState()          -> { entries, newest }
   clearCache()
   mount() / unmount() / refresh()
   storageKey
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseCoach) return;

  var STORE_KEY = "arise-ai-learning-coach-v1";
  var SCHEMA_VERSION = 1;
  var MAX_CACHE = 8;
  var MAX_TOKENS = 600;
  var WINDOW_DAYS = 14;

  var KEYS = {
    dsa: "dsaQuestions",
    dsaGoal: "dsaDailyGoal",
    exams: "arise_exam_tracker_v1",
    mistakes: "dsaMistakeJournal-v1",
    dsaSrs: "dsaRevisionSRS",
    devSrs: "devRevisionSRS",
    focus: "focusSessionsV2",
    dailyTasks: "arise-daily-learning-tasks-v1",
    devTasks: "devTasks"
  };

  var MISTAKE_CATEGORIES = {
    approach: "Approach / pattern",
    "edge-case": "Missed edge case",
    implementation: "Implementation bug",
    complexity: "Complexity / optimization",
    recall: "Concept recall",
    time: "Time management",
    other: "Other"
  };

  var utils = window.__ARISE_WIDGET_UTILS__ || {};

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function pad(value) {
    return (value < 10 ? "0" : "") + value;
  }

  // Prefer the canonical local day key from src/widget-shared-utils.js; the
  // inline version only covers the window before that chunk has executed.
  function dayKey(value) {
    var d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) return null;
    var shared = window.__ARISE_WIDGET_UTILS__;
    if (shared && typeof shared.dayKey === "function") {
      var key = shared.dayKey(d);
      if (key) return key;
    }
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function list(value) {
    return Array.isArray(value) ? value : [];
  }

  // Accepts a Date from any realm, a timestamp or a date string. `instanceof
  // Date` alone silently discards a caller's `now` when it was constructed in
  // another realm (a test harness, an iframe, a worker boundary), which would
  // quietly answer for today instead of the moment that was asked about.
  function toDate(value) {
    if (value instanceof Date) return value;
    var parsed = new Date(value == null ? Date.now() : value);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
  }

  function num(value) {
    var n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  function read(key) {
    var raw;
    if (typeof utils.safeGet === "function") raw = utils.safeGet(key, null);
    else {
      try {
        raw = JSON.parse(localStorage.getItem(key));
      } catch {
        raw = null;
      }
    }
    return raw == null ? null : raw;
  }

  // A topic label is the only free text allowed into a prompt. Anything else —
  // a note body, a URL, an email address — is stripped here, before the
  // snapshot is built, and checked again by redact().
  function safeLabel(value) {
    var text = String(value == null ? "" : value)
      .replace(/[^\w .+#/()-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return text.slice(0, 40);
  }

  function redact(value, depth) {
    var level = depth || 0;
    if (level > 6) return null;
    if (value == null || typeof value === "number" || typeof value === "boolean") return value;
    if (typeof value === "string") {
      if (/[@\u0000-\u001f]/.test(value) || value.indexOf("://") !== -1) return null;
      return value.length > 60 ? value.slice(0, 60) : value;
    }
    if (Array.isArray(value)) {
      return value.slice(0, 12).map(function (entry) {
        return redact(entry, level + 1);
      });
    }
    if (typeof value === "object") {
      var out = {};
      Object.keys(value)
        .slice(0, 24)
        .forEach(function (name) {
          out[name] = redact(value[name], level + 1);
        });
      return out;
    }
    return null;
  }

  /* ------------------------------------------------------------ evidence -- */

  function dsaEvidence(now) {
    var questions = list(read(KEYS.dsa)).filter(function (entry) {
      return entry && typeof entry === "object";
    });
    var solved = questions.filter(function (entry) {
      return entry.solved === true;
    });
    var cutoff = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - WINDOW_DAYS));
    var recent = solved.filter(function (entry) {
      return typeof entry.dateSolved === "string" && entry.dateSolved.slice(0, 10) >= cutoff;
    });
    var topics = {};
    questions.forEach(function (entry) {
      var name = safeLabel(entry.topic);
      if (!name) return;
      var bucket = topics[name] || (topics[name] = { topic: name, total: 0, solved: 0 });
      bucket.total += 1;
      if (entry.solved === true) bucket.solved += 1;
    });
    var goal = num((read(KEYS.dsaGoal) || {}).target);
    return {
      store: KEYS.dsa,
      total: questions.length,
      solved: solved.length,
      percent: questions.length ? Math.round((solved.length / questions.length) * 100) : null,
      solvedInWindow: recent.length,
      windowDays: WINDOW_DAYS,
      dailyGoal: goal > 0 ? Math.min(20, Math.round(goal)) : null,
      topics: Object.keys(topics)
        .map(function (name) {
          var bucket = topics[name];
          bucket.percent = Math.round((bucket.solved / bucket.total) * 100);
          return bucket;
        })
        .sort(function (a, b) {
          return a.percent - b.percent || b.total - a.total;
        })
    };
  }

  function syllabusEvidence(now) {
    var store = read(KEYS.exams) || {};
    var todayKey = dayKey(now);
    var exams = list(store.exams)
      .map(function (exam) {
        if (!exam || typeof exam !== "object") return null;
        var date = typeof exam.examDate === "string" ? exam.examDate.slice(0, 10) : "";
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
        var topics = list(exam.topics)
          .map(function (topic) {
            if (!topic || typeof topic !== "object") return null;
            var status = String(topic.status || "");
            var confidence = num(topic.confidence);
            return {
              done: status === "Completed" || status === "Done",
              confidence: confidence > 0 ? Math.max(0, Math.min(5, confidence)) : 0
            };
          })
          .filter(Boolean);
        return {
          title: safeLabel(exam.examName || exam.title || "Exam"),
          date: date,
          daysAway: Math.round(
            (new Date(date + "T00:00:00") - new Date(todayKey + "T00:00:00")) / 86400000
          ),
          openTopics: topics.filter(function (topic) {
            return !topic.done;
          }).length,
          lowConfidence: topics.filter(function (topic) {
            return !topic.done && topic.confidence > 0 && topic.confidence <= 2;
          }).length
        };
      })
      .filter(Boolean)
      .filter(function (exam) {
        return exam.daysAway >= 0 && exam.daysAway <= 45;
      })
      .sort(function (a, b) {
        return a.daysAway - b.daysAway;
      });
    return {
      store: KEYS.exams,
      upcoming: exams.slice(0, 5),
      openTopics: exams.reduce(function (sum, exam) {
        return sum + exam.openTopics;
      }, 0),
      lowConfidence: exams.reduce(function (sum, exam) {
        return sum + exam.lowConfidence;
      }, 0)
    };
  }

  function mistakeEvidence() {
    var raw = read(KEYS.mistakes);
    var entries = list(raw && raw.entries ? raw.entries : raw).filter(function (entry) {
      return entry && typeof entry === "object";
    });
    var byCategory = {};
    entries.forEach(function (entry) {
      var name = MISTAKE_CATEGORIES[entry.category] ? MISTAKE_CATEGORIES[entry.category] : "Other";
      byCategory[name] = (byCategory[name] || 0) + 1;
    });
    return {
      store: KEYS.mistakes,
      total: entries.length,
      open: entries.filter(function (entry) {
        return entry.status !== "resolved" && entry.status !== "done";
      }).length,
      byCategory: byCategory
    };
  }

  function srsCount(key, now) {
    var raw = read(key);
    if (!raw || typeof raw !== "object") return { total: 0, due: 0 };
    var ids = Object.keys(raw);
    var due = 0;
    ids.forEach(function (id) {
      var card = raw[id];
      if (!card || typeof card !== "object") return;
      var stamp = card.dueAt || card.due || card.nextReview;
      var parsed = typeof stamp === "number" ? stamp : Date.parse(String(stamp || ""));
      if (Number.isFinite(parsed) && parsed <= now.getTime()) due += 1;
    });
    return { total: ids.length, due: due };
  }

  function studyEvidence(now) {
    var analytics = window.AriseAnalytics;
    if (analytics && typeof analytics.summarise === "function") {
      try {
        var summary = analytics.summarise({ days: 7, now: now });
        return {
          store: KEYS.focus,
          basis: "AriseAnalytics",
          minutesLast7: Math.round(num(summary.minutes)),
          activeDays: num(summary.activeDays),
          hasData: !!summary.hasData
        };
      } catch {}
    }
    // Fallback path (AriseAnalytics not loaded yet). It must still honour the
    // seven-day window, otherwise the label "minutesLast7" would describe a
    // different number than the one shown.
    var sessions = list(read(KEYS.focus));
    var cutoff = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6));
    var minutes = 0;
    var days = {};
    sessions.forEach(function (session) {
      if (!session) return;
      var value = num(session.minutes);
      if (value <= 0) return;
      var key = dayKey(session.endedAt || session.startedAt || session.date);
      if (!key || key < cutoff) return;
      minutes += value;
      days[key] = true;
    });
    return {
      store: KEYS.focus,
      basis: "direct count",
      minutesLast7: Math.round(minutes),
      activeDays: Object.keys(days).length,
      hasData: sessions.length > 0
    };
  }

  // Planned versus completed over the last week, from the Daily Tasks store's
  // own live list and archive. This is the "inconsistency" signal: it reports
  // the gap, it never fills it in.
  function consistencyEvidence(now) {
    var store = read(KEYS.dailyTasks) || {};
    var archive = store.archive && typeof store.archive === "object" ? store.archive : {};
    var planned = 0;
    var completed = 0;
    var missedDays = 0;
    for (var i = 0; i < 7; i++) {
      var date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      var key = dayKey(date);
      var rows = i === 0 ? list(store.tasks) : list(archive[key]);
      planned += rows.length;
      var doneHere = rows.filter(function (task) {
        return task && (task.completedAt || task.completed || task.done);
      }).length;
      completed += doneHere;
      if (rows.length && doneHere === 0) missedDays += 1;
    }
    return {
      store: KEYS.dailyTasks,
      planned7: planned,
      completed7: completed,
      missedDays: missedDays
    };
  }

  function devEvidence() {
    var tasks = list(read(KEYS.devTasks)).filter(function (entry) {
      return entry && typeof entry === "object";
    });
    return {
      store: KEYS.devTasks,
      total: tasks.length,
      open: tasks.filter(function (entry) {
        return !(entry.completed || entry.done || entry.completedAt);
      }).length
    };
  }

  function digest(text) {
    var hash = 5381;
    for (var i = 0; i < text.length; i++) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
    return ("00000000" + (hash >>> 0).toString(36)).slice(-8);
  }

  function evidence(options) {
    var now = toDate(options && options.now);
    var snapshot = {
      generatedAt: dayKey(now),
      dsa: dsaEvidence(now),
      syllabus: syllabusEvidence(now),
      mistakes: mistakeEvidence(),
      revision: {
        dsa: srsCount(KEYS.dsaSrs, now),
        dev: srsCount(KEYS.devSrs, now)
      },
      study: studyEvidence(now),
      consistency: consistencyEvidence(now),
      dev: devEvidence()
    };
    var clean = redact(snapshot);
    clean.evidenceId = digest(JSON.stringify(clean));
    return clean;
  }

  /* -------------------------------------------------------- weak topics -- */

  function weakTopics(options) {
    var snapshot = evidence(options);
    var out = [];

    snapshot.dsa.topics
      .filter(function (topic) {
        return topic.total >= 2 && topic.percent < 60;
      })
      .slice(0, 4)
      .forEach(function (topic) {
        out.push({
          topic: topic.topic,
          area: "DSA",
          store: KEYS.dsa,
          percent: topic.percent,
          solved: topic.solved,
          total: topic.total,
          reason:
            topic.solved +
            " of " +
            topic.total +
            " logged " +
            topic.topic +
            " problems are solved (" +
            topic.percent +
            "%), from " +
            KEYS.dsa +
            "."
        });
      });

    snapshot.syllabus.upcoming
      .filter(function (exam) {
        return exam.lowConfidence > 0;
      })
      .slice(0, 3)
      .forEach(function (exam) {
        out.push({
          topic: exam.title,
          area: "Semester",
          store: KEYS.exams,
          percent: null,
          solved: null,
          total: null,
          reason:
            exam.lowConfidence +
            " topic" +
            (exam.lowConfidence === 1 ? "" : "s") +
            " rated 1-2/5 and " +
            exam.openTopics +
            " still open, " +
            exam.daysAway +
            " day" +
            (exam.daysAway === 1 ? "" : "s") +
            " before the exam (" +
            KEYS.exams +
            ")."
        });
      });

    Object.keys(snapshot.mistakes.byCategory)
      .filter(function (name) {
        return snapshot.mistakes.byCategory[name] >= 2;
      })
      .slice(0, 2)
      .forEach(function (name) {
        out.push({
          topic: name,
          area: "Mistake pattern",
          store: KEYS.mistakes,
          percent: null,
          solved: null,
          total: snapshot.mistakes.byCategory[name],
          reason:
            snapshot.mistakes.byCategory[name] +
            " logged mistakes in this category (" +
            KEYS.mistakes +
            ")."
        });
      });

    var revisionDue = snapshot.revision.dsa.due + snapshot.revision.dev.due;
    if (revisionDue > 0) {
      out.push({
        topic: "Spaced-repetition backlog",
        area: "Revision",
        store: KEYS.dsaSrs + " + " + KEYS.devSrs,
        percent: null,
        solved: null,
        total: revisionDue,
        reason: revisionDue + " revision card(s) are due now."
      });
    }

    return out;
  }

  /* --------------------------------------------------------------- plan -- */

  // Deterministic. This runs with no network, no AI and no key: it is what the
  // student gets when the model is unavailable, and it is never presented as
  // AI output.
  function plan(options) {
    var now = toDate(options && options.now);
    var snapshot = evidence({ now: now });
    var weak = weakTopics({ now: now });
    var capacity = snapshot.study.hasData
      ? Math.max(30, Math.min(240, Math.round(snapshot.study.minutesLast7 / 7) || 60))
      : 60;
    var out = [];
    var exam = snapshot.syllabus.upcoming[0] || null;

    for (var i = 0; i < 7; i++) {
      var date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      var focus = [];
      var reasons = [];

      if (weak[i % Math.max(1, weak.length)]) {
        var pick = weak[i % weak.length];
        focus.push(pick.area + ": " + pick.topic);
        reasons.push("weakest area on record (" + pick.store + ")");
      }
      if (snapshot.revision.dsa.due + snapshot.revision.dev.due > 0 && i % 2 === 0) {
        focus.push("Clear due revision cards");
        reasons.push(snapshot.revision.dsa.due + snapshot.revision.dev.due + " due now");
      }
      if (exam && exam.daysAway - i <= 5 && exam.daysAway - i >= 0) {
        focus.push("Exam prep: " + exam.title);
        reasons.push(exam.daysAway - i + " day(s) to the exam");
      }
      if (snapshot.consistency.missedDays >= 3 && i === 0) {
        focus.push("Restart the daily task list");
        reasons.push(
          snapshot.consistency.missedDays + " of the last 7 days had tasks but none completed"
        );
      }
      if (!focus.length) {
        focus.push("Consolidate: revise what you solved this week");
        reasons.push("no open signal from your stored data");
      }

      out.push({
        key: dayKey(date),
        day: ["Today", "Tomorrow", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"][i],
        focus: focus,
        minutes: capacity,
        reason: reasons.join("; ")
      });
    }
    return out;
  }

  /* --------------------------------------------------------------- cache -- */

  function readCache() {
    var raw = read(STORE_KEY);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { cache: [], prefs: {} };
    return {
      cache: list(raw.cache)
        .filter(function (entry) {
          return entry && typeof entry.text === "string" && typeof entry.id === "string";
        })
        .slice(0, MAX_CACHE),
      prefs: raw.prefs && typeof raw.prefs === "object" ? raw.prefs : {},
      version: num(raw.__schemaVersion) || SCHEMA_VERSION
    };
  }

  function writeCache(state) {
    var payload = {
      __schemaVersion: Math.max(SCHEMA_VERSION, num(state.version) || SCHEMA_VERSION),
      cache: state.cache.slice(0, MAX_CACHE),
      prefs: state.prefs || {}
    };
    if (typeof utils.safeSet === "function") return utils.safeSet(STORE_KEY, payload);
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  function cacheId(mode, subject, evidenceId) {
    return mode + ":" + safeLabel(subject).toLowerCase() + ":" + evidenceId;
  }

  function cacheLookup(mode, subject, evidenceId) {
    var id = cacheId(mode, subject, evidenceId);
    return (
      readCache().cache.filter(function (entry) {
        return entry.id === id;
      })[0] || null
    );
  }

  function cacheStore(entry) {
    var state = readCache();
    state.cache = state.cache.filter(function (existing) {
      return existing.id !== entry.id;
    });
    state.cache.unshift(entry);
    writeCache(state);
  }

  function cacheState() {
    var cache = readCache().cache;
    return {
      entries: cache.length,
      newest: cache.length ? cache[0].generatedAt : null
    };
  }

  function clearCache() {
    var state = readCache();
    state.cache = [];
    writeCache(state);
    render();
  }

  /* ----------------------------------------------------------------- ask -- */

  function systemPrompt(mode) {
    var base =
      "You are a precise study coach for a computer-science undergraduate in India. " +
      "You are given a JSON snapshot of that student's own tracked learning data. " +
      "Rules: use only facts present in the JSON; never invent numbers, topics, companies or deadlines; " +
      "never claim the student completed something the JSON does not show; " +
      "if the data is missing, say it is missing instead of guessing. " +
      "Write in plain prose, no markdown headings, no emoji, at most 180 words.";
    if (mode === "practice") {
      return (
        base +
        " Task: write 5 practice questions on the requested topic, ordered easy to hard, " +
        "each on its own line prefixed with a number. Do not include solutions."
      );
    }
    if (mode === "explain") {
      return (
        base +
        " Task: explain the requested programming concept in simple terms, then give one " +
        "concrete example and one common mistake students make."
      );
    }
    if (mode === "plan") {
      return (
        base +
        " Task: turn the deterministic weekly plan in the JSON into a short coaching " +
        "commentary: what to do first, what to skip, and why, citing the numbers."
      );
    }
    return (
      base +
      " Task: name the single most important thing to work on next, justify it with the " +
      "numbers in the JSON, and give three concrete steps for the next 7 days, each on " +
      "its own line starting with a dash."
    );
  }

  function buildPrompt(mode, subject, snapshot, extra) {
    var payload = { mode: mode, snapshot: snapshot };
    if (subject) payload.topic = safeLabel(subject);
    if (extra) payload.extra = extra;
    return JSON.stringify(payload);
  }

  var inFlight = null;
  var requestSeq = 0;

  function ask(options) {
    var opts = options || {};
    var mode =
      ["next", "plan", "practice", "explain"].indexOf(opts.mode) !== -1 ? opts.mode : "next";
    var subject = safeLabel(opts.subject || "");
    var now = toDate(opts.now);
    var snapshot = evidence({ now: now });

    if ((mode === "practice" || mode === "explain") && !subject) {
      return Promise.reject(new Error("Say which topic or concept you want."));
    }

    var cached = cacheLookup(mode, subject, snapshot.evidenceId);
    if (cached && !opts.force) {
      return Promise.resolve({
        text: cached.text,
        mode: cached.mode,
        subject: cached.subject,
        generatedAt: cached.generatedAt,
        model: cached.model,
        cached: true,
        offline: false,
        evidenceId: snapshot.evidenceId
      });
    }

    var ai = window.__ariseAI;
    if (!ai || typeof ai.ask !== "function") {
      // Graceful, honest fallback: the deterministic parts still answer.
      return Promise.resolve({
        text:
          "AI assistance is not available in this session, so nothing was generated. " +
          "The weak-topic list and the weekly plan below are computed from your saved data and need no AI.",
        mode: mode,
        subject: subject,
        generatedAt: new Date().toISOString(),
        model: null,
        cached: false,
        offline: true,
        evidenceId: snapshot.evidenceId
      });
    }

    if (inFlight) {
      try {
        inFlight.abort();
      } catch {}
    }
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    inFlight = controller;
    var seq = ++requestSeq;

    return ai
      .ask(systemPrompt(mode), buildPrompt(mode, subject, snapshot, opts.extra), {
        maxTokens: MAX_TOKENS,
        signal: controller ? controller.signal : undefined
      })
      .then(function (text) {
        if (seq !== requestSeq) throw Object.assign(new Error("superseded"), { superseded: true });
        var entry = {
          id: cacheId(mode, subject, snapshot.evidenceId),
          mode: mode,
          subject: subject,
          text: String(text || "").slice(0, 4000),
          generatedAt: new Date().toISOString(),
          model: (ai.getSettings && (ai.getSettings() || {}).model) || null,
          evidenceId: snapshot.evidenceId
        };
        cacheStore(entry);
        return {
          text: entry.text,
          mode: entry.mode,
          subject: entry.subject,
          generatedAt: entry.generatedAt,
          model: entry.model,
          cached: false,
          offline: false,
          evidenceId: entry.evidenceId
        };
      })
      .catch(function (error) {
        if (error && error.superseded) throw error;
        var message = (error && error.message) || "The AI service did not respond.";
        var err = new Error(message);
        err.offline = true;
        throw err;
      })
      .finally(function () {
        inFlight = null;
      });
  }

  /* ------------------------------------------------------------------- UI -- */

  var mounted = null;
  var lastHtml = "";
  var busy = false;
  var statusText = "";
  var conceptDraft = "";

  function runMuted(fn) {
    var bus = window.__ARISE_MUTATION_BUS__;
    if (bus && typeof bus.mute === "function") return bus.mute(fn);
    return fn();
  }

  function routeWantsCard() {
    var main = document.getElementById("arise-main");
    var heading = main && main.querySelector("header h1");
    return !!heading && /learning|dsa tracker/i.test(heading.textContent || "");
  }

  function stack() {
    var main = document.getElementById("arise-main");
    if (!main) return null;
    return (
      main.querySelector(".space-y-6") ||
      main.querySelector(".space-y-5") ||
      (function () {
        var routeState = main.querySelector(":scope > div.flex-1 > .arise-route-state");
        return routeState ? routeState.firstElementChild : null;
      })()
    );
  }

  function factsHtml(snapshot) {
    var rows = [
      {
        label: "DSA solved",
        value:
          snapshot.dsa.solved +
          " / " +
          snapshot.dsa.total +
          (snapshot.dsa.percent === null ? "" : " (" + snapshot.dsa.percent + "%)"),
        source: KEYS.dsa
      },
      {
        label: "Solved in " + WINDOW_DAYS + " days",
        value: String(snapshot.dsa.solvedInWindow),
        source: KEYS.dsa
      },
      {
        label: "Study time (7d)",
        value: snapshot.study.minutesLast7 + "m over " + snapshot.study.activeDays + " day(s)",
        source: KEYS.focus
      },
      {
        label: "Tasks planned / done (7d)",
        value: snapshot.consistency.planned7 + " / " + snapshot.consistency.completed7,
        source: KEYS.dailyTasks
      },
      {
        label: "Revision due",
        value: String(snapshot.revision.dsa.due + snapshot.revision.dev.due),
        source: KEYS.dsaSrs + ", " + KEYS.devSrs
      },
      {
        label: "Open dev tasks",
        value: snapshot.dev.open + " / " + snapshot.dev.total,
        source: KEYS.devTasks
      }
    ];
    return (
      '<dl class="alc-facts">' +
      rows
        .map(function (row) {
          return (
            '<div class="alc-fact"><dt>' +
            esc(row.label) +
            '</dt><dd><span class="alc-fact-value">' +
            esc(row.value) +
            '</span><span class="alc-fact-source">' +
            esc(row.source) +
            "</span></dd></div>"
          );
        })
        .join("") +
      "</dl>"
    );
  }

  function weakHtml(weak) {
    if (!weak.length) {
      return '<p class="alc-empty">No weak spot stands out in your saved data yet. Log a few DSA problems or rate your syllabus topics and this list fills in.</p>';
    }
    return (
      '<ul class="alc-weak">' +
      weak
        .slice(0, 5)
        .map(function (entry) {
          return (
            '<li class="alc-weak-item">' +
            '<span class="alc-weak-topic">' +
            esc(entry.topic) +
            '</span><span class="alc-weak-area">' +
            esc(entry.area) +
            '</span><span class="alc-weak-reason">' +
            esc(entry.reason) +
            '</span><button type="button" class="alc-btn" data-alc-action="practice" data-alc-subject="' +
            esc(entry.topic) +
            '">Practice this</button></li>'
          );
        })
        .join("") +
      "</ul>"
    );
  }

  function planHtml(rows) {
    return (
      '<ul class="alc-plan">' +
      rows
        .map(function (row) {
          return (
            '<li class="alc-plan-row"><span class="alc-plan-day">' +
            esc(row.day) +
            '<span class="alc-plan-min">' +
            row.minutes +
            "m</span></span>" +
            '<span class="alc-plan-focus">' +
            row.focus.map(esc).join(" + ") +
            '</span><span class="alc-plan-reason">' +
            esc(row.reason) +
            "</span></li>"
          );
        })
        .join("") +
      "</ul>"
    );
  }

  function answerHtml(answer) {
    if (!answer) return "";
    var label = answer.offline
      ? "No AI was used"
      : "AI suggestion · " +
        (answer.model || "model") +
        " · " +
        new Date(answer.generatedAt).toLocaleString();
    return (
      '<div class="alc-answer" data-offline="' +
      (answer.offline ? "true" : "false") +
      '" data-cached="' +
      (answer.cached ? "true" : "false") +
      '">' +
      '<p class="alc-answer-label">' +
      esc(label) +
      (answer.cached ? " · cached for this data" : "") +
      '</p><p class="alc-answer-text">' +
      esc(answer.text) +
      "</p></div>"
    );
  }

  var lastAnswer = null;

  function cardHtml(options) {
    var opts = options || {};
    var now = toDate(opts.now);
    var snapshot = evidence({ now: now });
    var weak = weakTopics({ now: now });
    var rows = plan({ now: now });
    var answer = lastAnswer;
    return (
      '<div class="alc-head"><div>' +
      '<h2 class="alc-title" id="alc-title">Learning coach</h2>' +
      '<p class="alc-sub">Computed from your own stores · evidence id ' +
      esc(snapshot.evidenceId) +
      "</p></div>" +
      '<button type="button" class="alc-btn alc-btn-ghost" data-alc-action="clear-cache">Clear saved answers</button></div>' +
      '<section class="alc-section" aria-labelledby="alc-facts-title">' +
      '<h3 class="alc-section-title" id="alc-facts-title">From your saved data</h3>' +
      factsHtml(snapshot) +
      "</section>" +
      '<section class="alc-section" aria-labelledby="alc-weak-title">' +
      '<h3 class="alc-section-title" id="alc-weak-title">Weak areas (computed, no AI)</h3>' +
      weakHtml(weak) +
      "</section>" +
      '<section class="alc-section" aria-labelledby="alc-plan-title">' +
      '<h3 class="alc-section-title" id="alc-plan-title">This week (computed, no AI)</h3>' +
      planHtml(rows) +
      "</section>" +
      '<section class="alc-section" aria-labelledby="alc-ask-title">' +
      '<h3 class="alc-section-title" id="alc-ask-title">Ask the coach</h3>' +
      '<div class="alc-actions">' +
      '<button type="button" class="alc-btn alc-btn-primary" data-alc-action="ask" data-alc-mode="next"' +
      (busy ? " disabled" : "") +
      ">What next?</button>" +
      '<button type="button" class="alc-btn" data-alc-action="ask" data-alc-mode="plan"' +
      (busy ? " disabled" : "") +
      ">Comment on this week</button>" +
      '<label class="alc-concept"><span class="alc-sr">Concept to explain or practise</span>' +
      '<input class="alc-input" data-alc-concept maxlength="60" value="' +
      esc(conceptDraft) +
      '" placeholder="e.g. Dijkstra, ACID, closures" autocomplete="off" />' +
      '<button type="button" class="alc-btn" data-alc-action="ask" data-alc-mode="explain"' +
      (busy ? " disabled" : "") +
      ">Explain it</button>" +
      '<button type="button" class="alc-btn" data-alc-action="ask" data-alc-mode="practice"' +
      (busy ? " disabled" : "") +
      ">Practice questions</button></label>" +
      "</div>" +
      (answer ? answerHtml(answer) : "") +
      '<p class="alc-status" role="status" aria-live="polite">' +
      esc(statusText) +
      "</p>" +
      '<p class="alc-foot">Answers are generated from the snapshot above and nothing else. They are suggestions, not records: your progress only ever changes in the widget that owns it.</p>' +
      "</section>"
    );
  }

  function render(options) {
    if (!mounted) return;
    var body = mounted.querySelector(".alc-body");
    if (!body) return;
    var html = cardHtml(options);
    if (html === lastHtml) return;
    lastHtml = html;
    runMuted(function () {
      body.innerHTML = html;
    });
  }

  function mount(options) {
    if (!routeWantsCard()) return false;
    var host = stack();
    if (!host) return false;
    if (!mounted || !mounted.isConnected) {
      mounted = document.createElement("section");
      mounted.id = "alc-card";
      mounted.className = "glass-card rounded-2xl p-5 alc-card";
      mounted.setAttribute("aria-labelledby", "alc-title");
      mounted.setAttribute("data-arise-bus-idle", "1");
      mounted.innerHTML = '<div class="alc-body"></div>';
      mounted.addEventListener("click", onClick);
      mounted.addEventListener("input", onInput);
      lastHtml = "";
    }
    if (mounted.parentElement !== host) {
      runMuted(function () {
        host.appendChild(mounted);
      });
    }
    render(options);
    return true;
  }

  function unmount() {
    if (mounted && mounted.parentNode) {
      runMuted(function () {
        if (mounted && mounted.parentNode) mounted.parentNode.removeChild(mounted);
      });
    }
    mounted = null;
    lastHtml = "";
  }

  function refresh(options) {
    render(options);
  }

  function onInput(event) {
    var input = event.target && event.target.matches ? event.target : null;
    if (!input || !input.hasAttribute("data-alc-concept")) return;
    conceptDraft = input.value;
  }

  function onClick(event) {
    var control =
      event.target && event.target.closest ? event.target.closest("[data-alc-action]") : null;
    if (!control) return;
    var action = control.getAttribute("data-alc-action");
    if (action === "clear-cache") {
      clearCache();
      lastAnswer = null;
      statusText = "Saved answers cleared.";
      return void refresh();
    }
    if (action !== "ask") return;
    var mode = control.getAttribute("data-alc-mode");
    var subject = "";
    if (mode === "explain" || mode === "practice") {
      subject = conceptDraft.trim();
      if (!subject) {
        statusText = "Type the topic or concept first.";
        return void refresh();
      }
    } else if (control.hasAttribute("data-alc-subject")) {
      subject = control.getAttribute("data-alc-subject");
      if (mode === "practice") conceptDraft = subject;
    }
    runAsk(mode, subject);
  }

  function runAsk(mode, subject) {
    if (busy) return;
    busy = true;
    statusText =
      mode === "explain" || mode === "practice"
        ? "Asking about " + subject + "..."
        : "Reading your data and asking...";
    refresh();
    ask({ mode: mode, subject: subject })
      .then(function (answer) {
        busy = false;
        lastAnswer = answer;
        statusText = answer.offline
          ? "AI unavailable — showing the computed guidance instead."
          : "Answer ready.";
        refresh();
      })
      .catch(function (error) {
        busy = false;
        if (error && error.superseded) return;
        lastAnswer = null;
        statusText = ((error && error.message) || "The request failed.") + " Nothing was saved.";
        refresh();
      });
  }

  /* --------------------------------------------------------------- boot -- */

  var pending = null;

  function tick() {
    try {
      if (routeWantsCard()) mount();
      else if (mounted && mounted.isConnected) unmount();
    } catch {}
  }

  function schedule() {
    if (pending) return;
    pending = setTimeout(function () {
      pending = null;
      tick();
    }, 240);
  }

  function start() {
    tick();
    if (typeof MutationObserver === "function" && document.body) {
      new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    }
  }

  window.AriseCoach = {
    storageKey: STORE_KEY,
    evidence: evidence,
    weakTopics: weakTopics,
    plan: plan,
    ask: ask,
    cacheState: cacheState,
    clearCache: clearCache,
    mount: mount,
    unmount: unmount,
    refresh: refresh
  };

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
