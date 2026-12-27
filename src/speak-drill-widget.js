/* ==========================================================================
   Speak Drill (src/speak-drill-widget.js)
   --------------------------------------------------------------------------
   The Mock Interview Loop is deliberately text-only and self-scored. Real
   placement rounds are spoken, and nothing in the workspace measured how an
   answer sounded: pace, filler words, long pauses, or how long it took to start
   answering.

   This module adds that practice surface without an AI grader, without sending
   audio anywhere, and without inventing numbers:

     * audio is captured by the browser's SpeechRecognition and never uploaded;
     * only the transcript text is ever stored, and only when the user turns
       "save transcript" on (default off);
     * pace, fillers, pauses and time-to-first-sentence are computed on-device
       from the transcript and its event timestamps;
     * browsers without speech recognition still get a timed answer loop and are
       told plainly that no delivery metrics are available — it never reports a
       fabricated 0 wpm.

     reads (never writes)
       window.AriseMockInterview.buildQuestions()   question bank + weak-topic bias
       window.AriseMockInterview.settings()         last interview type
       window.AriseRecallDeck.addCard()             "turn a missed point into a card"

     owns
       arise-speak-drill-v1 (schemaVersion 1)
         settings: { mode, count, seconds, saveTranscript, lang }
         current:  the in-progress or last session (bounded transcript)
         history:  bounded 20 delivery summaries

   Public API (window.AriseSpeakDrill)
   -----------------------------------
     storageKey
     available()                      -> { speech, reason }
     analyze(text, timing)            -> metrics (pure)
     questions(mode)                  -> [{ prompt, topic, guidance }]
     settings() / saveSettings(patch)
     start({ mode, prompt, seconds, now })
     stop({ now }) / abandon()
     current() / history() / clearHistory()
     mount() / unmount() / refresh() / open()
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseSpeakDrill) return;

  var STORE_KEY = "arise-speak-drill-v1";
  var SCHEMA_VERSION = 1;
  var MAX_HISTORY = 20;
  var MAX_TRANSCRIPT = 6000;
  var ROOT_ID = "speak-drill-card";

  var FILLERS = [
    "um",
    "uh",
    "erm",
    "like",
    "basically",
    "literally",
    "actually",
    "you know",
    "i mean",
    "sort of",
    "kind of"
  ];
  var SHORT_ANSWER_SECONDS = 5;

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function clamp(value, min, max) {
    var number = Number(value);
    if (!isFinite(number)) number = min;
    return Math.min(max, Math.max(min, number));
  }

  function oneLine(value, max) {
    return String(value == null ? "" : value)
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max);
  }

  function nowDate(value) {
    var date = value instanceof Date ? value : new Date(value == null ? Date.now() : value);
    return isNaN(date.getTime()) ? new Date() : date;
  }

  function readStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return blankStore();
      var parsed = JSON.parse(raw);
      return normalizeStore(parsed);
    } catch (error) {
      return blankStore();
    }
  }

  function blankStore() {
    return {
      schemaVersion: SCHEMA_VERSION,
      settings: { mode: "hr", count: 3, seconds: 120, saveTranscript: false, lang: "" },
      current: null,
      history: []
    };
  }

  function normalizeMetrics(raw) {
    if (!raw || typeof raw !== "object") return null;
    var words = Number(raw.words);
    var wpm = Number(raw.wpm);
    return {
      words: isFinite(words) ? Math.max(0, Math.round(words)) : null,
      wpm: isFinite(wpm) && wpm > 0 ? Math.round(wpm) : null,
      fillers: isFinite(Number(raw.fillers)) ? Math.max(0, Math.round(Number(raw.fillers))) : null,
      fillerRate: isFinite(Number(raw.fillerRate))
        ? Math.max(0, Math.round(Number(raw.fillerRate)))
        : null,
      longestPauseMs: isFinite(Number(raw.longestPauseMs))
        ? Math.max(0, Math.round(Number(raw.longestPauseMs)))
        : null,
      firstSentenceMs: isFinite(Number(raw.firstSentenceMs))
        ? Math.max(0, Math.round(Number(raw.firstSentenceMs)))
        : null,
      durationSec: isFinite(Number(raw.durationSec))
        ? Math.max(0, Math.round(Number(raw.durationSec)))
        : null,
      measuredSpeech: raw.measuredSpeech === true
    };
  }

  function normalizeSession(raw) {
    if (!raw || typeof raw !== "object") return null;
    var status =
      raw.status === "running" || raw.status === "done" || raw.status === "abandoned"
        ? raw.status
        : "done";
    return {
      id:
        typeof raw.id === "string" && raw.id
          ? raw.id.slice(0, 60)
          : "session_" + Date.now().toString(36),
      mode:
        raw.mode === "technical" || raw.mode === "project" || raw.mode === "hr" ? raw.mode : "hr",
      prompt: oneLine(raw.prompt, 600),
      topic: oneLine(raw.topic, 80),
      guidance: oneLine(raw.guidance, 400),
      seconds: Math.round(clamp(raw.seconds == null ? 120 : raw.seconds, 30, 900)),
      startedAt: typeof raw.startedAt === "string" ? raw.startedAt : null,
      endedAt: typeof raw.endedAt === "string" ? raw.endedAt : null,
      status: status,
      transcript: String(raw.transcript == null ? "" : raw.transcript).slice(0, MAX_TRANSCRIPT),
      metrics: normalizeMetrics(raw.metrics)
    };
  }

  function normalizeStore(raw) {
    var store = blankStore();
    if (!raw || typeof raw !== "object") return store;
    var settings = raw.settings && typeof raw.settings === "object" ? raw.settings : {};
    store.settings.mode =
      settings.mode === "technical" || settings.mode === "project" ? settings.mode : "hr";
    store.settings.count = Math.round(clamp(settings.count == null ? 3 : settings.count, 1, 10));
    store.settings.seconds = Math.round(
      clamp(settings.seconds == null ? 120 : settings.seconds, 30, 900)
    );
    store.settings.saveTranscript = settings.saveTranscript === true;
    store.settings.lang = typeof settings.lang === "string" ? settings.lang.slice(0, 20) : "";
    store.current = normalizeSession(raw.current);
    store.history = (Array.isArray(raw.history) ? raw.history : [])
      .map(normalizeSession)
      .filter(Boolean)
      .slice(0, MAX_HISTORY);
    // A session left "running" from a previous page load is not still running.
    if (store.current && store.current.status === "running") {
      var started = store.current.startedAt ? new Date(store.current.startedAt).getTime() : 0;
      if (!started || Date.now() - started > (store.current.seconds + 60) * 1000) {
        store.current.status = "abandoned";
        store.current.endedAt = store.current.endedAt || new Date().toISOString();
      }
    }
    return store;
  }

  function persist(store) {
    var bounded = {
      schemaVersion: SCHEMA_VERSION,
      settings: store.settings,
      current: store.current
        ? Object.assign({}, store.current, {
            transcript: store.settings.saveTranscript
              ? store.current.transcript.slice(0, MAX_TRANSCRIPT)
              : ""
          })
        : null,
      history: store.history.slice(0, MAX_HISTORY).map(function (entry) {
        return Object.assign({}, entry, {
          transcript: store.settings.saveTranscript ? entry.transcript.slice(0, MAX_TRANSCRIPT) : ""
        });
      })
    };
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(bounded));
      return true;
    } catch (error) {
      state.message = "Could not save: browser storage is full. Export a backup, then free space.";
      state.tone = "danger";
      return false;
    }
  }

  /* ------------------------------------------------------------- analysis */

  // Pure. `timing` carries what the browser actually measured; anything absent
  // stays null instead of being reported as zero.
  function analyze(text, timing) {
    var source = timing && typeof timing === "object" ? timing : {};
    var transcript = String(text == null ? "" : text).trim();
    var words = transcript ? transcript.split(/\s+/).filter(Boolean) : [];
    var durationSec = isFinite(Number(source.durationSec))
      ? Math.max(0, Number(source.durationSec))
      : null;
    var measuredSpeech = source.measuredSpeech === true;
    var counts = {};
    var total = 0;
    if (words.length) {
      var lower =
        " " +
        transcript
          .toLowerCase()
          .replace(/[^a-z0-9' ]+/g, " ")
          .replace(/\s+/g, " ") +
        " ";
      FILLERS.forEach(function (filler) {
        var pattern = " " + filler + " ";
        var count = lower.split(pattern).length - 1;
        if (count > 0) {
          counts[filler] = count;
          total += count;
        }
      });
    }
    var wpm =
      measuredSpeech && durationSec && durationSec >= SHORT_ANSWER_SECONDS && words.length
        ? Math.round((words.length / durationSec) * 60)
        : null;
    return {
      words: words.length,
      wpm: wpm,
      fillers: total,
      fillerRate: words.length ? Math.round((total / words.length) * 100) : null,
      fillerBreakdown: counts,
      longestPauseMs: isFinite(Number(source.longestPauseMs))
        ? Math.max(0, Math.round(Number(source.longestPauseMs)))
        : null,
      firstSentenceMs: isFinite(Number(source.firstSentenceMs))
        ? Math.max(0, Math.round(Number(source.firstSentenceMs)))
        : null,
      durationSec: durationSec == null ? null : Math.round(durationSec),
      measuredSpeech: measuredSpeech
    };
  }

  function paceLabel(wpm) {
    if (wpm == null) return "Not measured in this browser";
    if (wpm < 90) return "Slow — aim for 110-150 words per minute";
    if (wpm > 170) return "Fast — the listener needs breathing room";
    return "In the comfortable 90-170 range";
  }

  function speechCtor() {
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }

  function available() {
    var ctor = speechCtor();
    if (!ctor)
      return {
        speech: false,
        reason:
          "This browser has no SpeechRecognition API. The timer still works; delivery metrics are unavailable."
      };
    if (typeof window.isSecureContext === "boolean" && !window.isSecureContext)
      return { speech: false, reason: "Speech input needs HTTPS or localhost." };
    return { speech: true, reason: "" };
  }

  /* ------------------------------------------------------------- questions */

  function fallbackQuestions(mode) {
    var bank = {
      hr: [
        { prompt: "Tell me about yourself in ninety seconds.", topic: "HR" },
        { prompt: "Describe a time you disagreed with a teammate. What did you do?", topic: "HR" },
        { prompt: "Why should we hire you for this role?", topic: "HR" }
      ],
      technical: [
        { prompt: "Explain a project you built and the hardest bug in it.", topic: "Technical" },
        {
          prompt: "How would you explain your favourite data structure to a junior?",
          topic: "Technical"
        },
        { prompt: "Walk through the trade-offs in a design decision you made.", topic: "Technical" }
      ],
      project: [
        {
          prompt: "Defend a technical choice in your project against an alternative.",
          topic: "Project"
        },
        {
          prompt: "What would you change if this project had ten thousand users?",
          topic: "Project"
        },
        {
          prompt: "Which part of your project are you least confident about, and why?",
          topic: "Project"
        }
      ]
    };
    return (bank[mode] || bank.hr).map(function (entry) {
      return { prompt: entry.prompt, topic: entry.topic, guidance: "" };
    });
  }

  function questions(mode) {
    var wanted = mode === "technical" || mode === "project" ? mode : "hr";
    var api = window.AriseMockInterview;
    if (api && typeof api.buildQuestions === "function") {
      try {
        var built = api.buildQuestions({ type: wanted, count: 10, now: new Date() });
        if (Array.isArray(built) && built.length) {
          return built.map(function (item) {
            return {
              prompt: oneLine(item.prompt, 600),
              topic: oneLine(item.topic || wanted, 80),
              guidance: oneLine(item.guidance, 400)
            };
          });
        }
      } catch (error) {
        /* fall through to the honest local bank */
      }
    }
    return fallbackQuestions(wanted);
  }

  /* ------------------------------------------------------------- runtime */

  var state = {
    message: "",
    tone: "muted",
    running: false,
    session: null,
    partial: "",
    startedMs: 0,
    endsMs: 0,
    lastFinalAt: 0,
    firstFinalAt: 0,
    longestPauseMs: null,
    recognition: null,
    timer: null,
    speechError: ""
  };

  function settings() {
    return readStore().settings;
  }

  function saveSettings(patch) {
    var store = readStore();
    var source = patch && typeof patch === "object" ? patch : {};
    if (source.mode === "hr" || source.mode === "technical" || source.mode === "project")
      store.settings.mode = source.mode;
    if (source.count != null) store.settings.count = Math.round(clamp(source.count, 1, 10));
    if (source.seconds != null) store.settings.seconds = Math.round(clamp(source.seconds, 30, 900));
    if (source.saveTranscript != null)
      store.settings.saveTranscript = source.saveTranscript === true;
    if (typeof source.lang === "string") store.settings.lang = source.lang.slice(0, 20);
    persist(store);
    return store.settings;
  }

  function newSessionId() {
    return "speak_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  function pickPrompt(mode, explicitPrompt) {
    if (explicitPrompt && String(explicitPrompt).trim()) {
      return { prompt: oneLine(explicitPrompt, 600), topic: mode, guidance: "" };
    }
    var list = questions(mode);
    return (
      list[Math.floor(Math.random() * Math.max(1, list.length))] || {
        prompt: "",
        topic: mode,
        guidance: ""
      }
    );
  }

  function clearTimer() {
    if (state.timer) {
      clearInterval(state.timer);
      state.timer = null;
    }
  }

  function stopRecognition() {
    if (!state.recognition) return;
    try {
      state.recognition.onresult = null;
      state.recognition.onerror = null;
      state.recognition.onend = null;
      state.recognition.stop();
    } catch (error) {
      /* already stopped */
    }
    state.recognition = null;
  }

  function start(options) {
    var opts = options || {};
    if (state.running) return { ok: false, reason: "running" };
    var store = readStore();
    var mode =
      opts.mode === "technical" || opts.mode === "project" ? opts.mode : store.settings.mode;
    var seconds = Math.round(
      clamp(opts.seconds == null ? store.settings.seconds : opts.seconds, 30, 900)
    );
    var picked = pickPrompt(mode, opts.prompt);
    var now = nowDate(opts.now);
    var session = {
      id: newSessionId(),
      mode: mode,
      prompt: picked.prompt,
      topic: picked.topic,
      guidance: picked.guidance,
      seconds: seconds,
      startedAt: now.toISOString(),
      endedAt: null,
      status: "running",
      transcript: "",
      metrics: null
    };
    state.session = session;
    state.running = true;
    state.partial = "";
    state.startedMs = now.getTime();
    state.endsMs = state.startedMs + seconds * 1000;
    state.lastFinalAt = 0;
    state.firstFinalAt = 0;
    state.longestPauseMs = null;
    state.speechError = "";
    setMessage("Recording. Answer out loud — the transcript stays on this device.", "muted");
    store.current = session;
    persist(store);
    state.recognition = startRecognition(mode);
    clearTimer();
    state.timer = setInterval(function () {
      if (!state.running) return;
      var remaining = Math.max(0, Math.ceil((state.endsMs - Date.now()) / 1000));
      var label = document.querySelector("[data-sd-countdown]");
      if (label) label.textContent = formatClock(remaining);
      if (remaining <= 0) stop({ now: new Date() });
      else updateLive();
    }, 500);
    refresh();
    return { ok: true, session: session };
  }

  function startRecognition(mode) {
    var ctor = speechCtor();
    if (!ctor) return null;
    var lang = readStore().settings.lang || (navigator && navigator.language) || "en-US";
    var recognition;
    try {
      recognition = new ctor();
    } catch (error) {
      state.speechError = "Speech recognition could not start.";
      return null;
    }
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onresult = function (event) {
      if (!state.running) return;
      var finalText = "";
      var interimText = "";
      for (var i = event.resultIndex; i < event.results.length; i += 1) {
        var result = event.results[i];
        var text = result[0] && result[0].transcript ? result[0].transcript : "";
        if (result.isFinal) {
          finalText += text;
          var stamp = Number(event.timeStamp) || Date.now();
          if (!state.firstFinalAt) state.firstFinalAt = stamp;
          else if (state.lastFinalAt) {
            var gap = stamp - state.lastFinalAt;
            if (isFinite(gap) && gap > 0) {
              state.longestPauseMs = Math.max(state.longestPauseMs || 0, Math.round(gap));
            }
          }
          state.lastFinalAt = stamp;
        } else {
          interimText += text;
        }
      }
      if (finalText) {
        state.session.transcript = (state.session.transcript + " " + finalText)
          .trim()
          .slice(0, MAX_TRANSCRIPT);
        state.partial = "";
      } else {
        state.partial = oneLine(interimText, 300);
      }
      updateLive();
    };
    recognition.onerror = function (event) {
      var code = event && event.error ? event.error : "unknown";
      if (code === "no-speech" || code === "aborted") return;
      state.speechError =
        code === "not-allowed" || code === "service-not-allowed"
          ? "Microphone permission was blocked. The timer keeps running, but nothing is transcribed."
          : "Speech recognition stopped (" + code + "). The timer is still running.";
      updateLive();
    };
    recognition.onend = function () {
      if (!state.running) return;
      // Chrome ends recognition on a pause. Restart while the timer still runs.
      try {
        recognition.start();
      } catch (error) {
        /* will restart on the next explicit start */
      }
    };
    try {
      recognition.start();
    } catch (error) {
      state.speechError = "Speech recognition could not start. The timer still works.";
      return null;
    }
    return recognition;
  }

  function metricsForSession(session, durationSec) {
    return analyze(session.transcript, {
      measuredSpeech: durationSec != null && state.firstFinalAt > 0,
      durationSec: durationSec,
      longestPauseMs: state.longestPauseMs,
      firstSentenceMs: state.firstFinalAt
        ? Math.max(0, Math.round(state.firstFinalAt - state.startedMs))
        : null
    });
  }

  function stop(options) {
    if (!state.running || !state.session) return { ok: false, reason: "idle" };
    var opts = options || {};
    var now = nowDate(opts.now);
    var endedMs = Math.min(now.getTime(), state.endsMs + 60000);
    var durationSec = Math.max(1, Math.round((endedMs - state.startedMs) / 1000));
    stopRecognition();
    clearTimer();
    state.running = false;
    var session = state.session;
    session.status = "done";
    session.endedAt = now.toISOString();
    session.metrics = metricsForSession(session, durationSec);
    var store = readStore();
    store.current = session;
    store.history.unshift(session);
    store.history = store.history.slice(0, MAX_HISTORY);
    // persist() strips the transcript when saving is off; state.session keeps it
    // in memory for this page view only, never on disk.
    persist(store);
    setMessage(
      session.metrics.measuredSpeech
        ? "Answer recorded. Review the delivery numbers below."
        : "Answer timed. This browser did not transcribe speech, so pace and fillers are not shown.",
      "success"
    );
    state.partial = "";
    refresh();
    return { ok: true, session: session };
  }

  function abandon() {
    if (!state.running) return false;
    stopRecognition();
    clearTimer();
    state.running = false;
    var store = readStore();
    if (state.session) {
      state.session.status = "abandoned";
      state.session.endedAt = new Date().toISOString();
      store.current = state.session;
      persist(store);
    }
    state.session = null;
    setMessage("Drill stopped. Nothing was recorded.", "muted");
    refresh();
    return true;
  }

  function current() {
    return state.session || readStore().current;
  }

  function history() {
    return readStore().history;
  }

  function clearHistory() {
    var store = readStore();
    store.history = [];
    if (store.current && store.current.status !== "running") store.current = null;
    persist(store);
    refresh();
    return true;
  }

  function setMessage(message, tone) {
    state.message = String(message || "");
    state.tone = tone || "muted";
  }

  function formatClock(seconds) {
    var value = Math.max(0, Math.round(Number(seconds) || 0));
    var minutes = Math.floor(value / 60);
    var rest = value % 60;
    return minutes + ":" + (rest < 10 ? "0" : "") + rest;
  }

  /* -------------------------------------------------------------------- UI */

  var mounted = null;
  var lastSignature = "";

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

  function metricsHtml(metrics, session) {
    if (!metrics) return "";
    var rows = [
      ["Time used", metrics.durationSec == null ? "—" : formatClock(metrics.durationSec)],
      ["Words", metrics.words == null ? "—" : String(metrics.words)],
      ["Pace", metrics.wpm == null ? "Not measured" : metrics.wpm + " wpm"],
      ["Pace verdict", paceLabel(metrics.wpm)],
      [
        "Filler words",
        metrics.fillers == null
          ? "—"
          : String(metrics.fillers) +
            (metrics.fillerRate == null ? "" : " (" + metrics.fillerRate + "% of words)")
      ],
      [
        "Longest pause",
        metrics.longestPauseMs == null
          ? "Not measured"
          : (metrics.longestPauseMs / 1000).toFixed(1) + "s"
      ],
      [
        "Time to first sentence",
        metrics.firstSentenceMs == null
          ? "Not measured"
          : (metrics.firstSentenceMs / 1000).toFixed(1) + "s"
      ]
    ];
    return (
      '<div class="sd-metrics"><h3 class="sd-h3">Delivery</h3><dl class="sd-metric-list">' +
      rows
        .map(function (row) {
          return (
            "<div><dt>" + escapeHtml(row[0]) + "</dt><dd>" + escapeHtml(row[1]) + "</dd></div>"
          );
        })
        .join("") +
      "</dl>" +
      (metrics.measuredSpeech
        ? ""
        : '<p class="sd-muted sd-small">No transcript was produced, so pace, fillers and pauses are genuinely unknown. Arise does not estimate them.</p>') +
      '<div class="sd-actions">' +
      (session && session.guidance
        ? '<button type="button" class="sd-btn" data-sd-action="add-card">Add missed point as a Recall Deck card</button>'
        : '<button type="button" class="sd-btn" data-sd-action="add-card">Save this question to the Recall Deck</button>') +
      '<button type="button" class="sd-btn" data-sd-action="again">Answer another question</button>' +
      "</div>" +
      (window.AriseRecallDeck && !session.transcript
        ? '<p class="sd-muted sd-small">Transcript saving is off, so only the numbers above are kept.</p>'
        : "") +
      "</div>"
    );
  }

  function historyHtml() {
    var list = history();
    if (!list.length)
      return '<p class="sd-muted sd-small">No drills yet. Start with one answer — ninety seconds is enough to hear the difference.</p>';
    return (
      '<table class="sd-table"><caption class="sd-h3">Recent drills</caption><thead><tr>' +
      '<th scope="col">When</th><th scope="col">Mode</th><th scope="col">Question</th><th scope="col">Time</th><th scope="col">Pace</th><th scope="col">Fillers</th></tr></thead><tbody>' +
      list
        .map(function (entry) {
          var when = entry.endedAt || entry.startedAt;
          return (
            "<tr><td>" +
            escapeHtml(when ? new Date(when).toLocaleString() : "—") +
            "</td><td>" +
            escapeHtml(entry.mode) +
            "</td><td>" +
            escapeHtml(oneLine(entry.prompt, 90)) +
            "</td><td>" +
            escapeHtml(
              entry.metrics && entry.metrics.durationSec != null
                ? formatClock(entry.metrics.durationSec)
                : "—"
            ) +
            "</td><td>" +
            escapeHtml(
              entry.metrics && entry.metrics.wpm != null
                ? entry.metrics.wpm + " wpm"
                : "not measured"
            ) +
            "</td><td>" +
            escapeHtml(
              entry.metrics && entry.metrics.fillers != null ? String(entry.metrics.fillers) : "—"
            ) +
            "</td></tr>"
          );
        })
        .join("") +
      "</tbody></table>"
    );
  }

  function liveHtml() {
    if (!state.running || !state.session) return "";
    var remaining = Math.max(0, Math.ceil((state.endsMs - Date.now()) / 1000));
    return (
      '<div class="sd-live" role="status" aria-live="polite">' +
      '<div class="sd-live-top"><span class="sd-rec-dot" aria-hidden="true"></span><strong>Recording</strong>' +
      '<span class="sd-countdown" data-sd-countdown>' +
      formatClock(remaining) +
      "</span></div>" +
      '<p class="sd-question">' +
      escapeHtml(state.session.prompt) +
      "</p>" +
      (state.session.guidance
        ? '<p class="sd-muted sd-small">Points to hit: ' +
          escapeHtml(state.session.guidance) +
          "</p>"
        : "") +
      '<div class="sd-transcript" aria-label="Live transcript">' +
      (state.session.transcript
        ? escapeHtml(state.session.transcript)
        : '<span class="sd-muted">Listening… speak normally; pauses are fine.</span>') +
      (state.partial ? '<span class="sd-partial"> ' + escapeHtml(state.partial) + "</span>" : "") +
      "</div>" +
      (state.speechError
        ? '<p class="sd-notice" data-tone="danger">' + escapeHtml(state.speechError) + "</p>"
        : "") +
      '<div class="sd-actions"><button type="button" class="sd-btn sd-btn-primary" data-sd-action="stop">Finish answer</button>' +
      '<button type="button" class="sd-btn sd-btn-danger" data-sd-action="abandon">Discard</button></div></div>'
    );
  }

  function resultsHtml() {
    var store = readStore();
    var session = state.session || store.current;
    if (!session || session.status === "running") return "";
    if (session.status === "abandoned")
      return '<p class="sd-muted sd-small">The last drill was discarded. Nothing was added to history.</p>';
    return (
      '<div class="sd-results"><div class="sd-result-head"><strong>Last answer</strong>' +
      '<span class="sd-chip">' +
      escapeHtml(session.mode) +
      "</span></div>" +
      '<p class="sd-question">' +
      escapeHtml(session.prompt) +
      "</p>" +
      metricsHtml(session.metrics, session) +
      (session.transcript && store.settings.saveTranscript
        ? '<details class="sd-transcript-full"><summary>Saved transcript</summary><p>' +
          escapeHtml(session.transcript) +
          "</p></details>"
        : "") +
      "</div>"
    );
  }

  function controlsHtml() {
    var store = readStore();
    var support = available();
    var modes = [
      ["hr", "HR / behavioural"],
      ["technical", "Technical"],
      ["project", "Project defence"]
    ];
    return (
      '<div class="sd-controls">' +
      '<label class="sd-label">Mode<select data-sd-mode aria-label="Drill mode">' +
      modes
        .map(function (mode) {
          return (
            '<option value="' +
            mode[0] +
            '"' +
            (store.settings.mode === mode[0] ? " selected" : "") +
            ">" +
            mode[1] +
            "</option>"
          );
        })
        .join("") +
      "</select></label>" +
      '<label class="sd-label">Answer time (seconds)<input data-sd-seconds type="number" min="30" max="900" step="15" value="' +
      store.settings.seconds +
      '"></label>' +
      '<label class="sd-check"><input data-sd-save type="checkbox"' +
      (store.settings.saveTranscript ? " checked" : "") +
      "> Save transcript text (off by default; audio is never stored)</label>" +
      '<button type="button" class="sd-btn sd-btn-primary" data-sd-action="start"' +
      (state.running ? " disabled" : "") +
      ">Start drill</button>" +
      "</div>" +
      (support.speech
        ? '<p class="sd-muted sd-small">Speech input is available. Audio is processed by the browser and never uploaded by Arise.</p>'
        : '<p class="sd-notice" data-tone="muted">' + escapeHtml(support.reason) + "</p>")
    );
  }

  function shellHtml() {
    return (
      '<header class="sd-head"><div><h2 class="sd-title" id="sd-title">Speak Mode</h2>' +
      '<p class="sd-sub">Practise the spoken version of an interview answer. Arise times you, transcribes on this device and computes delivery metrics — it does not grade what you said.</p></div>' +
      (state.running ? '<span class="sd-chip sd-chip-live">live</span>' : "") +
      "</header>" +
      (state.message
        ? '<p class="sd-notice" data-tone="' +
          escapeHtml(state.tone) +
          '" role="status" aria-live="polite">' +
          escapeHtml(state.message) +
          "</p>"
        : "") +
      (state.running ? liveHtml() : controlsHtml() + resultsHtml()) +
      '<div class="sd-history"><div class="sd-history-head"><h3 class="sd-h3">History</h3>' +
      (history().length
        ? '<button type="button" class="sd-btn sd-btn-danger" data-sd-action="clear-history">Clear history</button>'
        : "") +
      "</div>" +
      historyHtml() +
      "</div>"
    );
  }

  function signature() {
    var store = readStore();
    return [
      state.running ? "run" : "idle",
      state.session ? state.session.id : "",
      state.session && state.session.status,
      state.message,
      state.speechError,
      store.settings.mode,
      store.settings.seconds,
      store.settings.saveTranscript,
      store.history.length
    ].join("|");
  }

  function updateLive() {
    if (!mounted || !state.running) return;
    var live = mounted.querySelector(".sd-live");
    if (!live) return;
    var transcript = mounted.querySelector(".sd-transcript");
    if (!transcript || !state.session) return;
    transcript.innerHTML =
      (state.session.transcript
        ? escapeHtml(state.session.transcript)
        : '<span class="sd-muted">Listening… speak normally; pauses are fine.</span>') +
      (state.partial ? '<span class="sd-partial"> ' + escapeHtml(state.partial) + "</span>" : "");
    var error = mounted.querySelector(".sd-live .sd-notice");
    if (state.speechError) {
      if (!error) {
        var p = document.createElement("p");
        p.className = "sd-notice";
        p.setAttribute("data-tone", "danger");
        p.textContent = state.speechError;
        live.insertBefore(p, live.querySelector(".sd-actions"));
      } else {
        error.textContent = state.speechError;
      }
    }
  }

  function render() {
    if (!mounted) return;
    var body = mounted.querySelector(".sd-shell");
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

  function onClick(event) {
    var control =
      event.target && event.target.closest ? event.target.closest("[data-sd-action]") : null;
    if (!control || !mounted || !mounted.contains(control)) return;
    var action = control.getAttribute("data-sd-action");
    if (action === "start") {
      var store = readStore();
      start({ mode: store.settings.mode, seconds: store.settings.seconds });
      return;
    }
    if (action === "stop") {
      stop({ now: new Date() });
      return;
    }
    if (action === "abandon") {
      abandon();
      return;
    }
    if (action === "again") {
      var settingsNow = readStore().settings;
      start({ mode: settingsNow.mode, seconds: settingsNow.seconds });
      return;
    }
    if (action === "clear-history") {
      clearHistory();
      setMessage("Drill history cleared.", "success");
      refresh();
      return;
    }
    if (action === "add-card") {
      var session = state.session || readStore().current;
      if (!session || !session.prompt) return;
      if (!window.AriseRecallDeck) {
        setMessage(
          "Recall Deck is not loaded in this session, so the card was not added.",
          "danger"
        );
        refresh();
        return;
      }
      var result = window.AriseRecallDeck.addCard({
        prompt: "Answer out loud, in 90 seconds: " + session.prompt,
        guidance: session.guidance || "Re-use the answer you just practised, then grade yourself.",
        topic: session.topic || session.mode,
        source: "mock",
        sourceRef: "speak:" + session.id
      });
      setMessage(
        result && result.ok
          ? "Added to the Recall Deck. It is due today."
          : result && result.reason === "duplicate"
            ? "That question is already in the Recall Deck."
            : "Could not add the card to the Recall Deck.",
        result && result.ok ? "success" : "muted"
      );
      refresh();
    }
  }

  function onChange(event) {
    var target = event.target;
    if (!target || !target.getAttribute) return;
    if (target.hasAttribute("data-sd-mode")) saveSettings({ mode: target.value });
    if (target.hasAttribute("data-sd-seconds")) saveSettings({ seconds: target.value });
    if (target.hasAttribute("data-sd-save")) saveSettings({ saveTranscript: target.checked });
    if (!state.running) refresh();
  }

  function mount() {
    if (!routeWantsCard()) return false;
    var host = stack();
    if (!host) return false;
    if (!mounted || !mounted.isConnected) {
      mounted = document.createElement("section");
      mounted.id = ROOT_ID;
      mounted.className = "glass-card rounded-2xl p-5 sd-card";
      mounted.setAttribute("aria-labelledby", "sd-title");
      mounted.setAttribute("data-arise-bus-idle", "1");
      mounted.innerHTML = '<div class="sd-shell"></div>';
      mounted.addEventListener("click", onClick);
      mounted.addEventListener("change", onChange);
      lastSignature = "";
    }
    if (mounted.parentElement !== host) {
      runMuted(function () {
        host.appendChild(mounted);
      });
    }
    render();
    return true;
  }

  function unmount() {
    if (state.running) abandon();
    stopRecognition();
    clearTimer();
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
      if (window.__ariseReportWidgetError) window.__ariseReportWidgetError("speak-drill", error);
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

  window.AriseSpeakDrill = {
    storageKey: STORE_KEY,
    apiVersion: 1,
    available: available,
    analyze: analyze,
    questions: questions,
    settings: settings,
    saveSettings: saveSettings,
    start: start,
    stop: stop,
    abandon: abandon,
    current: current,
    history: history,
    clearHistory: clearHistory,
    mount: mount,
    unmount: unmount,
    refresh: refresh,
    open: open
  };

  if (document.body) startBoot();
  else document.addEventListener("DOMContentLoaded", startBoot);
})();
