/**
 * tests/test-addon-wiring.cjs
 * ---------------------------------------------------------------------------
 * Registration gate for the five addons (Recall Deck, Speak Drill, Study Pod,
 * Design Drill, Markdown export).
 *
 * The features have their own behavioural suites. What those suites cannot see
 * is whether the files are actually *reachable* in production: a widget that is
 * not in the chunk manifest never loads, a store that is not in the backup
 * allowlist silently never syncs, and a data file missing from the offline
 * shell breaks the card when offline. This test is that gate.
 *
 * Run: node tests/test-addon-wiring.cjs
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const exists = file => fs.existsSync(path.join(root, file));

let passed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) passed += 1;
  else {
    failures.push(label);
    console.error("  FAIL  " + label);
  }
}

const index = read("index.html");
const manifestMatch =
  /<script type="application\/json" id="arise-widget-manifest">([\s\S]*?)<\/script>/.exec(index);
ok(!!manifestMatch, "index.html still carries the widget manifest");
const manifest = JSON.parse(manifestMatch[1]);
const scripts = manifest.scripts;

const clientFiles = [
  "./src/srs.js",
  "./src/recall-deck-widget.js",
  "./src/speak-drill-widget.js",
  "./src/design-drill-widget.js",
  "./src/study-pod-widget.js",
  "./src/markdown-export.js"
];
const styles = [
  "./styles/recall-deck.css",
  "./styles/speak-drill.css",
  "./styles/design-drill.css",
  "./styles/study-pod.css"
];

/* ------------------------------------------------------ 1. loadable in prod */
for (const file of clientFiles) {
  ok(exists(file), file + " exists on disk");
  ok(scripts.includes(file), file + " is in the widget manifest");
  const chunk = ((manifest.chunkFiles && Object.keys(manifest.chunkFiles)) || []).find(url =>
    (manifest.chunkFiles[url] || []).includes(file)
  );
  ok(!!chunk, file + " is embedded in a generated chunk");
  ok(chunk && manifest.chunks.includes(chunk), file + " maps to a chunk the loader can request");
}

ok(
  scripts.indexOf("./src/srs.js") < scripts.indexOf("./src/recall-deck-widget.js"),
  "the scheduler loads before the deck that aliases it"
);
ok(
  scripts.indexOf("./src/recall-deck-widget.js") < scripts.indexOf("./src/speak-drill-widget.js"),
  "the deck loads before Speak Drill's load-time alias"
);
ok(
  scripts.indexOf("./src/recall-deck-widget.js") < scripts.indexOf("./src/design-drill-widget.js"),
  "the deck loads before Design Drill's load-time alias"
);

/* --------------------------------------------------------------- 2. styles */
for (const file of styles) {
  ok(exists(file), file + " exists on disk");
  ok(index.includes(file), file + " is linked from index.html");
}

/* ------------------------------------------------------ 3. offline coverage */
const sw = JSON.parse(read("scripts/tools/sw-extended-base.json"));
for (const file of clientFiles.concat(styles).concat(["./assets/design-cases.json"])) {
  ok(sw.includes(file), file + " is in the offline shell list");
}
ok(exists("assets/design-cases.json"), "the design case data file ships with the app");

/* --------------------------------------------------- 4. storage registration */
const keySource = read("src/storage-keys.js");
for (const key of [
  "arise-recall-deck-v1",
  "arise-speak-drill-v1",
  "arise-design-drill-v1",
  "arise-study-pod-v1"
]) {
  ok(keySource.includes('"' + key + '"'), key + " is registered in storage-keys.js");
}

const schema = read("src/cloud/storage-schema.js");
for (const key of [
  "arise-recall-deck-v1",
  "arise-speak-drill-v1",
  "arise-design-drill-v1",
  "arise-study-pod-v1"
]) {
  ok(schema.includes('"' + key + '"'), key + " is in the cloud backup allowlist");
}

/* ---------------------------------------------------------- 5. ownership map */
const owners = {
  "src/recall-deck-widget.js": "arise-recall-deck-v1",
  "src/speak-drill-widget.js": "arise-speak-drill-v1",
  "src/design-drill-widget.js": "arise-design-drill-v1",
  "src/study-pod-widget.js": "arise-study-pod-v1"
};
const foreign = Object.values(owners);
for (const [file, ownKey] of Object.entries(owners)) {
  const source = read(file);
  const declared = /STORE_KEY\s*=\s*"([^"]+)"/.exec(source);
  ok(!!declared && declared[1] === ownKey, file + " declares its documented store key");
  const args = [...source.matchAll(/localStorage\.setItem\(\s*([^,\s)]+)/g)].map(m => m[1]);
  ok(args.length > 0, file + " persists through localStorage");
  for (const arg of new Set(args)) {
    ok(arg === "STORE_KEY", file + " writes only through STORE_KEY (" + arg + ")");
  }
  for (const other of foreign) {
    if (other === ownKey) continue;
    ok(!source.includes(other), file + " never references another addon's store (" + other + ")");
  }
}

/* --------------------------------------------------------- 6. the export door */
const backup = read("src/backup-center-widget.js");
ok(/Export Markdown vault/.test(backup), "Backup & Restore offers the Markdown export");
ok(
  /AriseMarkdownExport\.download\(/.test(backup),
  "the button calls the export module, not a copy of it"
);
ok(
  !/localStorage\.setItem/.test(read("src/markdown-export.js")),
  "the Markdown export writes nothing to storage"
);
ok(
  /window\.AriseMarkdownExport\s*=/.test(read("src/markdown-export.js")),
  "the export publishes its documented global"
);

/* ------------------------------------------------------------ 7. server side */
ok(exists("api/pod.js") && exists("netlify/functions/pod.js"), "both serverless adapters exist");
ok(
  /"pod"/.test(read("scripts/serve.mjs")),
  "the production-like local server exposes the same Pod API route"
);
ok(exists("server/pod.cjs"), "the shared pod rules module exists");
const podServer = read("server/pod.cjs");
ok(
  !/notes|applications|questionTitle|email/i.test(
    (podServer.match(/SHARED[A-Z_]*\s*=\s*\[[^\]]*\]/g) || []).join(" ")
  ),
  "the shared field list contains no private data names"
);

console.log(
  "\nAddon wiring: " +
    passed +
    " assertion" +
    (passed === 1 ? "" : "s") +
    " passed" +
    (failures.length ? ", " + failures.length + " failed" : "")
);
if (failures.length) {
  console.error(failures.map(label => " - " + label).join("\n"));
  process.exit(1);
}
