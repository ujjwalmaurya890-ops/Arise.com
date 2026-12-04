#!/usr/bin/env node
"use strict";

/**
 * Regression suite for the 2026-11-30 motion / stability overhaul.
 *
 * Each assertion fails on the pre-overhaul tree and passes after it:
 *   1. Motion timing has a single source of truth (design-system.css aliases the
 *      central tokens instead of re-declaring raw values that silently won the
 *      cascade because it loads after animation-upgrade.css).
 *   2. The dead .arise-skel-* skeleton kit (and its permanent will-change) is gone.
 *   3. The command palette has one entrance system (animation-upgrade.css §7),
 *      not a duplicate keyframe pair + permanent will-change in the premium sheet.
 *   4. perf-lite drops the decorative .progress-fill sheen.
 *   5. flashSuccess restores the real button label after a labelled flash.
 *   6. The CSP allows the sandboxed same-origin blob: PDF preview (frame-src) and
 *      reading those blobs back (connect-src), without widening script/img/default.
 */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
const read = rel => fs.readFileSync(path.join(ROOT, rel), "utf8");

let passed = 0;
let failed = 0;
function ok(cond, label) {
  if (cond) {
    passed++;
    console.log("  ok  " + label);
  } else {
    failed++;
    console.error("  FAIL  " + label);
  }
}
const tick = ms => new Promise(r => setTimeout(r, ms));

(async function main() {
  const animCss = read("styles/animation-upgrade.css");
  const designCss = read("styles/design-system.css");
  const saasCss = read("styles/saas-upgrade.css");
  const premiumCss = read("styles/premium-productivity-features.css");
  const indexHtml = read("index.html");
  const animJs = read("src/animation-upgrade.js");

  // 1. Single source of truth for motion timing -----------------------------
  ok(
    animCss.includes("--motion-fast:") && animCss.includes("--motion-normal:"),
    "animation-upgrade.css owns the central duration ladder"
  );
  ok(
    !/--motion-fast:\s*\d/.test(designCss),
    "design-system.css no longer re-declares a raw --motion-fast value"
  );
  ok(
    !/--ease-standard:\s*cubic-bezier/.test(designCss),
    "design-system.css no longer re-declares --ease-standard (central token owns it)"
  );
  ok(
    /--motion-standard:\s*var\(--motion-normal/.test(designCss),
    "design-system.css --motion-standard aliases the central --motion-normal token"
  );
  ok(
    /--motion-slow:\s*var\(--motion-enter/.test(designCss),
    "design-system.css --motion-slow aliases the central --motion-enter token"
  );
  ok(
    designCss.includes("--motion-standard:") && designCss.includes("--motion-slow:"),
    "legacy motion token names remain defined for backward compatibility"
  );

  // 2. Dead skeleton kit removed -------------------------------------------
  ok(
    !saasCss.includes("ariseSkelPulse"),
    "dead ariseSkelPulse keyframes removed from saas-upgrade.css"
  );
  ok(
    !saasCss.includes(".arise-skel-bar"),
    "dead .arise-skel-* skeleton kit removed from saas-upgrade.css"
  );
  ok(
    !/will-change:\s*transform/.test(saasCss),
    "no permanent will-change:transform remains in saas-upgrade.css"
  );
  ok(
    animCss.includes(".arise-mount-skeleton"),
    "the live mount skeleton (.arise-mount-skeleton) is still defined by animation-upgrade.css"
  );

  // 3. One command-palette entrance system ----------------------------------
  ok(
    !premiumCss.includes("uppDialogPopIn"),
    "duplicate uppDialogPopIn keyframe removed from premium sheet"
  );
  ok(
    !premiumCss.includes("uppOverlayFadeIn"),
    "duplicate uppOverlayFadeIn keyframe removed from premium sheet"
  );
  ok(
    !/will-change:\s*transform,\s*opacity/.test(premiumCss),
    "permanent will-change:transform,opacity removed from the command dialog"
  );
  ok(
    /#upp-command-overlay[\s\S]{0,200}transition:/.test(animCss),
    "animation-upgrade.css §7 owns the command-overlay entrance/exit transition"
  );

  // 4. perf-lite drops the decorative progress sheen ------------------------
  // The rule now ships in the pre-paint stylesheet index.html links (the inline
  // <style> blocks were extracted so the shell HTML is not re-sent on every
  // navigation). Either location satisfies the assertion.
  const prePaintCss =
    indexHtml +
    "\n" +
    fs.readFileSync(path.join(__dirname, "..", "styles", "shell-overrides.css"), "utf8");
  ok(
    /\.perf-lite\s+\.progress-fill::after\s*\{\s*animation:\s*none/.test(prePaintCss),
    "perf-lite suppresses the decorative .progress-fill::after shimmer"
  );

  // 5. No dead theme observer ------------------------------------------------
  ok(
    !animJs.includes("watchThemeSwitches"),
    "the no-op theme MutationObserver (watchThemeSwitches) was removed"
  );

  // 6. CSP allows the sandboxed blob: PDF preview ---------------------------
  const { CONTENT_SECURITY_POLICY } = require(path.join(ROOT, "server/http-policy.cjs"));
  ok(
    /frame-src 'self' blob:/.test(CONTENT_SECURITY_POLICY),
    "CSP frame-src allows the sandboxed same-origin blob: PDF preview"
  );
  ok(
    /connect-src 'self' blob:/.test(CONTENT_SECURITY_POLICY),
    "CSP connect-src allows reading back same-origin blob: URLs"
  );
  ok(
    /script-src 'self';/.test(CONTENT_SECURITY_POLICY) &&
      /default-src 'self';/.test(CONTENT_SECURITY_POLICY),
    "CSP script-src and default-src remain 'self' (no widening)"
  );
  ok(
    read("netlify.toml").includes(CONTENT_SECURITY_POLICY) &&
      read("vercel.json").includes(CONTENT_SECURITY_POLICY),
    "netlify.toml and vercel.json carry the identical CSP"
  );

  // 7. flashSuccess behaviour (jsdom) ---------------------------------------
  {
    const dom = new JSDOM(
      "<!doctype html><html><body><button id='b'>Save changes</button><button id='c'>Copy</button></body></html>",
      { url: "https://arise.example.test/", pretendToBeVisual: true, runScripts: "outside-only" }
    );
    const w = dom.window;
    w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    w.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    w.eval(animJs);
    const api = w.AriseAnimationUpgrade;

    const b = w.document.getElementById("b");
    api.flashSuccess(b, "Saved ✓");
    ok(
      b.textContent === "Saved ✓" && b.getAttribute("data-uxa-success") === "true",
      "flashSuccess shows the success label and marks data-uxa-success"
    );
    await tick(1500);
    ok(
      b.textContent === "Save changes" && !b.hasAttribute("data-uxa-success"),
      "flashSuccess restores the original label and clears the success state"
    );

    const c = w.document.getElementById("c");
    api.flashSuccess(c); // no label
    await tick(1500);
    ok(c.textContent === "Copy", "flashSuccess without a label never alters the button text");
    dom.window.close();
  }

  console.log("\n" + passed + " passed, " + failed + " failed");
  process.exit(failed > 0 ? 1 : 0);
})().catch(err => {
  console.error(err);
  process.exit(1);
});
