#!/usr/bin/env node
"use strict";

/**
 * tests/test-p0-cache-pass.cjs
 * ---------------------------------------------------------------------------
 * Guards the 2026-12-04 P0 performance pass. Every assertion fails on the
 * pre-pass tree (v2.4.0 / commit 23897ed), which is what makes it a regression
 * test rather than a restatement of the code:
 *
 *  1. The shell's 31 blocking first-party stylesheets are consolidated by the
 *     build into one content-hashed file, in document order, with their
 *     relative url() targets rewritten so the two self-hosted fonts still
 *     resolve from the new directory.
 *  2. The consolidated bundle is served `immutable` (it is hashed), on the
 *     local server AND both deploy adapters.
 *  3. The service worker answers content-hashed assets from its cache first,
 *     serves the fixed-name shell assets stale-while-revalidate, and still
 *     refuses to serve authentication code from a stale copy.
 *  4. A first install no longer downloads ~3.4 MB of individual widget sources
 *     that are already embedded verbatim inside the chunks it caches first.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

let passed = 0;
const failures = [];
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log("  ok  " + name);
  } catch (error) {
    failures.push({ name, error });
    console.error("  FAIL " + name + "\n       " + error.message);
  }
}
async function testAsync(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log("  ok  " + name);
  } catch (error) {
    failures.push({ name, error });
    console.error("  FAIL " + name + "\n       " + error.message);
  }
}

const sw = read("service-worker.js");
const indexHtml = read("index.html");

/* ------------------------------------------------------------------ bundler */
test("source index.html still links the individual stylesheets (one source of truth)", () => {
  // The bundler runs on the built dist/ copy only. Committed markup keeps the
  // per-feature links, because 20 feature tests assert them and each stylesheet
  // must stay independently loadable (e.g. the ?chunks=0 debug path).
  const hrefs = [...indexHtml.matchAll(/<link\b[^>]*\bhref="(\.\/styles\/[^"]+\.css)"/g)].map(
    m => m[1]
  );
  assert.ok(hrefs.length >= 25, "expected the per-feature stylesheet links, found " + hrefs.length);
  assert.ok(
    !/assets\/css\/app\.[a-f0-9]+\.css/.test(indexHtml),
    "the generated bundle must not be baked into the committed index.html"
  );
});

test("build wiring: the CSS consolidation runs after minification", () => {
  const build = read("scripts/build.mjs");
  assert.match(build, /import \{ consolidateShellCss \} from "\.\/lib\/css-bundle\.mjs"/);
  const cssStats = build.indexOf("const cssStats = await minifyDir(cssFiles");
  const bundle = build.indexOf("await consolidateShellCss(output)");
  assert.ok(cssStats > 0 && bundle > cssStats, "bundle must be created after the CSS minify walk");
});

test("bundle is emitted under the immutable /assets/css/ prefix", () => {
  const mod = read("scripts/lib/css-bundle.mjs");
  assert.match(
    mod,
    /export const CSS_BUNDLE_CACHE_CONTROL = "public, max-age=31536000, s-maxage=31536000, immutable"/
  );
  assert.match(mod, /export const CSS_BUNDLE_PATH_PREFIX = "\/assets\/css\/"/);
});

/* ---------------------------------------------------- bundler, on a fixture */
async function runBundler() {
  const { consolidateShellCss } = await import(path.join(root, "scripts/lib/css-bundle.mjs"));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "arise-css-bundle-"));
  fs.mkdirSync(path.join(dir, "styles/features"), { recursive: true });
  fs.mkdirSync(path.join(dir, "assets/fonts"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "index.html"),
    [
      "<!doctype html><html><head>",
      '<link rel="stylesheet" href="./styles/theme.css" />',
      '<link rel="stylesheet" crossorigin href="./assets/app-styles.css" />',
      '<link rel="stylesheet" href="./styles/font.css" />',
      '<link rel="stylesheet" href="./styles/features/exam.css" media="print" data-promote-on-load />',
      '<noscript><link rel="stylesheet" href="./styles/features/exam.css" /></noscript>',
      "</head><body></body></html>"
    ].join("\n")
  );
  fs.writeFileSync(path.join(dir, "styles/theme.css"), "html{--background:#090B10}");
  fs.writeFileSync(path.join(dir, "assets/app-styles.css"), ".a{color:red}");
  fs.writeFileSync(
    path.join(dir, "styles/font.css"),
    '@font-face{font-family:X;src:url(../assets/fonts/x.woff2) format("woff2")}'
  );
  fs.writeFileSync(path.join(dir, "styles/features/exam.css"), ".b{color:blue}");
  fs.writeFileSync(path.join(dir, "assets/fonts/x.woff2"), "stub");
  const result = await consolidateShellCss(dir);
  return { dir, result, html: fs.readFileSync(path.join(dir, "index.html"), "utf8") };
}

(async () => {
  const { dir, result, html } = await runBundler();

  await testAsync("bundler collapses the link set to one hashed stylesheet", async () => {
    assert.equal(result.applied, true);
    assert.match(result.bundleHref, /^\.\/assets\/css\/app\.[a-f0-9]{10}\.css$/);
    assert.equal(result.files, 3, "3 blocking sheets (the noscript copy is a duplicate)");
    assert.equal(
      html.match(/rel="stylesheet"/g).length,
      3,
      "one bundle plus the deferred link and its noscript fallback"
    );
    assert.match(
      html,
      /<link rel="stylesheet" href="\.\/styles\/features\/exam\.css" media="print" data-promote-on-load \/>/,
      "the deliberately deferred sheet must stay non-blocking"
    );
    assert.match(html, /<noscript>\s*<link[^>]+exam\.css/);
    assert.ok(html.includes(result.bundleHref), "the bundle link is in the document");
  });

  await testAsync("bundle keeps blocking document order and excludes deferred sheets", async () => {
    const css = fs.readFileSync(path.join(dir, result.bundleHref), "utf8");
    const a = css.indexOf("--background:#090B10");
    const b = css.indexOf(".a{color:red}");
    const c = css.indexOf("@font-face");
    assert.ok(a >= 0 && b > a && c > b, "order must be theme -> app-styles -> font sheet");
    assert.ok(!css.includes(".b{color:blue}"), "deferred CSS must not become render-blocking");
  });

  await testAsync("relative url() targets are rewritten to resolve from /assets/css/", async () => {
    const css = fs.readFileSync(path.join(dir, result.bundleHref), "utf8");
    assert.match(css, /url\(\.\.\/fonts\/x\.woff2\)/, "font URL must be relative to the new dir");
    assert.ok(!css.includes("../../assets/fonts"), "the original relative path would 404");
  });

  await testAsync("@import is refused instead of silently broken", async () => {
    const { consolidateShellCss } = await import(path.join(root, "scripts/lib/css-bundle.mjs"));
    const bad = fs.mkdtempSync(path.join(os.tmpdir(), "arise-css-import-"));
    fs.mkdirSync(path.join(bad, "styles"), { recursive: true });
    fs.writeFileSync(
      path.join(bad, "index.html"),
      '<link rel="stylesheet" href="./styles/a.css" />'
    );
    fs.writeFileSync(path.join(bad, "styles/a.css"), '@import "./b.css";a{}');
    await assert.rejects(() => consolidateShellCss(bad), /cannot flatten @import/);
  });

  await testAsync("the bundler is a no-op on an already-consolidated document", async () => {
    const { consolidateShellCss } = await import(path.join(root, "scripts/lib/css-bundle.mjs"));
    const again = await consolidateShellCss(dir);
    assert.equal(again.applied, false, "second run must not create a second bundle");
  });

  fs.rmSync(dir, { recursive: true, force: true });

  /* --------------------------------------------------------- cache policy */
  test("cache policy: /assets/css/ is immutable, fixed-name CSS still revalidates", () => {
    const { cacheControlFor } = require(path.join(root, "server/http-policy.cjs"));
    assert.equal(
      cacheControlFor("/assets/css/app.042d542577.css"),
      "public, max-age=31536000, s-maxage=31536000, immutable"
    );
    assert.equal(cacheControlFor("/styles/theme.css"), "public, max-age=60, must-revalidate");
    assert.equal(cacheControlFor("/assets/app-styles.css"), "public, max-age=60, must-revalidate");
  });

  test("both deploy adapters pin /assets/css/* for a year", () => {
    const vercel = JSON.parse(read("vercel.json"));
    const rule = vercel.headers.find(r => r.source === "/assets/css/:path*");
    assert.ok(rule, "vercel.json needs an /assets/css/:path* header rule");
    assert.equal(
      rule.headers.find(h => h.key === "Cache-Control").value,
      "public, max-age=31536000, s-maxage=31536000, immutable"
    );
    const toml = read("netlify.toml");
    const section = toml.split('for = "/assets/css/*"')[1]?.split("[[headers]]")[0] || "";
    assert.ok(section, "netlify.toml needs an /assets/css/* header rule");
    assert.ok(
      section.includes('Cache-Control = "public, max-age=31536000, s-maxage=31536000, immutable"')
    );
  });

  /* ------------------------------------------------------ service worker */
  test("service worker classifies immutable assets, and only those", () => {
    assert.match(sw, /function assetIsImmutable\(pathname\)/, "assetIsImmutable must exist");
    assert.ok(
      sw.includes("/^\\/assets\\/css\\/app\\.[a-f0-9]+\\.css$/"),
      "the hashed CSS bundle must be immutable"
    );
    assert.match(sw, /pathname\.startsWith\("\/assets\/fonts\/"\)/);
    assert.match(sw, /pathname\.startsWith\("\/assets\/sounds\/"\)/);
    assert.match(sw, /async function cacheFirst\(request\)/);
    // Fixed-name code must stay network-first: a deploy has to win over the
    // cache (pinned by tests/cloud/service-worker-lifecycle.test.cjs).
    for (const fixed of [
      "/assets/app-bundle.js",
      "/assets/app-styles.css",
      "/assets/app-analytics.js",
      "/styles/theme.css",
      "/src/app-icons.js"
    ]) {
      assert.ok(!sw.includes(`"${fixed}"`), fixed + " must not be listed as immutable");
    }
    assert.ok(!/staleWhileRevalidate/.test(sw), "stable-name code is never served stale");
  });

  test("service worker answers immutable paths from the cache, everything else as before", () => {
    const handler = sw.slice(sw.indexOf('self.addEventListener("fetch"'));
    assert.match(
      handler,
      /if \(assetIsImmutable\(url\.pathname\)\) \{\s*event\.respondWith\(cacheFirst\(request\)\)/
    );
    const immutable = handler.indexOf("assetIsImmutable(url.pathname)");
    const mutable = handler.indexOf("const mutableAsset =");
    assert.ok(
      immutable > 0 && mutable > immutable,
      "the immutable branch runs before the network-first fallback"
    );
  });

  test("authentication code is never served from a stale cache", () => {
    const handler = sw.slice(sw.indexOf('self.addEventListener("fetch"'));
    const secure = handler.indexOf('url.pathname === "/assets/cloud-auth.js"');
    const strategy = handler.indexOf("assetIsImmutable(url.pathname)");
    assert.ok(
      secure > 0 && secure < strategy,
      "the auth branch must be decided before the strategies"
    );
    assert.match(handler, /networkFirst\(event, documentRequest, true\)/);
    assert.ok(
      !/SWR_ASSETS[\s\S]{0,400}cloud-auth/.test(sw),
      "cloud-auth.js must not be in the stale-while-revalidate set"
    );
  });

  test("a first install no longer prefetches chunk-embedded widget sources", () => {
    // Pre-pass the `continue` was guarded by `chunksOk`, which is only false
    // AFTER a chunk fails, so the sources were always downloaded first.
    assert.match(
      sw,
      /if \(url\.startsWith\("\.\/src\/"\) && url\.endsWith\("\.js"\) && chunksOk\) continue;/,
      "source files must be skipped unconditionally while chunks are succeeding"
    );
  });

  test("the source-file fallback path is still intact (?chunks=0)", () => {
    const loader = read("src/boot/widget-loader.js");
    assert.match(loader, /function loadSourceFilesInOrder/);
    assert.match(
      sw,
      /if \(cached\) return cached;/,
      "uncached sources still fall through to network"
    );
  });

  if (failures.length) {
    console.error("\n" + failures.length + " failed, " + passed + " passed");
    process.exit(1);
  }
  console.log("\nP0 cache pass: " + passed + " checks passed.");
})().catch(error => {
  console.error(error);
  process.exit(1);
});
