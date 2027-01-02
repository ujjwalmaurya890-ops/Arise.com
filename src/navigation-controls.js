/* ============================================================================
   ARISE · Navigation Controls 1.0
   ----------------------------------------------------------------------------
   The small, high-frequency navigation affordances that do not belong to a
   single widget:

     * a breadcrumb bar mounted into the current route stack;
     * back-to-top, shown only after real scrolling;
     * a reading-progress bar for long routes;
     * a scrollspy table of contents for long content (IntersectionObserver, so
       no per-frame scroll maths);
     * a non-redirecting "continue where you left off" resume banner;
     * a focus trap + focus restoration for the mobile drawer.

   Everything here is additive and idempotent. The breadcrumb bar and resume
   banner are self-mounting in the same way as the dashboard cards: they are
   appended to the shell's route stack and re-attached by a debounced observer
   if the React shell re-renders the stack. Controls the shell already owns
   (sidebar collapse, group collapse, Escape-to-close) are not reimplemented.
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseNavControls) return;

  var VERSION = "1.0.0";
  var BACK_TO_TOP_THRESHOLD = 420;
  var RESUME_DISMISS_KEY = "arise-resume-dismissed-v1";
  var CHROME_RETRY_MS = 240;

  var mounted = { top: false, progress: false, resume: false, drawer: false, chrome: false };
  var nodes = {};
  var observers = [];
  var raf = 0;
  var chromeTimer = 0;
  var chromeUnsub = null;

  function reducedMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch {
      return false;
    }
  }

  function mainColumn() {
    return (
      document.getElementById("arise-main") ||
      document.querySelector("main.flex-1.overflow-y-auto") ||
      document.querySelector("main")
    );
  }

  /* The route stack is the shell's own vertical card container. Falls back to
     the main column so a route without the expected class still works. */
  function routeStack() {
    var main = mainColumn();
    if (!main) return null;
    return (
      main.querySelector(".space-y-6") ||
      main.querySelector(".space-y-5") ||
      main.querySelector("[data-arise-route-stack]") ||
      main
    );
  }

  function scrollTargets() {
    var targets = [window];
    var main = mainColumn();
    if (main && targets.indexOf(main) === -1) targets.push(main);
    return targets;
  }

  function scrollTop() {
    var max = 0;
    var el = document.scrollingElement || document.documentElement;
    max = Math.max(max, el ? el.scrollTop : 0);
    var main = mainColumn();
    if (main && main !== el) max = Math.max(max, main.scrollTop);
    return max;
  }

  function scrollHeight() {
    var el = document.scrollingElement || document.documentElement;
    var main = mainColumn();
    var h = el ? el.scrollHeight - (el.clientHeight || 0) : 0;
    if (main && main !== el) h = Math.max(h, main.scrollHeight - (main.clientHeight || 0));
    return Math.max(0, h);
  }

  function onScroll() {
    if (raf) return;
    raf = window.requestAnimationFrame(function () {
      raf = 0;
      updateProgress();
      updateBackToTop();
    });
  }

  function updateBackToTop() {
    if (!nodes.backToTop) return;
    var show = scrollTop() > BACK_TO_TOP_THRESHOLD;
    if (show) nodes.backToTop.removeAttribute("hidden");
    else nodes.backToTop.setAttribute("hidden", "");
  }

  function updateProgress() {
    if (!nodes.progress) return;
    var total = scrollHeight();
    var value = total > 0 ? Math.min(1, scrollTop() / total) : 0;
    nodes.progress.style.transform = "scaleX(" + value.toFixed(4) + ")";
    nodes.progress.setAttribute("aria-valuenow", String(Math.round(value * 100)));
  }

  function scrollToTop() {
    var behavior = reducedMotion() ? "auto" : "smooth";
    try {
      window.scrollTo({ top: 0, behavior: behavior });
    } catch {
      window.scrollTo(0, 0);
    }
    var main = mainColumn();
    if (main) {
      try {
        main.scrollTo({ top: 0, behavior: behavior });
      } catch {
        main.scrollTop = 0;
      }
    }
  }

  function mountBackToTop(container) {
    if (mounted.top) return nodes.backToTop;
    var host = container || document.getElementById("arise-back-to-top") || document.body;
    var button = document.createElement("button");
    button.type = "button";
    button.id = "arise-back-to-top";
    button.className = "arise-back-to-top";
    button.setAttribute("aria-label", "Back to top");
    button.setAttribute("hidden", "");
    button.innerHTML =
      '<span aria-hidden="true" class="arise-back-to-top-icon">↑</span>' +
      '<span class="arise-back-to-top-label">Top</span>';
    button.addEventListener("click", scrollToTop);
    host.appendChild(button);
    nodes.backToTop = button;
    mounted.top = true;
    updateBackToTop();
    return button;
  }

  function mountProgress(container) {
    if (mounted.progress) return nodes.progress;
    var host = container || document.getElementById("arise-nav-progress") || document.body;
    var bar = document.createElement("div");
    bar.id = "arise-nav-progress";
    bar.className = "arise-nav-progress";
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-label", "Reading progress");
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", "100");
    bar.setAttribute("aria-valuenow", "0");
    bar.style.transform = "scaleX(0)";
    host.appendChild(bar);
    nodes.progress = bar;
    mounted.progress = true;
    updateProgress();
    return bar;
  }

  /* ------------------------------------------------------ scrollspy TOC -- */

  function mountToc(container, options) {
    options = options || {};
    var host = typeof container === "string" ? document.querySelector(container) : container;
    if (!host) return null;
    var target = options.target
      ? typeof options.target === "string"
        ? document.querySelector(options.target)
        : options.target
      : mainColumn();
    if (!target) return null;
    var selector = options.selector || "h2[id], h3[id]";
    var headings = Array.prototype.slice.call(target.querySelectorAll(selector));
    var minSections = options.minSections > 0 ? options.minSections : 3;
    if (headings.length < minSections) return null;

    var nav = document.createElement("nav");
    nav.className = "arise-toc";
    nav.setAttribute("aria-label", options.label || "On this page");
    var title = document.createElement("p");
    title.className = "arise-toc-title";
    title.textContent = options.title || "On this page";
    nav.appendChild(title);
    var list = document.createElement("ol");
    list.className = "arise-toc-list";
    var links = [];
    headings.forEach(function (heading, index) {
      if (!heading.id) heading.id = "arise-toc-section-" + (index + 1);
      var item = document.createElement("li");
      item.className = "arise-toc-item";
      var link = document.createElement("a");
      link.className = "arise-toc-link";
      link.href = "#" + heading.id;
      link.setAttribute("data-arise-toc", heading.id);
      link.textContent = heading.textContent.replace(/\s+/g, " ").trim();
      link.addEventListener("click", function (event) {
        event.preventDefault();
        var behavior = reducedMotion() ? "auto" : "smooth";
        try {
          heading.scrollIntoView({ behavior: behavior, block: "start" });
        } catch {
          heading.scrollIntoView();
        }
        if (history.replaceState) {
          try {
            history.replaceState(null, "", "#" + heading.id);
          } catch {}
        }
      });
      item.appendChild(link);
      list.appendChild(item);
      links.push({ id: heading.id, link: link, item: item });
    });
    nav.appendChild(list);
    host.appendChild(nav);

    if (typeof window.IntersectionObserver === "function") {
      var io = new window.IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            links.forEach(function (row) {
              var active = row.id === entry.target.id;
              row.item.classList.toggle("is-active", active);
              if (active) row.link.setAttribute("aria-current", "true");
              else row.link.removeAttribute("aria-current");
            });
          });
        },
        { rootMargin: "-10% 0px -75% 0px", threshold: 0 }
      );
      headings.forEach(function (heading) {
        io.observe(heading);
      });
      observers.push(io);
    }
    return nav;
  }

  /* ------------------------------------------------------- resume banner -- */

  function resumeDismissed() {
    try {
      return window.sessionStorage.getItem(RESUME_DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  }

  function dismissResume() {
    try {
      window.sessionStorage.setItem(RESUME_DISMISS_KEY, "1");
    } catch {}
  }

  /* Build the banner. It never redirects: it waits for an explicit click. */
  function buildResumeBanner() {
    var state = window.AriseNavState;
    var registry = window.AriseNavRegistry;
    if (!state || !registry) return null;
    var last = state.getLast();
    var active = state.getActive();
    if (!last || last === active) return null;
    if (resumeDismissed()) return null;
    var entry = registry.get(last);
    if (!entry) return null;
    var banner = document.createElement("div");
    banner.className = "arise-resume-banner";
    banner.setAttribute("data-arise-card-ignore", "true");
    banner.setAttribute("role", "status");
    banner.setAttribute("data-arise-resume", last);
    var text = document.createElement("span");
    text.className = "arise-resume-text";
    text.textContent = "Pick up where you left off:";
    var action = document.createElement("button");
    action.type = "button";
    action.className = "arise-resume-action";
    action.setAttribute("data-resume", last);
    action.textContent = "Resume " + entry.label;
    var dismiss = document.createElement("button");
    dismiss.type = "button";
    dismiss.className = "arise-resume-dismiss";
    dismiss.setAttribute("aria-label", "Dismiss resume suggestion");
    dismiss.textContent = "×";
    action.addEventListener("click", function () {
      if (registry.go) registry.go(last, { source: "resume" });
      if (banner.parentNode) banner.parentNode.removeChild(banner);
    });
    dismiss.addEventListener("click", function () {
      dismissResume();
      if (banner.parentNode) banner.parentNode.removeChild(banner);
    });
    banner.appendChild(text);
    banner.appendChild(action);
    banner.appendChild(dismiss);
    return banner;
  }

  /* --------------------------------------------------------- chrome ------
     Self-mounting breadcrumb bar + resume banner, following the same re-append
     contract as the dashboard cards. */

  function ensureBreadcrumbBar() {
    var stack = routeStack();
    if (!stack) return false;
    if (!nodes.breadcrumbBar) {
      var bar = document.createElement("div");
      bar.id = "arise-breadcrumb-bar";
      bar.setAttribute("data-arise-breadcrumbs", "true");
      nodes.breadcrumbBar = bar;
      if (window.AriseBreadcrumbs && window.AriseBreadcrumbs.mount) {
        window.AriseBreadcrumbs.mount(bar);
      } else {
        bar.innerHTML = "";
      }
    }
    if (nodes.breadcrumbBar.parentElement !== stack) {
      stack.insertBefore(nodes.breadcrumbBar, stack.firstChild);
    }
    return true;
  }

  function ensureResumeBanner() {
    var stack = routeStack();
    if (!stack) return false;
    if (nodes.resume && nodes.resume.isConnected) {
      if (nodes.resume.parentElement !== stack) stack.insertBefore(nodes.resume, stack.firstChild);
      return true;
    }
    var banner = buildResumeBanner();
    if (!banner) return false;
    nodes.resume = banner;
    stack.insertBefore(banner, stack.firstChild);
    return true;
  }

  function syncChrome() {
    var stack = routeStack();
    if (!stack) return false;
    var ok = ensureBreadcrumbBar();
    var active = window.AriseNavState ? window.AriseNavState.getActive() : null;
    // A returning session has a persisted `last` destination but no active
    // nav item yet, as well as an explicit Dashboard landing.
    if (!active || active === "dashboard") {
      ensureResumeBanner();
    } else if (nodes.resume && nodes.resume.isConnected) {
      nodes.resume.remove();
      nodes.resume = null;
    }
    return ok;
  }

  function startChrome() {
    if (mounted.chrome) return;
    mounted.chrome = true;
    syncChrome();
    if (chromeTimer) window.clearInterval(chromeTimer);
    chromeTimer = window.setInterval(function () {
      if (routeStack()) {
        syncChrome();
      }
    }, CHROME_RETRY_MS);
    if (typeof window.MutationObserver === "function") {
      var io = new window.MutationObserver(function () {
        if (!routeStack()) return;
        syncChrome();
      });
      io.observe(document.body, { childList: true, subtree: true });
      observers.push(io);
    }
    if (window.AriseNavState && !chromeUnsub) {
      chromeUnsub = window.AriseNavState.onChange(function (change) {
        if (change.type === "active") syncChrome();
      });
    }
  }

  /* --------------------------------------------------- mobile drawer trap -- */

  function drawerNode() {
    return document.getElementById("arise-mobile-drawer");
  }

  function isDrawerOpen(drawer) {
    if (!drawer) return false;
    if (drawer.hasAttribute("hidden")) return false;
    try {
      return drawer.getClientRects().length > 0;
    } catch {
      return true;
    }
  }

  function focusable(drawer) {
    var found = drawer.querySelectorAll(
      'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    return Array.prototype.filter.call(found, function (node) {
      try {
        return node.getClientRects().length > 0;
      } catch {
        return true;
      }
    });
  }

  function onDrawerKeydown(event) {
    if (event.key !== "Tab") return;
    var drawer = drawerNode();
    if (!isDrawerOpen(drawer)) return;
    var items = focusable(drawer);
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    var active = document.activeElement;
    if (event.shiftKey) {
      if (active === first || !drawer.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function syncDrawerLock() {
    var drawer = drawerNode();
    var open = isDrawerOpen(drawer);
    document.body.classList.toggle("arise-drawer-locked", open);
    if (!open) {
      if (nodes.drawerReturn && document.activeElement !== nodes.drawerReturn) {
        try {
          nodes.drawerReturn.focus();
        } catch {}
      }
      nodes.drawerReturn = null;
    }
  }

  function mountDrawerTrap() {
    if (mounted.drawer) return;
    mounted.drawer = true;
    document.addEventListener("keydown", onDrawerKeydown, true);
    if (typeof window.MutationObserver === "function") {
      var io = new window.MutationObserver(function () {
        var drawer = drawerNode();
        if (isDrawerOpen(drawer) && !nodes.drawerReturn) {
          nodes.drawerReturn = document.activeElement;
        }
        syncDrawerLock();
      });
      io.observe(document.body, {
        subtree: true,
        attributes: true,
        attributeFilter: ["hidden", "class"]
      });
      observers.push(io);
    }
  }

  /* --------------------------------------------------------------- wiring -- */

  function mountAll() {
    if (!document.body) return;
    mountBackToTop();
    mountProgress();
    mountDrawerTrap();
    startChrome();
    if (window.AriseNavState && !window.AriseNavState.__observedByControls) {
      try {
        window.AriseNavState.observe(document.body);
        window.AriseNavState.__observedByControls = true;
      } catch {}
    }
    scrollTargets().forEach(function (target) {
      target.addEventListener("scroll", onScroll, { passive: true });
    });
    window.addEventListener("resize", onScroll, { passive: true });
    updateProgress();
    updateBackToTop();
  }

  function mountBreadcrumbs(container) {
    if (!window.AriseBreadcrumbs) return false;
    return window.AriseBreadcrumbs.mount(container);
  }

  function destroy() {
    observers.forEach(function (io) {
      try {
        io.disconnect();
      } catch {}
    });
    observers = [];
    if (chromeTimer) {
      window.clearInterval(chromeTimer);
      chromeTimer = 0;
    }
    scrollTargets().forEach(function (target) {
      target.removeEventListener("scroll", onScroll);
    });
    window.removeEventListener("resize", onScroll);
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    if (chromeUnsub) {
      try {
        chromeUnsub();
      } catch {}
      chromeUnsub = null;
    }
    if (mounted.drawer) {
      document.removeEventListener("keydown", onDrawerKeydown, true);
      mounted.drawer = false;
    }
    Object.keys(nodes).forEach(function (key) {
      if (nodes[key] && nodes[key].remove) nodes[key].remove();
    });
    nodes = {};
    mounted = { top: false, progress: false, resume: false, drawer: false, chrome: false };
    document.body.classList.remove("arise-drawer-locked");
  }

  function init(options) {
    options = options || {};
    var start = function () {
      mountAll();
      if (options.resume) mountResumeInto(options.resume);
      if (options.toc) mountToc(options.toc, options.tocOptions);
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", start, { once: true });
    } else {
      start();
    }
  }

  function mountResumeInto(container) {
    var banner = buildResumeBanner();
    if (!banner) return null;
    var host = typeof container === "string" ? document.querySelector(container) : container;
    if (!host) return null;
    nodes.resume = banner;
    host.appendChild(banner);
    return banner;
  }

  window.AriseNavControls = {
    version: VERSION,
    init: init,
    mountBackToTop: mountBackToTop,
    mountProgress: mountProgress,
    mountToc: mountToc,
    mountResume: mountResumeInto,
    mountDrawerTrap: mountDrawerTrap,
    mountBreadcrumbs: mountBreadcrumbs,
    ensureBreadcrumbBar: ensureBreadcrumbBar,
    ensureResumeBanner: ensureResumeBanner,
    syncChrome: syncChrome,
    routeStack: routeStack,
    scrollToTop: scrollToTop,
    destroy: destroy
  };

  init({});
})();
