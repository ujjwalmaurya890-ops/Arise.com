#!/usr/bin/env node
"use strict";

// Real Chromium checks for Widget Navigation Engine 3.0. Authentication and
// cloud responses use the same local fixtures as the other browser suites.
// Touch events are dispatched explicitly; this is not a physical-device or
// field-performance claim.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  root,
  launchBrowser,
  authenticatedContext,
  openDashboard,
  navigate
} = require("./harness.cjs");

const output = path.join(root, ".test-artifacts/widget-nav");
fs.mkdirSync(output, { recursive: true });

const routedCases = [
  {
    route: "Exam Tracker",
    rail: ".et-tabs",
    key: "data-tab",
    second: "upcoming",
    next: "all"
  },
  {
    route: "Placement Tracker",
    rail: ".ptx-tabs",
    key: "data-tab",
    second: "applications",
    next: "tier3"
  },
  {
    route: "Competitive Programming",
    rail: ".cp-tabs",
    key: "data-tab",
    second: "ratings",
    next: "problems"
  },
  {
    route: "CSE Syllabus",
    rail: ".csu-tabs",
    key: "data-tab",
    second: "priority",
    next: "ia-tracker"
  }
];

async function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function openRoute(page, route, selector) {
  await navigate(page, route);
  await page.locator(selector).first().waitFor({ timeout: 20000 });
  await page.waitForTimeout(300);
}

async function railState(page, selector, keyAttribute) {
  return page.evaluate(
    ({ selector, keyAttribute }) => {
      const rail = document.querySelector(selector);
      if (!rail) return null;
      const tabs = [...rail.querySelectorAll('[role="tab"]')].filter(
        tab => tab.closest('[role="tablist"]') === rail
      );
      const keyOf = tab =>
        (keyAttribute && tab.getAttribute(keyAttribute)) ||
        tab.id.replace(/^lp-tab-/, "") ||
        tab.textContent.trim();
      const selected = tabs.find(tab => {
        const active = tab.getAttribute("data-active");
        const current = tab.getAttribute("aria-current");
        return (
          active === "true" ||
          active === "1" ||
          active === "" ||
          (current && current !== "false") ||
          tab.getAttribute("aria-selected") === "true"
        );
      });
      const indicator = rail.querySelector(".wnav-indicator");
      return {
        adopted: rail.classList.contains("wnav-adopted"),
        controllers: window.AriseWidgetNav.getAdopted().filter(handle => handle.rail === rail)
          .length,
        indicators: rail.querySelectorAll(".wnav-indicator").length,
        indicatorOpacity: indicator ? indicator.style.opacity : null,
        selected: selected ? keyOf(selected) : null,
        tabs: tabs.map(tab => ({
          key: keyOf(tab),
          id: tab.id,
          selected: tab.getAttribute("aria-selected"),
          current: tab.getAttribute("aria-current"),
          active: tab.getAttribute("data-active"),
          tabindex: tab.tabIndex
        }))
      };
    },
    { selector, keyAttribute }
  );
}

async function assertHealthyRail(page, selector, keyAttribute) {
  const state = await railState(page, selector, keyAttribute);
  assert.ok(state, selector + " exists");
  assert.equal(state.adopted, true, selector + " is adopted");
  assert.equal(state.controllers, 1, selector + " has one live adapter");
  assert.equal(state.indicators, 1, selector + " has one shared indicator");
  assert.ok(state.tabs.length >= 2, selector + " retains its widget tabs");
  return state;
}

async function dispatchSwipe(page, selector, fromX, fromY, toX, toY) {
  await page.evaluate(
    ({ selector, fromX, fromY, toX, toY }) => {
      const panel = document.querySelector(selector);
      if (!panel) throw new Error("Missing swipe panel: " + selector);
      function event(type, x, y, changed) {
        const result = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperty(result, "touches", {
          value: changed ? [] : [{ clientX: x, clientY: y }]
        });
        Object.defineProperty(result, "changedTouches", {
          value: [{ clientX: x, clientY: y }]
        });
        panel.dispatchEvent(result);
      }
      event("touchstart", fromX, fromY, false);
      event("touchend", toX, toY, true);
    },
    { selector, fromX, fromY, toX, toY }
  );
}

async function functionalChecks(browser, report) {
  const context = await authenticatedContext(browser);
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await openDashboard(page);
  await page.evaluate(() => window.__ariseExpedite?.());
  await page.waitForFunction(() => window.__ariseWidgetsSettled === true, null, {
    timeout: 60000
  });

  for (const item of routedCases) {
    await openRoute(page, item.route, item.rail);
    const initial = await assertHealthyRail(page, item.rail, item.key);
    assert.ok(initial.selected, item.route + " has an active widget tab");
    await page.locator(`${item.rail} [${item.key}="${item.second}"]`).click();
    await page.waitForTimeout(400);
    const clicked = await assertHealthyRail(page, item.rail, item.key);
    assert.equal(clicked.selected, item.second, item.route + " preserves its click state");

    await page.locator(`${item.rail} [${item.key}="${item.second}"]`).focus();
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(450);
    const keyboard = await assertHealthyRail(page, item.rail, item.key);
    assert.equal(keyboard.selected, item.next, item.route + " advances exactly one tab");

    // Route unmount/remount exercises replacement rails and observer cleanup.
    await navigate(page, "Dashboard");
    await page.waitForTimeout(150);
    await openRoute(page, item.route, item.rail);
    const remounted = await assertHealthyRail(page, item.rail, item.key);
    assert.ok(remounted.selected, item.route + " restores a widget-owned active tab");
    report.routed.push({ route: item.route, click: clicked.selected, keyboard: keyboard.selected });
  }

  // Placement's optional Campus panel is owned by the widget, not by the
  // shared roving-tab adapter. It must not leave a stale core tab selected.
  await openRoute(page, "Placement Tracker", ".ptx-tabs");
  await page.locator('.ptx-tabs [data-nf-tab="campus"]').click();
  await page.waitForTimeout(400);
  const campus = await railState(page, ".ptx-tabs", "data-tab");
  assert.equal(campus.selected, null, "Campus clears the shared active tab");
  assert.equal(campus.indicatorOpacity, "0", "Campus hides the shared indicator");
  await page.locator('.ptx-tabs [data-tab="overview"]').click();
  await page.waitForTimeout(400);
  const overview = await railState(page, ".ptx-tabs", "data-tab");
  assert.equal(overview.selected, "overview", "A core tab restores the shared indicator");
  assert.equal(overview.indicatorOpacity, "1");
  report.placementSpecialPanel = "passed";

  // Learning has stable React-owned rail/panel nodes and is useful for
  // keyboard, touch, and real layout measurements.
  await openRoute(page, "Learning", ".lp-tabs");
  await assertHealthyRail(page, ".lp-tabs", null);
  await page.locator("#lp-tab-career").click();
  await page.waitForTimeout(350);
  assert.equal((await railState(page, ".lp-tabs", null)).selected, "career");
  await page.locator("#lp-tab-career").focus();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(350);
  assert.equal((await railState(page, ".lp-tabs", null)).selected, "path");
  assert.equal(
    await page.evaluate(() => document.activeElement && document.activeElement.id),
    "lp-tab-path",
    "Learning keeps roving focus on the selected tab"
  );
  await dispatchSwipe(page, '[data-lp-panel="path"]', 220, 100, 100, 105);
  await page.waitForTimeout(350);
  assert.equal((await railState(page, ".lp-tabs", null)).selected, "revision");
  await dispatchSwipe(page, '[data-lp-panel="revision"]', 200, 100, 190, 220);
  await page.waitForTimeout(250);
  assert.equal(
    (await railState(page, ".lp-tabs", null)).selected,
    "revision",
    "A vertical gesture does not change tabs"
  );
  report.learning = { keyboard: "path", horizontalSwipe: "revision", verticalSwipe: "ignored" };

  // Knowledge Health uses one shared tabpanel controlled by several tabs.
  await page.evaluate(() => window.AriseKnowledge.open());
  await page.locator(".ka-tabs").waitFor();
  await page.waitForTimeout(300);
  const knowledge = await assertHealthyRail(page, ".ka-tabs", "data-ka-tab");
  assert.ok(knowledge.selected, "Knowledge Health has an active view");
  assert.equal(
    await page
      .locator(".ka-tabs [role=tab]")
      .evaluateAll(tabs => tabs.every(tab => tab.getAttribute("aria-controls") === "ka-body")),
    true,
    "Knowledge tabs retain their shared panel relationship"
  );
  await page.locator('.ka-tabs [data-ka-tab="backlinks"]').click();
  await page.waitForTimeout(350);
  assert.equal((await railState(page, ".ka-tabs", "data-ka-tab")).selected, "backlinks");
  await page.evaluate(() => window.AriseKnowledge.close());
  await page.evaluate(() => window.AriseKnowledge.open());
  await page.waitForTimeout(300);
  await assertHealthyRail(page, ".ka-tabs", "data-ka-tab");
  await page.evaluate(() => window.AriseKnowledge.close());
  report.knowledge = "shared panel, click, close and reopen passed";

  assert.deepEqual(pageErrors, [], "No uncaught browser errors during functional checks");
  report.functionalErrors = pageErrors;
  await context.close();
}

async function motionChecks(browser, report) {
  const context = await authenticatedContext(browser);
  await context.addInitScript(() => {
    window.__wnavMotion = [];
    const original = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      try {
        if (this.matches && this.matches("[data-lp-panel], [data-wnav-panel]")) {
          window.__wnavMotion.push({
            panel:
              this.getAttribute("data-lp-panel") || this.getAttribute("data-wnav-panel") || this.id,
            duration: options && options.duration,
            keyframes: JSON.stringify(keyframes),
            at: performance.now()
          });
        }
      } catch (_) {}
      return original.call(this, keyframes, options);
    };
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await openDashboard(page);
  await openRoute(page, "Learning", ".lp-tabs");

  // perf-lite is an intentional instant-motion mode. Then allow motion and
  // verify the actual incoming WAAPI animation rather than inferring it from
  // a CSS class or a jsdom stub.
  await page.evaluate(() => {
    document.documentElement.classList.add("perf-lite");
    window.__wnavMotion = [];
  });
  await page.locator("#lp-tab-career").click();
  await page.waitForTimeout(300);
  assert.equal(
    await page.evaluate(() =>
      window.__wnavMotion.some(
        item => item.duration === 200 && item.keyframes.includes("translateX")
      )
    ),
    false,
    "perf-lite does not start spatial panel motion"
  );
  await page.evaluate(() => {
    document.documentElement.classList.remove("perf-lite");
    window.__wnavMotion = [];
  });
  await page.locator("#lp-tab-path").click();
  await page.waitForFunction(
    () =>
      window.__wnavMotion.some(
        item => item.panel === "path" && item.duration === 200 && item.keyframes.includes("8px")
      ),
    null,
    { timeout: 3000 }
  );
  report.adoptedAnimation = await page.evaluate(() => window.__wnavMotion.slice());

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => {
    document.documentElement.classList.remove("perf-lite");
    window.__wnavMotion = [];
  });
  await page.locator("#lp-tab-revision").click();
  await page.waitForTimeout(300);
  assert.equal(
    await page.evaluate(() =>
      window.__wnavMotion.some(
        item => item.duration === 200 && item.keyframes.includes("translateX")
      )
    ),
    false,
    "reduced-motion preference suppresses panel motion"
  );

  // Exercise the original create()/panelWrap() path as well as adopt().
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await openRoute(page, "CGPA Tracker", ".wnav [data-wnav-id]");
  await page.evaluate(() => {
    document.documentElement.classList.remove("perf-lite");
    window.__wnavMotion = [];
  });
  const createTab = page.locator(".wnav [data-wnav-id]").nth(1);
  const createId = await createTab.getAttribute("data-wnav-id");
  await createTab.click();
  await page.waitForFunction(
    id =>
      window.__wnavMotion.some(
        item =>
          item.panel === id &&
          (item.duration === 110 || item.duration === 200) &&
          item.keyframes.includes("translateX")
      ),
    createId,
    { timeout: 3000 }
  );
  report.createAnimation = await page.evaluate(() => window.__wnavMotion.slice());
  assert.deepEqual(errors, [], "No uncaught errors during motion checks");
  report.motionErrors = errors;
  await context.close();
}

async function responsiveChecks(browser, report) {
  const context = await authenticatedContext(browser, {
    viewport: { width: 1440, height: 900 },
    hasTouch: true
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await openDashboard(page);
  await openRoute(page, "Learning", ".lp-tabs");
  report.responsive = [];
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(350);
    const geometry = await page.evaluate(() => {
      const rail = document.querySelector(".lp-tabs");
      const active = rail && rail.querySelector('[role="tab"][aria-selected="true"]');
      const indicator = rail && rail.querySelector(".wnav-indicator");
      const main = document.getElementById("arise-main");
      if (!rail || !active || !indicator) return { missing: true };
      const activeRect = active.getBoundingClientRect();
      const indicatorRect = indicator.getBoundingClientRect();
      return {
        width: innerWidth,
        documentOverflow: document.documentElement.scrollWidth > innerWidth + 1,
        mainOverflow: main ? main.scrollWidth > main.clientWidth + 1 : false,
        activeHeight: activeRect.height,
        indicatorOpacity: indicator.style.opacity,
        indicatorDelta: Math.abs(indicatorRect.left - activeRect.left),
        railScrollsInternally: rail.scrollWidth > rail.clientWidth
      };
    });
    assert.equal(geometry.missing, undefined, "Learning rail geometry exists at " + width);
    assert.equal(geometry.documentOverflow, false, "No document overflow at " + width);
    assert.equal(geometry.mainOverflow, false, "No main-pane overflow at " + width);
    assert.equal(geometry.indicatorOpacity, "1", "Indicator remains visible at " + width);
    assert.ok(geometry.indicatorDelta <= 2, "Indicator aligns with active tab at " + width);
    if (width <= 768) assert.ok(geometry.activeHeight >= 43, "Touch target at " + width);
    report.responsive.push(geometry);
  }
  assert.deepEqual(errors, [], "No uncaught errors during responsive checks");
  report.responsiveErrors = errors;
  await context.close();
}

(async () => {
  const browser = await launchBrowser();
  const report = {
    browser: browser.version(),
    fixtures: "local authenticated cloud transport; service workers blocked",
    note: "Synthetic touch events and lab measurements only; no field FPS/INP claim.",
    routed: [],
    responsive: []
  };
  try {
    await functionalChecks(browser, report);
    await motionChecks(browser, report);
    await responsiveChecks(browser, report);
    report.status = "passed";
    fs.writeFileSync(path.join(output, "report.json"), JSON.stringify(report, null, 2));
    console.log("PASS Widget Navigation Engine 3.0 browser checks");
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
