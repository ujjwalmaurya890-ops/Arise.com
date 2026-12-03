/**
 * tests/test-calendar-sync-reminders.cjs
 * ---------------------------------------------------------------------------
 * Calendar Sync & Reminders (src/calendar-sync-reminders.js).
 *
 * The module composes AriseCalendar; it must not become a second calendar or
 * invent deadlines. Export/reminder checks are deterministic and never touch
 * a real Notification provider or the network.
 *
 * Run: node tests/test-calendar-sync-reminders.cjs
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

const CALENDAR = {
  __schemaVersion: 1,
  events: [
    {
      id: "cal_sync",
      title: "Sync, test; meeting",
      note: "Line one\nLine two",
      date: key(1),
      startTime: "10:00",
      endTime: "11:00",
      category: "project",
      createdAt: 1,
      updatedAt: 1
    },
    {
      id: "cal_all_day",
      title: "All-day workshop",
      note: "Bring notes",
      date: key(0),
      startTime: "",
      endTime: "",
      category: "class",
      createdAt: 2,
      updatedAt: 2
    }
  ],
  prefs: {}
};

const EXAMS = {
  version: 2,
  exams: [
    {
      id: "e1",
      examName: "DBMS Mid-term",
      subjectName: "DBMS",
      examDate: key(1),
      topics: [{ title: "Transactions", status: "Not Started", confidence: 1 }]
    }
  ]
};

const DEFAULT_SETTINGS = {
  __schemaVersion: 1,
  settings: {
    enabled: false,
    leadMinutes: 15,
    quietStart: "22:00",
    quietEnd: "07:00",
    allDayTime: "08:00",
    icsReminderMinutes: 15
  },
  notified: {}
};

const DASHBOARD =
  '<div id="arise-main"><header><h1>Dashboard</h1></header>' +
  '<div class="flex-1"><div class="arise-route-state"><div class="space-y-6">' +
  '<section id="existing">existing</section></div></div></div></div>';

function seedDefaults() {
  return {
    "arise-academic-calendar-v1": CALENDAR,
    arise_exam_tracker_v1: EXAMS,
    "arise-calendar-sync-v1": DEFAULT_SETTINGS
  };
}

function FakeNotification(title, options) {
  FakeNotification.instances.push({ title, options });
}
FakeNotification.instances = [];
FakeNotification.permission = "granted";
FakeNotification.requestPermission = async () => "granted";

function boot(storage, NotificationImpl, body) {
  const dom = new JSDOM(
    "<!doctype html><html><body>" + (body == null ? DASHBOARD : body) + "</body></html>",
    { url: "https://arise.test/", runScripts: "outside-only", pretendToBeVisual: true }
  );
  const w = dom.window;
  w.scrollTo = () => {};
  for (const [key, value] of Object.entries(storage || seedDefaults())) {
    w.localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  }
  if (NotificationImpl !== null) w.Notification = NotificationImpl || FakeNotification;
  w.eval(read("src/widget-shared-utils.js"));
  w.eval(read("src/notification-center.js"));
  w.eval(read("src/academic-calendar-widget.js"));
  w.eval(read("src/calendar-sync-reminders.js"));
  return w;
}

function featureSnapshot(w) {
  const out = {};
  for (const key of ["arise-academic-calendar-v1", "arise_exam_tracker_v1"])
    out[key] = w.localStorage.getItem(key);
  return out;
}

/* ---------------------------------------------------------- 1: ICS export -- */
console.log("\n1. ICS export is a real calendar file with alarms");
{
  const w = boot();
  const before = featureSnapshot(w);
  const ics = w.AriseCalendarSync.exportICS({ now: NOW, days: 10 });
  ok(typeof ics === "string" && /BEGIN:VCALENDAR/.test(ics), "a VCALENDAR document is produced");
  ok(/VERSION:2.0/.test(ics) && /PRODID:/.test(ics), "the calendar has a version and product id");
  ok((ics.match(/BEGIN:VEVENT/g) || []).length >= 3, "manual and automatic events are included");
  ok(/BEGIN:VALARM/.test(ics) && /TRIGGER:-PT15M/.test(ics), "the export carries a reminder alarm");
  ok(
    /DTSTART;VALUE=DATE:20261110/.test(ics),
    "an all-day event uses DATE, not a fake midnight time"
  );
  ok(/DTSTART:\d{8}T\d{6}Z/.test(ics), "a timed event is exported in UTC");
  {
    const bs = String.fromCharCode(92);
    ok(
      ics.includes("SUMMARY:Sync" + bs + ", test" + bs + "; meeting"),
      "ICS commas and semicolons are escaped"
    );
  }
  ok(/DESCRIPTION:Line one\\nLine two/.test(ics), "ICS newlines are escaped");
  ok(/END:VCALENDAR\r?\n?$/.test(ics), "the calendar closes cleanly");
  ok(
    JSON.stringify(featureSnapshot(w)) === JSON.stringify(before),
    "export never writes the source calendar or exam stores"
  );
  w.close();
}

/* ------------------------------------------------- 2: Google Calendar link -- */
console.log("\n2. Google Calendar links are safe, encoded template URLs");
{
  const w = boot();
  const entry = w.AriseCalendar.events({ now: NOW }).find(item => item.id === "manual:cal_sync");
  const url = w.AriseCalendarSync.googleCalendarUrl(entry);
  const parsed = new URL(url);
  ok(parsed.hostname === "calendar.google.com", "the link targets Google Calendar");
  ok(parsed.searchParams.get("action") === "TEMPLATE", "it uses the template action");
  ok(parsed.searchParams.get("text") === "Sync, test; meeting", "the title round-trips");
  ok(/Z$/.test(parsed.searchParams.get("dates").split("/")[0]), "timed dates are UTC");
  ok(
    w.AriseCalendarSync.googleCalendarUrl({ title: "x", date: "not-a-date" }) === "",
    "an invalid event cannot produce a broken URL"
  );
  w.close();
}

/* --------------------------------------------------------- 3: settings -- */
console.log("\n3. Reminder settings are validated and persisted");
{
  const w = boot();
  const S = w.AriseCalendarSync;
  const defaults = S.settings();
  ok(defaults.enabled === false && defaults.leadMinutes === 15, "safe defaults are used");
  const saved = S.saveSettings({
    enabled: true,
    leadMinutes: 30,
    quietStart: "23:15",
    quietEnd: "06:45",
    allDayTime: "07:30",
    icsReminderMinutes: 10
  });
  ok(saved.ok === true, "valid settings save");
  const next = S.settings();
  ok(
    next.enabled === true &&
      next.leadMinutes === 30 &&
      next.quietStart === "23:15" &&
      next.quietEnd === "06:45" &&
      next.allDayTime === "07:30" &&
      next.icsReminderMinutes === 10,
    "all reminder preferences round-trip"
  );
  const bad = S.saveSettings({ leadMinutes: 99999, quietStart: "99:99", allDayTime: "nope" });
  ok(bad.ok === true, "invalid values are normalized rather than trusted");
  const normalized = S.settings();
  ok(
    normalized.leadMinutes === 15 &&
      normalized.quietStart === "22:00" &&
      normalized.allDayTime === "08:00",
    "invalid values fall back to documented defaults"
  );
  w.close();
}

/* --------------------------------------------------------- 4: reminders -- */
console.log("\n4. Browser reminders are opt-in, quiet-hour aware and deduplicated");
{
  FakeNotification.instances = [];
  FakeNotification.permission = "granted";
  const w = boot();
  const S = w.AriseCalendarSync;
  S.saveSettings({
    enabled: true,
    leadMinutes: 15,
    quietStart: "22:00",
    quietEnd: "07:00",
    allDayTime: "08:00"
  });
  const before = featureSnapshot(w);
  const atTrigger = new Date(2026, 10, 11, 9, 45, 0);
  const sent = S.checkReminders({ now: atTrigger });
  ok(sent.length === 1, "one reminder fires at the lead-time boundary");
  ok(
    FakeNotification.instances.length === 1 &&
      /Sync, test; meeting/.test(FakeNotification.instances[0].title),
    "the real Notification shape is used"
  );
  const again = S.checkReminders({ now: atTrigger });
  ok(
    again.length === 0 && FakeNotification.instances.length === 1,
    "the same event never notifies twice"
  );
  ok(
    JSON.stringify(featureSnapshot(w)) === JSON.stringify(before),
    "reminder bookkeeping never rewrites the calendar or exam stores"
  );

  const quiet = boot({
    ...seedDefaults(),
    "arise-calendar-sync-v1": {
      __schemaVersion: 1,
      settings: {
        enabled: true,
        leadMinutes: 15,
        quietStart: "09:00",
        quietEnd: "10:00",
        allDayTime: "08:00",
        icsReminderMinutes: 15
      },
      notified: {}
    }
  });
  FakeNotification.instances = [];
  const quietSent = quiet.AriseCalendarSync.checkReminders({ now: atTrigger });
  ok(quietSent.length === 0, "quiet hours suppress a reminder");
  quiet.close();

  const disabled = boot();
  FakeNotification.instances = [];
  ok(
    disabled.AriseCalendarSync.checkReminders({ now: atTrigger }).length === 0,
    "the default-off setting never notifies"
  );
  disabled.close();

  const allDay = boot();
  FakeNotification.instances = [];
  allDay.AriseCalendarSync.saveSettings({
    enabled: true,
    leadMinutes: 15,
    quietStart: "22:00",
    quietEnd: "07:00",
    allDayTime: "08:00"
  });
  const allDaySent = allDay.AriseCalendarSync.checkReminders({
    now: new Date(2026, 10, 10, 7, 45, 0)
  });
  ok(
    allDaySent.length === 1 && /All-day workshop/.test(FakeNotification.instances[0].title),
    "an all-day event uses the configured morning reminder time"
  );
  allDay.close();
  w.close();
}

/* -------------------------------------------------------------- 5: UI -- */
console.log("\n5. The controls live inside the calendar card and stay accessible");
{
  const today = new Date();
  const todayKey =
    today.getFullYear() +
    "-" +
    String(today.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(today.getDate()).padStart(2, "0");
  const uiCalendar = {
    ...CALENDAR,
    events: CALENDAR.events.map(event => ({ ...event, date: todayKey }))
  };
  const w = boot({ ...seedDefaults(), "arise-academic-calendar-v1": uiCalendar });
  const card = w.document.getElementById("cal-card");
  const panel = w.document.getElementById("ars-panel");
  ok(!!card && !!panel && card.contains(panel), "sync controls join the existing calendar card");
  ok(
    !!panel.querySelector('[data-ars-action="export"]') &&
      !!panel.querySelector('[data-ars-action="enable"]') &&
      !!panel.querySelector("form#ars-settings"),
    "export, permission and settings controls are present"
  );
  ok(
    panel.querySelectorAll(".ars-google-link").length >= 1,
    "upcoming events offer Google Calendar links"
  );
  ok(
    /while Arise is open/i.test(panel.textContent) && /calendar app/i.test(panel.textContent),
    "the UI states the browser-vs-calendar reminder boundary"
  );
  const other = boot(undefined, FakeNotification, DASHBOARD.replace("Dashboard", "Expenses"));
  ok(!other.document.getElementById("ars-panel"), "no panel appears on unrelated routes");
  other.close();
  w.close();
}

/* -------------------------------------------------------- 6: integration -- */
{
  console.log("\n6. Storage, script order and offline assets are registered");
  const html = read("index.html");
  const manifest = JSON.parse(
    html.match(
      /<script type="application\/json" id="arise-widget-manifest">([\s\S]*?)<\/script>/
    )[1]
  );
  const sw = JSON.parse(read("scripts/tools/sw-extended-base.json"));
  const schema = require("../src/cloud/storage-schema.js");
  const keys = read("src/storage-keys.js");
  const syncIndex = manifest.scripts.indexOf("./src/calendar-sync-reminders.js");
  const calIndex = manifest.scripts.indexOf("./src/academic-calendar-widget.js");

  ok(syncIndex > calIndex, "the reminder module loads after the calendar API");
  ok(html.includes('href="./styles/calendar-sync-reminders.css"'), "the stylesheet is linked");
  ok(
    sw.includes("./src/calendar-sync-reminders.js") &&
      sw.includes("./styles/calendar-sync-reminders.css"),
    "both assets are in the offline shell"
  );
  ok(new Set(sw).size === sw.length, "the offline shell has no duplicate entries");
  ok(schema.isLocalKey("arise-calendar-sync-v1"), "the reminder store is sync allowlisted");
  ok(
    /key: "arise-calendar-sync-v1"/.test(keys) && /calendar-sync-reminders\.js/.test(keys),
    "the storage manifest names the owner"
  );
  const css = read("styles/calendar-sync-reminders.css");
  ok(
    /prefers-reduced-motion/.test(css) && /@media \(max-width: 680px\)/.test(css),
    "the UI handles reduced motion and small screens"
  );
}

console.log(
  "\nCalendar Sync & Reminders: " + passed + " assertions passed, " + failures.length + " failed."
);
if (failures.length) {
  failures.forEach(label => console.error(" - " + label));
  process.exit(1);
}
