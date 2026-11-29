/**
 * tests/test-command-center.cjs
 * ---------------------------------------------------------------------------
 * Student Command Center (src/command-center.js).
 *
 * The command center is a pure composition layer: it ranks what needs
 * attention using the modules that already own the data, and writes nothing.
 *
 * This suite proves:
 *   1. each signal appears only when its own data supports it, and carries the
 *      evidence it claims to be based on;
 *   2. the ranking is bucketed (now / today / week / watch) and stable;
 *   3. nothing is invented on an empty account, and a missing area is reported
 *      as missing rather than as zero;
 *   4. the card survives collaborators that never loaded;
 *   5. no store is written — the module owns no storage key at all;
 *   6. hostile data is escaped and the card is keyboard/AT reachable;
 *   7. it mounts at the top of the Dashboard stack and nowhere else.
 *
 * Run: node tests/test-command-center.cjs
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

const NOW = new Date(2026, 10, 10, 18, 30, 0); // Tue 10 Nov 2026, 18:30 local
const iso = (dayOffset, hour) => new Date(2026, 10, 10 + dayOffset, hour || 10, 0, 0).toISOString();

const SEED = {
  // Exam in three days with topics still open -> exam signal.
  arise_exam_tracker_v1: {
    exams: [
      {
        id: "e1",
        examName: "DBMS Mid-term",
        subjectName: "DBMS",
        examDate: "2026-11-13",
        topics: [
          { title: "Normalisation", status: "Pending", confidence: 2 },
          { title: "Indexing", status: "Pending", confidence: 4 },
          { title: "ER model", status: "Completed", confidence: 5 }
        ]
      }
    ]
  },
  // An overdue task in the legacy list -> overdue signal.
  // The notification aggregator surfaces tasks overdue by at most one day,
  // so the fixture uses yesterday rather than an older date.
  tasks: [{ id: "t9", title: "Submit assignment 3", dueDate: "2026-11-09", priority: "high" }],
  // Interview today -> interview signal.
  arise_placement_tracker_v1: {
    applications: [
      {
        id: "p1",
        company: "Zoho",
        role: "SDE Intern",
        status: "Interview scheduled",
        interviewDate: "2026-11-10"
      }
    ]
  },
  // One subject far under the threshold -> attendance signal.
  "arise-attendance-tracker-v1": {
    version: 1,
    threshold: 75,
    subjects: [
      { id: "s1", name: "DBMS", attended: 6, total: 10 },
      { id: "s2", name: "OS", attended: 18, total: 20 }
    ]
  },
  // Today's plan partly done, DSA goal unmet -> today signal.
  "arise-daily-learning-tasks-v1": {
    tasks: [
      { id: "d1", text: "Two pointers", completedAt: iso(0, 9), priority: "high", tag: "DSA" },
      { id: "d2", text: "Read ACID", completedAt: null, priority: "medium", tag: "CSE" },
      { id: "d3", text: "Portfolio copy", completedAt: null, priority: "low", tag: "Dev" }
    ],
    archive: {
      "2026-11-09": [{ id: "a1", text: "BFS", completedAt: null, priority: "high", tag: "DSA" }],
      "2026-11-08": [{ id: "a2", text: "DFS", completedAt: null, priority: "high", tag: "DSA" }],
      "2026-11-07": [{ id: "a3", text: "DP", completedAt: null, priority: "high", tag: "DSA" }]
    },
    streak: 1,
    streakDate: "2026-11-10"
  },
  dsaQuestions: [
    { id: "q1", topic: "Graphs", solved: false },
    { id: "q2", topic: "Graphs", solved: false },
    { id: "q3", topic: "Arrays", solved: true, dateSolved: "2026-11-09" },
    { id: "q4", topic: "Arrays", solved: true, dateSolved: "2026-11-08" }
  ],
  dsaDailyGoal: { target: 3 },
  focusSessionsV2: [{ id: "f1", minutes: 45, startedAt: iso(-1, 20) }],
  // Two overlapping manual events -> calendar conflict signal.
  "arise-academic-calendar-v1": {
    __schemaVersion: 1,
    events: [
      {
        id: "c1",
        title: "Viva",
        note: "",
        date: "2026-11-12",
        startTime: "10:00",
        endTime: "11:00",
        category: "exam",
        createdAt: 1,
        updatedAt: 1
      },
      {
        id: "c2",
        title: "Team call",
        note: "",
        date: "2026-11-12",
        startTime: "10:30",
        endTime: "11:30",
        category: "project",
        createdAt: 2,
        updatedAt: 2
      }
    ],
    prefs: {}
  }
};

const DASHBOARD =
  '<div id="arise-main"><header><h1>Dashboard</h1></header>' +
  '<div class="flex-1"><div class="arise-route-state"><div class="space-y-6">' +
  '<section id="first-card">first</section></div></div></div>' +
  '<nav id="arise-desktop-nav"><button>Dashboard</button><button>Exam Tracker</button>' +
  "<button>Learning</button><button>DSA Tracker</button><button>Attendance & Skills</button></nav></div>";

const MODULES = [
  "src/analytics-integrity.js",
  "src/notification-center.js",
  "src/day-plan.js",
  "src/study-horizon.js",
  "src/progress-overview.js",
  "src/academic-calendar-widget.js",
  "src/ai-learning-coach-widget.js",
  "src/command-center.js"
];

function boot(storage, body, modules) {
  const dom = new JSDOM(
    "<!doctype html><html><body>" + (body == null ? DASHBOARD : body) + "</body></html>",
    { url: "https://arise.test/", runScripts: "outside-only", pretendToBeVisual: true }
  );
  const w = dom.window;
  for (const [key, value] of Object.entries(storage || SEED)) {
    w.localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  }
  (modules || MODULES).forEach(file => w.eval(read(file)));
  return w;
}

/* -------------------------------------------------------- suite 1: signals -- */
console.log("\n1. Every signal is backed by its own data");
{
  const w = boot();
  const items = w.AriseCommand.attention({ now: NOW });
  const byId = {};
  items.forEach(item => {
    byId[item.id] = item;
  });

  ok(items.length >= 6, "several signals fire on a realistic account: " + items.length);

  ok(!!byId["exam:e1"], "the exam three days out with open topics is raised");
  ok(
    byId["exam:e1"] && /2 topics still open/.test(byId["exam:e1"].why),
    "the exam signal states the open-topic count: " + (byId["exam:e1"] || {}).why
  );
  ok(byId["exam:e1"].bucket === "now", "an exam inside three days is a now item");

  ok(!!byId.overdue, "the overdue assignment is raised");
  ok(
    byId.overdue && /Submit assignment 3/.test(byId.overdue.why),
    "the overdue signal names the record"
  );

  ok(!!byId["interview:placement:p1:0"], "today's interview is raised");
  ok(
    byId["interview:placement:p1:0"] && /is today/.test(byId["interview:placement:p1:0"].title),
    "the interview signal says it is today"
  );

  ok(!!byId.attendance, "the subject below the threshold is raised");
  ok(
    byId.attendance && /DBMS is at 60%/.test(byId.attendance.why),
    "the attendance signal quotes the real percentage: " + (byId.attendance || {}).why
  );
  ok(byId.attendance.bucket === "now", "under 65% is treated as urgent");

  ok(!!byId["today-plan"], "today's unfinished plan is raised at 18:30");
  ok(
    byId["today-plan"] &&
      /2 tasks/.test(byId["today-plan"].why) &&
      /0\/3/.test(byId["today-plan"].why),
    "the today signal reports the open count and the DSA goal"
  );

  ok(!!byId["weak-topic"], "the weakest logged topic is raised");
  ok(
    byId["weak-topic"] && byId["weak-topic"].bucket === "week",
    "a weak topic is a this-week item, not an emergency"
  );

  ok(!!byId["calendar-conflict"], "the overlapping manual events are raised");
  ok(!!byId.consistency, "three days of unfinished plans are raised");
  ok(!!byId["missing-data"], "the empty trackers are reported as missing");
  ok(
    byId["missing-data"] &&
      /Projects/.test(byId["missing-data"].why) &&
      byId["missing-data"].bucket === "watch",
    "a missing tracker is a watch item, not a zero score"
  );

  ok(
    items.every(
      item => item.title && item.why && Array.isArray(item.evidence) && item.evidence.length
    ),
    "every item carries a title, a reason and at least one evidence row"
  );
  ok(
    items.every(item => item.evidence.every(row => row.store)),
    "every evidence row names the store or module it came from"
  );
}

/* -------------------------------------------------------- suite 2: ranking -- */
console.log("\n2. The ranking is bucketed and stable");
{
  const w = boot();
  const items = w.AriseCommand.attention({ now: NOW });
  const weights = { now: 0, today: 1, week: 2, watch: 3 };
  const order = items.map(item => weights[item.bucket]);
  ok(
    order.every((value, index) => index === 0 || order[index - 1] <= value),
    "buckets never go backwards: " + order.join(",")
  );

  const again = w.AriseCommand.attention({ now: NOW });
  ok(JSON.stringify(again) === JSON.stringify(items), "the same data produces the same ranking");

  const top = w.AriseCommand.attention({ now: NOW, limit: 3 });
  ok(top.length === 3, "the limit is honoured");
  ok(
    JSON.stringify(top) === JSON.stringify(items.slice(0, 3)),
    "the limited list is the head of the full list"
  );

  const info = w.AriseCommand.summary({ now: NOW });
  ok(
    info.counts.now + info.counts.today + info.counts.week + info.counts.watch === info.total,
    "the bucket counts add up to the total"
  );
  ok(info.top.length === 3, "the summary exposes the top three");
  ok(
    info.sources.length >= 5,
    "the summary names the modules that contributed: " + info.sources.map(s => s.module).join(",")
  );
}

/* --------------------------------------------------- suite 3: honest gaps -- */
console.log("\n3. An empty account invents nothing");
{
  const w = boot({});
  const items = w.AriseCommand.attention({ now: NOW });
  ok(
    items.every(item => item.bucket === "watch"),
    "with no data, only missing-tracker notices remain: " + items.map(i => i.bucket).join(",")
  );
  ok(
    !items.some(item => /exam|overdue|interview|attendance|today-plan/.test(item.id)),
    "no deadline, exam or attendance claim is fabricated"
  );
  const info = w.AriseCommand.summary({ now: NOW });
  ok(info.counts.now === 0 && info.counts.today === 0, "nothing is reported as urgent");

  // A quiet, complete account should not shout.
  const quiet = boot({
    dsaQuestions: [
      { id: "q1", topic: "Arrays", solved: true, dateSolved: "2026-11-10" },
      { id: "q2", topic: "Arrays", solved: true, dateSolved: "2026-11-09" }
    ],
    dsaDailyGoal: { target: 1 },
    "arise-daily-learning-tasks-v1": {
      tasks: [
        { id: "d1", text: "One problem", completedAt: iso(0, 9), priority: "high", tag: "DSA" }
      ],
      archive: {}
    },
    focusSessionsV2: [{ id: "f1", minutes: 60, startedAt: iso(0, 9) }],
    projects: [{ id: "p1", title: "Portfolio", checklist: {} }]
  });
  const quietItems = quiet.AriseCommand.attention({ now: NOW });
  ok(
    !quietItems.some(item => item.bucket === "now"),
    "a caught-up account has nothing in the now bucket"
  );
}

/* ------------------------------------------------- suite 4: missing modules -- */
console.log("\n4. Collaborators that never loaded remove signals, not the card");
{
  const w = boot(SEED, DASHBOARD, ["src/command-center.js"]);
  const items = w.AriseCommand.attention({ now: NOW });
  ok(items.length === 0, "with no collaborators there is nothing to rank: " + items.length);
  const info = w.AriseCommand.summary({ now: NOW });
  ok(
    info.missingSources.length === 6,
    "all six sources are reported as not loaded: " + info.missingSources.join(",")
  );
  ok(w.AriseCommand.mount({ now: NOW }) === true, "the card still mounts");
  const card = w.document.getElementById("cc-card");
  ok(!!card && /No source module has loaded yet/.test(card.textContent), "and says so plainly");
  ok(
    /Nothing in your saved data needs attention/.test(card.textContent),
    "it does not manufacture urgency"
  );
}

/* ------------------------------------------------------- suite 5: read-only -- */
console.log("\n5. The module writes nothing");
{
  const w = boot();
  const before = Object.keys(w.localStorage)
    .sort()
    .map(k => k + "=" + w.localStorage.getItem(k));
  ok(!("storageKey" in w.AriseCommand), "the module exposes no storage key of its own");
  w.AriseCommand.mount({ now: NOW });
  w.AriseCommand.refresh({ now: NOW });
  w.AriseCommand.attention({ now: NOW });
  const after = Object.keys(w.localStorage)
    .sort()
    .map(k => k + "=" + w.localStorage.getItem(k));
  ok(
    JSON.stringify(before) === JSON.stringify(after),
    "no store was created or modified by rendering the card"
  );
  const src = read("src/command-center.js");
  ok(
    !/localStorage\.(setItem|removeItem)/.test(src),
    "the source contains no write to localStorage"
  );
  ok(
    !/localStorage\.getItem/.test(src),
    "the source reads no store directly — every value comes from an owning module"
  );
}

/* --------------------------------------------------------- suite 6: safety -- */
console.log("\n6. Hostile data is escaped and the card is reachable");
{
  const hostile = JSON.parse(JSON.stringify(SEED));
  hostile.arise_exam_tracker_v1.exams[0].examName =
    '<img src=x onerror="window.__pwned=1">Mid-term';
  const w = boot(hostile);
  w.AriseCommand.mount({ now: NOW });
  const card = w.document.getElementById("cc-card");

  ok(w.__pwned !== 1, "a stored title did not execute");
  ok(
    card.querySelectorAll("img, script, iframe").length === 0,
    "no stored markup became an element"
  );
  ok(
    card.querySelectorAll(".cc-item").length === 3,
    "only the top three are rendered before expanding: " + card.querySelectorAll(".cc-item").length
  );
  ok(!!card.querySelector(".cc-btn-more"), "the remaining items are behind an explicit control");
  ok(
    card.querySelectorAll(".cc-item > .cc-btn").length >= 1,
    "items that can be acted on expose a button"
  );
  ok(
    Array.prototype.every.call(
      card.querySelectorAll(".cc-evidence-store"),
      el => el.textContent.length > 0
    ),
    "every evidence row names its source"
  );
  ok(
    !!card.querySelector("#cc-title") && card.getAttribute("aria-labelledby") === "cc-title",
    "the card is labelled by its heading"
  );

  card.querySelector(".cc-btn-more").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  const total = w.AriseCommand.attention({ now: NOW }).length;
  ok(
    card.querySelectorAll(".cc-item").length === total,
    "expanding shows every ranked item: " + card.querySelectorAll(".cc-item").length + "/" + total
  );
}

/* ------------------------------------------------------ suite 7: placement -- */
console.log("\n7. It joins the Dashboard stack and nowhere else");
{
  const w = boot();
  ok(w.AriseCommand.mount({ now: NOW }) === true, "the card mounts on the Dashboard");
  const stack = w.document.querySelector(".space-y-6");
  // Appended, not inserted at the top: the card mounts after the shell has
  // painted, and top insertion measured CLS 0.09 (1440px) / 0.39 (390px)
  // against a 0.002 baseline.
  ok(
    stack.contains(w.document.getElementById("cc-card")),
    "the command center joins the dashboard stack"
  );
  ok(
    stack.lastElementChild === w.document.getElementById("cc-card"),
    "and is appended, so already-painted cards do not shift"
  );
  w.AriseCommand.unmount();
  ok(!w.document.getElementById("cc-card"), "unmount removes it");

  const other = boot(SEED, DASHBOARD.replace("<h1>Dashboard</h1>", "<h1>Expenses</h1>"));
  ok(other.AriseCommand.mount({ now: NOW }) === false, "it does not mount on another route");
}

console.log("\n" + passed + " assertions, " + failures.length + " failures");
if (failures.length) {
  failures.forEach(label => console.error("  - " + label));
  process.exit(1);
}
