/**
 * tests/test-navigation-controls.cjs
 * ---------------------------------------------------------------------------
 * Coverage for global navigation controls (src/navigation-controls.js):
 * breadcrumb/resume chrome, back-to-top, progress indicator, scrollspy TOC,
 * focus trap, drawer scroll lock and teardown.
 *
 * Run: node tests/test-navigation-controls.cjs
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "..");
const sources = [
  "navigation-registry.js",
  "navigation-state.js",
  "breadcrumbs.js",
  "navigation-controls.js"
].map(name => fs.readFileSync(path.join(root, "src", name), "utf8"));

let passed = 0;
let failed = 0;
const windows = [];
function assert(condition, message) {
  if (condition) passed += 1;
  else {
    failed += 1;
    console.error("FAIL:", message);
  }
}

function boot(markup, seed) {
  const dom = new JSDOM(
    markup ||
      '<!doctype html><html><body><main id="arise-main"><div class="space-y-6"><h1>Overview</h1></div></main></body></html>',
    {
      url: "https://example.test/",
      pretendToBeVisual: true,
      runScripts: "dangerously"
    }
  );
  dom.window.requestAnimationFrame = callback => setTimeout(() => callback(Date.now()), 0);
  dom.window.cancelAnimationFrame = id => clearTimeout(id);
  // jsdom has no layout; treat drawer descendants as visible so focus-trap logic runs.
  dom.window.Element.prototype.getClientRects = function () {
    return this.closest && this.closest("#arise-mobile-drawer") ? [{ width: 44, height: 44 }] : [];
  };
  dom.window.Element.prototype.scrollIntoView = function () {};
  if (seed) {
    dom.window.localStorage.setItem(
      "arise-navigation-state-v1",
      JSON.stringify({ v: 1, favorites: [], recents: [{ id: seed, at: Date.now() }], last: seed })
    );
  }
  sources.forEach(code => dom.window.eval(code));
  windows.push(dom.window);
  if (dom.window.document.readyState === "loading") {
    dom.window.document.dispatchEvent(new dom.window.Event("DOMContentLoaded"));
  }
  return dom.window;
}

function testMountedControls() {
  const win = boot();
  const doc = win.document;
  assert(win.AriseNavControls.version === "1.0.0", "version is exposed");
  const top = doc.getElementById("arise-back-to-top");
  assert(top && top.tagName === "BUTTON", "a native back-to-top button is mounted");
  assert(top.getAttribute("aria-label") === "Back to top", "back-to-top has an accessible name");
  assert(top.hasAttribute("hidden"), "back-to-top is hidden at the top of the page");
  const progress = doc.getElementById("arise-nav-progress");
  assert(progress && progress.getAttribute("role") === "progressbar", "progress bar is mounted");
  assert(progress.getAttribute("aria-valuenow") === "0", "progress starts at 0");
  assert(
    doc.getElementById("arise-breadcrumb-bar") !== null,
    "breadcrumb bar is mounted in the route stack"
  );
  assert(
    doc.querySelector("#arise-main .space-y-6 > #arise-breadcrumb-bar") !== null,
    "breadcrumb bar is the first child of the route stack"
  );
  assert(
    doc.getElementById("arise-breadcrumb-bar").getAttribute("data-arise-breadcrumbs") === "true",
    "the bar is registered as a breadcrumb host"
  );
}

function testBackToTopAndProgress() {
  const win = boot();
  const doc = win.document;
  const main = doc.getElementById("arise-main");
  const top = doc.getElementById("arise-back-to-top");
  const progress = doc.getElementById("arise-nav-progress");
  Object.defineProperty(main, "scrollHeight", { value: 2000, configurable: true });
  Object.defineProperty(main, "clientHeight", { value: 500, configurable: true });
  main.scrollTop = 500;
  main.dispatchEvent(new win.Event("scroll"));
  win.AriseNavControls.updateProgress && win.AriseNavControls.updateProgress();
  return new Promise(resolve => {
    setTimeout(() => {
      assert(!top.hasAttribute("hidden"), "back-to-top appears after scrolling past the threshold");
      assert(Number(progress.getAttribute("aria-valuenow")) > 0, "progress advances with scroll");
      let scrolled = false;
      win.scrollTo = () => {
        scrolled = true;
      };
      top.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
      assert(scrolled === true, "back-to-top actually scrolls to the top");
      resolve();
    }, 20);
  });
}

function testChromeReattachAfterRerender() {
  const win = boot();
  const doc = win.document;
  const main = doc.getElementById("arise-main");
  const oldStack = main.querySelector(".space-y-6");
  oldStack.remove();
  const nextStack = doc.createElement("div");
  nextStack.className = "space-y-6";
  main.appendChild(nextStack);
  win.AriseNavControls.syncChrome();
  assert(
    nextStack.firstChild && nextStack.firstChild.id === "arise-breadcrumb-bar",
    "chrome re-attaches to a re-rendered React route stack"
  );
  assert(doc.querySelectorAll("#arise-breadcrumb-bar").length === 1, "no duplicate breadcrumb bar");
}

function testResumeBanner() {
  // Simulate a returning session: persisted `last` differs from this boot's
  // initial destination (no active nav item yet).
  const win = boot(null, "analytics");
  const doc = win.document;
  const state = win.AriseNavState;
  const banner = doc.querySelector(".arise-resume-banner");
  const activeBefore = state.getActive();
  assert(banner !== null, "a resume banner appears when a last destination exists");
  assert(
    banner.getAttribute("data-arise-resume") === "analytics",
    "the banner names the last destination"
  );
  assert(banner.textContent.indexOf("Resume Analytics") !== -1, "the resume action is labelled");

  const dismiss = banner.querySelector(".arise-resume-dismiss");
  dismiss.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
  assert(doc.querySelector(".arise-resume-banner") === null, "dismissing removes the banner");
  assert(
    win.sessionStorage.getItem("arise-resume-dismissed-v1") === "1",
    "dismissal is session-persistent"
  );
  assert(state.getActive() === activeBefore, "dismissal never redirects");
}

function testResumeActionNavigates() {
  const win = boot(null, "notes");
  const doc = win.document;
  let destination = null;
  win.ArisePalette = {
    go(id, options) {
      destination = { id: id, options: options };
      return true;
    }
  };
  const banner = doc.querySelector(".arise-resume-banner");
  assert(banner !== null, "resume banner is present");
  banner
    .querySelector(".arise-resume-action")
    .dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
  assert(
    destination && destination.id === "notes" && destination.options.source === "resume",
    "the resume action navigates via the shared registry"
  );
  assert(doc.querySelector(".arise-resume-banner") === null, "the banner closes after resuming");
}

function testToc() {
  const win = boot();
  const doc = win.document;
  const main = doc.getElementById("arise-main");
  ["One", "Two", "Three"].forEach((text, index) => {
    const heading = doc.createElement("h2");
    heading.id = "section-" + (index + 1);
    heading.textContent = text;
    main.appendChild(heading);
  });
  const host = doc.createElement("aside");
  doc.body.appendChild(host);
  const toc = win.AriseNavControls.mountToc(host, { minSections: 3 });
  assert(
    toc !== null && toc.getAttribute("aria-label") === "On this page",
    "a TOC mounts for long content"
  );
  const links = toc.querySelectorAll("a[data-arise-toc]");
  assert(links.length === 3, "one TOC link per heading");
  let clicked = false;
  links[0].addEventListener("click", () => {
    clicked = true;
  });
  links[0].dispatchEvent(new win.MouseEvent("click", { bubbles: true, cancelable: true }));
  assert(
    clicked === true && doc.location.hash === "#section-1",
    "TOC links scroll and update the hash"
  );
  assert(
    win.AriseNavControls.mountToc(host, { minSections: 3 }) !== null,
    "TOC mount is independent of controls state"
  );
}

function testDrawerTrapAndLock() {
  const win = boot();
  const doc = win.document;
  const drawer = doc.createElement("div");
  drawer.id = "arise-mobile-drawer";
  drawer.innerHTML =
    '<button type="button" id="first">First</button><button type="button" id="last">Last</button>';
  doc.body.appendChild(drawer);
  const trigger = doc.createElement("button");
  doc.body.appendChild(trigger);
  trigger.focus();

  drawer.removeAttribute("hidden");
  // jsdom's MutationObserver runs as a microtask.
  return Promise.resolve()
    .then(() => new Promise(resolve => setTimeout(resolve, 0)))
    .then(() => {
      assert(
        doc.body.classList.contains("arise-drawer-locked"),
        "an open drawer locks background scroll"
      );
      const first = doc.getElementById("first");
      const last = doc.getElementById("last");
      last.focus();
      doc.dispatchEvent(
        new win.KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true })
      );
      assert(doc.activeElement === first, "Tab wraps from last to first focusable");
      first.focus();
      doc.dispatchEvent(
        new win.KeyboardEvent("keydown", {
          key: "Tab",
          shiftKey: true,
          bubbles: true,
          cancelable: true
        })
      );
      assert(doc.activeElement === last, "Shift+Tab wraps from first to last focusable");

      drawer.setAttribute("hidden", "");
      return new Promise(resolve => setTimeout(resolve, 0));
    })
    .then(() => {
      assert(
        !doc.body.classList.contains("arise-drawer-locked"),
        "closing the drawer restores scrolling"
      );
      assert(doc.activeElement === trigger, "focus returns to the drawer trigger");
    });
}

function testDestroy() {
  const win = boot();
  const controls = win.AriseNavControls;
  controls.destroy();
  assert(win.document.getElementById("arise-back-to-top") === null, "destroy removes back-to-top");
  assert(
    win.document.getElementById("arise-nav-progress") === null,
    "destroy removes progress bar"
  );
  assert(
    win.document.getElementById("arise-breadcrumb-bar") === null,
    "destroy removes the breadcrumb bar"
  );
  assert(
    !win.document.body.classList.contains("arise-drawer-locked"),
    "destroy clears drawer lock"
  );
  controls.init({});
  if (win.document.readyState === "loading") {
    win.document.dispatchEvent(new win.Event("DOMContentLoaded"));
  }
  assert(
    win.document.getElementById("arise-back-to-top") !== null,
    "controls can re-initialise cleanly"
  );
  assert(
    win.document.querySelectorAll("#arise-breadcrumb-bar").length === 1,
    "re-init does not duplicate chrome"
  );
  controls.destroy();
}

async function main() {
  testMountedControls();
  await testBackToTopAndProgress();
  testChromeReattachAfterRerender();
  testResumeBanner();
  testResumeActionNavigates();
  testToc();
  await testDrawerTrapAndLock();
  testDestroy();
  windows.forEach(win => {
    try {
      win.AriseNavControls.destroy();
      win.close();
    } catch {}
  });
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}

main();
