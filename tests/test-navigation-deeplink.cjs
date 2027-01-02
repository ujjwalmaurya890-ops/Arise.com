/**
 * tests/test-navigation-deeplink.cjs
 * ---------------------------------------------------------------------------
 * Coverage for URL deep links and browser history (src/navigation-deeplink.js):
 * hash/query parsing, destination validation, history push/replace, popstate
 * back/forward and non-interference with TOC anchors.
 *
 * Run: node tests/test-navigation-deeplink.cjs
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "..");
const sources = ["navigation-registry.js", "navigation-state.js", "navigation-deeplink.js"].map(
  name => fs.readFileSync(path.join(root, "src", name), "utf8")
);

let passed = 0;
let failed = 0;
function assert(condition, message) {
  if (condition) passed += 1;
  else {
    failed += 1;
    console.error("FAIL:", message);
  }
}

function boot(url) {
  const dom = new JSDOM(
    '<!doctype html><html><body><main id="arise-main"><nav id="arise-desktop-nav"></nav></main></body></html>',
    { url: url || "https://example.test/", runScripts: "dangerously" }
  );
  const win = dom.window;
  win.eval(sources[0]);
  win.eval(sources[1]);
  let lastNav = null;
  win.ArisePalette = {
    go(id, options) {
      lastNav = { id: id, options: options };
      win.AriseNavState.setActive(id, { source: options && options.source });
      return true;
    }
  };
  win.__deeplinkNav = () => lastNav;
  win.eval(sources[2]);
  if (win.document.readyState === "loading") {
    win.document.dispatchEvent(new win.Event("DOMContentLoaded"));
  }
  // Simulate the loader's core-ready event so boot deep links resolve without
  // waiting for the 350 ms fallback.
  win.dispatchEvent(new win.Event("arise:widgets-ready"));
  return win;
}

function testParsingAndValidation() {
  const win = boot();
  const dl = win.AriseNavDeeplink;
  assert(dl.version === "1.0.0", "version is exposed");
  assert(dl.parse("#/dsa").id === "dsa", "hash routes resolve");
  assert(dl.parse("#nav=notes").id === "notes", "legacy hash param resolves");
  assert(dl.parse("?nav=analytics").id === "analytics", "query param resolves");
  assert(dl.parse("#/dsa/intro").section === "intro", "a section anchor is preserved");
  assert(dl.parse("#/not-a-destination") === null, "unknown ids are refused");
  assert(dl.parse("#section-3") === null, "TOC anchors are not treated as routes");
  assert(dl.parse("#/<script>") === null, "unsafe strings are refused");
  assert(dl.hrefFor("dsa") === "#/dsa", "hrefFor emits a canonical hash");
  assert(dl.hrefFor("unknown") === null, "hrefFor refuses unknown ids");
}

function testBootDeepLink() {
  const win = boot("https://example.test/#/dsa");
  return new Promise(resolve => {
    setTimeout(() => {
      const nav = win.__deeplinkNav();
      assert(nav && nav.id === "dsa", "a boot URL activates its destination");
      assert(nav.options.source === "deeplink", "the navigation source is recorded as deeplink");
      assert(win.AriseNavState.getActive() === "dsa", "state follows the deep link");
      win.AriseNavDeeplink.destroy();
      resolve();
    }, 120);
  });
}

function testUrlSyncAndHistory() {
  const win = boot();
  const dl = win.AriseNavDeeplink;
  const state = win.AriseNavState;

  state.setActive("dsa", { source: "palette" });
  assert(win.location.hash === "#/dsa", "user navigation is reflected in the URL");
  state.setActive("notes", { source: "breadcrumb" });
  assert(win.location.hash === "#/notes", "breadcrumb navigation pushes a shareable URL");

  // Simulate browser Back: the hash changes to the earlier entry and popstate fires.
  win.history.replaceState(null, "", "#/dsa");
  win.dispatchEvent(new win.Event("popstate"));
  assert(state.getActive() === "dsa", "popstate restores the previous destination");
  assert(win.__deeplinkNav().options.source === "history", "history navigation is tagged");

  // A history-driven active change must not push another URL entry.
  assert(win.location.hash === "#/dsa", "history activation does not rewrite the URL");
  dl.destroy();
}

function testManualHashChange() {
  const win = boot();
  const state = win.AriseNavState;
  win.location.hash = "#/analytics";
  win.dispatchEvent(new win.Event("hashchange"));
  assert(state.getActive() === "analytics", "a manual hash edit navigates");
  assert(win.__deeplinkNav().options.source === "history", "manual hash edits do not push");
  win.AriseNavDeeplink.destroy();
}

function testDomSourceDoesNotClobberDeepLink() {
  const win = boot("https://example.test/#/notes");
  // This is the shell's initial selection, published before the boot attempt.
  win.AriseNavState.setActive("dashboard", { source: "dom" });
  return new Promise(resolve => {
    setTimeout(() => {
      assert(win.location.hash === "#/notes", "boot deep link is intact");
      assert(
        win.AriseNavState.getActive() === "notes",
        "the explicit boot destination wins over initial DOM state"
      );
      // Once boot is complete, a real DOM-driven navigation must still update
      // the URL instead of being suppressed forever.
      win.AriseNavState.setActive("analytics", { source: "dom" });
      assert(win.location.hash === "#/analytics", "later DOM navigation updates the URL");
      win.AriseNavDeeplink.destroy();
      resolve();
    }, 120);
  });
}

function testSectionDeepLink() {
  const win = boot("https://example.test/#/dsa/intro");
  const target = win.document.createElement("section");
  target.id = "intro";
  win.document.querySelector("main").appendChild(target);
  win.__scrolledSections = [];
  win.Element.prototype.scrollIntoView = function () {
    win.__scrolledSections.push(this.id);
  };
  return new Promise(resolve => {
    setTimeout(() => {
      assert(win.AriseNavState.getActive() === "dsa", "section link opens its destination");
      assert(win.location.hash === "#/dsa/intro", "section link keeps the section in the URL");
      assert(
        win.__scrolledSections.indexOf("intro") !== -1,
        "section link scrolls to the requested element"
      );
      win.AriseNavDeeplink.destroy();
      win.close();
      resolve();
    }, 120);
  });
}

function testWidgetSectionDeepLink() {
  const win = boot("https://example.test/#/dsa/problems");
  const tab = win.document.createElement("button");
  tab.setAttribute("data-wnav-id", "problems");
  tab.setAttribute("aria-controls", "problems-panel");
  const panel = win.document.createElement("div");
  panel.id = "problems-panel";
  panel.setAttribute("data-wnav-panel", "problems");
  panel.hidden = true;
  let clicks = 0;
  tab.addEventListener("click", () => {
    clicks += 1;
    tab.setAttribute("aria-selected", "true");
    panel.hidden = false;
  });
  win.document.querySelector("main").append(tab, panel);
  win.__scrolledSections = [];
  win.Element.prototype.scrollIntoView = function () {
    win.__scrolledSections.push(this.id);
  };
  return new Promise(resolve => {
    setTimeout(() => {
      assert(clicks === 1, "section link activates the matching widget tab");
      assert(
        win.__scrolledSections.indexOf("problems-panel") !== -1,
        "section link scrolls to the activated tab panel"
      );
      win.AriseNavDeeplink.destroy();
      win.close();
      resolve();
    }, 120);
  });
}

function testQueryBoundary() {
  const win = boot("https://example.test/?notnav=dsa");
  assert(win.AriseNavDeeplink.read() === null, "a different query key is not a nav parameter");
  win.AriseNavDeeplink.destroy();
  win.close();
}

function testQueryNavigationCleanup() {
  const win = boot("https://example.test/?nav=analytics&view=compact");
  return new Promise(resolve => {
    setTimeout(() => {
      win.AriseNavState.setActive("dsa", { source: "palette" });
      assert(win.location.hash === "#/dsa", "query navigation writes a hash route");
      assert(win.location.search === "?view=compact", "only the stale nav parameter is removed");
      win.AriseNavDeeplink.destroy();
      win.close();
      resolve();
    }, 120);
  });
}

async function main() {
  testParsingAndValidation();
  await testBootDeepLink();
  testUrlSyncAndHistory();
  testManualHashChange();
  await testDomSourceDoesNotClobberDeepLink();
  await testSectionDeepLink();
  await testWidgetSectionDeepLink();
  testQueryBoundary();
  await testQueryNavigationCleanup();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}

main();
