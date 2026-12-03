/**
 * tests/test-github-project-verification.cjs
 * ---------------------------------------------------------------------------
 * GitHub Project Verification (src/github-project-verification.js).
 *
 * Verification must use only public GitHub data, compare it honestly with the
 * project Arise already stores, and never write back to that project.
 *
 * Run: node tests/test-github-project-verification.cjs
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
const PUSHED = "2026-11-05T10:00:00Z";

const README = `# Arise — Student Workspace

Arise is a local-first workspace for computer science students. It brings DSA practice, projects, attendance, certificates and placement preparation into one focused dashboard. The project is built with React, Node.js and a small amount of CSS. It is designed to stay useful offline and to keep private notes out of exports.

## Tech stack

Built with React, Node.js, Express, PostgreSQL and Docker.

## Installation

Clone the repository and install dependencies:

\`\`\`bash
git clone https://github.com/asha/arise.git
cd arise
npm install
npm run dev
\`\`\`

## Usage

Open the dashboard, add your projects and run the test suite with npm test. The app also includes a demo mode and screenshots below.

## Screenshots

![Dashboard](docs/dashboard.png)

## Testing

Unit tests and browser checks run in CI with GitHub Actions.

## License

MIT License.
`;

const REPO = {
  full_name: "asha/arise",
  name: "arise",
  owner: { login: "asha" },
  private: false,
  description: "Local-first student workspace",
  html_url: "https://github.com/asha/arise",
  homepage: "https://arise.example",
  language: "JavaScript",
  default_branch: "main",
  stargazers_count: 12,
  forks_count: 3,
  open_issues_count: 2,
  fork: false,
  archived: false,
  has_pages: false,
  pushed_at: PUSHED,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: PUSHED
};

const TREE = {
  tree: [
    { path: "README.md" },
    { path: "package.json" },
    { path: "src/App.test.js" },
    { path: "tests/setup.test.js" },
    { path: "jest.config.js" },
    { path: ".github/workflows/ci.yml" }
  ]
};

const PROJECTS = [
  {
    id: "p1",
    title: "Arise <img src=x onerror=alert(1)>",
    description: "Local-first student workspace",
    techStack: ["React", "Node.js", "Docker"],
    progress: 100,
    githubLink: "https://github.com/asha/arise",
    demoLink: "",
    archived: false
  },
  {
    id: "p2",
    title: "No repo yet",
    techStack: ["Python"],
    progress: 20,
    githubLink: "",
    archived: false
  },
  {
    id: "p3",
    title: "Archived secret",
    techStack: ["COBOL"],
    progress: 100,
    githubLink: "https://github.com/asha/archived",
    archived: true
  }
];

function seedDefaults() {
  return {
    projects: PROJECTS,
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
  w.eval(read("src/github-project-verification.js"));
  return w;
}

function sourceSnapshot(w) {
  const out = {};
  for (const key of ["projects", "notes", "expenses"]) {
    out[key] = w.localStorage.getItem(key);
  }
  return out;
}

function jsonResponse(data, status = 200, headers = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get(name) {
        return headers[String(name).toLowerCase()] || null;
      }
    },
    json: async () => data
  };
}

function mockFetch(routes, counter) {
  return async url => {
    if (counter) counter.count += 1;
    const route = routes[url];
    if (route instanceof Error) throw route;
    if (route) return route;
    return jsonResponse({ message: "Not Found" }, 404);
  };
}

function successRoutes(overrides = {}) {
  const readme = overrides.readme == null ? README : overrides.readme;
  const repo = { ...REPO, ...(overrides.repo || {}) };
  const languages = overrides.languages || { JavaScript: 8000, CSS: 2000 };
  const tree = overrides.tree || TREE;
  return {
    "https://api.github.com/repos/asha/arise": jsonResponse(repo),
    "https://api.github.com/repos/asha/arise/languages": jsonResponse(languages),
    "https://api.github.com/repos/asha/arise/readme": jsonResponse({
      encoding: "base64",
      content: Buffer.from(readme, "utf8").toString("base64")
    }),
    "https://api.github.com/repos/asha/arise/git/trees/main?recursive=1": jsonResponse(tree)
  };
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0));
async function flushAll(times = 8) {
  for (let i = 0; i < times; i++) await flush();
}

async function main() {
  /* --------------------------------------------- 1: pure parsing checks -- */
  console.log("\n1. Repository URLs and README quality are parsed safely");
  {
    const w = boot();
    const G = w.AriseGitHubVerify;
    ok(!!G, "the public API is installed");
    ok(w.AriseGitHubVerification === G, "the compatibility alias points at the same API");
    ok(G.storageKey === "arise-github-verification-v1", "the owned store key is exposed");

    const parsed = G.parseRepoUrl("https://github.com/asha/arise.git");
    ok(parsed && parsed.fullName === "asha/arise", "a .git repository URL is normalized");
    ok(parsed.url === "https://github.com/asha/arise", "the canonical repository URL is safe");
    const deep = G.parseRepoUrl("https://www.github.com/asha/arise/tree/main/src");
    ok(deep && deep.fullName === "asha/arise", "a deep repository URL resolves to owner/repo");
    ok(G.parseRepoUrl("https://github.com/asha") === null, "a profile URL is not a repository");
    ok(G.parseRepoUrl("https://gist.github.com/asha/123") === null, "gists are rejected");
    ok(G.parseRepoUrl("https://gitlab.com/asha/arise") === null, "non-GitHub hosts are rejected");
    ok(G.parseRepoUrl("javascript:alert(1)") === null, "script URLs are rejected");
    ok(
      G.parseRepoUrl("https://user:pass@github.com/asha/arise") === null,
      "credentialed URLs are rejected"
    );

    const readme = G.analyzeReadme(README);
    ok(readme.present === true, "README content is analyzed as present");
    ok(readme.score === 25, "a complete README earns full documentation credit");
    ok(readme.wordCount >= 120, "README word count is measured");
    ok(readme.headingCount >= 5, "README headings are counted");
    ok(
      readme.checks.every(check => check.ok),
      "all README quality checks are represented"
    );
    const sparse = G.analyzeReadme("# Demo\n\nA short readme.");
    ok(sparse.score > 0 && sparse.score < 15, "a sparse README scores below a complete one");
    ok(
      sparse.checks.some(check => !check.ok && /Setup/.test(check.label)),
      "missing setup instructions are identified"
    );
    w.close();
  }

  /* -------------------------------------------- 2: full verification ----- */
  console.log("\n2. Public repository data becomes a weighted evidence snapshot");
  {
    const w = boot();
    const G = w.AriseGitHubVerify;
    const before = sourceSnapshot(w);
    const counter = { count: 0 };
    const result = await G.verifyProject("p1", {
      now: NOW,
      fetch: mockFetch(successRoutes(), counter)
    });
    const after = sourceSnapshot(w);

    ok(result.ok === true, "a public repository verifies successfully");
    const model = result.result;
    ok(model.status === "verified", "the result is marked verified");
    ok(model.repo.fullName === "asha/arise", "repository identity is retained");
    ok(model.repo.private !== true, "only public repository data is used");
    ok(model.languages[0].name === "JavaScript", "language bytes are ranked");
    ok(model.languages[0].pct === 80, "language percentages are calculated");
    ok(model.stack.matched.includes("React"), "React is backed by JavaScript evidence");
    ok(model.stack.matched.includes("Node.js"), "Node.js is backed by JavaScript evidence");
    ok(!model.stack.missing.includes("Docker"), "non-language tools are not called missing");
    ok(model.readme.present && model.readme.score === 25, "README quality is verified");
    ok(model.tests.present && model.tests.ci, "test files and CI are detected");
    ok(model.tests.frameworks.includes("Jest"), "the test framework is identified");
    ok(model.tests.frameworks.includes("GitHub Actions"), "the CI provider is identified");
    ok(model.activity.level === "active", "recent push activity is recognized");
    ok(
      model.activity.daysSincePush ===
        Math.max(0, Math.floor((NOW.getTime() - Date.parse(PUSHED)) / 86400000)),
      "activity age is calculated from the injected clock"
    );
    ok(
      model.deployment.present && model.deployment.url === "https://arise.example/",
      "the homepage is a deployment link"
    );
    ok(model.score >= 90, "the combined evidence score is strong");
    ok(model.grade === "strong evidence", "the grade reflects the score");
    ok(
      JSON.stringify(before) === JSON.stringify(after),
      "verification writes nothing to projects or any other source store"
    );
    ok(
      JSON.parse(w.localStorage.getItem(G.storageKey)).__schemaVersion === 1,
      "the owned store is versioned"
    );
    ok(G.result("p1").score === model.score, "the saved result is readable");

    const calls = counter.count;
    const cached = await G.verifyProject("p1", {
      now: new Date(NOW.getTime() + 60 * 60 * 1000),
      fetch: mockFetch(successRoutes(), counter)
    });
    ok(cached.cached === true, "a fresh result is served from cache");
    ok(counter.count === calls, "a cached verification makes no network request");

    const forced = await G.verifyProject("p1", {
      now: new Date(NOW.getTime() + 60 * 60 * 1000),
      fetch: mockFetch(successRoutes(), counter),
      force: true
    });
    ok(forced.ok === true && !forced.cached, "force refreshes the repository evidence");
    ok(counter.count > calls, "a forced refresh does contact GitHub");
    w.close();
  }

  /* ------------------------------------------ 3: failure and edge cases -- */
  console.log("\n3. Missing, private, rate-limited and broken repositories fail honestly");
  {
    const w = boot();
    const G = w.AriseGitHubVerify;
    const missing = await G.verifyProject("p1", {
      now: NOW,
      fetch: mockFetch({
        "https://api.github.com/repos/asha/arise": jsonResponse({ message: "Not Found" }, 404)
      })
    });
    ok(missing.ok === false, "a missing repository does not throw");
    ok(missing.result.status === "not-found", "a missing repository is labeled not found");
    ok(/not found|not public/i.test(missing.error), "the user gets a useful missing-repo message");

    const limited = await G.verifyProject("p1", {
      now: NOW,
      fetch: mockFetch({
        "https://api.github.com/repos/asha/arise": jsonResponse({ message: "rate limited" }, 403, {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(Math.floor(NOW.getTime() / 1000) + 600)
        })
      }),
      force: true
    });
    ok(limited.ok === false, "a rate-limited response does not throw");
    ok(limited.result.status === "rate-limited", "rate limiting is identified");
    ok(!!limited.result.retryAt, "the rate-limit reset time is retained");

    const privateRepo = await G.verifyProject("p1", {
      now: NOW,
      fetch: mockFetch(successRoutes({ repo: { private: true } })),
      force: true
    });
    ok(privateRepo.ok === false, "a private repository is not verified");
    ok(privateRepo.result.status === "invalid", "private repository status is invalid");
    ok(/private/i.test(privateRepo.error), "the privacy reason is explicit");

    const network = await G.verifyProject("p1", {
      now: NOW,
      fetch: mockFetch({ "https://api.github.com/repos/asha/arise": new Error("offline") }),
      force: true
    });
    ok(network.ok === false, "a network failure does not throw");
    ok(network.result.status === "error", "network failure is stored as an error");
    ok(/reach GitHub/i.test(network.error), "the network error is user-facing");
    const cachedError = await G.verifyProject("p1", {
      now: new Date(NOW.getTime() + 60 * 1000),
      fetch: mockFetch(successRoutes())
    });
    ok(cachedError.cached === true, "a recent error is cached briefly");
    ok(cachedError.ok === false, "a cached error is never reported as a successful verification");
    ok(/reach GitHub/i.test(cachedError.error), "the cached error keeps its explanation");

    const noLink = await G.verifyProject("p2", { now: NOW, fetch: mockFetch(successRoutes()) });
    ok(noLink.ok === false, "a project without a GitHub link cannot be verified");
    ok(/valid public GitHub/.test(noLink.error), "the missing-link error is actionable");

    const noReadme = await G.verifyProject("p1", {
      now: NOW,
      fetch: mockFetch({
        ...successRoutes(),
        "https://api.github.com/repos/asha/arise/readme": jsonResponse(
          { message: "Not Found" },
          404
        )
      }),
      force: true
    });
    ok(noReadme.ok === true, "a repository without a README still verifies");
    ok(noReadme.result.readme.present === false, "the missing README is reported");
    ok(
      noReadme.result.recommendations.some(item => /Add a README/.test(item)),
      "a missing README produces a concrete recommendation"
    );

    const pages = await G.verifyProject("p1", {
      now: NOW,
      fetch: mockFetch(successRoutes({ repo: { homepage: "", has_pages: true } })),
      force: true
    });
    ok(pages.ok === true, "GitHub Pages evidence verifies");
    ok(pages.result.deployment.status === "pages", "Pages is recognized as deployment evidence");
    ok(
      /asha\.github\.io\/arise/.test(pages.result.deployment.url),
      "a Pages URL is derived from public repository identity"
    );

    const all = await G.verifyAll({
      now: NOW,
      fetch: mockFetch(successRoutes()),
      force: true,
      limit: 2
    });
    ok(all.ok === true, "verify-all completes");
    ok(all.results.length === 1, "verify-all only attempts linked active repositories");
    ok(all.remaining === 0, "verify-all reports remaining work");

    ok(G.clear().ok === true, "verification history can be cleared");
    ok(G.result("p1") === null, "clear removes the saved result");
    w.close();
  }

  /* ------------------------------------------------------------- 4: UI -- */
  console.log("\n4. Dashboard launcher and verification dialog are usable and escaped");
  {
    const w = boot();
    const G = w.AriseGitHubVerify;
    ok(!!w.document.getElementById("ghv-launcher"), "the dashboard launcher is mounted");
    ok(
      /Verify projects/.test(w.document.getElementById("ghv-launcher").textContent),
      "the launcher offers verification"
    );
    ok(G.mount() === true, "mount() remains callable");

    G.open();
    const overlay = w.document.querySelector("[data-ghv-overlay]");
    ok(!!overlay, "the verification dialog opens");
    ok(
      overlay.querySelector('[role="dialog"]').getAttribute("aria-modal") === "true",
      "the dialog is modal"
    );
    ok(w.document.body.style.overflow === "hidden", "page scroll is locked");
    ok(
      /No valid GitHub link/.test(overlay.textContent),
      "projects without a valid link are shown honestly"
    );

    w.fetch = mockFetch(successRoutes());
    overlay.querySelector('[data-ghv-verify="p1"]').click();
    await flushAll();
    const html = overlay.querySelector("#ghv-root").innerHTML;
    ok(/strong evidence/.test(html), "the dialog renders the evidence grade");
    ok(/JavaScript 80%/.test(html), "language evidence is visible");
    ok(/README quality checks/.test(html), "README checks are visible");
    ok(/src\/App\.test\.js/.test(html), "test paths are visible");
    ok(/arise\.example/.test(html), "the deployment link is visible");
    ok(!/<img src=x onerror/.test(html), "the hostile project title never becomes an element");
    ok(
      /Arise &lt;img src=x onerror=alert\(1\)&gt;/.test(html),
      "the hostile project title is escaped as text"
    );
    ok(!/SECRET_NOTE|SECRET_EXPENSE/.test(html), "unrelated private stores never enter the UI");

    overlay.querySelector("[data-ghv-verify-all]").click();
    await flushAll();
    ok(
      /Verification run complete: 1 of 1 linked repositories checked/.test(
        overlay.querySelector(".ghv-status").textContent
      ),
      "the verify-all button runs the batch and reports completion"
    );

    overlay.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    ok(!w.document.querySelector("[data-ghv-overlay]"), "Escape closes the dialog");
    ok(w.document.body.style.overflow !== "hidden", "closing restores page scroll");

    G.open();
    w.document
      .querySelector("[data-ghv-overlay]")
      .dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    ok(!w.document.querySelector("[data-ghv-overlay]"), "clicking the backdrop closes");

    const other = boot(undefined, DASHBOARD.replace("Dashboard", "Expenses"));
    ok(!other.document.getElementById("ghv-launcher"), "no launcher appears on unrelated routes");
    other.close();
    w.close();
  }

  /* ---------------------------------------------------- 5: integration -- */
  console.log("\n5. Storage, script order and offline assets are registered");
  {
    const html = read("index.html");
    const manifest = JSON.parse(
      html.match(
        /<script type="application\/json" id="arise-widget-manifest">([\s\S]*?)<\/script>/
      )[1]
    );
    const sw = JSON.parse(read("scripts/tools/sw-extended-base.json"));
    const schema = require("../src/cloud/storage-schema.js");
    const policy = require("../server/http-policy.cjs").CONTENT_SECURITY_POLICY;
    const keys = read("src/storage-keys.js");
    const ghvIndex = manifest.scripts.indexOf("./src/github-project-verification.js");
    const ghvChunk = Object.keys(manifest.chunkFiles).find(chunk =>
      manifest.chunkFiles[chunk].includes("./src/github-project-verification.js")
    );

    ok(ghvIndex !== -1, "the verifier is in the ordered widget manifest");
    ok(!!ghvChunk, "the verifier belongs to a built chunk");
    ok(
      html.includes('href="./styles/github-project-verification.css"'),
      "the stylesheet is linked"
    );
    ok(
      sw.includes("./src/github-project-verification.js") &&
        sw.includes("./styles/github-project-verification.css"),
      "both assets are in the offline shell"
    );
    ok(new Set(sw).size === sw.length, "the offline shell has no duplicate entries");
    ok(
      schema.isLocalKey("arise-github-verification-v1"),
      "the owned store is cloud-sync allowlisted"
    );
    ok(
      /connect-src[^;]*https:\/\/api\.github\.com/.test(policy),
      "the CSP explicitly allows the public GitHub API"
    );
    ok(
      /key: "arise-github-verification-v1"/.test(keys) &&
        /github-project-verification\.js/.test(keys),
      "the storage manifest names the owner"
    );
    const css = read("styles/github-project-verification.css");
    ok(
      /prefers-reduced-motion/.test(css) &&
        /@media \(max-width: 640px\)/.test(css) &&
        /\.ghv-overlay/.test(css),
      "the UI handles reduced motion, small screens and the modal"
    );
  }

  console.log(
    "\nGitHub Project Verification: " +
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
