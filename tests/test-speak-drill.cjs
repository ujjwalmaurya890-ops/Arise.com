/**
 * tests/test-speak-drill.cjs
 * ---------------------------------------------------------------------------
 * Speak Drill (src/speak-drill-widget.js).
 *
 * The drill is the first module that touches the microphone, so the properties
 * that matter are the privacy and honesty ones:
 *
 *   1. audio is never stored; the transcript is stored only when the user opts
 *      in, and only in this module's own key;
 *   2. metrics come from real measurements — no speech means "not measured",
 *      never 0 wpm or 0 fillers;
 *   3. fillers, pace and pauses are computed correctly from the transcript and
 *      its timestamps;
 *   4. a blocked microphone degrades to a timed answer without crashing;
 *   5. the question bank comes from the existing Mock Interview Loop when it is
 *      available and falls back honestly when it is not;
 *   6. history is bounded, and the card mounts only on the placement route.
 *
 * Run: node tests/test-speak-drill.cjs
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

let passed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) passed += 1;
  else {
    failures.push(label);
    console.error("  FAIL  " + label);
  }
}

const NOW = new Date(2026, 11, 27, 10, 0, 0);
const PLACEMENT_BODY =
  '<div id="arise-main"><header><h1>Placement Preparation &amp; Mock Interviews</h1></header><div class="space-y-6"></div></div>';
const LEARNING_BODY =
  '<div id="arise-main"><header><h1>Learning</h1></header><div class="space-y-6"></div></div>';

function FakeRecognition() {
  this.started = false;
  this.stopped = false;
  this.lang = "";
  this.continuous = false;
  this.interimResults = false;
  FakeRecognition.last = this;
}
FakeRecognition.prototype.start = function () {
  this.started = true;
};
FakeRecognition.prototype.stop = function () {
  this.stopped = true;
};

function resultEvent(finals, interim, timeStamp) {
  const results = finals.map(text => {
    const item = [{ transcript: text }];
    item.isFinal = true;
    return item;
  });
  if (interim) {
    const item = [{ transcript: interim }];
    item.isFinal = false;
    results.push(item);
  }
  return { resultIndex: 0, results, timeStamp };
}

function boot(storage, body, options) {
  const opts = options || {};
  const dom = new JSDOM(
    "<!doctype html><html><body>" + (body || PLACEMENT_BODY) + "</body></html>",
    {
      url: "https://arise.test/",
      runScripts: "outside-only",
      pretendToBeVisual: true
    }
  );
  const w = dom.window;
  for (const [key, value] of Object.entries(storage || {})) {
    w.localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  }
  w.eval(read("src/srs.js"));
  w.eval(read("src/recall-deck-widget.js"));
  w.eval(read("src/speak-drill-widget.js"));
  if (opts.mockInterview) w.AriseMockInterview = opts.mockInterview;
  if (opts.speech !== false) w.SpeechRecognition = FakeRecognition;
  return { w, dom };
}

function stored(w, key) {
  const raw = w.localStorage.getItem(key);
  return raw ? JSON.parse(raw) : null;
}

/* ----------------------------------------------------- 1. analysis maths */

{
  const { w, dom } = boot({});
  const drill = w.AriseSpeakDrill;
  ok(
    !!drill && drill.storageKey === "arise-speak-drill-v1",
    "the drill exposes its single storage key"
  );

  const measured = drill.analyze("um so basically you know the cache line is fetched", {
    measuredSpeech: true,
    durationSec: 30,
    longestPauseMs: 4200,
    firstSentenceMs: 1800
  });
  ok(measured.words === 10, "word count is derived from the transcript");
  ok(measured.wpm === 20, "pace is words / seconds * 60");
  ok(measured.fillers === 3, "single and multi-word fillers are counted once each");
  ok(measured.fillerRate === 30, "filler rate is a percentage of spoken words");
  ok(
    measured.longestPauseMs === 4200 && measured.firstSentenceMs === 1800,
    "timestamps pass through unchanged"
  );

  const unmeasured = drill.analyze("um I think it works", {
    measuredSpeech: false,
    durationSec: 8
  });
  ok(unmeasured.wpm === null, "no measured speech means pace is null, not zero");
  ok(unmeasured.longestPauseMs === null, "unmeasured pauses stay null");
  ok(unmeasured.fillers === 1, "fillers can still be counted from text alone");

  const tooShort = drill.analyze("yes", { measuredSpeech: true, durationSec: 2 });
  ok(
    tooShort.wpm === null,
    "an answer under five seconds reports no pace rather than a wild number"
  );

  const empty = drill.analyze("", { measuredSpeech: true, durationSec: 0 });
  ok(
    empty.words === 0 && empty.wpm === null && empty.fillerRate === null,
    "an empty transcript produces no invented metrics"
  );

  ok(drill.available().speech === true, "speech input is reported available when the API exists");
  dom.window.close();
}

/* ---------------------------------------- 2. session lifecycle + privacy */

{
  const mockInterview = {
    buildQuestions: options => {
      ok(
        options.type === "hr" || options.type === "technical",
        "the drill asks the Mock Interview Loop for a known type"
      );
      return [
        {
          prompt: "Tell me about a time you shipped under pressure.",
          topic: "HR",
          guidance: "STAR: situation, action, result"
        },
        { prompt: "Why this company?", topic: "HR", guidance: "" }
      ];
    }
  };
  const { w, dom } = boot({}, PLACEMENT_BODY, { mockInterview });
  const drill = w.AriseSpeakDrill;

  const started = drill.start({ mode: "hr", seconds: 120, now: NOW });
  ok(
    started.ok === true && started.session.status === "running",
    "starting a drill creates a running session"
  );
  ok(
    /shipped under pressure|Why this company/.test(started.session.prompt),
    "the question comes from the existing question bank"
  );
  ok(
    FakeRecognition.last && FakeRecognition.last.started,
    "speech recognition starts with the session"
  );
  ok(drill.current().prompt === started.session.prompt, "the current session is exposed to the UI");

  w.document.body.innerHTML = PLACEMENT_BODY;
  drill.mount();
  ok(!!w.document.querySelector("#speak-drill-card"), "the card mounts on the placement route");
  ok(
    /Recording|Speak Mode/.test(w.document.querySelector("#speak-drill-card").textContent),
    "the live state renders"
  );

  FakeRecognition.last.onresult(
    resultEvent(["Tell me about a project."], "", NOW.getTime() + 2000)
  );
  FakeRecognition.last.onresult(
    resultEvent(["I led the migration and cut latency."], "and then", NOW.getTime() + 12000)
  );
  const stopped = drill.stop({ now: new Date(NOW.getTime() + 30000) });
  ok(
    stopped.ok === true && stopped.session.status === "done",
    "stopping records a completed session"
  );
  ok(
    stopped.session.metrics.measuredSpeech === true,
    "measured speech is flagged when finals arrived"
  );
  ok(stopped.session.metrics.words === 12, "both final chunks are joined into one transcript");
  ok(
    stopped.session.metrics.longestPauseMs === 10000,
    "the gap between final chunks is measured as a pause"
  );
  ok(
    stopped.session.metrics.firstSentenceMs === 2000,
    "time to first sentence is measured from the start"
  );

  const store = stored(w, "arise-speak-drill-v1");
  ok(store.history.length === 1, "the completed session is added to history");
  ok(store.current.transcript === "", "transcript is not stored while saving is off");
  ok(store.history[0].metrics.wpm === 24, "history keeps the computed metrics");
  ok(FakeRecognition.last.stopped === true, "recognition is stopped when the session ends");

  const keys = Object.keys(w.localStorage).sort();
  ok(
    keys.filter(key => key !== "arise-speak-drill-v1" && key !== "arise-recall-deck-v1").length ===
      0,
    "the drill writes only its own key (the deck key is untouched by this test)"
  );

  drill.saveSettings({ saveTranscript: true });
  drill.start({ mode: "hr", prompt: "Explain a deadline you missed.", seconds: 60, now: NOW });
  FakeRecognition.last.onresult(
    resultEvent(["I missed a deadline and told the team early."], "", NOW.getTime() + 9000)
  );
  drill.stop({ now: new Date(NOW.getTime() + 20000) });
  const saved = stored(w, "arise-speak-drill-v1");
  ok(
    saved.current.transcript === "I missed a deadline and told the team early.",
    "opting in stores the transcript text"
  );
  ok(saved.current.metrics.measuredSpeech === true, "metrics survive the opt-in path too");
  ok(!JSON.stringify(saved).includes("audio"), "no audio payload is ever written");
  dom.window.close();
}

/* ------------------------------------- 3. blocked mic and no speech API */

{
  const { w, dom } = boot({});
  const drill = w.AriseSpeakDrill;
  drill.start({ mode: "hr", prompt: "Tell me about yourself.", seconds: 90, now: NOW });
  FakeRecognition.last.onerror({ error: "not-allowed" });
  drill.mount();
  const card = w.document.querySelector("#speak-drill-card");
  ok(
    /Microphone permission was blocked/.test(card.textContent),
    "a blocked microphone is reported plainly"
  );
  const blocked = drill.stop({ now: new Date(NOW.getTime() + 40000) });
  ok(blocked.session.metrics.wpm === null, "a blocked microphone never produces a fabricated pace");
  ok(blocked.session.metrics.measuredSpeech === false, "unmeasured speech is flagged");
  dom.window.close();
}

{
  const { w, dom } = boot({}, PLACEMENT_BODY, { speech: false });
  const drill = w.AriseSpeakDrill;
  ok(
    drill.available().speech === false,
    "a browser without speech recognition is reported as unsupported"
  );
  ok(
    /timer still works/i.test(drill.available().reason),
    "the unsupported message explains what still works"
  );
  const started = drill.start({
    mode: "project",
    prompt: "Defend your stack choice.",
    seconds: 60,
    now: NOW
  });
  ok(started.ok === true, "the timed loop still starts without speech support");
  const stopped = drill.stop({ now: new Date(NOW.getTime() + 45000) });
  ok(stopped.session.metrics.durationSec === 45, "the timer still measures the answer duration");
  ok(
    stopped.session.metrics.wpm === null && stopped.session.metrics.fillers === 0,
    "text metrics are absent, not invented"
  );

  drill.mount();
  ok(
    /no SpeechRecognition API|delivery metrics are unavailable/i.test(
      w.document.querySelector("#speak-drill-card").textContent
    ),
    "the card explains the missing capability"
  );
  dom.window.close();
}

/* -------------------------------------------------------- 4. store limits */

{
  const { w, dom } = boot({});
  const drill = w.AriseSpeakDrill;
  drill.saveSettings({ saveTranscript: true, seconds: 30 });
  for (let i = 0; i < 25; i += 1) {
    drill.start({ mode: "hr", prompt: "Question " + i, seconds: 30, now: NOW });
    FakeRecognition.last.onresult(resultEvent(["answer " + i], "", NOW.getTime() + 3000));
    drill.stop({ now: new Date(NOW.getTime() + 10000) });
  }
  const store = stored(w, "arise-speak-drill-v1");
  ok(store.history.length === 20, "history is bounded to 20 sessions");

  const long = "word ".repeat(4000);
  drill.start({ mode: "hr", prompt: "Long answer", seconds: 30, now: NOW });
  FakeRecognition.last.onresult(resultEvent([long], "", NOW.getTime() + 2000));
  drill.stop({ now: new Date(NOW.getTime() + 20000) });
  const bounded = stored(w, "arise-speak-drill-v1");
  ok(
    bounded.current.transcript.length <= 6000,
    "a runaway transcript is truncated without losing the metrics"
  );

  drill.saveSettings({ count: 99, seconds: 5, mode: "nonsense" });
  const settings = drill.settings();
  ok(
    settings.count === 10 && settings.seconds === 30 && settings.mode === "hr",
    "hostile settings are clamped"
  );
  dom.window.close();
}

/* ----------------------------------------- 5. handoff to the Recall Deck */

{
  const { w, dom } = boot({});
  const drill = w.AriseSpeakDrill;
  const deck = w.AriseRecallDeck;
  drill.start({
    mode: "technical",
    prompt: "Explain the CAP theorem.",
    seconds: 60,
    now: NOW
  });
  FakeRecognition.last.onresult(
    resultEvent(["It is about consistency."], "", NOW.getTime() + 2000)
  );
  drill.stop({ now: new Date(NOW.getTime() + 15000) });
  drill.mount();
  const button = w.document.querySelector('[data-sd-action="add-card"]');
  ok(!!button, "a completed drill offers the Recall Deck handoff");
  button.click();
  const cards = deck.cards();
  ok(
    cards.length === 1 && /CAP theorem/.test(cards[0].prompt),
    "the handoff creates a Recall Deck card for that question"
  );
  ok(cards[0].source === "mock", "the card records where it came from");
  dom.window.close();
}

/* -------------------------------------------------------------- summary */

console.log(
  "\nSpeak Drill: " +
    passed +
    " assertion" +
    (passed === 1 ? "" : "s") +
    " passed" +
    (failures.length ? ", " + failures.length + " failed" : "")
);
if (failures.length) {
  console.error(failures.map(label => " - " + label).join("\n"));
  process.exit(1);
}
