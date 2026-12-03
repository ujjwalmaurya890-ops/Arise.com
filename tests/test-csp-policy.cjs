/**
 * tests/test-csp-policy.cjs
 * ---------------------------------------------------------------------------
 * netlify.toml shipped `Content-Security-Policy = "base-uri 'self'"` - a policy
 * with no fetch directives, which lets the page load and run script from any
 * origin. The CSP therefore did nothing against the attack it is there to
 * stop: any injected <script> (a dependency, an XSS in a widget's innerHTML
 * path, a compromised third-party asset) executes with full access to the
 * user's study data.
 *
 * This test does two things:
 *   1. asserts the shipped policy is actually restrictive, directive by
 *      directive;
 *   2. derives the required source list FROM the repository, so the policy
 *      cannot silently drift away from what the app really needs (a host the
 *      app starts calling must be added deliberately, not by loosening
 *      default-src to a wildcard).
 */
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const toml = fs.readFileSync(path.join(root, "netlify.toml"), "utf8");

let passed = 0;
const failures = [];
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log("  ✓ " + name);
  } catch (error) {
    failures.push({ name, error });
    console.error("  ✗ " + name + "\n      " + error.message);
  }
}

/** Pull the Content-Security-Policy value out of netlify.toml. */
function cspValue() {
  const match = toml.match(/Content-Security-Policy\s*=\s*"((?:[^"\\]|\\.)*)"/);
  assert.ok(match, "netlify.toml must define a Content-Security-Policy header");
  return match[1];
}

/** Parse "a b; c d" into { a: ['b'], c: ['d'] }. */
function directives(policy) {
  const result = {};
  for (const part of policy.split(";")) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) continue;
    result[tokens[0]] = tokens.slice(1);
  }
  return result;
}

const policy = cspValue();
const d = directives(policy);

test("the policy is not a placeholder", () => {
  assert.ok(Object.keys(d).length >= 8, "expected a full policy, found: " + policy);
  assert.ok(d["default-src"], "default-src is the fallback for every unlisted fetch type");
});

test("default-src is 'self' and nothing broader", () => {
  assert.deepEqual(d["default-src"], ["'self'"]);
});

test("script-src is 'self' only - no inline, eval, remote or blob script", () => {
  assert.deepEqual(
    d["script-src"],
    ["'self'"],
    "all inline bootstrap scripts were extracted to src/boot/*.js; script-src must not regain 'unsafe-inline'"
  );
});

test("index.html ships no inline executable script", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const inline = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter(
      m =>
        !/\bsrc\s*=/.test(m[1]) &&
        !/application\/x-arise-protected/.test(m[1]) &&
        !/application\/json/.test(m[1])
    )
    .map(m => m[1].trim() + " len=" + m[2].length);
  assert.deepEqual(
    inline,
    [],
    "inline executable scripts must live in src/boot/*.js: " + inline.join(" | ")
  );
  for (const file of [
    "purge-legacy-secrets.js",
    "promote-stylesheets.js",
    "runtime-errors.js",
    "mount-stubs.js",
    "perf-lite.js",
    "theme-bootstrap.js",
    "ambient-sound.js",
    "widget-loader.js"
  ]) {
    assert.ok(fs.existsSync(path.join(root, "src/boot", file)), "src/boot/" + file + " must exist");
    assert.ok(html.includes("./src/boot/" + file), "index.html must load src/boot/" + file);
  }
});

test("netlify.toml CSP matches server/http-policy.cjs (single source of truth)", () => {
  const { CONTENT_SECURITY_POLICY } = require(path.join(root, "server/http-policy.cjs"));
  assert.equal(policy, CONTENT_SECURITY_POLICY);
});

test("no page markup still relies on inline event-handler attributes", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  // Inline on*="" attributes are ignored under a policy without script
  // 'unsafe-inline' - the deferred stylesheets used to depend on one, which
  // would have left the page unstyled. They now use a delegated listener.
  const offenders = [
    ...html.matchAll(
      /<[a-zA-Z][^>]*?\son(?:load|error|click|change|submit)\s*=\s*["'][^"']*["'][^>]*>/g
    )
  ].map(match => match[0].slice(0, 90));
  assert.deepEqual(
    offenders,
    [],
    "inline event handlers must be replaced by listeners: " + offenders.join(" | ")
  );
  assert.match(html, /data-promote-on-load/, "the deferred stylesheets must still exist");
});

test("style-src allows the inline blocks the app really ships", () => {
  // index.html contains <style> blocks (theme bootstrap, perf-lite) and the
  // widgets set style attributes, so 'unsafe-inline' for styles is required
  // and is a far smaller privilege than it is for scripts.
  const style = d["style-src"] || [];
  assert.ok(style.includes("'self'"));
  assert.ok(style.includes("'unsafe-inline'"));
  assert.ok(
    !style.some(source => source.startsWith("http")),
    "no remote stylesheets are referenced"
  );
});

test("img-src only allows the same-origin identity assets that remain", () => {
  // The app deliberately renders no user-supplied imagery: profile photos,
  // company logos, custom-platform favicons, Markdown images and upload
  // previews are all shown as text or initials. What is left is the PWA
  // identity set (manifest icons, favicon, apple-touch-icon) plus any image
  // the browser derives from a same-origin document, so the directive must
  // not keep the data:/blob: escape hatches that made those previews possible.
  const img = d["img-src"] || [];
  assert.deepEqual(img, ["'self'"], "img-src must stay at 'self': " + img.join(" "));
});

test("connect-src is an explicit allow-list matching the sources in the repo", () => {
  const connect = d["connect-src"] || [];
  assert.ok(connect.includes("'self'"), "the app talks to its own /api/* proxies");
  assert.ok(
    connect.some(source => source.includes("identitytoolkit.googleapis.com")),
    "Firebase Auth signs in against identitytoolkit"
  );
  assert.ok(
    connect.some(source => source.includes("securetoken.googleapis.com")),
    "Firebase Auth refreshes tokens against securetoken"
  );
  assert.ok(
    connect.some(source => source.includes("open-meteo.com")),
    "src/water-reminder-widget.js fetches api.open-meteo.com"
  );
  assert.ok(
    connect.some(source => source.includes("api.github.com")),
    "src/github-project-verification.js reads public GitHub repository evidence"
  );
  assert.ok(!connect.includes("*"), "connect-src must not be a wildcard");
  assert.ok(!connect.includes("https:"), "connect-src must not be 'https:'");
});

/**
 * Every connect-src host must be justified by something that is actually
 * committed. Two kinds of justification are accepted:
 *
 *   "literal"  - the hostname appears in the app's own committed source.
 *   "sdk:<pkg>" - the hostname is an endpoint of a declared dependency, and the
 *                file named imports that dependency.
 *
 * This deliberately does NOT read dist/. An earlier version of this test did,
 * and passed locally only because a build had been run: dist/ is git-ignored, so
 * on a clean checkout the Firebase hosts had no evidence and the suite went red
 * for everyone else. A test that depends on an uncommitted build artifact is a
 * broken test, not a broken app.
 */
const CONNECT_JUSTIFICATIONS = {
  "identitytoolkit.googleapis.com": {
    kind: "sdk",
    pkg: "firebase",
    importedBy: "src/cloud/auth-entry.js"
  },
  "securetoken.googleapis.com": {
    kind: "sdk",
    pkg: "firebase",
    importedBy: "src/cloud/auth-entry.js"
  },
  "api.open-meteo.com": { kind: "literal" },
  "api.github.com": { kind: "literal" },
  // blob: is a same-origin scheme, not an external host. The local-files and
  // certificates widgets create blob: URLs from stored attachment bytes for the
  // sandboxed PDF preview, and the engineering gate reads them back to verify
  // the MIME type. It grants no external network access (worker-src already
  // allows blob: for the same reason).
  "blob:": { kind: "scheme", evidence: "createObjectURL" }
};

test("connect-src does not over-grant: every host is justified by committed source", () => {
  const srcDir = path.join(root, "src");
  const walk = dir =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return walk(full);
      return entry.name.endsWith(".js") ? [fs.readFileSync(full, "utf8")] : [];
    });
  const corpus = [fs.readFileSync(path.join(root, "index.html"), "utf8"), ...walk(srcDir)].join(
    "\n"
  );
  const declaredDeps = Object.keys(require(path.join(root, "package.json")).dependencies || {});
  const ignored = new Set(["'self'", "'none'"]);

  for (const source of (d["connect-src"] || []).filter(value => !ignored.has(value))) {
    const host = source.replace(/^https:\/\//, "").replace(/\/$/, "");
    const rule = CONNECT_JUSTIFICATIONS[host];
    assert.ok(
      rule,
      "connect-src grants " + host + " with no recorded justification - add one or remove the host"
    );

    if (rule.kind === "literal") {
      assert.ok(
        corpus.includes(host),
        "connect-src grants " + host + " but no committed source references it"
      );
      continue;
    }

    if (rule.kind === "scheme") {
      assert.ok(
        corpus.includes(rule.evidence),
        "connect-src grants the " + host + " scheme but no committed source uses " + rule.evidence
      );
      continue;
    }

    assert.ok(
      declaredDeps.includes(rule.pkg),
      host + " is justified by the " + rule.pkg + " dependency, which package.json must declare"
    );
    const importer = fs.readFileSync(path.join(root, rule.importedBy), "utf8");
    assert.match(
      importer,
      new RegExp("from ['\"]" + rule.pkg + "/"),
      rule.importedBy + " must actually import " + rule.pkg
    );
  }
});

test("no justification is left over for a host that was removed from the policy", () => {
  const granted = new Set(
    (d["connect-src"] || [])
      .filter(value => !value.startsWith("'"))
      .map(value => value.replace(/^https:\/\//, "").replace(/\/$/, ""))
  );
  for (const host of Object.keys(CONNECT_JUSTIFICATIONS)) {
    assert.ok(
      granted.has(host),
      "CONNECT_JUSTIFICATIONS documents " +
        host +
        " but connect-src no longer allows it - drop the stale entry"
    );
  }
});

test("the page cannot be framed, base-tag hijacked, or plugin-embedded", () => {
  assert.deepEqual(d["base-uri"], ["'self'"]);
  assert.deepEqual(
    d["frame-ancestors"],
    ["'none'"],
    "a signed-in study dashboard must not be frameable"
  );
  assert.ok(d["object-src"], "object-src must be set to 'none'");
  assert.deepEqual(d["object-src"], ["'none'"]);
});

test("frame-src allows only the sandboxed same-origin blob: PDF preview", () => {
  // The local-files / certificates widgets preview a stored PDF in a sandboxed
  // iframe (sandbox="allow-scripts", no allow-same-origin) whose src is a
  // same-origin blob: URL. frame-src must allow exactly 'self' + blob: — no
  // remote origin may be framed, and frame-ancestors 'none' still prevents the
  // dashboard itself from being framed.
  const frame = d["frame-src"] || [];
  assert.deepEqual(frame, ["'self'", "blob:"], "frame-src must stay 'self' + blob:");
});

test("form-action and worker/manifest sources are constrained", () => {
  assert.deepEqual(d["form-action"], ["'self'"], "nothing in the app posts a form off-site");
  const worker = d["worker-src"] || [];
  assert.ok(worker.includes("'self'"));
  assert.ok(worker.includes("blob:"), "widgets create workers from blob: URLs");
});

test("upgrade-insecure-requests is not sneaking in a plaintext origin", () => {
  // Netlify terminates TLS; adding this would rewrite local dev URLs.
  const sources = (d["default-src"] || []).concat(d["connect-src"] || []);
  assert.ok(!sources.some(source => source.startsWith("http://")), "no http:// source is allowed");
});

test("the security headers that go with a CSP are present", () => {
  for (const header of ["X-Content-Type-Options", "Referrer-Policy"]) {
    assert.match(toml, new RegExp(header + "\\s*="), header + " must be sent");
  }
});

if (failures.length) {
  console.error("\n" + failures.length + " failing, " + passed + " passing");
  process.exit(1);
}
console.log("\nAll " + passed + " CSP assertions passed.");
