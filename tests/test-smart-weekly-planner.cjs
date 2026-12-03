/**
 * tests/test-smart-weekly-planner.cjs
 * ---------------------------------------------------------------------------
 * Smart Weekly Planner (src/smart-weekly-planner.js).
 *
 * The planner must compose the existing horizon + calendar rather than become
 * another private copy of exams, tasks, DSA or revision data. A draft is free
 * to generate; only an explicit accept writes calendar events.
 *
 * Run: node tests/test-smart-weekly-planner.cjs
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

const NOW = new Date(2026, 10, 10, 9, 0, 0); // Tuesday 10 Nov 2026
const key = offset => {
  const d = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() + offset);
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
};
const minutes = time => {
  const parts = String(time).split(":").map(Number);
  return parts[0] * 60 + parts[1];
};

const EXAMS = {
  version: 2,
  exams: [
    {
      id: "e1",
      examName: "DBMS Mid-term",
      subjectName: "DBMS",
      examDate: key(2),
      topics: [
        { id: "t1", title: "Normalisation", status: "Not Started", confidence: 1 },
        { id: "t2", title: "Transactions", status: "In Progress", confidence: 2 }
      ]
    }
  ]
};

const CALENDAR = {
  __schemaVersion: 1,
  events: [
    {
      id: "cal_busy",
      title: "College society meeting",
      note: "",
      date: key(1),
      startTime: "17:00",
      endTime: "18:00",
      category: "personal",
      createdAt: 1,
      updatedAt: 1
    }
  ],
  prefs: {}
};

const SETTINGS = {
  __schemaVersion: 1,
  settings: {
    availability: { 0: 90, 1: 90, 2: 90, 3: 90, 4: 90, 5: 90, 6: 90 },
    sessionMinutes: 45,
    startTime: "17:00"
  },
  plans: {}
};

const DASHBOARD =
  '<div id="arise-main"><header><h1>Dashboard</h1></header>' +
  '<div class="flex-1"><div class="arise-route-state"><div class="space-y-6">' +
  '<section id="existing">existing</section></div></div></div></div>';

function seedDefaults() {
  return {
    arise_exam_tracker_v1: EXAMS,
    dsaQuestions: [
      { id: "q1", solved: true },
      { id: "q2", solved: false },
      { id: "q3", solved: false }
    ],
    dsaDailyGoal: { target: 2 },
    focusSessionsV2: [
      {
        id: "s1",
        minutes: 60,
        startedAt: new Date(2026, 10, 9, 10, 0).toISOString()
      }
    ],
    dsaRevisionSRS: {
      r1: { title: "Kahn's algorithm", due: key(0), interval: 7, reps: 3 }
    },
    "arise-academic-calendar-v1": CALENDAR,
    "arise-smart-planner-v1": SETTINGS
  };
}

function boot(storage, body) {
  const dom = new JSDOM(
    "<!doctype html><html><body>" + (body == null ? DASHBOARD : body) + "</body></html>",
    { url: "https://arise.test/", runScripts: "outside-only", pretendToBeVisual: true }
  );
  const w = dom.window;
  for (const [key, value] of Object.entries(storage || seedDefaults())) {
    w.localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  }
  w.eval(read("src/widget-shared-utils.js"));
  w.eval(read("src/notification-center.js"));
  w.eval(read("src/study-horizon.js"));
  w.eval(read("src/academic-calendar-widget.js"));
  w.eval(read("src/smart-weekly-planner.js"));
  return w;
}

function featureSnapshot(w) {
  const out = {};
  for (const key of [
    "arise_exam_tracker_v1",
    "dsaQuestions",
    "dsaDailyGoal",
    "dsaRevisionSRS",
    "focusSessionsV2"
  ]) {
    out[key] = w.localStorage.getItem(key);
  }
  return out;
}

/* ---------------------------------------------------------- 1: the draft -- */
console.log("\n1. A draft is composed from existing owners and writes nothing");
{
  const w = boot();
  const before = featureSnapshot(w);
  const calendarBefore = w.localStorage.getItem("arise-academic-calendar-v1");
  const plannerBefore = w.localStorage.getItem("arise-smart-planner-v1");
  const P = w.ArisePlanner;

  ok(!!P, "the public API is installed");
  const plan = P.generate({ now: NOW, days: 7 });
  ok(plan.days.length === 7, "a seven-day draft is generated");
  ok(plan.sessions.length > 0, "real exam/DSA/revision load becomes sessions");
  ok(
    plan.sessions.some(s => /DBMS/.test(s.title)),
    "exam preparation comes from the horizon"
  );
  ok(
    plan.sessions.some(s => /DSA/.test(s.title)),
    "the DSA backlog comes from the horizon"
  );
  ok(
    plan.sessions.some(s => /Kahn/.test(s.title)),
    "due revision comes through the calendar/notification owner"
  );
  ok(
    plan.sessions.every(s => s.reason && s.minutes > 0 && s.startTime && s.endTime),
    "every session carries its reason, duration and clock time"
  );
  ok(
    JSON.stringify(featureSnapshot(w)) === JSON.stringify(before),
    "generation never writes a feature store"
  );
  ok(
    w.localStorage.getItem("arise-academic-calendar-v1") === calendarBefore,
    "generation never writes calendar events"
  );
  ok(
    w.localStorage.getItem("arise-smart-planner-v1") === plannerBefore,
    "generation never persists a draft"
  );
  w.close();
}

/* ------------------------------------------------ 2: availability & time -- */
console.log("\n2. Availability, conflicts and overload are handled honestly");
{
  const w = boot();
  const plan = w.ArisePlanner.generate({ now: NOW, days: 7 });
  const byDay = {};
  plan.sessions.forEach(session => {
    (byDay[session.date] = byDay[session.date] || []).push(session);
  });
  ok(
    Object.values(byDay).every(rows =>
      rows.every((row, index) => {
        if (index === 0) return true;
        return minutes(row.startTime) >= minutes(rows[index - 1].endTime);
      })
    ),
    "sessions on a day never overlap"
  );
  ok(
    Object.keys(byDay).every(
      day =>
        byDay[day].reduce((sum, row) => sum + row.minutes, 0) <=
        w.ArisePlanner.settings().availability[new Date(day + "T00:00:00").getDay()]
    ),
    "planned minutes never exceed the user's daily availability"
  );
  const tomorrow = plan.days.find(day => day.key === key(1));
  ok(
    tomorrow.sessions.every(s => !(minutes(s.startTime) < 18 * 60 && minutes(s.endTime) > 17 * 60)),
    "a timed calendar event blocks its clock interval"
  );
  ok(
    plan.days.every(day => Array.isArray(day.unscheduled)),
    "work that does not fit is reported, not silently dropped"
  );

  const settings = w.ArisePlanner.settings();
  settings.availability = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  const saved = w.ArisePlanner.saveSettings(settings);
  ok(saved.ok === true, "availability can be saved");
  const off = w.ArisePlanner.generate({ now: NOW, days: 7 });
  ok(off.sessions.length === 0, "a week marked unavailable gets no invented sessions");
  ok(
    off.days.every(day => day.availableMinutes === 0),
    "zero-availability days stay zero"
  );
  w.close();
}

/* ----------------------------------------------------- 3: accept & clear -- */
console.log("\n3. Accepting replaces one planner-owned calendar set; clearing removes it");
{
  const w = boot();
  const P = w.ArisePlanner;
  const plan = P.generate({ now: NOW, days: 7 });
  const baseManual = w.AriseCalendar.events({ now: NOW }).filter(
    entry => entry.origin === "manual"
  ).length;

  const accepted = P.accept(plan);
  ok(accepted.ok === true, "a valid draft is accepted: " + (accepted.error || ""));
  const after = w.AriseCalendar.events({ now: NOW }).filter(entry => entry.origin === "manual");
  ok(
    after.length === baseManual + plan.sessions.length,
    "each accepted session becomes one calendar event"
  );
  ok(
    after.filter(entry => /^Smart plan/.test(entry.title)).every(entry => entry.startTime),
    "accepted events are timed"
  );
  const current = P.current({ now: NOW });
  ok(!!current && current.sessions.length === plan.sessions.length, "the accepted plan is current");
  ok(
    current.sessions.every(s => s.calendarEventId),
    "accepted sessions retain their calendar event ids"
  );

  const again = P.accept(plan);
  ok(again.ok === true, "re-accepting the same week is safe");
  const afterAgain = w.AriseCalendar.events({ now: NOW }).filter(
    entry => entry.origin === "manual"
  ).length;
  ok(afterAgain === baseManual + plan.sessions.length, "regenerating never duplicates events");

  const done = P.toggleSession(current.sessions[0].id, true);
  ok(done.ok === true, "a session can be marked done in the planner");
  ok(
    P.current({ now: NOW }).sessions.find(s => s.id === current.sessions[0].id).done === true,
    "done state persists"
  );

  const cleared = P.clear({ now: NOW });
  ok(cleared.ok === true, "the accepted plan clears");
  const finalManual = w.AriseCalendar.events({ now: NOW }).filter(
    entry => entry.origin === "manual"
  ).length;
  ok(finalManual === baseManual, "clear removes only planner-created calendar events");
  ok(P.current({ now: NOW }) === null, "no accepted plan remains");
  w.close();
}

/* ---------------------------------------------------------- 4: resilience -- */
console.log("\n4. Corrupt state and hostile labels fail safely");
{
  const w = boot({
    ...seedDefaults(),
    "arise-smart-planner-v1": "{broken",
    arise_exam_tracker_v1: {
      exams: [
        {
          id: "x",
          examName: '<img src=x onerror="boom()">',
          subjectName: "<script>alert(1)</script>",
          examDate: key(1),
          topics: [{ title: "Topic", status: "Not Started", confidence: 1 }]
        }
      ]
    }
  });
  const settings = w.ArisePlanner.settings();
  ok(settings.sessionMinutes === 45, "a corrupt planner store falls back to defaults");
  const plan = w.ArisePlanner.generate({ now: NOW, days: 2 });
  ok(plan.sessions.length > 0, "a corrupt planner store does not block generation");
  w.ArisePlanner.mount({ now: NOW });
  const card = w.document.getElementById("swp-card");
  ok(!!card, "the card still mounts");
  ok(!card.querySelector("img") && !card.querySelector("script"), "hostile labels are escaped");
  w.close();
}

/* --------------------------------------------------------------- 5: UI/API -- */
console.log("\n5. Dashboard mounting, registration and storage ownership");
{
  const w = boot();
  const P = w.ArisePlanner;
  ok(P.storageKey === "arise-smart-planner-v1", "the store key is documented");
  ok(typeof P.generate === "function" && typeof P.accept === "function", "the API is complete");
  w.ArisePlanner.mount({ now: NOW });
  const card = w.document.getElementById("swp-card");
  ok(!!card, "the planner card mounts on Dashboard");
  ok(
    card.parentElement.classList.contains("space-y-6") &&
      w.document.getElementById("existing") !== null,
    "it appends to the existing stack without replacing cards"
  );
  ok(card.querySelectorAll(".swp-day").length === 7, "seven day rows are rendered");
  ok(
    /availability/i.test(card.textContent) && /calendar/i.test(card.textContent),
    "the card explains availability and the calendar contract"
  );
  w.ArisePlanner.mount({ now: NOW });
  ok(w.document.querySelectorAll("#swp-card").length === 1, "repeated mounts keep one card");

  const other = boot(undefined, DASHBOARD.replace("Dashboard", "Expenses"));
  other.ArisePlanner.mount({ now: NOW });
  ok(!other.document.getElementById("swp-card"), "it never mounts on an unrelated route");
  other.close();
  w.close();
}

/* ---------------------------------------------------------- 6: integration -- */
{
  console.log("\n6. Assets and storage are registered");
  const html = read("index.html");
  const manifest = JSON.parse(
    html.match(
      /<script type="application\/json" id="arise-widget-manifest">([\s\S]*?)<\/script>/
    )[1]
  );
  const sw = JSON.parse(read("scripts/tools/sw-extended-base.json"));
  const schema = require("../src/cloud/storage-schema.js");
  const keys = read("src/storage-keys.js");
  const plannerIndex = manifest.scripts.indexOf("./src/smart-weekly-planner.js");
  const horizonIndex = manifest.scripts.indexOf("./src/study-horizon.js");
  const calendarIndex = manifest.scripts.indexOf("./src/academic-calendar-widget.js");

  ok(
    plannerIndex > horizonIndex && plannerIndex > calendarIndex,
    "the planner loads after its APIs"
  );
  ok(html.includes('href="./styles/smart-weekly-planner.css"'), "the stylesheet is linked");
  ok(
    sw.includes("./src/smart-weekly-planner.js") &&
      sw.includes("./styles/smart-weekly-planner.css"),
    "both assets are in the offline shell"
  );
  ok(new Set(sw).size === sw.length, "the offline shell has no duplicate entries");
  ok(schema.isLocalKey("arise-smart-planner-v1"), "the planner store is cloud-sync allowlisted");
  ok(
    /key: "arise-smart-planner-v1"/.test(keys) && /smart-weekly-planner\.js/.test(keys),
    "the storage manifest names the owner"
  );
  const css = read("styles/smart-weekly-planner.css");
  ok(
    /prefers-reduced-motion/.test(css) && /@media \(max-width: 680px\)/.test(css),
    "the UI handles reduced motion and small screens"
  );
  ok(!/\.glass-card\s*\{/.test(css), "the stylesheet does not restyle shared cards");
}

console.log(
  "\nSmart Weekly Planner: " + passed + " assertions passed, " + failures.length + " failed."
);
if (failures.length) {
  failures.forEach(label => console.error(" - " + label));
  process.exit(1);
}
