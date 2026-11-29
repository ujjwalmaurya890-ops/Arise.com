/* ==========================================================================
   Smart Academic Calendar (src/academic-calendar-widget.js)
   --------------------------------------------------------------------------
   Deadlines already live in six places: the exam tracker, the hackathon
   pipeline, placement applications, dated tasks, the spaced-repetition stores
   and the attendance timetable. The Notification Center flattens them into a
   "what needs me" list and the Study Horizon turns them into a 14-day load
   estimate, but nothing answers the ordinary question "what is on the 14th?"
   or shows a month at a glance, and nothing lets a student put the events that
   exist only in their head (a class test, a viva, a team stand-up) next to the
   ones the app already knows about.

   This module is a calendar VIEW over records that already exist, plus one new
   store for events the user adds by hand.

   What it never does
   ------------------
     * re-reads a feature store: automatic events come from
       window.AriseNotifications.list(), the same aggregator the notification
       panel uses, asked for a wider look-ahead window (that option was added
       for this module). There is no second exam/hackathon/placement reader;
     * writes to any feature store — no exam, task, interview or revision card
       is created, edited or completed from here;
     * invents an event. An empty day is rendered as empty.

   What it owns
   ------------
     arise-academic-calendar-v1  (schemaVersion 1)
       { events: [{ id, title, note, date, startTime, endTime, category,
                    createdAt, updatedAt }],
         prefs:  { view, offset, monthOffset } }
     Manual events only. Automatic events are derived on every render.

   Public API (window.AriseCalendar)
   --------------------------------
   categories()               -> [{ id, label }]
   events({ now, from, to })  -> unified items, manual + automatic, by date
   byDay({ now, days })       -> { "YYYY-MM-DD": [items] }
   month({ now, offset })     -> { key, label, weeks: [[cell]], counts }
   week({ now, offset })      -> { start, end, days: [cell] }
   day({ now, key })          -> { key, items, total, hasExam }
   conflicts({ now, days })   -> { time: [...], clashes: [...] }
   workload({ now, days })    -> [{ key, items, load }]
   addEvent(input)            -> { ok, id } | { ok: false, error }
   updateEvent(id, patch)     -> { ok } | { ok: false, error }
   removeEvent(id)            -> boolean
   setPrefs(patch)            -> void
   mount() / unmount() / refresh()
   storageKey
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseCalendar) return;

  var STORE_KEY = "arise-academic-calendar-v1";
  var SCHEMA_VERSION = 1;
  var DAY_MS = 86400000;
  var MAX_EVENTS = 400;
  var MAX_TITLE = 80;
  var MAX_NOTE = 240;
  // Automatic events are asked for a wider horizon than the notification panel
  // shows, so a month view reaches the end of next month.
  var AUTO_WINDOW = { exam: 90, hackathon: 90, placement: 60, task: 60, revision: 7 };
  var AUTO_WITHIN_DAYS = 90;
  var WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var WEEKDAY_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTH_LABELS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December"
  ];

  var CATEGORIES = [
    { id: "class", label: "Class / lab" },
    { id: "deadline", label: "Deadline" },
    { id: "exam", label: "Exam / test" },
    { id: "project", label: "Project" },
    { id: "hackathon", label: "Hackathon" },
    { id: "placement", label: "Placement" },
    { id: "revision", label: "Revision" },
    { id: "personal", label: "Personal" }
  ];
  var CATEGORY_IDS = {};
  CATEGORIES.forEach(function (entry) {
    CATEGORY_IDS[entry.id] = entry.label;
  });
  // Where an automatic notification kind belongs on the calendar.
  var KIND_CATEGORY = {
    Exam: "exam",
    Interview: "placement",
    Deadline: "hackathon",
    Task: "deadline",
    Revision: "revision"
  };

  var utils = window.__ARISE_WIDGET_UTILS__ || {};

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function pad(value) {
    return (value < 10 ? "0" : "") + value;
  }

  // Local calendar day, never UTC: an event added at 00:30 IST is still today.
  // Prefer the canonical local day key from src/widget-shared-utils.js; the
  // inline version only covers the window before that chunk has executed.
  function dayKey(value) {
    var d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) return null;
    var shared = window.__ARISE_WIDGET_UTILS__;
    if (shared && typeof shared.dayKey === "function") {
      var key = shared.dayKey(d);
      if (key) return key;
    }
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function fromKey(key) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ""));
    if (!match) return null;
    var date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return isNaN(date.getTime()) ? null : date;
  }

  function addDays(date, delta) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
  }

  function isTime(value) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || ""));
  }

  function minutesOf(time) {
    if (!isTime(time)) return null;
    var parts = String(time).split(":");
    return Number(parts[0]) * 60 + Number(parts[1]);
  }

  function timeLabel(time) {
    if (!isTime(time)) return "";
    var parts = String(time).split(":");
    var hour = Number(parts[0]);
    var suffix = hour < 12 ? "am" : "pm";
    var shown = hour % 12 === 0 ? 12 : hour % 12;
    // ":00" is noise in a compact calendar row.
    return shown + (parts[1] === "00" ? "" : ":" + parts[1]) + suffix;
  }

  // Untimed events read last within a day: an all-day exam should not push a
  // 9am viva below it just because "" sorts before "09:00".
  function sortTime(entry) {
    return entry && entry.startTime ? entry.startTime : "99:99";
  }

  function list(value) {
    return Array.isArray(value) ? value : [];
  }

  /* --------------------------------------------------------------- store -- */

  function readStore() {
    var raw;
    if (typeof utils.safeGet === "function") raw = utils.safeGet(STORE_KEY, null);
    else {
      try {
        raw = JSON.parse(localStorage.getItem(STORE_KEY));
      } catch {
        raw = null;
      }
    }
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { events: [], prefs: {} };
    // A future schema version is preserved rather than silently rewritten.
    var version = Number(raw.__schemaVersion);
    var events = list(raw.events)
      .map(normalizeEvent)
      .filter(Boolean)
      .sort(function (a, b) {
        return a.date.localeCompare(b.date) || sortTime(a).localeCompare(sortTime(b));
      });
    var prefs = raw.prefs && typeof raw.prefs === "object" ? raw.prefs : {};
    return {
      events: events,
      prefs: {
        view: prefs.view === "day" || prefs.view === "month" ? prefs.view : "week",
        offset: Number.isFinite(Number(prefs.offset))
          ? Math.max(-24, Math.min(24, Number(prefs.offset)))
          : 0,
        monthOffset: Number.isFinite(Number(prefs.monthOffset))
          ? Math.max(-24, Math.min(24, Number(prefs.monthOffset)))
          : 0,
        selected: fromKey(prefs.selected) ? String(prefs.selected) : null
      },
      version: Number.isFinite(version) && version > 0 ? version : SCHEMA_VERSION
    };
  }

  function writeStore(store) {
    var payload = {
      __schemaVersion: Math.max(SCHEMA_VERSION, Number(store.version) || SCHEMA_VERSION),
      events: store.events,
      prefs: store.prefs
    };
    if (typeof utils.safeSet === "function") return utils.safeSet(STORE_KEY, payload);
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  function normalizeEvent(raw) {
    if (!raw || typeof raw !== "object") return null;
    var title = String(raw.title || "").trim();
    var date = dayKey(raw.date);
    if (!title || !date) return null;
    var start = isTime(raw.startTime) ? raw.startTime : "";
    var end = isTime(raw.endTime) ? raw.endTime : "";
    if (start && end && minutesOf(end) <= minutesOf(start)) end = "";
    var category = CATEGORY_IDS[raw.category] ? raw.category : "personal";
    return {
      id: String(raw.id || "cal_" + Math.random().toString(36).slice(2, 10)),
      title: title.slice(0, MAX_TITLE),
      note: String(raw.note || "")
        .trim()
        .slice(0, MAX_NOTE),
      date: date,
      startTime: start,
      endTime: end,
      category: category,
      createdAt: typeof raw.createdAt === "number" ? raw.createdAt : Date.now(),
      updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : Date.now()
    };
  }

  /* -------------------------------------------------------- auto events -- */

  // Automatic items are read from the notification aggregator. Its `days` field
  // is used rather than the raw timestamp: the aggregator already decided which
  // local day an item belongs to, and re-deriving it from a UTC stamp would
  // move evening deadlines to the previous day.
  function autoEvents(options) {
    var opts = options || {};
    var now = opts.now instanceof Date ? opts.now : new Date(opts.now || Date.now());
    var source = window.AriseNotifications;
    if (!source || typeof source.list !== "function") return [];
    var items;
    try {
      items = source.list({
        now: now.getTime(),
        withinDays: AUTO_WITHIN_DAYS,
        windows: AUTO_WINDOW
      });
    } catch {
      return [];
    }
    return list(items)
      .map(function (entry) {
        if (!entry || !entry.title) return null;
        var date = null;
        if (Number.isFinite(Number(entry.days))) {
          date = dayKey(addDays(now, Number(entry.days)));
        } else if (entry.due) {
          date = dayKey(new Date(entry.due));
        }
        if (!date) return null;
        return {
          id: "auto:" + entry.id,
          title: String(entry.title),
          detail: String(entry.detail || ""),
          date: date,
          startTime: "",
          endTime: "",
          category: KIND_CATEGORY[entry.kind] || "deadline",
          origin: "auto",
          kind: String(entry.kind || "Event"),
          route: entry.route || null,
          source: String(entry.source || "Saved record"),
          tone: String(entry.tone || "later")
        };
      })
      .filter(Boolean);
  }

  function manualEvents(options) {
    var opts = options || {};
    var from = opts.from ? dayKey(from) : null;
    var to = opts.to ? dayKey(opts.to) : null;
    return readStore()
      .events.filter(function (event) {
        if (from && event.date < from) return false;
        if (to && event.date > to) return false;
        return true;
      })
      .map(function (event) {
        return {
          id: "manual:" + event.id,
          rawId: event.id,
          title: event.title,
          detail: event.note,
          date: event.date,
          startTime: event.startTime,
          endTime: event.endTime,
          category: event.category,
          origin: "manual",
          kind: CATEGORY_IDS[event.category],
          route: null,
          source: "Added by you",
          tone: "manual"
        };
      });
  }

  function events(options) {
    var opts = options || {};
    var now = opts.now instanceof Date ? opts.now : new Date(opts.now || Date.now());
    var from = opts.from ? dayKey(opts.from) : null;
    var to = opts.to ? dayKey(opts.to) : null;
    var all = autoEvents({ now: now }).concat(manualEvents({ now: now }));
    return all
      .filter(function (entry) {
        if (from && entry.date < from) return false;
        if (to && entry.date > to) return false;
        return true;
      })
      .sort(function (a, b) {
        return (
          a.date.localeCompare(b.date) ||
          sortTime(a).localeCompare(sortTime(b)) ||
          a.title.localeCompare(b.title)
        );
      });
  }

  function byDay(options) {
    var opts = options || {};
    var now = opts.now instanceof Date ? opts.now : new Date(opts.now || Date.now());
    var days = Math.max(1, Math.min(120, Number(opts.days) || 45));
    var map = {};
    events({ now: now, from: now, to: addDays(now, days - 1) }).forEach(function (entry) {
      (map[entry.date] = map[entry.date] || []).push(entry);
    });
    return map;
  }

  /* ------------------------------------------------------------- views -- */

  function dayCell(date, items) {
    var key = dayKey(date);
    var count = items ? items.length : 0;
    var hasExam =
      !!items &&
      items.some(function (entry) {
        return entry.category === "exam";
      });
    var hasPlacement =
      !!items &&
      items.some(function (entry) {
        return entry.category === "placement";
      });
    return {
      key: key,
      number: date.getDate(),
      weekday: date.getDay(),
      count: count,
      hasExam: hasExam,
      hasPlacement: hasPlacement,
      load: loadFor(count, hasExam, hasPlacement),
      items: items || []
    };
  }

  function loadFor(count, hasExam, hasPlacement) {
    if (!count) return "none";
    if (hasExam && count >= 3) return "overloaded";
    if (count >= 5 || (hasExam && hasPlacement)) return "overloaded";
    if (count >= 3 || hasExam) return "heavy";
    return "light";
  }

  function month(options) {
    var opts = options || {};
    var now = opts.now instanceof Date ? opts.now : new Date(opts.now || Date.now());
    var offset = Number(opts.offset) || 0;
    var anchor = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    var year = anchor.getFullYear();
    var monthIndex = anchor.getMonth();
    var first = new Date(year, monthIndex, 1);
    var totalDays = new Date(year, monthIndex + 1, 0).getDate();
    var map = byDay({
      now: now,
      days: Math.max(1, Math.round((first - now) / DAY_MS) + totalDays + 14)
    });
    var weeks = [];
    var cursor = addDays(first, -first.getDay());
    for (var w = 0; w < 6; w++) {
      var row = [];
      for (var d = 0; d < 7; d++) {
        var key = dayKey(cursor);
        var cell = dayCell(cursor, map[key] || []);
        cell.inMonth = cursor.getMonth() === monthIndex;
        cell.isToday = key === dayKey(now);
        row.push(cell);
        cursor = addDays(cursor, 1);
      }
      weeks.push(row);
    }
    return {
      key: year + "-" + pad(monthIndex + 1),
      label: MONTH_LABELS[monthIndex] + " " + year,
      weeks: weeks,
      counts: {
        events: weeks.reduce(function (sum, row) {
          return (
            sum +
            row.reduce(function (inner, cell) {
              return inner + (cell.inMonth ? cell.count : 0);
            }, 0)
          );
        }, 0),
        examDays: weeks.reduce(function (sum, row) {
          return (
            sum +
            row.filter(function (cell) {
              return cell.inMonth && cell.hasExam;
            }).length
          );
        }, 0)
      }
    };
  }

  function week(options) {
    var opts = options || {};
    var now = opts.now instanceof Date ? opts.now : new Date(opts.now || Date.now());
    var offset = Number(opts.offset) || 0;
    var anchor = addDays(now, offset * 7);
    var start = addDays(anchor, -anchor.getDay());
    var map = byDay({
      now: now,
      days: Math.max(1, Math.round((addDays(start, 7) - now) / DAY_MS) + 1)
    });
    var days = [];
    for (var i = 0; i < 7; i++) {
      var date = addDays(start, i);
      var key = dayKey(date);
      var cell = dayCell(date, map[key] || []);
      cell.isToday = key === dayKey(now);
      days.push(cell);
    }
    return {
      start: dayKey(start),
      end: dayKey(addDays(start, 6)),
      label:
        start.getDate() +
        " " +
        MONTH_LABELS[start.getMonth()].slice(0, 3) +
        " – " +
        addDays(start, 6).getDate() +
        " " +
        MONTH_LABELS[addDays(start, 6).getMonth()].slice(0, 3),
      days: days,
      counts: {
        events: days.reduce(function (sum, cell) {
          return sum + cell.count;
        }, 0)
      }
    };
  }

  function day(options) {
    var opts = options || {};
    var now = opts.now instanceof Date ? opts.now : new Date(opts.now || Date.now());
    var key = fromKey(opts.key) ? String(opts.key) : dayKey(now);
    var items = events({ now: now, from: key, to: key });
    return {
      key: key,
      label: longDateLabel(key),
      items: items,
      total: items.length,
      hasExam: items.some(function (entry) {
        return entry.category === "exam";
      })
    };
  }

  function longDateLabel(key) {
    var date = fromKey(key);
    if (!date) return key;
    return (
      WEEKDAY_FULL[date.getDay()] +
      ", " +
      date.getDate() +
      " " +
      MONTH_LABELS[date.getMonth()] +
      " " +
      date.getFullYear()
    );
  }

  /* --------------------------------------------------------- conflicts -- */

  // Two kinds of problem, kept apart on purpose:
  //   time    — two events the user timed themselves, overlapping on the clock.
  //             Only manual events can be timed, so only they can truly clash.
  //   clashes — a whole-day collision between records the app already knows
  //             about (an exam and an interview on the same date).
  function conflicts(options) {
    var opts = options || {};
    var now = opts.now instanceof Date ? opts.now : new Date(opts.now || Date.now());
    var days = Math.max(1, Math.min(120, Number(opts.days) || 60));
    var map = byDay({ now: now, days: days });
    var time = [];
    var clashes = [];
    Object.keys(map)
      .sort()
      .forEach(function (key) {
        var items = map[key];
        var timed = items.filter(function (entry) {
          return entry.startTime && entry.endTime;
        });
        for (var i = 0; i < timed.length; i++) {
          for (var j = i + 1; j < timed.length; j++) {
            var a = timed[i];
            var b = timed[j];
            if (
              minutesOf(a.startTime) < minutesOf(b.endTime) &&
              minutesOf(b.startTime) < minutesOf(a.endTime)
            ) {
              time.push({
                date: key,
                first: a.title,
                second: b.title,
                window: timeLabel(a.startTime) + "–" + timeLabel(a.endTime)
              });
            }
          }
        }
        var exam = items.some(function (entry) {
          return entry.category === "exam";
        });
        var other = items.filter(function (entry) {
          return entry.category === "placement" || entry.category === "hackathon";
        });
        if (exam && other.length) {
          clashes.push({
            date: key,
            labels: items
              .filter(function (entry) {
                return (
                  entry.category === "exam" ||
                  entry.category === "placement" ||
                  entry.category === "hackathon"
                );
              })
              .map(function (entry) {
                return entry.title;
              })
          });
        }
      });
    return { time: time, clashes: clashes };
  }

  function workload(options) {
    var opts = options || {};
    var now = opts.now instanceof Date ? opts.now : new Date(opts.now || Date.now());
    var days = Math.max(1, Math.min(90, Number(opts.days) || 14));
    var map = byDay({ now: now, days: days });
    var out = [];
    for (var i = 0; i < days; i++) {
      var date = addDays(now, i);
      var key = dayKey(date);
      var items = map[key] || [];
      var cell = dayCell(date, items);
      out.push({ key: key, items: items.length, load: cell.load, hasExam: cell.hasExam });
    }
    return out;
  }

  /* -------------------------------------------------------- mutations -- */

  function addEvent(input) {
    var draft = normalizeEvent(input);
    if (!draft) return { ok: false, error: "Give the event a title and a valid date." };
    var store = readStore();
    if (store.events.length >= MAX_EVENTS) {
      return {
        ok: false,
        error: "Calendar limit reached (" + MAX_EVENTS + " events). Delete one first."
      };
    }
    if (
      store.events.some(function (event) {
        return event.date === draft.date && event.title.toLowerCase() === draft.title.toLowerCase();
      })
    ) {
      return { ok: false, error: "That event is already on " + draft.date + "." };
    }
    draft.id = "cal_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
    store.events.push(draft);
    store.prefs.selected = draft.date;
    if (!writeStore(store)) return { ok: false, error: "Could not save the event." };
    refresh();
    return { ok: true, id: draft.id };
  }

  function updateEvent(id, patch) {
    if (!id) return { ok: false, error: "Missing event id." };
    var store = readStore();
    var index = -1;
    for (var i = 0; i < store.events.length; i++) {
      if (store.events[i].id === String(id)) index = i;
    }
    if (index < 0) return { ok: false, error: "That event no longer exists." };
    var merged = {};
    Object.keys(store.events[index]).forEach(function (key) {
      merged[key] = store.events[index][key];
    });
    Object.keys(patch || {}).forEach(function (key) {
      merged[key] = patch[key];
    });
    var next = normalizeEvent(merged);
    if (!next) return { ok: false, error: "Give the event a title and a valid date." };
    next.id = store.events[index].id;
    next.createdAt = store.events[index].createdAt;
    next.updatedAt = Date.now();
    store.events[index] = next;
    if (!writeStore(store)) return { ok: false, error: "Could not save the event." };
    refresh();
    return { ok: true, id: next.id };
  }

  function removeEvent(id) {
    if (!id) return false;
    var store = readStore();
    var kept = store.events.filter(function (event) {
      return event.id !== String(id);
    });
    if (kept.length === store.events.length) return false;
    store.events = kept;
    if (!writeStore(store)) return false;
    refresh();
    return true;
  }

  function setPrefs(patch) {
    var store = readStore();
    Object.keys(patch || {}).forEach(function (key) {
      store.prefs[key] = patch[key];
    });
    writeStore(store);
  }

  /* ------------------------------------------------------------------- UI -- */

  var mounted = null;
  var lastHtml = "";
  var formOpen = false;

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

  function state() {
    var store = readStore();
    return store.prefs;
  }

  function categoryLabel(id) {
    return CATEGORY_IDS[id] || "Personal";
  }

  function itemHtml(entry) {
    var when = entry.startTime
      ? '<span class="cal-time">' +
        esc(timeLabel(entry.startTime)) +
        (entry.endTime ? "–" + esc(timeLabel(entry.endTime)) : "") +
        "</span>"
      : "";
    var remove =
      entry.origin === "manual"
        ? '<button type="button" class="cal-remove" data-cal-action="remove" data-cal-id="' +
          esc(entry.rawId) +
          '" aria-label="Remove ' +
          esc(entry.title) +
          ' from the calendar">Remove</button>'
        : '<span class="cal-origin" title="From ' + esc(entry.source) + '">Auto</span>';
    return (
      '<li class="cal-item" data-cat="' +
      esc(entry.category) +
      '" data-origin="' +
      esc(entry.origin) +
      '">' +
      '<span class="cal-dot" aria-hidden="true"></span>' +
      '<span class="cal-item-main">' +
      '<span class="cal-item-title">' +
      esc(entry.title) +
      "</span>" +
      (entry.detail ? '<span class="cal-item-detail">' + esc(entry.detail) + "</span>" : "") +
      '<span class="cal-item-meta">' +
      esc(categoryLabel(entry.category)) +
      " · " +
      esc(entry.source) +
      "</span></span>" +
      when +
      remove +
      "</li>"
    );
  }

  function monthHtml(view, prefs, now) {
    var grid = month({ now: now, offset: prefs.monthOffset });
    var head = WEEKDAY_LABELS.map(function (label) {
      return (
        '<span class="cal-wd">' +
        label.slice(0, 1) +
        '<span class="cal-sr">' +
        label +
        "</span></span>"
      );
    }).join("");
    var cells = grid.weeks
      .map(function (row) {
        return row
          .map(function (cell) {
            return (
              '<button type="button" class="cal-cell" data-cal-action="pick" data-cal-key="' +
              cell.key +
              '" data-in-month="' +
              (cell.inMonth ? "true" : "false") +
              '" data-load="' +
              cell.load +
              '" aria-pressed="' +
              (prefs.selected === cell.key ? "true" : "false") +
              '" aria-label="' +
              longDateLabel(cell.key) +
              ", " +
              cell.count +
              " event" +
              (cell.count === 1 ? "" : "s") +
              '">' +
              '<span class="cal-cell-num">' +
              cell.number +
              "</span>" +
              (cell.count
                ? '<span class="cal-cell-count" aria-hidden="true">' +
                  Math.min(9, cell.count) +
                  "</span>"
                : "") +
              "</button>"
            );
          })
          .join("");
      })
      .map(function (rowHtml) {
        return '<div class="cal-row">' + rowHtml + "</div>";
      })
      .join("");
    var selected = prefs.selected || dayKey(now);
    var selectedDay = day({ now: now, key: selected });
    return (
      '<div class="cal-month-head">' +
      '<button type="button" class="cal-nav-btn" data-cal-action="month" data-cal-delta="-1" aria-label="Previous month">&larr;</button>' +
      '<span class="cal-month-label" aria-live="polite">' +
      esc(grid.label) +
      "</span>" +
      '<button type="button" class="cal-nav-btn" data-cal-action="month" data-cal-delta="1" aria-label="Next month">&rarr;</button>' +
      "</div>" +
      '<div class="cal-grid" role="group" aria-label="' +
      esc(grid.label) +
      " calendar, " +
      grid.counts.events +
      ' events">' +
      '<div class="cal-row cal-head">' +
      head +
      "</div>" +
      cells +
      "</div>" +
      '<div class="cal-day-detail">' +
      '<h3 class="cal-day-title">' +
      esc(selectedDay.label) +
      "</h3>" +
      (selectedDay.items.length
        ? '<ul class="cal-list">' + selectedDay.items.map(itemHtml).join("") + "</ul>"
        : '<p class="cal-empty">Nothing on this day.</p>') +
      "</div>"
    );
  }

  function weekHtml(prefs, now) {
    var grid = week({ now: now, offset: prefs.offset });
    return (
      '<div class="cal-month-head">' +
      '<button type="button" class="cal-nav-btn" data-cal-action="week" data-cal-delta="-1" aria-label="Previous week">&larr;</button>' +
      '<span class="cal-month-label" aria-live="polite">' +
      esc(grid.label) +
      "</span>" +
      '<button type="button" class="cal-nav-btn" data-cal-action="week" data-cal-delta="1" aria-label="Next week">&rarr;</button>' +
      "</div>" +
      '<div class="cal-week">' +
      grid.days
        .map(function (cell) {
          return (
            '<div class="cal-week-col" data-load="' +
            cell.load +
            '" data-today="' +
            (cell.isToday ? "true" : "false") +
            '">' +
            '<button type="button" class="cal-week-head" data-cal-action="pick" data-cal-key="' +
            cell.key +
            '">' +
            WEEKDAY_LABELS[cell.weekday].slice(0, 1) +
            " " +
            cell.number +
            "</button>" +
            (cell.count
              ? '<ul class="cal-list cal-list-tight">' +
                cell.items.slice(0, 4).map(itemHtml).join("") +
                "</ul>" +
                (cell.items.length > 4
                  ? '<p class="cal-more">+' + (cell.items.length - 4) + " more</p>"
                  : "")
              : '<p class="cal-empty cal-empty-tight">Clear</p>') +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function dayHtml(prefs, now) {
    var selected = day({ now: now, key: prefs.selected || dayKey(now) });
    var cursor = fromKey(selected.key) || now;
    return (
      '<div class="cal-month-head">' +
      '<button type="button" class="cal-nav-btn" data-cal-action="day" data-cal-delta="-1" aria-label="Previous day">&larr;</button>' +
      '<span class="cal-month-label" aria-live="polite">' +
      esc(selected.label) +
      "</span>" +
      '<button type="button" class="cal-nav-btn" data-cal-action="day" data-cal-delta="1" aria-label="Next day">&rarr;</button>' +
      "</div>" +
      (selected.items.length
        ? '<ul class="cal-list">' + selected.items.map(itemHtml).join("") + "</ul>"
        : '<p class="cal-empty">Nothing scheduled on ' + esc(selected.label) + ".</p>") +
      '<p class="cal-hint">Step to ' +
      esc(longDateLabel(dayKey(addDays(cursor, 1)))) +
      " with the next-day button.</p>"
    );
  }

  function conflictsHtml(now) {
    var found = conflicts({ now: now, days: 60 });
    if (!found.time.length && !found.clashes.length) return "";
    var rows = found.time
      .map(function (clash) {
        return (
          '<li class="cal-conflict">' +
          esc(longDateLabel(clash.date)) +
          ": " +
          esc(clash.first) +
          " overlaps " +
          esc(clash.second) +
          " (" +
          esc(clash.window) +
          ")</li>"
        );
      })
      .concat(
        found.clashes.map(function (clash) {
          return (
            '<li class="cal-conflict cal-conflict-day">' +
            esc(longDateLabel(clash.date)) +
            ": " +
            esc(clash.labels.join(" and ")) +
            " land on the same day</li>"
          );
        })
      );
    return (
      '<div class="cal-conflicts" role="note">' +
      '<h3 class="cal-subtitle">Conflicts</h3>' +
      '<ul class="cal-conflict-list">' +
      rows.slice(0, 6).join("") +
      "</ul></div>"
    );
  }

  function formHtml(prefs) {
    var defaultDate = prefs.selected || dayKey(new Date());
    return (
      '<div class="cal-form-wrap" data-open="' +
      (formOpen ? "true" : "false") +
      '">' +
      '<button type="button" class="cal-btn cal-btn-primary" data-cal-action="toggle-form" aria-expanded="' +
      (formOpen ? "true" : "false") +
      '" aria-controls="cal-form">' +
      (formOpen ? "Hide the add-event form" : "Add an event") +
      "</button>" +
      '<form class="cal-form" id="cal-form" data-hidden="' +
      (formOpen ? "false" : "true") +
      '">' +
      '<label class="cal-field"><span class="cal-label">Title</span>' +
      '<input class="cal-input" name="title" maxlength="' +
      MAX_TITLE +
      '" required autocomplete="off" placeholder="Viva, class test, stand-up" /></label>' +
      '<label class="cal-field"><span class="cal-label">Date</span>' +
      '<input class="cal-input" name="date" type="date" value="' +
      esc(defaultDate) +
      '" required /></label>' +
      '<label class="cal-field"><span class="cal-label">Starts</span>' +
      '<input class="cal-input" name="startTime" type="time" /></label>' +
      '<label class="cal-field"><span class="cal-label">Ends</span>' +
      '<input class="cal-input" name="endTime" type="time" /></label>' +
      '<label class="cal-field"><span class="cal-label">Category</span>' +
      '<select class="cal-input" name="category">' +
      CATEGORIES.map(function (entry) {
        return '<option value="' + entry.id + '">' + esc(entry.label) + "</option>";
      }).join("") +
      "</select></label>" +
      '<label class="cal-field cal-field-wide"><span class="cal-label">Note</span>' +
      '<input class="cal-input" name="note" maxlength="' +
      MAX_NOTE +
      '" autocomplete="off" /></label>' +
      '<p class="cal-form-status" role="status" aria-live="polite"></p>' +
      '<div class="cal-form-actions">' +
      '<button type="submit" class="cal-btn cal-btn-primary">Save event</button>' +
      '<button type="button" class="cal-btn" data-cal-action="toggle-form">Cancel</button>' +
      "</div></form></div>"
    );
  }

  function cardHtml(options) {
    var opts = options || {};
    var now = opts.now instanceof Date ? opts.now : new Date(opts.now || Date.now());
    var prefs = state();
    var view = prefs.view === "month" || prefs.view === "day" ? prefs.view : "week";
    var body =
      view === "month"
        ? monthHtml(view, prefs, now)
        : view === "day"
          ? dayHtml(prefs, now)
          : weekHtml(prefs, now);
    var load = workload({ now: now, days: 14 });
    var busy = load.filter(function (row) {
      return row.load === "overloaded";
    }).length;
    var summary = busy
      ? busy + " of the next 14 days are overloaded — an exam plus other commitments."
      : "No overloaded days in the next two weeks.";
    return (
      '<div class="cal-head">' +
      '<div><h2 class="cal-title" id="cal-title">Academic calendar</h2>' +
      '<p class="cal-sub">' +
      esc(summary) +
      "</p></div>" +
      '<div class="cal-tabs" role="tablist" aria-label="Calendar view">' +
      ["day", "week", "month"]
        .map(function (name) {
          return (
            '<button type="button" role="tab" class="cal-tab" data-cal-action="view" data-cal-view="' +
            name +
            '" aria-selected="' +
            (view === name ? "true" : "false") +
            '">' +
            name.charAt(0).toUpperCase() +
            name.slice(1) +
            "</button>"
          );
        })
        .join("") +
      "</div></div>" +
      body +
      conflictsHtml(now) +
      formHtml(prefs) +
      '<p class="cal-foot">Exams, hackathon deadlines, interviews, dated tasks and due revision cards come from your own records and are read-only here. Anything you add is yours and stays in this calendar.</p>'
    );
  }

  function render(options) {
    if (!mounted) return;
    var body = mounted.querySelector(".cal-body");
    if (!body) return;
    var html = cardHtml(options);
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
      mounted.id = "cal-card";
      mounted.className = "glass-card rounded-2xl p-5 cal-card";
      mounted.setAttribute("aria-labelledby", "cal-title");
      mounted.setAttribute("data-arise-bus-idle", "1");
      mounted.innerHTML = '<div class="cal-body"></div>';
      mounted.addEventListener("click", onClick);
      mounted.addEventListener("submit", onSubmit);
      mounted.addEventListener("keydown", onKeydown);
      lastHtml = "";
    }
    if (mounted.parentElement !== host) {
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
  }

  function refresh(options) {
    render(options);
  }

  /* ------------------------------------------------------------ events -- */

  function announce(message) {
    if (window.AriseLoading && typeof window.AriseLoading.announce === "function") {
      window.AriseLoading.announce(message);
      return;
    }
    var status = mounted && mounted.querySelector(".cal-form-status");
    if (status) status.textContent = message;
  }

  function navigate(route) {
    var labels = {
      "exam-tracker": "Exam Tracker",
      "hackathon-tracker": "Hackathon Tracker",
      "placement-tracker": "Placement Tracker",
      learning: "Learning",
      dsa: "DSA Tracker",
      dev: "Development"
    };
    var label = labels[route];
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
      event.target && event.target.closest ? event.target.closest("[data-cal-action]") : null;
    if (!control) return;
    var action = control.getAttribute("data-cal-action");
    var prefs = state();
    if (action === "view") {
      setPrefs({ view: control.getAttribute("data-cal-view") });
      return void refresh();
    }
    if (action === "toggle-form") {
      formOpen = !formOpen;
      refresh();
      var input = mounted && mounted.querySelector('.cal-form input[name="title"]');
      if (formOpen && input) input.focus();
      return;
    }
    if (action === "month" || action === "week") {
      var delta = Number(control.getAttribute("data-cal-delta")) || 0;
      if (action === "month") setPrefs({ monthOffset: (Number(prefs.monthOffset) || 0) + delta });
      else setPrefs({ offset: (Number(prefs.offset) || 0) + delta });
      return void refresh();
    }
    if (action === "day") {
      var step = Number(control.getAttribute("data-cal-delta")) || 0;
      var base = fromKey(prefs.selected) || new Date();
      setPrefs({ selected: dayKey(addDays(base, step)) });
      return void refresh();
    }
    if (action === "pick") {
      setPrefs({ selected: control.getAttribute("data-cal-key") });
      if (prefs.view === "week") setPrefs({ view: "day" });
      return void refresh();
    }
    if (action === "remove") {
      var removed = removeEvent(control.getAttribute("data-cal-id"));
      announce(removed ? "Event removed from the calendar." : "That event was already gone.");
      return;
    }
    if (action === "open") {
      navigate(control.getAttribute("data-cal-route"));
    }
  }

  function onSubmit(event) {
    event.preventDefault();
    var form = event.target;
    if (!form || form.id !== "cal-form") return;
    var data = new FormData(form);
    var result = addEvent({
      title: data.get("title"),
      date: data.get("date"),
      startTime: data.get("startTime") || "",
      endTime: data.get("endTime") || "",
      category: data.get("category"),
      note: data.get("note") || ""
    });
    if (!result.ok) {
      announce(result.error);
      return;
    }
    formOpen = false;
    refresh();
    announce("Added to " + result.date + ".");
  }

  // Arrow keys move inside the month grid; Tab still reaches every cell.
  function onKeydown(event) {
    var cell = event.target && event.target.closest ? event.target.closest(".cal-cell") : null;
    if (!cell) return;
    var steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    var delta = steps[event.key];
    if (!delta) return;
    event.preventDefault();
    var key = fromKey(cell.getAttribute("data-cal-key"));
    if (!key) return;
    var next = mounted.querySelector(
      '.cal-cell[data-cal-key="' + dayKey(addDays(key, delta)) + '"]'
    );
    if (next) next.focus();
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
    // Another tab (or the sync engine) changing the calendar re-renders it.
    if (window.__ARISE_STORAGE_WATCH_BUS__ && window.__ARISE_STORAGE_WATCH_BUS__.watch) {
      try {
        window.__ARISE_STORAGE_WATCH_BUS__.watch(STORE_KEY, schedule);
      } catch {}
    }
  }

  window.AriseCalendar = {
    storageKey: STORE_KEY,
    categories: function () {
      return CATEGORIES.slice();
    },
    events: events,
    byDay: byDay,
    month: month,
    week: week,
    day: day,
    conflicts: conflicts,
    workload: workload,
    addEvent: addEvent,
    updateEvent: updateEvent,
    removeEvent: removeEvent,
    setPrefs: setPrefs,
    mount: mount,
    unmount: unmount,
    refresh: refresh
  };

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
