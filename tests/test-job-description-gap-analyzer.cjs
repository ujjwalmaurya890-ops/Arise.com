/**
 * tests/test-job-description-gap-analyzer.cjs
 * ---------------------------------------------------------------------------
 * Job-Description Gap Analyzer (src/job-description-gap-analyzer.js).
 *
 * The analyzer must compose the placement engine and the evidence Arise
 * already owns, distinguish strong / partial / missing evidence honestly,
 * and persist only its own analysis and preparation-plan state.
 *
 * Run: node tests/test-job-description-gap-analyzer.cjs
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

const NOW = new Date(2026, 10, 10, 9, 0, 0); // Tuesday 10 Nov 2026

const PROJECTS = [
  {
    id: "p1",
    title: "Placement Dashboard",
    description: "React dashboard for tracking applications with a GitHub workflow",
    category: "Frontend",
    techStack: ["React", "JavaScript", "HTML/CSS"],
    features: [{ text: "Charts", done: true }],
    progress: 100,
    githubLink: "https://github.com/asha/placement",
    demoLink: "https://placement.example",
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "p2",
    title: "Inventory API",
    description: "Node service with PostgreSQL",
    category: "Backend",
    techStack: ["Node.js", "SQL"],
    features: [{ text: "Auth", done: true }],
    progress: 40,
    createdAt: "2026-02-01T00:00:00.000Z"
  },
  {
    id: "p3",
    title: "Archived COBOL",
    description: "must not count",
    techStack: ["COBOL"],
    progress: 100,
    archived: true
  }
];

const SKILLS = {
  version: 4,
  skills: [
    {
      name: "JavaScript",
      status: "completed",
      proficiency: "advanced",
      category: "languages",
      year: 2025
    },
    {
      name: "TypeScript",
      status: "current",
      proficiency: "intermediate",
      category: "languages",
      year: 2026
    },
    {
      name: "Rust",
      status: "goal",
      proficiency: "beginner",
      category: "languages",
      year: 2027
    }
  ]
};

const PLACEMENT = {
  version: 1,
  applications: [{ company: "SECRET_APPLICATION", role: "must not be read" }],
  internships: [
    {
      company: "Acme Labs",
      role: "SDE Intern",
      status: "Completed",
      startDate: "2025-05-01",
      endDate: "2025-07-31",
      skills: "Node.js, SQL"
    }
  ]
};

const CERTIFICATES = {
  version: 2,
  certificates: [
    {
      id: "c1",
      title: "Docker Fundamentals",
      issuer: "Cloud Academy",
      verificationStatus: "verified",
      includeInPortfolio: true,
      tags: ["Docker", "DevOps"]
    },
    {
      id: "c2",
      title: "Hidden COBOL Certificate",
      issuer: "Nobody",
      verificationStatus: "verified",
      includeInPortfolio: false,
      tags: ["COBOL"]
    }
  ]
};

const DEV_TASKS = [
  { id: "d1", category: "React", difficulty: "Medium", completed: true },
  { id: "d2", category: "SQL", difficulty: "Easy", completed: true },
  { id: "d3", category: "SQL", difficulty: "Hard", completed: false }
];

const DSA = [
  { id: "q1", solved: true, topic: "Graphs", difficulty: "Hard" },
  { id: "q2", solved: true, topic: "Graphs", difficulty: "Medium" },
  { id: "q3", solved: true, topic: "Trees", difficulty: "Medium" },
  { id: "q4", solved: true, topic: "DP", difficulty: "Hard" },
  { id: "q5", solved: true, topic: "DP", difficulty: "Medium" },
  { id: "q6", solved: true, topic: "Arrays", difficulty: "Easy" },
  { id: "q7", solved: false, topic: "DP", difficulty: "Hard" }
];

const JD =
  "We are hiring a frontend engineer. Required: React, TypeScript, JavaScript, HTML/CSS, Git and REST API. " +
  "Preferred: Node.js, Docker, AWS. You will build projects and explain your GitHub portfolio. " +
  "This role is for a 0-1 year graduate. DSA and problem solving are part of the interview.";

function seedDefaults() {
  return {
    projects: PROJECTS,
    "arise-skills-timeline-v1": SKILLS,
    arise_placement_tracker_v1: PLACEMENT,
    arise_certificates_v1: CERTIFICATES,
    devTasks: DEV_TASKS,
    dsaQuestions: DSA,
    notes: [{ id: "n1", content: "SECRET_NOTE" }],
    expenses: [{ id: "x1", note: "SECRET_EXPENSE" }]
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
  for (const [key, value] of Object.entries(storage || seedDefaults())) {
    w.localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  }
  w.eval(read("src/placement-engine.js"));
  w.eval(read("src/job-description-gap-analyzer.js"));
  return w;
}

function sourceSnapshot(w) {
  const out = {};
  for (const key of [
    "projects",
    "arise-skills-timeline-v1",
    "arise_placement_tracker_v1",
    "arise_certificates_v1",
    "devTasks",
    "dsaQuestions",
    "notes",
    "expenses"
  ]) {
    out[key] = w.localStorage.getItem(key);
  }
  return out;
}

function skill(model, name) {
  return model.skills.find(s => s.name.toLowerCase() === name.toLowerCase());
}

async function main() {
  /* ------------------------------------------------ 1: API and ownership -- */
  console.log("\n1. The analyzer is installed without touching source stores");
  {
    const w = boot();
    const J = w.AriseJobGap;
    ok(!!J, "the public API is installed");
    ok(w.AriseJDGap === J, "the compatibility alias points at the same API");
    ok(J.storageKey === "arise-jd-gap-analyzer-v1", "the owned store key is exposed");
    ok(J.current() === null, "a fresh browser has no analysis");
    ok(J.history().length === 0, "a fresh browser has no history");
    ok(J.settings().weeklyHours === 6, "default weekly hours are available");
    ok(J.draft().text === "", "a fresh browser has no draft");

    const before = sourceSnapshot(w);
    const result = J.analyze({ jd: JD, role: "Frontend Engineer", now: NOW });
    const after = sourceSnapshot(w);
    ok(result.ok === true, "a pasted JD can be analyzed");
    ok(result.analysis.role === "Frontend Engineer", "the target role is retained");
    ok(result.analysis.matchPct > 0 && result.analysis.matchPct < 100, "the match is honest");
    ok(
      JSON.stringify(before) === JSON.stringify(after),
      "analysis writes nothing to any source store"
    );
    ok(
      JSON.parse(w.localStorage.getItem(J.storageKey)).__schemaVersion === 1,
      "the owned store is versioned"
    );
    w.close();
  }

  /* ------------------------------------------------- 2: extraction/match -- */
  console.log("\n2. JD extraction and evidence levels use the real data model");
  {
    const w = boot();
    const J = w.AriseJobGap;
    const model = J.analyze({ jd: JD, now: NOW }).analysis;

    ok(model.required.includes("React"), "React is extracted as required");
    ok(model.required.includes("TypeScript"), "TypeScript is extracted as required");
    ok(model.preferred.includes("Docker"), "Docker is preferred from the preferred section");
    ok(model.preferred.includes("AWS"), "AWS is preferred from the preferred section");
    ok(!model.required.includes("AWS"), "preferred skills are not required");
    ok(model.dsaExpected === true, "DSA expectations are detected");
    ok(model.projectsExpected === true, "project/portfolio expectations are detected");
    ok(model.experienceSignals === "entry-level", "entry-level signals are detected");

    const react = skill(model, "React");
    const js = skill(model, "JavaScript");
    const ts = skill(model, "TypeScript");
    const docker = skill(model, "Docker");
    const node = skill(model, "Node.js");
    const aws = skill(model, "AWS");
    const dsa = skill(model, "DSA");
    const git = skill(model, "Git");

    ok(react && react.level === "strong", "a completed React project is strong evidence");
    ok(
      react.evidence.some(e => /Placement Dashboard/.test(e)),
      "the project title is named as evidence"
    );
    ok(js && js.level === "strong", "advanced completed JavaScript is strong evidence");
    ok(
      js.evidence.some(e => /Skills Timeline/.test(e)),
      "the skills timeline contributes evidence"
    );
    ok(ts && ts.level === "partial", "a current skill is honest partial evidence");
    ok(
      docker && docker.level === "strong",
      "a verified Docker certificate counts as strong evidence"
    );
    ok(
      docker.evidence.some(e => /Certificate/.test(e)),
      "certificate evidence is attributed"
    );
    ok(node && node.level === "strong", "an internship counts as strong Node.js evidence");
    ok(
      node.evidence.some(e => /Acme Labs/.test(e)),
      "the internship company is named"
    );
    ok(aws && aws.level === "missing", "an unsupported AWS claim stays missing");
    ok(dsa && dsa.level === "partial", "six solved DSA problems are partial, not mastery");
    ok(git && git.level === "missing", "a GitHub link alone does not prove Git skill");
    ok(!skill(model, "COBOL"), "archived projects and hidden certificates add no skills");

    const weighted = model.skills.reduce((sum, item) => sum + item.weight, 0);
    const earned = model.skills.reduce((sum, item) => sum + item.weight * item.score, 0);
    ok(
      weighted > 0 && model.matchPct === Math.round((earned / weighted) * 100),
      "match percentage is the weighted sum of evidence scores"
    );
    ok(
      model.skills.find(s => s.name === "React").weight >
        model.skills.find(s => s.name === "Docker").weight,
      "required skills weigh more than preferred skills"
    );
    ok(model.strong.includes("React"), "strong skills are summarized");
    ok(model.missing.includes("AWS"), "missing skills are summarized");
    w.close();
  }

  /* -------------------------------------------------- 3: preparation plan -- */
  console.log("\n3. The focused plan prioritizes gaps and persists progress");
  {
    const w = boot();
    const J = w.AriseJobGap;
    const model = J.analyze({ jd: JD, now: NOW }).analysis;

    ok(model.plan.length > 0 && model.plan.length <= 7, "the plan is bounded and non-empty");
    ok(
      model.plan.some(task => task.kind === "build" && /AWS|Git|REST API/.test(task.skill)),
      "missing skills become concrete build tasks"
    );
    ok(
      model.plan.filter(task => task.skill === "DSA").length === 1,
      "DSA is not duplicated when the JD explicitly tests it"
    );
    ok(
      model.plan.some(task => task.kind === "dsa" && /DSA/.test(task.skill)),
      "a DSA practice session is added"
    );
    ok(
      model.plan.some(task => task.kind === "project"),
      "project evidence is strengthened when the JD asks for it"
    );
    ok(
      model.plan.some(task => /Placement Dashboard/.test(task.detail)),
      "project tasks reference the user's real project"
    );
    ok(
      model.plan.every((task, index) => task.day === index + 1),
      "plan steps are assigned sequential days"
    );

    const firstId = model.plan[0].id;
    const toggled = J.toggleTask(firstId);
    ok(toggled.ok === true, "a plan step can be completed");
    ok(toggled.analysis.plan[0].done === true, "the toggled step is marked done");
    const reread = J.current();
    ok(reread.plan[0].done === true, "plan progress persists in the owned store");
    const restored = J.toggleTask(firstId);
    ok(restored.analysis.plan[0].done === false, "a completed step can be reopened");
    ok(J.toggleTask("missing_task").ok === false, "unknown plan ids are rejected");

    const text = J.planText();
    ok(/Job match: \d+%/.test(text), "the plain-text plan includes the match");
    ok(/Day 1:/.test(text), "the plain-text plan includes scheduled steps");
    w.close();
  }

  /* ---------------------------------------------------- 4: persistence -- */
  console.log("\n4. Drafts, settings, history and corrupt stores behave safely");
  {
    const w = boot();
    const J = w.AriseJobGap;
    const savedDraft = J.saveDraft(JD);
    ok(savedDraft.ok === true, "a pasted draft can be saved");
    ok(J.draft().text === JD, "the draft round-trips");
    const savedSettings = J.saveSettings({ targetRole: "Backend Engineer", weeklyHours: 99 });
    ok(savedSettings.ok === true, "settings can be saved");
    ok(savedSettings.settings.targetRole === "Backend Engineer", "the role persists");
    ok(savedSettings.settings.weeklyHours === 6, "out-of-range weekly hours fall back safely");

    const first = J.analyze({ jd: JD, now: NOW });
    ok(first.ok === true, "the first analysis saves");
    ok(J.current().id === first.analysis.id, "the latest analysis becomes current");
    ok(J.history().length === 1, "history contains the analysis");

    const second = J.analyze({
      jd: "Backend role requiring Python, Django, PostgreSQL, Docker and AWS. 2+ years experience.",
      now: new Date(NOW.getTime() + 1000)
    });
    ok(second.ok === true, "a different JD can be analyzed");
    ok(J.history().length === 2, "history keeps distinct analyses");
    ok(J.history()[0].id === second.analysis.id, "newest analyses appear first");
    ok(J.loadAnalysis(first.analysis.id).ok === true, "a prior analysis can be loaded");
    ok(J.current().id === first.analysis.id, "loading updates the current analysis");
    ok(J.deleteAnalysis(first.analysis.id).ok === true, "an analysis can be deleted");
    ok(J.current().id === second.analysis.id, "deletion selects the remaining analysis");
    ok(J.clear().ok === true, "all analyzer state can be cleared");
    ok(J.history().length === 0 && J.current() === null, "clear empties history");

    const many = boot();
    for (let i = 0; i < 9; i++) {
      many.AriseJobGap.analyze({
        jd: "Role " + i + " requires React and Node.js with project work and DSA.",
        now: new Date(NOW.getTime() + i * 1000)
      });
    }
    ok(many.AriseJobGap.history().length === 6, "history is bounded to six analyses");
    many.close();

    const corrupt = boot({ ...seedDefaults(), "arise-jd-gap-analyzer-v1": "{bad json" });
    ok(corrupt.AriseJobGap.current() === null, "corrupt storage falls back to empty history");
    ok(corrupt.AriseJobGap.draft().text === "", "corrupt storage falls back to an empty draft");
    ok(
      corrupt.AriseJobGap.analyze({ jd: JD, now: NOW }).ok === true,
      "analysis still works after corrupt storage"
    );
    corrupt.close();

    const noSkills = boot();
    const empty = noSkills.AriseJobGap.analyze({
      jd: "We are looking for a thoughtful teammate who communicates clearly and cares about craft.",
      now: NOW
    });
    ok(empty.ok === true, "a JD with no known skill keywords still produces a result");
    ok(empty.analysis.matchPct === null, "an unscored JD has a null match, not a fake zero");
    ok(
      empty.analysis.plan.length === 1 && /mock interview/.test(empty.analysis.plan[0].detail),
      "an unscored JD gets an interview-polish fallback plan"
    );
    noSkills.close();

    const noEngine = boot();
    noEngine.__ARISE_PLACEMENT_ENGINE__ = null;
    const before = noEngine.localStorage.getItem("arise-jd-gap-analyzer-v1");
    const failed = noEngine.AriseJobGap.analyze({ jd: JD, now: NOW });
    ok(failed.ok === false, "analysis fails honestly without the placement engine");
    ok(
      noEngine.localStorage.getItem("arise-jd-gap-analyzer-v1") === before,
      "a failed analysis writes nothing"
    );
    noEngine.close();
  }

  /* ------------------------------------------------------------- 5: UI -- */
  console.log("\n5. Dashboard launcher, dialog, escaping and keyboard behavior work");
  {
    const w = boot();
    const J = w.AriseJobGap;
    ok(!!w.document.getElementById("jdg-launcher"), "the dashboard launcher is mounted");
    ok(
      /Analyze a job description/.test(w.document.getElementById("jdg-launcher").textContent),
      "the launcher starts with an analysis action"
    );
    ok(J.mount() === true, "mount() remains callable");

    J.open();
    const overlay = w.document.querySelector("[data-jdg-overlay]");
    ok(!!overlay, "the analyzer dialog opens");
    ok(overlay.getAttribute("role") === null, "the backdrop is not the dialog role");
    ok(
      overlay.querySelector('[role="dialog"]').getAttribute("aria-modal") === "true",
      "the dialog is modal"
    );
    ok(w.document.body.style.overflow === "hidden", "the page scroll is locked");

    const form = overlay.querySelector("#jdg-form");
    form.elements.role.value = "Frontend <img src=x onerror=alert(1)>";
    form.elements.jd.value = JD;
    form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
    const rendered = overlay.querySelector("#jdg-root").innerHTML;
    ok(/weighted evidence match/.test(rendered), "submitting renders the match score");
    ok(!overlay.querySelector("img"), "user role markup never becomes a DOM element");
    ok(
      overlay.querySelector('input[name="role"]').value.includes("<img src=x onerror=alert(1)>"),
      "the role is preserved as text in the input, not executed"
    );
    ok(
      !/SECRET_NOTE|SECRET_EXPENSE|SECRET_APPLICATION/.test(rendered),
      "private unrelated stores never enter the analysis UI"
    );

    const checkbox = overlay.querySelector("[data-jdg-task]");
    checkbox.checked = true;
    checkbox.dispatchEvent(new w.Event("change", { bubbles: true }));
    ok(J.current().plan[0].done === true, "the dialog checkbox persists plan progress");
    ok(
      /1\/\d+ done/.test(overlay.querySelector("#jdg-root").textContent),
      "the plan progress count updates"
    );

    overlay.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    ok(!w.document.querySelector("[data-jdg-overlay]"), "Escape closes the dialog");
    ok(w.document.body.style.overflow !== "hidden", "closing restores page scroll");

    J.open();
    w.document
      .querySelector("[data-jdg-overlay]")
      .dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    ok(!w.document.querySelector("[data-jdg-overlay]"), "clicking the backdrop closes");

    J.open();
    w.document.querySelector("[data-jdg-close]").click();
    ok(!w.document.querySelector("[data-jdg-overlay]"), "the close button closes");

    const other = boot(undefined, DASHBOARD.replace("Dashboard", "Expenses"));
    ok(!other.document.getElementById("jdg-launcher"), "no launcher appears on unrelated routes");
    other.close();
    w.close();
  }

  /* ---------------------------------------------------- 6: integration -- */
  console.log("\n6. Storage, script order and offline assets are registered");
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
    const jdgIndex = manifest.scripts.indexOf("./src/job-description-gap-analyzer.js");
    const jdgChunk = Object.keys(manifest.chunkFiles).find(chunk =>
      manifest.chunkFiles[chunk].includes("./src/job-description-gap-analyzer.js")
    );
    const resumeChunk = Object.keys(manifest.chunkFiles).find(chunk =>
      manifest.chunkFiles[chunk].includes("./src/resume-portfolio.js")
    );

    ok(jdgIndex !== -1, "the analyzer is in the ordered widget manifest");
    ok(
      !!jdgChunk && jdgChunk === resumeChunk,
      "the analyzer shares a dashboard-loaded chunk with the resume generator"
    );
    ok(
      html.includes('href="./styles/job-description-gap-analyzer.css"'),
      "the stylesheet is linked"
    );
    ok(
      sw.includes("./src/job-description-gap-analyzer.js") &&
        sw.includes("./styles/job-description-gap-analyzer.css"),
      "both assets are in the offline shell"
    );
    ok(new Set(sw).size === sw.length, "the offline shell has no duplicate entries");
    ok(schema.isLocalKey("arise-jd-gap-analyzer-v1"), "the owned store is cloud-sync allowlisted");
    ok(
      /key: "arise-jd-gap-analyzer-v1"/.test(keys) && /job-description-gap-analyzer\.js/.test(keys),
      "the storage manifest names the owner"
    );
    const css = read("styles/job-description-gap-analyzer.css");
    ok(
      /prefers-reduced-motion/.test(css) &&
        /@media \(max-width: 620px\)/.test(css) &&
        /\.jdg-overlay/.test(css),
      "the UI handles reduced motion, small screens and the modal"
    );
  }

  console.log(
    "\nJob-Description Gap Analyzer: " +
      passed +
      " assertions passed, " +
      failures.length +
      " failed."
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
