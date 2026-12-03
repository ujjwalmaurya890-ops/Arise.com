/**
 * tests/test-mock-interview-loop.cjs
 * ---------------------------------------------------------------------------
 * Mock Interview Loop (src/mock-interview-loop.js).
 *
 * The loop must use Arise's real DSA/project evidence, keep time honestly,
 * score with explicit rubrics, save weak answers and turn them into revision
 * tasks without writing any source tracker.
 *
 * Run: node tests/test-mock-interview-loop.cjs
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");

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
function equal(actual, expected, label) {
  ok(
    Object.is(actual, expected),
    label + " (expected " + JSON.stringify(expected) + ", got " + JSON.stringify(actual) + ")"
  );
}
function localDay(value) {
  const d = new Date(value);
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
}

const NOW = new Date(2026, 10, 10, 9, 0, 0); // Tuesday 10 Nov 2026
const at = seconds => new Date(NOW.getTime() + seconds * 1000);

const PROJECTS = [
  {
    id: "p1",
    title: "Arise Workspace",
    description: "A local-first student workspace",
    techStack: ["React", "Node.js", "CSS"],
    progress: 80,
    isPrimaryPitch: true,
    interviewAnswers: {
      q1: "Students lose track of DSA, projects and deadlines.",
      q2: "React keeps the dashboard responsive and Node powers the API."
    },
    updatedAt: "2026-11-01T10:00:00Z"
  },
  {
    id: "p2",
    title: "Old archived project",
    techStack: ["COBOL"],
    progress: 100,
    archived: true
  },
  {
    id: "p3",
    title: "Secondary project",
    techStack: ["Python"],
    progress: 40,
    updatedAt: "2026-10-01T10:00:00Z"
  }
];

const DSA = [
  { id: "d1", topic: "Arrays", solved: false },
  { id: "d2", topic: "Arrays", solved: false },
  { id: "d3", topic: "Strings", solved: true },
  { id: "d4", topic: "Dynamic Programming", solved: false },
  { id: "d5", topic: "Dynamic Programming", solved: true }
];

function seedDefaults() {
  return {
    projects: PROJECTS,
    dsaQuestions: DSA,
    devTasks: [{ id: "dev1", name: "SECRET_DEV_TASK" }],
    notes: [{ id: "n1", content: "SECRET_NOTE" }],
    expenses: [{ id: "x1", note: "SECRET_EXPENSE" }],
    "arise-skills-timeline-v1": { entries: [] }
  };
}

const DASHBOARD =
  '<div id="arise-main"><header><h1>Dashboard</h1></header>' +
  '<div class="flex-1"><div class="arise-route-state"><div class="space-y-6">' +
  '<section id="existing">existing</section></div></div></div></div>';

function boot(storage, body) {
  const virtualConsole = new VirtualConsole();
  const dom = new JSDOM(
    "<!doctype html><html><body>" + (body == null ? DASHBOARD : body) + "</body></html>",
    {
      url: "https://arise.test/",
      runScripts: "outside-only",
      pretendToBeVisual: true,
      virtualConsole
    }
  );
  const w = dom.window;
  w.__ARISE_MUTATION_BUS__ = {
    mute(fn) {
      return fn();
    },
    subscribe() {}
  };
  w.__ARISE_STORAGE_WATCH_BUS__ = { watch() {} };
  for (const [key, value] of Object.entries(storage || seedDefaults())) {
    w.localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  }
  w.eval(read("src/mock-interview-loop.js"));
  return w;
}

function sourceSnapshot(w) {
  const out = {};
  for (const key of [
    "projects",
    "dsaQuestions",
    "devTasks",
    "notes",
    "expenses",
    "arise-skills-timeline-v1"
  ]) {
    out[key] = w.localStorage.getItem(key);
  }
  return out;
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0));
async function flushAll(times = 6) {
  for (let i = 0; i < times; i++) await flush();
}

function score(w, index, value, now) {
  const session = w.AriseMockInterview.current();
  const rubric =
    session.type === "technical"
      ? ["correctness", "reasoning", "evidence", "communication"]
      : session.type === "hr"
        ? ["structure", "ownership", "impact", "clarity"]
        : ["problem", "depth", "evidence", "tradeoffs"];
  const scores = {};
  for (const key of rubric) scores[key] = value;
  return w.AriseMockInterview.scoreAnswer(index, scores, { now: now || at(120) });
}

async function main() {
  /* --------------------------------------- 1: question generation -------- */
  console.log("\n1. Questions use real DSA and project evidence");
  {
    const w = boot();
    const M = w.AriseMockInterview;
    ok(!!M, "the public API is installed");
    ok(M === w.AriseMockInterviewLoop, "the compatibility alias points at the API");
    equal(M.storageKey, "arise-mock-interview-v1", "the owned store key is exposed");

    const defaults = M.settings();
    equal(defaults.type, "technical", "technical is the default interview type");
    equal(defaults.count, 4, "the default question count is four");
    equal(defaults.seconds, 180, "the default answer time is three minutes");
    const savedSettings = M.saveSettings({ type: "hr", count: 99, seconds: 5 });
    ok(savedSettings.ok, "settings can be saved");
    equal(savedSettings.settings.type, "hr", "the interview type persists");
    equal(savedSettings.settings.count, 10, "question counts are bounded");
    equal(savedSettings.settings.seconds, 30, "timer lengths have a safe minimum");
    M.saveSettings({ type: "not-a-type", count: 2, seconds: 60 });
    equal(M.settings().type, "technical", "an unknown interview type falls back safely");

    const technical = M.buildQuestions({ type: "technical", count: 10, now: NOW });
    equal(technical.length, 10, "technical interviews respect the requested count");
    equal(technical[0].topic, "Arrays", "the weakest DSA topic is prioritized first");
    ok(
      technical.every(question => question.prompt && question.guidance),
      "every technical question includes a prompt and rubric guidance"
    );
    ok(
      technical.every(question => !question.scored && question.answer === ""),
      "new questions start unanswered and unscored"
    );
    const technicalAgain = M.buildQuestions({ type: "technical", count: 10, now: NOW });
    equal(
      technicalAgain.map(question => question.key).join("|"),
      technical.map(question => question.key).join("|"),
      "question ordering is stable for the same day"
    );
    const nextDay = M.buildQuestions({
      type: "technical",
      count: 10,
      now: new Date(2026, 10, 11, 9)
    });
    ok(
      nextDay.map(question => question.key).join("|") !==
        technical.map(question => question.key).join("|"),
      "a new day rotates the interview"
    );

    const hr = M.buildQuestions({ type: "hr", count: 4, now: NOW });
    equal(hr.length, 4, "HR interviews can be generated");
    ok(
      hr.every(
        question =>
          question.type === "hr" && /Tell|Why|Describe|How|What|Where/.test(question.prompt)
      ),
      "HR questions are behavioral prompts"
    );

    const projectQuestions = M.buildQuestions({
      type: "project",
      count: 8,
      now: NOW
    });
    equal(projectQuestions.length, 8, "project defense uses the full template loop");
    ok(
      projectQuestions.every(
        question =>
          question.projectId === "p1" &&
          question.projectTitle === "Arise Workspace" &&
          question.prompt.includes("Arise Workspace") &&
          !question.prompt.includes("{title}") &&
          !question.prompt.includes("{stack}")
      ),
      "the primary-pitch project is selected and templates are filled"
    );
    ok(
      projectQuestions.some(question => question.prompt.includes("React, Node.js, CSS")),
      "the real project stack is part of the defense"
    );
    ok(
      projectQuestions.some(question => question.prepKey === "q1") &&
        projectQuestions.some(question => question.prepKey === "q2"),
      "questions reference the saved project prep notes"
    );
    const selected = M.buildQuestions({
      type: "project",
      count: 2,
      projectId: "p3",
      now: NOW
    });
    ok(
      selected.length === 2 && selected.every(question => question.projectId === "p3"),
      "a specific active project can be chosen"
    );
    const archived = M.buildQuestions({
      type: "project",
      count: 2,
      projectId: "p2",
      now: NOW
    });
    ok(
      archived.every(question => question.projectId === "p1"),
      "archived projects cannot be selected"
    );

    const noProjects = boot({ projects: [], dsaQuestions: [] });
    equal(
      noProjects.AriseMockInterview.buildQuestions({ type: "project", now: NOW }).length,
      0,
      "project interviews need an active project"
    );
    const noProjectStart = noProjects.AriseMockInterview.startSession({
      type: "project",
      now: NOW
    });
    ok(
      !noProjectStart.ok && /Add an active project/.test(noProjectStart.error),
      "the UI gets an honest error"
    );
    noProjects.close();
    w.close();
  }

  /* ---------------------------------------------- 2: timed sessions ----- */
  console.log("\n2. Timed answers advance and expire correctly");
  {
    const w = boot();
    const M = w.AriseMockInterview;
    const before = sourceSnapshot(w);

    const started = M.startSession({ type: "hr", count: 2, seconds: 45, now: NOW });
    ok(started.ok, "an HR interview starts");
    equal(started.session.phase, "answering", "the session begins in the answering phase");
    equal(started.session.questions.length, 2, "the requested number of questions is created");
    equal(started.session.secondsPerQuestion, 45, "the per-question limit is stored");
    equal(
      Date.parse(started.session.deadline) - NOW.getTime(),
      45000,
      "the first deadline is exactly one time limit away"
    );

    const draft = M.saveDraft("A saved draft answer.");
    ok(draft.ok, "an in-progress answer can be saved");
    equal(M.current().questions[0].answer, "A saved draft answer.", "the draft is persisted");

    const first = M.submitAnswer({ now: at(12) });
    ok(first.ok, "the first answer can be submitted");
    equal(first.session.questions[0].answer, "A saved draft answer.", "submission keeps the draft");
    equal(first.session.questions[0].timeUsed, 12, "used time is measured from the deadline");
    equal(first.session.questions[0].timedOut, false, "a timely answer is not marked timed out");
    equal(first.session.index, 1, "the next question becomes active");
    equal(
      Date.parse(first.session.deadline) - at(12).getTime(),
      45000,
      "the next question gets its own full timer"
    );

    const second = M.submitAnswer({ answer: "Second answer.", now: at(70) });
    ok(second.ok, "the final answer can be submitted after a delay");
    equal(second.session.questions[1].timeUsed, 45, "a late answer is capped at the limit");
    equal(second.session.questions[1].timedOut, true, "a late answer is marked timed out");
    equal(second.session.phase, "review", "the last answer moves the session to review");
    equal(second.session.deadline, "", "review has no running deadline");
    ok(!M.tick({ now: at(80) }).expired, "ticking in review is a no-op");
    ok(!M.saveDraft("late edit").ok, "answers cannot be drafted during review");
    ok(!M.submitAnswer({ now: at(80) }).ok, "answers cannot be submitted twice in review");
    ok(
      Object.keys(before).every(key => w.localStorage.getItem(key) === before[key]),
      "the timed session never writes source trackers"
    );

    const t = M.startSession({ type: "technical", count: 2, seconds: 30, now: NOW });
    ok(t.ok, "a second interview can start");
    const early = M.tick({ now: at(5) });
    equal(early.expired, false, "an early tick leaves the timer running");
    equal(early.remainingMs, 25000, "an early tick reports the remaining time");
    const expired = M.tick({ now: at(31) });
    equal(expired.expired, true, "a late tick expires the current question");
    equal(expired.session.questions[0].timedOut, true, "expiry is recorded on the question");
    equal(expired.session.index, 1, "expiry advances to the next question");
    const finalTick = M.tick({ now: at(90) });
    equal(finalTick.expired, true, "the final question can also expire");
    equal(finalTick.session.phase, "review", "the final expiry opens review");

    const abandoned = M.abandonSession();
    ok(abandoned.ok && M.current() === null, "a session can be abandoned");
    w.close();
  }

  /* ---------------------------------------- 3: scoring and weak loop ---- */
  console.log("\n3. Rubric scores create weak answers, tasks and history");
  {
    const w = boot();
    const M = w.AriseMockInterview;
    const before = sourceSnapshot(w);
    const started = M.startSession({ type: "hr", count: 2, seconds: 60, now: NOW });
    ok(started.ok, "a scored HR session starts");
    M.submitAnswer({ answer: "A vague answer.", now: at(10) });
    M.submitAnswer({ answer: "A partial answer with a result.", now: at(20) });

    const first = score(w, 0, 0, at(100));
    ok(first.ok, "the first answer can be scored");
    equal(first.score, 0, "the rubric score is normalized to a percentage");
    equal(first.weak, true, "a zero-score answer is weak");
    equal(M.weakAnswers().length, 1, "a weak answer is saved immediately");
    equal(M.revisionTasks().length, 1, "a revision task is generated immediately");
    equal(
      M.revisionTasks()[0].dueDate,
      localDay(at(100).getTime() + 2 * 86400000),
      "the task has a concrete due date"
    );
    equal(M.history().length, 0, "history is written only when every answer is scored");

    const second = score(w, 1, 1, at(110));
    ok(second.ok, "the second answer can be scored");
    equal(second.score, 50, "partial rubric ratings produce a partial score");
    equal(second.weak, true, "an answer below 60% is weak");
    equal(M.current().phase, "summary", "scoring the last answer opens the summary");
    equal(M.history().length, 1, "a completed session is added to history");
    equal(M.history()[0].score, 25, "the session average is stored");
    equal(M.history()[0].weakCount, 2, "the weak count is stored");
    equal(M.history()[0].questionCount, 2, "the question count is stored");
    equal(M.weakAnswers().length, 2, "both weak answers are saved");
    equal(M.revisionTasks().length, 2, "both weak answers generate revision tasks");
    ok(
      M.weakAnswers().every(weak => weak.feedback.length > 0),
      "rubric gaps become named feedback"
    );
    ok(
      M.revisionTasks().every(task => task.status === "open" && task.detail.length > 30),
      "generated tasks are actionable and open"
    );

    const secondWeak = M.weakAnswers().find(weak => weak.answer.includes("partial"));
    ok(!!secondWeak, "the saved weak answer retains its original answer");
    const retry = M.startFromWeak(secondWeak.id, { now: at(1000) });
    ok(retry.ok, "a weak answer can be practiced again");
    equal(retry.session.questions.length, 1, "practice is focused on one saved answer");
    equal(retry.session.questions[0].answer, "", "the retry starts with a fresh answer");
    M.submitAnswer({ answer: "A structured STAR answer with a measurable result.", now: at(1020) });
    const retryScore = score(w, 0, 2, at(1030));
    equal(retryScore.score, 100, "the retry uses the same rubric");
    equal(retryScore.weak, false, "a strong retry is no longer weak");
    const mastered = M.weakAnswers().find(weak => weak.id === secondWeak.id);
    equal(mastered.attempts, 2, "the retry increments the attempt history");
    equal(mastered.status, "mastered", "a score of 85%+ marks the saved answer mastered");
    equal(mastered.bestScore, 100, "the best score is retained");
    const relatedTask = M.revisionTasks().find(task => task.weakAnswerId === secondWeak.id);
    equal(relatedTask.status, "done", "a strong retry completes the related revision task");
    ok(!!relatedTask.completedAt, "completion is timestamped");

    const openTask = M.revisionTasks().find(task => task.status === "open");
    const taskRetry = M.startFromTask(openTask.id, { now: at(1100) });
    ok(taskRetry.ok, "a revision task can start its own practice session");
    const toggled = M.toggleTask(openTask.id, { now: at(1200) });
    ok(toggled.ok, "a revision task can be toggled");
    equal(toggled.task.status, "done", "the task is marked done");
    const reopened = M.toggleTask(openTask.id, { now: at(1300) });
    equal(reopened.task.status, "open", "the task can be reopened");
    ok(M.deleteTask(openTask.id).ok, "a revision task can be deleted");
    ok(!M.revisionTasks().some(task => task.id === openTask.id), "the deleted task is gone");
    ok(M.deleteWeak(secondWeak.id).ok, "a saved weak answer can be deleted");
    ok(
      !M.revisionTasks().some(task => task.weakAnswerId === secondWeak.id),
      "deleting a weak answer removes its dependent task"
    );
    ok(
      Object.keys(before).every(key => w.localStorage.getItem(key) === before[key]),
      "scoring and revision never mutate source trackers"
    );

    const empty = score(w, 0, 2, at(1400));
    ok(!empty.ok, "a question that is not ready cannot be scored again");
    w.close();
  }

  /* ------------------------------------------ 4: timed-out high score --- */
  console.log("\n4. Timed-out answers stay weak even with a high rubric score");
  {
    const w = boot();
    const M = w.AriseMockInterview;
    M.startSession({ type: "technical", count: 1, seconds: 30, now: NOW });
    const expired = M.tick({ now: at(31) });
    equal(expired.session.phase, "review", "the timed-out question reaches review");
    const result = score(w, 0, 2, at(40));
    equal(result.score, 100, "the rubric can still be scored in full");
    equal(result.weak, true, "timing out keeps the answer in the weak-answer loop");
    equal(M.weakAnswers().length, 1, "the timed-out answer is saved");
    equal(M.revisionTasks().length, 1, "the timed-out answer generates practice");
    w.close();
  }

  /* ------------------------------------------- 5: storage resilience ---- */
  console.log("\n5. Corrupt and oversized storage fail safely");
  {
    const corrupt = boot({ "arise-mock-interview-v1": "{not-json" });
    equal(
      corrupt.AriseMockInterview.settings().type,
      "technical",
      "corrupt JSON falls back to defaults"
    );
    equal(corrupt.AriseMockInterview.current(), null, "corrupt storage has no active session");
    ok(
      corrupt.AriseMockInterview.startSession({ type: "technical", now: NOW }).ok,
      "a fresh session still works"
    );
    corrupt.close();

    const malformed = boot({
      "arise-mock-interview-v1": {
        __schemaVersion: 1,
        settings: { type: "evil", count: -5, seconds: 99999 },
        current: { id: "", questions: [] },
        history: [null, { id: "h1", type: "hr", score: 500, questionCount: 99 }],
        weak: [null, { id: "w1", questionKey: "k", prompt: "P", score: -1, feedback: "bad" }],
        tasks: [null, { id: "t1", title: "Task", status: "strange" }]
      }
    });
    const M = malformed.AriseMockInterview;
    equal(M.settings().count, 1, "malformed settings are clamped");
    equal(M.settings().seconds, 600, "timer lengths are capped");
    equal(M.current(), null, "an invalid current session is discarded");
    equal(M.history().length, 1, "invalid history records are removed");
    equal(M.history()[0].score, 100, "scores are bounded");
    equal(M.history()[0].questionCount, 10, "question counts are bounded");
    equal(M.weakAnswers().length, 1, "invalid weak answers are removed");
    equal(M.weakAnswers()[0].score, 0, "weak scores are bounded");
    equal(M.revisionTasks().length, 1, "invalid tasks are removed");
    equal(M.revisionTasks()[0].status, "open", "unknown task statuses become open");
    malformed.close();

    const many = {
      settings: { type: "hr", count: 3, seconds: 60 },
      history: Array.from({ length: 30 }, (_, i) => ({
        id: "h" + i,
        type: "hr",
        score: i,
        questionCount: 1,
        completedAt: new Date(2026, 0, i + 1).toISOString()
      })),
      weak: Array.from({ length: 60 }, (_, i) => ({
        id: "w" + i,
        questionKey: "key-" + i,
        prompt: "Prompt " + i,
        score: 20,
        feedback: []
      })),
      tasks: Array.from({ length: 60 }, (_, i) => ({
        id: "t" + i,
        title: "Task " + i,
        status: "open"
      }))
    };
    const bounded = boot({ "arise-mock-interview-v1": many });
    equal(bounded.AriseMockInterview.history().length, 12, "history is bounded to 12 sessions");
    equal(bounded.AriseMockInterview.weakAnswers().length, 40, "weak answers are bounded to 40");
    equal(
      bounded.AriseMockInterview.revisionTasks().length,
      40,
      "revision tasks are bounded to 40"
    );
    const cleared = bounded.AriseMockInterview.clear();
    ok(cleared.ok, "the owned store can be cleared");
    equal(bounded.AriseMockInterview.weakAnswers().length, 0, "clear removes weak answers");
    equal(bounded.AriseMockInterview.revisionTasks().length, 0, "clear removes tasks");
    bounded.close();
  }

  /* ------------------------------------------------ 6: UI and XSS ------- */
  console.log("\n6. Dashboard, timed dialog, review and weak-answer UI are safe");
  {
    const xssProjects = [
      {
        id: "px",
        title: "<img src=x onerror=alert(1)>",
        techStack: ["<script>alert(1)</script>"],
        progress: 90,
        isPrimaryPitch: true,
        interviewAnswers: { q1: "<svg onload=alert(2)>" }
      }
    ];
    const w = boot({ projects: xssProjects, dsaQuestions: [] });
    const M = w.AriseMockInterview;
    await flushAll();
    M.mount();
    const launcher = w.document.getElementById("mi-launcher");
    ok(!!launcher, "the dashboard launcher mounts");
    ok(/Mock Interview Loop/.test(launcher.textContent), "the launcher explains the feature");
    ok(/0 sessions/.test(launcher.textContent), "the launcher shows real session counts");
    equal(w.document.querySelectorAll("#mi-launcher").length, 1, "mounting is idempotent");

    const other = boot(undefined, DASHBOARD.replace("Dashboard", "Expenses"));
    other.AriseMockInterview.mount();
    ok(!other.document.getElementById("mi-launcher"), "the launcher does not appear off-dashboard");
    other.close();

    M.open("practice");
    await flushAll();
    const overlay = w.document.querySelector("[data-mi-overlay]");
    ok(!!overlay, "the focused dialog opens");
    const dialog = overlay.querySelector('[role="dialog"]');
    ok(
      !!dialog && dialog.getAttribute("aria-modal") === "true",
      "the dialog is modal and accessible"
    );
    ok(!!overlay.querySelector("#mi-setup-form"), "the practice tab shows interview setup");
    ok(
      !!overlay.querySelector('select[name="type"]') &&
        !!overlay.querySelector('select[name="seconds"]'),
      "type and timer controls are available"
    );
    ok(!overlay.querySelector("script"), "opening the dialog injects no scripts");

    const realNow = new Date();
    const started = M.startSession({
      type: "project",
      count: 1,
      seconds: 60,
      now: realNow
    });
    ok(started.ok, "a one-question project interview starts");
    M.refresh();
    await flushAll();
    ok(
      (overlay.textContent || "").includes("<img src=x onerror=alert(1)>"),
      "a question is rendered"
    );
    ok(!!overlay.querySelector("[data-mi-answer]"), "the timed answer textarea is present");
    ok(!!overlay.querySelector("[data-mi-timer]"), "the countdown is present");
    ok(
      !overlay.querySelector(".mi-question img") && !overlay.querySelector(".mi-question script"),
      "the project title and stack are escaped in the question"
    );

    const textarea = overlay.querySelector("[data-mi-answer]");
    textarea.value = "A <script>alert(3)</script> answer.";
    textarea.dispatchEvent(new w.Event("input", { bubbles: true }));
    await new Promise(resolve => setTimeout(resolve, 260));
    equal(
      M.current().questions[0].answer,
      "A <script>alert(3)</script> answer.",
      "typing is auto-saved"
    );
    overlay.querySelector("[data-mi-submit]").click();
    await flushAll();
    ok(!!overlay.querySelector(".mi-review"), "the final answer opens rubric review");
    ok(
      overlay.querySelectorAll("[data-mi-rubric]").length === 12,
      "all four rubric criteria have three score buttons"
    );
    ok(
      overlay.querySelectorAll('[data-mi-rubric][data-mi-value="0"]').length === 4,
      "each criterion can be scored zero"
    );
    ok(
      !overlay.querySelector(".mi-answer-preview script") &&
        !overlay.querySelector(".mi-answer-preview img"),
      "the saved answer is escaped in review"
    );

    overlay
      .querySelectorAll('[data-mi-rubric][data-mi-value="0"]')
      .forEach(button => button.click());
    overlay.querySelector("[data-mi-save-scores]").click();
    await flushAll();
    ok(!!overlay.querySelector(".mi-summary"), "saving scores shows the summary");
    equal(M.history().length, 1, "the UI-completed session is in history");
    equal(M.weakAnswers().length, 1, "the UI-scored weak answer is saved");
    equal(M.revisionTasks().length, 1, "the UI-scored answer creates a revision task");
    ok(
      !overlay.querySelector(".mi-summary script") && !overlay.querySelector(".mi-summary img"),
      "the summary escapes project-derived text"
    );

    overlay.querySelector('[data-mi-tab="weak"]').click();
    await flushAll();
    ok(!!overlay.querySelector(".mi-weak-card"), "the weak-answer tab renders the saved answer");
    ok(
      !overlay.querySelector(".mi-weak-card script") && !overlay.querySelector(".mi-weak-card img"),
      "the weak-answer card escapes prompts and answers"
    );
    ok(
      /Focus:/.test(overlay.querySelector(".mi-weak-card").textContent),
      "the weak answer shows rubric feedback"
    );
    overlay.querySelector("[data-mi-practice-weak]").click();
    await flushAll();
    equal(M.current().questions.length, 1, "the weak-answer practice button starts one question");
    equal(M.current().phase, "answering", "practice returns to the timed answer phase");

    overlay.querySelector('[data-mi-tab="tasks"]').click();
    await flushAll();
    const taskCard = overlay.querySelector(".mi-task-card");
    ok(!!taskCard, "the revision-task tab renders the generated task");
    const checkbox = taskCard.querySelector('input[type="checkbox"]');
    checkbox.checked = true;
    checkbox.dispatchEvent(new w.Event("change", { bubbles: true }));
    await flushAll();
    equal(M.revisionTasks()[0].status, "done", "the task checkbox persists completion");

    overlay.querySelector("[data-mi-close]").click();
    await flushAll();
    ok(!w.document.querySelector("[data-mi-overlay]"), "the close button removes the dialog");
    ok(w.document.body.style.overflow !== "hidden", "closing restores page scrolling");

    M.open();
    w.document
      .querySelector("[data-mi-overlay]")
      .dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await flushAll();
    ok(!w.document.querySelector("[data-mi-overlay]"), "clicking the backdrop closes the dialog");

    M.open();
    w.document.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await flushAll();
    ok(!w.document.querySelector("[data-mi-overlay]"), "Escape closes the dialog");

    M.unmount();
    ok(!w.document.getElementById("mi-launcher"), "unmount removes the launcher");
    w.close();
  }

  /* ------------------------------------------------ 7: registration ---- */
  console.log("\n7. Storage, script and offline assets are registered");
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
    const index = manifest.scripts.indexOf("./src/mock-interview-loop.js");
    const chunk = Object.keys(manifest.chunkFiles).find(name =>
      manifest.chunkFiles[name].includes("./src/mock-interview-loop.js")
    );
    ok(index !== -1, "the module is in the ordered widget manifest");
    ok(
      index > manifest.scripts.indexOf("./src/github-project-verification.js"),
      "the module loads after the previous enhancement"
    );
    ok(!!chunk, "the module belongs to a built chunk");
    ok(html.includes('href="./styles/mock-interview-loop.css"'), "the stylesheet is linked");
    ok(
      sw.includes("./src/mock-interview-loop.js") &&
        sw.includes("./styles/mock-interview-loop.css"),
      "the module and stylesheet are in the offline shell"
    );
    equal(new Set(sw).size, sw.length, "the offline shell has no duplicate assets");
    ok(schema.isLocalKey("arise-mock-interview-v1"), "the owned store is cloud-sync allowlisted");
    ok(
      /key: "arise-mock-interview-v1"/.test(keys) &&
        /owner: "src\/mock-interview-loop\.js"/.test(keys),
      "the storage manifest names the module as owner"
    );
    const css = read("styles/mock-interview-loop.css");
    ok(
      /prefers-reduced-motion/.test(css) && /@media \(max-width: 640px\)/.test(css),
      "the UI supports reduced motion and small screens"
    );
    const source = read("src/mock-interview-loop.js");
    ok(
      !/localStorage\.setItem\(\s*["']projects["']/.test(source) &&
        !/localStorage\.setItem\(\s*["']dsaQuestions["']/.test(source),
      "the module contains no direct writes to source trackers"
    );
  }

  console.log("\n" + passed + " assertions passed, " + failures.length + " failed.");
  if (failures.length) {
    console.error("\nFailures:\n" + failures.map(item => " - " + item).join("\n"));
    process.exitCode = 1;
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
