/* ============================================================================
   ARISE · Breadcrumbs 1.0
   ----------------------------------------------------------------------------
   Contextual breadcrumbs derived from the navigation registry.

   The workspace has no URL router, so a breadcrumb cannot be a link to a real
   path. Each crumb is still a real destination: it is an `<a>` whose activation
   hands the destination to the registry (`AriseNavRegistry.go`), which uses the
   shell's own nav control. The final crumb is the current location and is not a
   link, with `aria-current="page"`.

   * semantic `<nav aria-label="Breadcrumb">` + `<ol>`/`<li>`;
   * one crumb for Home, one for the section, one for a nested destination;
   * nothing at all on the Dashboard, where a single crumb would be redundant;
   * middle crumbs collapse into a `<details>` overflow control when the trail is
     longer than `maxItems`, so long trails survive a 320 px viewport;
   * every string is escaped, and the component never invents a destination the
     registry does not know.
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseBreadcrumbs) return;

  var VERSION = "1.0.0";
  var HOME_ID = "dashboard";
  var HOME_LABEL = "Home";

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"]/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch];
    });
  }

  function registry() {
    return window.AriseNavRegistry || null;
  }

  function labelFor(id) {
    var reg = registry();
    if (reg) {
      var entry = reg.get(id);
      if (entry) return entry.label;
    }
    return String(id == null ? "" : id);
  }

  /* Build the ordered trail for a destination. Unknown ids still produce a
     readable trail rather than a dead end. */
  function resolveTrail(activeId, options) {
    options = options || {};
    var reg = registry();
    var id = typeof activeId === "string" && activeId.trim() ? activeId.trim() : HOME_ID;
    var trail = [];
    var current = { id: id, label: labelFor(id) };
    if (reg) {
      var ancestors = [];
      var seen = {};
      seen[id] = true;
      var cursor = reg.get(id);
      while (cursor && cursor.parent && !seen[cursor.parent]) {
        var parent = reg.get(cursor.parent);
        if (!parent) break;
        seen[parent.id] = true;
        ancestors.unshift({ id: parent.id, label: parent.label });
        cursor = parent;
      }
      trail = ancestors;
    }
    trail.push(current);
    var home = { id: HOME_ID, label: HOME_LABEL };
    if (trail[0].id !== HOME_ID) trail.unshift(home);
    if (options.replaceHomeLabel) trail[0] = { id: HOME_ID, label: options.replaceHomeLabel };
    return trail;
  }

  function crumbLink(crumb, options) {
    var href = options && options.href ? options.href : "#";
    return (
      '<a class="arise-breadcrumbs-link" href="' +
      esc(href) +
      '" data-arise-nav="' +
      esc(crumb.id) +
      '">' +
      esc(crumb.label) +
      "</a>"
    );
  }

  function renderList(trail, options) {
    options = options || {};
    var maxItems = options.maxItems > 0 ? options.maxItems : 3;
    var items = trail;
    var overflow = [];
    if (trail.length > maxItems) {
      var keepStart = 1;
      items = trail.slice(0, keepStart);
      overflow = trail.slice(keepStart, trail.length - 1);
    }
    var html = '<ol class="arise-breadcrumbs-list">';
    items.forEach(function (crumb, index) {
      var isLast = index === items.length - 1 && !overflow.length;
      html += '<li class="arise-breadcrumbs-item">';
      if (isLast) {
        html +=
          '<span class="arise-breadcrumbs-current" aria-current="page">' +
          esc(crumb.label) +
          "</span>";
      } else {
        html += crumbLink(crumb, options);
        html += '<span class="arise-breadcrumbs-sep" aria-hidden="true">/</span>';
      }
      html += "</li>";
    });
    if (overflow.length) {
      html +=
        '<li class="arise-breadcrumbs-item arise-breadcrumbs-overflow">' +
        '<details class="arise-breadcrumbs-details">' +
        '<summary class="arise-breadcrumbs-more" aria-label="Show all breadcrumbs">…</summary>' +
        '<ol class="arise-breadcrumbs-menu">';
      overflow.forEach(function (crumb) {
        html += "<li>" + crumbLink(crumb, options) + "</li>";
      });
      html += "</ol></details></li>";
      html += '<li class="arise-breadcrumbs-item arise-breadcrumbs-sep" aria-hidden="true">/</li>';
      html +=
        '<li class="arise-breadcrumbs-item">' +
        '<span class="arise-breadcrumbs-current" aria-current="page">' +
        esc(trail[trail.length - 1].label) +
        "</span></li>";
    }
    html += "</ol>";
    return html;
  }

  function render(container, options) {
    options = options || {};
    var host = typeof container === "string" ? document.querySelector(container) : container;
    if (!host) return false;
    var activeId = options.activeId;
    if (activeId == null && window.AriseNavState) {
      activeId = window.AriseNavState.getActive() || HOME_ID;
    }
    if (activeId == null) activeId = HOME_ID;
    var trail = options.trail || resolveTrail(activeId, options);
    var hidden = trail.length <= 1 && trail[0].id === HOME_ID;
    host.innerHTML =
      '<nav class="arise-breadcrumbs" aria-label="Breadcrumb"' +
      (hidden ? ' data-empty="true"' : "") +
      ">" +
      renderList(trail, options) +
      "</nav>";
    if (hidden) {
      host.setAttribute("data-arise-breadcrumbs-empty", "true");
      // Hide the host as well as the nav. The host is mounted before the route
      // stack is painted; leaving an empty block here would shift every card
      // when the bundled stylesheet arrives and hides the inner nav.
      host.hidden = true;
    } else {
      host.removeAttribute("data-arise-breadcrumbs-empty");
      host.hidden = false;
    }
    host.__ariseBreadcrumbOptions = options;
    host.__ariseBreadcrumbTrail = trail;
    return true;
  }

  function update(activeId, options) {
    var host = options && options.container;
    if (!host) {
      host =
        document.querySelector("[data-arise-breadcrumbs]") ||
        document.getElementById("arise-breadcrumbs");
    }
    if (!host) return false;
    var merged = Object.assign({}, host.__ariseBreadcrumbOptions || {}, options || {});
    return render(host, Object.assign({}, merged, { activeId: activeId }));
  }

  /* Activate crumbs with the registry, never a raw hash jump. */
  function onClick(event) {
    var link =
      event.target && event.target.closest ? event.target.closest(".arise-breadcrumbs-link") : null;
    if (!link) return;
    var id = link.getAttribute("data-arise-nav");
    if (!id) return;
    if (event.preventDefault) event.preventDefault();
    if (window.AriseNavRegistry && typeof window.AriseNavRegistry.go === "function") {
      window.AriseNavRegistry.go(id, { source: "breadcrumb" });
    }
    return false;
  }

  function mount(container, options) {
    options = options || {};
    var host = typeof container === "string" ? document.querySelector(container) : container;
    if (!host) return false;
    host.setAttribute("data-arise-breadcrumbs", "true");
    // Navigation chrome is not a personalisable dashboard card. Without this
    // opt-out the dashboard layout pass would unhide/reorder the breadcrumb
    // host while applying card preferences.
    host.setAttribute("data-arise-card-ignore", "true");
    render(host, options);
    if (options.static) return true;
    if (!mount.bound) {
      mount.bound = true;
      document.addEventListener("click", onClick, false);
    }
    if (window.AriseNavState && !mount.unsub) {
      mount.unsub = window.AriseNavState.onChange(function (change) {
        if (change.type !== "active") return;
        var target = document.querySelector("[data-arise-breadcrumbs]");
        if (target) update(change.payload.id, { container: target });
      });
    }
    return true;
  }

  function destroy() {
    if (mount.bound) {
      document.removeEventListener("click", onClick, false);
      mount.bound = false;
    }
    if (mount.unsub) {
      try {
        mount.unsub();
      } catch {}
      mount.unsub = null;
    }
  }

  window.AriseBreadcrumbs = {
    version: VERSION,
    homeId: HOME_ID,
    resolveTrail: resolveTrail,
    render: render,
    update: update,
    mount: mount,
    destroy: destroy
  };
})();
