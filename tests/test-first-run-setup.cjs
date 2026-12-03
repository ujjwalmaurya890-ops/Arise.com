/**
 * tests/test-first-run-setup.cjs
 * ---------------------------------------------------------------------------
 * First-Run Setup & Data Import (src/first-run-setup.js).
 *
 * The module must guide a new workspace without silently replacing existing
 * records, and every CSV import must preview, validate, dedupe and merge into
 * the stores the rest of Arise already reads.
 *
 * Run: node tests/test-first-run-setup.cjs
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const source = read("src/first-run-setup.js");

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
function includes(value, part, label) {
  ok(String(value).includes(part), label + " (missing " + JSON.stringify(part) + ")");
}
function excludes(value, part, label) {
  ok(!String(value).includes(part), label + " (unexpected " + JSON.stringify(part) + ")");
}

const NOW = new Date(2026, 10, 10, 9, 0, 0);
const flush = () => new Promise(resolve => setTimeout(resolve, 0));
const tick = ms => new Promise(resolve => setTimeout(resolve, ms));

function basePage(seed, options) {
  seed = seed || {};
  options = options || {};
  const virtual = new VirtualConsole();
  const errors = [];
  virtual.on("jsdomError", error => errors.push(error));
  virtual.on("error", error => errors.push(error));
  const dom = new JSDOM(
    options.dashboard === false
      ? "<!doctype html><html><body><main id='arise-main'><header><h1>Other route</h1></header></main></body></html>"
      : "<!doctype html><html><body><main id='arise-main'><div class='flex-1'><div class='arise-route-state'>" +
          "<div class='space-y-6'><header><h1>Dashboard</h1></header><section id='existing'>Keep me</section></div></div></div></main></body></html>",
    {
      url: "https://arise.test/",
      runScripts: "outside-only",
      pretendToBeVisual: true,
      virtualConsole: virtual
    }
  );
  const w = dom.window;
  Object.keys(seed).forEach(key => {
    try {
      w.localStorage.setItem(key, JSON.stringify(seed[key]));
    } catch {}
  });
  if (options.plannerApi !== false) {
    w.__plannerCalls = [];
    w.ArisePlanner = {
      saveSettings(patch) {
        w.__plannerCalls.push(patch);
        const store = JSON.parse(w.localStorage.getItem("arise-smart-planner-v1") || "{}");
        store.settings = {
          availability: patch.availability,
          sessionMinutes: patch.sessionMinutes,
          startTime: patch.startTime,
          days: 7
        };
        w.localStorage.setItem("arise-smart-planner-v1", JSON.stringify(store));
        return { ok: true, settings: store.settings };
      }
    };
  }
  w.eval(source);
  return { w, d: w.document, S: w.AriseSetup, errors };
}

function profile(overrides) {
  return Object.assign(
    {
      semester: 4,
      program: "B.Tech CSE",
      subjects: [
        { name: "DBMS", code: "CS301", credits: 4, semester: 4, grade: "A" },
        { name: "Operating Systems", code: "CS302", credits: 4, semester: 4, grade: "" }
      ],
      targetCgpa: 8.7,
      dsaDailyTarget: 3,
      weeklyHours: 9,
      targetRole: "Software Engineer Intern",
      placementDate: "2026-12-20",
      availability: { 0: 0, 1: 45, 2: 60, 3: 45, 4: 60, 5: 30, 6: 0 },
      sessionMinutes: 45,
      startTime: "18:30"
    },
    overrides || {}
  );
}

async function main() {
  console.log("1. Fresh state and non-destructive setup application");
  {
    const { w, S } = basePage();
    const initial = S.state();
    equal(initial.status, "new", "a fresh workspace starts in the new state");
    equal(initial.profile.subjects.length, 0, "the default academic baseline has no fake subjects");
    equal(S.shouldAutoOpen(), true, "a genuinely fresh workspace offers guided setup");
    equal(S.hasExistingData(), false, "empty stores are not treated as existing data");

    const saved = S.saveProfile(
      profile({
        semester: 99,
        subjects: [
          { name: "  DBMS  ", code: "CS301", credits: 4, semester: 4 },
          { name: "DBMS", code: "DUP", credits: 3, semester: 4 },
          { name: "", code: "BAD", credits: 4, semester: 4 }
        ],
        targetCgpa: 12,
        dsaDailyTarget: 99,
        weeklyHours: 0,
        placementDate: "2026-02-31",
        availability: { 1: 999 },
        sessionMinutes: 33
      })
    );
    equal(saved.ok, true, "the setup draft saves");
    equal(saved.profile.semester, 12, "semester is bounded");
    equal(saved.profile.subjects.length, 2, "blank and duplicate subject rows are normalized");
    equal(saved.profile.subjects[0].name, "DBMS", "subject names are trimmed");
    equal(saved.profile.targetCgpa, 10, "CGPA target is bounded to 10");
    equal(saved.profile.dsaDailyTarget, 10, "DSA daily target is bounded to 10");
    equal(saved.profile.weeklyHours, 1, "weekly hours are bounded");
    equal(saved.profile.placementDate, "", "impossible placement dates are rejected");
    equal(saved.profile.availability[1], 480, "availability is capped at eight hours");
    equal(saved.profile.sessionMinutes, 45, "unsupported session lengths use the safe default");

    const result = S.apply(profile(), { now: NOW });
    equal(result.ok, true, "setup applies without a real planner present");
    equal(result.applied.subjects, 2, "both subjects are written through the attendance owner");
    const attendance = JSON.parse(w.localStorage.getItem("arise-attendance-tracker-v1"));
    equal(attendance.subjects.length, 2, "attendance receives the setup subjects");
    includes(attendance.subjects[0].id, "frs_sub_", "attendance subject ids are deterministic");
    const cgpa = JSON.parse(w.localStorage.getItem("arise-cgpa-tracker-v1"));
    equal(cgpa.semesters.length, 1, "the matching CGPA semester is created");
    equal(cgpa.semesters[0].name, "Semester 4", "the CGPA semester label is correct");
    equal(cgpa.semesters[0].subjects.length, 2, "CGPA receives the setup subjects");
    equal(cgpa.target.cgpa, 8.7, "the CGPA target is updated");
    equal(cgpa.semesters[0].subjects[0].grade, "A", "subject grades are carried over");
    equal(
      JSON.parse(w.localStorage.getItem("dsaDailyGoal")).target,
      3,
      "the DSA daily target uses its owner store"
    );
    equal(
      JSON.parse(w.localStorage.getItem("arise-la-config-v1")).placementDate,
      "2026-12-20",
      "the placement date uses the shared readiness config"
    );
    const job = JSON.parse(w.localStorage.getItem("arise-jd-gap-analyzer-v1"));
    equal(
      job.settings.targetRole,
      "Software Engineer Intern",
      "the target role reaches the gap analyzer"
    );
    equal(job.settings.weeklyHours, 9, "the weekly focus budget reaches the gap analyzer");
    equal(w.__plannerCalls.length, 1, "setup writes availability through the planner API");
    equal(w.__plannerCalls[0].availability[2], 60, "weekday availability is passed to the planner");
    equal(w.__plannerCalls[0].startTime, "18:30", "the preferred start reaches the planner");
    equal(S.state().status, "complete", "applying setup records completion");
    equal(S.shouldAutoOpen(), false, "completed setup does not reopen automatically");

    const before = {
      attendance: w.localStorage.getItem("arise-attendance-tracker-v1"),
      cgpa: w.localStorage.getItem("arise-cgpa-tracker-v1")
    };
    const again = S.apply(profile(), { now: new Date(NOW.getTime() + 86400000) });
    equal(again.ok, true, "re-applying setup succeeds");
    equal(again.applied.subjects, 0, "existing subjects are not duplicated");
    const attendanceAfter = JSON.parse(w.localStorage.getItem("arise-attendance-tracker-v1"));
    const cgpaAfter = JSON.parse(w.localStorage.getItem("arise-cgpa-tracker-v1"));
    equal(attendanceAfter.subjects.length, 2, "attendance remains at two subjects after re-apply");
    equal(cgpaAfter.semesters[0].subjects.length, 2, "CGPA remains at two subjects after re-apply");
    equal(
      before.attendance === w.localStorage.getItem("arise-attendance-tracker-v1"),
      true,
      "a no-op re-apply does not rewrite attendance"
    );
    w.close();
  }

  console.log("\n2. Existing stores are preserved and blank optional fields do not erase them");
  {
    const { w, S } = basePage(
      {
        "arise-attendance-tracker-v1": {
          version: 1,
          threshold: 80,
          subjects: [
            { id: "keep", name: "Compiler Design", attended: 10, total: 12, threshold: 85 }
          ]
        },
        "arise-cgpa-tracker-v1": {
          version: 2,
          semesters: [
            {
              id: "s5",
              name: "Semester 5",
              subjects: [
                { id: "c1", name: "Compiler Design", credits: 4, grade: "A+", status: "passed" }
              ]
            }
          ],
          target: { cgpa: 9.1, remainingSemesters: 2, creditsPerSemester: 18 }
        },
        dsaDailyGoal: { target: 5 },
        "arise-la-config-v1": {
          schemaVersion: 1,
          weeklyTargets: { DSA: 20 },
          placementDate: "2027-01-15"
        },
        "arise-jd-gap-analyzer-v1": {
          __schemaVersion: 1,
          settings: { targetRole: "Existing Role", weeklyHours: 12 },
          draft: { text: "keep", updatedAt: "" },
          analyses: [],
          currentId: ""
        }
      },
      { plannerApi: false }
    );
    equal(S.hasExistingData(), true, "real academic records are existing data");
    equal(S.shouldAutoOpen(), false, "returning users are not forced through first-run setup");
    const inferred = S.state().profile;
    equal(inferred.semester, 5, "setup infers the current semester from CGPA");
    equal(inferred.targetCgpa, 9.1, "setup infers the existing CGPA target");
    equal(inferred.dsaDailyTarget, 5, "setup infers the existing DSA target");
    equal(inferred.targetRole, "Existing Role", "setup infers the existing target role");
    equal(inferred.weeklyHours, 12, "setup infers the existing weekly budget");
    equal(inferred.placementDate, "2027-01-15", "setup infers the existing placement date");
    includes(
      JSON.stringify(inferred.subjects),
      "Compiler Design",
      "setup infers existing subjects"
    );

    const result = S.apply(
      {
        semester: 5,
        subjects: [{ name: "New Subject", code: "N1", credits: 3, semester: 5 }],
        targetCgpa: 9.1,
        dsaDailyTarget: 5,
        targetRole: "",
        weeklyHours: 12,
        placementDate: "",
        availability: inferred.availability
      },
      { now: NOW }
    );
    equal(result.ok, true, "setup applies to existing stores");
    const attendance = JSON.parse(w.localStorage.getItem("arise-attendance-tracker-v1"));
    equal(attendance.threshold, 80, "the existing attendance threshold is preserved");
    equal(attendance.subjects.length, 2, "the existing attendance subject is retained");
    equal(attendance.subjects[0].id, "keep", "existing attendance records are untouched");
    const cgpa = JSON.parse(w.localStorage.getItem("arise-cgpa-tracker-v1"));
    equal(cgpa.semesters.length, 1, "the existing CGPA semester is reused");
    equal(
      cgpa.semesters[0].subjects.length,
      2,
      "the new subject is merged into the existing semester"
    );
    equal(cgpa.semesters[0].subjects[0].grade, "A+", "the existing CGPA subject is untouched");
    const la = JSON.parse(w.localStorage.getItem("arise-la-config-v1"));
    equal(
      la.placementDate,
      "2027-01-15",
      "a blank setup date preserves the existing placement date"
    );
    equal(la.weeklyTargets.DSA, 20, "unrelated readiness config fields are preserved");
    const job = JSON.parse(w.localStorage.getItem("arise-jd-gap-analyzer-v1"));
    equal(
      job.settings.targetRole,
      "Existing Role",
      "a blank setup role preserves the existing role"
    );
    equal(job.draft.text, "keep", "unrelated job-gap state is preserved");
    w.close();
  }

  console.log("\n3. CSV parsing and subject imports");
  {
    const { w, S } = basePage();
    const parsed = S.parseCSV('\ufeffname,notes,value\r\n"DBMS, Intro","He said ""hi""",4\r\n');
    equal(parsed.ok, true, "quoted CSV with CRLF and a BOM parses");
    equal(parsed.rows[0].name, "DBMS, Intro", "quoted commas stay in one field");
    equal(parsed.rows[0].notes, 'He said "hi"', "escaped quotes are decoded");
    equal(S.parseCSV("").ok, false, "empty CSV is rejected");
    equal(S.parseCSV('name,notes\n"unclosed,value').ok, false, "unclosed quotes are rejected");
    const manyColumns = Array.from({ length: 31 }, (_, i) => "c" + i).join(",") + "\n1";
    equal(S.parseCSV(manyColumns).ok, false, "excess columns are rejected");

    const csv = [
      "name,code,credits,semester,attended,total,grade,threshold",
      '"DBMS","CS301",4,4,20,24,"A",80',
      '"Operating Systems","CS302",4,4,18,20,"",75',
      '"Too Many","BAD",4,4,25,20,"",75',
      '"Bad Threshold","BAD2",4,4,1,2,"",0'
    ].join("\n");
    const preview = S.previewCSV("subjects", csv);
    equal(preview.ok, true, "subject preview finds valid rows");
    equal(preview.validCount, 2, "invalid subject rows are excluded");
    equal(preview.errors.length, 2, "invalid subject rows are explained");
    includes(preview.errors[0].message, "exceed", "attendance greater than total is rejected");
    const result = S.importCSV("subjects", csv, { now: NOW });
    equal(result.ok, true, "subject import succeeds");
    equal(result.added, 2, "two subjects are added");
    equal(result.invalidRows, 2, "the import reports invalid rows");
    const attendance = JSON.parse(w.localStorage.getItem("arise-attendance-tracker-v1"));
    const cgpa = JSON.parse(w.localStorage.getItem("arise-cgpa-tracker-v1"));
    equal(attendance.subjects.length, 2, "attendance contains the valid CSV rows only");
    equal(attendance.subjects[0].attended, 20, "attendance counts are imported");
    equal(attendance.subjects[0].threshold, 80, "a per-subject threshold is imported");
    equal(cgpa.semesters.length, 1, "one semester is created for the rows");
    equal(cgpa.semesters[0].subjects.length, 2, "CGPA contains the valid CSV rows only");
    equal(cgpa.semesters[0].subjects[0].name, "DBMS", "CGPA subject names match the CSV");

    const again = S.importCSV("subjects", csv, { now: NOW });
    equal(again.ok, true, "re-importing the same CSV is safe");
    equal(again.added, 0, "re-import adds no subjects");
    equal(again.skipped, 2, "valid rows already covered by both stores are skipped");
    equal(
      JSON.parse(w.localStorage.getItem("arise-attendance-tracker-v1")).subjects.length,
      2,
      "re-import does not duplicate attendance subjects"
    );
    const summary = S.importHistory()[0];
    equal(summary.type, "subjects", "the import summary records the type");
    equal(summary.added, 0, "the latest import summary reflects the duplicate-only result");

    const headerError = S.previewCSV("subjects", "code,credits\nCS1,4\n");
    equal(headerError.ok, false, "missing required columns fail the preview");
    includes(headerError.error, "name", "the required-column error names the missing field");
    w.close();
  }

  console.log("\n4. DSA CSV validation and duplicate-safe merges");
  {
    const { w, S } = basePage({
      dsaQuestions: [
        {
          id: "existing",
          title: "Two Sum",
          topic: "Arrays",
          difficulty: "Easy",
          platform: "LeetCode",
          link: "https://leetcode.com/problems/two-sum/",
          solved: true,
          status: "solved",
          dateSolved: "2026-10-01"
        },
        {
          id: "legacy",
          title: "Legacy Problem",
          topic: "Trees",
          difficulty: "Medium",
          solved: false
        }
      ],
      projects: [{ id: "p", title: "Keep me", techStack: ["Rust"] }]
    });
    let dsaNotification = null;
    w.addEventListener("storage", event => {
      if (event.key === "dsaQuestions") dsaNotification = JSON.parse(event.newValue);
    });
    const csv = [
      "title,topic,difficulty,link,solved,dateSolved,platform,notes",
      '"Two Sum","Arrays","Easy","https://leetcode.com/problems/two-sum/",yes,2026-11-01,"LeetCode","duplicate by url"',
      '"Two Sum","Hash Map","Medium","",no,,"LeetCode","duplicate by title"',
      '"Valid Problem","Graphs","Hard","",yes,2026-11-02,"LeetCode","Use union find"',
      '"Bad Difficulty","DP","Impossible","",no,,"LeetCode",""',
      '"Bad Link","DP","Medium","javascript:alert(1)",no,,"LeetCode",""',
      '"Bad Date","DP","Medium","",yes,31/02/2026,"LeetCode",""'
    ].join("\n");
    const preview = S.previewCSV("dsa", csv);
    equal(preview.validCount, 1, "only the new valid DSA row is importable");
    equal(
      preview.duplicates,
      2,
      "same-title and same-URL rows are caught against the existing bank"
    );
    equal(preview.errors.length, 3, "invalid difficulty, URL and date are reported");
    const result = S.importCSV("dsa", csv, { now: NOW });
    equal(result.ok, true, "DSA import succeeds for valid rows");
    equal(result.added, 1, "only one DSA row is added");
    const questions = JSON.parse(w.localStorage.getItem("dsaQuestions"));
    equal(questions.length, 3, "existing DSA records are preserved");
    equal(questions[0].id, "existing", "the existing record order is untouched");
    equal(questions[2].title, "Valid Problem", "the valid problem is appended");
    equal(questions[2].solved, true, "a solved flag is derived from the CSV");
    equal(questions[2].status, "solved", "the DSA status matches the solved flag");
    equal(questions[2].notes, "Use union find", "notes are imported");
    equal(questions[2].attempts, 1, "solved imported problems carry one attempt");
    equal(questions[2].revision, false, "import does not mark a problem for revision");
    ok(!!dsaNotification, "the DSA import notifies live tracker listeners");
    equal(dsaNotification.length, 3, "the live notification carries the merged bank");
    w.close();
  }

  console.log("\n5. Project CSV merges with the existing project-board shape");
  {
    const { w, S } = basePage({
      projects: [
        {
          id: "existing",
          title: "Existing Project",
          techStack: ["Go"],
          githubLink: "https://github.com/me/existing"
        }
      ],
      dsaQuestions: [{ id: "d", title: "Existing DSA", topic: "Arrays", solved: false }]
    });
    let projectNotification = null;
    w.addEventListener("storage", event => {
      if (event.key === "projects") projectNotification = JSON.parse(event.newValue);
    });
    const csv = [
      "title,description,techStack,category,progress,githubLink,demoLink,deadline",
      '"Existing Project","Duplicate title","Rust","Web",100,"","",',
      '"URL Duplicate","Duplicate URL","Rust","Web",100,"https://github.com/me/existing","",',
      '"Arise","Local-first workspace","React;Node.js;CSS","Web",80,"https://github.com/me/arise","https://arise.example.com","2026-12-01"',
      '"Bad Progress","Too high","React","Web",101,"","",',
      '"Unsafe URL","Bad","React","Web",10,"javascript:alert(1)","",'
    ].join("\n");
    const preview = S.previewCSV("projects", csv);
    equal(preview.validCount, 1, "only the new valid project is importable");
    equal(preview.duplicates, 2, "project duplicates are caught by title and GitHub URL");
    equal(preview.errors.length, 2, "invalid progress and unsafe URLs are rejected");
    const result = S.importCSV("projects", csv, { now: NOW });
    equal(result.ok, true, "project import succeeds");
    equal(result.added, 1, "one project is added");
    const projects = JSON.parse(w.localStorage.getItem("projects"));
    equal(projects.length, 2, "the existing project is preserved");
    const imported = projects[1];
    equal(imported.title, "Arise", "the project title is imported");
    equal(
      imported.techStack.join("|"),
      "React|Node.js|CSS",
      "semicolon-separated tech stacks are parsed"
    );
    equal(imported.progress, 80, "progress is imported");
    equal(imported.deadline, "2026-12-01", "the deadline is validated");
    equal(imported.archived, false, "imported projects are active");
    equal(imported.features.length, 0, "the project-board feature list starts empty");
    equal(imported.bugs.length, 0, "the project-board bug list starts empty");
    ok(
      imported.interviewAnswers && typeof imported.interviewAnswers === "object",
      "interview prep state exists"
    );
    ok(
      imported.collegeSubmission && typeof imported.collegeSubmission === "object",
      "college submission state exists"
    );
    includes(imported.createdAt, "2026-11-10", "the import timestamp is deterministic");
    ok(!!projectNotification, "the project import notifies live board listeners");
    equal(projectNotification.length, 2, "the live notification carries the merged board");
    w.close();
  }

  console.log("\n6. Imports refuse corrupt or unexpected source stores");
  {
    const { w, S } = basePage();
    w.localStorage.setItem("dsaQuestions", "{not-json");
    const result = S.importCSV("dsa", "title,difficulty\nValid,Easy", { now: NOW });
    equal(result.ok, false, "a corrupt DSA store stops the import");
    includes(result.error, "unreadable", "the corruption is reported");
    equal(
      w.localStorage.getItem("dsaQuestions"),
      "{not-json",
      "the corrupt source is not overwritten"
    );
    w.localStorage.setItem("dsaQuestions", JSON.stringify({ unexpected: true }));
    const shape = S.importCSV("dsa", "title,difficulty\nValid,Easy", { now: NOW });
    equal(shape.ok, false, "an unexpected source shape stops the import");
    includes(shape.error, "not a list", "the shape problem is reported");
    const noRows = S.importCSV("projects", "title,progress\nBad,200", { now: NOW });
    equal(noRows.ok, false, "a file with only invalid rows does not write");
    equal(w.localStorage.getItem("projects"), null, "the project store is untouched");
    const badType = S.importCSV("secrets", "title\nx", { now: NOW });
    equal(badType.ok, false, "unknown import types are rejected");

    w.localStorage.setItem("arise-cgpa-tracker-v1", "{bad-cgpa");
    const attendanceBad = S.importCSV("subjects", "name\nNew", { now: NOW });
    equal(attendanceBad.ok, false, "a corrupt CGPA store blocks subject imports");
    w.close();
  }

  console.log("\n7. UI, accessibility, escaping and first-run behavior");
  {
    const { w, d, S, errors } = basePage({
      "arise-attendance-tracker-v1": {
        version: 1,
        threshold: 75,
        subjects: [
          {
            id: "xss",
            name: "<img src=x onerror=alert(1)>",
            attended: 1,
            total: 2,
            threshold: null
          }
        ]
      }
    });
    S.unmount();
    S.mount();
    const launcher = d.getElementById("frs-launcher");
    ok(!!launcher, "the dashboard launcher mounts");
    includes(launcher.textContent, "First-Run Setup", "the launcher is labeled");
    includes(launcher.textContent, "1 setup subject", "the launcher reflects inferred subjects");
    excludes(launcher.innerHTML, "<img src=x", "subject names are escaped in the launcher");
    equal(S.open("import"), true, "the import tab opens");
    const overlay = d.querySelector("[data-frs-overlay]");
    ok(!!overlay, "the setup dialog opens");
    equal(
      overlay.querySelector('[role="dialog"]').getAttribute("aria-modal"),
      "true",
      "the dialog is modal"
    );
    ok(d.body.style.overflow === "hidden", "opening locks page scrolling");
    ok(d.activeElement.hasAttribute("data-frs-close"), "focus moves to the close control");
    includes(
      overlay.textContent,
      "never clear a tracker",
      "the import copy explains the safety model"
    );
    includes(overlay.textContent, "Column", "the import exposes expected columns");
    const tabs = Array.from(overlay.querySelectorAll("[data-frs-tab]"));
    equal(tabs.length, 4, "all setup steps are present");
    equal(tabs[3].getAttribute("aria-selected"), "true", "the requested import tab is active");

    const textarea = overlay.querySelector("[data-frs-csv]");
    textarea.value = "name,credits\nNew Subject,3";
    textarea.dispatchEvent(new w.Event("input", { bubbles: true }));
    overlay.querySelector("[data-frs-preview]").click();
    const preview = overlay.querySelector(".frs-preview");
    ok(!!preview, "the preview renders");
    includes(preview.textContent, "1 valid row", "the preview reports valid rows");
    const importButton = overlay.querySelector("[data-frs-import]");
    equal(importButton.disabled, false, "a valid preview enables import");
    importButton.click();
    includes(overlay.textContent, "Imported 1 row", "the import success is announced");
    includes(overlay.textContent, "Recent imports", "import history is visible");
    equal(
      JSON.parse(w.localStorage.getItem("arise-attendance-tracker-v1")).subjects.some(
        subject => subject.name === "New Subject"
      ),
      true,
      "the UI import wrote through the existing attendance store"
    );

    overlay.querySelector("[data-frs-import-type='dsa']").click();
    includes(overlay.textContent, "DSA problem bank", "import types switch safely");
    includes(overlay.textContent, "title, topic, difficulty", "the DSA column guidance updates");

    d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    equal(d.querySelector("[data-frs-overlay]"), null, "Escape closes the dialog");
    ok(d.body.style.overflow !== "hidden", "closing restores scrolling");
    S.unmount();
    equal(d.getElementById("frs-launcher"), null, "unmount removes the launcher");
    equal(errors.length, 0, "no browser errors are raised");
    w.close();
  }

  console.log("\n8. First-run guidance and skip state");
  {
    const { w, d, S } = basePage();
    await tick(900);
    equal(S.shouldAutoOpen(), true, "a fresh workspace is eligible for first-run guidance");
    ok(!d.querySelector("[data-frs-overlay]"), "guidance does not block dashboard navigation");
    const launcher = d.getElementById("frs-launcher");
    ok(!!launcher, "the first-run launcher is visible on a fresh dashboard");
    launcher.querySelector("[data-frs-open]").click();
    ok(!!d.querySelector("[data-frs-overlay]"), "the launcher opens guided setup explicitly");
    d.querySelector("[data-frs-close]").click();
    equal(S.state().status, "skipped", "closing the first-run dialog records a skippable state");
    equal(S.shouldAutoOpen(), false, "a skipped setup is no longer presented as new");
    S.open();
    const form = d.querySelector("#frs-setup-form");
    ok(!!form, "the setup form is available after skipping");
    form.querySelector('[name="semester"]').value = "2";
    form.querySelector('[name="subjects"]').value = "Maths | MA101 | 4 | 2";
    form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
    equal(S.state().status, "complete", "submitting the setup form completes setup");
    const attendance = JSON.parse(w.localStorage.getItem("arise-attendance-tracker-v1"));
    equal(attendance.subjects[0].name, "Maths", "the form writes through the attendance store");
    S.close();
    w.close();
  }

  console.log("\n9. Registration and source boundaries");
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
    const index = manifest.scripts.indexOf("./src/first-run-setup.js");
    const chunk = Object.keys(manifest.chunkFiles).find(name =>
      manifest.chunkFiles[name].includes("./src/first-run-setup.js")
    );
    ok(index !== -1, "the module is in the ordered widget manifest");
    ok(
      index > manifest.scripts.indexOf("./src/mock-interview-loop.js"),
      "the module loads after the previous enhancement"
    );
    ok(!!chunk, "the module belongs to a built chunk");
    includes(html, 'href="./styles/first-run-setup.css"', "the stylesheet is linked");
    ok(
      sw.includes("./src/first-run-setup.js") && sw.includes("./styles/first-run-setup.css"),
      "the module and stylesheet are in the offline shell"
    );
    equal(new Set(sw).size, sw.length, "the offline shell has no duplicate assets");
    ok(schema.isLocalKey("arise-first-run-setup-v1"), "the owned store is cloud-sync allowlisted");
    ok(
      /key: "arise-first-run-setup-v1"/.test(keys) &&
        /owner: "src\/first-run-setup\.js"/.test(keys),
      "the storage manifest names the module as owner"
    );
    const css = read("styles/first-run-setup.css");
    ok(
      /prefers-reduced-motion/.test(css) && /@media \(max-width: 720px\)/.test(css),
      "the UI supports reduced motion and small screens"
    );
    ok(
      !/localStorage\.removeItem\(\s*["']dsaQuestions["']/.test(source) &&
        !/localStorage\.removeItem\(\s*["']projects["']/.test(source),
      "the module never clears source trackers"
    );
    ok(
      !/localStorage\.setItem\(\s*["']dsaQuestions["']/.test(source) &&
        !/localStorage\.setItem\(\s*["']projects["']/.test(source),
      "source writes go through the merge helpers"
    );
  }

  console.log("\n" + passed + " assertions passed, " + failures.length + " failed.");
  if (failures.length) {
    console.error(failures.map(failure => "  - " + failure).join("\n"));
    process.exitCode = 1;
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
