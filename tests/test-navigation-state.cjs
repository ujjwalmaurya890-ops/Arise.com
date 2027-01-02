/**
 * tests/test-navigation-state.cjs
 * ---------------------------------------------------------------------------
 * Coverage for the navigation state manager (src/navigation-state.js):
 * favourites, recently-visited, last destination, active tracking, versioned
 * persistence, corrupt-storage recovery and storage-unavailable resilience.
 *
 * Run: node tests/test-navigation-state.cjs
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "..");
const registrySource = fs.readFileSync(path.join(root, "src/navigation-registry.js"), "utf8");
const stateSource = fs.readFileSync(path.join(root, "src/navigation-state.js"), "utf8");
const STORE_KEY = "arise-navigation-state-v1";

let passed = 0;
let failed = 0;
function assert(condition, message) {
  if (condition) passed += 1;
  else {
    failed += 1;
    console.error("FAIL:", message);
  }
}

function boot(seed, options) {
  options = options || {};
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://example.test/",
    runScripts: "dangerously"
  });
  const win = dom.window;
  if (seed !== undefined) win.localStorage.setItem(STORE_KEY, seed);
  if (options.breakStorage) {
    win.localStorage.getItem = () => {
      throw new Error("storage disabled");
    };
    win.localStorage.setItem = () => {
      throw new Error("storage disabled");
    };
    win.localStorage.removeItem = () => {
      throw new Error("storage disabled");
    };
  }
  win.eval(registrySource);
  win.eval(stateSource);
  return win;
}

function testFavourites() {
  const win = boot();
  const state = win.AriseNavState;
  assert(state.getFavorites().length === 0, "favourites start empty");
  assert(state.addFavorite("dsa") === true, "a destination can be favourited");
  assert(state.addFavorite("dsa") === false, "duplicate favourites are rejected");
  assert(state.isFavorite("dsa") === true, "isFavorite reflects the stored state");
  state.addFavorite("notes");
  assert(
    state.getFavorites().indexOf("notes") < state.getFavorites().indexOf("dsa"),
    "newest favourite is first"
  );
  assert(state.toggleFavorite("dsa") === false, "toggle removes an existing favourite");
  assert(state.toggleFavorite("dsa") === true, "toggle adds a missing favourite");
  assert(state.removeFavorite("dsa") === true, "remove works");
  assert(state.removeFavorite("dsa") === false, "removing a missing favourite is a no-op");
  state.addFavorite("dsa");
  state.clearFavorites();
  assert(state.getFavorites().length === 0, "clearFavourites empties the list");
}

function testRecentsAndLast() {
  const win = boot();
  const state = win.AriseNavState;
  assert(state.getRecents().length === 0, "recents start empty");
  state.setActive("dsa");
  state.setActive("notes");
  state.setActive("dsa");
  let recents = state.getRecents();
  assert(recents.length === 2, "revisiting a destination does not duplicate it");
  assert(recents[0].id === "dsa", "the most recent destination is first");
  assert(recents[0].at >= recents[1].at, "recents carry an increasing timestamp");
  assert(state.getLast() === "dsa", "the last destination follows the active one");

  for (let i = 0; i < 20; i++) state.pushRecent("dev");
  assert(state.getRecents().length <= state.maxRecents, "recents stay bounded");
  assert(state.removeRecent("dev") === true, "a recent entry can be removed");
  assert(state.removeRecent("dev") === false, "removing a missing recent is a no-op");
  state.clearRecents();
  assert(state.getRecents().length === 0, "recents can be cleared");

  assert(state.setActive("not-a-destination") === false, "unknown destinations are refused");
  assert(state.pushRecent("not-a-destination") === false, "unknown recents are refused");
}

function testPersistenceRoundTrip() {
  const win = boot();
  const state = win.AriseNavState;
  state.addFavorite("dsa");
  state.addFavorite("notes");
  state.setActive("placement-tracker");
  state.flush();
  const raw = win.localStorage.getItem(STORE_KEY);
  assert(typeof raw === "string" && raw.length > 0, "state is written to its store");
  const parsed = JSON.parse(raw);
  assert(parsed.v === 1, "the stored document is versioned");
  assert(parsed.favorites[0] === "notes", "favourites persist in order");
  assert(parsed.last === "placement-tracker", "the last destination persists");

  const reopened = boot(raw);
  const next = reopened.AriseNavState;
  assert(next.getFavorites().join(",") === "notes,dsa", "favourites survive a reload");
  assert(next.getLast() === "placement-tracker", "the last destination survives a reload");
  assert(next.getRecents()[0].id === "placement-tracker", "recents survive a reload");
}

function testCorruptAndMissingStorage() {
  const corrupt = boot("{not valid json");
  assert(corrupt.AriseNavState.getFavorites().length === 0, "corrupt JSON falls back to defaults");
  assert(corrupt.AriseNavState.getLast() === null, "corrupt JSON has no last destination");

  const wrongShape = boot(JSON.stringify({ v: 1, favorites: "nope", recents: 42, last: 7 }));
  assert(wrongShape.AriseNavState.getFavorites().length === 0, "a wrong shape is normalised");

  const legacy = boot(JSON.stringify({ favorites: ["dsa"], recents: [{ id: "notes", at: 1 }] }));
  assert(
    legacy.AriseNavState.getFavorites()[0] === "dsa",
    "a document without a version is still read"
  );

  const missing = boot(undefined);
  assert(missing.AriseNavState.getSnapshot().last === null, "a missing store is usable");
}

function testStorageUnavailable() {
  const win = boot(undefined, { breakStorage: true });
  const state = win.AriseNavState;
  assert(state.addFavorite("dsa") === true, "favourites work without storage");
  assert(state.isFavorite("dsa") === true, "in-memory state is coherent");
  state.setActive("notes");
  assert(state.getLast() === "notes", "the last destination works without storage");
  state.flush();
  assert(state.getFavorites().length === 1, "a storage failure does not lose session state");
}

function testUnknownIdsArePruned() {
  const win = boot(
    JSON.stringify({
      v: 1,
      favorites: ["dsa", "ghost"],
      recents: [
        { id: "notes", at: 5 },
        { id: "ghost", at: 6 }
      ],
      last: "ghost"
    })
  );
  const state = win.AriseNavState;
  assert(state.getFavorites().indexOf("ghost") === -1, "unknown favourites are dropped");
  assert(
    state.getRecents().every(row => row.id !== "ghost"),
    "unknown recents are dropped"
  );
  assert(state.getLast() === null, "an unknown last destination is cleared");
}

function testDomObservation() {
  const win = boot();
  const doc = win.document;
  const nav = doc.createElement("nav");
  const button = doc.createElement("button");
  button.setAttribute("aria-current", "page");
  button.setAttribute("data-arise-nav", "dsa");
  nav.appendChild(button);
  doc.body.appendChild(nav);
  assert(
    win.AriseNavState.readActiveFromDom(doc) === "dsa",
    "the active destination is read from the DOM"
  );

  button.removeAttribute("data-arise-nav");
  button.setAttribute("title", "DSA Tracker");
  assert(
    win.AriseNavState.readActiveFromDom(doc) === "dsa",
    "a labelled nav button resolves to its destination"
  );

  button.setAttribute("data-nav-id", "notes");
  assert(
    win.AriseNavState.readActiveFromDom(doc) === "notes",
    "the shell's stable data-nav-id takes precedence over a differing label"
  );

  button.removeAttribute("aria-current");
  const crumb = doc.createElement("span");
  crumb.className = "arise-breadcrumbs-current";
  crumb.setAttribute("aria-current", "page");
  crumb.textContent = "Notes & Wiki";
  nav.appendChild(crumb);
  assert(
    win.AriseNavState.readActiveFromDom(doc) === null,
    "a breadcrumb current crumb is not mistaken for a nav control"
  );
  crumb.remove();
  assert(
    win.AriseNavState.readActiveFromDom(doc) === null,
    "no navigation current marker means no active destination"
  );
}

function testChangeListeners() {
  const win = boot();
  const state = win.AriseNavState;
  const seen = [];
  const off = state.onChange(change => seen.push(change.type));
  state.addFavorite("dsa");
  state.setActive("notes");
  off();
  state.addFavorite("dev");
  assert(seen.indexOf("favorites") !== -1, "favourite changes are announced");
  assert(seen.indexOf("recents") !== -1, "recent changes are announced");
  assert(seen.indexOf("active") !== -1, "active changes are announced");
  assert(seen.filter(type => type === "favorites").length === 1, "listeners are removable");
}

function main() {
  testFavourites();
  testRecentsAndLast();
  testPersistenceRoundTrip();
  testCorruptAndMissingStorage();
  testStorageUnavailable();
  testUnknownIdsArePruned();
  testDomObservation();
  testChangeListeners();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}

main();
