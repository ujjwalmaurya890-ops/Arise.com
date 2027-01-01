/**
 * tests/test-recall-deck.cjs
 * ---------------------------------------------------------------------------
 * Shared SM-2 scheduler (src/srs.js) and Recall Deck (src/recall-deck-widget.js).
 *
 * The deck exists because the workspace could schedule a "recall" block and
 * remember a weak interview answer, but had nowhere to practise either. This
 * suite proves the properties that make it trustworthy:
 *
 *   1. the SM-2 maths is correct, bounded and pure (no mutation, no NaN);
 *   2. the due queue is ordered, capped, and ignores suspended cards;
 *   3. the deck owns exactly one storage key — importing weak answers, notes or
 *      syllabus units never writes to their stores;
 *   4. imports are idempotent: running them twice adds no duplicates;
 *   5. grading changes the schedule and records one bounded review;
 *   6. corrupt or hostile stored data cannot crash or inject markup;
 *   7. the card mounts only on Learning / DSA / Exam routes.
 *
 * Run: node tests/test-recall-deck.cjs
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
const iso = dayOffset => new Date(2026, 11, 27 + dayOffset, 10, 0, 0).toISOString();
const STUDY_BODY =
  '<div id="arise-main"><header><h1>Learning</h1></header><div class="space-y-6"></div></div>';
const DASH_BODY =
  '<div id="arise-main"><header><h1>Dashboard</h1></header><div class="space-y-6"></div></div>';

function boot(storage, body) {
  const dom = new JSDOM("<!doctype html><html><body>" + (body || STUDY_BODY) + "</body></html>", {
    url: "https://arise.test/",
    runScripts: "outside-only",
    pretendToBeVisual: true
  });
  const w = dom.window;
  for (const [key, value] of Object.entries(storage || {})) {
    w.localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  }
  w.eval(read("src/srs.js"));
  w.eval(read("src/recall-deck-widget.js"));
  return w;
}

/* --------------------------------------------------------- 1. SM-2 maths */

{
  const w = boot({});
  const SRS = w.AriseSRS;
  ok(!!SRS, "scheduler is exposed on window.AriseSRS");

  const fresh = SRS.newState(NOW);
  ok(fresh.reps === 0 && fresh.ease === 2.5, "a new card starts at reps 0 / ease 2.5");
  ok(fresh.due === "2026-12-27", "a new card is due the day it is created");
  ok(SRS.isDue(fresh, NOW) === true, "a new card is due immediately");

  const firstGood = SRS.review(fresh, SRS.GRADES.GOOD, NOW);
  ok(firstGood.intervalDays === 1, "first successful review schedules the next day");
  ok(firstGood.reps === 1, "first successful review increments reps");
  ok(firstGood.due === "2026-12-28", "next due date is computed in local days");

  const secondGood = SRS.review(firstGood, SRS.GRADES.GOOD, new Date(2026, 11, 28, 9, 0, 0));
  ok(secondGood.intervalDays === 6, "second successful review schedules six days");

  const thirdGood = SRS.review(secondGood, SRS.GRADES.GOOD, new Date(2027, 0, 3, 9, 0, 0));
  ok(thirdGood.intervalDays === 15, "third review multiplies the interval by ease (6 x 2.5 = 15)");

  const lapse = SRS.review(thirdGood, SRS.GRADES.AGAIN, new Date(2027, 0, 20, 9, 0, 0));
  ok(
    lapse.intervalDays === 1 && lapse.reps === 0,
    "a failed recall resets reps and schedules tomorrow"
  );
  ok(lapse.lapses === thirdGood.lapses + 1, "a failed recall increments lapses");
  ok(lapse.ease < thirdGood.ease, "a failed recall reduces ease");

  let low = { ease: 1.31, intervalDays: 10, reps: 5, lapses: 0, due: "2026-12-20" };
  for (let i = 0; i < 30; i += 1) low = SRS.review(low, SRS.GRADES.AGAIN, NOW);
  ok(low.ease >= 1.3, "ease never drops below 1.3");
  ok(low.intervalDays >= 1 && low.intervalDays <= 365, "interval stays inside 1..365 days");

  const original = { ease: 2.5, intervalDays: 6, reps: 2, lapses: 0, due: "2026-12-27" };
  const before = JSON.stringify(original);
  SRS.review(original, SRS.GRADES.EASY, NOW);
  ok(JSON.stringify(original) === before, "review() does not mutate the caller's card object");

  const weird = SRS.review(
    { ease: "x", intervalDays: null, reps: -4, due: "not-a-date" },
    SRS.GRADES.GOOD,
    NOW
  );
  ok(
    isFinite(weird.ease) && isFinite(weird.intervalDays) && weird.intervalDays >= 1,
    "hostile stored schedule values are normalised instead of producing NaN"
  );

  const preview = SRS.preview(fresh, NOW);
  ok(
    preview.again === 1 && preview.hard === 1 && preview.good === 1 && preview.easy === 1,
    "a new card previews a one-day interval for every passing grade"
  );

  const cards = [
    { id: "a", due: "2026-12-26", lapses: 0, createdAt: "2026-12-01" },
    { id: "b", due: "2026-12-25", lapses: 2, createdAt: "2026-12-02" },
    { id: "c", due: "2026-12-28", lapses: 0, createdAt: "2026-12-03" },
    { id: "d", due: "2026-12-25", lapses: 5, createdAt: "2026-12-04", suspended: true }
  ];
  const queue = SRS.queue(cards, NOW, 10);
  ok(
    queue.map(card => card.id).join(",") === "b,a",
    "queue is oldest-due first, then most-lapsed, and skips suspended"
  );
  ok(SRS.queue(cards, NOW, 1).length === 1, "queue honours the limit");
  ok(SRS.queue(cards, NOW, 0).length === 0, "a zero limit returns nothing");
}

/* ------------------------------------------------ 2. store + idempotency */

{
  const w = boot({
    "arise-mock-interview-v1": {
      schemaVersion: 2,
      weak: [
        {
          id: "w1",
          prompt: "Tell me about a conflict on your team.",
          guidance: "STAR",
          topic: "HR",
          type: "hr"
        },
        {
          id: "w2",
          prompt: "Explain the CAP theorem.",
          guidance: "C, A, P",
          topic: "DBMS",
          type: "technical"
        }
      ]
    },
    "arise-notes-app-v1": {
      version: 2,
      folders: [{ id: "f1", name: "General" }],
      notes: [
        {
          id: "n1",
          folderId: "f1",
          title: "Normalisation notes",
          content: "1NF..3NF",
          deletedAt: null
        },
        { id: "n2", folderId: "f1", title: "Deleted", content: "", deletedAt: iso(-1) }
      ]
    }
  });
  const deck = w.AriseRecallDeck;
  ok(!!deck && deck.storageKey === "arise-recall-deck-v1", "deck exposes its single storage key");

  const seeds = deck.addCorePrompts({ now: NOW });
  ok(seeds === deck.CORE_PROMPTS.length, "all core prompts are added on the first import");
  ok(deck.addCorePrompts({ now: NOW }) === 0, "importing core prompts twice adds nothing");
  ok(deck.cards().length === seeds, "card count is unchanged by the duplicate import");
  ok(
    deck
      .cards()
      .filter(card => card.source === "core")
      .every(card => card.due === "2026-12-27" && card.createdAt === NOW.toISOString()),
    "bulk imports use the same injected clock for due dates and creation timestamps"
  );

  const weakAdded = deck.importWeakAnswers({ now: NOW });
  ok(weakAdded === 2, "both weak answers become prompts");
  ok(deck.importWeakAnswers({ now: NOW }) === 0, "weak answers are not duplicated");
  const mockRaw = w.localStorage.getItem("arise-mock-interview-v1");
  ok(
    JSON.parse(mockRaw).weak.length === 2,
    "importing weak answers never modifies the mock-interview store"
  );

  const manual = deck.addCard({
    prompt: "Explain the difference between a process and a thread.",
    guidance: "Shared: address space. Private: stack, registers.",
    topic: "OS"
  });
  ok(manual.ok === true, "a manual card is added");
  ok(
    deck.addCard({ prompt: "  explain the DIFFERENCE between a process and a thread! " }).ok ===
      false,
    "near-duplicate prompts are ignored"
  );
  ok(deck.addCard({ prompt: "" }).ok === false, "an empty prompt is rejected");

  const snapshot = () =>
    Object.keys(w.localStorage)
      .sort()
      .map(key => key + "=" + w.localStorage.getItem(key))
      .join("\n");
  const before = snapshot();
  deck.addCard({ prompt: "What is a phantom read?" });
  const after = snapshot();
  const changed = after
    .split("\n")
    .filter((line, index) => line !== before.split("\n")[index])
    .map(line => line.slice(0, line.indexOf("=")));
  ok(
    changed.length === 1 && changed[0] === "arise-recall-deck-v1",
    "the deck writes only its own key"
  );
}

/* --------------------------------------------------------- 3. grading */

{
  const w = boot({});
  const deck = w.AriseRecallDeck;
  deck.addCorePrompts({ now: NOW });
  const before = deck.cards()[0];
  const dueBefore = deck.dueCount({ now: NOW });
  ok(dueBefore > 0, "new cards count as due");

  const result = deck.grade(before.id, 4, { now: NOW });
  ok(result.ok === true && result.next.intervalDays === 1, "grading Good schedules the next day");
  const updated = deck.cards().filter(card => card.id === before.id)[0];
  ok(updated.due === "2026-12-28", "the stored card carries the new due date");
  ok(
    updated.reps === 1 && updated.lastGrade === 4,
    "the stored card records the grade and rep count"
  );
  ok(deck.dueCount({ now: NOW }) === dueBefore - 1, "a graded card leaves today's queue");
  ok(
    deck.grade("missing-id", 4, { now: NOW }).ok === false,
    "grading an unknown card changes nothing"
  );

  const store = JSON.parse(w.localStorage.getItem("arise-recall-deck-v1"));
  ok(
    store.reviews.length === 1 && store.reviews[0].grade === 4,
    "exactly one review is recorded per grade"
  );
  ok(store.schemaVersion === 1, "the store is written with its schema version");

  const stats = deck.stats({ now: NOW });
  ok(
    stats.cards > 0 && stats.reviewed30 === 1 && stats.retention30 === 100,
    "stats derive from real reviews only"
  );
  const empty = boot({}).AriseRecallDeck.stats({ now: NOW });
  ok(
    empty.retention30 === null && empty.cards === 0,
    "an untouched account reports no retention, not 100%"
  );
}

/* ------------------------------------------------- 4. syllabus + settings */

{
  const w = boot({});
  w.AriseCSEFullSyllabusConfig = {
    SEMESTERS: [],
    SUBJECTS: [
      {
        id: "s3-5",
        name: "Operating Systems",
        sem: 3,
        units: [
          { id: "s3-5-u1", name: "Processes & Threads", weightagePct: 20 },
          { id: "s3-5-u2", name: "Memory Management", weightagePct: 20 }
        ]
      },
      {
        id: "s1-1",
        name: "Mathematics I",
        sem: 1,
        units: [{ id: "s1-1-u1", name: "Limits", weightagePct: 20 }]
      }
    ]
  };
  w.AriseCSEPlacementCriticalConfig = { SUBJECTS: [], SUBJECT_IDS: { "s3-5": true } };
  const deck = w.AriseRecallDeck;

  const critical = deck.addSyllabusCards({ scope: "critical", now: NOW });
  ok(
    critical.added === 2 && critical.subjects === 1,
    "critical scope only imports interview-critical subjects"
  );
  ok(
    deck.addSyllabusCards({ scope: "critical", now: NOW }).added === 0,
    "syllabus import is idempotent per unit"
  );

  const all = deck.addSyllabusCards({ scope: "all", now: NOW });
  ok(all.added === 1 && all.subjects === 2, "all scope adds the remaining subject once");
  const cards = deck.cards();
  const osCard = cards.filter(card => card.unitId === "s3-5-u1")[0];
  ok(
    /Operating Systems/.test(osCard.prompt) && /Processes & Threads/.test(osCard.prompt),
    "generated prompts quote the subject and unit"
  );
  ok(/20%/.test(osCard.guidance), "generated guidance carries the unit weightage");

  deck.saveSettings({ dailyCap: 3, syllabusScope: "all" });
  ok(deck.settings().dailyCap === 3, "settings persist the daily cap");
  deck.saveSettings({ dailyCap: 999 });
  ok(deck.settings().dailyCap === 80, "the daily cap is clamped to a safe maximum");
  ok(deck.due({ now: NOW, limit: 999 }).length <= 80, "queue never exceeds the clamp");
}

/* --------------------------------------------- 5. corrupt + hostile data */

{
  const w = boot({
    "arise-recall-deck-v1": "{not json"
  });
  const deck = w.AriseRecallDeck;
  ok(deck.cards().length === 0, "a corrupt store reads as empty instead of throwing");
  ok(deck.addCorePrompts({ now: NOW }) > 0, "the deck recovers by writing a valid store");

  const w2 = boot({
    "arise-recall-deck-v1": JSON.stringify({
      schemaVersion: 1,
      cards: [
        {
          id: "x1",
          prompt: '<img src=x onerror="window.__pwned = true">',
          guidance: "<script>window.__pwned = true</script>",
          ease: "NaN",
          intervalDays: -50,
          reps: "x",
          due: "1999-01-01",
          source: "evil"
        },
        null,
        { prompt: "" }
      ],
      reviews: [{ cardId: "x1", grade: 99, at: "not-a-date" }, { bad: true }],
      settings: { dailyCap: -5, syllabusScope: "nonsense" }
    })
  });
  const deck2 = w2.AriseRecallDeck;
  ok(deck2.cards().length === 1, "invalid cards are dropped on load");
  const stored = deck2.cards()[0];
  ok(stored.source === "manual", "unknown card sources fall back to manual");
  ok(stored.intervalDays >= 0 && isFinite(stored.ease), "hostile schedule fields are normalised");
  ok(
    deck2.settings().dailyCap >= 1 && deck2.settings().syllabusScope === "critical",
    "hostile settings are clamped"
  );

  deck2.mount();
  const host = w2.document.querySelector("#recall-deck-card");
  ok(!!host, "the card mounts on the Learning route");
  ok(
    !host.querySelector("img") && !host.querySelector("script"),
    "stored markup is escaped, not injected"
  );
  ok(host.textContent.indexOf("<img") !== -1, "the prompt is shown as literal text");
  ok(w2.__pwned !== true, "no stored payload executed");

  const dash = boot({}, DASH_BODY);
  dash.AriseRecallDeck.mount();
  ok(
    !dash.document.querySelector("#recall-deck-card"),
    "the card does not mount on the Dashboard route"
  );
}

/* -------------------------------------------------------------- summary */

console.log(
  "\nRecall Deck + SM-2: " +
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
