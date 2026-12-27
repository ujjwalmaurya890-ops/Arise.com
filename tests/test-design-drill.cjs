/**
 * tests/test-design-drill.cjs
 * ---------------------------------------------------------------------------
 * Design Drill (src/design-drill-widget.js) and its case file.
 *
 * The drill is only useful if the content is real and the scoring is honest:
 *
 *   1. every shipped case is structurally valid and unique;
 *   2. scores are clamped to 0-2 per rubric item and the percentage is derived
 *      from the rubric length, not from a guessed maximum;
 *   3. attempts are bounded and notes are truncated before they are stored;
 *   4. missed concepts are the only thing handed to the Recall Deck, and the
 *      handoff works only when that module is loaded;
 *   5. missing case data is reported honestly instead of an empty list;
 *   6. hostile case/member content is escaped, and the card mounts only on the
 *      placement route.
 *
 * Run: node tests/test-design-drill.cjs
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

const CASES = JSON.parse(read("assets/design-cases.json"));
const PLACEMENT_BODY =
  '<div id="arise-main"><header><h1>Placement Preparation &amp; Mock Interviews</h1></header><div class="space-y-6"></div></div>';
const DASH_BODY =
  '<div id="arise-main"><header><h1>Dashboard</h1></header><div class="space-y-6"></div></div>';

/* ------------------------------------------------- 1. shipped case quality */

{
  ok(CASES.version === 1, "the case file declares its version");
  ok(Array.isArray(CASES.cases) && CASES.cases.length === 12, "twelve cases ship with the app");
  const ids = new Set();
  let invalid = 0;
  const tracks = new Set();
  CASES.cases.forEach(entry => {
    if (!entry.id || !entry.title || !entry.prompt) invalid += 1;
    if (ids.has(entry.id)) invalid += 1;
    ids.add(entry.id);
    tracks.add(entry.track);
    if (!Array.isArray(entry.rubric) || entry.rubric.length < 4) invalid += 1;
    (entry.rubric || []).forEach(item => {
      if (!item.id || !item.label) invalid += 1;
      if (!Array.isArray(item.anchors) || !item.anchors.length) invalid += 1;
    });
    if (!Array.isArray(entry.functional) || !entry.functional.length) invalid += 1;
    if (!Array.isArray(entry.nonFunctional) || !entry.nonFunctional.length) invalid += 1;
    if (!(entry.minutes >= 5 && entry.minutes <= 120)) invalid += 1;
  });
  ok(
    invalid === 0,
    "every case has an id, title, prompt, requirements, rubric with anchors and a sane timebox"
  );
  ok(ids.size === CASES.cases.length, "case ids are unique");
  ok(tracks.has("hld") && tracks.has("lld"), "both the HLD and LLD tracks are covered");
}

/* -------------------------------------------------------- 2. boot helpers */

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
  w.confirm = () => true;
  for (const [key, value] of Object.entries(storage || {})) {
    w.localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  }
  if (opts.cases !== null) w.AriseDesignCases = opts.cases || CASES.cases;
  if (opts.withDeck) {
    w.eval(read("src/srs.js"));
    w.eval(read("src/recall-deck-widget.js"));
  }
  w.eval(read("src/design-drill-widget.js"));
  return { w, dom };
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function run() {
  /* ------------------------------------------------ 3. case loading states */
  {
    const missing = boot({}, PLACEMENT_BODY, { cases: null });
    await missing.w.AriseDesignDrill.loadCases();
    missing.w.AriseDesignDrill.mount();
    await sleep(10);
    const text = missing.w.document.querySelector("#design-drill-card").textContent;
    ok(/could not be loaded/i.test(text), "a missing case file is reported, not silently empty");
    ok(/Retry/.test(text), "the empty state offers a retry");
    missing.dom.window.close();
  }

  {
    const { w, dom } = boot({});
    const list = await w.AriseDesignDrill.loadCases();
    ok(list.length === 12, "the real case file loads through the widget");
    ok(w.AriseDesignDrill.cases()[0].rubric.length >= 4, "loaded cases keep their rubric");
    dom.window.close();
  }

  {
    const { w, dom } = boot({}, PLACEMENT_BODY, {
      cases: [
        {
          id: "ok",
          title: "Valid case",
          track: "hld",
          prompt: "p",
          minutes: 20,
          functional: ["f"],
          nonFunctional: ["n"],
          rubric: [{ id: "a", label: "A", anchors: ["x"] }]
        },
        { id: "", title: "No id", rubric: [] },
        { id: "no-rubric", title: "No rubric", prompt: "p", rubric: [] }
      ]
    });
    const list = await w.AriseDesignDrill.loadCases();
    ok(list.length === 1 && list[0].id === "ok", "structurally invalid cases are dropped");
    dom.window.close();
  }

  /* --------------------------------------------------- 4. scoring honesty */
  {
    const { w, dom } = boot({});
    await w.AriseDesignDrill.loadCases();
    const drill = w.AriseDesignDrill;
    ok(drill.start("not-a-case").ok === false, "an unknown case cannot be started");

    const started = drill.start("hld-url-shortener");
    ok(
      started.ok === true && started.attempt.status === "running",
      "a valid case starts a running attempt"
    );
    ok(drill.start("lld-parking-lot").ok === false, "only one attempt runs at a time");
    ok(drill.current().caseId === "hld-url-shortener", "the running attempt is exposed");

    const found = CASES.cases.filter(entry => entry.id === "hld-url-shortener")[0];
    const scores = {};
    found.rubric.forEach((item, index) => {
      scores[item.id] = index === 0 ? 2 : index === 1 ? 1 : 0;
    });
    const finished = drill.finish({
      scores: scores,
      notes: "capacity first",
      missed: ["base62 encoding"]
    });
    ok(finished.ok === true, "a running attempt can be finished");
    const max = found.rubric.length * 2;
    const expected = Math.round(((2 + 1) / max) * 100);
    ok(finished.percent === expected, "the percentage is derived from the real rubric maximum");
    const stored = JSON.parse(w.localStorage.getItem("arise-design-drill-v1"));
    ok(stored.attempts[0].status === "done", "the finished attempt is stored");
    ok(stored.attempts[0].percent === expected, "the stored attempt keeps its score");
    ok(stored.attempts[0].missed[0] === "base62 encoding", "missed concepts are stored");
    ok(
      drill.stats().completed === 1 && drill.stats().average === expected,
      "stats derive from scored attempts only"
    );
    ok(
      drill.finish({ scores: {} }).ok === false,
      "finishing without a running attempt changes nothing"
    );

    // Hostile scores: out of range, unknown rubric ids and non-numeric values.
    drill.start("lld-parking-lot");
    const hostileScores = { entities: 99, allocation: -4, bogus: 2, concurrency: "x" };
    const hostile = drill.finish({ scores: hostileScores });
    const hostileAttempt = JSON.parse(w.localStorage.getItem("arise-design-drill-v1")).attempts[0];
    ok(hostile.ok === true, "a hostile score payload still finishes");
    ok(
      Object.keys(hostileAttempt.scores).every(
        key => hostileAttempt.scores[key] >= 0 && hostileAttempt.scores[key] <= 2
      ),
      "scores are clamped to the 0-2 scale"
    );
    ok(!("bogus" in hostileAttempt.scores), "unknown rubric ids are not invented");
    ok(hostile.percent >= 0 && hostile.percent <= 100, "the percentage stays inside 0-100");
    dom.window.close();
  }

  /* -------------------------------------------------- 5. bounds + privacy */
  {
    const { w, dom } = boot({
      "arise-design-drill-v1": JSON.stringify({
        schemaVersion: 1,
        attempts: Array.from({ length: 40 }, (_, index) => ({
          id: "a" + index,
          caseId: "hld-chat",
          caseTitle: "Chat",
          track: "hld",
          notes: "x".repeat(9000),
          scores: { transport: 5 },
          percent: 300,
          missed: Array.from({ length: 40 }, (_, i) => "c" + i),
          status: "done"
        }))
      })
    });
    await w.AriseDesignDrill.loadCases();
    const drill = w.AriseDesignDrill;
    ok(drill.attempts().length === 30, "stored attempts are bounded to 30");
    const attempt = drill.attempts()[0];
    ok(attempt.notes.length === 4000, "stored notes are truncated to their limit");
    ok(attempt.percent === 100, "a hostile percent is clamped");
    ok(attempt.missed.length <= 12, "missed concepts are bounded");
    ok(attempt.scores.transport === 2, "hostile stored scores are clamped on load");

    const before = JSON.stringify(w.localStorage);
    drill.start("hld-chat");
    const keys = Object.keys(w.localStorage);
    ok(
      keys.length === 1 && keys[0] === "arise-design-drill-v1",
      "the drill writes only its own key"
    );
    ok(before !== JSON.stringify(w.localStorage), "starting an attempt does persist something");
    ok(
      !/arise-mock-interview|arise-recall-deck/.test(Object.keys(w.localStorage).join(",")),
      "no foreign store is created"
    );
    dom.window.close();
  }

  /* ------------------------------------------------ 6. Recall Deck handoff */
  {
    const { w, dom } = boot({}, PLACEMENT_BODY, { withDeck: true });
    await w.AriseDesignDrill.loadCases();
    const drill = w.AriseDesignDrill;
    const found = CASES.cases.filter(entry => entry.id === "hld-payments")[0];
    const scores = {};
    found.rubric.forEach(item => (scores[item.id] = 2));
    drill.start("hld-payments");
    drill.finish({ scores: scores, missed: ["idempotency key", "saga"] });
    const handoff = drill.addMissedToDeck();
    ok(handoff.ok === true && handoff.added === 2, "missed concepts are handed to the Recall Deck");
    const cards = w.AriseRecallDeck.cards();
    ok(cards.length === 2, "one card per missed concept");
    ok(
      cards.every(card => card.source === "design"),
      "the cards record their design-drill source"
    );
    ok(
      cards.some(card => /idempotency key/.test(card.prompt)),
      "the card prompt names the concept"
    );
    ok(drill.addMissedToDeck() !== null, "a second handoff is safe to attempt");
    dom.window.close();
  }

  {
    const { w, dom } = boot({});
    await w.AriseDesignDrill.loadCases();
    w.AriseDesignDrill.start("hld-url-shortener");
    w.AriseDesignDrill.finish({ scores: {}, missed: ["base62 encoding"] });
    const handoff = w.AriseDesignDrill.addMissedToDeck();
    ok(
      handoff.ok === false && handoff.reason === "no-deck",
      "without the Recall Deck the handoff reports why"
    );
    dom.window.close();
  }

  /* ---------------------------------------------- 7. escaping and mounting */
  {
    const hostileCase = {
      id: "hld-hostile",
      title: '<img src=x onerror="window.__pwned=true">',
      track: "hld",
      difficulty: "easy",
      minutes: 20,
      prompt: "<script>window.__pwned=true</script>",
      functional: ["f"],
      nonFunctional: ["n"],
      rubric: [{ id: "r", label: "R", anchors: ["a"] }]
    };
    const { w, dom } = boot({}, PLACEMENT_BODY, { cases: [hostileCase] });
    w.AriseDesignDrill.loadCases();
    w.AriseDesignDrill.mount();
    await sleep(10);
    const card = w.document.querySelector("#design-drill-card");
    ok(!!card, "the card mounts on the placement route");
    ok(
      !card.querySelector("img") && !card.querySelector("script"),
      "hostile case content is escaped"
    );
    ok(w.__pwned !== true, "no case payload executed");
    dom.window.close();
  }

  {
    const dash = boot({}, DASH_BODY);
    dash.w.AriseDesignDrill.mount();
    ok(
      !dash.w.document.querySelector("#design-drill-card"),
      "the drill does not mount on the Dashboard"
    );
    dash.dom.window.close();
  }

  console.log(
    "\nDesign Drill: " +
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
}

run().catch(error => {
  console.error(error);
  process.exit(1);
});
