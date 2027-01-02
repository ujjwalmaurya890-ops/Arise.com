"use strict";
// Real Chromium coverage for the URL layer. Run the static server on :8123 first,
// or set ARISE_TEST_URL to an already running ARISE build.
const assert = require("node:assert/strict");
const { launchBrowser, authenticatedContext, origin } = require("./harness.cjs");

(async () => {
  const browser = await launchBrowser();
  try {
    async function withPage(url, fn) {
      const context = await authenticatedContext(browser);
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      try {
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
        await page.locator("#arise-main").waitFor({ state: "attached", timeout: 30000 });
        await page.evaluate(() => window.__ariseExpedite?.());
        await page.waitForFunction(
          () =>
            document.documentElement.dataset.cloudAuth === "ready" &&
            window.__ariseWidgetsReady === true &&
            window.__ariseWidgetsSettled === true,
          null,
          { timeout: 45000 }
        );
        await page.waitForTimeout(500);
        await fn(page);
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    }

    async function state(page) {
      return page.evaluate(() => ({
        hash: location.hash,
        search: location.search,
        active: window.AriseNavState?.getActive(),
        heading: document.querySelector("#arise-main h1")?.textContent?.trim(),
        selected: [
          ...document.querySelectorAll('#arise-main [role="tab"][aria-selected="true"]')
        ].map(node => node.id)
      }));
    }

    await withPage(origin + "/#/notes", async page => {
      let current = await state(page);
      assert.equal(current.active, "notes", "direct hash opens Notes");
      assert.equal(current.hash, "#/notes");

      await page
        .getByRole("button", { name: "DSA Tracker", exact: true })
        .filter({ visible: true })
        .first()
        .click();
      await page.waitForTimeout(500);
      current = await state(page);
      assert.equal(current.active, "dsa", "shell navigation updates shared state");
      assert.equal(current.hash, "#/dsa", "shell navigation updates the URL");

      await page.goBack();
      await page.waitForTimeout(500);
      current = await state(page);
      assert.equal(current.active, "notes", "Back restores Notes");
      assert.equal(current.hash, "#/notes");

      await page.goForward();
      await page.waitForTimeout(500);
      current = await state(page);
      assert.equal(current.active, "dsa", "Forward restores DSA");
      assert.equal(current.hash, "#/dsa");

      await page.evaluate(() => {
        location.hash = "#section-1";
      });
      await page.waitForTimeout(250);
      current = await state(page);
      assert.equal(current.active, "dsa", "TOC anchors do not change the route");
      assert.equal(current.hash, "#section-1");
    });

    await withPage(origin + "/?nav=analytics", async page => {
      const current = await state(page);
      assert.equal(current.active, "analytics", "query deep link opens Analytics");
      assert.equal(current.search, "?nav=analytics");
    });

    await withPage(origin + "/#/dsa/analytics", async page => {
      // Widget panels can mount after the route; the resolver retries briefly.
      await page.waitForTimeout(1800);
      const current = await state(page);
      const panel = await page.evaluate(() => {
        const node = document.getElementById("dmp-panel-analytics");
        return node ? { hidden: node.hidden, display: getComputedStyle(node).display } : null;
      });
      assert.equal(current.active, "dsa");
      assert.equal(current.hash, "#/dsa/analytics");
      assert(
        current.selected.includes("dmp-tab-analytics"),
        "section deep link selects the DSA Analytics tab"
      );
      assert(panel && panel.hidden === false, "section deep link reveals its panel");
    });

    console.log("PASS: direct hashes, query links, Back/Forward, TOC anchors and widget sections");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
