/* ============================================================================
   ARISE · Universal Widget Switching Engine 3.0
   ----------------------------------------------------------------------------
   create() owns the existing navHtml/panelWrap/wire API used by the shared
   widgets. adopt() progressively enhances widget-owned tablists without
   taking ownership of their state or lazy-loading logic. Both paths share the
   same indicator, keyboard, swipe and motion primitives.

   Panels are hidden, never recreated, during a normal create() tab switch.
   WAAPI is used only when the browser and layout support it; reduced motion,
   hidden documents and non-layout environments use an instant, safe switch.
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseWidgetNav) return;

  /* --------------------------------------------------------------------------
     Small, dependency-free helpers
     -------------------------------------------------------------------------- */
  var instanceSeq = 0;
  var adoptedSeq = 0;
  var instances = [];
  var adoptedControllers = [];
  var resizeEntries = [];
  var resizeBindings = [];
  var trackedRails = [];
  var cleanupBusBound = false;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function toArray(value) {
    return Array.prototype.slice.call(value || []);
  }

  function docFor(node) {
    if (node && node.nodeType === 9) return node;
    return (node && node.ownerDocument) || document;
  }

  function winFor(node) {
    var doc = docFor(node);
    return (doc && doc.defaultView) || window;
  }

  function connected(node) {
    return !!node && node.isConnected !== false;
  }

  function closest(node, selector) {
    return node && node.closest ? node.closest(selector) : null;
  }

  function setAttr(node, name, value) {
    if (!node) return;
    if (node.getAttribute(name) !== String(value)) node.setAttribute(name, String(value));
  }

  function removeAttr(node, name) {
    if (node && node.hasAttribute(name)) node.removeAttribute(name);
  }

  function readSaved(win, key, sections, fallback) {
    if (!key) return fallback;
    try {
      var value = win.localStorage.getItem(key);
      var valid = sections.some(function (section) {
        return section.id === value && !section.disabled;
      });
      return valid ? value : fallback;
    } catch {
      return fallback;
    }
  }

  function writeSaved(win, key, value) {
    if (!key) return;
    try {
      win.localStorage.setItem(key, value);
    } catch {
      // Storage can be unavailable in private/embedded contexts. Navigation
      // still works for this session; persistence is simply best-effort.
    }
  }

  function prefersReducedMotion(win) {
    try {
      var doc = win.document;
      if (doc && doc.documentElement && doc.documentElement.classList.contains("perf-lite"))
        return true;
      return !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch {
      return false;
    }
  }

  function hasLayout(node) {
    if (!node) return false;
    try {
      if (node.getClientRects && node.getClientRects().length) return true;
    } catch {}
    return !!(node.offsetWidth || node.offsetHeight);
  }

  function canAnimate(node) {
    return !!(node && typeof node.animate === "function");
  }

  function raf(win, fn) {
    return typeof win.requestAnimationFrame === "function"
      ? win.requestAnimationFrame(fn)
      : win.setTimeout(fn, 0);
  }

  function cancelRaf(win, id) {
    if (!id) return;
    if (typeof win.cancelAnimationFrame === "function") win.cancelAnimationFrame(id);
    else win.clearTimeout(id);
  }

  function warn() {
    try {
      if (window.console && console.warn) console.warn.apply(console, arguments);
    } catch {}
  }

  function debugError(opts, id, error) {
    if (typeof opts.onLoadError === "function") {
      try {
        opts.onLoadError(id, error);
      } catch {}
    }
    if (opts.debug) warn("[AriseWidgetNav] panel failed: " + id, error);
  }

  function nextId(prefix) {
    instanceSeq += 1;
    return (prefix || "awnav-") + instanceSeq + "-" + Math.random().toString(36).slice(2, 6);
  }

  /* --------------------------------------------------------------------------
     Shared resize/observer registry. Entries are disposed when their rail is
     detached, while create() instances themselves remain remountable.
     -------------------------------------------------------------------------- */
  function pruneDisconnected() {
    for (var i = resizeEntries.length - 1; i >= 0; i--) {
      var entry = resizeEntries[i];
      if (!connected(entry.rail)) {
        resizeEntries.splice(i, 1);
        if (typeof entry.dispose === "function") {
          try {
            entry.dispose();
          } catch {}
        }
      }
    }
    for (var j = trackedRails.length - 1; j >= 0; j--) {
      var tracked = trackedRails[j];
      if (!connected(tracked.rail)) {
        var trackedDoc = docFor(tracked.rail);
        if (trackedDoc.__wnavBackButton) trackedDoc.__wnavBackButton.hidden = true;
        if (trackedDoc.__wnavActiveScrollRail === tracked.rail)
          trackedDoc.__wnavActiveScrollRail = null;
        try {
          tracked.io.disconnect();
        } catch {}
        trackedRails.splice(j, 1);
      }
    }
    for (var k = instances.length - 1; k >= 0; k--) {
      var instance = instances[k];
      if (typeof instance.prune === "function") instance.prune();
      if (instance.destroyed) instances.splice(k, 1);
    }
    for (var a = adoptedControllers.length - 1; a >= 0; a--) {
      if (!connected(adoptedControllers[a].rail)) adoptedControllers[a].destroy();
    }
  }

  function registerResize(rail, fn, dispose) {
    pruneDisconnected();
    var win = winFor(rail);
    var entry = { rail: rail, fn: fn, dispose: dispose };
    resizeEntries.push(entry);
    var binding = null;
    for (var i = 0; i < resizeBindings.length; i++) {
      if (resizeBindings[i].win === win) binding = resizeBindings[i];
    }
    if (!binding) {
      binding = { win: win, raf: 0 };
      resizeBindings.push(binding);
      var currentBinding = binding;
      win.addEventListener(
        "resize",
        function () {
          if (currentBinding.raf) return;
          currentBinding.raf = raf(win, function () {
            currentBinding.raf = 0;
            pruneDisconnected();
            resizeEntries.slice().forEach(function (item) {
              if (winFor(item.rail) === win) {
                try {
                  item.fn();
                } catch {}
              }
            });
          });
        },
        { passive: true }
      );
    }
    var active = true;
    return function () {
      if (!active) return;
      active = false;
      var index = resizeEntries.indexOf(entry);
      if (index !== -1) resizeEntries.splice(index, 1);
    };
  }

  function ensureCleanupBus() {
    if (cleanupBusBound) return;
    var bus = window.__ARISE_MUTATION_BUS__;
    if (!bus || typeof bus.subscribe !== "function") return;
    cleanupBusBound = true;
    bus.subscribe(function (records) {
      if (!resizeEntries.length && !trackedRails.length) return;
      for (var i = 0; i < records.length; i++) {
        if (records[i].removedNodes && records[i].removedNodes.length) {
          pruneDisconnected();
          return;
        }
      }
    });
  }

  /* --------------------------------------------------------------------------
     Shared screen-reader region and back-to-tabs control
     -------------------------------------------------------------------------- */
  function announce(node, label) {
    if (!label) return;
    var doc = docFor(node);
    if (!doc || !doc.body) return;
    var region = doc.__wnavLiveRegion;
    if (!region || !region.isConnected) {
      region = doc.createElement("div");
      region.className = "wnav-sr-only";
      region.setAttribute("role", "status");
      region.setAttribute("aria-live", "polite");
      doc.body.appendChild(region);
      doc.__wnavLiveRegion = region;
    }
    region.textContent = label + " tab selected";
  }

  function backButton(doc) {
    if (doc.__wnavBackButton) return doc.__wnavBackButton;
    var button = doc.createElement("button");
    button.type = "button";
    button.className = "wnav-back-to-tabs";
    button.textContent = "↑ Tabs";
    button.hidden = true;
    button.addEventListener("click", function () {
      var rail = doc.__wnavActiveScrollRail;
      if (rail && typeof rail.scrollIntoView === "function") {
        rail.scrollIntoView({
          behavior: prefersReducedMotion(winFor(rail)) ? "auto" : "smooth",
          block: "start"
        });
      }
      button.hidden = true;
      doc.__wnavActiveScrollRail = null;
    });
    doc.body.appendChild(button);
    doc.__wnavBackButton = button;
    return button;
  }

  function observeBackToTabs(rail) {
    if (!connected(rail) || rail.__wnavBackToTabsInit) return;
    var win = winFor(rail);
    if (typeof win.IntersectionObserver !== "function") return;
    var doc = docFor(rail);
    var button = backButton(doc);
    rail.__wnavBackToTabsInit = true;
    var io = new win.IntersectionObserver(
      function (entries) {
        if (!connected(rail)) {
          pruneDisconnected();
          return;
        }
        var entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          if (doc.__wnavActiveScrollRail === rail) {
            button.hidden = true;
            doc.__wnavActiveScrollRail = null;
          }
        } else if (entry.boundingClientRect.top < 0) {
          doc.__wnavActiveScrollRail = rail;
          button.hidden = false;
        }
      },
      { threshold: 0 }
    );
    rail.__wnavBackIO = io;
    trackedRails.push({ rail: rail, io: io, active: true });
    io.observe(rail);
  }

  function unobserveBackToTabs(rail) {
    if (!rail) return;
    if (rail.__wnavBackIO) {
      try {
        rail.__wnavBackIO.disconnect();
      } catch {}
      rail.__wnavBackIO = null;
    }
    rail.__wnavBackToTabsInit = false;
    for (var i = trackedRails.length - 1; i >= 0; i--) {
      if (trackedRails[i].rail === rail) trackedRails.splice(i, 1);
    }
    var doc = docFor(rail);
    if (doc.__wnavActiveScrollRail === rail) {
      doc.__wnavActiveScrollRail = null;
      if (doc.__wnavBackButton) doc.__wnavBackButton.hidden = true;
    }
  }

  /* --------------------------------------------------------------------------
     Scroll rail affordances and safe horizontal swipe handling
     -------------------------------------------------------------------------- */
  function wireScrollStateAndChevrons(rail) {
    if (!connected(rail) || rail.__wnavScrollInit) return function () {};
    rail.__wnavScrollInit = true;
    var win = winFor(rail);
    var doc = docFor(rail);
    var finePointer = false;
    try {
      finePointer = !!(win.matchMedia && win.matchMedia("(any-pointer: fine)").matches);
    } catch {}
    var previous = null;
    var next = null;
    var wrap = null;
    var parent = rail.parentNode;

    function scrollStep(delta) {
      if (typeof rail.scrollBy === "function") {
        rail.scrollBy({
          left: delta,
          behavior: prefersReducedMotion(win) ? "auto" : "smooth"
        });
      } else {
        rail.scrollLeft += delta;
      }
    }

    if (finePointer && parent) {
      previous = doc.createElement("button");
      previous.type = "button";
      previous.className = "wnav-chevron wnav-chevron-prev";
      previous.setAttribute("aria-label", "Scroll tabs left");
      previous.setAttribute("tabindex", "-1");
      previous.textContent = "‹";
      previous.addEventListener("click", function () {
        scrollStep(-140);
      });
      next = doc.createElement("button");
      next.type = "button";
      next.className = "wnav-chevron wnav-chevron-next";
      next.setAttribute("aria-label", "Scroll tabs right");
      next.setAttribute("tabindex", "-1");
      next.textContent = "›";
      next.addEventListener("click", function () {
        scrollStep(140);
      });
      wrap = doc.createElement("div");
      wrap.className = "wnav-chevron-wrap";
      parent.insertBefore(wrap, rail);
      wrap.appendChild(previous);
      wrap.appendChild(rail);
      wrap.appendChild(next);
    }

    var frame = 0;
    function sync() {
      frame = 0;
      if (!connected(rail)) return;
      var left = rail.scrollLeft || 0;
      var max = Math.max(0, (rail.scrollWidth || 0) - (rail.clientWidth || 0));
      rail.classList.toggle("wnav--scroll-start", left > 4);
      rail.classList.toggle("wnav--scroll-end", left < max - 4);
      if (previous && next) {
        var overflow = max > 4;
        previous.hidden = !overflow;
        next.hidden = !overflow;
      }
    }
    function schedule() {
      if (frame) return;
      frame = raf(win, sync);
    }
    rail.addEventListener("scroll", schedule, { passive: true });
    var offResize = previous
      ? registerResize(rail, schedule, function () {
          if (frame) cancelRaf(win, frame);
          frame = 0;
        })
      : null;
    schedule();

    var cleaned = false;
    return function () {
      if (cleaned) return;
      cleaned = true;
      rail.removeEventListener("scroll", schedule);
      if (offResize) offResize();
      if (frame) cancelRaf(win, frame);
      frame = 0;
      if (wrap && rail.parentNode === wrap && parent) {
        // A widget may have replaced its whole host while this cleanup was
        // pending. In that case the old wrapper is already detached; moving
        // the rail back into the old parent would throw and skip the new wire.
        if (wrap.parentNode === parent) {
          parent.insertBefore(rail, wrap);
          parent.removeChild(wrap);
        }
      }
      rail.__wnavScrollInit = false;
    };
  }

  function wireSwipe(host, panelForTarget, step) {
    if (!host || typeof step !== "function") return function () {};
    var win = winFor(host);
    var startX = 0;
    var startY = 0;
    var tracking = false;

    function interactive(target, panel) {
      if (!target || !target.closest) return true;
      if (
        target.closest(
          'input, textarea, select, button, a, [role="slider"], [contenteditable="true"], [data-wnav-no-swipe]'
        )
      )
        return true;
      for (var node = target; node && node !== panel; node = node.parentElement) {
        if (!node || node.nodeType !== 1) continue;
        try {
          var style = win.getComputedStyle(node);
          if (
            (style.overflowX === "auto" || style.overflowX === "scroll") &&
            node.scrollWidth > node.clientWidth
          )
            return true;
        } catch {}
      }
      return false;
    }

    function touchStart(event) {
      if (!event.touches || event.touches.length !== 1) {
        tracking = false;
        return;
      }
      var panel = panelForTarget(event.target);
      if (!panel || interactive(event.target, panel)) {
        tracking = false;
        return;
      }
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
      tracking = true;
    }
    function touchEnd(event) {
      if (!tracking) return;
      tracking = false;
      var touch = event.changedTouches && event.changedTouches[0];
      if (!touch) return;
      try {
        var selection = win.getSelection && win.getSelection();
        if (selection && String(selection).length) return;
      } catch {}
      var dx = touch.clientX - startX;
      var dy = touch.clientY - startY;
      if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.35) return;
      step(dx < 0 ? 1 : -1);
    }
    function touchCancel() {
      tracking = false;
    }
    host.addEventListener("touchstart", touchStart, { passive: true });
    host.addEventListener("touchend", touchEnd, { passive: true });
    host.addEventListener("touchcancel", touchCancel, { passive: true });
    return function () {
      host.removeEventListener("touchstart", touchStart);
      host.removeEventListener("touchend", touchEnd);
      host.removeEventListener("touchcancel", touchCancel);
    };
  }

  function scrollTabIntoView(rail, tab, smooth) {
    if (!rail || !tab || rail.scrollWidth <= rail.clientWidth + 4) return;
    var left = tab.offsetLeft || 0;
    var width = tab.offsetWidth || 0;
    var viewLeft = rail.scrollLeft || 0;
    var viewRight = viewLeft + rail.clientWidth;
    if (left >= viewLeft && left + width <= viewRight) return;
    var destination = Math.max(0, left - (rail.clientWidth - width) / 2);
    var behavior = smooth && !prefersReducedMotion(winFor(rail)) ? "smooth" : "auto";
    try {
      if (typeof rail.scrollTo === "function")
        rail.scrollTo({ left: destination, behavior: behavior });
      else rail.scrollLeft = destination;
    } catch {
      rail.scrollLeft = destination;
    }
  }

  /* --------------------------------------------------------------------------
     WAAPI records: only animations created by this engine are cancelled.
     -------------------------------------------------------------------------- */
  function animatePanel(panel, keyframes, options, state, onSettled) {
    if (!canAnimate(panel)) return null;
    var win = winFor(panel);
    var animation;
    try {
      animation = panel.animate(keyframes, options);
    } catch {
      return null;
    }
    var record = {
      panel: panel,
      animation: animation,
      state: state,
      settled: false,
      timer: 0,
      onSettled: onSettled
    };
    state.animations.push(record);
    function removeRecord() {
      var index = state.animations.indexOf(record);
      if (index !== -1) state.animations.splice(index, 1);
    }
    function settle(cancelled) {
      if (record.settled) return;
      record.settled = true;
      if (record.timer) win.clearTimeout(record.timer);
      removeRecord();
      try {
        animation.cancel();
      } catch {}
      if (typeof record.onSettled === "function") record.onSettled(cancelled);
    }
    record.cancel = function () {
      settle(true);
    };
    if (animation.finished && typeof animation.finished.then === "function") {
      animation.finished.then(
        function () {
          settle(false);
        },
        function () {
          settle(true);
        }
      );
    }
    // A throttled/background animation must not strand a panel in transition.
    record.timer = win.setTimeout(
      function () {
        settle(false);
      },
      Math.max(50, (options.duration || 200) + 250)
    );
    return record;
  }

  function cancelAnimations(state) {
    if (!state) return;
    state.animations.slice().forEach(function (record) {
      try {
        record.cancel();
      } catch {}
    });
    state.animations = [];
  }

  /* --------------------------------------------------------------------------
     Animated active indicator, shared by create() and adopt()
     -------------------------------------------------------------------------- */
  function ensureIndicator(rail) {
    var doc = docFor(rail);
    var indicator = null;
    toArray(rail.children).forEach(function (child) {
      if (child.classList && child.classList.contains("wnav-indicator")) indicator = child;
    });
    if (!indicator) {
      indicator = doc.createElement("span");
      indicator.className = "wnav-indicator";
      indicator.setAttribute("aria-hidden", "true");
      rail.insertBefore(indicator, rail.firstChild);
    }
    indicator.setAttribute("data-wnav-indicator", "1");
    return indicator;
  }

  function indicatorBox(rail, tab) {
    var left = tab.offsetLeft || 0;
    var top = tab.offsetTop || 0;
    var width = tab.offsetWidth || 0;
    var height = tab.offsetHeight || 0;
    if ((!width || !height) && tab.getBoundingClientRect && rail.getBoundingClientRect) {
      try {
        var tabRect = tab.getBoundingClientRect();
        var railRect = rail.getBoundingClientRect();
        left = tabRect.left - railRect.left + (rail.scrollLeft || 0);
        top = tabRect.top - railRect.top + (rail.scrollTop || 0);
        width = tabRect.width;
        height = tabRect.height;
      } catch {}
    }
    return { left: left, top: top, width: width, height: height };
  }

  function createIndicatorController(rail, getActiveTab, getTabs, opts) {
    opts = opts || {};
    var win = winFor(rail);
    var indicator = ensureIndicator(rail);
    if (opts.indicatorMs)
      rail.style.setProperty("--wnav-indicator-duration", opts.indicatorMs + "ms");
    var destroyed = false;
    var frame = 0;
    var resizeObserver = null;
    var mutationObserver = null;
    var offResize = null;

    function position(instant) {
      if (destroyed || !connected(rail)) return;
      var tab = getActiveTab();
      if (!tab || !connected(tab)) {
        indicator.style.opacity = "0";
        rail.classList.remove("wnav--has-indicator");
        return;
      }
      var box = indicatorBox(rail, tab);
      if (!box.width || !box.height) {
        // jsdom and hidden rails have no layout. The selected pill remains the
        // accessible fallback; a later ResizeObserver/window resize retries.
        indicator.style.opacity = "0";
        rail.classList.remove("wnav--has-indicator");
        return;
      }
      rail.classList.add("wnav--has-indicator");
      if (instant) indicator.classList.add("wnav-indicator--no-anim");
      indicator.style.left = "0px";
      indicator.style.top = "0px";
      indicator.style.width = box.width + "px";
      indicator.style.height = box.height + "px";
      indicator.style.transform = "translate(" + box.left + "px, " + box.top + "px)";
      indicator.style.opacity = "1";
      if (instant) {
        raf(win, function () {
          if (!destroyed) indicator.classList.remove("wnav-indicator--no-anim");
        });
      }
    }

    function schedule(instant) {
      if (destroyed || frame) return;
      frame = raf(win, function () {
        frame = 0;
        position(instant);
      });
    }

    function observeTabs() {
      if (!resizeObserver || typeof getTabs !== "function") return;
      getTabs().forEach(function (tab) {
        try {
          resizeObserver.observe(tab);
        } catch {}
      });
    }

    function cleanupObservers() {
      if (resizeObserver) {
        try {
          resizeObserver.disconnect();
        } catch {}
        resizeObserver = null;
      }
      if (mutationObserver) {
        try {
          mutationObserver.disconnect();
        } catch {}
        mutationObserver = null;
      }
      if (offResize) {
        offResize();
        offResize = null;
      }
      if (frame) cancelRaf(win, frame);
      frame = 0;
    }

    position(true);
    if (typeof win.ResizeObserver === "function") {
      try {
        resizeObserver = new win.ResizeObserver(function () {
          observeTabs();
          schedule(true);
        });
        resizeObserver.observe(rail);
        observeTabs();
      } catch {
        resizeObserver = null;
      }
    }
    if (typeof win.MutationObserver === "function") {
      try {
        mutationObserver = new win.MutationObserver(function (records) {
          var childrenChanged = false;
          var tabChanged = false;
          records.forEach(function (record) {
            if (record.type === "childList") childrenChanged = true;
            else if (record.target !== rail && record.target !== indicator) tabChanged = true;
          });
          if (childrenChanged) {
            observeTabs();
            schedule(true);
          } else if (tabChanged) schedule(false);
        });
        mutationObserver.observe(rail, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["aria-selected", "data-active", "aria-current", "disabled", "class"]
        });
      } catch {
        mutationObserver = null;
      }
    }
    offResize = registerResize(
      rail,
      function () {
        schedule(true);
        if (typeof opts.onResize === "function") opts.onResize();
      },
      cleanupObservers
    );
    if (docFor(rail).fonts && docFor(rail).fonts.ready) {
      try {
        docFor(rail).fonts.ready.then(
          function () {
            schedule(true);
          },
          function () {}
        );
      } catch {}
    }

    return {
      position: position,
      refresh: function () {
        schedule(false);
      },
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        cleanupObservers();
        rail.classList.remove("wnav--has-indicator");
        if (opts.removeIndicator !== false && indicator.parentNode)
          indicator.parentNode.removeChild(indicator);
      }
    };
  }

  /* --------------------------------------------------------------------------
     Shared motion configuration
     -------------------------------------------------------------------------- */
  var TOKENS = {
    version: "3.0.0",
    exitMs: 110,
    enterMs: 200,
    indicatorMs: 220,
    hoverMs: 140,
    focusMs: 120,
    ease: "cubic-bezier(0.22, 1, 0.36, 1)",
    slidePx: 8
  };

  function animationOptions(opts) {
    var value = (opts && opts.animation) || {};
    return {
      exitMs: typeof value.exitMs === "number" ? value.exitMs : TOKENS.exitMs,
      enterMs: typeof value.enterMs === "number" ? value.enterMs : TOKENS.enterMs,
      indicatorMs: typeof value.indicatorMs === "number" ? value.indicatorMs : TOKENS.indicatorMs,
      ease: typeof value.ease === "string" ? value.ease : TOKENS.ease,
      slidePx: typeof value.slidePx === "number" ? value.slidePx : TOKENS.slidePx
    };
  }

  function loadingHtml() {
    return (
      '<div class="wnav-panel-loading" role="status">' +
      '<span class="wnav-panel-spinner" aria-hidden="true"></span>' +
      "<span>Loading…</span></div>"
    );
  }

  function errorHtml(id) {
    return (
      '<div class="wnav-panel-error" role="alert">' +
      "<p>This section could not be loaded.</p>" +
      '<button type="button" class="wnav-panel-retry" data-wnav-retry="' +
      esc(id) +
      '">Retry</button></div>'
    );
  }

  /* --------------------------------------------------------------------------
     create(): the existing shared-widget API, with independent host state
     -------------------------------------------------------------------------- */
  function create(opts) {
    opts = opts || {};
    var seen = Object.create(null);
    var sections = [];
    toArray(opts.sections).forEach(function (raw) {
      if (!raw || raw.id == null || raw.id === "") return;
      var id = String(raw.id);
      if (seen[id]) {
        warn("[AriseWidgetNav] duplicate section id ignored: " + id);
        return;
      }
      seen[id] = true;
      sections.push({
        id: id,
        label: raw.label == null ? id : String(raw.label),
        icon: raw.icon == null ? "" : String(raw.icon),
        disabled: !!raw.disabled
      });
    });
    var firstEnabled = sections.filter(function (section) {
      return !section.disabled;
    })[0];
    var requestedDefault =
      opts.defaultSection != null
        ? sections.filter(function (section) {
            return section.id === String(opts.defaultSection) && !section.disabled;
          })[0]
        : null;
    var defaultSection = requestedDefault ? requestedDefault.id : firstEnabled && firstEnabled.id;
    var storageKey = opts.storageKey || null;
    var navUid = nextId("awnav-");
    var activeId = readSaved(window, storageKey, sections, defaultSection || "");
    var anim = animationOptions(opts);
    var animateEnabled = opts.animate !== false;
    var swipeEnabled = opts.swipe !== false;
    var factories = Object.create(null);
    var pendingFactories = Object.create(null);
    var hostStates = [];
    var hosts = [];
    var lastWiredActiveId = null;
    var destroyed = false;
    var requestSeq = 0;
    var api;

    function sectionById(id) {
      for (var i = 0; i < sections.length; i++) if (sections[i].id === id) return sections[i];
      return null;
    }
    function sectionIndex(id) {
      for (var i = 0; i < sections.length; i++) if (sections[i].id === id) return i;
      return -1;
    }
    function tabDomId(id) {
      return navUid + "-tab-" + id;
    }
    function panelDomId(id) {
      return navUid + "-panel-" + id;
    }
    function owns(node, kind) {
      return (
        node &&
        node.getAttribute("data-wnav-instance") === navUid &&
        node.getAttribute(kind) != null
      );
    }
    function railFor(host) {
      if (!host) return null;
      if (owns(host, "data-wnav-root")) return host;
      var rails = toArray(host.querySelectorAll("[data-wnav-root]"));
      for (var i = 0; i < rails.length; i++) if (owns(rails[i], "data-wnav-root")) return rails[i];
      return null;
    }
    function panelsFor(host) {
      if (!host) return [];
      return toArray(host.querySelectorAll("[data-wnav-panel]")).filter(function (panel) {
        return owns(panel, "data-wnav-panel");
      });
    }
    function panelFor(host, id) {
      var panels = panelsFor(host);
      for (var i = 0; i < panels.length; i++)
        if (panels[i].getAttribute("data-wnav-panel") === id) return panels[i];
      return null;
    }
    function tabsFor(host) {
      var rail = railFor(host);
      return rail ? toArray(rail.querySelectorAll("[data-wnav-id]")) : [];
    }
    function tabFor(host, id) {
      var tabs = tabsFor(host);
      for (var i = 0; i < tabs.length; i++)
        if (tabs[i].getAttribute("data-wnav-id") === id) return tabs[i];
      return null;
    }
    function stateFor(host) {
      if (!host) return null;
      for (var i = 0; i < hostStates.length; i++)
        if (hostStates[i].host === host) return hostStates[i];
      var state = {
        host: host,
        generation: 0,
        requestSeq: 0,
        token: 0,
        visibleId: activeId,
        animations: [],
        timer: 0,
        requests: Object.create(null),
        pending: Object.create(null),
        loadingTimers: Object.create(null),
        rail: null,
        indicator: null,
        swipeCleanup: null,
        scrollCleanup: null,
        railCleanup: null,
        retryCleanup: null,
        visibilityCleanup: null
      };
      hostStates.push(state);
      return state;
    }
    function currentHost(host) {
      if (host) return host;
      return hosts.length ? hosts[hosts.length - 1] : null;
    }

    function navHtml() {
      if (!sections.length) return "";
      return (
        '<div class="wnav' +
        (opts.sticky ? " wnav--sticky" : "") +
        '" data-wnav-root data-wnav-instance="' +
        navUid +
        '" role="tablist" aria-orientation="horizontal" id="' +
        navUid +
        '" aria-label="' +
        esc(opts.label || "Navigation") +
        '">' +
        '<span class="wnav-indicator" data-wnav-indicator="1" aria-hidden="true"></span>' +
        sections
          .map(function (section) {
            var selected = section.id === activeId;
            return (
              '<button type="button" class="wnav-pill' +
              (selected ? " wnav-pill-active" : "") +
              '" data-wnav-id="' +
              esc(section.id) +
              '" id="' +
              tabDomId(section.id) +
              '" role="tab" aria-selected="' +
              selected +
              '" aria-controls="' +
              panelDomId(section.id) +
              '" tabindex="' +
              (selected && !section.disabled ? "0" : "-1") +
              '"' +
              (section.disabled ? ' disabled aria-disabled="true"' : "") +
              ">" +
              (section.icon
                ? '<span class="wnav-icon" aria-hidden="true">' + section.icon + "</span>"
                : "") +
              "<span>" +
              esc(section.label) +
              "</span></button>"
            );
          })
          .join("") +
        "</div>"
      );
    }

    function panelWrap(id, content) {
      id = String(id);
      var selected = id === activeId;
      var factory = typeof content === "function";
      if (factory) factories[id] = content;
      var inner = "";
      var ready = !factory;
      var failed = false;
      if (!factory) {
        inner = content == null ? "" : content;
      } else if (selected) {
        try {
          var result = content();
          if (result && typeof result.then === "function") {
            pendingFactories[id] = { promise: result };
          } else {
            inner = result == null ? "" : result;
            ready = true;
          }
        } catch (error) {
          inner = errorHtml(id);
          ready = true;
          failed = true;
          debugError(opts, id, error);
        }
      }
      var rehydrated =
        selected && lastWiredActiveId === activeId ? ' data-wnav-rehydrated="1"' : "";
      return (
        '<div class="wnav-panel" data-wnav-panel="' +
        esc(id) +
        '" data-wnav-instance="' +
        navUid +
        '" id="' +
        panelDomId(id) +
        '" role="tabpanel" aria-labelledby="' +
        tabDomId(id) +
        '"' +
        (ready ? ' data-wnav-ready="1"' : ' data-wnav-lazy="1"') +
        (failed ? ' data-wnav-error="1"' : "") +
        rehydrated +
        (selected ? "" : " hidden") +
        ">" +
        inner +
        "</div>"
      );
    }

    function syncPills(host) {
      var rail = railFor(host);
      if (!rail) return;
      toArray(rail.querySelectorAll("[data-wnav-id]")).forEach(function (button) {
        var selected = button.getAttribute("data-wnav-id") === activeId;
        button.classList.toggle("wnav-pill-active", selected);
        setAttr(button, "aria-selected", selected ? "true" : "false");
        var disabled = button.hasAttribute("disabled");
        setAttr(button, "tabindex", selected && !disabled ? "0" : "-1");
      });
    }

    function syncPanels(host) {
      panelsFor(host).forEach(function (panel) {
        var selected = panel.getAttribute("data-wnav-panel") === activeId;
        if (selected) panel.removeAttribute("hidden");
        else panel.setAttribute("hidden", "");
      });
    }

    function syncAria(host) {
      syncPills(host);
      syncPanels(host);
    }

    function setLoading(panel, loading) {
      if (!panel) return;
      if (loading) {
        setAttr(panel, "aria-busy", "true");
        setAttr(panel, "data-wnav-loading", "1");
      } else {
        removeAttr(panel, "aria-busy");
        removeAttr(panel, "data-wnav-loading");
      }
    }

    function clearLoadingTimer(state, id) {
      if (state.loadingTimers[id]) {
        winFor(state.host).clearTimeout(state.loadingTimers[id]);
        delete state.loadingTimers[id];
      }
    }

    function showLoading(state, panel, id) {
      setLoading(panel, true);
      clearLoadingTimer(state, id);
      var win = winFor(panel);
      // Do not flash a spinner for an immediately resolved factory. This is a
      // display delay only; it never delays the factory or the tab switch.
      state.loadingTimers[id] = win.setTimeout(function () {
        delete state.loadingTimers[id];
        if (
          connected(panel) &&
          state.pending[id] &&
          !panel.textContent.trim() &&
          !panel.querySelector(".wnav-panel-loading")
        )
          panel.innerHTML = loadingHtml();
      }, 120);
    }

    function panelReady(panel) {
      setAttr(panel, "data-wnav-ready", "1");
      removeAttr(panel, "data-wnav-lazy");
      removeAttr(panel, "data-wnav-error");
      removeAttr(panel, "data-wnav-loading");
      removeAttr(panel, "aria-busy");
    }

    function notifyShown(panel, id) {
      if (!connected(panel) || panel.hasAttribute("hidden")) return;
      if (typeof opts.onPanelShown === "function") {
        try {
          opts.onPanelShown(id, panel);
        } catch {}
      }
      var win = winFor(panel);
      try {
        panel.dispatchEvent(
          new win.CustomEvent("arise:panel-shown", { bubbles: true, detail: { id: id } })
        );
      } catch {}
    }

    function completePanel(state, id, panel, request, generation, html) {
      if (
        destroyed ||
        state.requests[id] !== request ||
        state.generation !== generation ||
        !connected(panel)
      )
        return;
      clearLoadingTimer(state, id);
      delete state.pending[id];
      delete state.requests[id];
      if (pendingFactories[id] && pendingFactories[id].promise === html.promise)
        delete pendingFactories[id];
      setLoading(panel, false);
      panel.innerHTML = html.value == null ? "" : html.value;
      panelReady(panel);
      if (id === activeId) notifyShown(panel, id);
    }

    function failPanel(state, id, panel, request, generation, error) {
      if (
        destroyed ||
        state.requests[id] !== request ||
        state.generation !== generation ||
        !connected(panel)
      )
        return;
      clearLoadingTimer(state, id);
      delete state.pending[id];
      delete state.requests[id];
      setLoading(panel, false);
      removeAttr(panel, "data-wnav-ready");
      setAttr(panel, "data-wnav-error", "1");
      panel.innerHTML = errorHtml(id);
      debugError(opts, id, error);
    }

    function attachPromise(state, id, panel, promise, pending) {
      var request = ++state.requestSeq;
      var generation = state.generation;
      state.requests[id] = request;
      state.pending[id] = { promise: promise, request: request, generation: generation };
      showLoading(state, panel, id);
      Promise.resolve(promise).then(
        function (value) {
          completePanel(state, id, panel, request, generation, { value: value, promise: promise });
          if (pendingFactories[id] && pendingFactories[id].promise === promise)
            delete pendingFactories[id];
        },
        function (error) {
          failPanel(state, id, panel, request, generation, error);
          if (pendingFactories[id] && pendingFactories[id].promise === promise)
            delete pendingFactories[id];
        }
      );
    }

    function hydratePanel(host, state, id, force) {
      if (!host || !state || destroyed) return;
      var panel = panelFor(host, id);
      var factory = factories[id];
      if (!panel || !factory) return;
      if (!force) {
        if (panel.getAttribute("data-wnav-ready") === "1") return;
        if (panel.getAttribute("data-wnav-error") === "1") return;
        if (state.pending[id]) return;
        if (pendingFactories[id]) {
          var pending = pendingFactories[id];
          attachPromise(state, id, panel, pending.promise, pending);
          return;
        }
        if (panel.textContent.trim()) {
          panelReady(panel);
          return;
        }
      }
      var result;
      try {
        result = factory();
      } catch (error) {
        setLoading(panel, false);
        removeAttr(panel, "data-wnav-ready");
        setAttr(panel, "data-wnav-error", "1");
        panel.innerHTML = errorHtml(id);
        debugError(opts, id, error);
        return;
      }
      if (result && typeof result.then === "function") {
        pendingFactories[id] = { promise: result };
        attachPromise(state, id, panel, result, pendingFactories[id]);
      } else {
        panel.innerHTML = result == null ? "" : result;
        panelReady(panel);
        if (id === activeId) notifyShown(panel, id);
      }
    }

    function visiblePanelId(state) {
      if (!state) return activeId;
      var visible = panelsFor(state.host).filter(function (panel) {
        return !panel.hasAttribute("hidden");
      });
      if (state.visibleId) {
        for (var i = 0; i < visible.length; i++)
          if (visible[i].getAttribute("data-wnav-panel") === state.visibleId)
            return state.visibleId;
      }
      return visible.length
        ? visible[visible.length - 1].getAttribute("data-wnav-panel")
        : activeId;
    }

    function cancelTransition(state) {
      if (!state) return 0;
      state.token += 1;
      if (state.timer) {
        winFor(state.host).clearTimeout(state.timer);
        state.timer = 0;
      }
      cancelAnimations(state);
      return state.token;
    }

    function finishTransition(state, token) {
      if (!state || token !== state.token) return;
      cancelTransition(state);
      syncPanels(state.host);
      state.visibleId = activeId;
      notifyShown(panelFor(state.host, activeId), activeId);
    }

    function startTransition(state, oldId, newId, direction, token) {
      var host = state.host;
      var oldPanel = panelFor(host, oldId);
      var newPanel = panelFor(host, newId);
      if (!newPanel) {
        syncPanels(host);
        state.visibleId = activeId;
        return;
      }
      panelsFor(host).forEach(function (panel) {
        if (panel !== oldPanel && panel !== newPanel) panel.setAttribute("hidden", "");
      });
      if (oldPanel && oldPanel === newPanel) {
        syncPanels(host);
        state.visibleId = newId;
        notifyShown(newPanel, newId);
        return;
      }
      var oldVisible = oldPanel && !oldPanel.hasAttribute("hidden");
      function enter() {
        if (destroyed || token !== state.token) return;
        if (oldPanel && oldPanel !== newPanel) oldPanel.setAttribute("hidden", "");
        newPanel.removeAttribute("hidden");
        state.visibleId = newId;
        var enterRecord = animatePanel(
          newPanel,
          [
            {
              opacity: "0",
              transform: "translateX(" + (direction >= 0 ? anim.slidePx : -anim.slidePx) + "px)"
            },
            { opacity: "1", transform: "translateX(0px)" }
          ],
          { duration: anim.enterMs, easing: anim.ease, fill: "forwards" },
          state,
          function () {
            if (destroyed || token !== state.token) return;
            if (state.timer) {
              winFor(host).clearTimeout(state.timer);
              state.timer = 0;
            }
            syncPanels(host);
            state.visibleId = activeId;
            notifyShown(newPanel, newId);
          }
        );
        if (!enterRecord) {
          if (state.timer) {
            winFor(host).clearTimeout(state.timer);
            state.timer = 0;
          }
          syncPanels(host);
          state.visibleId = activeId;
          notifyShown(newPanel, newId);
        }
      }
      state.timer = winFor(host).setTimeout(
        function () {
          finishTransition(state, token);
        },
        anim.exitMs + anim.enterMs + 300
      );
      if (!oldVisible) {
        enter();
        return;
      }
      if (newPanel !== oldPanel) newPanel.setAttribute("hidden", "");
      state.visibleId = oldId;
      var exitRecord = animatePanel(
        oldPanel,
        [
          { opacity: "1", transform: "translateX(0px)" },
          {
            opacity: "0",
            transform: "translateX(" + (direction >= 0 ? -anim.slidePx : anim.slidePx) + "px)"
          }
        ],
        { duration: anim.exitMs, easing: anim.ease, fill: "forwards" },
        state,
        function () {
          if (destroyed || token !== state.token) return;
          enter();
        }
      );
      if (!exitRecord) enter();
    }

    function shouldAnimate(state, oldPanel, newPanel, optsForSwitch) {
      if (!state || !animateEnabled || destroyed) return false;
      if (optsForSwitch && optsForSwitch.instant) return false;
      var win = winFor(state.host);
      if (prefersReducedMotion(win) || win.document.hidden) return false;
      if (!newPanel || !canAnimate(newPanel)) return false;
      // The incoming panel is normally hidden until startTransition() shows
      // it. Hidden elements have no client rects, but WAAPI can animate them
      // after that point; requiring layout here would disable every first
      // visit to a lazy/inactive panel in a real browser.
      if (!newPanel.hasAttribute("hidden") && !hasLayout(newPanel)) return false;
      return !oldPanel || oldPanel === newPanel || (canAnimate(oldPanel) && hasLayout(oldPanel));
    }

    function scrollActive(host, smooth) {
      var rail = railFor(host);
      var tab = tabFor(host, activeId);
      if (rail && tab) scrollTabIntoView(rail, tab, smooth);
    }

    function setActive(id, host, setOpts) {
      if (destroyed) return;
      host = currentHost(host);
      var target = sectionById(id);
      if (!target || target.disabled || id === activeId) return;
      var state = stateFor(host);
      var previous = activeId;
      var visibleId = state ? visiblePanelId(state) : previous;
      var direction = sectionIndex(id) >= sectionIndex(previous) ? 1 : -1;
      var token = cancelTransition(state);
      activeId = id;
      lastWiredActiveId = id;
      writeSaved(window, storageKey, id);
      if (window.AriseLoading && window.AriseLoading.progress) window.AriseLoading.progress.pulse();
      syncPills(host);
      if (state && state.indicator) state.indicator.position(false);
      scrollActive(host, true);
      hydratePanel(host, state, id, false);
      if (!setOpts || !setOpts.silent) announce(host || document, target.label);
      var oldPanel = panelFor(host, visibleId);
      var newPanel = panelFor(host, id);
      if (shouldAnimate(state, oldPanel, newPanel, setOpts)) {
        startTransition(state, visibleId, id, direction, token);
      } else {
        syncPanels(host);
        if (state) state.visibleId = id;
        notifyShown(newPanel, id);
      }
    }

    function stepTab(direction, host) {
      var index = sectionIndex(activeId);
      if (index < 0 || sections.length < 2) return;
      var next = index;
      for (var count = 0; count < sections.length; count++) {
        next = (next + direction + sections.length) % sections.length;
        if (!sections[next].disabled) break;
      }
      if (!sections[next].disabled) setActive(sections[next].id, host);
    }

    function keydown(event, host) {
      var rail = closest(event.target, "[data-wnav-root]");
      if (!rail || rail !== railFor(host)) return;
      var tabs = toArray(rail.querySelectorAll("[data-wnav-id]"));
      var tab = closest(event.target, "[data-wnav-id]");
      var index = tabs.indexOf(tab);
      if (index < 0) return;
      var next = -1;
      function enabled(from, direction) {
        var candidate = from;
        for (var count = 0; count < tabs.length; count++) {
          candidate = (candidate + direction + tabs.length) % tabs.length;
          if (!tabs[candidate].hasAttribute("disabled")) return candidate;
        }
        return -1;
      }
      if (event.key === "ArrowRight" || event.key === "ArrowDown") next = enabled(index, 1);
      else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = enabled(index, -1);
      else if (event.key === "Home") {
        for (var h = 0; h < tabs.length; h++) {
          if (!tabs[h].hasAttribute("disabled")) {
            next = h;
            break;
          }
        }
      } else if (event.key === "End") {
        for (var e = tabs.length - 1; e >= 0; e--) {
          if (!tabs[e].hasAttribute("disabled")) {
            next = e;
            break;
          }
        }
      }
      if (next >= 0 && next !== index) {
        event.preventDefault();
        var nextId = tabs[next].getAttribute("data-wnav-id");
        setActive(nextId, host);
        var nextTab = tabFor(host, nextId);
        if (nextTab) nextTab.focus();
        return;
      }
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        setActive(tab.getAttribute("data-wnav-id"), host);
      }
    }

    function retryClick(event, host, state) {
      var button = closest(event.target, "[data-wnav-retry]");
      if (!button || !host.contains(button)) return;
      var id = button.getAttribute("data-wnav-retry");
      var panel = panelFor(host, id);
      if (!panel || !factories[id]) return;
      event.preventDefault();
      state.requestSeq += 1;
      delete state.pending[id];
      delete state.requests[id];
      delete pendingFactories[id];
      clearLoadingTimer(state, id);
      removeAttr(panel, "data-wnav-error");
      removeAttr(panel, "data-wnav-ready");
      panel.innerHTML = "";
      hydratePanel(host, state, id, true);
    }

    function cleanupRail(state) {
      if (!state) return;
      if (state.railCleanup) state.railCleanup();
      if (state.indicator) state.indicator.destroy();
      if (state.swipeCleanup) state.swipeCleanup();
      if (state.scrollCleanup) state.scrollCleanup();
      if (state.retryCleanup) state.retryCleanup();
      if (state.visibilityCleanup) state.visibilityCleanup();
      if (state.rail) unobserveBackToTabs(state.rail);
      state.railCleanup = null;
      state.indicator = null;
      state.swipeCleanup = null;
      state.scrollCleanup = null;
      state.retryCleanup = null;
      state.visibilityCleanup = null;
      state.rail = null;
    }

    function wire(host, wireOpts) {
      if (!host || destroyed) return;
      wireOpts = wireOpts || {};
      if (hosts.indexOf(host) === -1) hosts.push(host);
      var state = stateFor(host);
      cancelTransition(state);
      state.generation += 1;
      Object.keys(state.loadingTimers).forEach(function (id) {
        clearLoadingTimer(state, id);
      });
      state.requests = Object.create(null);
      state.pending = Object.create(null);
      state.loadingTimers = Object.create(null);
      cleanupRail(state);
      syncAria(host);
      var rail = railFor(host);
      state.rail = rail;
      if (rail) {
        var onClick = function (event) {
          var button = closest(event.target, "[data-wnav-id]");
          if (!button || !rail.contains(button) || button.hasAttribute("disabled")) return;
          var id = button.getAttribute("data-wnav-id");
          if (id && id !== activeId) {
            setActive(id, host);
            if (typeof wireOpts.onChange === "function") wireOpts.onChange(id);
          }
        };
        var onKeydown = function (event) {
          keydown(event, host);
        };
        rail.addEventListener("click", onClick);
        rail.addEventListener("keydown", onKeydown);
        state.railCleanup = function () {
          rail.removeEventListener("click", onClick);
          rail.removeEventListener("keydown", onKeydown);
        };
        state.indicator = createIndicatorController(
          rail,
          function () {
            return tabFor(host, activeId);
          },
          function () {
            return tabsFor(host);
          },
          {
            indicatorMs: anim.indicatorMs,
            onResize: function () {
              if (state.timer) finishTransition(state, state.token);
            }
          }
        );
        state.swipeCleanup = wireSwipe(
          host,
          function (target) {
            var panel = closest(target, "[data-wnav-panel]");
            return panel && owns(panel, "data-wnav-panel") ? panel : null;
          },
          swipeEnabled && sections.length > 1
            ? function (direction) {
                stepTab(direction, host);
              }
            : null
        );
        state.scrollCleanup = wireScrollStateAndChevrons(rail);
        if (!opts.sticky) observeBackToTabs(rail);
      }
      var onRetry = function (event) {
        retryClick(event, host, state);
      };
      host.addEventListener("click", onRetry);
      state.retryCleanup = function () {
        host.removeEventListener("click", onRetry);
      };
      var visibilityDoc = docFor(host);
      var onVisibility = function () {
        if (visibilityDoc.hidden && (state.timer || state.animations.length)) {
          finishTransition(state, state.token);
        } else if (!visibilityDoc.hidden && state.indicator) {
          state.indicator.position(true);
        }
      };
      visibilityDoc.addEventListener("visibilitychange", onVisibility);
      state.visibilityCleanup = function () {
        visibilityDoc.removeEventListener("visibilitychange", onVisibility);
      };
      var isRewireSameTab = lastWiredActiveId === activeId;
      var currentPanel = panelFor(host, activeId);
      if (currentPanel && isRewireSameTab) currentPanel.setAttribute("data-wnav-rehydrated", "1");
      lastWiredActiveId = activeId;
      hydratePanel(host, state, activeId, false);
      scrollActive(host, false);
      if (state.indicator) state.indicator.position(true);
      state.visibleId = visiblePanelId(state);
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      hostStates.forEach(function (state) {
        cancelTransition(state);
        cleanupRail(state);
      });
      hostStates = [];
      hosts = [];
      var index = instances.indexOf(api);
      if (index !== -1) instances.splice(index, 1);
      api.destroyed = true;
    }

    api = {
      navHtml: navHtml,
      panelWrap: panelWrap,
      wire: wire,
      setActive: setActive,
      getActive: function () {
        return activeId;
      },
      sections: sections,
      destroy: destroy,
      refresh: function (host) {
        var state = stateFor(currentHost(host));
        if (state && state.indicator) state.indicator.position(true);
      },
      cleanupObservers: function () {
        hostStates.forEach(cleanupRail);
      },
      prune: function () {
        hostStates.forEach(function (state) {
          if (!connected(state.host) || (state.rail && !connected(state.rail))) {
            cancelTransition(state);
            Object.keys(state.loadingTimers).forEach(function (id) {
              clearLoadingTimer(state, id);
            });
            cleanupRail(state);
          }
        });
      },
      hosts: hosts,
      destroyed: false,
      storageKey: storageKey || null,
      navUid: navUid
    };
    if (storageKey) {
      instances.forEach(function (instance) {
        if (instance.storageKey === storageKey && !instance.destroyed)
          warn("[AriseWidgetNav] duplicate storageKey in use (last writer wins): " + storageKey);
      });
    }
    instances.push(api);
    ensureCleanupBus();
    return api;
  }

  /* --------------------------------------------------------------------------
     adopt(): progressive enhancement for widget-owned tablists
     -------------------------------------------------------------------------- */
  var PANEL_SELECTOR = [
    '[role="tabpanel"]',
    "[data-wnav-panel]",
    "[data-tab-panel]",
    "[data-panel]",
    "[data-dvp-tab-panel]",
    "[data-dmp-tab-panel]",
    "[data-ish-panel]",
    "[data-mi-panel]",
    "[data-sp-panel]",
    "[data-lp-panel]",
    "form[data-sp-form]"
  ].join(",");

  function railTabs(rail) {
    if (!rail) return [];
    var marked = rail.hasAttribute("data-wnav-adopt");
    var tabs = [];
    if (marked) {
      toArray(rail.children).forEach(function (child) {
        if (child.classList && child.classList.contains("wnav-indicator")) return;
        if (
          child.getAttribute("role") === "tab" ||
          child.hasAttribute("data-tab") ||
          child.hasAttribute("data-wnav-key") ||
          child.hasAttribute("data-active")
        )
          tabs.push(child);
      });
    }
    if (!tabs.length) {
      tabs = toArray(rail.querySelectorAll('[role="tab"]')).filter(function (tab) {
        return closest(tab, '[role="tablist"]') === rail;
      });
    }
    return tabs;
  }

  function isAdoptableRail(rail) {
    if (!connected(rail) || rail.__wnavAdopted || rail.hasAttribute("data-wnav-root")) return false;
    if (rail.hasAttribute("data-wnav-optout") || closest(rail, "[data-wnav-optout]")) return false;
    var marked = rail.hasAttribute("data-wnav-adopt");
    if (!marked && closest(rail, '[role="dialog"], dialog')) return false;
    if (!marked && rail.getAttribute("role") !== "tablist") return false;
    if (railTabs(rail).length < 2) return false;
    // Do not infer compatibility from a role attribute alone. Unmarked rails
    // need an explicit tab/panel relationship (or a shared controlled panel);
    // legacy rails can opt in with data-wnav-adopt after an integration audit.
    return marked || explicitPanelRelationship(rail);
  }

  function tabKey(tab, index) {
    var keys = [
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
    for (var i = 0; i < keys.length; i++) {
      var value = tab.getAttribute(keys[i]);
      if (value != null && value !== "") return value;
    }
    return tab.id || String(index);
  }

  function activeAdoptedTab(tabs) {
    var i;
    var hasWidgetState = tabs.some(function (tab) {
      return (
        tab.hasAttribute("data-active") ||
        (tab.getAttribute("role") === "tab" && tab.getAttribute("aria-current") !== null) ||
        (tab.hasAttribute("data-tab") && tab.getAttribute("aria-current") !== null) ||
        (tab.hasAttribute("data-wnav-key") && tab.getAttribute("aria-current") !== null)
      );
    });
    var hasCurrentState = tabs.some(function (tab) {
      return (
        (tab.getAttribute("role") === "tab" ||
          tab.hasAttribute("data-tab") ||
          tab.hasAttribute("data-wnav-key")) &&
        tab.getAttribute("aria-current") !== null
      );
    });
    // Some legacy widgets update data-active/aria-current but not ARIA. Give
    // those widget-owned signals priority over the aria-selected values that
    // this adapter added during an earlier normalization pass.
    if (hasWidgetState) {
      for (i = 0; i < tabs.length; i++) {
        var value = tabs[i].getAttribute("data-active");
        if (value === "1" || value === "true" || value === "") return tabs[i];
      }
      for (i = 0; i < tabs.length; i++) {
        var current = tabs[i].getAttribute("aria-current");
        if (current && current !== "false") return tabs[i];
      }
      // Placement's optional Campus/Season controls are widget-owned buttons,
      // not shared roving tabs. When one of them is active, no core tab owns
      // the panel; do not resurrect the previously selected core tab from the
      // aria-selected values written by an earlier adapter pass.
      var rail = tabs[0] && tabs[0].parentElement;
      var externalActive =
        rail &&
        toArray(rail.children).some(function (child) {
          if (tabs.indexOf(child) !== -1 || child.classList.contains("wnav-indicator"))
            return false;
          var childCurrent = child.getAttribute("aria-current");
          var childActive = child.getAttribute("data-active");
          return (
            (childCurrent && childCurrent !== "false") ||
            childActive === "1" ||
            childActive === "true" ||
            childActive === ""
          );
        });
      if (
        externalActive ||
        (hasCurrentState &&
          tabs.every(function (tab) {
            return tab.getAttribute("aria-current") === "false";
          }))
      )
        return null;
    }
    for (i = 0; i < tabs.length; i++)
      if (tabs[i].getAttribute("aria-selected") === "true") return tabs[i];
    if (!hasWidgetState) {
      for (i = 0; i < tabs.length; i++) {
        var activeValue = tabs[i].getAttribute("data-active");
        if (activeValue === "1" || activeValue === "true" || activeValue === "") return tabs[i];
      }
    }
    for (i = 0; i < tabs.length; i++) {
      if (/(?:^|\s)[\w-]*(?:active|selected)[\w-]*(?:\s|$)/i.test(tabs[i].className))
        return tabs[i];
    }
    for (i = 0; i < tabs.length; i++) if (!tabs[i].hasAttribute("disabled")) return tabs[i];
    return tabs[0] || null;
  }

  function panelKey(panel) {
    var keys = [
      "data-tab-panel",
      "data-wnav-panel",
      "data-panel",
      "data-dvp-tab-panel",
      "data-dmp-tab-panel",
      "data-ish-panel",
      "data-mi-panel",
      "data-sp-panel",
      "data-lp-panel"
    ];
    for (var i = 0; i < keys.length; i++) {
      var value = panel.getAttribute(keys[i]);
      if (value != null && value !== "") return value;
    }
    return null;
  }

  function panelCandidates(rail) {
    var scope = rail.parentElement;
    if (!scope) return [];
    // Keep discovery inside the rail's immediate widget container. Walking up
    // several ancestors can accidentally claim another widget's panels.
    return toArray(scope.querySelectorAll(PANEL_SELECTOR)).filter(function (panel) {
      return panel !== rail && !rail.contains(panel) && !closest(panel, "[data-wnav-root]");
    });
  }

  function panelMatchesTab(tab, index, panel, doc) {
    var controls = tab.getAttribute("aria-controls");
    if (controls) {
      var ids = controls.split(/\s+/);
      for (var i = 0; i < ids.length; i++) {
        if (ids[i] && doc.getElementById(ids[i]) === panel) return true;
      }
    }
    var key = panelKey(panel);
    if (key && tabKey(tab, index) === key) return true;
    var labelledby = panel.getAttribute("aria-labelledby");
    if (labelledby && tab.id) {
      var labelIds = labelledby.split(/\s+/);
      for (var j = 0; j < labelIds.length; j++) if (labelIds[j] === tab.id) return true;
    }
    return false;
  }

  function explicitPanelRelationship(rail) {
    var tabs = railTabs(rail);
    var candidates = panelCandidates(rail);
    if (tabs.length < 2 || !candidates.length) return false;
    var doc = docFor(rail);
    for (var i = 0; i < tabs.length; i++) {
      var related = false;
      for (var j = 0; j < candidates.length; j++) {
        if (panelMatchesTab(tabs[i], i, candidates[j], doc)) {
          related = true;
          break;
        }
      }
      if (!related) return false;
    }
    return true;
  }

  function normalizeAdoptedRail(rail) {
    var tabs = railTabs(rail);
    if (!tabs.length) return { tabs: tabs, panels: [], mapping: new Map(), active: null };
    var marked = rail.hasAttribute("data-wnav-adopt");
    setAttr(rail, "role", "tablist");
    if (!rail.hasAttribute("aria-orientation")) setAttr(rail, "aria-orientation", "horizontal");
    rail.classList.add("wnav-adopted");
    rail.setAttribute("data-wnav-adopted", "true");
    if (!rail.id) rail.id = nextId("awnav-adopt-");
    var base = rail.id;
    var active = activeAdoptedTab(tabs);
    var candidates = panelCandidates(rail);
    var mapping = new Map();
    var doc = docFor(rail);

    tabs.forEach(function (tab, index) {
      if (!tab.id) tab.id = base + "-tab-" + index;
    });
    candidates.forEach(function (panel) {
      tabs.forEach(function (tab, index) {
        if (panelMatchesTab(tab, index, panel, doc)) mapping.set(tab, panel);
      });
    });
    var relationshipComplete = tabs.every(function (tab) {
      return mapping.has(tab);
    });
    if (!marked && !relationshipComplete) {
      candidates = [];
      mapping = new Map();
    } else {
      // Never add tabpanel semantics to unrelated siblings discovered in the
      // same container. Only panels actually owned by a tab are enhanced;
      // legacy rails do not get a positional guess.
      var related = [];
      mapping.forEach(function (panel) {
        if (related.indexOf(panel) === -1) related.push(panel);
      });
      candidates = related;
    }
    candidates.forEach(function (panel, index) {
      if (!panel.id) panel.id = base + "-panel-" + (panelKey(panel) || index);
    });

    tabs.forEach(function (tab) {
      var selected = tab === active;
      setAttr(tab, "role", "tab");
      setAttr(tab, "aria-selected", selected ? "true" : "false");
      setAttr(tab, "tabindex", selected && !tab.hasAttribute("disabled") ? "0" : "-1");
      if (tab.hasAttribute("disabled")) setAttr(tab, "aria-disabled", "true");
      var panel = mapping.get(tab);
      if (panel)
        setAttr(
          tab,
          "aria-controls",
          panel.id || (panel.id = base + "-panel-" + tabKey(tab, tabs.indexOf(tab)))
        );
    });
    candidates.forEach(function (panel) {
      panel.classList.add("wnav-adopted-panel");
      setAttr(panel, "role", "tabpanel");
      if (!panel.hasAttribute("tabindex")) setAttr(panel, "tabindex", "0");
      var owner = null;
      mapping.forEach(function (mapped, tab) {
        if (mapped === panel && (tab === active || !owner)) owner = tab;
      });
      if (owner) setAttr(panel, "aria-labelledby", owner.id);
    });
    return { tabs: tabs, panels: candidates, mapping: mapping, active: active };
  }

  function adoptedAnimationState() {
    return { animations: [], token: 0, timer: 0 };
  }

  function adoptRail(rail, opts) {
    opts = opts || {};
    var anim = animationOptions(opts);
    rail.__wnavAdopted = true;
    var animationState = adoptedAnimationState();
    var context = normalizeAdoptedRail(rail);
    var livePanels = context.panels;
    var lastKey = context.active
      ? tabKey(context.active, context.tabs.indexOf(context.active))
      : "";
    var pendingFocus = null;
    var syncFrame = 0;
    var syncAnimate = false;
    var destroyed = false;
    var win = winFor(rail);
    var visibilityDoc = docFor(rail);
    var onVisibility = function () {
      if (visibilityDoc.hidden) cancelAdoptedAnimations();
      else if (controller) controller.position(true);
    };
    visibilityDoc.addEventListener("visibilitychange", onVisibility);

    function currentContext() {
      return normalizeAdoptedRail(rail);
    }
    function cancelAdoptedAnimations() {
      animationState.token += 1;
      if (animationState.timer) {
        win.clearTimeout(animationState.timer);
        animationState.timer = 0;
      }
      cancelAnimations(animationState);
    }
    function animateIncoming(panel, direction) {
      if (
        !panel ||
        panel.hasAttribute("hidden") ||
        prefersReducedMotion(win) ||
        win.document.hidden
      )
        return;
      if (!canAnimate(panel) || !hasLayout(panel) || opts.animate === false) return;
      cancelAdoptedAnimations();
      var token = animationState.token;
      animatePanel(
        panel,
        [
          {
            opacity: "0",
            transform: "translateX(" + (direction >= 0 ? anim.slidePx : -anim.slidePx) + "px)"
          },
          { opacity: "1", transform: "translateX(0px)" }
        ],
        { duration: anim.enterMs, easing: anim.ease, fill: "forwards" },
        animationState,
        function () {}
      );
    }
    function focusPending(tabs) {
      if (!pendingFocus) return;
      var key = pendingFocus;
      pendingFocus = null;
      for (var i = 0; i < tabs.length; i++) {
        if (tabKey(tabs[i], i) === key) {
          try {
            tabs[i].focus({ preventScroll: true });
          } catch {
            tabs[i].focus();
          }
          return;
        }
      }
    }
    function sync(animate) {
      if (destroyed || !connected(rail)) return;
      var next = currentContext();
      livePanels = next.panels;
      var active = next.active;
      var key = active ? tabKey(active, next.tabs.indexOf(active)) : "";
      if (controller) controller.position(false);
      if (animate && key !== lastKey && active) {
        var oldIndex = -1;
        var newIndex = next.tabs.indexOf(active);
        for (var i = 0; i < next.tabs.length; i++) {
          if (tabKey(next.tabs[i], i) === lastKey) oldIndex = i;
        }
        var panel = next.mapping.get(active);
        animateIncoming(panel, newIndex >= oldIndex ? 1 : -1);
        if (opts.announce) announce(rail, active.textContent.trim());
      }
      lastKey = key;
      focusPending(next.tabs);
    }
    function scheduleSync(animate) {
      syncAnimate = syncAnimate || !!animate;
      if (syncFrame) return;
      syncFrame = raf(win, function () {
        syncFrame = 0;
        var shouldAnimate = syncAnimate;
        syncAnimate = false;
        sync(shouldAnimate);
      });
    }
    function tabFromEvent(event) {
      var tab = closest(event.target, '[role="tab"], button[data-tab], button[data-wnav-key]');
      return tab && rail.contains(tab) && railTabs(rail).indexOf(tab) !== -1 ? tab : null;
    }
    function onClick(event) {
      if (!tabFromEvent(event)) return;
      // The widget owns the click and its persistence/loading behavior. Sync
      // after that handler has updated aria-selected/data-active/panels.
      scheduleSync(true);
    }
    function onKeydown(event) {
      var tab = tabFromEvent(event);
      if (!tab) return;
      var tabs = railTabs(rail).filter(function (item) {
        return !item.hasAttribute("disabled");
      });
      var index = tabs.indexOf(tab);
      if (index < 0) return;
      var next = -1;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft" || event.key === "ArrowUp")
        next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      else if (event.key === " " || event.key === "Enter") next = index;
      else return;
      event.preventDefault();
      // Capture phase prevents a widget's old key handler from performing a
      // second switch. A click still goes through the widget's own logic.
      event.stopImmediatePropagation();
      var target = tabs[next];
      pendingFocus = tabKey(target, tabs.indexOf(target));
      try {
        target.focus({ preventScroll: true });
      } catch {
        target.focus();
      }
      target.click();
    }

    var controller = createIndicatorController(
      rail,
      function () {
        return activeAdoptedTab(railTabs(rail));
      },
      function () {
        return railTabs(rail);
      },
      {
        indicatorMs: anim.indicatorMs,
        onResize: cancelAdoptedAnimations
      }
    );
    rail.addEventListener("click", onClick);
    rail.addEventListener("keydown", onKeydown, true);
    var syncObserver = null;
    if (typeof win.MutationObserver === "function") {
      try {
        syncObserver = new win.MutationObserver(function (records) {
          var relevant = records.some(function (record) {
            return (
              record.type === "childList" ||
              (record.target !== rail && record.target.getAttribute("data-wnav-indicator") !== "1")
            );
          });
          if (relevant) scheduleSync(false);
        });
        syncObserver.observe(rail, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["aria-selected", "data-active", "aria-current", "class", "disabled"]
        });
      } catch {
        syncObserver = null;
      }
    }
    // Keep the listeners, but resolve panels from the latest render. Widgets
    // often replace panel nodes without replacing the rail; a captured initial
    // panel array would silently disable swiping after that rerender.
    var swipeCleanup = wireSwipe(
      rail.parentElement || rail,
      function (target) {
        var panel = closest(target, PANEL_SELECTOR);
        return panel && livePanels.indexOf(panel) !== -1 ? panel : null;
      },
      function (direction) {
        var tabs = railTabs(rail).filter(function (tab) {
          return !tab.hasAttribute("disabled");
        });
        var active = activeAdoptedTab(tabs);
        var index = tabs.indexOf(active);
        if (index < 0 || tabs.length < 2 || !livePanels.length) return;
        var next = tabs[(index + direction + tabs.length) % tabs.length];
        pendingFocus = tabKey(next, tabs.indexOf(next));
        next.click();
      }
    );

    var handle = {
      rail: rail,
      refresh: function () {
        scheduleSync(false);
      },
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        cancelAdoptedAnimations();
        rail.removeEventListener("click", onClick);
        rail.removeEventListener("keydown", onKeydown, true);
        visibilityDoc.removeEventListener("visibilitychange", onVisibility);
        if (syncObserver) syncObserver.disconnect();
        if (syncFrame) cancelRaf(win, syncFrame);
        swipeCleanup();
        controller.destroy();
        rail.__wnavAdopted = false;
        var index = adoptedControllers.indexOf(handle);
        if (index !== -1) adoptedControllers.splice(index, 1);
      }
    };
    adoptedControllers.push(handle);
    return handle;
  }

  function adopt(root, opts) {
    var handles = [];
    if (!root || typeof root.querySelectorAll !== "function") return { destroy: function () {} };
    var rails = [];
    if (
      root.getAttribute &&
      (root.getAttribute("role") === "tablist" || root.hasAttribute("data-wnav-adopt"))
    )
      rails.push(root);
    toArray(root.querySelectorAll('[role="tablist"], [data-wnav-adopt]')).forEach(function (rail) {
      if (rails.indexOf(rail) === -1) rails.push(rail);
    });
    rails.forEach(function (rail) {
      if (!isAdoptableRail(rail)) return;
      try {
        handles.push(adoptRail(rail, opts));
      } catch (error) {
        warn("[AriseWidgetNav] could not enhance one tablist; leaving it unchanged", error);
      }
    });
    return {
      destroy: function () {
        handles.forEach(function (handle) {
          try {
            handle.destroy();
          } catch {}
        });
        handles = [];
      }
    };
  }

  /* --------------------------------------------------------------------------
     Dynamic widget initialization: adopt newly mounted rails, without
     scanning the whole document on every mutation.
     -------------------------------------------------------------------------- */
  var autoStarted = false;
  var autoTimer = 0;
  var autoObserver = null;
  var autoPending = [];

  function refreshAdoptedFor(root) {
    adoptedControllers.slice().forEach(function (handle) {
      var rail = handle.rail;
      if (!connected(rail)) return;
      var parent = rail.parentElement;
      if (
        root === rail ||
        rail.contains(root) ||
        (root && root.contains && root.contains(rail)) ||
        (parent && (parent === root || parent.contains(root)))
      )
        handle.refresh();
    });
  }

  function autoAdoptScan(root) {
    if (!root) return;
    if (root.nodeType === 9) root = root.body;
    if (!root) return;
    if (root.nodeType === 1 && root.parentElement) {
      // Also scan the immediate container: a panel can arrive after its rail,
      // or a widget can replace the rail and panels in separate mutations.
      adopt(root.parentElement);
    }
    adopt(root);
    // A widget can keep its rail while replacing only its panels. Refresh the
    // existing adapter as well as discovering newly inserted rails.
    refreshAdoptedFor(root);
  }

  function scheduleAutoAdopt(root) {
    if (autoPending.indexOf(root) === -1) autoPending.push(root);
    if (autoTimer) return;
    autoTimer = winFor(root).setTimeout(function () {
      autoTimer = 0;
      var roots = autoPending.slice();
      autoPending = [];
      pruneDisconnected();
      roots.forEach(autoAdoptScan);
    }, 0);
  }

  function enableAutoAdopt() {
    if (autoStarted || !document.body) return;
    autoStarted = true;
    autoAdoptScan(document.body);
    if (typeof window.MutationObserver !== "function") return;
    try {
      autoObserver = new window.MutationObserver(function (records) {
        records.forEach(function (record) {
          if (record.removedNodes && record.removedNodes.length) {
            pruneDisconnected();
            refreshAdoptedFor(record.target);
          }
          toArray(record.addedNodes).forEach(function (node) {
            if (node.nodeType === 1) scheduleAutoAdopt(node);
          });
        });
      });
      autoObserver.observe(document.body, { childList: true, subtree: true });
    } catch {
      autoObserver = null;
    }
  }

  function disableAutoAdopt() {
    autoStarted = false;
    autoPending = [];
    if (autoTimer) {
      window.clearTimeout(autoTimer);
      autoTimer = 0;
    }
    if (autoObserver) autoObserver.disconnect();
    autoObserver = null;
  }

  window.AriseWidgetNav = {
    create: create,
    adopt: adopt,
    autoAdopt: autoAdoptScan,
    enableAutoAdopt: enableAutoAdopt,
    disableAutoAdopt: disableAutoAdopt,
    getInstances: function () {
      return instances.slice();
    },
    getAdopted: function () {
      return adoptedControllers.slice();
    },
    version: TOKENS.version,
    tokens: TOKENS
  };

  try {
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", enableAutoAdopt, { once: true });
    else enableAutoAdopt();
  } catch {}
})();
