/* ============================================================================
   ARISE · Navigation Deep Links & History 1.0
   ----------------------------------------------------------------------------
   A thin URL layer on top of the existing state-driven shell. ARISE has no URL
   router, so this module never takes over rendering: it translates between a
   validated `#/<destination>` (or `?nav=<destination>`) reference and the
   shell's existing `AriseNavRegistry.go()` navigation hand-off.

     * direct URL access: `#/dsa` opens DSA Tracker on boot;
     * browser back/forward: user transitions push a history entry, and
       `popstate` / `hashchange` activate the corresponding destination;
     * TOC anchors (`#section-1`) are untouched — only `#/` and `?nav=` are
       treated as route references;
     * destination ids are validated against the registry, never echoed into
       HTML or executed;
     * no DOM mutations, so boot CLS and lazy loading are unaffected.
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseNavDeeplink) return;

  var VERSION = "1.0.0";
  var PREFIX = "#/";
  var URL_SKIP_SOURCES = { deeplink: true, history: true };

  var booted = false;
  var bootPending = false;
  var unsub = null;
  var bootTimer = 0;
  var sectionTimer = 0;
  var sectionGeneration = 0;
  var SECTION_RETRY_MS = 100;
  var SECTION_MAX_ATTEMPTS = 12;
  var TAB_KEY_ATTRIBUTES = [
    "data-wnav-id",
    "data-wnav-key",
    "data-tab",
    "data-cal-view",
    "data-dvp-tab",
    "data-dmp-tab",
    "data-sheet",
    "data-ka-tab",
    "data-mi-tab",
    "data-rpg-view",
    "data-sp-action"
  ];
  var PANEL_KEY_ATTRIBUTES = [
    "data-wnav-panel",
    "data-tab-panel",
    "data-panel",
    "data-dvp-tab-panel",
    "data-dmp-tab-panel",
    "data-ish-panel",
    "data-mi-panel",
    "data-sp-panel",
    "data-lp-panel"
  ];

  function registry() {
    return window.AriseNavRegistry || null;
  }

  function state() {
    return window.AriseNavState || null;
  }

  /* Accept only ids the registry knows. Returns a canonical destination id or
     null; never returns raw user input. */
  function validate(raw) {
    var reg = registry();
    if (!reg || typeof raw !== "string") return null;
    var cleaned = raw.trim().replace(/^#\/?/, "");
    if (!cleaned || cleaned.length > 120) return null;
    try {
      cleaned = decodeURIComponent(cleaned);
    } catch {
      return null;
    }
    var entry = reg.resolve(cleaned);
    return entry ? entry.id : null;
  }

  function parse(reference) {
    var text = typeof reference === "string" ? reference : "";
    if (!text) return null;
    var id = null;
    var section = null;
    if (text.indexOf(PREFIX) === 0) {
      var rest = text.slice(PREFIX.length);
      var slash = rest.indexOf("/");
      if (slash !== -1) {
        id = validate(rest.slice(0, slash));
        section = rest.slice(slash + 1);
      } else {
        id = validate(rest);
      }
    } else if (text.indexOf("#nav=") === 0 || text.indexOf("?nav=") === 0) {
      var amp = text.indexOf("&", 5);
      id = validate(amp === -1 ? text.slice(5) : text.slice(5, amp));
    }
    if (!id) return null;
    if (section) {
      section = section.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80) || null;
    }
    return { id: id, section: section };
  }

  function read() {
    try {
      var fromHash = parse(window.location.hash || "");
      if (fromHash) return fromHash;
      var query = window.location.search || "";
      var match = /(?:^|[?&])nav=([^&]*)/.exec(query);
      if (!match) return null;
      return parse("?nav=" + match[1]);
    } catch {
      return null;
    }
  }

  function hrefFor(id, section) {
    var canonical = validate(id);
    if (!canonical) return null;
    var href = PREFIX + encodeURIComponent(canonical);
    if (section) href += "/" + encodeURIComponent(section);
    return href;
  }

  function currentHash() {
    try {
      return window.location.hash || "";
    } catch {
      return "";
    }
  }

  function historyHref(desired) {
    // A hash route takes precedence over ?nav=, but leaving the old query in
    // place makes a later hash removal unexpectedly restore the old route.
    // Remove only that parameter and preserve the path and other parameters.
    if (!/[?&]nav=/.test(window.location.search || "")) return desired;
    try {
      var url = new window.URL(window.location.href);
      url.searchParams.delete("nav");
      var query = url.searchParams.toString();
      return url.pathname + (query ? "?" + query : "") + desired;
    } catch {
      return desired;
    }
  }

  function writeUrl(target, replace) {
    if (!target) return false;
    var desired = hrefFor(target.id, target.section);
    if (!desired) return false;
    var sameHash = desired === currentHash();
    var hasNavQuery = /[?&]nav=/.test(window.location.search || "");
    if (sameHash && !hasNavQuery) return false;
    var destination = historyHref(desired);
    try {
      var useReplace = replace || sameHash;
      if (
        window.history &&
        typeof window.history[useReplace ? "replaceState" : "pushState"] === "function"
      ) {
        window.history[useReplace ? "replaceState" : "pushState"](
          { ariseNavId: target.id },
          "",
          destination
        );
        return true;
      }
      // No History API: assignment still makes the destination shareable and
      // fires hashchange, which the listener below handles as a history event.
      window.location.hash = desired;
      return true;
    } catch {
      return false;
    }
  }

  function sectionRoot() {
    return document.getElementById("arise-main") || document.querySelector("main") || document;
  }

  function keyFor(node, attributes) {
    for (var i = 0; i < attributes.length; i++) {
      var value = node.getAttribute(attributes[i]);
      if (value) return value;
    }
    return null;
  }

  function sectionNodes(section) {
    var root = sectionRoot();
    var nodes = [];
    if (!root) return nodes;
    var byId = document.getElementById(section);
    if (byId && (root === document || root.contains(byId))) nodes.push(byId);
    if (!root.querySelectorAll) return nodes;
    var selector =
      "[role='tab'], [data-section], " +
      TAB_KEY_ATTRIBUTES.map(function (attribute) {
        return "[" + attribute + "]";
      }).join(", ") +
      ", " +
      PANEL_KEY_ATTRIBUTES.map(function (attribute) {
        return "[" + attribute + "]";
      }).join(", ");
    var candidates = root.querySelectorAll(selector);
    for (var i = 0; i < candidates.length; i++) {
      var node = candidates[i];
      var value =
        keyFor(node, TAB_KEY_ATTRIBUTES) ||
        keyFor(node, PANEL_KEY_ATTRIBUTES) ||
        node.getAttribute("data-section");
      if (!value && node.getAttribute("role") === "tab") value = node.id;
      if (value === section && nodes.indexOf(node) === -1) nodes.push(node);
    }
    return nodes;
  }

  function isSectionTab(node) {
    return !!(
      (node.getAttribute("role") === "tab" || keyFor(node, TAB_KEY_ATTRIBUTES)) &&
      node.matches
    );
  }

  function sectionPanel(tab, section) {
    var controlled = tab.getAttribute("aria-controls");
    var panel = controlled ? document.getElementById(controlled) : null;
    if (panel) return panel;
    var root = (tab.closest && tab.closest("[data-wnav-root]")) || sectionRoot();
    if (!root || !root.querySelectorAll) return null;
    var panels = root.querySelectorAll(
      "[data-wnav-panel], [data-tab-panel], [data-panel], [data-dvp-tab-panel], " +
        "[data-dmp-tab-panel], [data-ish-panel], [data-mi-panel], [data-sp-panel], [data-lp-panel]"
    );
    for (var i = 0; i < panels.length; i++) {
      var candidate = panels[i];
      var value = keyFor(candidate, PANEL_KEY_ATTRIBUTES);
      if (value === section || (tab.id && candidate.getAttribute("aria-labelledby") === tab.id))
        return candidate;
    }
    return null;
  }

  function scrollSectionTarget(target) {
    var section = keyFor(target, TAB_KEY_ATTRIBUTES) || target.getAttribute("data-section");
    var panel = isSectionTab(target) && section ? sectionPanel(target, section) : null;
    var destination = panel || target;
    if (!destination || typeof destination.scrollIntoView !== "function") return;
    var behavior =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth";
    try {
      destination.scrollIntoView({ behavior: behavior, block: "start" });
    } catch {
      destination.scrollIntoView();
    }
  }

  function resolveSection(section) {
    var nodes = sectionNodes(section);
    for (var i = 0; i < nodes.length; i++) {
      var target = nodes[i];
      if (target.closest && target.closest("[hidden]")) continue;
      if (
        isSectionTab(target) &&
        target.getAttribute("aria-selected") !== "true" &&
        target.getAttribute("aria-current") !== "page" &&
        typeof target.click === "function"
      ) {
        // Adopted and created widget tabs both own their click behavior. Use
        // that behavior instead of duplicating tab state in the URL layer.
        target.click();
      }
      scrollSectionTarget(target);
      return true;
    }
    return false;
  }

  function applySection(section) {
    if (!section) return;
    if (sectionTimer) window.clearTimeout(sectionTimer);
    var generation = ++sectionGeneration;
    var attempts = 0;
    var attempt = function () {
      if (generation !== sectionGeneration) return;
      if (resolveSection(section)) return;
      attempts += 1;
      if (attempts < SECTION_MAX_ATTEMPTS)
        sectionTimer = window.setTimeout(attempt, SECTION_RETRY_MS);
    };
    attempt();
  }

  function activateFromUrl(source) {
    var parsed = read();
    if (!parsed) return false;
    var st = state();
    if (source === "history" && st && st.getActive() === parsed.id && !parsed.section) return false;
    var reg = registry();
    if (!reg || typeof reg.go !== "function") return false;
    var handled = !!reg.go(parsed.id, { source: source, section: parsed.section });
    if (handled && parsed.section) applySection(parsed.section);
    return handled;
  }

  function onHistoryEvent() {
    activateFromUrl("history");
  }

  function onStateChange(change) {
    if (!change || change.type !== "active") return;
    var payload = change.payload || {};
    var source = (payload.meta && payload.meta.source) || payload.source;
    // The shell can publish its initial DOM selection while a boot deep link
    // is still waiting for the widgets. Do not let that observation rewrite
    // the explicitly requested URL; later DOM navigation is user navigation.
    if (source === "dom" && bootPending) return;
    if (URL_SKIP_SOURCES[source]) return;
    writeUrl({ id: payload.id }, false);
  }

  /* Resolve a boot-time URL reference once the shell has rendered its nav
     buttons. If no deep link is present, this is a pure no-op. */
  function boot() {
    if (booted) return;
    booted = true;
    var initial = read();
    if (initial) {
      bootPending = true;
      var attempt = function () {
        bootTimer = 0;
        var st = state();
        // Only apply a boot deep link if its destination has not been reached
        // yet; never override a destination the user already chose.
        if (st && st.getActive() === initial.id && !initial.section) {
          bootPending = false;
          return;
        }
        activateFromUrl("deeplink");
        // The explicit URL has had its opportunity to win. Subsequent DOM
        // observations represent real shell navigation and may update it.
        bootPending = false;
      };
      if (window.__ariseWidgetsReady) {
        bootTimer = window.setTimeout(attempt, 60);
      } else {
        window.addEventListener("arise:widgets-ready", function ready() {
          window.removeEventListener("arise:widgets-ready", ready);
          if (bootTimer) window.clearTimeout(bootTimer);
          bootTimer = window.setTimeout(attempt, 60);
        });
        bootTimer = window.setTimeout(attempt, 350);
      }
    }
    if (state() && typeof state().onChange === "function" && !unsub) {
      unsub = state().onChange(onStateChange);
    }
    window.addEventListener("popstate", onHistoryEvent, false);
    window.addEventListener("hashchange", onHistoryEvent, false);
  }

  function destroy() {
    if (bootTimer) {
      window.clearTimeout(bootTimer);
      bootTimer = 0;
    }
    if (sectionTimer) {
      window.clearTimeout(sectionTimer);
      sectionTimer = 0;
    }
    sectionGeneration += 1;
    if (unsub) {
      try {
        unsub();
      } catch {}
      unsub = null;
    }
    window.removeEventListener("popstate", onHistoryEvent, false);
    window.removeEventListener("hashchange", onHistoryEvent, false);
    bootPending = false;
    booted = false;
  }

  window.AriseNavDeeplink = {
    version: VERSION,
    parse: parse,
    read: read,
    hrefFor: hrefFor,
    writeUrl: writeUrl,
    activateFromUrl: activateFromUrl,
    boot: boot,
    destroy: destroy
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
