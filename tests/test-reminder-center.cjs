/**
 * tests/test-reminder-center.cjs
 * ---------------------------------------------------------------------------
 * Reminder Center (src/reminder-center.js).
 *
 * The module composes AriseNotifications.list() and AriseDayPlan.today(); it
 * must never read or write a feature store itself, never prompt for the
 * notification permission without a click, and never notify twice for the
 * same day-level trigger. Every check is deterministic: fixed `now`, a fake
 * Notification constructor, no network.
 *
 * Run: node tests/test-reminder-center.cjs
 */
"use strict";

process.env.TZ = "UTC"; // day keys and UTC-normalized deadlines must agree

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

const NOW = new Date(2026, 10, 10, 9, 0, 0); // Tuesday 10 Nov 2026, 09:00
const at = (dayOffset, hours, minutes) =>
  new Date(2026, 10, 10 + dayOffset, hours, minutes == null ? 0 : minutes, 0);
const key = offset => {
  const d = new Date(2026, 10, 10 + offset);
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
};

/* Real source-store shapes, so the composition runs through the actual
   AriseNotifications and AriseDayPlan code instead of a stub. */
const EXAMS = {
  version: 2,
  exams: [
    { id: "e-lead", examName: "DBMS Mid-term", subjectName: "DBMS", examDate: key(3) },
    { id: "e-mid", examName: "OS Quiz", subjectName: "OS", examDate: key(2) },
    { id: "e-tomorrow", examName: "CN Lab Viva", subjectName: "CN", examDate: key(1) },
    { id: "e-today", examName: "Maths Test", subjectName: "Maths", examDate: key(0) }
  ]
};
const TASKS = {
  tasks: [
    { id: "t1", text: "Revise normalization", priority: "high", tag: "Study", dueDate: key(2) },
    { id: "t2", text: "Write lab record", priority: "low", tag: "Study", completedAt: key(0) }
  ],
  streak: 12,
  streakDate: key(0),
  archive: {},
  heatmap: {}
};
const DSA = [
  { id: "q1", title: "Two Sum", solved: true, dateSolved: key(0) },
  { id: "q2", title: "LRU Cache", solved: false }
];
const SRS = {
  card1: { title: "Binary search boundaries", due: key(0) },
  card2: { title: "Topological sort", due: key(-1) },
  card3: { title: "Trie insert", due: key(4) }
};

const SOURCE_KEYS = [
  "arise_exam_tracker_v1",
  "arise-daily-learning-tasks-v1",
  "dsaQuestions",
  "dsaDailyGoal",
  "dsaRevisionSRS",
  "arise-notification-read-v1"
];

function seedDefaults() {
  return {
    arise_exam_tracker_v1: EXAMS,
    "arise-daily-learning-tasks-v1": TASKS,
    dsaQuestions: DSA,
    dsaDailyGoal: { target: 2 },
    dsaRevisionSRS: SRS
  };
}

const DASHBOARD =
  '<div id="arise-main"><header><h1>Dashboard</h1></header>' +
  '<div class="flex-1"><div class="arise-route-state"><div class="space-y-6">' +
  '<section id="existing">existing</section></div></div></div></div>';

function FakeNotification(title, options) {
  FakeNotification.instances.push({ title, options });
}
FakeNotification.instances = [];
FakeNotification.permission = "granted";
FakeNotification.permissionCalls = 0;
FakeNotification.requestPermission = async () => {
  FakeNotification.permissionCalls += 1;
  return "granted";
};

function boot(storage, NotificationImpl, body, scripts) {
  const dom = new JSDOM(
    "<!doctype html><html><body>" + (body == null ? DASHBOARD : body) + "</body></html>",
    { url: "https://arise.test/", runScripts: "outside-only", pretendToBeVisual: true }
  );
  const w = dom.window;
  w.scrollTo = () => {};
  for (const [k, v] of Object.entries(storage || seedDefaults())) {
    w.localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
  }
  if (NotificationImpl !== null) w.Notification = NotificationImpl || FakeNotification;
  w.eval(read("src/widget-shared-utils.js"));
  for (const file of scripts || [
    "src/notification-center.js",
    "src/day-plan.js",
    "src/reminder-center.js"
  ]) {
    w.eval(read(file));
  }
  return w;
}

function enabled(w, patch) {
  const result = w.AriseReminders.saveSettings({ enabled: true, ...(patch || {}) });
  if (!result.ok) throw new Error("could not enable reminders in test");
  return result;
}

function sourceSnapshot(w) {
  const out = {};
  for (const k of SOURCE_KEYS) out[k] = w.localStorage.getItem(k);
  return out;
}

const tick = () => new Promise(resolve => setTimeout(resolve, 0));

async function main() {
  /* ------------------------------------------------- 1: defaults & validation -- */
  console.log("\n1. Settings are opt-in, validated and persisted");
  {
    const w = boot();
    const R = w.AriseReminders;
    const defaults = R.settings();
    ok(defaults.enabled === false, "reminders are off by default");
    ok(
      defaults.digest === true &&
        defaults.examAdvance === true &&
        defaults.revision === true &&
        defaults.goalGuard === true,
      "all four reminder types default to on once enabled"
    );
    ok(
      defaults.morningTime === "08:30" &&
        defaults.eveningTime === "20:00" &&
        defaults.examLeadDays === 3 &&
        defaults.quietStart === "22:00" &&
        defaults.quietEnd === "07:00",
      "documented defaults are used"
    );
    const saved = R.saveSettings({
      enabled: true,
      digest: false,
      morningTime: "07:45",
      eveningTime: "21:15",
      examLeadDays: 5,
      quietStart: "23:00",
      quietEnd: "06:30"
    });
    ok(saved.ok === true, "valid settings save");
    const next = R.settings();
    ok(
      next.enabled === true &&
        next.digest === false &&
        next.morningTime === "07:45" &&
        next.eveningTime === "21:15" &&
        next.examLeadDays === 5 &&
        next.quietStart === "23:00" &&
        next.quietEnd === "06:30",
      "every preference round-trips"
    );
    R.saveSettings({ morningTime: "99:99", examLeadDays: 999, eveningTime: "nope", digest: "yes" });
    const normalized = R.settings();
    ok(
      normalized.morningTime === "07:45" && normalized.examLeadDays === 5,
      "invalid values keep the last valid setting rather than being trusted"
    );
    ok(normalized.digest === false, "a non-boolean flag is ignored");
    const corrupt = boot({ ...seedDefaults(), "arise-reminder-center-v1": "{corrupt" });
    ok(corrupt.AriseReminders.settings().enabled === false, "corrupt storage falls back safely");
    corrupt.close();
    w.close();
  }

  /* ---------------------------------------------------- 2: permission boundary -- */
  console.log("\n2. Permission is click-only and failures are honest");
  {
    FakeNotification.instances = [];
    FakeNotification.permission = "default";
    FakeNotification.permissionCalls = 0;
    const w = boot();
    const R = w.AriseReminders;
    ok(FakeNotification.permissionCalls === 0, "boot never prompts for permission");
    enabled(w);
    ok(
      R.checkReminders({ now: at(0, 9) }).length === 0 && FakeNotification.permissionCalls === 0,
      "an ungranted permission never notifies and never prompts"
    );
    const granted = await R.enableReminders();
    ok(granted.ok === true, "explicit enable resolves the permission prompt");
    ok(FakeNotification.permissionCalls === 1, "the prompt happened exactly once, on click");
    ok(R.settings().enabled === true, "enabling persists after the grant");
    w.close();

    FakeNotification.permission = "denied";
    FakeNotification.permissionCalls = 0;
    const blocked = boot();
    const deniedResult = await blocked.AriseReminders.enableReminders();
    ok(deniedResult.ok === false && /blocked/i.test(deniedResult.error), "denied is honest");
    ok(FakeNotification.permissionCalls === 0, "a blocked browser is never re-prompted");
    ok(blocked.AriseReminders.settings().enabled === false, "denied leaves reminders off");
    blocked.close();

    const unsupported = boot(undefined, null);
    const state = unsupported.AriseReminders.status();
    ok(state.supported === false && state.permission === "unsupported", "unsupported is reported");
    const noApi = await unsupported.AriseReminders.enableReminders();
    ok(noApi.ok === false && /\.ics/.test(noApi.error), "unsupported points to the .ics fallback");
    ok(
      unsupported.AriseReminders.checkReminders({ now: at(0, 9) }).length === 0,
      "no API, no send"
    );
    ok(
      unsupported.AriseReminders.sendTestNotification().ok === false,
      "the test button fails honestly without support"
    );
    unsupported.close();
    FakeNotification.permission = "granted";
  }

  /* ------------------------------------------------------------ 3: morning digest -- */
  console.log("\n3. The morning digest composes real plan and deadline data");
  {
    FakeNotification.instances = [];
    const w = boot();
    const R = w.AriseReminders;
    const before = sourceSnapshot(w);
    ok(R.checkReminders({ now: at(0, 9) }).length === 0, "default-off never notifies");
    enabled(w);
    ok(
      R.checkReminders({ now: at(0, 7, 30) }).length === 0,
      "nothing fires before the morning time"
    );
    const sent = R.checkReminders({ now: at(0, 8, 30) });
    const digest = sent.find(entry => entry.key === "digest@" + key(0));
    ok(!!digest, "the digest fires at the morning time");
    ok(
      /1\/2 tasks done/.test(digest.body) && /DSA 1\/2/.test(digest.body),
      "task and DSA counts come from AriseDayPlan"
    );
    ok(
      /5 deadlines this week/.test(digest.body),
      "the week count comes from AriseNotifications (4 exams within 7 days + 1 dated task)"
    );
    const again = R.checkReminders({ now: at(0, 12, 0) });
    ok(!again.some(entry => entry.key.startsWith("digest@")), "the digest is once per day");
    ok(
      JSON.stringify(sourceSnapshot(w)) === JSON.stringify(before),
      "checking reminders never writes a source store"
    );
    w.close();
  }

  /* --------------------------------------------------------- 4: exam countdown -- */
  console.log("\n4. Exam countdowns fire on milestone days only, once per exam");
  {
    FakeNotification.instances = [];
    const w = boot();
    const R = w.AriseReminders;
    enabled(w, { digest: false, revision: false, goalGuard: false });
    const sent = R.checkReminders({ now: at(0, 8, 30) });
    const titles = sent.map(entry => entry.title);
    ok(
      titles.some(t => /DBMS Mid-term in 3 days/.test(t)),
      "the lead-day exam fires (3 days out, lead 3)"
    );
    ok(
      titles.some(t => /CN Lab Viva in 1 day/.test(t)),
      "the day-before exam fires"
    );
    ok(!titles.some(t => /OS Quiz/.test(t)), "a non-milestone exam (2 days) stays silent");
    ok(!titles.some(t => /Maths Test/.test(t)), "exam-day itself belongs to Calendar Sync");
    const repeat = R.checkReminders({ now: at(0, 10, 0) });
    ok(repeat.length === 0, "the same exam milestone never notifies twice in a day");
    const nextDay = R.checkReminders({ now: at(1, 8, 30) });
    ok(
      nextDay.some(entry => /OS Quiz in 1 day/.test(entry.title)),
      "the next day the 2-day exam becomes the day-before milestone"
    );
    ok(
      !nextDay.some(entry => /DBMS/.test(entry.title)),
      "a passed milestone does not re-fire on later days"
    );
    w.close();
  }

  /* -------------------------------------------------------- 5: revision nudge -- */
  console.log("\n5. Revision cards produce one grouped nudge, not one per card");
  {
    FakeNotification.instances = [];
    const w = boot();
    const R = w.AriseReminders;
    enabled(w, { digest: false, examAdvance: false, goalGuard: false });
    const sent = R.checkReminders({ now: at(0, 8, 30) });
    ok(sent.length === 1, "exactly one notification for all due cards");
    ok(/2 revision cards due today/.test(sent[0].title), "today + overdue cards are counted");
    ok(
      FakeNotification.instances.length === 1,
      "the browser saw one notification, not one per card"
    );
    const none = boot({ ...seedDefaults(), dsaRevisionSRS: { future: { due: key(3) } } });
    enabled(none, { digest: false, examAdvance: false, goalGuard: false });
    ok(
      none.AriseReminders.checkReminders({ now: at(0, 8, 30) }).length === 0,
      "future cards never produce a nudge"
    );
    none.close();
    w.close();
  }

  /* ------------------------------------------------------ 6: evening goal guard -- */
  console.log("\n6. The evening guard fires only when the goal is unmet");
  {
    FakeNotification.instances = [];
    const w = boot();
    const R = w.AriseReminders;
    enabled(w, { digest: false, examAdvance: false, revision: false });
    ok(
      R.checkReminders({ now: at(0, 19, 59) }).length === 0,
      "nothing fires before the evening check"
    );
    const sent = R.checkReminders({ now: at(0, 20, 0) });
    ok(sent.length === 1 && /DSA goal: 1 of 2 solved/.test(sent[0].title), "the unmet goal fires");
    ok(/1 problem left today/.test(sent[0].body), "the remaining count is real");
    ok(/12-day task streak on the line/.test(sent[0].body), "an existing streak is mentioned");
    ok(R.checkReminders({ now: at(0, 21, 0) }).length === 0, "the guard is once per day");
    w.close();

    const met = boot({
      ...seedDefaults(),
      dsaQuestions: [
        { id: "q1", solved: true, dateSolved: key(0) },
        { id: "q2", solved: true, dateSolved: key(0) }
      ]
    });
    enabled(met, { digest: false, examAdvance: false, revision: false });
    ok(
      met.AriseReminders.checkReminders({ now: at(0, 20, 0) }).length === 0,
      "a met goal never nags"
    );
    met.close();
  }

  /* ---------------------------------------------------------- 7: quiet hours -- */
  console.log("\n7. Quiet hours suppress everything, including the midnight wrap");
  {
    const w = boot();
    const R = w.AriseReminders;
    enabled(w, { quietStart: "08:00", quietEnd: "10:00" });
    ok(R.checkReminders({ now: at(0, 9, 0) }).length === 0, "a daytime quiet window suppresses");
    ok(
      R.checkReminders({ now: at(0, 10, 0) }).some(entry => entry.key.startsWith("digest@")),
      "reminders resume after the quiet window (catch-up)"
    );
    w.close();

    const night = boot();
    enabled(night); // default 22:00 -> 07:00 wrap
    ok(
      night.AriseReminders.checkReminders({ now: at(0, 6, 30) }).length === 0,
      "the wrapped window suppresses before 07:00"
    );
    ok(
      night.AriseReminders.checkReminders({ now: at(0, 23, 0) }).length === 0,
      "the wrapped window suppresses after 22:00 even when the goal is unmet"
    );
    night.close();
  }

  /* ------------------------------------------- 8: dedupe bookkeeping is bounded -- */
  console.log("\n8. Dedupe markers are bounded, expire and survive reloads");
  {
    const w = boot();
    const R = w.AriseReminders;
    enabled(w);
    R.checkReminders({ now: at(0, 8, 30) });
    const store = JSON.parse(w.localStorage.getItem(R.storageKey));
    ok(Object.keys(store.sent).length > 0, "markers are persisted in the owned key only");
    ok(store.__schemaVersion === 1, "the store carries its schema version");
    const reloaded = boot({ ...seedDefaults(), "arise-reminder-center-v1": store });
    FakeNotification.instances = [];
    ok(
      reloaded.AriseReminders.checkReminders({ now: at(0, 11, 0) }).length === 0,
      "a reload does not re-send the day's reminders"
    );
    reloaded.close();

    const stale = { __schemaVersion: 1, settings: { enabled: true }, sent: {} };
    stale.sent["digest@" + key(-9)] = at(-9, 8, 30).getTime();
    for (let i = 0; i < 300; i++) stale.sent["old@" + i] = at(-1, 8, 0).getTime() + i;
    const bounded = boot({ ...seedDefaults(), "arise-reminder-center-v1": stale });
    bounded.AriseReminders.checkReminders({ now: at(0, 8, 30) });
    const after = JSON.parse(bounded.localStorage.getItem(bounded.AriseReminders.storageKey));
    ok(!after.sent["digest@" + key(-9)], "markers older than the TTL are pruned");
    ok(Object.keys(after.sent).length <= 250, "the marker map stays bounded");
    bounded.close();
    w.close();
  }

  /* ------------------------------------------------- 9: missing APIs fail safe -- */
  console.log("\n9. Missing or throwing source APIs never crash the checker");
  {
    const bare = boot(undefined, FakeNotification, DASHBOARD, ["src/reminder-center.js"]);
    enabled(bare);
    ok(
      bare.AriseReminders.checkReminders({ now: at(0, 8, 30) }).length === 0,
      "with no source modules loaded, nothing is invented"
    );
    bare.AriseDayPlan = {
      today() {
        throw new Error("boom");
      }
    };
    bare.AriseNotifications = {
      list() {
        throw new Error("boom");
      }
    };
    ok(
      bare.AriseReminders.checkReminders({ now: at(0, 8, 30) }).length === 0,
      "throwing APIs are contained"
    );
    bare.close();
  }

  /* ------------------------------------------------------------- 10: UI card -- */
  console.log("\n10. The dashboard card is appended, accessible and honest");
  {
    const w = boot();
    const card = w.document.getElementById("reminder-center-card");
    ok(!!card, "the card mounts on the dashboard");
    const stackEl = w.document.querySelector(".space-y-6");
    ok(stackEl.lastElementChild === card, "the card is appended, never inserted on top");
    ok(card.className.includes("glass-card"), "the card uses the shared dashboard card classes");
    ok(
      !!card.querySelector('[data-arem-action="enable"]') &&
        !!card.querySelector('[data-arem-action="test"]') &&
        !!card.querySelector("form#arem-settings"),
      "enable, test and preference controls exist"
    );
    ok(
      card.querySelectorAll('.arem-toggle input[type="checkbox"]').length === 4,
      "all four reminder types have toggles"
    );
    ok(
      /while Arise is open/i.test(card.textContent) &&
        /Calendar Sync/.test(card.textContent) &&
        /\.ics/.test(card.textContent),
      "the card states the open-tab boundary and the .ics fallback"
    );
    ok(
      !!card.querySelector('[role="status"][aria-live="polite"]'),
      "feedback is announced politely"
    );

    // Enable via the real button (permission already granted -> no prompt).
    FakeNotification.permissionCalls = 0;
    card.querySelector('[data-arem-action="enable"]').click();
    await tick();
    ok(w.AriseReminders.settings().enabled === true, "the enable button turns reminders on");
    ok(FakeNotification.permissionCalls === 0, "an existing grant is never re-prompted");
    const onCard = w.document.getElementById("reminder-center-card");
    ok(/Pause reminders/.test(onCard.textContent), "the button becomes a pause control");
    ok(/On/.test(onCard.querySelector(".arem-state").textContent), "the state badge shows On");
    onCard.querySelector('[data-arem-action="enable"]').click();
    await tick();
    ok(w.AriseReminders.settings().enabled === false, "pausing keeps preferences but stops sends");

    // Preferences form round-trip through the DOM.
    const form = w.document.getElementById("arem-settings");
    form.querySelector('input[name="digest"]').checked = false;
    form.querySelector('input[name="arem-morning"]').value = "07:15";
    form.querySelector('select[name="arem-lead"]').value = "5";
    form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
    await tick();
    const prefs = w.AriseReminders.settings();
    ok(
      prefs.digest === false && prefs.morningTime === "07:15" && prefs.examLeadDays === 5,
      "the form saves through the validated API"
    );

    // Test notification.
    FakeNotification.instances = [];
    const testBtn = w.document.querySelector('[data-arem-action="test"]');
    testBtn.click();
    ok(
      FakeNotification.instances.length === 1 &&
        /Arise reminders are on/.test(FakeNotification.instances[0].title),
      "the test button sends one real-shaped notification"
    );
    w.close();

    const other = boot(undefined, FakeNotification, DASHBOARD.replace("Dashboard", "Expenses"));
    ok(!other.document.getElementById("reminder-center-card"), "no card on unrelated routes");
    other.close();
  }

  /* --------------------------------------------------------- 11: XSS safety -- */
  console.log("\n11. User-derived text stays plain text");
  {
    const hostile = {
      version: 2,
      exams: [
        {
          id: "xss",
          examName: '<img src=x onerror="window.__pwned=1">',
          subjectName: "<script>window.__pwned=1</script>",
          examDate: key(1)
        }
      ]
    };
    FakeNotification.instances = [];
    const w = boot({ ...seedDefaults(), arise_exam_tracker_v1: hostile });
    enabled(w, { digest: false, revision: false, goalGuard: false });
    w.AriseReminders.checkReminders({ now: at(0, 8, 30) });
    ok(w.__pwned === undefined, "no injected script executed");
    ok(w.document.querySelectorAll("img").length === 0, "no injected element reached the DOM");
    ok(
      FakeNotification.instances.some(n => n.title.includes("<img")),
      "the hostile title is delivered as plain notification text, never HTML"
    );
    w.close();
  }

  /* ------------------------------------------------------ 12: registration -- */
  console.log("\n12. Storage, script order and offline assets are registered");
  {
    const html = read("index.html");
    const manifest = JSON.parse(
      html.match(
        /<script type="application\/json" id="arise-widget-manifest">([\s\S]*?)<\/script>/
      )[1]
    );
    const sw = JSON.parse(read("scripts/tools/sw-extended-base.json"));
    const schema = require("../src/cloud/storage-schema.js");
    const keys = read("src/storage-keys.js");
    const scripts = manifest.scripts;
    const idx = scripts.indexOf("./src/reminder-center.js");
    ok(idx !== -1, "the module is in the ordered manifest");
    ok(
      idx > scripts.indexOf("./src/notification-center.js") &&
        idx > scripts.indexOf("./src/day-plan.js") &&
        idx > scripts.indexOf("./src/calendar-sync-reminders.js"),
      "it loads after every API it composes"
    );
    const chunk = Object.keys(manifest.chunkFiles).find(url =>
      manifest.chunkFiles[url].includes("./src/reminder-center.js")
    );
    ok(!!chunk && manifest.core.includes(chunk), "the dashboard card ships in a startup chunk");
    ok(html.includes('href="./styles/reminder-center.css"'), "the stylesheet is linked");
    ok(
      sw.includes("./src/reminder-center.js") && sw.includes("./styles/reminder-center.css"),
      "both assets are in the offline shell"
    );
    ok(new Set(sw).size === sw.length, "the offline shell has no duplicate entries");
    ok(schema.isLocalKey("arise-reminder-center-v1"), "the owned store is sync allowlisted");
    ok(
      /key: "arise-reminder-center-v1"/.test(keys) && /reminder-center\.js/.test(keys),
      "the storage manifest names the owner"
    );
    const css = read("styles/reminder-center.css");
    ok(
      /prefers-reduced-motion/.test(css) && /@media \(max-width: 680px\)/.test(css),
      "the UI handles reduced motion and small screens"
    );
    const swFile = read("service-worker.js");
    ok(swFile.includes("reminder-center"), "the built service worker precaches the module");
  }

  console.log(
    "\nReminder Center: " + passed + " assertions passed, " + failures.length + " failed."
  );
  if (failures.length) {
    failures.forEach(label => console.error(" - " + label));
    process.exit(1);
  }
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
