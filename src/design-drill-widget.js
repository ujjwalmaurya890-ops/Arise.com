/* ==========================================================================
   Design Drill (src/design-drill-widget.js)
   --------------------------------------------------------------------------
   "System design" existed in the workspace only as an optional external URL on
   a mock-interview question, while the readiness engines already counted
   placement readiness as if design practice was happening.

   This module turns assets/design-cases.json into a practice loop:

     * a timed attempt per case (the clock counts up; it is a prompt to stop
       over-thinking, not a test);
     * a rubric of anchored criteria that the user scores 0-2 after the attempt;
     * follow-up questions for the next attempt;
     * missed concepts can be pushed into the Recall Deck as retrieval cards.

   There is no AI grader and no stored model answer. The value is the rubric and
   the case content; the app only records what the user says they covered.

     reads (never writes)
       window.AriseRecallDeck.addCard()   optional handoff
     owns
       arise-design-drill-v1 (schemaVersion 1)
         settings: { track }
         attempts: bounded 30, notes bounded 4000, scores per rubric item

   Public API (window.AriseDesignDrill)
   ------------------------------------
     storageKey
     cases() / loadCases()
     start(caseId) / current() / finish({ scores, notes, missed })
     saveNotes(text) / abandon()
     attempts() / stats() / addMissedToDeck()
     mount() / unmount() / refresh() / open()
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseDesignDrill) return;

  var STORE_KEY = "arise-design-drill-v1";
  var CASES_URL = "./assets/design-cases.json";
  var SCHEMA_VERSION = 1;
  var MAX_ATTEMPTS = 30;
  var MAX_NOTES = 4000;
  var ROOT_ID = "design-drill-card";

  var state = { message: "", tone: "muted", busy: false, view: "list", filter: "all" };
  var caseCache = { list: [], error: "", loading: false, promise: null };
  var attemptRuntime = { attemptId: "", startedAt: 0, timer: null };

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function oneLine(value, max) {
    return String(value == null ? "" : value)
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max);
  }

  function clamp(value, min, max) {
    var number = Number(value);
    if (!isFinite(number)) number = min;
    return Math.min(max, Math.max(min, number));
  }

  function nowIso(value) {
    var date = value instanceof Date ? value : new Date(value == null ? Date.now() : value);
    return isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
  }

  function blankStore() {
    return { schemaVersion: SCHEMA_VERSION, settings: { track: "all" }, attempts: [] };
  }

  function normalizeAttempt(raw) {
    if (!raw || typeof raw !== "object") return null;
    var id = typeof raw.id === "string" ? raw.id.slice(0, 60) : "";
    var caseId = typeof raw.caseId === "string" ? raw.caseId.slice(0, 60) : "";
    if (!id || !caseId) return null;
    var scores = {};
    if (raw.scores && typeof raw.scores === "object") {
      Object.keys(raw.scores).forEach(function (key) {
        var value = Number(raw.scores[key]);
        if (isFinite(value)) scores[key.slice(0, 40)] = Math.round(clamp(value, 0, 2));
      });
    }
    var status =
      raw.status === "running" || raw.status === "done" || raw.status === "abandoned"
        ? raw.status
        : "done";
    return {
      id: id,
      caseId: caseId,
      caseTitle: oneLine(raw.caseTitle, 80),
      track: raw.track === "lld" ? "lld" : "hld",
      startedAt: typeof raw.startedAt === "string" ? raw.startedAt : null,
      endedAt: typeof raw.endedAt === "string" ? raw.endedAt : null,
      minutes: Math.round(clamp(raw.minutes == null ? 0 : raw.minutes, 0, 600)),
      notes: String(raw.notes == null ? "" : raw.notes).slice(0, MAX_NOTES),
      scores: scores,
      percent: raw.percent == null ? null : Math.round(clamp(raw.percent, 0, 100)),
      missed: (Array.isArray(raw.missed) ? raw.missed : [])
        .map(function (item) {
          return oneLine(item, 60);
        })
        .filter(Boolean)
        .slice(0, 12),
      status: status
    };
  }

  function readStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return blankStore();
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return blankStore();
      var store = blankStore();
      store.settings.track = parsed.settings && parsed.settings.track === "lld" ? "lld" : "all";
      store.attempts = (Array.isArray(parsed.attempts) ? parsed.attempts : [])
        .map(normalizeAttempt)
        .filter(Boolean)
        .slice(0, MAX_ATTEMPTS);
      return store;
    } catch (error) {
      return blankStore();
    }
  }

  function persist(store) {
    try {
      localStorage.setItem(
        STORE_KEY,
        JSON.stringify({
          schemaVersion: SCHEMA_VERSION,
          settings: store.settings,
          attempts: store.attempts.slice(0, MAX_ATTEMPTS)
        })
      );
      return true;
    } catch (error) {
      state.message = "Could not save: browser storage is full. Export a backup, then free space.";
      state.tone = "danger";
      return false;
    }
  }

  /* ------------------------------------------------------------- case data */

  function normalizeCase(raw) {
    if (!raw || typeof raw !== "object") return null;
    var id = oneLine(raw.id, 60);
    var title = oneLine(raw.title, 80);
    var rubric = (Array.isArray(raw.rubric) ? raw.rubric : [])
      .map(function (item) {
        if (!item || typeof item !== "object") return null;
        var rubricId = oneLine(item.id, 40);
        var label = oneLine(item.label, 80);
        if (!rubricId || !label) return null;
        return {
          id: rubricId,
          label: label,
          anchors: (Array.isArray(item.anchors) ? item.anchors : [])
            .map(function (anchor) {
              return oneLine(anchor, 160);
            })
            .filter(Boolean)
            .slice(0, 3)
        };
      })
      .filter(Boolean);
    if (!id || !title || !rubric.length) return null;
    return {
      id: id,
      title: title,
      track: raw.track === "lld" ? "lld" : "hld",
      difficulty:
        ["easy", "medium", "hard"].indexOf(raw.difficulty) >= 0 ? raw.difficulty : "medium",
      minutes: Math.round(clamp(raw.minutes == null ? 30 : raw.minutes, 5, 120)),
      prompt: oneLine(raw.prompt, 400),
      functional: (Array.isArray(raw.functional) ? raw.functional : [])
        .map(function (item) {
          return oneLine(item, 120);
        })
        .filter(Boolean)
        .slice(0, 6),
      nonFunctional: (Array.isArray(raw.nonFunctional) ? raw.nonFunctional : [])
        .map(function (item) {
          return oneLine(item, 140);
        })
        .filter(Boolean)
        .slice(0, 6),
      rubric: rubric,
      followUps: (Array.isArray(raw.followUps) ? raw.followUps : [])
        .map(function (item) {
          return oneLine(item, 160);
        })
        .filter(Boolean)
        .slice(0, 4),
      concepts: (Array.isArray(raw.concepts) ? raw.concepts : [])
        .map(function (item) {
          return oneLine(item, 60);
        })
        .filter(Boolean)
        .slice(0, 6)
    };
  }

  function loadCases() {
    if (Array.isArray(window.AriseDesignCases) && window.AriseDesignCases.length) {
      caseCache.list = window.AriseDesignCases.map(normalizeCase).filter(Boolean);
      caseCache.error = caseCache.list.length ? "" : "No valid design cases were provided.";
      return Promise.resolve(caseCache.list);
    }
    if (caseCache.promise) return caseCache.promise;
    caseCache.loading = true;
    caseCache.promise = Promise.resolve()
      .then(function () {
        if (typeof fetch !== "function") throw new Error("fetch-unavailable");
        return fetch(CASES_URL, { cache: "force-cache" });
      })
      .then(function (response) {
        if (!response || !response.ok) throw new Error("cases-unavailable");
        return response.json();
      })
      .then(function (payload) {
        var list = payload && Array.isArray(payload.cases) ? payload.cases : [];
        caseCache.list = list.map(normalizeCase).filter(Boolean);
        if (!caseCache.list.length) throw new Error("cases-empty");
        caseCache.error = "";
        caseCache.loading = false;
        return caseCache.list;
      })
      .catch(function (error) {
        caseCache.loading = false;
        caseCache.promise = null;
        caseCache.error =
          error && error.message === "cases-empty"
            ? "The case file loaded but contained no valid cases."
            : "Design cases could not be loaded. Reconnect and retry; nothing has been lost.";
        return caseCache.list;
      });
    return caseCache.promise;
  }

  function cases() {
    return caseCache.list.slice();
  }

  function caseById(id) {
    for (var i = 0; i < caseCache.list.length; i += 1) {
      if (caseCache.list[i].id === id) return caseCache.list[i];
    }
    return null;
  }

  /* -------------------------------------------------------------- attempts */

  function newId() {
    return "dd_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  function current() {
    var store = readStore();
    return (
      store.attempts.filter(function (attempt) {
        return attempt.status === "running";
      })[0] || null
    );
  }

  function start(caseId, options) {
    var opts = options || {};
    var found = caseById(caseId);
    if (!found) return { ok: false, reason: "unknown-case" };
    var running = current();
    if (running) return { ok: false, reason: "already-running" };
    var store = readStore();
    var attempt = {
      id: newId(),
      caseId: found.id,
      caseTitle: found.title,
      track: found.track,
      startedAt: nowIso(opts.now || new Date()),
      endedAt: null,
      minutes: 0,
      notes: "",
      scores: {},
      percent: null,
      missed: [],
      status: "running"
    };
    store.attempts.unshift(attempt);
    store.attempts = store.attempts.slice(0, MAX_ATTEMPTS);
    persist(store);
    state.view = "attempt";
    state.message = "";
    startTimer(attempt.startedAt);
    refresh();
    return { ok: true, attempt: attempt, case: found };
  }

  function saveNotes(text) {
    var store = readStore();
    var running = current();
    if (!running) return false;
    for (var i = 0; i < store.attempts.length; i += 1) {
      if (store.attempts[i].id === running.id) {
        store.attempts[i].notes = String(text == null ? "" : text).slice(0, MAX_NOTES);
        break;
      }
    }
    return persist(store);
  }

  function finish(options) {
    var opts = options || {};
    var store = readStore();
    var running = current();
    if (!running) return { ok: false, reason: "no-attempt" };
    var found = caseById(running.caseId);
    if (!found) return { ok: false, reason: "unknown-case" };
    var scores = {};
    var total = 0;
    found.rubric.forEach(function (item) {
      var value = Math.round(clamp(opts.scores && opts.scores[item.id], 0, 2));
      scores[item.id] = value;
      total += value;
    });
    var percent = Math.round((total / (found.rubric.length * 2)) * 100);
    var endedAt = nowIso(opts.now || new Date());
    var minutes = Math.max(
      0,
      Math.round((new Date(endedAt).getTime() - new Date(running.startedAt).getTime()) / 60000)
    );
    for (var i = 0; i < store.attempts.length; i += 1) {
      if (store.attempts[i].id === running.id) {
        store.attempts[i] = Object.assign({}, store.attempts[i], {
          endedAt: endedAt,
          minutes: minutes,
          notes: String(opts.notes == null ? store.attempts[i].notes : opts.notes).slice(
            0,
            MAX_NOTES
          ),
          scores: scores,
          percent: percent,
          missed: (Array.isArray(opts.missed) ? opts.missed : [])
            .map(function (item) {
              return oneLine(item, 60);
            })
            .filter(Boolean),
          status: "done"
        });
        break;
      }
    }
    persist(store);
    stopTimer();
    state.view = "result";
    state.message =
      percent >= 80
        ? "Strong attempt (" + percent + "%). Push the follow-up questions next."
        : percent >= 50
          ? "Partial attempt (" +
            percent +
            "%). Turn the missed concepts into cards and retry the case."
          : "Thin attempt (" +
            percent +
            "%). Read one reference, then retry — the rubric is the checklist.";
    state.tone = percent >= 50 ? "success" : "muted";
    refresh();
    return { ok: true, percent: percent, attempt: store.attempts[0] };
  }

  function abandon() {
    var store = readStore();
    var running = current();
    if (!running) return false;
    for (var i = 0; i < store.attempts.length; i += 1) {
      if (store.attempts[i].id === running.id) {
        store.attempts[i].status = "abandoned";
        store.attempts[i].endedAt = nowIso(new Date());
        break;
      }
    }
    persist(store);
    stopTimer();
    state.view = "list";
    state.message = "Attempt discarded. Nothing was scored.";
    state.tone = "muted";
    refresh();
    return true;
  }

  function attempts() {
    return readStore().attempts;
  }

  function stats() {
    var store = readStore();
    var done = store.attempts.filter(function (attempt) {
      return attempt.status === "done" && attempt.percent != null;
    });
    var total = done.reduce(function (sum, attempt) {
      return sum + attempt.percent;
    }, 0);
    var byCase = {};
    done.forEach(function (attempt) {
      byCase[attempt.caseId] = byCase[attempt.caseId] || { attempts: 0, best: 0 };
      byCase[attempt.caseId].attempts += 1;
      byCase[attempt.caseId].best = Math.max(byCase[attempt.caseId].best, attempt.percent);
    });
    return {
      completed: done.length,
      abandoned: store.attempts.filter(function (attempt) {
        return attempt.status === "abandoned";
      }).length,
      average: done.length ? Math.round(total / done.length) : null,
      best: done.length
        ? done.reduce(function (best, attempt) {
            return attempt.percent > best ? attempt.percent : best;
          }, 0)
        : null,
      byCase: byCase,
      notesMinutes: done.reduce(function (sum, attempt) {
        return sum + (attempt.minutes || 0);
      }, 0)
    };
  }

  function addMissedToDeck(attemptId) {
    var store = readStore();
    var attempt =
      store.attempts.filter(function (entry) {
        return entry.id === attemptId;
      })[0] ||
      store.attempts.filter(function (entry) {
        return entry.status === "done";
      })[0];
    if (!attempt) return { ok: false, reason: "no-attempt" };
    if (!attempt.missed.length) return { ok: false, reason: "nothing-missed" };
    if (!window.AriseRecallDeck || typeof window.AriseRecallDeck.addCard !== "function")
      return { ok: false, reason: "no-deck" };
    var added = 0;
    attempt.missed.forEach(function (concept) {
      var result = window.AriseRecallDeck.addCard({
        prompt:
          "Explain “" +
          concept +
          "” and where it appeared in the design of " +
          attempt.caseTitle +
          ".",
        guidance: "Definition, why it matters at scale, and one failure mode if it is missing.",
        topic: attempt.track === "lld" ? "LLD" : "HLD",
        source: "design",
        sourceRef: "design:" + attempt.caseId + ":" + concept
      });
      if (result && result.ok) added += 1;
    });
    return { ok: added > 0, added: added };
  }

  /* ------------------------------------------------------------------- UI */

  var mounted = null;
  var lastSignature = "";
  var notesTimer = null;

  function routeWantsCard() {
    var main = document.getElementById("arise-main");
    var heading = main && main.querySelector("header h1");
    if (!heading) return false;
    return /placement|mock interview/i.test(heading.textContent || "");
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

  function runMuted(fn) {
    var bus = window.__ARISE_MUTATION_BUS__;
    if (bus && typeof bus.mute === "function") return bus.mute(fn);
    return fn();
  }

  function formatClock(seconds) {
    var value = Math.max(0, Math.round(Number(seconds) || 0));
    return Math.floor(value / 60) + ":" + (value % 60 < 10 ? "0" : "") + (value % 60);
  }

  function startTimer(startedAtIso) {
    stopTimer();
    attemptRuntime.startedAt = new Date(startedAtIso).getTime() || Date.now();
    attemptRuntime.timer = setInterval(function () {
      var label = mounted && mounted.querySelector("[data-dd-clock]");
      if (!label) return;
      label.textContent = formatClock((Date.now() - attemptRuntime.startedAt) / 1000);
    }, 1000);
  }

  function stopTimer() {
    if (attemptRuntime.timer) {
      clearInterval(attemptRuntime.timer);
      attemptRuntime.timer = null;
    }
  }

  function caseListHtml() {
    var list = caseCache.list.filter(function (item) {
      return state.filter === "all" || item.track === state.filter;
    });
    if (caseCache.error)
      return (
        '<div class="dd-empty"><div class="dd-empty-title">Cases unavailable</div><p>' +
        escapeHtml(caseCache.error) +
        '</p><button type="button" class="dd-btn" data-dd-action="reload-cases">Retry</button></div>'
      );
    if (!caseCache.list.length)
      return '<div class="dd-empty"><div class="dd-empty-title">Loading cases…</div><p>The case file is fetched once and cached by the browser.</p></div>';
    if (!list.length)
      return '<div class="dd-empty"><div class="dd-empty-title">No cases in this track.</div></div>';
    return (
      // Shared ARISE pill rail (styles/widget-nav.css) for the track filter,
      // keeping segmented-control semantics: role=group + aria-pressed.
      '<div class="wnav dd-filters" role="group" aria-label="Filter cases by track">' +
      [
        ["all", "All"],
        ["hld", "High-level design"],
        ["lld", "Low-level design"]
      ]
        .map(function (entry) {
          return (
            '<button type="button" class="wnav-pill' +
            (state.filter === entry[0] ? " wnav-pill-active" : "") +
            '" aria-pressed="' +
            (state.filter === entry[0]) +
            '" data-dd-action="filter" data-track="' +
            entry[0] +
            '">' +
            entry[1] +
            "</button>"
          );
        })
        .join("") +
      "</div>" +
      '<ul class="dd-case-list">' +
      list
        .map(function (item) {
          return (
            '<li class="dd-case"><div><div class="dd-case-title">' +
            escapeHtml(item.title) +
            ' <span class="dd-chip">' +
            escapeHtml(item.track) +
            '</span> <span class="dd-chip dd-chip-quiet">' +
            escapeHtml(item.difficulty) +
            "</span></div>" +
            '<p class="dd-dim dd-small">' +
            escapeHtml(item.prompt) +
            " · " +
            item.rubric.length +
            " rubric items · " +
            item.minutes +
            " min suggestion</p></div>" +
            '<button type="button" class="dd-btn dd-btn-primary" data-dd-action="start" data-case="' +
            escapeHtml(item.id) +
            '">Start</button></li>'
          );
        })
        .join("") +
      "</ul>"
    );
  }

  function attemptHtml(attempt) {
    var found = caseById(attempt.caseId);
    if (!found)
      return '<div class="dd-empty"><div class="dd-empty-title">This case is no longer available.</div><p>Finish or discard the attempt below.</p></div>';
    return (
      '<div class="dd-attempt">' +
      '<div class="dd-attempt-head"><div><div class="dd-case-title">' +
      escapeHtml(found.title) +
      '</div><div class="dd-dim dd-small">' +
      escapeHtml(found.track) +
      " · " +
      escapeHtml(found.difficulty) +
      " · started " +
      escapeHtml(new Date(attempt.startedAt).toLocaleString()) +
      "</div></div>" +
      '<div class="dd-clock" data-dd-clock aria-label="Attempt time">' +
      formatClock((Date.now() - new Date(attempt.startedAt).getTime()) / 1000) +
      "</div></div>" +
      '<p class="dd-prompt">' +
      escapeHtml(found.prompt) +
      "</p>" +
      '<div class="dd-two-col"><div><h3 class="dd-h3">Functional requirements</h3><ul class="dd-list">' +
      found.functional.map(item => "<li>" + escapeHtml(item) + "</li>").join("") +
      '</ul></div><div><h3 class="dd-h3">Non-functional constraints</h3><ul class="dd-list">' +
      found.nonFunctional.map(item => "<li>" + escapeHtml(item) + "</li>").join("") +
      "</ul></div></div>" +
      '<label class="dd-label">Your design notes (autosaved to this device)' +
      '<textarea data-dd-notes rows="7" maxlength="4000" placeholder="Capacity, API, storage, hot path, failure modes…">' +
      escapeHtml(attempt.notes) +
      "</textarea></label>" +
      '<h3 class="dd-h3">Score each rubric item after you finish</h3>' +
      '<div class="dd-rubric">' +
      found.rubric
        .map(function (item) {
          return (
            '<fieldset class="dd-rubric-item"><legend>' +
            escapeHtml(item.label) +
            '</legend><ul class="dd-anchors">' +
            item.anchors.map(anchor => "<li>" + escapeHtml(anchor) + "</li>").join("") +
            '</ul><div class="dd-scale" role="radiogroup" aria-label="' +
            escapeHtml(item.label) +
            '">' +
            [
              [0, "Not covered"],
              [1, "Partial"],
              [2, "Covered"]
            ]
              .map(function (option) {
                return (
                  '<label class="dd-scale-option"><input type="radio" name="dd-' +
                  escapeHtml(item.id) +
                  '" value="' +
                  option[0] +
                  '" data-dd-score data-rubric="' +
                  escapeHtml(item.id) +
                  '"' +
                  ((attempt.scores[item.id] || 0) === option[0] ? " checked" : "") +
                  "> " +
                  option[1] +
                  "</label>"
                );
              })
              .join("") +
            "</div></fieldset>"
          );
        })
        .join("") +
      "</div>" +
      (found.concepts.length
        ? '<fieldset class="dd-rubric-item"><legend>Concepts you could not explain</legend><div class="dd-concepts">' +
          found.concepts
            .map(function (concept) {
              return (
                '<label class="dd-concept"><input type="checkbox" data-dd-missed value="' +
                escapeHtml(concept) +
                '"' +
                (attempt.missed.indexOf(concept) >= 0 ? " checked" : "") +
                "> " +
                escapeHtml(concept) +
                "</label>"
              );
            })
            .join("") +
          "</div></fieldset>"
        : "") +
      '<div class="dd-actions"><button type="button" class="dd-btn dd-btn-primary" data-dd-action="finish">Finish and score</button>' +
      '<button type="button" class="dd-btn dd-btn-danger" data-dd-action="abandon">Discard attempt</button></div>' +
      "</div>"
    );
  }

  function resultHtml() {
    var store = readStore();
    var attempt =
      store.attempts.filter(function (entry) {
        return entry.status === "done";
      })[0] || null;
    if (!attempt)
      return '<p class="dd-dim dd-small">No scored attempt yet. Finish one to see the breakdown.</p>';
    var found = caseById(attempt.caseId);
    if (!found) return "";
    return (
      '<div class="dd-result"><div class="dd-result-head"><strong>Last attempt: ' +
      escapeHtml(found.title) +
      '</strong><span class="dd-score">' +
      attempt.percent +
      "%</span></div>" +
      '<ul class="dd-scores">' +
      found.rubric
        .map(function (item) {
          var value = attempt.scores[item.id] || 0;
          return (
            "<li><span>" +
            escapeHtml(item.label) +
            '</span><span class="dd-score-cell" data-score="' +
            value +
            '">' +
            (value === 2 ? "Covered" : value === 1 ? "Partial" : "Missed") +
            "</span></li>"
          );
        })
        .join("") +
      "</ul>" +
      (attempt.missed.length
        ? '<div class="dd-actions"><button type="button" class="dd-btn dd-btn-primary" data-dd-action="add-deck" data-attempt="' +
          escapeHtml(attempt.id) +
          '">Add ' +
          attempt.missed.length +
          (attempt.missed.length === 1 ? " missed concept" : " missed concepts") +
          " to Recall Deck</button></div>"
        : "") +
      (found.followUps.length
        ? '<details class="dd-follow"><summary>Follow-up questions for the next attempt</summary><ul class="dd-list">' +
          found.followUps.map(item => "<li>" + escapeHtml(item) + "</li>").join("") +
          "</ul></details>"
        : "") +
      "</div>"
    );
  }

  function historyHtml() {
    var store = readStore();
    var done = store.attempts.filter(function (attempt) {
      return attempt.status === "done";
    });
    if (!done.length) return "";
    var info = stats();
    return (
      '<div class="dd-history"><div class="dd-history-head"><h3 class="dd-h3">History</h3>' +
      '<span class="dd-dim dd-small">' +
      info.completed +
      " scored · average " +
      (info.average == null ? "—" : info.average + "%") +
      " · " +
      info.notesMinutes +
      " min</span></div>" +
      '<table class="dd-table"><thead><tr><th scope="col">When</th><th scope="col">Case</th><th scope="col">Score</th><th scope="col">Minutes</th></tr></thead><tbody>' +
      done
        .slice(0, 10)
        .map(function (attempt) {
          return (
            "<tr><td>" +
            escapeHtml(attempt.endedAt ? new Date(attempt.endedAt).toLocaleDateString() : "—") +
            "</td><td>" +
            escapeHtml(attempt.caseTitle) +
            "</td><td>" +
            (attempt.percent == null ? "—" : attempt.percent + "%") +
            "</td><td>" +
            attempt.minutes +
            "</td></tr>"
          );
        })
        .join("") +
      "</tbody></table></div>"
    );
  }

  function shellHtml() {
    var running = current();
    return (
      '<div class="dd-head"><div><h2 class="dd-title" id="dd-title">Design Drill</h2>' +
      '<p class="dd-sub">Timed high-level and low-level design practice with an anchored rubric you score yourself. ' +
      "Arise does not grade your design and does not store a model answer.</p></div></div>" +
      (state.message
        ? '<p class="dd-notice" data-tone="' +
          escapeHtml(state.tone) +
          '" role="status" aria-live="polite">' +
          escapeHtml(state.message) +
          "</p>"
        : "") +
      (running
        ? attemptHtml(running)
        : (state.view === "result" ? resultHtml() : "") + caseListHtml()) +
      historyHtml()
    );
  }

  function signature() {
    var store = readStore();
    var running = current();
    return [
      state.message,
      state.tone,
      state.filter,
      state.view,
      caseCache.list.length,
      caseCache.error,
      running ? running.id : "none",
      store.attempts.length,
      store.attempts[0] ? store.attempts[0].percent : ""
    ].join("|");
  }

  function render() {
    if (!mounted) return;
    var body = mounted.querySelector(".dd-shell");
    if (!body) return;
    var sig = signature();
    if (sig === lastSignature && body.childElementCount) return;
    lastSignature = sig;
    var html = shellHtml();
    runMuted(function () {
      body.innerHTML = html;
    });
  }

  function refresh() {
    lastSignature = "";
    render();
  }

  function currentScores() {
    var scores = {};
    if (!mounted) return scores;
    Array.prototype.forEach.call(mounted.querySelectorAll("[data-dd-score]"), function (input) {
      if (input.checked) scores[input.getAttribute("data-rubric")] = Number(input.value);
    });
    return scores;
  }

  function currentMissed() {
    if (!mounted) return [];
    return Array.prototype.map
      .call(mounted.querySelectorAll("[data-dd-missed]"), function (input) {
        return input.checked ? input.value : "";
      })
      .filter(Boolean);
  }

  function currentNotes() {
    var area = mounted && mounted.querySelector("[data-dd-notes]");
    return area ? area.value : "";
  }

  function onClick(event) {
    var control =
      event.target && event.target.closest ? event.target.closest("[data-dd-action]") : null;
    if (!control || !mounted || !mounted.contains(control)) return;
    var action = control.getAttribute("data-dd-action");
    if (action === "filter") {
      state.filter = control.getAttribute("data-track");
      refresh();
      return;
    }
    if (action === "start") {
      var started = start(control.getAttribute("data-case"));
      if (!started.ok) {
        state.message =
          started.reason === "already-running"
            ? "Finish the attempt already in progress before starting another."
            : "That case is unavailable.";
        state.tone = "danger";
        refresh();
      }
      return;
    }
    if (action === "finish") {
      var result = finish({
        scores: currentScores(),
        notes: currentNotes(),
        missed: currentMissed()
      });
      if (!result.ok) {
        state.message = "There is no attempt in progress.";
        state.tone = "danger";
        refresh();
      }
      return;
    }
    if (action === "abandon") {
      if (!window.confirm("Discard this attempt without scoring it?")) return;
      abandon();
      return;
    }
    if (action === "add-deck") {
      var handoff = addMissedToDeck(control.getAttribute("data-attempt"));
      state.message = handoff.ok
        ? "Added " + handoff.added + " concept card(s) to the Recall Deck."
        : handoff.reason === "nothing-missed"
          ? "No missed concepts were recorded for that attempt."
          : handoff.reason === "no-deck"
            ? "Recall Deck is not loaded in this session."
            : "Nothing could be added.";
      state.tone = handoff.ok ? "success" : "muted";
      refresh();
      return;
    }
    if (action === "reload-cases") {
      caseCache.promise = null;
      loadCases().then(function () {
        refresh();
      });
      refresh();
    }
  }

  function onInput(event) {
    var target = event.target;
    if (!target || !target.hasAttribute) return;
    if (target.hasAttribute("data-dd-notes")) {
      if (notesTimer) clearTimeout(notesTimer);
      var value = target.value;
      notesTimer = setTimeout(function () {
        notesTimer = null;
        // Persist quietly: re-rendering here would throw away the rubric
        // selections the user has already made in this attempt.
        saveNotes(value);
      }, 600);
    }
  }

  function mount() {
    if (!routeWantsCard()) return false;
    var host = stack();
    if (!host) return false;
    if (!mounted || !mounted.isConnected) {
      mounted = document.createElement("section");
      mounted.id = ROOT_ID;
      mounted.className = "glass-card rounded-2xl p-5 dd-card";
      mounted.setAttribute("aria-labelledby", "dd-title");
      mounted.setAttribute("data-arise-bus-idle", "1");
      mounted.innerHTML = '<div class="dd-shell"></div>';
      mounted.addEventListener("click", onClick);
      mounted.addEventListener("input", onInput);
      lastSignature = "";
      loadCases().then(function () {
        refresh();
      });
    }
    if (mounted.parentElement !== host) {
      runMuted(function () {
        host.appendChild(mounted);
      });
    }
    var running = current();
    if (running && !attemptRuntime.timer) startTimer(running.startedAt);
    render();
    if (
      state.view === "list" &&
      !current() &&
      !mounted.querySelector(".dd-case-list") &&
      !mounted.querySelector(".dd-empty")
    )
      refresh();
    return true;
  }

  function unmount() {
    stopTimer();
    if (notesTimer) {
      clearTimeout(notesTimer);
      notesTimer = null;
    }
    if (mounted && mounted.parentNode) {
      runMuted(function () {
        if (mounted && mounted.parentNode) mounted.parentNode.removeChild(mounted);
      });
    }
    mounted = null;
    lastSignature = "";
  }

  function reduceMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (error) {
      return false;
    }
  }

  function open() {
    var host = stack();
    if (host && (!mounted || !mounted.isConnected)) mount();
    if (mounted && mounted.scrollIntoView) {
      try {
        mounted.scrollIntoView({
          block: "center",
          behavior: reduceMotion() ? "auto" : "smooth"
        });
      } catch (error) {
        mounted.scrollIntoView();
      }
    }
    return !!mounted;
  }

  /* ------------------------------------------------------------------ boot */

  var pending = null;

  function tick() {
    try {
      if (routeWantsCard()) mount();
      else if (mounted && mounted.isConnected) unmount();
    } catch (error) {
      if (window.__ariseReportWidgetError) window.__ariseReportWidgetError("design-drill", error);
    }
  }

  function schedule() {
    if (pending) return;
    pending = setTimeout(function () {
      pending = null;
      tick();
    }, 240);
  }

  function startBoot() {
    tick();
    if (typeof MutationObserver === "function" && document.body) {
      new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    }
  }

  window.AriseDesignDrill = {
    storageKey: STORE_KEY,
    apiVersion: 1,
    casesUrl: CASES_URL,
    cases: cases,
    loadCases: loadCases,
    start: start,
    current: current,
    saveNotes: saveNotes,
    finish: finish,
    abandon: abandon,
    attempts: attempts,
    stats: stats,
    addMissedToDeck: addMissedToDeck,
    mount: mount,
    unmount: unmount,
    refresh: refresh,
    open: open
  };

  if (document.body) startBoot();
  else document.addEventListener("DOMContentLoaded", startBoot);
})();
