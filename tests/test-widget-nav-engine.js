"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

let passed = 0;
let failed = 0;
function assert(condition, message) {
  if (condition) passed += 1;
  else {
    failed += 1;
    console.error("FAIL:", message);
  }
}
function delay(ms = 0) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
function freshDom(body = '<div id="app"></div>') {
  const dom = new JSDOM(`<!doctype html><html><body>${body}</body></html>`, {
    url: "https://example.test/",
    runScripts: "dangerously"
  });
  const window = dom.window;
  window.__ARISE_MUTATION_BUS__ = { subscribe() {} };
  window.eval(fs.readFileSync(path.join(__dirname, "../src/widget-nav.js"), "utf8"));
  window.AriseWidgetNav.disableAutoAdopt();
  return { dom, window, document: window.document };
}
function click(window, element) {
  element.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
}
function key(window, element, keyValue) {
  element.dispatchEvent(
    new window.KeyboardEvent("keydown", { key: keyValue, bubbles: true, cancelable: true })
  );
}
function visiblePanels(host) {
  return [...host.querySelectorAll("[data-wnav-panel]")].filter(panel => !panel.hidden);
}
function render(window, nav, host, sections) {
  host.innerHTML =
    nav.navHtml() +
    sections
      .map(section =>
        nav.panelWrap(section.id, section.content || (() => `<p>${section.id} content</p>`))
      )
      .join("");
  nav.wire(host);
}

async function testInstancesKeyboardAndPersistence() {
  const { window, document } = freshDom('<div id="a"></div><div id="b"></div>');
  const sectionsA = [{ id: "a" }, { id: "b" }, { id: "c" }];
  const sectionsB = [{ id: "x" }, { id: "y" }];
  const navA = window.AriseWidgetNav.create({
    storageKey: "arise-widget-nav-test-a",
    sections: sectionsA
  });
  const navB = window.AriseWidgetNav.create({
    storageKey: "arise-widget-nav-test-b",
    sections: sectionsB
  });
  const hostA = document.getElementById("a");
  const hostB = document.getElementById("b");
  render(window, navA, hostA, sectionsA);
  render(window, navB, hostB, sectionsB);
  const input = document.createElement("input");
  input.value = "keep me";
  hostA.querySelector('[data-wnav-panel="a"]').appendChild(input);

  click(window, hostA.querySelector('[data-wnav-id="b"]'));
  assert(navA.getActive() === "b", "first instance switches to b");
  assert(navB.getActive() === "x", "second instance is independent");
  assert(
    visiblePanels(hostA).length === 1 && visiblePanels(hostA)[0].dataset.wnavPanel === "b",
    "only b is visible in first instance"
  );
  assert(visiblePanels(hostB)[0].dataset.wnavPanel === "x", "second instance panel is untouched");
  assert(window.localStorage.getItem("arise-widget-nav-test-a") === "b", "active tab is persisted");

  const activeB = hostA.querySelector('[data-wnav-id="b"]');
  key(window, activeB, "ArrowRight");
  assert(navA.getActive() === "c", "ArrowRight activates the next tab");
  key(window, hostA.querySelector('[data-wnav-id="c"]'), "Home");
  assert(navA.getActive() === "a", "Home activates the first tab");
  key(window, hostA.querySelector('[data-wnav-id="a"]'), "End");
  assert(navA.getActive() === "c", "End activates the last tab");
  click(window, hostA.querySelector('[data-wnav-id="a"]'));
  assert(
    hostA.querySelector('[data-wnav-panel="a"] input') === input,
    "switching preserves the panel DOM node"
  );
  assert(input.value === "keep me", "switching preserves input values");

  navA.destroy();
  const restored = window.AriseWidgetNav.create({
    storageKey: "arise-widget-nav-test-a",
    sections: sectionsA
  });
  const restoredHost = document.createElement("div");
  document.body.appendChild(restoredHost);
  render(window, restored, restoredHost, sectionsA);
  assert(restored.getActive() === "a", "persisted state is restored on a fresh controller");
  navB.destroy();
  restored.destroy();
}

async function testRapidSwitchSwipeAndReducedMotion() {
  const { window, document } = freshDom('<div id="app"></div>');
  const nav = window.AriseWidgetNav.create({
    animate: false,
    sections: [{ id: "a" }, { id: "b" }, { id: "c" }]
  });
  const host = document.getElementById("app");
  render(window, nav, host, [{ id: "a" }, { id: "b" }, { id: "c" }]);
  click(window, host.querySelector('[data-wnav-id="b"]'));
  click(window, host.querySelector('[data-wnav-id="c"]'));
  click(window, host.querySelector('[data-wnav-id="a"]'));
  assert(nav.getActive() === "a", "rapid clicks leave the latest active id");
  assert(
    visiblePanels(host).length === 1 && visiblePanels(host)[0].dataset.wnavPanel === "a",
    "rapid clicks never overlap panels"
  );

  const panel = host.querySelector('[data-wnav-panel="a"]');
  const start = new window.Event("touchstart", { bubbles: true });
  start.touches = [{ clientX: 220, clientY: 100 }];
  panel.dispatchEvent(start);
  const end = new window.Event("touchend", { bubbles: true });
  end.changedTouches = [{ clientX: 100, clientY: 105 }];
  panel.dispatchEvent(end);
  assert(nav.getActive() === "b", "horizontal swipe advances one tab");
  const verticalStart = new window.Event("touchstart", { bubbles: true });
  verticalStart.touches = [{ clientX: 200, clientY: 100 }];
  panel.dispatchEvent(verticalStart);
  const verticalEnd = new window.Event("touchend", { bubbles: true });
  verticalEnd.changedTouches = [{ clientX: 190, clientY: 220 }];
  panel.dispatchEvent(verticalEnd);
  assert(nav.getActive() === "b", "vertical gesture does not switch tabs");
  nav.destroy();

  const reduced = freshDom('<div id="app"></div>');
  reduced.window.matchMedia = query => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query
  });
  let animations = 0;
  reduced.window.HTMLElement.prototype.animate = function () {
    animations += 1;
    return { finished: Promise.resolve(), cancel() {} };
  };
  const reducedNav = reduced.window.AriseWidgetNav.create({
    sections: [{ id: "a" }, { id: "b" }]
  });
  const reducedHost = reduced.document.getElementById("app");
  render(reduced.window, reducedNav, reducedHost, [{ id: "a" }, { id: "b" }]);
  click(reduced.window, reducedHost.querySelector('[data-wnav-id="b"]'));
  assert(
    reducedNav.getActive() === "b" && animations === 0,
    "reduced motion switches instantly without WAAPI"
  );
  reducedNav.destroy();
}

async function testAsyncLoadingErrorsAndRetry() {
  const { window, document } = freshDom('<div id="app"></div>');
  let shouldFail = true;
  let calls = 0;
  const nav = window.AriseWidgetNav.create({
    sections: [{ id: "a" }, { id: "b" }]
  });
  const host = document.getElementById("app");
  host.innerHTML =
    nav.navHtml() +
    nav.panelWrap("a", () => "<p>A</p>") +
    nav.panelWrap("b", () => {
      calls += 1;
      return shouldFail
        ? Promise.reject(new Error("private parser detail"))
        : Promise.resolve("<p>B ready</p>");
    });
  nav.wire(host);
  click(window, host.querySelector('[data-wnav-id="b"]'));
  await delay(10);
  const panel = host.querySelector('[data-wnav-panel="b"]');
  assert(panel.querySelector('[role="alert"]'), "failed lazy panel renders an error state");
  assert(
    !panel.textContent.includes("private parser detail"),
    "error UI does not expose internal error details"
  );
  shouldFail = false;
  click(window, panel.querySelector("[data-wnav-retry]"));
  await delay(10);
  assert(panel.textContent.includes("B ready"), "retry loads the panel successfully");
  assert(calls === 2, "retry invokes the factory once more");
  nav.destroy();

  const rapid = freshDom('<div id="app"></div>');
  let resolvePanel;
  let rapidCalls = 0;
  const rapidNav = rapid.window.AriseWidgetNav.create({
    sections: [{ id: "a" }, { id: "b" }]
  });
  const rapidHost = rapid.document.getElementById("app");
  rapidHost.innerHTML =
    rapidNav.navHtml() +
    rapidNav.panelWrap("a", () => "<p>A</p>") +
    rapidNav.panelWrap("b", () => {
      rapidCalls += 1;
      return new Promise(resolve => {
        resolvePanel = resolve;
      });
    });
  rapidNav.wire(rapidHost);
  click(rapid.window, rapidHost.querySelector('[data-wnav-id="b"]'));
  click(rapid.window, rapidHost.querySelector('[data-wnav-id="a"]'));
  resolvePanel("<p>B late</p>");
  await delay(10);
  const latePanel = rapidHost.querySelector('[data-wnav-panel="b"]');
  assert(
    latePanel.hidden && latePanel.textContent.includes("B late"),
    "late async content stays hidden after rapid switching"
  );
  assert(
    !rapidHost.querySelector('[data-wnav-panel="a"]').hidden,
    "the intended active panel remains visible"
  );
  click(rapid.window, rapidHost.querySelector('[data-wnav-id="b"]'));
  assert(rapidCalls === 1, "loaded async panel is not initialized twice");
  rapidNav.destroy();
}

async function testWaapiDirectionIndicatorAndCancellation() {
  const { window, document } = freshDom('<div id="app"></div>');
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  const calls = [];
  window.HTMLElement.prototype.getClientRects = function () {
    return [{}];
  };
  Object.defineProperty(window.HTMLElement.prototype, "offsetWidth", {
    configurable: true,
    get() {
      return this.hasAttribute("data-wnav-id") ? 100 : 300;
    }
  });
  Object.defineProperty(window.HTMLElement.prototype, "offsetHeight", {
    configurable: true,
    get() {
      return 40;
    }
  });
  Object.defineProperty(window.HTMLElement.prototype, "offsetLeft", {
    configurable: true,
    get() {
      return this.hasAttribute("data-wnav-id")
        ? [...this.parentNode.querySelectorAll("[data-wnav-id]")].indexOf(this) * 120
        : 0;
    }
  });
  window.HTMLElement.prototype.animate = function (keyframes, options) {
    calls.push({ panel: this, keyframes, options });
    return { finished: Promise.resolve(), cancel() {} };
  };
  const nav = window.AriseWidgetNav.create({
    sections: [{ id: "a" }, { id: "b" }, { id: "c" }]
  });
  const host = document.getElementById("app");
  render(window, nav, host, [{ id: "a" }, { id: "b" }, { id: "c" }]);
  const indicator = host.querySelector(".wnav-indicator");
  assert(indicator.style.width === "100px", "indicator measures the active tab width");
  click(window, host.querySelector('[data-wnav-id="b"]'));
  click(window, host.querySelector('[data-wnav-id="c"]'));
  await delay(30);
  assert(calls.length >= 2, "WAAPI is used when layout and animation support exist");
  const exit = calls.find(call => call.panel.dataset.wnavPanel === "a");
  const enter = calls.find(call => call.panel.dataset.wnavPanel === "c");
  assert(exit && exit.keyframes[1].transform.includes("-8px"), "forward exit moves left");
  assert(
    enter && enter.keyframes[0].transform.includes("8px"),
    "forward enter comes from the right"
  );
  assert(
    visiblePanels(host).length === 1 && visiblePanels(host)[0].dataset.wnavPanel === "c",
    "interrupted WAAPI transitions settle on one panel"
  );
  assert(indicator.style.opacity === "1", "indicator remains visible after layout measurement");
  nav.destroy();
  assert(!host.querySelector(".wnav-indicator"), "destroy removes the owned indicator");
}

async function testAdoptedWidgetRail() {
  const { window, document } = freshDom(`
    <div id="widget">
      <div class="cp-tabs" data-wnav-adopt="true">
        <button data-tab="a" data-active="true">A</button>
        <button data-tab="b" data-active="false">B</button>
        <button data-tab="c" data-active="false">C</button>
      </div>
      <div data-tab-panel="a">A panel</div>
      <div data-tab-panel="b" hidden>B panel</div>
      <div data-tab-panel="c" hidden>C panel</div>
    </div>`);
  const rail = document.querySelector(".cp-tabs");
  const tabs = [...rail.querySelectorAll("button")];
  tabs.forEach(tab =>
    tab.addEventListener("click", () => {
      tabs.forEach(item => item.setAttribute("data-active", item === tab ? "true" : "false"));
      document.querySelectorAll("[data-tab-panel]").forEach(panel => {
        panel.hidden = panel.dataset.tabPanel !== tab.dataset.tab;
      });
    })
  );
  const handle = window.AriseWidgetNav.adopt(document.getElementById("widget"));
  assert(rail.getAttribute("role") === "tablist", "adopt supplies tablist semantics");
  assert(
    tabs.every(tab => tab.getAttribute("role") === "tab"),
    "adopt supplies tab semantics only to rail buttons"
  );
  assert(
    document.querySelector('[data-tab-panel="b"]').getAttribute("role") === "tabpanel",
    "adopt links existing panels"
  );
  assert(
    tabs[0].getAttribute("aria-controls") === document.querySelector('[data-tab-panel="a"]').id,
    "aria-controls points to the correct panel"
  );
  click(window, tabs[1]);
  await delay(20);
  assert(
    tabs[1].getAttribute("aria-selected") === "true",
    "legacy data-active state is synchronized to ARIA"
  );
  assert(
    !document.querySelector('[data-tab-panel="b"]').hidden,
    "adopt leaves panel visibility to the widget"
  );
  key(window, tabs[1], "ArrowRight");
  await delay(20);
  assert(
    tabs[2].getAttribute("data-active") === "true",
    "adopted keyboard navigation uses the widget click path"
  );
  assert(rail.querySelector(".wnav-indicator"), "adopt adds the shared indicator");
  handle.destroy();
  assert(!rail.querySelector(".wnav-indicator"), "adopt cleanup removes the indicator");

  const optedOut = freshDom(
    '<div role="tablist" data-wnav-optout="true"><button role="tab">A</button><button role="tab">B</button></div>'
  );
  optedOut.window.AriseWidgetNav.adopt(optedOut.document.body);
  assert(
    !optedOut.document.querySelector(".wnav-indicator"),
    "explicit opt-out rails are not enhanced"
  );
}

async function testHiddenPanelAnimationAndRerenderCleanup() {
  const { window, document } = freshDom('<div id="app"></div>');
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  window.HTMLElement.prototype.getClientRects = function () {
    return this.hasAttribute("hidden") ? [] : [{}];
  };
  Object.defineProperty(window.HTMLElement.prototype, "offsetWidth", {
    configurable: true,
    get() {
      return this.hasAttribute("hidden") ? 0 : 100;
    }
  });
  Object.defineProperty(window.HTMLElement.prototype, "offsetHeight", {
    configurable: true,
    get() {
      return this.hasAttribute("hidden") ? 0 : 40;
    }
  });
  const animations = [];
  window.HTMLElement.prototype.animate = function (keyframes, options) {
    animations.push({ panel: this, keyframes, options });
    return { finished: Promise.resolve(), cancel() {} };
  };
  const nav = window.AriseWidgetNav.create({
    sections: [{ id: "a" }, { id: "b" }]
  });
  const host = document.getElementById("app");
  render(window, nav, host, [{ id: "a" }, { id: "b" }]);
  click(window, host.querySelector('[data-wnav-id="b"]'));
  await delay(30);
  assert(animations.length >= 2, "a hidden incoming panel animates after being revealed");
  assert(
    animations.some(
      call => call.panel.dataset.wnavPanel === "a" && call.keyframes[1].transform.includes("-8px")
    ),
    "the visible old panel exits in the forward direction"
  );
  assert(
    animations.some(
      call => call.panel.dataset.wnavPanel === "b" && call.keyframes[0].transform.includes("8px")
    ),
    "the incoming panel enters from the forward direction"
  );
  assert(
    visiblePanels(host).length === 1 && visiblePanels(host)[0].dataset.wnavPanel === "b",
    "hidden-layout transition settles on the new panel"
  );
  nav.destroy();

  const rerender = freshDom('<div id="app"></div>');
  rerender.window.matchMedia = query => ({
    matches: query === "(any-pointer: fine)",
    media: query
  });
  const rerenderNav = rerender.window.AriseWidgetNav.create({
    animate: false,
    sections: [{ id: "a" }, { id: "b" }]
  });
  const rerenderHost = rerender.document.getElementById("app");
  render(rerender.window, rerenderNav, rerenderHost, [{ id: "a" }, { id: "b" }]);
  let rerenderError = null;
  try {
    render(rerender.window, rerenderNav, rerenderHost, [{ id: "a" }, { id: "b" }]);
  } catch (error) {
    rerenderError = error;
  }
  assert(!rerenderError, "rewiring after a full host rerender does not throw");
  assert(
    rerenderHost.querySelectorAll(".wnav-chevron-wrap").length === 1,
    "rewiring leaves one owned chevron wrapper"
  );
  rerenderNav.destroy();
}

async function testAdoptionRelationshipSafetyAndRerender() {
  const { window, document } = freshDom(`
    <div id="unrelated">
      <div class="view-tabs" role="tablist"><button role="tab">One</button><button role="tab">Two</button></div>
      <div role="tabpanel">Unrelated content</div>
    </div>
    <div id="safe">
      <div class="safe-tabs" role="tablist">
        <button role="tab" aria-controls="safe-a" aria-selected="true">A</button>
        <button role="tab" aria-controls="safe-b" aria-selected="false">B</button>
      </div>
      <div id="safe-a" role="tabpanel">A</div><div id="safe-b" role="tabpanel" hidden>B</div>
    </div>
    <div id="shared">
      <div class="shared-tabs" role="tablist">
        <button role="tab" aria-controls="shared-panel" aria-selected="true">One</button>
        <button role="tab" aria-controls="shared-panel" aria-selected="false">Two</button>
      </div><div id="shared-panel" role="tabpanel">Shared content</div>
    </div><div id="app"></div>`);
  window.AriseWidgetNav.adopt(document.body);
  const unrelatedRail = document.querySelector(".view-tabs");
  const safeRail = document.querySelector(".safe-tabs");
  assert(
    !unrelatedRail.classList.contains("wnav-adopted"),
    "an unrelated tablist is not inferred to be compatible"
  );
  assert(
    !document.querySelector("#unrelated [role=tabpanel]").classList.contains("wnav-adopted-panel"),
    "unrelated panels keep their semantics"
  );
  assert(
    safeRail.classList.contains("wnav-adopted"),
    "explicit tab/panel relationships are adopted"
  );
  assert(safeRail.querySelector(".wnav-indicator"), "safe rail receives the shared indicator");
  const sharedRail = document.querySelector(".shared-tabs");
  assert(
    sharedRail.classList.contains("wnav-adopted"),
    "a shared controlled panel is adopted without positional guessing"
  );
  assert(
    document.querySelector("#shared-panel").getAttribute("aria-labelledby") ===
      document.querySelector(".shared-tabs [aria-selected=true]").id,
    "the shared panel points to the active tab"
  );

  const external = freshDom(`
    <div id="placement">
      <div class="placement-tabs" data-wnav-adopt="true">
        <button data-tab="overview" aria-current="true">Overview</button>
        <button data-tab="applications" aria-current="false">Applications</button>
        <button data-nf-tab="campus" aria-current="false">Campus</button>
      </div><div>Widget-owned content</div>
    </div>`);
  const externalRail = external.document.querySelector(".placement-tabs");
  const externalTabs = [...externalRail.querySelectorAll("[data-tab]")];
  externalRail.querySelector("[data-nf-tab]").addEventListener("click", event => {
    externalTabs.forEach(tab => tab.setAttribute("aria-current", "false"));
    event.currentTarget.setAttribute("aria-current", "true");
  });
  externalTabs.forEach(tab =>
    tab.addEventListener("click", () => {
      externalTabs.forEach(item => item.setAttribute("aria-current", String(item === tab)));
      externalRail.querySelector("[data-nf-tab]").setAttribute("aria-current", "false");
    })
  );
  external.window.AriseWidgetNav.adopt(external.document.getElementById("placement"));
  click(external.window, externalRail.querySelector("[data-nf-tab]"));
  await delay(30);
  assert(
    externalTabs.every(tab => tab.getAttribute("aria-selected") === "false"),
    "a widget-owned special panel clears stale shared tab selection"
  );
  click(external.window, externalTabs[1]);
  await delay(30);
  assert(
    externalTabs[1].getAttribute("aria-selected") === "true" &&
      externalTabs[1].getAttribute("aria-current") === "true",
    "choosing a core tab restores shared selection"
  );

  const dynamic = freshDom('<div id="app"></div>');
  dynamic.window.AriseWidgetNav.enableAutoAdopt();
  const dynamicHost = dynamic.document.getElementById("app");
  function legacyMarkup(active) {
    return `<div class="legacy-tabs" data-wnav-adopt="true"><button data-tab="a" data-active="${active === "a"}">A</button><button data-tab="b" data-active="${active === "b"}">B</button></div><p>Widget-owned content</p>`;
  }
  dynamicHost.innerHTML = legacyMarkup("a");
  dynamic.window.AriseWidgetNav.autoAdopt(dynamicHost);
  const firstRail = dynamicHost.querySelector(".legacy-tabs");
  assert(firstRail.classList.contains("wnav-adopted"), "marked legacy rail is adopted initially");
  dynamicHost.innerHTML = legacyMarkup("b");
  await delay(40);
  const secondRail = dynamicHost.querySelector(".legacy-tabs");
  assert(
    secondRail !== firstRail && secondRail.classList.contains("wnav-adopted"),
    "a replacement legacy rail is re-adopted after rerender"
  );
  assert(
    dynamic.window.AriseWidgetNav.getAdopted().some(handle => handle.rail === secondRail),
    "the replacement rail has a live controller"
  );
  assert(
    !dynamic.window.AriseWidgetNav.getAdopted().some(handle => handle.rail === firstRail),
    "the disconnected rail controller is pruned"
  );
  dynamic.window.AriseWidgetNav.disableAutoAdopt();
  dynamic.window.AriseWidgetNav.getAdopted()
    .slice()
    .forEach(handle => handle.destroy());
}

async function testAdoptedReplacementPanelSwipe() {
  const { window, document } = freshDom(`
    <div id="swipe-widget">
      <div class="swipe-tabs" data-wnav-adopt="true">
        <button data-tab="a" data-active="true">A</button>
        <button data-tab="b" data-active="false">B</button>
      </div>
      <div data-tab-panel="a"><span>Panel A</span></div>
      <div data-tab-panel="b" hidden><span>Panel B</span></div>
    </div>`);
  const rail = document.querySelector(".swipe-tabs");
  const tabs = [...rail.querySelectorAll("[data-tab]")];
  rail.addEventListener("click", event => {
    const tab = event.target.closest("[data-tab]");
    if (!tab) return;
    tabs.forEach(item => item.setAttribute("data-active", String(item === tab)));
    document.querySelectorAll("[data-tab-panel]").forEach(panel => {
      panel.hidden = panel.dataset.tabPanel !== tab.dataset.tab;
    });
  });
  window.AriseWidgetNav.adopt(document.getElementById("swipe-widget"));
  const oldPanel = document.querySelector('[data-tab-panel="a"]');
  const replacement = oldPanel.cloneNode(true);
  oldPanel.replaceWith(replacement);
  window.AriseWidgetNav.autoAdopt(document.getElementById("swipe-widget"));
  await delay(40);
  const start = new window.Event("touchstart", { bubbles: true });
  start.touches = [{ clientX: 220, clientY: 100 }];
  replacement.dispatchEvent(start);
  const end = new window.Event("touchend", { bubbles: true });
  end.changedTouches = [{ clientX: 100, clientY: 105 }];
  replacement.dispatchEvent(end);
  await delay(30);
  assert(
    tabs[1].getAttribute("data-active") === "true",
    "swiping uses replacement panels after an adopted widget rerender"
  );
}

async function main() {
  await testInstancesKeyboardAndPersistence();
  await testRapidSwitchSwipeAndReducedMotion();
  await testAsyncLoadingErrorsAndRetry();
  await testWaapiDirectionIndicatorAndCancellation();
  await testAdoptedWidgetRail();
  await testHiddenPanelAnimationAndRerenderCleanup();
  await testAdoptionRelationshipSafetyAndRerender();
  await testAdoptedReplacementPanelSwipe();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
