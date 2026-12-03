/* ==========================================================================
   GitHub Project Verification (src/github-project-verification.js)
   --------------------------------------------------------------------------
   Verifies the public GitHub repositories behind Arise projects. It checks:

     - that the repository exists and is public
     - language evidence against the project's claimed tech stack
     - README quality (setup, usage, visuals, tests, license, substance)
     - test files/frameworks and CI workflows
     - recent push activity
     - deployment-link presence from the repo homepage or Arise demo link

   Only public GitHub REST endpoints are used, and only after an explicit
   click. No token is requested, no private repository is accessed, and the
   deployment check is link presence rather than an uptime claim.

   Owned store (the only store this module writes):

     arise-github-verification-v1 (schemaVersion 1)
       results: bounded per-project verification snapshots and errors

   Public API (window.AriseGitHubVerify)
   --------------------------------------
     parseRepoUrl(url)             -> { owner, repo, fullName, url } | null
     analyzeReadme(markdown)       -> README quality model
     projects()                    -> active projects with link/verification state
     result(projectId)             -> saved snapshot or null
     verifyProject(id, options)    -> Promise<{ ok, result, cached? }>
     verifyAll(options)            -> Promise<{ ok, results, remaining, error? }>
     remove(projectId) / clear()
     open() / close() / mount() / unmount() / refresh()
     storageKey
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseGitHubVerify) return;

  var STORE_KEY = "arise-github-verification-v1";
  var SCHEMA_VERSION = 1;
  var ROOT_ID = "ghv-root";
  var API_ROOT = "https://api.github.com";
  var CACHE_MS = 12 * 60 * 60 * 1000;
  var ERROR_CACHE_MS = 5 * 60 * 1000;
  var MAX_RESULTS = 40;
  var VERIFY_ALL_LIMIT = 4;

  var LANGUAGE_GROUPS = {
    JavaScript: [
      "javascript",
      "js",
      "typescript",
      "ts",
      "react",
      "react.js",
      "reactjs",
      "next.js",
      "nextjs",
      "node",
      "node.js",
      "nodejs",
      "express",
      "express.js",
      "vue",
      "vue.js",
      "angular",
      "svelte",
      "jquery",
      "tailwind",
      "html",
      "css",
      "html/css"
    ],
    Python: ["python", "django", "flask", "fastapi", "pandas", "numpy"],
    Java: ["java", "spring", "spring boot", "hibernate"],
    "C++": ["c++", "cpp", "cplusplus"],
    "C#": ["c#", "csharp", "dotnet", ".net", "asp.net"],
    C: ["c"],
    Go: ["go", "golang"],
    Rust: ["rust"],
    Ruby: ["ruby", "rails", "ruby on rails"],
    PHP: ["php", "laravel", "symfony", "wordpress"],
    Kotlin: ["kotlin", "android"],
    Swift: ["swift", "swiftui", "ios"],
    Dart: ["dart", "flutter"],
    Scala: ["scala"],
    Shell: ["shell", "bash", "sh"],
    R: ["r"],
    MATLAB: ["matlab"],
    Lua: ["lua"]
  };

  function clean(value, limit) {
    var text = String(value == null ? "" : value)
      .replace(/\u0000/g, "")
      .trim();
    return limit && text.length > limit ? text.slice(0, limit) : text;
  }

  function oneLine(value, limit) {
    return clean(String(value == null ? "" : value).replace(/\s+/g, " "), limit);
  }

  function list(value) {
    return Array.isArray(value) ? value : [];
  }

  function object(value) {
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function safeGet(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function asDate(value) {
    if (value instanceof Date && !isNaN(value.getTime())) return new Date(value.getTime());
    var date = new Date(value == null ? Date.now() : value);
    return isNaN(date.getTime()) ? new Date() : date;
  }

  function clamp(value, min, max) {
    var number = Number(value);
    if (!isFinite(number)) return min;
    return Math.max(min, Math.min(max, Math.round(number)));
  }

  function unique(values) {
    var seen = Object.create(null);
    var out = [];
    list(values).forEach(function (value) {
      var text = oneLine(value, 120);
      var key = text.toLowerCase();
      if (!text || seen[key]) return;
      seen[key] = true;
      out.push(text);
    });
    return out;
  }

  function safeHttpUrl(value) {
    var text = clean(value, 600);
    if (!text) return "";
    try {
      var url = new URL(text);
      if (url.protocol !== "http:" && url.protocol !== "https:") return "";
      if (url.username || url.password) return "";
      return url.href.slice(0, 600);
    } catch {
      return "";
    }
  }

  function parseRepoUrl(value) {
    var text = clean(value, 600);
    if (!text) return null;
    var url;
    try {
      url = new URL(text);
    } catch {
      return null;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password || url.port) return null;
    var host = url.hostname.toLowerCase();
    if (host !== "github.com" && host !== "www.github.com") return null;
    var parts = url.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;
    var owner = parts[0];
    var repo = parts[1].replace(/\.git$/i, "");
    if (!/^[a-z0-9](?:[a-z0-9-]{0,38})$/i.test(owner)) return null;
    if (!/^[a-z0-9_.-]{1,100}$/i.test(repo)) return null;
    if (repo === "." || repo === "..") return null;
    return {
      owner: owner,
      repo: repo,
      fullName: owner + "/" + repo,
      url: "https://github.com/" + owner + "/" + repo
    };
  }

  function normalizeLanguageName(value) {
    var key = oneLine(value, 80).toLowerCase();
    if (!key) return "";
    var names = Object.keys(LANGUAGE_GROUPS);
    for (var i = 0; i < names.length; i++) {
      if (LANGUAGE_GROUPS[names[i]].indexOf(key) !== -1) return names[i];
    }
    return "";
  }

  function normalizeLanguages(raw) {
    var source = object(raw);
    var rows = Object.keys(source)
      .map(function (name) {
        return { name: oneLine(name, 60), bytes: Math.max(0, Number(source[name]) || 0) };
      })
      .filter(function (row) {
        return row.name && row.bytes > 0;
      })
      .sort(function (a, b) {
        return b.bytes - a.bytes || a.name.localeCompare(b.name);
      })
      .slice(0, 10);
    var total = rows.reduce(function (sum, row) {
      return sum + row.bytes;
    }, 0);
    return rows.map(function (row) {
      return {
        name: row.name,
        bytes: row.bytes,
        pct: total ? Math.round((row.bytes / total) * 100) : 0
      };
    });
  }

  function normalizeCheck(raw) {
    var source = object(raw);
    var label = oneLine(source.label, 120);
    if (!label) return null;
    return {
      key: oneLine(source.key, 40),
      label: label,
      ok: source.ok === true,
      points: clamp(source.points, 0, 10)
    };
  }

  function normalizeResult(raw) {
    var source = object(raw);
    var projectId = clean(source.projectId, 120);
    if (!projectId) return null;
    var status =
      source.status === "verified" ||
      source.status === "invalid" ||
      source.status === "not-found" ||
      source.status === "rate-limited" ||
      source.status === "error"
        ? source.status
        : "error";
    var repo = object(source.repo);
    var readme = object(source.readme);
    var tests = object(source.tests);
    var activity = object(source.activity);
    var deployment = object(source.deployment);
    var stack = object(source.stack);
    return {
      projectId: projectId,
      repoKey: oneLine(source.repoKey, 180),
      status: status,
      verifiedAt: clean(source.verifiedAt, 40),
      score: clamp(source.score, 0, 100),
      grade: oneLine(source.grade, 40),
      repo: {
        fullName: oneLine(repo.fullName, 180),
        description: oneLine(repo.description, 300),
        htmlUrl: safeHttpUrl(repo.htmlUrl),
        homepage: safeHttpUrl(repo.homepage),
        language: oneLine(repo.language, 60),
        defaultBranch: oneLine(repo.defaultBranch, 100),
        owner: oneLine(repo.owner, 80),
        name: oneLine(repo.name, 120),
        stars: clamp(repo.stars, 0, 100000000),
        forks: clamp(repo.forks, 0, 100000000),
        openIssues: clamp(repo.openIssues, 0, 100000000),
        fork: repo.fork === true,
        archived: repo.archived === true,
        hasPages: repo.hasPages === true,
        pushedAt: clean(repo.pushedAt, 40),
        createdAt: clean(repo.createdAt, 40),
        updatedAt: clean(repo.updatedAt, 40)
      },
      languages: list(source.languages)
        .map(function (language) {
          var item = object(language);
          var name = oneLine(item.name, 60);
          if (!name) return null;
          return {
            name: name,
            bytes: Math.max(0, Number(item.bytes) || 0),
            pct: clamp(item.pct, 0, 100)
          };
        })
        .filter(Boolean)
        .slice(0, 10),
      stack: {
        claimed: unique(stack.claimed).slice(0, 20),
        matched: unique(stack.matched).slice(0, 20),
        missing: unique(stack.missing).slice(0, 20),
        score: clamp(stack.score, 0, 15),
        note: oneLine(stack.note, 200)
      },
      readme: {
        present: readme.present === true,
        unavailable: readme.unavailable === true,
        score: clamp(readme.score, 0, 25),
        wordCount: clamp(readme.wordCount, 0, 1000000),
        headingCount: clamp(readme.headingCount, 0, 10000),
        checks: list(readme.checks).map(normalizeCheck).filter(Boolean).slice(0, 12)
      },
      tests: {
        present: tests.present === true,
        unknown: tests.unknown === true,
        ci: tests.ci === true,
        frameworks: unique(tests.frameworks).slice(0, 8),
        paths: unique(tests.paths).slice(0, 8),
        score: clamp(tests.score, 0, 15)
      },
      activity: {
        pushedAt: clean(activity.pushedAt, 40),
        daysSincePush: clamp(activity.daysSincePush, 0, 100000),
        level: oneLine(activity.level, 30),
        score: clamp(activity.score, 0, 15)
      },
      deployment: {
        present: deployment.present === true,
        status: oneLine(deployment.status, 30),
        url: safeHttpUrl(deployment.url),
        source: oneLine(deployment.source, 80),
        score: clamp(deployment.score, 0, 15)
      },
      recommendations: unique(source.recommendations).slice(0, 6),
      error: oneLine(source.error, 300),
      retryAt: clean(source.retryAt, 40)
    };
  }

  function readStore() {
    var raw = safeGet(STORE_KEY, null);
    var source = object(raw);
    var rawResults = object(source.results);
    var results = Object.create(null);
    Object.keys(rawResults).forEach(function (key) {
      var result = normalizeResult(rawResults[key]);
      if (result) results[result.projectId] = result;
    });
    return { results: results };
  }

  function writeStore(store) {
    try {
      var results = object(store.results);
      var keys = Object.keys(results);
      if (keys.length > MAX_RESULTS) {
        keys
          .sort(function (a, b) {
            var aTime = Date.parse(results[a].verifiedAt || "") || 0;
            var bTime = Date.parse(results[b].verifiedAt || "") || 0;
            return bTime - aTime;
          })
          .slice(MAX_RESULTS)
          .forEach(function (key) {
            delete results[key];
          });
      }
      localStorage.setItem(
        STORE_KEY,
        JSON.stringify({
          __schemaVersion: SCHEMA_VERSION,
          results: results,
          updatedAt: new Date().toISOString()
        })
      );
      return { ok: true };
    } catch {
      return { ok: false, error: "Could not save verification results in this browser." };
    }
  }

  function saveResult(result) {
    var store = readStore();
    var results = Object.assign(Object.create(null), store.results);
    var normalized = normalizeResult(result);
    if (!normalized) return { ok: false, error: "Could not save that verification." };
    results[normalized.projectId] = normalized;
    var saved = writeStore({ results: results });
    return saved.ok ? { ok: true, result: normalized } : saved;
  }

  function result(projectId) {
    var id = clean(projectId, 120);
    if (!id) return null;
    return readStore().results[id] || null;
  }

  function remove(projectId) {
    var id = clean(projectId, 120);
    var store = readStore();
    if (!store.results[id]) return { ok: true };
    var results = Object.assign(Object.create(null), store.results);
    delete results[id];
    return writeStore({ results: results });
  }

  function clear() {
    return writeStore({ results: Object.create(null) });
  }

  function activeProjects() {
    return list(safeGet("projects", []))
      .filter(function (project) {
        return project && typeof project === "object" && project.id != null && !project.archived;
      })
      .map(function (project) {
        return {
          id: String(project.id),
          title: oneLine(project.title, 160) || "Untitled project",
          githubLink: clean(project.githubLink, 600),
          demoLink: clean(project.demoLink, 600),
          techStack: unique(project.techStack).slice(0, 20),
          progress: Math.max(0, Math.min(100, Number(project.progress) || 0))
        };
      });
  }

  function projectById(projectId) {
    var id = String(projectId);
    return (
      activeProjects().find(function (project) {
        return project.id === id;
      }) || null
    );
  }

  function projects() {
    var store = readStore();
    return activeProjects().map(function (project) {
      var repo = parseRepoUrl(project.githubLink);
      var saved = store.results[project.id] || null;
      return Object.assign({}, project, {
        repo: repo,
        result: saved
      });
    });
  }

  function isFresh(saved, now) {
    if (!saved || !saved.verifiedAt) return false;
    var age = asDate(now).getTime() - Date.parse(saved.verifiedAt);
    if (!isFinite(age) || age < 0) return false;
    return saved.status === "verified" ? age < CACHE_MS : age < ERROR_CACHE_MS;
  }

  function analyzeReadme(markdown) {
    var text = clean(markdown, 200000);
    var lower = text.toLowerCase();
    var words = (text.match(/[A-Za-z0-9][A-Za-z0-9'._+-]*/g) || []).length;
    var headings = (text.match(/^#{1,6}\s+\S+/gm) || []).length;
    var checks = [
      { key: "exists", label: "README exists", ok: true, points: 5 },
      {
        key: "substance",
        label: "At least 120 words of documentation",
        ok: words >= 120,
        points: 4
      },
      {
        key: "setup",
        label: "Setup or installation steps",
        ok:
          /\b(installation|install|getting started|setup|set up|quick start)\b/.test(lower) &&
          /```|\bnpm\s|\bpip\s|\byarn\s|\bpnpm\s|git clone|\bdocker\b/.test(lower),
        points: 4
      },
      {
        key: "usage",
        label: "Usage, run instructions or demo",
        ok: /\b(usage|running|run|how to use|demo|getting started)\b/.test(lower),
        points: 3
      },
      {
        key: "stack",
        label: "Tech stack documented",
        ok: /\b(tech stack|built with|technologies|technology stack|stack)\b/.test(lower),
        points: 3
      },
      {
        key: "visuals",
        label: "Screenshots or demo media",
        ok: /!\[[^\]]*\]\([^)]+\)|<img\s|youtube\.com|youtu\.be|\.gif\b/.test(lower),
        points: 2
      },
      {
        key: "tests",
        label: "Testing instructions",
        ok: /\b(npm test|npm run test|pytest|vitest|jest|playwright|cypress|unit tests?|tests?)\b/.test(
          lower
        ),
        points: 2
      },
      {
        key: "license",
        label: "License mentioned",
        ok: /\blicen[cs]e\b|\bmit\b|\bapache\b|\bgpl\b|\bbsd\b/.test(lower),
        points: 2
      }
    ];
    var score = checks.reduce(function (sum, check) {
      return sum + (check.ok ? check.points : 0);
    }, 0);
    return {
      present: true,
      unavailable: false,
      score: score,
      wordCount: words,
      headingCount: headings,
      checks: checks
    };
  }

  function missingReadme(unavailable) {
    return {
      present: false,
      unavailable: unavailable === true,
      score: 0,
      wordCount: 0,
      headingCount: 0,
      checks: [
        {
          key: "exists",
          label: unavailable ? "README could not be inspected" : "README exists",
          ok: false,
          points: 5
        }
      ]
    };
  }

  function analyzeTree(paths, unknown) {
    if (unknown) {
      return { present: false, unknown: true, ci: false, frameworks: [], paths: [], score: 0 };
    }
    var all = unique(paths).slice(0, 5000);
    var testPaths = all.filter(function (path) {
      return (
        /(^|\/)(__tests__|tests?|specs?|e2e|cypress)(\/|$)/i.test(path) ||
        /\.(test|spec)\.[a-z0-9]+$/i.test(path) ||
        /(^|\/)(jest|vitest|playwright|cypress|pytest|phpunit|karma)(\.config)?\.[a-z0-9]+$/i.test(
          path
        ) ||
        /(^|\/)(pytest\.ini|phpunit\.xml|\.rspec)$/i.test(path)
      );
    });
    var workflows = all.filter(function (path) {
      return /^\.github\/workflows\/.+\.ya?ml$/i.test(path);
    });
    var haystack = all.join("\n").toLowerCase();
    var frameworks = [];
    [
      ["Jest", /jest/],
      ["Vitest", /vitest/],
      ["Playwright", /playwright/],
      ["Cypress", /cypress/],
      ["Pytest", /pytest/],
      ["PHPUnit", /phpunit/],
      ["RSpec", /(^|\n)\.rspec(\n|$)/],
      ["Mocha", /mocha/],
      ["GitHub Actions", /^\.github\/workflows\//m]
    ].forEach(function (entry) {
      if (entry[1].test(haystack)) frameworks.push(entry[0]);
    });
    var present = testPaths.length > 0;
    var ci = workflows.length > 0;
    return {
      present: present,
      unknown: false,
      ci: ci,
      frameworks: frameworks,
      paths: testPaths.slice(0, 8),
      score: (present ? 10 : 0) + (ci ? 5 : 0)
    };
  }

  function analyzeActivity(pushedAt, now) {
    var timestamp = Date.parse(pushedAt || "");
    if (!isFinite(timestamp)) {
      return { pushedAt: "", daysSincePush: 0, level: "unknown", score: 0 };
    }
    var days = Math.max(0, Math.floor((asDate(now).getTime() - timestamp) / 86400000));
    var level = days <= 30 ? "active" : days <= 90 ? "recent" : days <= 365 ? "stale" : "dormant";
    var score = days <= 30 ? 15 : days <= 90 ? 12 : days <= 180 ? 8 : days <= 365 ? 4 : 0;
    return {
      pushedAt: new Date(timestamp).toISOString(),
      daysSincePush: days,
      level: level,
      score: score
    };
  }

  function analyzeDeployment(repo, project) {
    var homepage = safeHttpUrl(repo.homepage);
    var demo = safeHttpUrl(project.demoLink);
    var url = homepage || demo;
    if (url) {
      return {
        present: true,
        status: "linked",
        url: url,
        source: homepage ? "repository homepage" : "Arise demo link",
        score: repo.hasPages ? 15 : 12
      };
    }
    if (repo.hasPages) {
      var owner = oneLine(repo.owner, 80);
      var name = oneLine(repo.name, 120);
      var pagesUrl =
        owner && name ? "https://" + owner.toLowerCase() + ".github.io/" + name + "/" : "";
      return {
        present: true,
        status: "pages",
        url: pagesUrl,
        source: "GitHub Pages",
        score: 10
      };
    }
    return { present: false, status: "missing", url: "", source: "", score: 0 };
  }

  function analyzeStack(techStack, languages) {
    var claimed = unique(techStack);
    if (!claimed.length) {
      return {
        claimed: [],
        matched: [],
        missing: [],
        score: 0,
        note: "No tech stack is listed on the Arise project."
      };
    }
    var languageNames = unique(
      list(languages).map(function (language) {
        return language.name;
      })
    );
    var languageKeys = languageNames.map(function (name) {
      return name.toLowerCase();
    });
    var verifiable = [];
    var matched = [];
    var missing = [];
    claimed.forEach(function (tech) {
      var group = normalizeLanguageName(tech);
      if (!group) return;
      verifiable.push(tech);
      var aliases = LANGUAGE_GROUPS[group] || [];
      var found = aliases.some(function (alias) {
        return languageKeys.indexOf(alias) !== -1;
      });
      if (found) matched.push(tech);
      else missing.push(tech);
    });
    if (!verifiable.length) {
      return {
        claimed: claimed,
        matched: [],
        missing: [],
        score: 8,
        note: "The claimed tools are not directly verifiable from repository languages."
      };
    }
    return {
      claimed: claimed,
      matched: matched,
      missing: missing,
      score: Math.round((15 * matched.length) / verifiable.length),
      note:
        matched.length + " of " + verifiable.length + " language-backed claims have repo evidence."
    };
  }

  function buildRecommendations(model) {
    var out = [];
    if (!model.readme.present) {
      out.push(
        model.readme.unavailable
          ? "README could not be inspected; retry verification before changing the repository."
          : "Add a README with a clear pitch, setup steps, usage and screenshots."
      );
    } else {
      var missingChecks = model.readme.checks.filter(function (check) {
        return !check.ok;
      });
      if (model.readme.score < 18 && missingChecks.length) {
        out.push(
          "Improve the README: " +
            missingChecks
              .slice(0, 3)
              .map(function (check) {
                return check.label.toLowerCase();
              })
              .join(", ") +
            "."
        );
      }
    }
    if (!model.tests.unknown && !model.tests.present) {
      out.push("Add automated tests so the repository proves more than a feature list.");
    } else if (!model.tests.unknown && !model.tests.ci) {
      out.push("Run the existing tests in a GitHub Actions workflow on every push.");
    }
    if (model.activity.level === "stale" || model.activity.level === "dormant") {
      out.push("Push a meaningful update or document why the project is stable and complete.");
    }
    if (!model.deployment.present) {
      out.push("Add a live demo or GitHub Pages link to the repository homepage field.");
    }
    if (model.stack.missing.length) {
      out.push(
        "Back up the claimed stack with repository evidence: " +
          model.stack.missing.slice(0, 3).join(", ") +
          "."
      );
    }
    if (model.stack.claimed.length === 0) {
      out.push("List the real tech stack on the Arise project so it can be compared.");
    }
    if (model.repo.fork) {
      out.push("This is a fork — explain your own contribution clearly in the README.");
    }
    if (model.repo.archived) {
      out.push("The repository is archived; keep active evidence in a maintained project.");
    }
    return unique(out).slice(0, 6);
  }

  function buildVerification(input) {
    var project = input.project;
    var repo = object(input.repo);
    var now = asDate(input.now);
    var languages = normalizeLanguages(input.languages);
    if (!languages.length && repo.language) {
      languages = [{ name: oneLine(repo.language, 60), bytes: 0, pct: 100 }];
    }
    var readme = input.readme.present
      ? analyzeReadme(input.readme.markdown)
      : missingReadme(input.readme.unavailable);
    var tests = analyzeTree(input.treePaths, input.treeUnknown);
    var activity = analyzeActivity(repo.pushed_at, now);
    var repoModel = {
      fullName: oneLine(repo.full_name, 180),
      description: oneLine(repo.description, 300),
      htmlUrl: safeHttpUrl(repo.html_url),
      homepage: safeHttpUrl(repo.homepage),
      language: oneLine(repo.language, 60),
      defaultBranch: oneLine(repo.default_branch, 100),
      owner: oneLine(repo.owner && repo.owner.login, 80),
      name: oneLine(repo.name, 120),
      stars: clamp(repo.stargazers_count, 0, 100000000),
      forks: clamp(repo.forks_count, 0, 100000000),
      openIssues: clamp(repo.open_issues_count, 0, 100000000),
      fork: repo.fork === true,
      archived: repo.archived === true,
      hasPages: repo.has_pages === true,
      pushedAt: clean(repo.pushed_at, 40),
      createdAt: clean(repo.created_at, 40),
      updatedAt: clean(repo.updated_at, 40)
    };
    var deployment = analyzeDeployment(repoModel, project);
    var stack = analyzeStack(project.techStack, languages);
    var repoScore = 15;
    var score =
      repoScore + stack.score + readme.score + tests.score + activity.score + deployment.score;
    var grade =
      score >= 80
        ? "strong evidence"
        : score >= 60
          ? "good evidence"
          : score >= 40
            ? "developing evidence"
            : "needs evidence";
    var model = {
      projectId: String(project.id),
      repoKey: oneLine(input.repoKey, 180),
      status: "verified",
      verifiedAt: now.toISOString(),
      score: clamp(score, 0, 100),
      grade: grade,
      repo: repoModel,
      languages: languages,
      stack: stack,
      readme: readme,
      tests: tests,
      activity: activity,
      deployment: deployment,
      recommendations: [],
      error: "",
      retryAt: ""
    };
    model.recommendations = buildRecommendations(model);
    return model;
  }

  function resolveFetch(options) {
    if (options && typeof options.fetch === "function") return options.fetch;
    if (typeof window !== "undefined" && typeof window.fetch === "function") {
      return window.fetch.bind(window);
    }
    return null;
  }

  function responseHeader(response, name) {
    try {
      if (response && response.headers && typeof response.headers.get === "function") {
        return response.headers.get(name) || "";
      }
    } catch {}
    return "";
  }

  function requestJson(fetchImpl, url, allowStatuses) {
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = controller
      ? setTimeout(function () {
          controller.abort();
        }, 15000)
      : null;
    function done() {
      if (timer) clearTimeout(timer);
    }
    return Promise.resolve()
      .then(function () {
        return fetchImpl(url, {
          method: "GET",
          headers: {
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28"
          },
          signal: controller ? controller.signal : undefined
        });
      })
      .then(function (response) {
        var status = Number(response && response.status) || 0;
        if (response && response.ok) {
          return Promise.resolve(response.json()).then(function (data) {
            done();
            return { ok: true, status: status, data: data };
          });
        }
        if (allowStatuses && allowStatuses.indexOf(status) !== -1) {
          done();
          return { ok: false, status: status, data: null };
        }
        var error = new Error("GitHub request failed with " + status);
        error.status = status;
        if (status === 403 && responseHeader(response, "x-ratelimit-remaining") === "0") {
          error.code = "rate-limited";
          var reset = Number(responseHeader(response, "x-ratelimit-reset"));
          error.retryAt = isFinite(reset) && reset > 0 ? new Date(reset * 1000).toISOString() : "";
          error.message = "GitHub's public API rate limit was reached. Try again later.";
        } else if (status === 404) {
          error.code = "not-found";
          error.message = "Repository not found or not public.";
        } else if (status === 409) {
          error.code = "empty";
          error.message = "The repository is empty.";
        } else {
          error.code = "http";
        }
        done();
        throw error;
      })
      .catch(function (error) {
        done();
        if (error && error.code) throw error;
        var wrapped = new Error(
          error && error.name === "AbortError"
            ? "GitHub took too long to respond."
            : "Could not reach GitHub. Check your connection and try again."
        );
        wrapped.code = error && error.name === "AbortError" ? "timeout" : "network";
        throw wrapped;
      });
  }

  function decodeBase64(content) {
    var cleanContent = String(content || "").replace(/\s/g, "");
    if (!cleanContent) return "";
    var binary = "";
    try {
      binary = atob(cleanContent);
    } catch {
      return "";
    }
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    try {
      if (typeof TextDecoder === "function") return new TextDecoder("utf-8").decode(bytes);
    } catch {}
    try {
      return decodeURIComponent(
        Array.prototype.map
          .call(bytes, function (byte) {
            return "%" + ("0" + byte.toString(16)).slice(-2);
          })
          .join("")
      );
    } catch {
      return binary;
    }
  }

  function errorResult(project, repo, status, message, retryAt, now) {
    return {
      projectId: String(project.id),
      repoKey: repo ? repo.fullName : "",
      status: status,
      verifiedAt: asDate(now).toISOString(),
      score: 0,
      grade: "not verified",
      repo: {},
      languages: [],
      stack: { claimed: [], matched: [], missing: [], score: 0, note: "" },
      readme: missingReadme(false),
      tests: { present: false, unknown: true, ci: false, frameworks: [], paths: [], score: 0 },
      activity: { pushedAt: "", daysSincePush: 0, level: "unknown", score: 0 },
      deployment: { present: false, status: "unknown", url: "", source: "", score: 0 },
      recommendations: [],
      error: oneLine(message, 300),
      retryAt: clean(retryAt, 40)
    };
  }

  function verifyProject(projectId, options) {
    var opts = object(options);
    var now = asDate(opts.now);
    var project = projectById(projectId);
    if (!project) return Promise.resolve({ ok: false, error: "That project is not available." });
    var parsed = parseRepoUrl(project.githubLink);
    if (!parsed) {
      return Promise.resolve({
        ok: false,
        error: "Add a valid public GitHub repository link to this project first."
      });
    }
    var cached = result(project.id);
    if (!opts.force && isFresh(cached, now)) {
      return Promise.resolve(
        cached.status === "verified"
          ? { ok: true, result: cached, cached: true }
          : {
              ok: false,
              result: cached,
              cached: true,
              error: cached.error || "The last verification did not succeed."
            }
      );
    }
    var fetchImpl = resolveFetch(opts);
    if (!fetchImpl) {
      return Promise.resolve({
        ok: false,
        error: "Network access is unavailable in this browser."
      });
    }
    var base =
      API_ROOT +
      "/repos/" +
      encodeURIComponent(parsed.owner) +
      "/" +
      encodeURIComponent(parsed.repo);
    return requestJson(fetchImpl, base)
      .then(function (response) {
        var repo = object(response.data);
        if (repo.private === true) {
          var privateResult = errorResult(
            project,
            parsed,
            "invalid",
            "This repository is private. Only public repositories can be verified.",
            "",
            now
          );
          saveResult(privateResult);
          return { ok: false, result: privateResult, error: privateResult.error };
        }
        return Promise.all([
          requestJson(fetchImpl, base + "/languages", [404]).catch(function () {
            return { ok: false, data: null };
          }),
          requestJson(fetchImpl, base + "/readme", [404]).catch(function () {
            return { ok: false, status: 0, data: null };
          }),
          requestJson(
            fetchImpl,
            base +
              "/git/trees/" +
              encodeURIComponent(repo.default_branch || "main") +
              "?recursive=1",
            [404, 409]
          ).catch(function () {
            return { ok: false, status: 0, data: null };
          })
        ]).then(function (parts) {
          var languageData = parts[0].ok ? object(parts[0].data) : {};
          var readmeData = parts[1].ok ? object(parts[1].data) : null;
          var treeData = parts[2].ok ? object(parts[2].data) : null;
          var readme = readmeData
            ? {
                present: true,
                unavailable: false,
                markdown:
                  readmeData.encoding === "base64"
                    ? decodeBase64(readmeData.content)
                    : clean(readmeData.content, 200000)
              }
            : { present: false, unavailable: parts[1].status !== 404 };
          var treePaths = treeData
            ? list(treeData.tree)
                .map(function (entry) {
                  return entry && entry.path ? String(entry.path) : "";
                })
                .filter(Boolean)
            : [];
          var model = buildVerification({
            project: project,
            repo: repo,
            repoKey: parsed.fullName,
            languages: languageData,
            readme: readme,
            treePaths: treePaths,
            treeUnknown: !treeData,
            now: now
          });
          var saved = saveResult(model);
          return saved.ok
            ? { ok: true, result: saved.result }
            : { ok: false, result: model, error: saved.error };
        });
      })
      .catch(function (error) {
        var status =
          error && error.code === "rate-limited"
            ? "rate-limited"
            : error && error.code === "not-found"
              ? "not-found"
              : error && error.code === "empty"
                ? "not-found"
                : "error";
        var failed = errorResult(
          project,
          parsed,
          status,
          error && error.message ? error.message : "Verification failed.",
          error && error.retryAt ? error.retryAt : "",
          now
        );
        saveResult(failed);
        return { ok: false, result: failed, error: failed.error };
      });
  }

  function verifyAll(options) {
    var opts = object(options);
    var now = asDate(opts.now);
    var limit = clamp(opts.limit == null ? VERIFY_ALL_LIMIT : opts.limit, 1, 6);
    var linked = projects().filter(function (project) {
      return project.repo;
    });
    var queue = linked
      .filter(function (project) {
        return opts.force || !isFresh(project.result, now);
      })
      .slice(0, limit);
    var results = [];
    var index = 0;
    function next() {
      if (index >= queue.length) {
        return Promise.resolve({
          ok: true,
          results: results,
          remaining: Math.max(0, linked.length - queue.length),
          attempted: queue.length
        });
      }
      var project = queue[index++];
      return verifyProject(project.id, {
        now: now,
        fetch: opts.fetch,
        force: opts.force
      }).then(function (outcome) {
        results.push(outcome);
        if (typeof opts.onProgress === "function") {
          opts.onProgress({ done: index, total: queue.length, projectId: project.id });
        }
        if (outcome.result && outcome.result.status === "rate-limited") {
          return {
            ok: false,
            results: results,
            remaining: Math.max(0, linked.length - index),
            attempted: index,
            error: outcome.error
          };
        }
        return next();
      });
    }
    return next();
  }

  /* ------------------------------------------------------------------ UI -- */

  var host = null;
  var launcher = null;
  var launcherHtmlCache = "";
  var launcherStatus = "";
  var overlay = null;
  var lastFocused = null;
  var scrollLock = null;
  var selectedId = "";
  var statusMessage = "";
  var inFlight = Object.create(null);

  function routeIsDashboard() {
    var main = document.getElementById("arise-main");
    var heading = main && main.querySelector("header h1");
    return !!heading && /dashboard/i.test(heading.textContent || "");
  }

  function dashboardStack() {
    var main = document.getElementById("arise-main");
    if (!main) return null;
    var found = main.querySelector(".space-y-6");
    if (found) return found;
    var routeState = main.querySelector(":scope > div.flex-1 > .arise-route-state");
    return routeState ? routeState.firstElementChild : null;
  }

  function runMuted(fn) {
    var bus = window.__ARISE_MUTATION_BUS__;
    if (bus && typeof bus.mute === "function") return bus.mute(fn);
    return fn();
  }

  function scoreTone(score) {
    if (score == null) return "muted";
    if (score >= 80) return "success";
    if (score >= 60) return "warning";
    return "danger";
  }

  function statusLabel(saved) {
    if (!saved) return "Not verified";
    if (saved.status === "verified") return saved.score + " · " + saved.grade;
    if (saved.status === "rate-limited") return "Rate limited";
    if (saved.status === "not-found") return "Not found";
    if (saved.status === "invalid") return "Not public";
    return "Check failed";
  }

  function launcherHtml() {
    var rows = projects();
    var linked = rows.filter(function (project) {
      return project.repo;
    });
    var verified = linked.filter(function (project) {
      return project.result && project.result.status === "verified";
    });
    var strong = verified.filter(function (project) {
      return project.result.score >= 80;
    });
    return (
      '<div class="ghv-launcher-head"><div>' +
      '<p class="ghv-kicker">GitHub Project Verification</p>' +
      '<h2 class="ghv-launcher-title" id="ghv-launcher-title">Prove the repos behind your projects.</h2>' +
      '<p class="ghv-launcher-sub">Check public repositories for language evidence, README quality, tests, recent activity and deployment links. Results stay in Arise; GitHub is contacted only when you verify.</p>' +
      "</div>" +
      '<span class="ghv-badge" data-tone="' +
      (strong.length ? "success" : linked.length ? "warning" : "muted") +
      '">' +
      verified.length +
      "/" +
      linked.length +
      " verified</span></div>" +
      '<div class="ghv-launcher-stats"><span>' +
      linked.length +
      " linked repo" +
      (linked.length === 1 ? "" : "s") +
      " · " +
      strong.length +
      " strong · " +
      (rows.length - linked.length) +
      " without a valid link" +
      "</span></div>" +
      '<div class="ghv-launcher-actions">' +
      '<button type="button" class="ghv-btn ghv-btn-primary" data-ghv-open>' +
      (linked.length ? "Verify projects" : "Review project links") +
      "</button>" +
      (verified.length
        ? '<button type="button" class="ghv-btn" data-ghv-open-detail>View latest results</button>'
        : "") +
      "</div>" +
      '<p class="ghv-status" role="status" aria-live="polite">' +
      esc(launcherStatus) +
      "</p>"
    );
  }

  function renderLauncher() {
    if (!launcher || !launcher.isConnected) return;
    var html = launcherHtml();
    if (html === launcherHtmlCache && launcher.firstChild) return;
    launcherHtmlCache = html;
    runMuted(function () {
      launcher.innerHTML = html;
    });
  }

  function removeLauncher() {
    if (launcher) {
      launcher.removeEventListener("click", onLauncherClick);
      if (launcher.parentNode) launcher.parentNode.removeChild(launcher);
    }
    launcher = null;
    launcherHtmlCache = "";
  }

  function ensureLauncher() {
    if (!routeIsDashboard()) {
      removeLauncher();
      return null;
    }
    var stack = dashboardStack();
    if (!stack) return null;
    if (!launcher || !launcher.isConnected) {
      launcher = document.createElement("section");
      launcher.id = "ghv-launcher";
      launcher.className = "glass-card rounded-2xl p-5 ghv-launcher-card";
      launcher.setAttribute("aria-labelledby", "ghv-launcher-title");
      launcher.addEventListener("click", onLauncherClick);
      launcherHtmlCache = "";
    }
    if (launcher.parentElement !== stack) {
      runMuted(function () {
        stack.appendChild(launcher);
      });
    }
    renderLauncher();
    return launcher;
  }

  function onLauncherClick(event) {
    var target = event.target;
    if (target.closest && target.closest("[data-ghv-open], [data-ghv-open-detail]")) {
      openBuilder();
    }
  }

  function lockPageScroll() {
    if (scrollLock) return;
    scrollLock = {
      body: document.body.style.overflow,
      root: document.documentElement.style.overflow
    };
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
  }

  function unlockPageScroll() {
    if (!scrollLock) return;
    document.body.style.overflow = scrollLock.body;
    document.documentElement.style.overflow = scrollLock.root;
    scrollLock = null;
  }

  function openBuilder() {
    if (overlay && overlay.isConnected) {
      var existing = overlay.querySelector("[data-ghv-close]");
      if (existing) existing.focus();
      return true;
    }
    lastFocused = document.activeElement;
    overlay = document.createElement("div");
    overlay.className = "ghv-overlay";
    overlay.setAttribute("data-ghv-overlay", "");
    overlay.innerHTML =
      '<div class="ghv-dialog" role="dialog" aria-modal="true" aria-labelledby="ghv-dialog-title">' +
      '<div class="ghv-dialog-bar"><div><p class="ghv-kicker">GitHub Project Verification</p>' +
      '<h2 id="ghv-dialog-title">Repository evidence for your projects</h2></div>' +
      '<button type="button" class="ghv-btn" data-ghv-close>Close</button></div>' +
      '<div id="' +
      ROOT_ID +
      '"></div></div>';
    overlay.addEventListener("click", onOverlayClick);
    overlay.addEventListener("keydown", onOverlayKeydown);
    document.addEventListener("keydown", onDocumentKeydown);
    document.body.appendChild(overlay);
    lockPageScroll();
    ensureHost();
    var rows = projects();
    if (
      !selectedId ||
      !rows.some(function (row) {
        return row.id === selectedId;
      })
    ) {
      selectedId = rows.length ? rows[0].id : "";
    }
    render();
    var close = overlay.querySelector("[data-ghv-close]");
    if (close) close.focus();
    return true;
  }

  function closeBuilder() {
    if (!overlay) return false;
    detachHost();
    overlay.removeEventListener("click", onOverlayClick);
    overlay.removeEventListener("keydown", onOverlayKeydown);
    document.removeEventListener("keydown", onDocumentKeydown);
    if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null;
    unlockPageScroll();
    if (lastFocused && typeof lastFocused.focus === "function") {
      try {
        lastFocused.focus();
      } catch {}
    }
    lastFocused = null;
    renderLauncher();
    return true;
  }

  function onOverlayClick(event) {
    var target = event.target;
    if (target === overlay) {
      closeBuilder();
      return;
    }
    if (target.closest && target.closest("[data-ghv-close]")) closeBuilder();
  }

  function onDocumentKeydown(event) {
    if (!overlay || !overlay.isConnected) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeBuilder();
    }
  }

  function onOverlayKeydown(event) {
    if (event.key !== "Tab" || !overlay) return;
    var dialog = overlay.querySelector('[role="dialog"]');
    if (!dialog) return;
    var focusable = Array.prototype.slice.call(
      dialog.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function ensureHost() {
    var root = document.getElementById(ROOT_ID);
    if (!root) {
      host = null;
      return null;
    }
    if (host !== root) {
      host = root;
      host.addEventListener("click", onClick);
    }
    return host;
  }

  function detachHost() {
    if (host) host.removeEventListener("click", onClick);
    host = null;
  }

  function formatDate(value) {
    var timestamp = Date.parse(value || "");
    if (!isFinite(timestamp)) return "unknown";
    try {
      return new Date(timestamp).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric"
      });
    } catch {
      return new Date(timestamp).toISOString().slice(0, 10);
    }
  }

  function scoreBlock(saved) {
    if (!saved) {
      return '<div class="ghv-score ghv-score-empty"><strong>—</strong><span>Not verified yet</span></div>';
    }
    if (saved.status !== "verified") {
      return (
        '<div class="ghv-score" data-tone="danger"><strong>!</strong><span>' +
        esc(statusLabel(saved)) +
        "</span>" +
        (saved.error ? '<p class="ghv-score-error">' + esc(saved.error) + "</p>" : "") +
        "</div>"
      );
    }
    var tone = scoreTone(saved.score);
    return (
      '<div class="ghv-score" data-tone="' +
      tone +
      '"><strong>' +
      saved.score +
      "</strong><span>" +
      esc(saved.grade) +
      "</span>" +
      '<div class="ghv-meter" role="img" aria-label="Repository evidence score ' +
      saved.score +
      ' percent"><span style="width:' +
      saved.score +
      '%" data-tone="' +
      tone +
      '"></span></div>' +
      "<small>Verified " +
      esc(formatDate(saved.verifiedAt)) +
      "</small></div>"
    );
  }

  function checkCard(label, value, detail, tone) {
    return (
      '<div class="ghv-check" data-tone="' +
      (tone || "muted") +
      '"><span class="ghv-check-label">' +
      esc(label) +
      '</span><strong class="ghv-check-value">' +
      esc(value) +
      '</strong><span class="ghv-check-detail">' +
      esc(detail) +
      "</span></div>"
    );
  }

  function detailHtml(row) {
    if (!row) {
      return '<div class="ghv-empty"><h3>No active projects</h3><p>Add a project with a public GitHub repository link, then verify it here.</p></div>';
    }
    var saved = row.result;
    if (!row.repo) {
      return (
        '<div class="ghv-empty"><h3>No valid GitHub repository link</h3><p>Add a link like <code>https://github.com/owner/repository</code> to <strong>' +
        esc(row.title) +
        "</strong> in the Projects page.</p></div>"
      );
    }
    if (!saved) {
      return (
        '<div class="ghv-detail-head"><div><p class="ghv-kicker">' +
        esc(row.repo.fullName) +
        "</p><h3>" +
        esc(row.title) +
        "</h3></div>" +
        '<button type="button" class="ghv-btn ghv-btn-primary" data-ghv-verify="' +
        esc(row.id) +
        '">Verify repository</button></div>' +
        '<div class="ghv-empty"><h3>Not verified yet</h3><p>Verification reads public repository metadata, languages, README, file tree and activity. Nothing is written to your project.</p></div>'
      );
    }
    if (saved.status !== "verified") {
      return (
        '<div class="ghv-detail-head"><div><p class="ghv-kicker">' +
        esc(row.repo.fullName) +
        "</p><h3>" +
        esc(row.title) +
        "</h3></div>" +
        '<button type="button" class="ghv-btn ghv-btn-primary" data-ghv-verify="' +
        esc(row.id) +
        '">Try again</button></div>' +
        scoreBlock(saved)
      );
    }
    var languageText = saved.languages.length
      ? saved.languages
          .slice(0, 4)
          .map(function (language) {
            return language.name + " " + language.pct + "%";
          })
          .join(" · ")
      : "No language data";
    var readmeDetail = saved.readme.present
      ? saved.readme.score +
        "/25 · " +
        saved.readme.wordCount +
        " words · " +
        saved.readme.headingCount +
        " headings"
      : saved.readme.unavailable
        ? "Could not inspect README"
        : "No README found";
    var testsDetail = saved.tests.unknown
      ? "File tree unavailable"
      : saved.tests.present
        ? saved.tests.frameworks.join(", ") || "Test files found"
        : "No test files detected";
    var activityDetail =
      saved.activity.level === "unknown"
        ? "No push date available"
        : "Last push " +
          saved.activity.daysSincePush +
          " day" +
          (saved.activity.daysSincePush === 1 ? "" : "s") +
          " ago";
    return (
      '<div class="ghv-detail-head"><div><p class="ghv-kicker">' +
      esc(saved.repo.fullName || row.repo.fullName) +
      "</p><h3>" +
      esc(row.title) +
      "</h3>" +
      (saved.repo.description ? "<p>" + esc(saved.repo.description) + "</p>" : "") +
      '</div><div class="ghv-detail-actions"><a class="ghv-btn" href="' +
      esc(saved.repo.htmlUrl || row.repo.url) +
      '" target="_blank" rel="noopener noreferrer">Open repo</a>' +
      '<button type="button" class="ghv-btn" data-ghv-verify="' +
      esc(row.id) +
      '">Re-verify</button></div></div>' +
      '<div class="ghv-score-row">' +
      scoreBlock(saved) +
      '<div class="ghv-repo-meta"><span>★ ' +
      saved.repo.stars +
      "</span><span>⑂ " +
      saved.repo.forks +
      "</span><span>" +
      saved.repo.openIssues +
      " open issues</span>" +
      (saved.repo.fork ? "<span>Fork</span>" : "") +
      (saved.repo.archived ? "<span>Archived</span>" : "") +
      "</div></div>" +
      '<div class="ghv-check-grid">' +
      checkCard(
        "Repository",
        "Public",
        saved.repo.defaultBranch
          ? "Default branch: " + saved.repo.defaultBranch
          : "Public repository",
        "success"
      ) +
      checkCard(
        "Languages",
        saved.languages.length + " detected",
        languageText,
        saved.languages.length ? "success" : "warning"
      ) +
      checkCard(
        "Stack match",
        saved.stack.matched.length + "/" + saved.stack.claimed.length,
        saved.stack.note,
        saved.stack.claimed.length === 0 || saved.stack.missing.length ? "warning" : "success"
      ) +
      checkCard(
        "README",
        saved.readme.present ? saved.readme.score + "/25" : "Missing",
        readmeDetail,
        saved.readme.score >= 18 ? "success" : "warning"
      ) +
      checkCard(
        "Tests & CI",
        saved.tests.unknown ? "Unknown" : saved.tests.present ? "Tests found" : "No tests",
        testsDetail + (saved.tests.ci ? " · CI configured" : ""),
        saved.tests.present && saved.tests.ci ? "success" : "warning"
      ) +
      checkCard(
        "Activity",
        saved.activity.level,
        activityDetail,
        saved.activity.score >= 12 ? "success" : saved.activity.score >= 8 ? "warning" : "danger"
      ) +
      checkCard(
        "Deployment",
        saved.deployment.present ? "Linked" : "Missing",
        saved.deployment.present ? saved.deployment.source : "No demo link found",
        saved.deployment.present ? "success" : "warning"
      ) +
      "</div>" +
      (saved.readme.checks.length
        ? '<section class="ghv-section"><h4>README quality checks</h4><div class="ghv-readme-checks">' +
          saved.readme.checks
            .map(function (check) {
              return (
                '<span class="ghv-readme-check" data-ok="' +
                check.ok +
                '">' +
                (check.ok ? "✓" : "○") +
                " " +
                esc(check.label) +
                "</span>"
              );
            })
            .join("") +
          "</div></section>"
        : "") +
      (saved.tests.paths.length
        ? '<section class="ghv-section"><h4>Detected test evidence</h4><div class="ghv-paths">' +
          saved.tests.paths
            .map(function (path) {
              return "<code>" + esc(path) + "</code>";
            })
            .join("") +
          "</div></section>"
        : "") +
      (saved.deployment.url
        ? '<section class="ghv-section"><h4>Deployment link</h4><p><a class="ghv-link" href="' +
          esc(saved.deployment.url) +
          '" target="_blank" rel="noopener noreferrer">' +
          esc(saved.deployment.url) +
          "</a></p></section>"
        : "") +
      (saved.recommendations.length
        ? '<section class="ghv-section"><h4>Next improvements</h4><ul class="ghv-recommendations">' +
          saved.recommendations
            .map(function (item) {
              return "<li>" + esc(item) + "</li>";
            })
            .join("") +
          "</ul></section>"
        : "") +
      '<p class="ghv-footnote">Public GitHub data only. Deployment shows link presence, not live uptime. Repository changes may take a moment to appear.</p>'
    );
  }

  function panelHtml() {
    var rows = projects();
    var selected = rows.find(function (row) {
      return row.id === selectedId;
    });
    if (!selected && rows.length) {
      selected = rows[0];
      selectedId = selected.id;
    }
    var linked = rows.filter(function (row) {
      return row.repo;
    });
    var busy = Object.keys(inFlight).some(function (key) {
      return inFlight[key];
    });
    return (
      '<div class="ghv-shell">' +
      '<div class="ghv-intro"><div><p class="ghv-kicker">Evidence before claims</p>' +
      '<h2 class="ghv-title">Verify what your repositories actually prove.</h2>' +
      '<p class="ghv-sub">Each check reads public GitHub data: repository metadata, languages, README, file tree and push activity. Deployment checks confirm a link exists; they do not claim the site is online.</p></div></div>' +
      '<div class="ghv-toolbar"><div><strong>' +
      linked.length +
      " linked repo" +
      (linked.length === 1 ? "" : "s") +
      "</strong><span>GitHub’s public API is rate-limited; up to four repositories are checked per run.</span></div>" +
      '<button type="button" class="ghv-btn ghv-btn-primary" data-ghv-verify-all' +
      (busy || !linked.length ? " disabled" : "") +
      ' title="Checks up to four repositories per run">' +
      (busy ? "Verifying…" : "Verify all") +
      "</button></div>" +
      (rows.length
        ? '<div class="ghv-layout"><div class="ghv-project-list" aria-label="Projects">' +
          rows
            .map(function (row) {
              var saved = row.result;
              var busyRow = inFlight[row.id] === true;
              return (
                '<div class="ghv-project-row' +
                (row.id === selectedId ? " ghv-project-active" : "") +
                '">' +
                '<button type="button" class="ghv-project-main" data-ghv-select="' +
                esc(row.id) +
                '"><span class="ghv-project-title">' +
                esc(row.title) +
                '</span><span class="ghv-project-repo">' +
                esc(row.repo ? row.repo.fullName : "No valid GitHub link") +
                '</span><span class="ghv-project-status" data-status="' +
                esc(saved ? saved.status : "none") +
                '">' +
                esc(busyRow ? "Contacting GitHub…" : statusLabel(saved)) +
                "</span></button>" +
                (row.repo
                  ? '<button type="button" class="ghv-btn ghv-verify-small" data-ghv-verify="' +
                    esc(row.id) +
                    '"' +
                    (busyRow ? " disabled" : "") +
                    ">" +
                    (busyRow ? "…" : saved ? "Re-check" : "Verify") +
                    "</button>"
                  : "") +
                "</div>"
              );
            })
            .join("") +
          '</div><div class="ghv-detail">' +
          detailHtml(selected) +
          "</div></div>"
        : '<div class="ghv-empty"><h3>No active projects</h3><p>Add a project with a public GitHub repository link in the Projects page, then return here.</p></div>') +
      '<p class="ghv-status" role="status" aria-live="polite">' +
      esc(statusMessage) +
      "</p></div>"
    );
  }

  function render() {
    var target = ensureHost();
    if (!target) return null;
    target.innerHTML = panelHtml();
    return result(selectedId);
  }

  function setStatus(message) {
    statusMessage = message || "";
    if (!host) return;
    var status = host.querySelector(".ghv-status");
    if (status) status.textContent = statusMessage;
  }

  function runVerification(projectId, force) {
    if (inFlight[projectId]) return;
    inFlight[projectId] = true;
    statusMessage = "Contacting GitHub…";
    render();
    verifyProject(projectId, { force: force !== false })
      .then(function (outcome) {
        delete inFlight[projectId];
        selectedId = projectId;
        statusMessage = outcome.ok
          ? outcome.cached
            ? "Loaded the recent verification."
            : "Verification updated from public GitHub data."
          : outcome.error || "Verification failed.";
        render();
        renderLauncher();
      })
      .catch(function () {
        delete inFlight[projectId];
        statusMessage = "Verification failed unexpectedly. Please try again.";
        render();
        renderLauncher();
      });
  }

  function runVerifyAll() {
    if (Object.keys(inFlight).length) return;
    var rows = projects().filter(function (row) {
      return row.repo;
    });
    if (!rows.length) {
      setStatus("Add a valid GitHub repository link to a project first.");
      return;
    }
    var queue = rows
      .slice()
      .sort(function (a, b) {
        function priority(row) {
          if (!row.result) return 0;
          if (row.result.status !== "verified") return 1;
          return 2;
        }
        var byPriority = priority(a) - priority(b);
        if (byPriority) return byPriority;
        var aTime = a.result ? Date.parse(a.result.verifiedAt || "") || 0 : 0;
        var bTime = b.result ? Date.parse(b.result.verifiedAt || "") || 0 : 0;
        return aTime - bTime;
      })
      .slice(0, VERIFY_ALL_LIMIT);
    var index = 0;
    statusMessage = "Verifying 1 of " + queue.length + " repositories…";
    render();
    function next() {
      if (index >= queue.length) {
        statusMessage =
          "Verification run complete: " +
          queue.length +
          " of " +
          rows.length +
          " linked repositories checked" +
          (rows.length > queue.length ? ". Run it again for the next batch." : ".");
        render();
        renderLauncher();
        return;
      }
      var row = queue[index++];
      inFlight[row.id] = true;
      render();
      verifyProject(row.id, { force: true })
        .then(function (outcome) {
          delete inFlight[row.id];
          if (outcome.result && outcome.result.status === "rate-limited") {
            statusMessage = outcome.error || "GitHub rate limit reached.";
            render();
            renderLauncher();
            return;
          }
          if (index < queue.length) {
            statusMessage = "Verifying " + (index + 1) + " of " + queue.length + " repositories…";
          }
          next();
        })
        .catch(function () {
          delete inFlight[row.id];
          statusMessage = "Verification failed unexpectedly. Please try again.";
          render();
          renderLauncher();
        });
    }
    next();
  }

  function onClick(event) {
    var target = event.target;
    var select = target.closest ? target.closest("[data-ghv-select]") : null;
    if (select) {
      selectedId = select.getAttribute("data-ghv-select") || "";
      statusMessage = "";
      render();
      return;
    }
    var verify = target.closest ? target.closest("[data-ghv-verify]") : null;
    if (verify) {
      var projectId = verify.getAttribute("data-ghv-verify") || "";
      selectedId = projectId;
      runVerification(projectId, true);
      return;
    }
    var all = target.closest ? target.closest("[data-ghv-verify-all]") : null;
    if (all) runVerifyAll();
  }

  function mount() {
    if (document.getElementById(ROOT_ID)) {
      ensureHost();
      render();
      return true;
    }
    return !!ensureLauncher();
  }

  function unmount() {
    closeBuilder();
    removeLauncher();
    detachHost();
  }

  function refresh() {
    var saved = null;
    if (document.getElementById(ROOT_ID)) saved = render();
    if (launcher && launcher.isConnected) {
      renderLauncher();
      if (!saved) saved = result(selectedId);
    }
    return saved;
  }

  var started = false;
  var scheduled = null;

  function tick() {
    try {
      var root = document.getElementById(ROOT_ID);
      if (root) {
        if (host !== root) {
          ensureHost();
          render();
        }
      } else if (host && (!overlay || !overlay.isConnected)) {
        detachHost();
      }
      if (routeIsDashboard()) ensureLauncher();
      else removeLauncher();
    } catch {}
  }

  function schedule() {
    if (scheduled) return;
    scheduled = setTimeout(function () {
      scheduled = null;
      tick();
      if (!overlay || !overlay.isConnected || !host) return;
      render();
    }, 240);
  }

  function start() {
    if (started) return;
    started = true;
    tick();
    function onMutations(records) {
      if (
        Array.isArray(records) &&
        records.length &&
        records.every(function (record) {
          return (
            (launcher && launcher.contains(record.target)) ||
            (overlay && overlay.contains(record.target))
          );
        })
      ) {
        return;
      }
      schedule();
    }
    var bus = window.__ARISE_MUTATION_BUS__;
    if (bus && typeof bus.subscribe === "function") {
      bus.subscribe(onMutations);
    } else if (typeof MutationObserver === "function" && document.body) {
      new MutationObserver(onMutations).observe(document.body, { childList: true, subtree: true });
    }
    var watch = window.__ARISE_STORAGE_WATCH_BUS__;
    if (watch && typeof watch.watch === "function") {
      ["projects", STORE_KEY].forEach(function (key) {
        try {
          watch.watch(key, schedule);
        } catch {}
      });
    }
    window.addEventListener("storage", function (event) {
      if (!event.key || event.key === "projects" || event.key === STORE_KEY) schedule();
    });
  }

  window.AriseGitHubVerify = {
    storageKey: STORE_KEY,
    parseRepoUrl: parseRepoUrl,
    analyzeReadme: analyzeReadme,
    projects: projects,
    result: result,
    verifyProject: verifyProject,
    verifyAll: verifyAll,
    remove: remove,
    clear: clear,
    open: openBuilder,
    close: closeBuilder,
    mount: mount,
    unmount: unmount,
    refresh: refresh
  };
  window.AriseGitHubVerification = window.AriseGitHubVerify;

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
