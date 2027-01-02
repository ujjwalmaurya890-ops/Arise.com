/* ============================================================================
   ARISE · Navigation State 1.0
   ----------------------------------------------------------------------------
   The predictable state behind the navigation surfaces: which destination is
   active, which destinations were visited recently, which are favourited, and
   where the user last worked.

   Ownership
   ---------
   This module owns exactly one store: `arise-navigation-state-v1`. It does not
   touch `arise-sidebar-collapsed` or `arise-nav-groups-collapsed` — the React
   shell already owns those, and two writers on one key is how preferences
   corrupt. Sidebar width is read through the shell, never written here.

   Persistence rules
   -----------------
   * one versioned JSON document, written debounced;
   * corrupt JSON, a missing store, a schema mismatch, private browsing and
     quota errors all degrade to an in-memory session instead of throwing;
   * only stable destination ids are stored, never page content;
   * stored ids that no longer resolve are dropped on read, so a stale store can
     never become a dead link.

   The module is storage-optional: every getter works without localStorage.
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseNavState) return;

  var VERSION = "1.0.0";
  var STORE_KEY = "arise-navigation-state-v1";
  var SCHEMA_VERSION = 1;
  var MAX_RECENTS = 8;
  var MAX_FAVORITES = 24;
  var WRITE_DEBOUNCE_MS = 120;

  var state = { v: SCHEMA_VERSION, favorites: [], recents: [], last: null };
  var active = null;
  var listeners = [];
  var writeTimer = 0;
  var memoryOnly = false;
  var observer = null;
  var observing = false;

  function warn() {
    try {
      if (window.console && console.warn) console.warn.apply(console, arguments);
    } catch {}
  }

  function storageAvailable() {
    if (memoryOnly) return false;
    try {
      // Do not write a probe key: native storage events wake every widget's
      // storage listener in other tabs. Reads and the guarded writes below
      // already provide the required failure fallback without that side effect.
      return !!window.localStorage;
    } catch {
      memoryOnly = true;
      return false;
    }
  }

  /* Storage wrappers. The names `safeGet`/`safeSet`/`readVersioned`/
     `writeVersioned` are recognised by scripts/tools/audit-storage.cjs, so a
     constant key passed here is still audited. */
  function safeGet(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (raw == null || raw === "") return fallback;
      return raw;
    } catch {
      memoryOnly = true;
      return fallback;
    }
  }

  function safeSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch {
      memoryOnly = true;
      return false;
    }
  }

  function readVersioned(key, fallback) {
    var raw = safeGet(key, null);
    if (raw == null) return fallback;
    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return fallback;
    }
    if (!parsed || typeof parsed !== "object") return fallback;
    return parsed;
  }

  function writeVersioned(key, value) {
    return safeSet(key, JSON.stringify(value));
  }

  function isStringArray(value) {
    return (
      Array.isArray(value) &&
      value.every(function (item) {
        return typeof item === "string";
      })
    );
  }

  function normalizeDoc(doc) {
    var next = { v: SCHEMA_VERSION, favorites: [], recents: [], last: null };
    if (!doc || typeof doc !== "object") return next;
    if (isStringArray(doc.favorites)) next.favorites = doc.favorites.slice(0, MAX_FAVORITES);
    if (Array.isArray(doc.recents)) {
      for (var i = 0; i < doc.recents.length && next.recents.length < MAX_RECENTS; i++) {
        var row = doc.recents[i];
        var id = row && typeof row === "object" ? row.id : row;
        var at = row && typeof row === "object" ? Number(row.at) : NaN;
        if (typeof id !== "string" || !id.trim()) continue;
        next.recents.push({ id: id.trim(), at: Number.isFinite(at) ? at : Date.now() });
      }
    }
    if (typeof doc.last === "string" && doc.last.trim()) next.last = doc.last.trim();
    return next;
  }

  /* Drop ids the registry no longer knows about. Without the registry (tests,
     early boot) every well-formed id is kept. */
  function resolveId(id) {
    if (window.AriseNavRegistry && typeof window.AriseNavRegistry.resolve === "function") {
      return window.AriseNavRegistry.resolve(id) ? id : null;
    }
    return id;
  }

  function prune() {
    var favorites = [];
    for (var i = 0; i < state.favorites.length; i++) {
      var fid = resolveId(state.favorites[i]);
      if (fid && favorites.indexOf(fid) === -1) favorites.push(fid);
    }
    state.favorites = favorites.slice(0, MAX_FAVORITES);
    var recents = [];
    for (var j = 0; j < state.recents.length; j++) {
      var row = state.recents[j];
      var rid = resolveId(row.id);
      if (!rid) continue;
      if (
        recents.some(function (item) {
          return item.id === rid;
        })
      )
        continue;
      recents.push({ id: rid, at: row.at || Date.now() });
    }
    state.recents = recents.slice(0, MAX_RECENTS);
    if (state.last && !resolveId(state.last)) state.last = null;
  }

  function load() {
    var doc = readVersioned(STORE_KEY, null);
    if (doc == null) return;
    state = normalizeDoc(doc);
    prune();
  }

  function snapshot() {
    return {
      v: state.v,
      favorites: state.favorites.slice(),
      recents: state.recents.map(function (row) {
        return { id: row.id, at: row.at };
      }),
      last: state.last
    };
  }

  function save() {
    if (writeTimer) return;
    writeTimer = window.setTimeout(function () {
      writeTimer = 0;
      writeVersioned(STORE_KEY, snapshot());
    }, WRITE_DEBOUNCE_MS);
  }

  function flush() {
    if (!writeTimer) return;
    window.clearTimeout(writeTimer);
    writeTimer = 0;
    writeVersioned(STORE_KEY, snapshot());
  }

  function emit(event, payload) {
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i]({ type: event, payload: payload, at: Date.now() });
      } catch (error) {
        warn("[AriseNavState] listener failed", error);
      }
    }
  }

  /* ------------------------------------------------------------- favourites */

  function getFavorites() {
    return state.favorites.slice();
  }

  function isFavorite(id) {
    return state.favorites.indexOf(id) !== -1;
  }

  function addFavorite(id) {
    var key = typeof id === "string" ? id.trim() : "";
    if (!key) return false;
    if (state.favorites.indexOf(key) !== -1) return false;
    state.favorites.unshift(key);
    state.favorites = state.favorites.slice(0, MAX_FAVORITES);
    save();
    emit("favorites", snapshot());
    return true;
  }

  function removeFavorite(id) {
    var key = typeof id === "string" ? id.trim() : "";
    var index = state.favorites.indexOf(key);
    if (index === -1) return false;
    state.favorites.splice(index, 1);
    save();
    emit("favorites", snapshot());
    return true;
  }

  function toggleFavorite(id) {
    if (isFavorite(id)) {
      removeFavorite(id);
      return false;
    }
    addFavorite(id);
    return true;
  }

  function clearFavorites() {
    state.favorites = [];
    save();
    emit("favorites", snapshot());
    return true;
  }

  /* ---------------------------------------------------------------- recents */

  function getRecents() {
    return state.recents.map(function (row) {
      return { id: row.id, at: row.at };
    });
  }

  function pushRecent(id, meta) {
    var key = typeof id === "string" ? id.trim() : "";
    if (!key) return false;
    var resolved = resolveId(key);
    if (!resolved) return false;
    var now = Date.now();
    state.recents = state.recents.filter(function (row) {
      return row.id !== resolved;
    });
    state.recents.unshift({ id: resolved, at: now });
    state.recents = state.recents.slice(0, MAX_RECENTS);
    save();
    emit("recents", snapshot());
    return true;
  }

  function removeRecent(id) {
    var key = typeof id === "string" ? id.trim() : "";
    var before = state.recents.length;
    state.recents = state.recents.filter(function (row) {
      return row.id !== key;
    });
    if (state.recents.length === before) return false;
    save();
    emit("recents", snapshot());
    return true;
  }

  function clearRecents() {
    state.recents = [];
    save();
    emit("recents", snapshot());
    return true;
  }

  /* ------------------------------------------------------- last destination */

  function getLast() {
    return state.last;
  }

  function setLast(id) {
    var key = typeof id === "string" ? id.trim() : "";
    if (!key) return false;
    var resolved = resolveId(key);
    if (!resolved) return false;
    if (state.last === resolved) return false;
    state.last = resolved;
    save();
    emit("last", snapshot());
    return true;
  }

  /* ------------------------------------------------------------ active page */

  function getActive() {
    return active;
  }

  /* Record the active destination. This is the single entry point the shell
     observer, the palette and the registry all funnel through, so recents and
     last-visited can never disagree about where the user is. */
  function setActive(id, meta) {
    var key = typeof id === "string" ? id.trim() : "";
    if (!key) return false;
    var resolved = resolveId(key);
    if (!resolved) return false;
    var changed = active !== resolved;
    active = resolved;
    pushRecent(resolved, meta);
    setLast(resolved);
    if (changed) emit("active", { id: resolved, meta: meta || {} });
    return true;
  }

  /* -------------------------------------------- observe the shell's own nav
     The shell marks the current destination with aria-current="page" on its
     nav button. Observing that attribute keeps the registry, the palette and
     the breadcrumbs in agreement with the shell without a second router. */
  function readActiveFromDom(root) {
    var scope = root || document;
    if (!scope || !scope.querySelectorAll) return null;
    var currents = scope.querySelectorAll('[aria-current="page"]');
    for (var i = 0; i < currents.length; i++) {
      var current = currents[i];
      // Breadcrumbs also use aria-current="page" for their final crumb. They
      // are a view of the active destination, not an independent nav control.
      if (current.closest && current.closest("[data-arise-breadcrumbs], .arise-breadcrumbs"))
        continue;
      // The React shell owns data-nav-id; data-arise-nav is the public hook for
      // other navigation surfaces. Prefer stable ids over display labels,
      // which can differ (for example, shell "Notes" vs registry "Notes & Wiki").
      var direct = current.getAttribute("data-nav-id") || current.getAttribute("data-arise-nav");
      if (direct) return direct;
      if (!current.matches || !current.matches("button, a, [role='button'], [role='link']"))
        continue;
      var label = (current.getAttribute("title") || current.getAttribute("aria-label") || "")
        .replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, "")
        .trim();
      if (label && window.AriseNavRegistry) {
        var normalized = label.toLowerCase().replace(/\s+/g, " ");
        var found = window.AriseNavRegistry.all({ navOnly: true }).filter(function (entry) {
          return (
            entry.label === label ||
            entry.id === label ||
            entry.label.toLowerCase().replace(/\s+/g, " ") === normalized ||
            entry.id.toLowerCase() === normalized
          );
        });
        if (found.length) return found[0].id;
      }
    }
    return null;
  }

  function observe(root) {
    if (observing || typeof window.MutationObserver !== "function") return;
    var scope = root || document.body;
    if (!scope) return;
    observing = true;
    var scheduled = false;
    var run = function () {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(function () {
        scheduled = false;
        var id = readActiveFromDom(scope);
        if (id) setActive(id, { source: "dom" });
      });
    };
    try {
      observer = new window.MutationObserver(run);
      observer.observe(scope, {
        subtree: true,
        attributes: true,
        attributeFilter: ["aria-current", "data-arise-nav", "title", "aria-label"]
      });
    } catch (error) {
      warn("[AriseNavState] observer failed", error);
      observing = false;
      return;
    }
    var initial = readActiveFromDom(scope);
    if (initial) setActive(initial, { source: "dom" });
    if (document.readyState === "complete" || document.readyState === "interactive") run();
  }

  function onChange(listener) {
    if (typeof listener !== "function") return function () {};
    listeners.push(listener);
    return function () {
      var index = listeners.indexOf(listener);
      if (index !== -1) listeners.splice(index, 1);
    };
  }

  function destroy() {
    if (observer) {
      try {
        observer.disconnect();
      } catch {}
      observer = null;
    }
    observing = false;
    if (writeTimer) {
      window.clearTimeout(writeTimer);
      writeTimer = 0;
    }
    listeners = [];
  }

  storageAvailable();
  load();

  window.AriseNavState = {
    version: VERSION,
    storeKey: STORE_KEY,
    maxRecents: MAX_RECENTS,
    maxFavorites: MAX_FAVORITES,
    getFavorites: getFavorites,
    // Compatibility for existing integrations that used the British spelling.
    getFavourites: getFavorites,
    isFavorite: isFavorite,
    addFavorite: addFavorite,
    removeFavorite: removeFavorite,
    toggleFavorite: toggleFavorite,
    clearFavorites: clearFavorites,
    getRecents: getRecents,
    pushRecent: pushRecent,
    removeRecent: removeRecent,
    clearRecents: clearRecents,
    getLast: getLast,
    setLast: setLast,
    getActive: getActive,
    setActive: setActive,
    getSnapshot: snapshot,
    flush: flush,
    observe: observe,
    readActiveFromDom: readActiveFromDom,
    onChange: onChange,
    destroy: destroy,
    _safeGet: safeGet,
    _safeSet: safeSet,
    _readVersioned: readVersioned,
    _writeVersioned: writeVersioned
  };
})();
