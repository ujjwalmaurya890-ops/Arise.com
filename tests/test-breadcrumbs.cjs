/**
 * tests/test-breadcrumbs.cjs
 * ---------------------------------------------------------------------------
 * Coverage for contextual breadcrumbs (src/breadcrumbs.js): trail derivation,
 * semantic markup, overflow collapsing, safe escaping, click delegation and
 * state synchronisation.
 *
 * Run: node tests/test-breadcrumbs.cjs
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "..");
const sources = ["navigation-registry.js", "navigation-state.js", "breadcrumbs.js"].map(name =>
  fs.readFileSync(path.join(root, "src", name), "utf8")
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

function boot() {
  const dom = new JSDOM('<!doctype html><html><body><div id="crumbs"></div></body></html>', {
    url: "https://example.test/",
    runScripts: "dangerously"
  });
  sources.forEach(code => dom.window.eval(code));
  return dom.window;
}

function testResolveTrail() {
  const win = boot();
  const crumbs = win.AriseBreadcrumbs;
  assert(crumbs.version === "1.0.0", "version is exposed");

  let trail = crumbs.resolveTrail("dashboard");
  assert(trail.length === 1 && trail[0].id === "dashboard", "dashboard has a single crumb");

  trail = crumbs.resolveTrail("dsa");
  assert(
    trail.map(item => item.id).join(">") === "dashboard>dsa",
    "a top-level destination has a Home trail"
  );
  assert(trail[0].label === "Home", "the first crumb is labelled Home");

  win.AriseNavRegistry.register({
    id: "deep-tool",
    label: "Deep Tool",
    parent: "dsa",
    nav: false
  });
  trail = crumbs.resolveTrail("deep-tool");
  assert(
    trail.map(item => item.id).join(">") === "dashboard>dsa>deep-tool",
    "a nested destination includes its parent"
  );

  trail = crumbs.resolveTrail("unknown");
  assert(
    trail.length === 2 && trail[1].label === "unknown",
    "unknown destinations still produce a trail"
  );
}

function testRenderSemantics() {
  const win = boot();
  const crumbs = win.AriseBreadcrumbs;
  const host = win.document.getElementById("crumbs");

  assert(crumbs.render(host, { activeId: "dashboard" }) === true, "render reports success");
  assert(host.querySelector("[data-empty]") !== null, "dashboard breadcrumbs collapse");
  assert(host.getAttribute("data-arise-breadcrumbs-empty") === "true", "empty marker is set");
  assert(host.hidden === true, "empty host is hidden before it can shift the route");

  assert(crumbs.render(host, { activeId: "dsa" }) === true, "render on a real destination");
  assert(host.hidden === false, "visible destination host is restored");
  assert(host.querySelector('nav[aria-label="Breadcrumb"]') !== null, "semantic nav landmark");
  assert(host.querySelector("ol.arise-breadcrumbs-list") !== null, "ordered list markup");
  assert(host.querySelectorAll(".arise-breadcrumbs-link").length === 1, "Home is navigable");
  const current = host.querySelector('[aria-current="page"]');
  assert(current && current.textContent === "DSA Tracker", "current crumb is marked");
  assert(host.querySelector("[data-empty]") === null, "empty marker is cleared");
  assert(
    host.getAttribute("data-arise-breadcrumbs-empty") === null,
    "empty host attribute cleared"
  );
}

function testOverflowAndEscaping() {
  const win = boot();
  const crumbs = win.AriseBreadcrumbs;
  const host = win.document.getElementById("crumbs");
  win.AriseNavRegistry.register({ id: "level-1", label: "Level 1", parent: "dsa", nav: false });
  win.AriseNavRegistry.register({
    id: "level-2",
    label: '<img src=x onerror="alert(1)">',
    parent: "level-1",
    nav: false
  });
  win.AriseNavRegistry.register({ id: "level-3", label: "Level 3", parent: "level-2", nav: false });

  const trail = crumbs.resolveTrail("level-3");
  crumbs.render(host, { trail: trail, maxItems: 3 });
  assert(host.querySelector("details.arise-breadcrumbs-details") !== null, "long trails collapse");
  assert(host.querySelector(".arise-breadcrumbs-menu") !== null, "overflow menu is present");
  assert(host.querySelectorAll("img").length === 0, "labels are escaped, not injected");
  const escaped = host.querySelector('.arise-breadcrumbs-link[data-arise-nav="level-2"]');
  assert(
    escaped && escaped.textContent.indexOf("<img src=x") === 0,
    "escaped crumb label is rendered as inert text"
  );
  const current = host.querySelector('[aria-current="page"]');
  assert(current && current.textContent === "Level 3", "the final crumb remains current");
}

function testClickDelegationAndStateSync() {
  const win = boot();
  const crumbs = win.AriseBreadcrumbs;
  const host = win.document.getElementById("crumbs");
  let navigated = null;
  win.ArisePalette = {
    go(id, options) {
      navigated = { id: id, options: options };
      return true;
    }
  };

  assert(crumbs.mount(host, { activeId: "dsa" }) === true, "mount succeeds");
  const home = host.querySelector('.arise-breadcrumbs-link[data-arise-nav="dashboard"]');
  assert(home !== null, "Home crumb carries its destination id");
  home.dispatchEvent(new win.MouseEvent("click", { bubbles: true, cancelable: true }));
  assert(
    navigated && navigated.id === "dashboard" && navigated.options.source === "breadcrumb",
    "a crumb activation delegates to the registry"
  );

  win.AriseNavState.setActive("analytics");
  const current = host.querySelector('[aria-current="page"]');
  assert(current && current.textContent === "Analytics", "state changes refresh breadcrumbs");

  crumbs.destroy();
  navigated = null;
  home.dispatchEvent(new win.MouseEvent("click", { bubbles: true, cancelable: true }));
  assert(navigated === null, "destroy removes the delegated click listener");
}

function main() {
  testResolveTrail();
  testRenderSemantics();
  testOverflowAndEscaping();
  testClickDelegationAndStateSync();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}

main();
