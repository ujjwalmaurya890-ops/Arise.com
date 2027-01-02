/**
 * tests/test-navigation-registry.cjs
 * ---------------------------------------------------------------------------
 * Coverage for the shared navigation registry (src/navigation-registry.js):
 * seeding, registration validation, ranked fuzzy search, categories, nested
 * destinations, resolution and the single navigation hand-off.
 *
 * Run: node tests/test-navigation-registry.cjs
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "src/navigation-registry.js"), "utf8");

let passed = 0;
let failed = 0;
function assert(condition, message) {
  if (condition) {
    passed += 1;
  } else {
    failed += 1;
    console.error("FAIL:", message);
  }
}

function boot() {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://example.test/",
    runScripts: "dangerously"
  });
  dom.window.eval(source);
  return dom.window;
}

function titles(results) {
  return results.map(result => result.entry.label);
}

function testSeedingAndRegistration() {
  const win = boot();
  const reg = win.AriseNavRegistry;
  assert(reg && reg.version === "1.0.0", "registry exposes its version");
  assert(reg.size === 20, "the canonical destination list is seeded (20)");
  assert(reg.has("dashboard") && reg.has("settings"), "known destinations are present");
  assert(reg.get("dsa").category === "Practice", "destination metadata is normalised");
  assert(typeof reg.get("dsa").route === "string", "every destination has a route");

  const before = reg.size;
  const added = reg.register({
    id: "my-widget",
    label: "My Widget",
    description: "A widget",
    category: "Tools",
    icon: "rocket",
    keywords: ["widget", "mine"]
  });
  assert(!!added && reg.size === before + 1, "a widget can register a destination");
  assert(added.route === "my-widget", "route defaults to the id");
  assert(reg.unregister("my-widget") === true && reg.size === before, "unregister removes it");
  assert(reg.unregister("my-widget") === false, "unregister is idempotent");

  assert(reg.register({ label: "no id" }) === null, "an entry without an id is rejected");
  assert(reg.register({ id: "x" }) === null, "an entry without a label is rejected");
  assert(reg.register(null) === null, "null is rejected without throwing");
  assert(
    reg.register({ id: "  spaced  ", label: "  Spaced  " }).id === "spaced",
    "ids are trimmed"
  );
}

function testSearchRanking() {
  const win = boot();
  const reg = win.AriseNavRegistry;

  assert(titles(reg.search("DSA Tracker"))[0] === "DSA Tracker", "exact label wins");
  assert(titles(reg.search("  dsa  "))[0] === "DSA Tracker", "whitespace is normalised");
  assert(titles(reg.search("DSA"))[0] === "DSA Tracker", "search is case-insensitive");

  const trackers = reg.search("tracker");
  assert(trackers.length > 1, "a broad query returns several destinations");
  assert(
    trackers[0].entry.label.indexOf("Tracker") !== -1,
    "label matches outrank secondary matches"
  );
  for (let i = 1; i < trackers.length; i++) {
    assert(trackers[i - 1].score >= trackers[i].score, "results are ranked by score");
  }
  assert(
    trackers.some(result => result.entry.id === "placement-tracker"),
    "a specific tracker is reachable by its label"
  );

  const analytics = reg.search("reports");
  assert(
    analytics.some(result => result.entry.id === "analytics"),
    "keyword matches are found"
  );

  const exact = reg.search("notes");
  const keyword = reg.search("budget");
  assert(exact[0].entry.id === "notes", "label match outranks a keyword match");
  assert(keyword[0].entry.id === "expenses", "a keyword hit resolves to its destination");

  const fuzzy = reg.search("dvlpmnt");
  assert(
    fuzzy.some(result => result.entry.id === "dev"),
    "a fuzzy subsequence still finds Development"
  );

  const none = reg.search("zzzznotathing");
  assert(none.length === 0, "a nonsense query returns no results");

  const limited = reg.search("a", { limit: 3 });
  assert(limited.length <= 3, "the result limit is respected");
}

function testCategoriesAndNesting() {
  const win = boot();
  const reg = win.AriseNavRegistry;
  const categories = reg.categories();
  ["Main", "Practice", "Academics", "Career", "Tools", "Insights", "System"].forEach(category => {
    assert(categories.indexOf(category) !== -1, "category exists: " + category);
  });
  assert(reg.byCategory("Practice").length === 4, "byCategory filters destinations");
  assert(reg.byCategory("Nope").length === 0, "an unknown category is empty");

  reg.register({ id: "backup-center", label: "Backup Center", parent: "settings", nav: false });
  const children = reg.children("settings");
  assert(
    children.length === 1 && children[0].id === "backup-center",
    "nested destinations resolve"
  );
  assert(
    reg.all({ navOnly: true }).every(entry => entry.id !== "backup-center"),
    "a child can opt out of the primary nav"
  );
}

function testResolveAndChangeEvents() {
  const win = boot();
  const reg = win.AriseNavRegistry;
  assert(reg.resolve("nope") === null, "an unknown destination does not resolve");
  assert(reg.resolve("DSA Tracker").id === "dsa", "a label resolves to its destination");
  assert(reg.resolve("  dsa ").id === "dsa", "resolution trims input");

  let events = 0;
  const off = reg.onChange(() => {
    events += 1;
  });
  reg.register({ id: "event-target", label: "Event Target" });
  reg.unregister("event-target");
  off();
  reg.register({ id: "event-target-2", label: "Event Target 2" });
  assert(events === 2, "change listeners fire for register and unregister only");
}

function testSingleNavigationHandOff() {
  const win = boot();
  const reg = win.AriseNavRegistry;
  let called = null;
  win.ArisePalette = {
    go(id, options) {
      called = { id: id, options: options };
      return true;
    }
  };
  const ok = reg.go("dsa", { source: "test" });
  assert(ok === true, "go reports success when a navigation owner handles it");
  assert(called && called.id === "dsa", "go delegates to the palette");
  assert(called.options.source === "test", "go forwards options");

  win.ArisePalette.go = () => false;
  let dispatched = false;
  win.document.addEventListener("arise:nav-go", () => {
    dispatched = true;
  });
  assert(reg.go("dsa") === true, "go falls back to a navigation event");
  assert(dispatched === true, "the fallback event is dispatched");

  assert(reg.go("does-not-exist") === false, "go refuses an unknown destination");
}

function testFallbackButtonActivation() {
  const win = boot();
  const doc = win.document;
  const nav = doc.createElement("nav");
  nav.id = "arise-desktop-nav";
  const button = doc.createElement("button");
  button.className = "nav-item";
  button.setAttribute("title", "DSA Tracker");
  let clicks = 0;
  button.addEventListener("click", () => {
    clicks += 1;
  });
  nav.appendChild(button);
  doc.body.appendChild(nav);
  win.ArisePalette = null;
  assert(win.AriseNavRegistry.go("dsa") === true, "go activates a matching nav button");
  assert(clicks === 1, "the shell's own nav button receives the activation");
}

function main() {
  testSeedingAndRegistration();
  testSearchRanking();
  testCategoriesAndNesting();
  testResolveAndChangeEvents();
  testSingleNavigationHandOff();
  testFallbackButtonActivation();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}

main();
