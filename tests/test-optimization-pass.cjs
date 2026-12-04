"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
// Reduced-motion handling lives in the extracted boot script now that inline
// scripts are gone, so the checks below look at both files.
const bootMotion = fs.readFileSync(path.join(root, "src/boot/perf-lite.js"), "utf8");
// The pre-paint style blocks were extracted to styles/shell-overrides.css so the
// shell HTML is not re-sent inline on every navigation; the "shell" surface is
// therefore html + that sheet + the boot script.
const shellCss = fs.readFileSync(path.join(root, "styles/shell-overrides.css"), "utf8");
const shell = html + "\n" + shellCss + "\n" + bootMotion;
const bridge = fs.readFileSync(path.join(root, "src/cloud/storage-bridge.js"), "utf8");
const utils = fs.readFileSync(path.join(root, "src/widget-shared-utils.js"), "utf8");

assert.match(
  html,
  /<div class="cloud-brand"><span class="arise-brand-mark" aria-hidden="true">A<\/span><span>Arise<\/span><\/div>/
);
assert.doesNotMatch(html, /<img\b/, "the gate chrome renders a text brand mark, not an image");
assert.match(shell, /prefers-reduced-motion: reduce/);
assert.match(shell, /classList\.add\("reduce-motion"\)/);
assert.match(shell, /arise-skip-link:focus,\.arise-skip-link:focus-visible/);
assert.match(bridge, /CustomEvent\("arise:storage-quota"/);
assert.match(utils, /addEventListener\("arise:storage-quota"/);
assert.doesNotMatch(bridge, /FIREBASE_SERVICE_ACCOUNT|BEGIN PRIVATE KEY/);
console.log(
  "optimization-pass: text brand mark, reduced-motion class, quota event, skip-link focus"
);
