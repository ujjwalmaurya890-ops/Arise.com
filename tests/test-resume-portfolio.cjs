/**
 * tests/test-resume-portfolio.cjs
 * ---------------------------------------------------------------------------
 * Resume & Portfolio Generator (src/resume-portfolio.js).
 *
 * The generator must compose the records Arise already owns instead of
 * becoming a second profile database. Exports must be real, printable
 * documents; sharing must never claim a public URL that does not exist.
 *
 * Run: node tests/test-resume-portfolio.cjs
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
    title: "Portfolio Site",
    description: "Personal portfolio with a blog",
    category: "Frontend",
    techStack: ["JavaScript", "CSS"],
    features: [
      { text: "Blog", done: true },
      { text: "CMS", done: false }
    ],
    progress: 50,
    githubLink: "https://github.com/asha/portfolio",
    demoLink: "https://asha.dev",
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "p2",
    title: "Arise <script>alert(1)</script>",
    description: "A student workspace",
    techStack: ["JavaScript", "Firebase", "Node.js"],
    features: [{ text: "Sync", done: true }],
    progress: 100,
    githubLink: "javascript:alert(1)",
    demoLink: "https://arise.example",
    resumeBulletText: "Built <b>Arise</b> & shipped it",
    isPrimaryPitch: true,
    isTeamProject: true,
    myContribution: "Owned the sync engine",
    createdAt: "2026-02-01T00:00:00.000Z"
  },
  {
    id: "p3",
    title: "Archived secret",
    description: "must not appear",
    archived: true,
    techStack: ["COBOL"],
    progress: 100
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
      name: "Python",
      status: "current",
      proficiency: "intermediate",
      category: "languages",
      year: 2026
    },
    {
      name: "javascript",
      status: "current",
      proficiency: "beginner",
      category: "languages",
      year: 2024
    },
    { name: "Rust", status: "goal", proficiency: "beginner", category: "languages", year: 2027 }
  ]
};

const PLACEMENT = {
  version: 1,
  applications: [{ company: "SECRET_APPLICATION", role: "must not appear" }],
  internships: [
    {
      company: "Acme Labs",
      role: "SDE Intern",
      status: "Completed",
      startDate: "2025-05-01",
      endDate: "2025-07-31",
      location: "Jaipur",
      workMode: "Hybrid",
      responsibilities: "Built internal APIs\nWrote integration tests",
      skills: "Node.js, SQL"
    },
    {
      company: "Current Co",
      role: "Platform Intern",
      status: "Current",
      startDate: "2026-06-01",
      responsibilities: "- Ship features\n- Review pull requests",
      skills: "React; TypeScript"
    }
  ]
};

const CERTIFICATES = {
  version: 1,
  certificates: [
    {
      title: "AWS Cloud Practitioner",
      issuer: "Amazon",
      issueDate: "2026-01-15",
      verificationStatus: "verified",
      includeInPortfolio: true,
      pinned: true,
      credentialUrl: "https://example.com/credential"
    },
    {
      title: "Expired cert",
      issuer: "Old",
      issueDate: "2020-01-01",
      expiryDate: "2021-01-01",
      includeInPortfolio: true
    },
    {
      title: "Invalid cert",
      issuer: "Bad",
      verificationStatus: "invalid",
      includeInPortfolio: true
    },
    {
      title: "Private cert",
      issuer: "Hidden",
      includeInPortfolio: false
    }
  ]
};

const CGPA = {
  gradeScale: [
    { name: "A", point: 9 },
    { name: "B", point: 8 }
  ],
  backlogPassGrade: { enabled: false },
  semesters: [
    {
      subjects: [
        { credits: 4, grade: "A", status: "completed" },
        { credits: 3, grade: "B", status: "completed" }
      ]
    }
  ]
};

const SOCIAL = {
  __schemaVersion: 1,
  values: {
    github: "octocat",
    linkedin: "asha-verma",
    portfolio: "https://asha.example",
    leetcode: "asha_codes",
    codechef: "asha_cc",
    gfg: "asha_gfg",
    hackerrank: "asha_hr"
  },
  custom: [
    { name: "Blog", url: "https://blog.example" },
    { name: "Bad", url: "javascript:alert(1)" }
  ]
};

const APP_SETTINGS = { userName: "Asha <script>" };

function seedDefaults() {
  return {
    projects: PROJECTS,
    "arise-skills-timeline-v1": SKILLS,
    arise_placement_tracker_v1: PLACEMENT,
    arise_certificates_v1: CERTIFICATES,
    "arise-cgpa-tracker-v1": CGPA,
    "arise-social-media-v1": SOCIAL,
    appSettings: APP_SETTINGS,
    dsaQuestions: [
      { id: "q1", solved: true, topic: "Graphs", difficulty: "Hard" },
      { id: "q2", solved: true, topic: "Graphs", difficulty: "Medium" },
      { id: "q3", solved: true, topic: "Trees", difficulty: "Medium" },
      { id: "q4", solved: false, topic: "DP", difficulty: "Hard" }
    ],
    devTasks: [
      { id: "d1", completed: true },
      { id: "d2", completed: true },
      { id: "d3", completed: false }
    ],
    notes: [{ id: "n1", content: "SECRET_NOTE" }],
    expenses: [{ id: "x1", note: "SECRET_EXPENSE" }],
    "arise-resume-portfolio-v1": {
      __schemaVersion: 1,
      settings: {
        name: "Asha Verma",
        headline: "Computer Science undergraduate",
        email: "asha@example.com",
        phone: "+91 90000 00000",
        location: "Jaipur",
        website: "https://asha.example",
        institution: "MNIT Jaipur",
        degree: "B.Tech CSE",
        graduationYear: "2027",
        summary: "",
        includePortfolio: false,
        showEmail: true,
        showPhone: true,
        showLocation: true,
        showLinks: true,
        includeEducation: true,
        includeExperience: true,
        includeCertifications: true
      }
    }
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
  for (const [key, value] of Object.entries(storage || seedDefaults())) {
    w.localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  }
  w.eval(read("src/resume-portfolio.js"));
  return w;
}

function sourceSnapshot(w) {
  const out = {};
  for (const key of [
    "projects",
    "arise-skills-timeline-v1",
    "arise_placement_tracker_v1",
    "arise_certificates_v1",
    "arise-cgpa-tracker-v1",
    "arise-social-media-v1",
    "appSettings",
    "dsaQuestions",
    "devTasks",
    "notes",
    "expenses"
  ]) {
    out[key] = w.localStorage.getItem(key);
  }
  return out;
}

async function main() {
  /* ------------------------------------------------- 1: real-data model -- */
  console.log("\n1. The resume is composed from existing Arise owners");
  {
    const w = boot();
    const P = w.AriseResumePortfolio;
    ok(!!P, "the public API is installed");
    ok(P.storageKey === "arise-resume-portfolio-v1", "the owned store key is exposed");

    const before = sourceSnapshot(w);
    const model = P.snapshot({ now: NOW });
    const after = sourceSnapshot(w);
    ok(
      JSON.stringify(before) === JSON.stringify(after),
      "building a snapshot writes nothing to any source store"
    );
    ok(model.hasData === true, "real evidence makes the document available");
    ok(model.profile.name === "Asha Verma", "saved identity overrides the app default");
    ok(model.projects.length === 2, "archived projects are excluded");
    ok(
      model.projects[0].id === "p2" && model.projects[0].isPrimaryPitch,
      "the primary pitch ranks first"
    );
    ok(
      model.projects[1].bullet.indexOf("Developing Portfolio Site") === 0 &&
        /completed 1 of 2 planned features/.test(model.projects[1].bullet) &&
        /deployed live/.test(model.projects[1].bullet),
      "an unsaved project bullet is composed from real project fields"
    );
    ok(
      model.projects[0].github === "",
      "a javascript: project URL is rejected rather than emitted"
    );
    ok(
      model.skills.some(s => s.name === "JavaScript") &&
        model.skills.some(s => s.name === "Python") &&
        !model.skills.some(s => s.name === "Rust") &&
        model.skills.filter(s => s.name.toLowerCase() === "javascript").length === 1,
      "goals are excluded and skills are deduplicated case-insensitively"
    );
    ok(
      model.learningGoals.length === 1 && model.learningGoals[0] === "Rust",
      "learning goals are kept separate from claimed skills"
    );
    ok(
      model.experience[0].company === "Current Co" && model.experience[0].current,
      "current internships sort first"
    );
    ok(
      model.experience[1].responsibilities.join("|") ===
        "Built internal APIs|Wrote integration tests",
      "responsibilities come from the saved internship textarea"
    );
    ok(
      model.certificates.length === 1 &&
        model.certificates[0].title === "AWS Cloud Practitioner" &&
        model.certificates[0].verified,
      "expired, invalid and portfolio-excluded certificates are omitted"
    );
    ok(model.education.cgpa === 8.57, "CGPA is recalculated from the CGPA store");
    ok(
      model.evidence.dsaSolved === 3 &&
        model.evidence.dsaMedium === 2 &&
        model.evidence.dsaHard === 1 &&
        model.evidence.devCompleted === 2,
      "DSA and development evidence counts real completed records"
    );
    ok(
      model.links.some(l => l.url === "https://github.com/octocat") &&
        model.links.some(l => l.url === "https://www.linkedin.com/in/asha-verma") &&
        model.links.some(l => l.url === "https://blog.example/") &&
        model.links.some(l => l.url === "https://www.codechef.com/users/asha_cc") &&
        model.links.some(l => l.url === "https://www.geeksforgeeks.org/user/asha_gfg") &&
        model.links.some(l => l.url === "https://www.hackerrank.com/profile/asha_hr") &&
        !model.links.some(l => /javascript:/.test(l.url)),
      "social links are built from saved usernames and validated custom URLs"
    );
    ok(
      model.summary.indexOf("2 documented projects") !== -1 &&
        /3 solved DSA problems/.test(model.summary),
      "the generated summary cites evidence counts"
    );
    w.close();
  }

  /* ------------------------------------------------------- 2: settings -- */
  console.log("\n2. Settings are private, bounded and resilient");
  {
    const w = boot();
    const P = w.AriseResumePortfolio;
    const saved = P.saveSettings({
      name: "  Asha  ",
      headline: "x".repeat(500),
      includePortfolio: true,
      showPhone: false
    });
    ok(saved.ok, "settings save successfully");
    ok(saved.settings.name === "Asha", "text is trimmed");
    ok(saved.settings.headline.length === 110, "text is bounded");
    ok(
      saved.settings.includePortfolio === true && saved.settings.showPhone === false,
      "section and contact switches persist"
    );
    const raw = JSON.parse(w.localStorage.getItem(P.storageKey));
    ok(raw.__schemaVersion === 1 && !!raw.updatedAt, "the owned store is versioned");
    ok(P.settings().includeEducation === true, "unset switches keep their defaults");

    const corrupt = boot({ ...seedDefaults(), "arise-resume-portfolio-v1": "{bad json" });
    ok(
      corrupt.AriseResumePortfolio.settings().name === "",
      "corrupt owned storage falls back to safe defaults"
    );
    corrupt.close();

    const custom = P.saveSettings({ summary: "My own summary." });
    ok(custom.ok, "a custom summary saves");
    ok(
      P.snapshot({ now: NOW }).summary === "My own summary.",
      "the custom summary replaces generated text"
    );
    w.close();
  }

  /* ------------------------------------------------- 3: documents/text -- */
  console.log("\n3. Resume output is one page, printable and escaped");
  {
    const w = boot();
    const P = w.AriseResumePortfolio;
    const text = P.resumeText({ now: NOW });
    ok(
      /Asha Verma/.test(text) && /MNIT Jaipur/.test(text),
      "plain text has identity and education"
    );
    ok(/CGPA: 8\.57 \/ 10/.test(text), "plain text includes calculated CGPA");
    ok(
      /Current Co/.test(text) && /AWS Cloud Practitioner/.test(text),
      "experience and certificates appear"
    );
    ok(
      !/SECRET_NOTE/.test(text) &&
        !/SECRET_EXPENSE/.test(text) &&
        !/SECRET_APPLICATION/.test(text) &&
        !/Archived secret/.test(text),
      "notes, expenses, applications and archived projects are never exported"
    );

    const doc = P.resumeDocument({ now: NOW });
    ok(/@page\{size:A4/.test(doc), "the print document defines an A4 page");
    ok(
      /Arise &lt;script&gt;alert\(1\)&lt;\/script&gt;/.test(doc),
      "project titles are HTML escaped"
    );
    ok(!/<script>alert\(1\)<\/script>/.test(doc), "no executable script reaches the document");
    ok(/Built &lt;b&gt;Arise&lt;\/b&gt; &amp; shipped it/.test(doc), "saved bullets are escaped");
    ok(!/javascript:alert/.test(doc), "unsafe URLs are not emitted as links");
    ok(/rel="noopener noreferrer"/.test(doc), "external links are isolated");
    ok(/rpg-doc-resume/.test(doc), "the resume uses the one-page document layout");
    w.close();
  }

  /* ---------------------------------------------------- 4: portfolio -- */
  console.log("\n4. The portfolio is optional, read-only and self-contained");
  {
    const w = boot();
    const P = w.AriseResumePortfolio;
    ok(P.portfolioDocument({ now: NOW }) === "", "no portfolio exists until it is enabled");
    const off = P.downloadPortfolio({ now: NOW });
    ok(!off.ok && /Turn on/.test(off.error), "download explains that the portfolio is off");

    P.saveSettings({ includePortfolio: true });
    const html = P.portfolioHtml({ now: NOW });
    const doc = P.portfolioDocument({ now: NOW });
    ok(/rpg-doc-portfolio/.test(html), "the read-only portfolio renders");
    ok(
      /Content-Security-Policy/.test(doc) && /script-src 'none'/.test(doc),
      "the standalone file blocks scripts"
    );
    ok(!/<script/i.test(doc), "the portfolio contains no scripts");
    ok(/Arise &lt;script&gt;/.test(doc), "portfolio content is escaped too");
    ok(/Read-only portfolio generated from Arise/.test(doc), "the footer states provenance");
    ok(
      /Currently exploring/.test(doc) && /Rust/.test(doc),
      "learning goals are labelled as exploring"
    );
    w.close();
  }

  /* ------------------------------------------------ 5: export and share -- */
  console.log("\n5. Download, print and share produce real hand-offs");
  {
    const w = boot();
    const P = w.AriseResumePortfolio;
    P.saveSettings({ includePortfolio: true });

    let blob = null;
    let clicked = null;
    w.URL.createObjectURL = value => {
      blob = value;
      return "blob:arise-test";
    };
    w.URL.revokeObjectURL = () => {};
    const originalClick = w.HTMLAnchorElement.prototype.click;
    w.HTMLAnchorElement.prototype.click = function () {
      clicked = { filename: this.download, href: this.href };
    };
    const downloaded = P.downloadPortfolio({ now: NOW });
    ok(
      downloaded.ok && downloaded.filename === "asha-verma-portfolio.html",
      "portfolio downloads with a safe filename"
    );
    ok(clicked && clicked.filename === downloaded.filename, "a real download link is activated");
    const fileText = await new Promise(resolve => {
      const reader = new w.FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(blob);
    });
    ok(
      /rpg-doc-portfolio/.test(fileText) && /Asha Verma/.test(fileText),
      "the downloaded file is the standalone portfolio"
    );
    w.HTMLAnchorElement.prototype.click = originalClick;

    const printed = P.printResume({ now: NOW });
    const frame = w.document.querySelector('iframe[title="Printable resume"]');
    ok(printed.ok, "the print hand-off starts");
    ok(
      !!frame && /rpg-doc-resume/.test(frame.srcdoc),
      "a hidden printable resume document is prepared"
    );

    let shared = null;
    Object.defineProperty(w.navigator, "share", {
      configurable: true,
      value: async data => {
        shared = data;
      }
    });
    const shareResult = await P.share({ now: NOW });
    ok(shareResult.ok && shareResult.method === "share", "native sharing is used when available");
    ok(
      shared && /Asha Verma/.test(shared.text) && shared.url === "https://asha.example/",
      "share data includes the resume and only a user-supplied public URL"
    );

    let copied = "";
    Object.defineProperty(w.navigator, "share", { configurable: true, value: undefined });
    Object.defineProperty(w.navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async text => {
          copied = text;
        }
      }
    });
    const copyResult = await P.share({ now: NOW });
    ok(copyResult.ok && copyResult.method === "clipboard", "sharing falls back to the clipboard");
    ok(/Asha Verma/.test(copied), "the clipboard receives the real resume text");
    w.close();
  }

  /* ------------------------------------------------------------ 6: UI -- */
  console.log("\n6. The dashboard launcher opens an accessible builder");
  {
    const w = boot();
    const P = w.AriseResumePortfolio;
    const launcher = w.document.getElementById("rpg-launcher");
    ok(!!launcher, "a compact launcher joins the dashboard");
    ok(
      !!launcher.querySelector("[data-rpg-open]") &&
        /2 projects/.test(launcher.textContent) &&
        /CGPA 8\.57/.test(launcher.textContent),
      "the launcher summarizes real evidence"
    );
    ok(
      !launcher.querySelector("[data-rpg-quick-print]").disabled,
      "quick print is enabled when evidence exists"
    );

    const opened = P.open();
    const dialog = w.document.querySelector('[role="dialog"]');
    ok(opened && !!dialog, "the builder opens in a modal dialog");
    ok(dialog.getAttribute("aria-modal") === "true", "the dialog is announced as modal");
    ok(
      !!w.document.getElementById("arise-resume-root") &&
        !!w.document.querySelector(".rpg-doc-resume") &&
        w.document.querySelectorAll('[role="tab"]').length === 2,
      "the full resume builder renders inside the dialog"
    );
    ok(w.document.body.style.overflow === "hidden", "background scrolling is locked");

    const form = w.document.getElementById("rpg-settings");
    form.querySelector('[name="name"]').value = "Asha V.";
    form.querySelector('[name="includePortfolio"]').checked = true;
    form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
    ok(P.settings().name === "Asha V.", "the settings form updates the owned store");
    ok(P.settings().includePortfolio === true, "the portfolio switch persists from the form");

    const portfolioTab = w.document.querySelector('[data-rpg-view="portfolio"]');
    portfolioTab.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    ok(
      portfolioTab.getAttribute("aria-selected") === "true" &&
        !!w.document.querySelector(".rpg-doc-portfolio"),
      "the portfolio tab previews the read-only document"
    );

    const close = w.document.querySelector("[data-rpg-close]");
    close.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    ok(!w.document.querySelector("[data-rpg-overlay]"), "the close control removes the dialog");
    ok(w.document.body.style.overflow !== "hidden", "closing restores page scrolling");
    ok(!!w.document.getElementById("rpg-launcher"), "the launcher survives the dialog");

    P.open();
    const overlay = w.document.querySelector("[data-rpg-overlay]");
    overlay.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    ok(!w.document.querySelector("[data-rpg-overlay]"), "Escape closes the dialog");
    ok(P.mount() === true, "mount() remains callable after the dialog closes");
    w.close();

    const other = boot(undefined, DASHBOARD.replace("Dashboard", "Expenses"));
    ok(!other.document.getElementById("rpg-launcher"), "no launcher appears on unrelated routes");
    other.close();
  }

  /* ---------------------------------------------------- 7: integration -- */
  console.log("\n7. Storage, script order and offline assets are registered");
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
    const resumeIndex = manifest.scripts.indexOf("./src/resume-portfolio.js");
    const resumeChunk = Object.keys(manifest.chunkFiles).find(chunk =>
      manifest.chunkFiles[chunk].includes("./src/resume-portfolio.js")
    );
    const attendanceChunk = Object.keys(manifest.chunkFiles).find(chunk =>
      manifest.chunkFiles[chunk].includes("./src/attendance-tracker-widget.js")
    );

    ok(resumeIndex !== -1, "the module is in the ordered widget manifest");
    ok(
      !!resumeChunk && resumeChunk === attendanceChunk,
      "the generator shares a dashboard-loaded chunk with a mounted widget"
    );
    ok(html.includes('href="./styles/resume-portfolio.css"'), "the stylesheet is linked");
    ok(
      sw.includes("./src/resume-portfolio.js") && sw.includes("./styles/resume-portfolio.css"),
      "both assets are in the offline shell"
    );
    ok(new Set(sw).size === sw.length, "the offline shell has no duplicate entries");
    ok(schema.isLocalKey("arise-resume-portfolio-v1"), "the settings store is sync allowlisted");
    ok(
      /key: "arise-resume-portfolio-v1"/.test(keys) && /resume-portfolio\.js/.test(keys),
      "the storage manifest names the owner"
    );
    const css = read("styles/resume-portfolio.css");
    ok(
      /prefers-reduced-motion/.test(css) &&
        /@media \(max-width: 620px\)/.test(css) &&
        /\.rpg-overlay/.test(css),
      "the UI handles reduced motion, small screens and the modal"
    );
  }

  console.log(
    "\nResume & Portfolio Generator: " +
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
