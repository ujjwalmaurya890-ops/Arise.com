/* ==========================================================================
   Student Command Center (src/command-center.js)
   --------------------------------------------------------------------------
   The dashboard already had the parts: Day Plan (today's tasks), the
   Notification Center (deadlines), the Study Horizon (14-day load), the
   Progress Overview (seven areas), the Academic Calendar (what is on when) and
   the Learning Coach (what is weak). What it did not have was one ranked
   answer to "what should I do first, and why?".

   This module is that ranking. It is a pure composition layer:

     * every signal is read from the module that owns it —
       AriseNotifications, AriseDayPlan, AriseHorizon, AriseProgress,
       AriseCalendar, AriseCoach. No feature store is read directly here, so a
       number can never disagree with the widget that produced it;
     * it writes nothing. There is no storage key, no schema entry and no
       migration: the ranking is a view, recomputed on every render;
     * every item carries the evidence behind it — the value, and the store or
       module it came from — so a recommendation can be checked rather than
       trusted;
     * if a module has not loaded, its signals are simply absent. The card says
       how many sources contributed instead of pretending to be complete.

   Buckets
   -------
     now    a dated deadline that is overdue or inside two days, an exam inside
            a week with topics still open, or attendance under the threshold
     today  something on today's own plan that is still open
     week   a structural problem: a weak topic, an overloaded day, a calendar
            conflict, a week of plans with nothing completed
     watch  an area with no data at all — reported as missing, never as zero

   Public API (window.AriseCommand)
   --------------------------------
   attention({ now, limit }) -> [{ id, bucket, title, why, route, evidence[] }]
   summary({ now })          -> { items, counts, sources, missing[] }
   mount() / unmount() / refresh()
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseCommand) return;

  var BUCKETS = ["now", "today", "week", "watch"];
  var BUCKET_LABEL = {
    now: "Needs you now",
    today: "Today",
    week: "This week",
    watch: "Worth starting"
  };
  var BUCKET_WEIGHT = { now: 0, today: 1, week: 2, watch: 3 };

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function list(value) {
    return Array.isArray(value) ? value : [];
  }

  function num(value) {
    var n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  // Accepts a Date from any realm, a timestamp or a date string.
  function toDate(value) {
    if (value instanceof Date) return value;
    var parsed = new Date(value == null ? Date.now() : value);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
  }

  function plural(count, word) {
    return count + " " + word + (count === 1 ? "" : "s");
  }

  // Every optional collaborator is called defensively: a chunk that failed to
  // load must remove a signal, not break the card.
  function call(owner, method, arg) {
    var api = window[owner];
    if (!api || typeof api[method] !== "function") return null;
    try {
      return api[method](arg);
    } catch {
      return null;
    }
  }

  /* ------------------------------------------------------------- signals -- */

  function examSignal(now) {
    var horizon = call("AriseHorizon", "summary", { now: now });
    var exam = horizon && horizon.nextExam;
    if (!exam || !exam.day) return null;
    var daysAway = Math.round(
      (new Date(exam.day + "T00:00:00") - new Date(dayKey(now) + "T00:00:00")) / 86400000
    );
    if (daysAway < 0 || daysAway > 7 || !exam.openTopics) return null;
    return {
      id: "exam:" + exam.id,
      bucket: daysAway <= 3 ? "now" : "today",
      urgency: daysAway,
      title: exam.title + " in " + plural(daysAway, "day"),
      why:
        plural(exam.openTopics, "topic") +
        " still open" +
        (exam.weakTopics ? ", " + exam.weakTopics + " rated 1-2/5" : "") +
        ".",
      route: "exam-tracker",
      evidence: [
        { label: "Open topics", value: String(exam.openTopics), store: "arise_exam_tracker_v1" },
        { label: "Exam day", value: exam.day, store: "AriseHorizon" }
      ]
    };
  }

  function overdueSignal(now) {
    var items = list(call("AriseNotifications", "list", { now: now.getTime() })).filter(
      function (entry) {
        return entry && entry.tone === "overdue";
      }
    );
    if (!items.length) return null;
    return {
      id: "overdue",
      bucket: "now",
      urgency: -1,
      title: plural(items.length, "deadline") + " overdue",
      why:
        items
          .slice(0, 3)
          .map(function (entry) {
            return entry.title;
          })
          .join(", ") +
        (items.length > 3 ? " and " + (items.length - 3) + " more" : "") +
        ".",
      route: items[0].route || null,
      evidence: items.slice(0, 3).map(function (entry) {
        return { label: entry.kind, value: entry.title, store: entry.source };
      })
    };
  }

  function interviewSignal(now) {
    var items = list(call("AriseNotifications", "list", { now: now.getTime() })).filter(
      function (entry) {
        return entry && entry.kind === "Interview" && entry.days >= 0 && entry.days <= 2;
      }
    );
    if (!items.length) return null;
    var first = items[0];
    return {
      id: "interview:" + first.id,
      bucket: "now",
      urgency: first.days,
      title: first.title + (first.days === 0 ? " is today" : " in " + plural(first.days, "day")),
      why: first.detail || "Interview scheduled.",
      route: first.route || "placement-tracker",
      evidence: [{ label: "Source", value: first.source, store: "arise_placement_tracker_v1" }]
    };
  }

  function attendanceSignal() {
    var area = call("AriseProgress", "area", "attendance");
    var risky = list(area && area.risky);
    if (!risky.length) return null;
    var worst = risky.slice().sort(function (a, b) {
      return a.percent - b.percent;
    })[0];
    return {
      id: "attendance",
      bucket: worst.percent < 65 ? "now" : "today",
      urgency: worst.percent,
      title: plural(risky.length, "subject") + " below the attendance threshold",
      why: worst.name + " is at " + worst.percent + "%.",
      route: "attendance",
      evidence: [
        { label: "Lowest", value: worst.name + " " + worst.percent + "%", store: area.source },
        { label: "Overall", value: String(area.display), store: area.source }
      ]
    };
  }

  function todaySignal(now) {
    var plan = call("AriseDayPlan", "today", { now: now });
    if (!plan) return null;
    // AriseDayPlan falls back to a default goal of 2 when none is set. Nagging
    // an untouched account about a target it never chose would be inventing an
    // obligation, so this signal needs evidence that today actually has a plan:
    // a task list, or study time already logged.
    var hasPlan = num(plan.total) > 0 || num(plan.study && plan.study.minutes) > 0;
    if (!hasPlan) return null;
    var late = now.getHours() >= 17;
    var signals = [];
    if (plan.total && plan.done < plan.total && late) {
      signals.push(plural(plan.total - plan.done, "task") + " from today's list still open");
    }
    if (plan.dsa && !plan.dsa.met && late) {
      signals.push(
        "DSA goal " + plan.dsa.solved + "/" + plan.dsa.target + " (" + plan.dsa.remaining + " left)"
      );
    }
    if (!signals.length) return null;
    return {
      id: "today-plan",
      bucket: "today",
      urgency: plan.percent,
      title: "Today's plan is " + plan.percent + "% done",
      why: signals.join("; ") + ".",
      route: "learning",
      evidence: [
        {
          label: "Tasks",
          value: plan.done + "/" + plan.total,
          store: "arise-daily-learning-tasks-v1"
        },
        {
          label: "DSA goal",
          value: plan.dsa.solved + "/" + plan.dsa.target,
          store: "dsaDailyGoal"
        },
        { label: "Studied today", value: plan.study.minutes + "m", store: "focusSessionsV2" }
      ]
    };
  }

  function weakTopicSignal(now) {
    var weak = list(call("AriseCoach", "weakTopics", { now: now }))[0];
    if (!weak) return null;
    return {
      id: "weak-topic",
      bucket: "week",
      urgency: 1,
      title: weak.topic + " is your weakest " + weak.area.toLowerCase() + " area",
      why: weak.reason,
      route: weak.area === "Semester" ? "exam-tracker" : "dsa",
      evidence: [{ label: weak.area, value: weak.reason, store: weak.store }]
    };
  }

  function overloadedSignal(now) {
    var horizon = call("AriseHorizon", "summary", { now: now });
    var overloaded = list(horizon && horizon.overloaded);
    if (!overloaded.length) return null;
    var first = overloaded[0];
    return {
      id: "overloaded",
      bucket: "week",
      urgency: 2,
      title: plural(overloaded.length, "day") + " ahead ask for more than you can study",
      why:
        first.key +
        " needs about " +
        first.minutesNeeded +
        " minutes against a " +
        first.capacity +
        "-minute capacity.",
      route: "exam-tracker",
      evidence: [
        { label: "Heaviest day", value: first.key, store: "AriseHorizon" },
        { label: "Capacity", value: first.capacity + "m/day", store: "focusSessionsV2" }
      ]
    };
  }

  function conflictSignal(now) {
    var found = call("AriseCalendar", "conflicts", { now: now, days: 30 });
    if (!found) return null;
    var total = list(found.time).length + list(found.clashes).length;
    if (!total) return null;
    var first = list(found.time)[0] || list(found.clashes)[0];
    return {
      id: "calendar-conflict",
      bucket: "week",
      urgency: 3,
      title: plural(total, "clash") + " on the calendar",
      why:
        (first.first
          ? first.first + " overlaps " + first.second
          : list(first.labels || []).join(" and ") + " land on the same day") +
        " on " +
        first.date +
        ".",
      route: null,
      evidence: [{ label: "When", value: first.date, store: "AriseCalendar" }]
    };
  }

  function consistencySignal(now) {
    var snapshot = call("AriseCoach", "evidence", { now: now });
    var consistency = snapshot && snapshot.consistency;
    if (!consistency || consistency.missedDays < 3) return null;
    return {
      id: "consistency",
      bucket: "week",
      urgency: 4,
      title: "Plans are being written and not finished",
      why:
        consistency.missedDays +
        " of the last 7 days had tasks logged and none completed (" +
        consistency.completed7 +
        " of " +
        consistency.planned7 +
        " done overall).",
      route: "learning",
      evidence: [
        {
          label: "Planned / done (7d)",
          value: consistency.planned7 + " / " + consistency.completed7,
          store: consistency.store
        }
      ]
    };
  }

  function missingSignal() {
    var overview = call("AriseProgress", "overview", {});
    if (!overview) return null;
    // Only the areas a CSE student is expected to build up. An untouched
    // Expenses widget is not a problem to raise on the dashboard.
    var core = ["dsa", "projects", "study"];
    var missing = list(overview.missing).filter(function (id) {
      return core.indexOf(id) !== -1;
    });
    if (!missing.length) return null;
    var labels = { dsa: "DSA practice", projects: "Projects", study: "Study sessions" };
    return {
      id: "missing-data",
      bucket: "watch",
      urgency: 5,
      title: plural(missing.length, "tracker") + " with no data yet",
      why:
        missing
          .map(function (id) {
            return labels[id] || id;
          })
          .join(", ") + " is empty, so nothing here can be ranked from it.",
      route: "dsa",
      evidence: missing.map(function (id) {
        return { label: labels[id] || id, value: "no records", store: "AriseProgress" };
      })
    };
  }

  // The canonical local day key lives in src/widget-shared-utils.js and every
  // module that compares or sorts day keys is expected to use it (guarded by
  // tests/test-day-key-utils.cjs). The fallback only covers the window before
  // that chunk has executed.
  function dayKey(value) {
    var d = toDate(value);
    var shared = window.__ARISE_WIDGET_UTILS__;
    if (shared && typeof shared.dayKey === "function") {
      var key = shared.dayKey(d);
      if (key) return key;
    }
    var month = pad(d.getMonth() + 1);
    return d.getFullYear() + "-" + month + "-" + pad(d.getDate());
  }

  function pad(value) {
    return (value < 10 ? "0" : "") + value;
  }

  /* ----------------------------------------------------------- attention -- */

  var SIGNALS = [
    examSignal,
    overdueSignal,
    interviewSignal,
    attendanceSignal,
    todaySignal,
    weakTopicSignal,
    overloadedSignal,
    conflictSignal,
    consistencySignal,
    missingSignal
  ];

  function attention(options) {
    var opts = options || {};
    var now = toDate(opts.now);
    var items = SIGNALS.map(function (signal) {
      try {
        return signal(now);
      } catch {
        return null;
      }
    })
      .filter(Boolean)
      .filter(function (item) {
        return item && item.title && item.why && BUCKETS.indexOf(item.bucket) !== -1;
      })
      .sort(function (a, b) {
        return (
          BUCKET_WEIGHT[a.bucket] - BUCKET_WEIGHT[b.bucket] ||
          num(a.urgency) - num(b.urgency) ||
          String(a.title).localeCompare(String(b.title))
        );
      })
      .map(function (item) {
        return {
          id: String(item.id),
          bucket: item.bucket,
          title: String(item.title),
          why: String(item.why),
          route: item.route || null,
          evidence: list(item.evidence).slice(0, 3)
        };
      });
    var limit = Math.max(1, Math.min(20, Number(opts.limit) || items.length || 1));
    return items.slice(0, limit);
  }

  function summary(options) {
    var opts = options || {};
    var now = toDate(opts.now);
    var items = attention({ now: now });
    var counts = { now: 0, today: 0, week: 0, watch: 0 };
    items.forEach(function (item) {
      counts[item.bucket] += 1;
    });
    var sources = [
      ["AriseNotifications", "deadlines"],
      ["AriseDayPlan", "today's plan"],
      ["AriseHorizon", "workload"],
      ["AriseProgress", "progress areas"],
      ["AriseCalendar", "calendar"],
      ["AriseCoach", "weak areas"]
    ];
    return {
      items: items,
      top: items.slice(0, 3),
      counts: counts,
      total: items.length,
      sources: sources
        .filter(function (entry) {
          return typeof window[entry[0]] === "object" && window[entry[0]] !== null;
        })
        .map(function (entry) {
          return { module: entry[0], provides: entry[1] };
        }),
      missingSources: sources
        .filter(function (entry) {
          return typeof window[entry[0]] !== "object" || window[entry[0]] === null;
        })
        .map(function (entry) {
          return entry[0];
        })
    };
  }

  /* ------------------------------------------------------------------- UI -- */

  var mounted = null;
  var lastHtml = "";
  var expanded = false;
  // Remembered so an internal refresh (expanding the list, navigating) renders
  // the same moment the card was mounted for instead of silently jumping to
  // wall-clock time mid-interaction.
  var lastOptions = null;

  function runMuted(fn) {
    var bus = window.__ARISE_MUTATION_BUS__;
    if (bus && typeof bus.mute === "function") return bus.mute(fn);
    return fn();
  }

  function routeIsDashboard() {
    var main = document.getElementById("arise-main");
    var heading = main && main.querySelector("header h1");
    return !!heading && /dashboard/i.test(heading.textContent || "");
  }

  function stack() {
    var main = document.getElementById("arise-main");
    if (!main) return null;
    var found = main.querySelector(".space-y-6");
    if (found) return found;
    var routeState = main.querySelector(":scope > div.flex-1 > .arise-route-state");
    return routeState ? routeState.firstElementChild : null;
  }

  function evidenceHtml(evidence) {
    if (!evidence.length) return "";
    return (
      '<ul class="cc-evidence">' +
      evidence
        .map(function (row) {
          return (
            '<li><span class="cc-evidence-label">' +
            esc(row.label) +
            '</span><span class="cc-evidence-value">' +
            esc(row.value) +
            '</span><span class="cc-evidence-store">' +
            esc(row.store) +
            "</span></li>"
          );
        })
        .join("") +
      "</ul>"
    );
  }

  function itemHtml(item, index) {
    return (
      '<li class="cc-item" data-bucket="' +
      esc(item.bucket) +
      '">' +
      '<span class="cc-rank" aria-hidden="true">' +
      (index + 1) +
      "</span>" +
      '<div class="cc-item-main">' +
      '<p class="cc-item-title">' +
      esc(item.title) +
      "</p>" +
      '<p class="cc-item-why">' +
      esc(item.why) +
      "</p>" +
      evidenceHtml(item.evidence) +
      "</div>" +
      (item.route
        ? '<button type="button" class="cc-btn" data-cc-action="open" data-cc-route="' +
          esc(item.route) +
          '" aria-label="Open ' +
          esc(item.title) +
          '">Open</button>'
        : "") +
      "</li>"
    );
  }

  function cardHtml(options) {
    var opts = options || {};
    var info = summary({ now: toDate(opts.now) });
    var shown = expanded ? info.items : info.top;
    var rest = info.total - shown.length;

    var headline;
    if (!info.total) {
      headline = "Nothing in your saved data needs attention right now.";
    } else if (info.counts.now) {
      headline =
        plural(info.counts.now, "item") +
        " need you now, " +
        info.counts.today +
        " today, " +
        info.counts.week +
        " this week.";
    } else {
      headline = "No deadlines are overdue. " + plural(info.total, "item") + " worth planning for.";
    }

    var sourceLine = info.sources.length
      ? "Ranked from " +
        info.sources
          .map(function (entry) {
            return entry.module;
          })
          .join(", ") +
        "."
      : "No source module has loaded yet.";
    if (info.missingSources.length) {
      sourceLine += " Not loaded: " + info.missingSources.join(", ") + ".";
    }

    return (
      '<div class="cc-head"><div>' +
      '<h2 class="cc-title" id="cc-title">Command center</h2>' +
      '<p class="cc-sub">' +
      esc(headline) +
      "</p></div>" +
      '<span class="cc-counts" aria-hidden="true">' +
      BUCKETS.map(function (bucket) {
        return (
          '<span class="cc-count" data-bucket="' +
          bucket +
          '" data-zero="' +
          (info.counts[bucket] ? "false" : "true") +
          '">' +
          info.counts[bucket] +
          " " +
          BUCKET_LABEL[bucket].toLowerCase() +
          "</span>"
        );
      }).join("") +
      "</span></div>" +
      (info.total
        ? '<ol class="cc-list">' +
          shown
            .map(function (item, index) {
              return itemHtml(item, index);
            })
            .join("") +
          "</ol>"
        : '<p class="cc-empty">Once you log DSA problems, tasks, exams or projects, the three most urgent things appear here with the numbers behind them.</p>') +
      (rest > 0
        ? '<button type="button" class="cc-btn cc-btn-more" data-cc-action="toggle">Show ' +
          rest +
          " more</button>"
        : info.total > 3 && expanded
          ? '<button type="button" class="cc-btn cc-btn-more" data-cc-action="toggle">Show top three</button>'
          : "") +
      '<p class="cc-foot">' +
      esc(sourceLine) +
      " Nothing here is invented: every line names the store it was read from, and this card never writes.</p>"
    );
  }

  function render(options) {
    if (!mounted) return;
    if (options) lastOptions = options;
    var body = mounted.querySelector(".cc-body");
    if (!body) return;
    var html = cardHtml(options || lastOptions || {});
    if (html === lastHtml) return;
    lastHtml = html;
    runMuted(function () {
      body.innerHTML = html;
    });
  }

  function mount(options) {
    if (!routeIsDashboard()) return false;
    var host = stack();
    if (!host) return false;
    if (!mounted || !mounted.isConnected) {
      mounted = document.createElement("section");
      mounted.id = "cc-card";
      mounted.className = "glass-card rounded-2xl p-5 cc-card";
      mounted.setAttribute("aria-labelledby", "cc-title");
      mounted.setAttribute("data-arise-bus-idle", "1");
      mounted.innerHTML = '<div class="cc-body"></div>';
      mounted.addEventListener("click", onClick);
      lastHtml = "";
    }
    if (mounted.parentElement !== host) {
      // Appended, like every other self-mounting dashboard card. Inserting at
      // the top of the stack was measured at CLS 0.09 (desktop) / 0.39 (390px)
      // against a 0.002 baseline: the card mounts after the shell has painted,
      // so anything above the insertion point pushes everything below it down.
      runMuted(function () {
        host.appendChild(mounted);
      });
    }
    render(options);
    return true;
  }

  function unmount() {
    if (mounted && mounted.parentNode) {
      runMuted(function () {
        if (mounted && mounted.parentNode) mounted.parentNode.removeChild(mounted);
      });
    }
    mounted = null;
    lastHtml = "";
    lastOptions = null;
  }

  function refresh(options) {
    render(options);
  }

  var ROUTE_LABELS = {
    "exam-tracker": "Exam Tracker",
    "hackathon-tracker": "Hackathon Tracker",
    "placement-tracker": "Placement Tracker",
    learning: "Learning",
    dsa: "DSA Tracker",
    dev: "Development",
    attendance: "Attendance & Skills",
    dashboard: "Dashboard"
  };

  function navigate(route) {
    var label = ROUTE_LABELS[route];
    if (!label) return false;
    var buttons = Array.prototype.slice.call(
      document.querySelectorAll("#arise-desktop-nav button, #arise-mobile-nav button, aside button")
    );
    for (var i = 0; i < buttons.length; i++) {
      var text = (buttons[i].textContent || "").replace(/\s+/g, " ").trim();
      if (text === label || text.indexOf(label) !== -1) {
        buttons[i].click();
        return true;
      }
    }
    return false;
  }

  function onClick(event) {
    var control =
      event.target && event.target.closest ? event.target.closest("[data-cc-action]") : null;
    if (!control) return;
    var action = control.getAttribute("data-cc-action");
    if (action === "toggle") {
      expanded = !expanded;
      return void refresh();
    }
    if (action === "open") navigate(control.getAttribute("data-cc-route"));
  }

  /* --------------------------------------------------------------- boot -- */

  var pending = null;

  function tick() {
    try {
      if (routeIsDashboard()) mount();
      else if (mounted && mounted.isConnected) unmount();
    } catch {}
  }

  function schedule() {
    if (pending) return;
    pending = setTimeout(function () {
      pending = null;
      tick();
    }, 240);
  }

  function start() {
    tick();
    if (typeof MutationObserver === "function" && document.body) {
      new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    }
  }

  window.AriseCommand = {
    attention: attention,
    summary: summary,
    buckets: BUCKETS.slice(),
    mount: mount,
    unmount: unmount,
    refresh: refresh
  };

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
