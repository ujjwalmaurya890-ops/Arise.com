/**
 * tests/test-ai-learning-coach.cjs
 * ---------------------------------------------------------------------------
 * AI Learning Coach (src/ai-learning-coach-widget.js).
 *
 * The coach reuses the existing AI path (window.__ariseAI.ask -> /api/ai-ask),
 * so the security properties that matter here are the ones this module owns:
 *
 *   1. the evidence snapshot is built only from real stores, and every number
 *      matches the fixture — nothing is invented or estimated silently;
 *   2. free text is scrubbed, so a URL, an email address or a note body stored
 *      in a topic name can never reach a prompt;
 *   3. weak topics and the weekly plan are deterministic and work with no AI,
 *      no network and no key;
 *   4. when the AI service is missing, failing or rate-limited, the module says
 *      so instead of fabricating an answer, and caches nothing;
 *   5. successful answers are cached against an evidence digest, so advice is
 *      not served as current after the underlying data changes;
 *   6. only its own store is written;
 *   7. stored facts and AI output stay visually and structurally separate;
 *   8. the card mounts only on the Learning and DSA routes.
 *
 * Run: node tests/test-ai-learning-coach.cjs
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

const NOW = new Date(2026, 10, 10, 9, 0, 0); // Tue 10 Nov 2026
const iso = (dayOffset, hour) => new Date(2026, 10, 10 + dayOffset, hour || 10, 0, 0).toISOString();

const DSA = [
  { id: "q1", topic: "Graphs", difficulty: "Medium", solved: false },
  { id: "q2", topic: "Graphs", difficulty: "Hard", solved: false },
  { id: "q3", topic: "Arrays", solved: true, dateSolved: "2026-11-09" },
  { id: "q4", topic: "Arrays", solved: true, dateSolved: "2026-11-08" },
  { id: "q5", topic: "Arrays", solved: true, dateSolved: "2026-10-01" },
  { id: "q6", topic: "Arrays", solved: false },
  { id: "q7", topic: "DP", solved: true, dateSolved: "2026-11-05" },
  { id: "q8", topic: "DP", solved: false },
  { id: "q9", topic: "DP", solved: false },
  { id: "q10", topic: "Strings", solved: true, dateSolved: "2026-11-02" }
];

const EXAMS = {
  exams: [
    {
      id: "e1",
      examName: "DBMS Mid-term",
      examDate: "2026-11-14",
      topics: [
        { title: "Normalisation", status: "Pending", confidence: 2 },
        { title: "Transactions", status: "Pending", confidence: 1 },
        { title: "Indexing", status: "Pending", confidence: 4 },
        { title: "ER model", status: "Completed", confidence: 5 }
      ]
    }
  ]
};

const MISTAKES = {
  schemaVersion: 1,
  entries: [
    { id: "m1", category: "approach", status: "open" },
    { id: "m2", category: "approach", status: "open" },
    { id: "m3", category: "recall", status: "resolved" }
  ]
};

const DSA_SRS = {
  a: { dueAt: new Date(2026, 10, 9, 8, 0, 0).getTime(), interval: 3, ease: 2.3 },
  b: { dueAt: new Date(2026, 10, 20, 8, 0, 0).getTime(), interval: 7, ease: 2.5 }
};

const SESSIONS = [
  { id: "s1", minutes: 50, startedAt: iso(-1, 9) },
  { id: "s2", minutes: 60, startedAt: iso(-2, 20) },
  { id: "s3", minutes: 30, startedAt: iso(-10, 8) } // outside the 7-day window
];

const DAILY = {
  tasks: [
    { id: "t1", text: "Two pointers set", completedAt: iso(0, 8), priority: "high", tag: "DSA" },
    { id: "t2", text: "Read ACID notes", completedAt: null, priority: "medium", tag: "CSE" }
  ],
  archive: {
    "2026-11-09": [
      { id: "a1", text: "Graphs BFS", completedAt: null, priority: "high", tag: "DSA" },
      { id: "a2", text: "Portfolio copy", completedAt: null, priority: "low", tag: "Dev" }
    ]
  },
  streak: 2,
  streakDate: "2026-11-10"
};

const DEV_TASKS = [
  { id: "d1", title: "Auth flow", completed: true },
  { id: "d2", title: "Deploy pipeline", completed: true },
  { id: "d3", title: "Write tests", completed: false },
  { id: "d4", title: "README", done: false },
  { id: "d5", title: "Rate limiting" }
];

const LEARNING_ROUTE =
  '<div id="arise-main"><header><h1>Learning</h1></header>' +
  '<div class="flex-1"><div class="arise-route-state"><div class="space-y-6">' +
  '<section id="first-card">first</section></div></div></div>' +
  '<nav id="arise-desktop-nav"><button>Learning</button><button>DSA Tracker</button></nav></div>';

const OTHER_ROUTE = LEARNING_ROUTE.replace("<h1>Learning</h1>", "<h1>Expenses</h1>");

const OTHER_KEYS = [
  "dsaQuestions",
  "dsaDailyGoal",
  "arise_exam_tracker_v1",
  "dsaMistakeJournal-v1",
  "dsaRevisionSRS",
  "devRevisionSRS",
  "focusSessionsV2",
  "arise-daily-learning-tasks-v1",
  "devTasks"
];

function seed(extra) {
  return Object.assign(
    {
      dsaQuestions: DSA,
      dsaDailyGoal: { target: 3 },
      arise_exam_tracker_v1: EXAMS,
      "dsaMistakeJournal-v1": MISTAKES,
      dsaRevisionSRS: DSA_SRS,
      focusSessionsV2: SESSIONS,
      "arise-daily-learning-tasks-v1": DAILY,
      devTasks: DEV_TASKS
    },
    extra || {}
  );
}

function boot(storage, body) {
  const dom = new JSDOM(
    "<!doctype html><html><body>" + (body == null ? LEARNING_ROUTE : body) + "</body></html>",
    { url: "https://arise.test/", runScripts: "outside-only", pretendToBeVisual: true }
  );
  const w = dom.window;
  for (const [key, value] of Object.entries(storage || seed())) {
    w.localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  }
  w.eval(read("src/ai-learning-coach-widget.js"));
  return w;
}

function snapshot(w) {
  const out = {};
  for (const key of OTHER_KEYS) out[key] = w.localStorage.getItem(key);
  return JSON.stringify(out);
}

function stubAI(w, options) {
  const opts = options || {};
  const calls = [];
  w.__ariseAI = {
    MODELS: [{ id: "test-model", label: "Test" }],
    getSettings: () => ({ model: "test-model" }),
    ask: (system, prompt, extra) => {
      calls.push({ system, prompt, extra });
      if (opts.fail) return Promise.reject(new Error(opts.fail));
      return Promise.resolve(opts.text || "Work on Graphs first; it is your weakest logged topic.");
    }
  };
  return calls;
}

/* ------------------------------------------------------ suite 1: evidence -- */
console.log("\n1. The evidence snapshot is built from real stores only");
{
  const w = boot();
  const snap = w.AriseCoach.evidence({ now: NOW });

  ok(snap.dsa.total === 10, "every logged problem is counted: " + snap.dsa.total);
  ok(snap.dsa.solved === 5, "solved problems are counted from the store: " + snap.dsa.solved);
  ok(snap.dsa.percent === 50, "the percentage follows from those two numbers");
  ok(
    snap.dsa.solvedInWindow === 4,
    "only solves inside the 14-day window count: " + snap.dsa.solvedInWindow
  );
  ok(snap.dsa.dailyGoal === 3, "the daily goal is read, not assumed");
  ok(
    snap.study.minutesLast7 === 110,
    "study minutes honour the 7-day window (110, not 140): " + snap.study.minutesLast7
  );
  ok(snap.study.activeDays === 2, "active days match the sessions in the window");
  ok(
    snap.consistency.planned7 === 4 && snap.consistency.completed7 === 1,
    "planned vs completed comes from the task store: " +
      snap.consistency.planned7 +
      "/" +
      snap.consistency.completed7
  );
  ok(snap.consistency.missedDays === 1, "a day with tasks and no completions is counted");
  ok(
    snap.revision.dsa.due === 1 && snap.revision.dsa.total === 2,
    "due revision cards are counted"
  );
  ok(snap.dev.open === 3 && snap.dev.total === 5, "open dev tasks are counted");
  ok(
    snap.syllabus.openTopics === 3,
    "open syllabus topics are counted: " + snap.syllabus.openTopics
  );
  ok(
    snap.syllabus.lowConfidence === 2,
    "topics rated 1-2/5 are counted: " + snap.syllabus.lowConfidence
  );
  ok(snap.mistakes.total === 3 && snap.mistakes.open === 2, "the mistake journal is counted");
  ok(
    ["dsa", "syllabus", "study", "consistency", "revision", "dev", "mistakes"].every(
      area => typeof snap[area].store === "string" || area === "revision"
    ),
    "each area names the store it was computed from"
  );

  // Nothing invented on an empty account.
  const empty = boot({});
  const blank = empty.AriseCoach.evidence({ now: NOW });
  ok(blank.dsa.total === 0 && blank.dsa.percent === null, "an empty account reports no progress");
  ok(blank.weakTopics === undefined, "no fabricated fields are added");
}

/* --------------------------------------------------- suite 2: redaction -- */
console.log("\n2. Free text is scrubbed before it can reach a prompt");
{
  const hostile = DSA.concat([
    { id: "h1", topic: "See https://evil.example/steal?token=abc", solved: false },
    { id: "h2", topic: "mail me at student@college.edu for notes", solved: false },
    { id: "h3", topic: "A".repeat(200), solved: false }
  ]);
  const w = boot(seed({ dsaQuestions: hostile }));
  const snap = w.AriseCoach.evidence({ now: NOW });
  const json = JSON.stringify(snap);

  ok(!/https?:\/\//.test(json), "no URL survives into the snapshot");
  ok(!/student@college\.edu/.test(json), "no email address survives into the snapshot");
  ok(!/A{100}/.test(json), "over-long free text is truncated");
  ok(
    snap.dsa.topics.every(topic => topic.topic.length <= 40),
    "every topic label is within the 40-character cap"
  );
}

/* --------------------------------------------------- suite 3: weak topics -- */
console.log("\n3. Weak topics are ranked with their evidence");
{
  const w = boot();
  const weak = w.AriseCoach.weakTopics({ now: NOW });

  ok(weak.length >= 3, "several weak signals are found: " + weak.length);
  ok(weak[0].topic === "Graphs", "the weakest logged topic comes first: " + weak[0].topic);
  ok(weak[0].percent === 0 && weak[0].total === 2, "its numbers are the stored ones");
  ok(
    /0 of 2/.test(weak[0].reason) && /dsaQuestions/.test(weak[0].reason),
    "the reason cites the count and the store: " + weak[0].reason
  );
  ok(!weak.some(entry => entry.topic === "Arrays"), "a topic at 75% is not reported as weak");
  ok(
    !weak.some(entry => entry.topic === "Strings"),
    "a topic with a single logged problem is not judged"
  );
  ok(
    weak.some(entry => entry.area === "Semester" && /2 topics rated 1-2\/5/.test(entry.reason)),
    "low-confidence exam topics are included with their reason"
  );
  ok(
    weak.some(entry => entry.area === "Mistake pattern" && /Approach/.test(entry.topic)),
    "a repeated mistake category becomes a weak area"
  );
  ok(
    weak.some(entry => entry.area === "Revision" && entry.total === 1),
    "the revision backlog is included"
  );

  const empty = boot({});
  ok(
    empty.AriseCoach.weakTopics({ now: NOW }).length === 0,
    "no data means no weak topics claimed"
  );
}

/* ------------------------------------------------------------ suite 4: plan -- */
console.log("\n4. The weekly plan needs no AI");
{
  const w = boot();
  ok(!w.__ariseAI, "no AI bridge exists in this window");
  const rows = w.AriseCoach.plan({ now: NOW });

  ok(rows.length === 7, "the plan covers seven days: " + rows.length);
  ok(rows[0].key === "2026-11-10", "the plan starts on the local today: " + rows[0].key);
  ok(rows[6].key === "2026-11-16", "and ends six days later: " + rows[6].key);
  ok(
    rows.every(row => row.focus.length > 0 && row.reason),
    "every day has a focus and a reason"
  );
  ok(
    rows.some(row => row.focus.some(focus => /Exam prep/.test(focus))),
    "the exam inside five days is scheduled"
  );
  ok(
    rows.some(row => row.focus.some(focus => /revision cards/i.test(focus))),
    "the due revision backlog is scheduled"
  );
  ok(
    rows.every(row => row.minutes >= 30 && row.minutes <= 240),
    "daily minutes stay inside a believable range: " + rows.map(r => r.minutes).join(",")
  );
  ok(
    rows[0].minutes === 30,
    "capacity is the 7-day average floored at 30m, not the per-active-day average: " +
      rows[0].minutes
  );
}

/* --------------------------------------------------------- suite 5: ask() -- */
console.log("\n5. Asking the coach: caching, invalidation and honest failure");
{
  const w = boot();
  const calls = stubAI(w);

  w.AriseCoach.ask({ mode: "next", now: NOW })
    .then(answer => {
      ok(answer.offline === false, "a successful call is not marked offline");
      ok(answer.model === "test-model", "the model used is reported");
      ok(calls.length === 1, "exactly one upstream request was made");

      const sent = JSON.parse(calls[0].prompt);
      ok(sent.mode === "next", "the prompt carries the mode");
      ok(sent.snapshot.dsa.total === 10, "the prompt carries the real snapshot");
      ok(!/https?:\/\//.test(calls[0].prompt), "the prompt contains no URL");
      ok(
        /never invent numbers/.test(calls[0].system) &&
          /never claim the student completed/.test(calls[0].system),
        "the system prompt forbids invention and false completion claims"
      );
      ok(calls[0].extra.maxTokens === 600, "the token cap is passed to the proxy");

      ok(w.AriseCoach.cacheState().entries === 1, "the answer is cached");
      return w.AriseCoach.ask({ mode: "next", now: NOW });
    })
    .then(second => {
      ok(second.cached === true, "the same evidence reuses the cached answer");
      ok(calls.length === 1, "no second upstream request was made");

      // Changing the data must invalidate the cached advice.
      const solved = JSON.parse(w.localStorage.getItem("dsaQuestions"));
      solved[0].solved = true;
      solved[0].dateSolved = "2026-11-10";
      w.localStorage.setItem("dsaQuestions", JSON.stringify(solved));

      return w.AriseCoach.ask({ mode: "next", now: NOW });
    })
    .then(third => {
      ok(calls.length === 2, "changed evidence triggers a fresh request");
      ok(third.cached === false, "and the new answer is not flagged as cached");
      ok(w.AriseCoach.cacheState().entries === 2, "both answers are kept");
      return runFailureCases();
    })
    .catch(error => {
      failures.push("ask() chain threw: " + error.message);
      finish();
    });
}

function runFailureCases() {
  console.log("\n6. AI failure, absence and missing subject degrade honestly");

  // 6a. upstream failure (rate limit, network, no key)
  const failing = boot();
  const failCalls = stubAI(failing, { fail: "Rate limited — try again in a bit." });
  return failing.AriseCoach.ask({ mode: "next", now: NOW })
    .then(
      () => {
        ok(false, "a failing upstream call must reject");
      },
      error => {
        ok(error.offline === true, "the rejection is flagged as an AI outage");
        ok(/Rate limited/.test(error.message), "the proxy's message reaches the user");
        ok(failCalls.length === 1, "it made exactly one attempt");
        ok(failing.AriseCoach.cacheState().entries === 0, "a failed answer is never cached");
        ok(
          failing.AriseCoach.weakTopics({ now: NOW }).length > 0,
          "the deterministic guidance still works during an outage"
        );
      }
    )
    .then(() => {
      // 6b. no AI bridge at all (signed out, offline, chunk not loaded)
      const bare = boot();
      return bare.AriseCoach.ask({ mode: "next", now: NOW }).then(answer => {
        ok(answer.offline === true, "no AI bridge yields an offline answer, not a rejection");
        ok(
          /not available/i.test(answer.text),
          "the offline answer says plainly that nothing was generated"
        );
        ok(answer.model === null, "no model is claimed for an offline answer");
        ok(
          bare.AriseCoach.cacheState().entries === 0,
          "an offline placeholder is not stored as an answer"
        );
      });
    })
    .then(() => {
      // 6c. practice/explain with no subject
      const w = boot();
      const calls = stubAI(w);
      return w.AriseCoach.ask({ mode: "explain", subject: "", now: NOW }).then(
        () => {
          ok(false, "explain with no concept must reject");
        },
        error => {
          ok(/which topic or concept/.test(error.message), "it asks for the concept");
          ok(calls.length === 0, "and makes no upstream request");
        }
      );
    })
    .then(() => {
      console.log("\n7. Only the coach's own store is written");
      const w = boot();
      stubAI(w);
      const before = snapshot(w);
      return w.AriseCoach.ask({ mode: "next", now: NOW }).then(() => {
        ok(snapshot(w) === before, "no other widget's store changed");
        ok(
          !!w.localStorage.getItem("arise-ai-learning-coach-v1"),
          "the coach wrote only its own cache key"
        );
        w.AriseCoach.clearCache();
        ok(w.AriseCoach.cacheState().entries === 0, "the cache can be cleared by the user");
        ok(snapshot(w) === before, "clearing the cache still touches nothing else");
      });
    })
    .then(renderChecks)
    .catch(error => {
      failures.push("failure-path chain threw: " + (error && error.message));
    })
    .then(finish);
}

/* ---------------------------------------------------------- suite 8: UI -- */
function renderChecks() {
  console.log("\n8. Facts and AI output stay separate, and the card is reachable");
  const w = boot(
    seed({ dsaQuestions: DSA.concat([{ id: "x", topic: "<b>Graphs</b>", solved: false }]) })
  );
  stubAI(w);
  ok(w.AriseCoach.mount({ now: NOW }) === true, "the coach mounts on the Learning route");
  const card = w.document.getElementById("alc-card");
  ok(!!card, "the card exists");
  ok(
    card.querySelectorAll("section[aria-labelledby]").length === 4,
    "each block is a labelled section"
  );
  ok(
    /From your saved data/.test(card.textContent) && /computed, no AI/.test(card.textContent),
    "the deterministic blocks are labelled as computed, not AI"
  );
  ok(
    /dsaQuestions/.test(card.textContent) && /focusSessionsV2/.test(card.textContent),
    "the facts name the stores they came from"
  );
  ok(!card.querySelector(".alc-answer"), "no AI answer is shown before the user asks");
  ok(
    card.querySelectorAll("img, script, iframe").length === 0,
    "a stored markup title is not parsed into an element"
  );
  ok(
    !!card.querySelector('[role="status"][aria-live="polite"]'),
    "the status line is a live region"
  );
  ok(!!card.querySelector(".alc-sr"), "the concept input has a screen-reader label");

  w.AriseCoach.unmount();
  ok(!w.document.getElementById("alc-card"), "unmount removes the card");

  const other = boot(seed(), OTHER_ROUTE);
  ok(other.AriseCoach.mount({ now: NOW }) === false, "the coach does not mount on Expenses");

  const dsaRoute = boot(
    seed(),
    LEARNING_ROUTE.replace("<h1>Learning</h1>", "<h1>DSA Tracker</h1>")
  );
  ok(dsaRoute.AriseCoach.mount({ now: NOW }) === true, "the coach also mounts on the DSA route");
}

function finish() {
  console.log("\n" + passed + " assertions, " + failures.length + " failures");
  if (failures.length) {
    failures.forEach(label => console.error("  - " + label));
    process.exit(1);
  }
}
