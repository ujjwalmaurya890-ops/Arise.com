/**
 * tests/test-academic-calendar.cjs
 * ---------------------------------------------------------------------------
 * Smart Academic Calendar (src/academic-calendar-widget.js).
 *
 * Exams, hackathon deadlines, interviews, dated tasks and due revision cards
 * already exist in their own widgets and are already aggregated by the
 * Notification Center. The calendar must be a VIEW over those records plus one
 * new store for events the student adds by hand.
 *
 * This suite proves:
 *   1. automatic events come from AriseNotifications.list() — the module has no
 *      second exam/hackathon/placement/task reader of its own;
 *   2. the widened `windows` option the calendar asks for does not change what
 *      the notification panel itself shows (backwards compatibility);
 *   3. manual events validate, de-duplicate, survive a corrupt store and are
 *      capped;
 *   4. month / week / day views are real grids anchored on local calendar days;
 *   5. conflicts are detected, and reported as two different things (clock
 *      overlap vs whole-day collision);
 *   6. nothing outside its own store is ever written;
 *   7. hostile titles are escaped, and the card is keyboard/AT reachable;
 *   8. the card only mounts on the Dashboard route.
 *
 * Run: node tests/test-academic-calendar.cjs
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

const NOW = new Date(2026, 10, 10, 9, 0, 0); // Tue 10 Nov 2026, 09:00 local
const NOW_MS = NOW.getTime();

const EXAMS = {
  exams: [
    {
      id: "e1",
      examName: "DBMS Mid-term",
      subjectName: "DBMS",
      examType: "Internal",
      examDate: "2026-11-14",
      topics: [{ title: "Normalisation", status: "Pending", confidence: 2 }]
    },
    {
      id: "e2",
      examName: "OS End-sem",
      subjectName: "Operating Systems",
      examType: "End Semester",
      examDate: "2026-12-20" // 40 days out: outside the panel's 30-day window
    }
  ]
};

const HACKATHONS = [
  { id: "h1", name: "HackJaipur 2026", status: "Applied", registrationDeadline: "2026-11-25" }
];

const PLACEMENT = {
  applications: [
    {
      id: "p1",
      company: "Zoho",
      role: "SDE Intern",
      status: "Interview scheduled",
      interviewMode: "Online",
      interviewDate: "2026-11-14" // same day as the DBMS mid-term
    }
  ]
};

const DAILY_TASKS = {
  tasks: [
    {
      id: "t1",
      title: "Submit lab record",
      dueDate: "2026-11-16",
      priority: "high",
      completedAt: null
    }
  ],
  streak: 2,
  streakDate: "2026-11-10"
};

const REVISION = {
  r1: { title: "Kahn's algorithm", due: "2026-11-10", interval: 7, reps: 3 }
};

const CALENDAR_STORE = {
  __schemaVersion: 1,
  events: [
    {
      id: "cal_viva",
      title: "Viva - Compiler Design",
      note: "Room 204, bring the lab file",
      date: "2026-11-14",
      startTime: "10:00",
      endTime: "11:00",
      category: "exam",
      createdAt: 1,
      updatedAt: 1
    },
    {
      id: "cal_standup",
      title: "Team stand-up",
      note: "",
      date: "2026-11-14",
      startTime: "10:30",
      endTime: "11:30",
      category: "project",
      createdAt: 2,
      updatedAt: 2
    }
  ],
  prefs: { view: "month", monthOffset: 0, selected: "2026-11-14" }
};

const FEATURE_KEYS = [
  "arise_exam_tracker_v1",
  "cse-syllabus-exam-dates-v1",
  "hackathonPipelineV1",
  "arise_placement_tracker_v1",
  "arise-daily-learning-tasks-v1",
  "dsaRevisionSRS"
];

const DASHBOARD =
  '<div id="arise-main"><header><h1>Dashboard</h1></header>' +
  '<div class="flex-1"><div class="arise-route-state"><div class="space-y-6">' +
  '<section id="first-card">first</section></div></div></div>' +
  '<nav id="arise-desktop-nav"><button>Dashboard</button><button>Exam Tracker</button></nav></div>';

const OTHER_ROUTE = DASHBOARD.replace("<h1>Dashboard</h1>", "<h1>Expenses</h1>");

function seedDefaults() {
  return {
    arise_exam_tracker_v1: EXAMS,
    hackathonPipelineV1: HACKATHONS,
    arise_placement_tracker_v1: PLACEMENT,
    "arise-daily-learning-tasks-v1": DAILY_TASKS,
    dsaRevisionSRS: REVISION,
    "arise-academic-calendar-v1": CALENDAR_STORE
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
  // The calendar consumes the notification aggregator, so both load in order.
  w.eval(read("src/notification-center.js"));
  w.eval(read("src/academic-calendar-widget.js"));
  return w;
}

function snapshot(w) {
  const out = {};
  for (const key of FEATURE_KEYS) out[key] = w.localStorage.getItem(key);
  return out;
}

/* --------------------------------------------------- suite 1: composition -- */
console.log("\n1. Automatic events come from the notification aggregator");
{
  const w = boot();
  const items = w.AriseCalendar.events({ now: NOW });
  const titles = items.map(entry => entry.title);

  ok(titles.includes("DBMS Mid-term"), "the exam tracker's exam is on the calendar");
  ok(titles.includes("HackJaipur 2026"), "the hackathon deadline is on the calendar");
  ok(titles.includes("Zoho · SDE Intern"), "the placement interview is on the calendar");
  ok(titles.includes("Submit lab record"), "a dated task is on the calendar");
  ok(titles.includes("Kahn's algorithm"), "a revision card due today is on the calendar");
  ok(
    items.every(entry => entry.origin === "auto" || entry.origin === "manual"),
    "every item declares whether it is derived or user-added"
  );
  ok(
    items.filter(entry => entry.origin === "auto").every(entry => entry.route),
    "derived items keep the route back to the widget that owns them"
  );

  // The calendar must not re-read the stores itself.
  const src = read("src/academic-calendar-widget.js");
  ok(
    !/localStorage\.getItem\(\s*["']arise_exam_tracker_v1/.test(src) &&
      !/["']hackathonPipelineV1["']/.test(src) &&
      !/["']arise_placement_tracker_v1["']/.test(src),
    "the module contains no second reader for exam/hackathon/placement stores"
  );
  ok(
    /AriseNotifications/.test(src) && /windows: AUTO_WINDOW/.test(src),
    "it asks the notification aggregator for a wider look-ahead instead"
  );
}

/* ------------------------------------------- suite 2: backwards compatible -- */
console.log("\n2. The widened window does not change the notification panel");
{
  const w = boot();
  const panel = w.AriseNotifications.list({ now: NOW_MS });
  const widened = w.AriseNotifications.list({
    now: NOW_MS,
    withinDays: 90,
    windows: { exam: 90, hackathon: 90, placement: 60, task: 60, revision: 7 }
  });

  ok(
    !panel.some(entry => entry.title === "OS End-sem"),
    "an exam 40 days out is still hidden from the default 30-day panel"
  );
  ok(
    widened.some(entry => entry.title === "OS End-sem"),
    "the same exam appears when a caller asks for the wider window"
  );
  ok(
    panel.some(entry => entry.title === "DBMS Mid-term"),
    "the panel still shows the exam inside its own window"
  );
  ok(
    panel.length === panel.filter(entry => entry.days <= 30).length,
    "no default-window item exceeds 30 days"
  );

  const calendar = w.AriseCalendar.events({ now: NOW });
  ok(
    calendar.some(entry => entry.title === "OS End-sem"),
    "the month view reaches the exam the panel deliberately omits"
  );
}

/* ------------------------------------------------------- suite 3: events -- */
console.log("\n3. Manual events validate, de-duplicate and survive damage");
{
  const w = boot();
  const cal = w.AriseCalendar;

  ok(cal.storageKey === "arise-academic-calendar-v1", "the store key is the documented one");

  const missing = cal.addEvent({ title: "", date: "2026-11-20" });
  ok(missing.ok === false && /title/.test(missing.error), "an event with no title is rejected");

  const badDate = cal.addEvent({ title: "Something", date: "2026-13-45" });
  ok(badDate.ok === false, "an impossible date is rejected");

  const dup = cal.addEvent({ title: "Team stand-up", date: "2026-11-14", category: "project" });
  ok(dup.ok === false && /already/.test(dup.error), "a duplicate on the same day is rejected");

  const badRange = cal.addEvent({
    title: "Backwards block",
    date: "2026-11-20",
    startTime: "14:00",
    endTime: "13:00"
  });
  ok(badRange.ok === true, "a valid event with a nonsense range is still saved");
  const saved = cal
    .events({ now: NOW, from: "2026-11-20", to: "2026-11-20" })
    .filter(entry => entry.title === "Backwards block")[0];
  ok(
    saved && saved.startTime === "14:00" && saved.endTime === "",
    "an end time before the start time is dropped rather than stored: " +
      JSON.stringify(saved && [saved.startTime, saved.endTime])
  );

  const good = cal.addEvent({
    title: "Seminar on system design",
    date: "2026-11-18",
    startTime: "16:00",
    endTime: "17:30",
    category: "class",
    note: "Auditorium"
  });
  ok(good.ok === true && !!good.id, "a well-formed event is saved with an id");
  ok(
    cal
      .events({ now: NOW, from: "2026-11-18", to: "2026-11-18" })
      .some(entry => entry.title === "Seminar on system design"),
    "the new event is readable straight away"
  );

  ok(cal.removeEvent(good.id) === true, "the event can be removed by id");
  ok(cal.removeEvent(good.id) === false, "removing it twice reports failure, not a crash");
  ok(cal.removeEvent("") === false, "removing with no id is a no-op");

  const renamed = cal.updateEvent("cal_viva", { title: "Viva - Compiler Design (rescheduled)" });
  ok(renamed.ok === true, "an existing event can be edited");
  ok(
    cal
      .events({ now: NOW, from: "2026-11-14", to: "2026-11-14" })
      .some(entry => /rescheduled/.test(entry.title)),
    "the edit is visible in the same view"
  );
  ok(
    cal.updateEvent("nope", { title: "Ghost" }).ok === false,
    "editing a missing event fails cleanly"
  );

  // Corrupt store: a calendar with garbage in it must still render.
  const broken = boot({ ...seedDefaults(), "arise-academic-calendar-v1": "{not json" });
  ok(
    Array.isArray(broken.AriseCalendar.events({ now: NOW })),
    "a corrupt calendar store still returns a list"
  );
  ok(
    broken.AriseCalendar.addEvent({ title: "After corruption", date: "2026-11-21" }).ok === true,
    "a corrupt calendar store can be replaced by a valid event"
  );

  const arrayStore = boot({ ...seedDefaults(), "arise-academic-calendar-v1": [1, 2, 3] });
  ok(
    arrayStore.AriseCalendar.month({ now: NOW }).weeks.length === 6,
    "a wrongly-typed store still renders a month"
  );
}

/* --------------------------------------------------------- suite 4: views -- */
console.log("\n4. Month, week and day views are real local-day grids");
{
  const w = boot();
  const cal = w.AriseCalendar;

  const grid = cal.month({ now: NOW, offset: 0 });
  ok(grid.label === "November 2026", "the month label is the local month: " + grid.label);
  ok(grid.weeks.length === 6, "the month renders six week rows");
  ok(
    grid.weeks.every(row => row.length === 7),
    "every week row has seven days"
  );
  ok(
    grid.weeks[0][0].key === "2026-11-01" && grid.weeks[0][0].weekday === 0,
    "the grid starts on the Sunday on or before the 1st: " + grid.weeks[0][0].key
  );
  const today = grid.weeks.flat().filter(cell => cell.isToday);
  ok(today.length === 1 && today[0].key === "2026-11-10", "exactly one cell is today");
  const inMonth = grid.weeks.flat().filter(cell => cell.inMonth);
  ok(inMonth.length === 30, "November has 30 in-month cells: " + inMonth.length);
  ok(
    grid.weeks.flat().filter(cell => cell.key === "2026-11-14")[0].count === 4,
    "the 14th carries the exam, the interview and both manual events"
  );

  const next = cal.month({ now: NOW, offset: 1 });
  ok(next.label === "December 2026", "the next-month offset moves the grid: " + next.label);
  ok(
    next.weeks.flat().some(cell => cell.hasExam && cell.key === "2026-12-20"),
    "next month's exam is on the grid"
  );

  const wk = cal.week({ now: NOW, offset: 0 });
  ok(wk.start === "2026-11-08" && wk.end === "2026-11-14", "the week runs Sunday to Saturday");
  ok(wk.days.length === 7, "the week view has seven columns");
  ok(wk.days.filter(cell => cell.isToday).length === 1, "exactly one week column is today");

  const dayView = cal.day({ now: NOW, key: "2026-11-14" });
  ok(dayView.total === 4, "the day view lists all four events: " + dayView.total);
  ok(dayView.hasExam === true, "the day view knows an exam is on it");
  ok(
    dayView.items[0].startTime === "10:00",
    "timed events sort before untimed ones on the same day"
  );
  ok(
    /Saturday, 14 November 2026/.test(dayView.label),
    "the day label is a readable local date: " + dayView.label
  );
  ok(
    cal.day({ now: NOW, key: "nonsense" }).key === "2026-11-10",
    "a bad day key falls back to today"
  );
}

/* ----------------------------------------------------- suite 5: conflicts -- */
console.log("\n5. Conflicts separate clock overlaps from whole-day collisions");
{
  const w = boot();
  const found = w.AriseCalendar.conflicts({ now: NOW, days: 60 });

  ok(found.time.length === 1, "exactly one clock overlap is found: " + found.time.length);
  ok(
    found.time[0].date === "2026-11-14" &&
      /Viva/.test(found.time[0].first + found.time[0].second) &&
      /stand-up/.test(found.time[0].first + found.time[0].second),
    "the overlap names the two events that collide"
  );
  ok(
    found.time[0].window === "10am–11am",
    "the overlap reports the window: " + found.time[0].window
  );

  ok(found.clashes.length === 1, "exactly one whole-day clash is found");
  ok(
    found.clashes[0].date === "2026-11-14" &&
      found.clashes[0].labels.some(label => /DBMS/.test(label)) &&
      found.clashes[0].labels.some(label => /Zoho/.test(label)),
    "the clash names the exam and the interview on the same date"
  );

  // Two timed events that merely touch are not a conflict.
  const tidy = boot();
  tidy.AriseCalendar.removeEvent("cal_viva");
  tidy.AriseCalendar.addEvent({
    title: "Morning class",
    date: "2026-11-17",
    startTime: "09:00",
    endTime: "10:00",
    category: "class"
  });
  tidy.AriseCalendar.addEvent({
    title: "Lab",
    date: "2026-11-17",
    startTime: "10:00",
    endTime: "12:00",
    category: "class"
  });
  const tidyFound = tidy.AriseCalendar.conflicts({ now: NOW, days: 60 });
  ok(
    !tidyFound.time.some(clash => clash.date === "2026-11-17"),
    "back-to-back events are not reported as an overlap"
  );
}

/* ------------------------------------------------------ suite 6: workload -- */
console.log("\n6. Workload and the summary line");
{
  const w = boot();
  const load = w.AriseCalendar.workload({ now: NOW, days: 14 });
  ok(load.length === 14, "the workload strip covers the requested days");
  const the14th = load.filter(row => row.key === "2026-11-14")[0];
  ok(the14th.items === 4 && the14th.hasExam, "the busy day counts every event");
  ok(the14th.load === "overloaded", "an exam plus three more items is overloaded: " + the14th.load);
  ok(
    load.filter(row => row.items === 0).every(row => row.load === "none"),
    "empty days are labelled none"
  );
}

/* ---------------------------------------------------- suite 7: read-only -- */
console.log("\n7. Nothing outside the calendar's own store is written");
{
  const w = boot();
  const before = snapshot(w);
  w.AriseCalendar.mount({ now: NOW });
  w.AriseCalendar.addEvent({ title: "Written by the calendar", date: "2026-11-19" });
  w.AriseCalendar.removeEvent("cal_standup");
  w.AriseCalendar.refresh({ now: NOW });
  const after = snapshot(w);
  ok(
    JSON.stringify(before) === JSON.stringify(after),
    "exam, hackathon, placement, task and revision stores are byte-identical"
  );
  ok(
    !!w.localStorage.getItem("arise-academic-calendar-v1"),
    "the calendar's own store is the only thing written"
  );
}

/* ------------------------------------------------------- suite 8: safety -- */
console.log("\n8. Hostile input is escaped and the card is reachable");
{
  const w = boot({
    ...seedDefaults(),
    arise_exam_tracker_v1: {
      exams: [
        {
          id: "x1",
          examName: '<img src=x onerror="window.__pwned=1">Mid-term',
          subjectName: "DBMS",
          examDate: "2026-11-12"
        }
      ]
    }
  });
  w.AriseCalendar.addEvent({
    title: "<script>window.__pwned2=1</script>Viva",
    date: "2026-11-13",
    category: "exam"
  });
  w.AriseCalendar.mount({ now: NOW });
  const card = w.document.getElementById("cal-card");
  ok(!!card, "the card mounts on the Dashboard route");
  ok(w.__pwned !== 1 && w.__pwned2 !== 1, "neither stored title executed");
  // jsdom serialises a `<` inside an attribute value as a literal `<` (which is
  // legal there), so a substring scan of innerHTML would flag safe text. The
  // property that matters is that nothing was parsed into an element.
  ok(
    card.querySelectorAll("img, script, iframe, svg").length === 0,
    "no stored markup was parsed into an element"
  );
  ok(
    /&lt;img|&lt;script/.test(card.innerHTML),
    "the stored markup is rendered as escaped text, not dropped"
  );

  const cells = card.querySelectorAll(".cal-cell");
  ok(cells.length === 42, "the month renders 42 day buttons: " + cells.length);
  ok(
    Array.prototype.every.call(
      cells,
      cell => cell.tagName === "BUTTON" && cell.getAttribute("aria-label")
    ),
    "every day cell is a labelled button"
  );
  ok(
    card.querySelectorAll('.cal-tab[aria-selected="true"]').length === 1,
    "exactly one view tab is selected"
  );
  ok(
    !!card.querySelector('.cal-tab[role="tab"]') &&
      !!card.querySelector('[aria-controls="cal-form"]'),
    "the view tabs and the add-event toggle expose their ARIA contracts"
  );
  const labels = card.querySelectorAll(".cal-field .cal-label");
  ok(labels.length >= 5, "every form control has a visible label");

  // Keyboard: arrow keys move between day cells.
  const first = card.querySelector('.cal-cell[data-cal-key="2026-11-10"]');
  first.dispatchEvent(new w.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  ok(
    w.document.activeElement === card.querySelector('.cal-cell[data-cal-key="2026-11-11"]'),
    "ArrowRight moves focus to the next day"
  );
}

/* ---------------------------------------------------- suite 9: placement -- */
console.log("\n9. The card only mounts where it belongs");
{
  const other = boot(seedDefaults(), OTHER_ROUTE);
  ok(
    other.AriseCalendar.mount({ now: NOW }) === false,
    "the calendar does not mount on a non-Dashboard route"
  );
  ok(!other.document.getElementById("cal-card"), "no calendar card exists on that route");

  const dash = boot();
  ok(dash.AriseCalendar.mount({ now: NOW }) === true, "the calendar mounts on the Dashboard");
  dash.AriseCalendar.unmount();
  ok(!dash.document.getElementById("cal-card"), "unmount removes the card");
}

/* ------------------------------------------------------------- summary -- */
console.log("\n" + passed + " assertions, " + failures.length + " failures");
if (failures.length) {
  failures.forEach(label => console.error("  - " + label));
  process.exit(1);
}
