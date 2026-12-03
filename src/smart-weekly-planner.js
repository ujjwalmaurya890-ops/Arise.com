/* ==========================================================================
   Smart Weekly Planner (src/smart-weekly-planner.js)
   --------------------------------------------------------------------------
   The Study Horizon already knows which days are overloaded and why; the
   Academic Calendar already owns real events and their clock times. What was
   missing was the next step: turn that evidence into a realistic week the
   student can accept.

   This module is deliberately a composer, not a second task manager:

     * exam/DSA load comes from window.AriseHorizon.days();
     * due revision and other dated work comes through AriseCalendar.events(),
       which itself reads the notification aggregator — no private copy of
       exam, task, placement, hackathon or revision stores lives here;
     * timed calendar events are busy intervals, so a generated session never
       double-books a class, viva or meeting;
     * generation writes nothing. Only accept() writes, and only through
       AriseCalendar.addEvent(). Clearing removes only the events the planner
       created, never a user-authored event.

   Own store: arise-smart-planner-v1 (schemaVersion 1)
     settings: { availability: {0..6 minutes}, sessionMinutes, startTime }
     plans:    accepted plans keyed by their start day, including the calendar
               event ids and a restorable snapshot of those events.

   Public API (window.ArisePlanner)
   --------------------------------
   settings()                 -> availability + scheduling preferences
   saveSettings(patch)        -> { ok, settings } | { ok: false, error }
   generate({ now, days })    -> draft plan; no storage/calendar writes
   accept(plan)               -> { ok, plan } | { ok: false, error }
   current({ now })           -> accepted plan covering today, or null
   clear({ now })             -> { ok, removed }
   toggleSession(id, done)    -> { ok }
   mount() / unmount() / refresh()
   storageKey
   ========================================================================== */
(function () {
  "use strict";
  if (window.ArisePlanner) return;

  var STORE_KEY = "arise-smart-planner-v1";
  var SCHEMA_VERSION = 1;
  var DAY_MS = 86400000;
  var DEFAULT_CAPACITY = 90;
  var DEFAULT_SESSION = 45;
  var SESSION_CHOICES = [25, 45, 60, 90];
  var DAY_START = 7 * 60;
  var DAY_END = 22 * 60;
  var BREAK_MINUTES = 10;
  var SLOT_STEP = 15;
  var MAX_SESSIONS_PER_DAY = 6;
  var MAX_PLANS = 6;
  var WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  var utils = window.__ARISE_WIDGET_UTILS__ || {};

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function pad(value) {
    return (value < 10 ? "0" : "") + value;
  }

  function dayKey(value) {
    var d = value instanceof Date ? value : new Date(value == null ? Date.now() : value);
    if (isNaN(d.getTime())) return "";
    if (utils && typeof utils.dayKey === "function") {
      var shared = utils.dayKey(d);
      if (shared) return shared;
    }
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  // Stored calendar days are date-only strings. Parsing one with `new Date()`
  // would treat it as UTC and can move it to the previous local day in the
  // Americas, so accept an already-valid key verbatim and use the local-date
  // parser for everything else.
  function storedDay(value) {
    if (fromKey(value)) return String(value);
    return dayKey(value);
  }

  function fromKey(key) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ""));
    if (!match) return null;
    var date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    if (
      isNaN(date.getTime()) ||
      date.getFullYear() !== Number(match[1]) ||
      date.getMonth() !== Number(match[2]) - 1 ||
      date.getDate() !== Number(match[3])
    ) {
      return null;
    }
    return date;
  }

  function addDays(date, amount) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
  }

  function list(value) {
    return Array.isArray(value) ? value : [];
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function isTime(value) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || ""));
  }

  function minutesOf(time) {
    if (!isTime(time)) return null;
    var parts = String(time).split(":");
    return Number(parts[0]) * 60 + Number(parts[1]);
  }

  function timeOf(minutes) {
    var value = Math.max(0, Math.min(23 * 60 + 59, Math.round(minutes)));
    return pad(Math.floor(value / 60)) + ":" + pad(value % 60);
  }

  function dayLabel(key) {
    var date = fromKey(key);
    if (!date) return key;
    return WEEKDAYS[date.getDay()] + " " + date.getDate() + " " + MONTHS[date.getMonth()];
  }

  function slug(value) {
    return (
      String(value || "session")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 24) || "session"
    );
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
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { settings: null, plans: {} };
    }
    return {
      settings: raw.settings && typeof raw.settings === "object" ? raw.settings : null,
      plans:
        raw.plans && typeof raw.plans === "object" && !Array.isArray(raw.plans) ? raw.plans : {}
    };
  }

  function writeStore(store) {
    var payload = {
      __schemaVersion: SCHEMA_VERSION,
      settings: store.settings || null,
      plans: store.plans || {}
    };
    if (typeof utils.safeSet === "function") return utils.safeSet(STORE_KEY, payload);
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  function inferredCapacity(now) {
    var horizon = window.AriseHorizon;
    if (horizon && typeof horizon.capacity === "function") {
      try {
        var result = horizon.capacity({ now: now });
        var minutes = Number(result && result.minutes);
        if (isFinite(minutes) && minutes >= 0) {
          return Math.max(0, Math.min(480, Math.round(minutes)));
        }
      } catch {}
    }
    return DEFAULT_CAPACITY;
  }

  function normalizeSettings(raw, now) {
    var source = raw && typeof raw === "object" ? raw : {};
    var availability = {};
    var inferred = inferredCapacity(now || new Date());
    for (var day = 0; day < 7; day++) {
      var value = source.availability ? Number(source.availability[day]) : NaN;
      availability[day] = isFinite(value)
        ? Math.max(0, Math.min(480, Math.round(value / 5) * 5))
        : inferred;
    }
    var session = Number(source.sessionMinutes);
    if (SESSION_CHOICES.indexOf(session) === -1) session = DEFAULT_SESSION;
    return {
      availability: availability,
      sessionMinutes: session,
      startTime: isTime(source.startTime) ? String(source.startTime) : "17:00",
      days: Math.max(1, Math.min(14, Number(source.days) || 7))
    };
  }

  function settings(options) {
    var now = (options && options.now) || new Date();
    return normalizeSettings(readStore().settings, now);
  }

  function saveSettings(patch) {
    var now = new Date();
    var current = settings({ now: now });
    var source = patch && typeof patch === "object" ? patch : {};
    var next = normalizeSettings(
      {
        availability:
          source.availability && typeof source.availability === "object"
            ? source.availability
            : current.availability,
        sessionMinutes:
          source.sessionMinutes == null ? current.sessionMinutes : source.sessionMinutes,
        startTime: source.startTime == null ? current.startTime : source.startTime,
        days: source.days == null ? current.days : source.days
      },
      now
    );
    var store = readStore();
    store.settings = next;
    if (!writeStore(store)) return { ok: false, error: "Could not save planner settings." };
    return { ok: true, settings: next };
  }

  /* ---------------------------------------------------- calendar adapters -- */

  function calendarEvents(now, from, to) {
    var calendar = window.AriseCalendar;
    if (!calendar || typeof calendar.events !== "function") return [];
    try {
      return list(
        calendar.events({
          now: now,
          from: fromKey(from) || from,
          to: fromKey(to) || to
        })
      );
    } catch {
      return [];
    }
  }

  function eventId(entry) {
    return String((entry && (entry.rawId || entry.id)) || "");
  }

  function extraDriversFor(entries, date) {
    var out = [];
    entries.forEach(function (entry) {
      if (!entry || entry.date !== date) return;
      var origin = entry.origin || "auto";
      var category = String(entry.category || "");
      // A timed manual event is already a work block; adding a second session
      // for the same thing would double-book the student's intention.
      if (origin === "manual" && entry.startTime) return;
      if (category === "exam" || category === "class" || category === "personal") return;
      var title = String(entry.title || "").trim();
      if (!title) return;
      var kind = "task";
      var minutes = 30;
      var note = "due on this day";
      if (category === "revision") {
        kind = "revision";
        minutes = 20;
        note = "spaced-repetition review due";
      } else if (category === "placement") {
        kind = "interview";
        minutes = 45;
        note = "interview preparation";
      } else if (category === "hackathon") {
        kind = "hackathon";
        minutes = 45;
        note = "hackathon deadline";
      } else if (category === "project") {
        kind = "project";
        minutes = 45;
        note = "project deadline";
      }
      out.push({
        kind: kind,
        title: title.slice(0, 90),
        minutes: minutes,
        note: note,
        source: origin === "manual" ? "Added by you" : entry.source || "Calendar"
      });
    });
    return out;
  }

  function driverTitle(driver) {
    if (driver.title) return String(driver.title);
    var label = String(driver.label || "Study session");
    var head = label.split(" · ")[0];
    if (driver.kind === "prep") return head + " prep";
    if (driver.kind === "revision") return head + " revision";
    if (driver.kind === "dsa") return "DSA practice";
    return label;
  }

  function categoryFor(kind) {
    if (kind === "interview") return "placement";
    if (kind === "hackathon") return "hackathon";
    if (kind === "project") return "project";
    if (kind === "task") return "deadline";
    return "revision";
  }

  function busyFor(entries, date, ignoredIds) {
    return entries
      .filter(function (entry) {
        return (
          entry &&
          entry.date === date &&
          entry.startTime &&
          entry.endTime &&
          ignoredIds.indexOf(eventId(entry)) === -1
        );
      })
      .map(function (entry) {
        return {
          start: minutesOf(entry.startTime),
          end: minutesOf(entry.endTime),
          title: String(entry.title || "Busy")
        };
      })
      .filter(function (block) {
        return block.start != null && block.end != null && block.end > block.start;
      });
  }

  function overlaps(start, end, block) {
    return start < block.end && end > block.start;
  }

  function firstFit(from, to, duration, busy) {
    var start = Math.ceil(from / SLOT_STEP) * SLOT_STEP;
    for (var cursor = start; cursor + duration <= to; cursor += SLOT_STEP) {
      var end = cursor + duration;
      var clash = busy.some(function (block) {
        return overlaps(cursor, end, block);
      });
      if (!clash) return { start: cursor, end: end };
    }
    return null;
  }

  function findSlot(duration, busy, earliest, preferred) {
    // Prefer the student's chosen start, then fall back to any free time in
    // the day. `earliest` keeps today's plan out of the past.
    var evening = firstFit(Math.max(earliest, preferred), DAY_END, duration, busy);
    if (evening) return evening;
    return firstFit(Math.max(DAY_START, earliest), Math.min(preferred, DAY_END), duration, busy);
  }

  /* ------------------------------------------------------------ generate -- */

  function fallbackRows(now, span, capacity) {
    var rows = [];
    for (var i = 0; i < span; i++) {
      var key = dayKey(addDays(now, i));
      rows.push({
        key: key,
        isToday: i === 0,
        capacity: capacity,
        minutesNeeded: 0,
        load: "free",
        drivers: []
      });
    }
    return rows;
  }

  function generate(options) {
    var opts = options || {};
    var now = opts.now instanceof Date ? opts.now : new Date(opts.now || Date.now());
    var config = settings({ now: now });
    var span = Math.max(1, Math.min(14, Number(opts.days) || config.days || 7));
    var startKey = dayKey(now);
    var endKey = dayKey(addDays(now, span - 1));
    var planId = "plan_" + startKey;
    var horizon = window.AriseHorizon;
    var rows;
    if (horizon && typeof horizon.days === "function") {
      try {
        rows = list(horizon.days({ now: now, days: span }));
      } catch {
        rows = [];
      }
    }
    if (!rows || !rows.length) rows = fallbackRows(now, span, inferredCapacity(now));

    var entries = calendarEvents(now, startKey, endKey);
    var existing = current({ now: now });
    var ignoredIds = existing
      ? list(existing.sessions)
          .map(function (session) {
            return String(session.calendarEventId || "");
          })
          .filter(Boolean)
      : [];
    var nowMinutes = now.getHours() * 60 + now.getMinutes();
    var allSessions = [];
    var days = [];

    rows.slice(0, span).forEach(function (row, index) {
      var date = fromKey(row.key) || addDays(now, index);
      var key = dayKey(date);
      var weekday = date.getDay();
      var available = config.availability[weekday];
      if (!isFinite(available)) available = Number(row.capacity) || 0;
      var busy = busyFor(entries, key, ignoredIds);
      var drivers = list(row.drivers)
        .filter(function (driver) {
          return driver && driver.kind !== "exam" && Number(driver.minutes) > 0;
        })
        .map(function (driver) {
          return {
            kind: String(driver.kind || "study"),
            title: driverTitle(driver),
            minutes: Math.max(5, Math.min(240, Math.round(Number(driver.minutes) || 0))),
            note: String(driver.note || "planned from your saved work"),
            source: "Study Horizon"
          };
        })
        .concat(extraDriversFor(entries, key));

      var sessions = [];
      var unscheduled = [];
      var plannedMinutes = 0;
      var sequence = 0;
      var isToday = key === startKey;

      drivers.forEach(function (driver) {
        var remaining = driver.minutes;
        while (remaining > 0) {
          var duration = Math.min(config.sessionMinutes, remaining);
          if (sessions.length >= MAX_SESSIONS_PER_DAY) {
            unscheduled.push({
              title: driver.title,
              minutes: remaining,
              reason: "daily session limit reached"
            });
            break;
          }
          if (plannedMinutes + duration > available) {
            unscheduled.push({
              title: driver.title,
              minutes: remaining,
              reason: "only " + Math.max(0, available - plannedMinutes) + "m still available"
            });
            break;
          }
          var earliest = isToday ? nowMinutes + SLOT_STEP : DAY_START;
          var preferred = minutesOf(config.startTime);
          var slot = findSlot(duration, busy, earliest, preferred);
          if (!slot) {
            unscheduled.push({
              title: driver.title,
              minutes: remaining,
              reason: "no free clock slot around your calendar"
            });
            break;
          }
          sequence += 1;
          var session = {
            id: "swp_" + key + "_" + sequence + "_" + slug(driver.title),
            date: key,
            title: driver.title,
            kind: driver.kind,
            minutes: duration,
            startTime: timeOf(slot.start),
            endTime: timeOf(slot.end),
            reason: driver.note + " · " + driver.source,
            source: driver.source,
            done: false,
            calendarEventId: null
          };
          sessions.push(session);
          allSessions.push(session);
          busy.push({ start: slot.start, end: slot.end + BREAK_MINUTES, title: session.title });
          plannedMinutes += duration;
          remaining -= duration;
        }
      });

      sessions.sort(function (a, b) {
        return a.startTime.localeCompare(b.startTime);
      });
      days.push({
        key: key,
        label: dayLabel(key),
        isToday: isToday,
        availableMinutes: available,
        plannedMinutes: plannedMinutes,
        load: row.load || "free",
        sessions: sessions,
        unscheduled: unscheduled
      });
    });

    return {
      id: planId,
      start: startKey,
      end: endKey,
      generatedAt: Date.now(),
      acceptedAt: null,
      days: days,
      sessions: allSessions,
      totals: {
        sessions: allSessions.length,
        minutes: allSessions.reduce(function (sum, session) {
          return sum + session.minutes;
        }, 0),
        unscheduledMinutes: days.reduce(function (sum, day) {
          return (
            sum +
            day.unscheduled.reduce(function (inner, item) {
              return inner + item.minutes;
            }, 0)
          );
        }, 0)
      }
    };
  }

  /* ------------------------------------------------------------- accepted -- */

  function normalizeAccepted(raw) {
    if (!raw || typeof raw !== "object") return null;
    var id = String(raw.id || "");
    var start = storedDay(raw.start);
    var end = storedDay(raw.end);
    if (!id || !fromKey(start) || !fromKey(end)) return null;
    var sessions = list(raw.sessions)
      .map(function (session) {
        if (!session || typeof session !== "object") return null;
        var date = storedDay(session.date);
        var startTime = isTime(session.startTime) ? session.startTime : "";
        var endTime = isTime(session.endTime) ? session.endTime : "";
        var mins = Number(session.minutes);
        if (!fromKey(date) || !startTime || !endTime || !isFinite(mins) || mins <= 0) return null;
        return {
          id: String(session.id || "swp_" + date + "_" + slug(session.title)),
          date: date,
          title: String(session.title || "Study session").slice(0, 100),
          kind: String(session.kind || "study"),
          minutes: Math.max(5, Math.min(240, Math.round(mins))),
          startTime: startTime,
          endTime: endTime,
          reason: String(session.reason || "").slice(0, 240),
          source: String(session.source || "Smart Weekly Planner").slice(0, 80),
          done: !!session.done,
          calendarEventId: session.calendarEventId ? String(session.calendarEventId) : null
        };
      })
      .filter(Boolean);
    return {
      id: id,
      start: start,
      end: end,
      generatedAt: Number(raw.generatedAt) || Date.now(),
      acceptedAt: Number(raw.acceptedAt) || Date.now(),
      sessions: sessions,
      days: list(raw.days),
      events: list(raw.events),
      totals: raw.totals && typeof raw.totals === "object" ? raw.totals : {}
    };
  }

  function current(options) {
    var now = (options && options.now) || new Date();
    var today = dayKey(now);
    var plans = readStore().plans;
    var matches = Object.keys(plans)
      .map(function (key) {
        return normalizeAccepted(plans[key]);
      })
      .filter(function (plan) {
        return plan && plan.start <= today && plan.end >= today;
      })
      .sort(function (a, b) {
        return b.acceptedAt - a.acceptedAt;
      });
    return matches.length ? clone(matches[0]) : null;
  }

  function snapshotFor(eventIds, now, start, end) {
    var wanted = eventIds.map(String);
    return calendarEvents(now, start, end)
      .filter(function (entry) {
        return entry.origin === "manual" && wanted.indexOf(eventId(entry)) !== -1;
      })
      .map(function (entry) {
        return {
          id: eventId(entry),
          title: String(entry.title || ""),
          note: String(entry.detail || ""),
          date: entry.date,
          startTime: entry.startTime || "",
          endTime: entry.endTime || "",
          category: entry.category || "personal"
        };
      });
  }

  function removeCalendarEvents(ids) {
    var calendar = window.AriseCalendar;
    if (!calendar || typeof calendar.removeEvent !== "function") return 0;
    var removed = 0;
    ids.forEach(function (id) {
      try {
        if (id && calendar.removeEvent(id)) removed += 1;
      } catch {}
    });
    return removed;
  }

  function restoreCalendarEvents(snapshots) {
    var calendar = window.AriseCalendar;
    var restored = {};
    if (!calendar || typeof calendar.addEvent !== "function") return restored;
    snapshots.forEach(function (event) {
      try {
        var result = calendar.addEvent({
          title: event.title,
          note: event.note,
          date: event.date,
          startTime: event.startTime,
          endTime: event.endTime,
          category: event.category
        });
        if (result && result.ok) restored[event.id] = result.id;
      } catch {}
    });
    return restored;
  }

  function uniqueTitle(base, date, used) {
    var title = String(base || "Study session").slice(0, 80);
    var key = date + "|" + title.toLowerCase();
    if (!used[key]) {
      used[key] = 1;
      return title;
    }
    var n = ++used[key];
    var suffix = " (" + n + ")";
    return title.slice(0, 80 - suffix.length) + suffix;
  }

  function accept(draft) {
    var calendar = window.AriseCalendar;
    if (!calendar || typeof calendar.addEvent !== "function") {
      return { ok: false, error: "The academic calendar is not available yet." };
    }
    if (!draft || !Array.isArray(draft.sessions) || !draft.sessions.length) {
      return { ok: false, error: "Generate a plan with at least one session first." };
    }
    var start = dayKey(draft.start);
    var end = dayKey(draft.end);
    if (!fromKey(start) || !fromKey(end)) return { ok: false, error: "Invalid plan dates." };

    var store = readStore();
    var planId = String(draft.id || "plan_" + start);
    var old = normalizeAccepted(store.plans[planId]);
    var oldIds = old
      ? old.sessions
          .map(function (session) {
            return session.calendarEventId;
          })
          .filter(Boolean)
      : [];
    var oldSnapshots =
      old && old.events.length ? old.events : snapshotFor(oldIds, new Date(), start, end);
    var used = {};
    var acceptedSessions = [];
    var addedIds = [];
    var addedSnapshots = [];

    // Replace only the planner's previous set. Any user-authored event stays.
    removeCalendarEvents(oldIds);

    for (var i = 0; i < draft.sessions.length && i < 80; i++) {
      var session = draft.sessions[i];
      var date = storedDay(session.date);
      if (!fromKey(date) || !isTime(session.startTime) || !isTime(session.endTime)) {
        rollback();
        return { ok: false, error: "A generated session had an invalid date or time." };
      }
      var title = uniqueTitle(
        "Smart plan · " + String(session.title || "Study session"),
        date,
        used
      );
      var result;
      try {
        result = calendar.addEvent({
          title: title,
          date: fromKey(date) || date,
          startTime: session.startTime,
          endTime: session.endTime,
          category: categoryFor(session.kind),
          note:
            String(session.reason || "Planned from your saved work").slice(0, 180) +
            " · " +
            Math.round(Number(session.minutes) || 0) +
            "m"
        });
      } catch (error) {
        result = { ok: false, error: error && error.message };
      }
      if (!result || !result.ok) {
        rollback();
        return {
          ok: false,
          error:
            (result && result.error) ||
            "Could not add every session; the previous calendar plan was restored."
        };
      }
      addedIds.push(result.id);
      addedSnapshots.push({
        id: result.id,
        title: title,
        note:
          String(session.reason || "Planned from your saved work").slice(0, 180) +
          " · " +
          Math.round(Number(session.minutes) || 0) +
          "m",
        date: date,
        startTime: session.startTime,
        endTime: session.endTime,
        category: categoryFor(session.kind)
      });
      acceptedSessions.push({
        id: String(session.id || "swp_" + date + "_" + (i + 1)),
        date: date,
        title: String(session.title || "Study session").slice(0, 100),
        kind: String(session.kind || "study"),
        minutes: Math.max(5, Math.min(240, Math.round(Number(session.minutes) || 0))),
        startTime: session.startTime,
        endTime: session.endTime,
        reason: String(session.reason || "").slice(0, 240),
        source: String(session.source || "Smart Weekly Planner").slice(0, 80),
        done: false,
        calendarEventId: result.id
      });
    }

    var accepted = {
      id: planId,
      start: start,
      end: end,
      generatedAt: Number(draft.generatedAt) || Date.now(),
      acceptedAt: Date.now(),
      sessions: acceptedSessions,
      days: list(draft.days),
      events: addedSnapshots,
      totals: {
        sessions: acceptedSessions.length,
        minutes: acceptedSessions.reduce(function (sum, session) {
          return sum + session.minutes;
        }, 0),
        unscheduledMinutes: Number(draft.totals && draft.totals.unscheduledMinutes) || 0
      }
    };
    store.plans[planId] = accepted;

    // Keep the store bounded; the calendar events for an expired plan remain
    // until the user clears them, so pruning never silently deletes user data.
    var ids = Object.keys(store.plans).sort(function (a, b) {
      return (store.plans[b].acceptedAt || 0) - (store.plans[a].acceptedAt || 0);
    });
    ids.slice(MAX_PLANS).forEach(function (id) {
      delete store.plans[id];
    });

    if (!writeStore(store)) {
      rollback();
      return { ok: false, error: "Could not save the accepted plan." };
    }
    refresh();
    return { ok: true, plan: clone(accepted) };

    function rollback() {
      removeCalendarEvents(addedIds);
      var restored = restoreCalendarEvents(oldSnapshots);
      if (old) {
        old.sessions.forEach(function (session) {
          if (session.calendarEventId && restored[session.calendarEventId]) {
            session.calendarEventId = restored[session.calendarEventId];
          }
        });
        old.events = oldSnapshots.map(function (event) {
          return Object.assign({}, event, { id: restored[event.id] || event.id });
        });
        store.plans[planId] = old;
        writeStore(store);
      }
    }
  }

  function clear(options) {
    var plan = current(options);
    if (!plan) return { ok: true, removed: 0 };
    var calendar = window.AriseCalendar;
    if (!calendar || typeof calendar.removeEvent !== "function") {
      return { ok: false, error: "The academic calendar is not available yet." };
    }
    var ids = plan.sessions
      .map(function (session) {
        return session.calendarEventId;
      })
      .filter(Boolean);
    var removed = removeCalendarEvents(ids);
    var store = readStore();
    delete store.plans[plan.id];
    if (!writeStore(store)) return { ok: false, error: "Could not clear the saved plan." };
    refresh();
    return { ok: true, removed: removed };
  }

  function toggleSession(id, done) {
    var store = readStore();
    var found = false;
    Object.keys(store.plans).forEach(function (planId) {
      var plan = store.plans[planId];
      list(plan && plan.sessions).forEach(function (session) {
        if (session && String(session.id) === String(id)) {
          session.done = done == null ? !session.done : !!done;
          found = true;
        }
      });
    });
    if (!found) return { ok: false, error: "That session is no longer in the plan." };
    if (!writeStore(store)) return { ok: false, error: "Could not update the session." };
    refresh();
    return { ok: true };
  }

  /* ------------------------------------------------------------------- UI -- */

  var mounted = null;
  var draft = null;
  var autoDraft = null;
  var autoDraftKey = "";
  var statusMessage = "";
  var lastHtml = "";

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

  function runMuted(fn) {
    var bus = window.__ARISE_MUTATION_BUS__;
    if (bus && typeof bus.mute === "function") return bus.mute(fn);
    return fn();
  }

  function visiblePlan(now) {
    if (draft) return draft;
    var accepted = current({ now: now });
    if (accepted) return accepted;
    var key = dayKey(now);
    if (!autoDraft || autoDraftKey !== key) {
      autoDraft = generate({ now: now });
      autoDraftKey = key;
    }
    return autoDraft;
  }

  function settingsHtml(config) {
    var inputs = WEEKDAYS.map(function (label, day) {
      return (
        '<label class="swp-day-input"><span>' +
        label +
        '</span><input type="number" min="0" max="480" step="5" name="day-' +
        day +
        '" value="' +
        esc(config.availability[day]) +
        '" aria-label="' +
        label +
        ' available minutes"></label>'
      );
    }).join("");
    var options = SESSION_CHOICES.map(function (value) {
      return (
        '<option value="' +
        value +
        '"' +
        (config.sessionMinutes === value ? " selected" : "") +
        ">" +
        value +
        " minutes</option>"
      );
    }).join("");
    return (
      '<details class="swp-settings"><summary>Availability &amp; session length</summary>' +
      '<form id="swp-settings-form" class="swp-form">' +
      '<div class="swp-availability" role="group" aria-label="Available minutes by weekday">' +
      inputs +
      "</div>" +
      '<div class="swp-form-row"><label>Session length <select name="sessionMinutes">' +
      options +
      '</select></label><label>Preferred start <input type="time" name="startTime" value="' +
      esc(config.startTime) +
      '"></label><button type="submit" class="swp-btn swp-btn-secondary">Save availability</button></div>' +
      '<p class="swp-hint">Minutes are a weekly limit, not a target. Set a day to 0 to keep it free. Generation also avoids timed calendar events.</p>' +
      "</form></details>"
    );
  }

  function sessionHtml(session, accepted) {
    return (
      '<li class="swp-session" data-kind="' +
      esc(session.kind) +
      '" data-done="' +
      (session.done ? "true" : "false") +
      '">' +
      '<span class="swp-time">' +
      esc(session.startTime) +
      "–" +
      esc(session.endTime) +
      '</span><span class="swp-session-main"><strong>' +
      esc(session.title) +
      "</strong><span>" +
      esc(session.reason) +
      "</span></span>" +
      (accepted
        ? '<button type="button" class="swp-done" data-swp-action="toggle" data-swp-id="' +
          esc(session.id) +
          '" aria-pressed="' +
          (session.done ? "true" : "false") +
          '">' +
          (session.done ? "Done" : "Mark done") +
          "</button>"
        : '<span class="swp-minutes">' + esc(session.minutes) + "m</span>") +
      "</li>"
    );
  }

  function dayHtml(day, accepted) {
    var sessions = day.sessions.length
      ? '<ul class="swp-sessions">' +
        day.sessions
          .map(function (session) {
            return sessionHtml(session, accepted);
          })
          .join("") +
        "</ul>"
      : '<p class="swp-empty-day">' +
        (day.availableMinutes === 0
          ? "Kept free by your availability."
          : "No study load needs a slot on this day.") +
        "</p>";
    var unscheduled = day.unscheduled.length
      ? '<p class="swp-unscheduled">' +
        esc(
          day.unscheduled
            .map(function (item) {
              return item.title + " (" + item.minutes + "m: " + item.reason + ")";
            })
            .join("; ")
        ) +
        "</p>"
      : "";
    return (
      '<section class="swp-day" data-today="' +
      (day.isToday ? "true" : "false") +
      '" data-load="' +
      esc(day.load) +
      '"><div class="swp-day-head"><h3>' +
      esc(day.label) +
      "</h3><span>" +
      day.plannedMinutes +
      " / " +
      day.availableMinutes +
      "m</span></div>" +
      sessions +
      unscheduled +
      "</section>"
    );
  }

  function cardHtml(plan, accepted, config) {
    var totals = plan.totals || {
      sessions: plan.sessions.length,
      minutes: plan.sessions.reduce(function (sum, session) {
        return sum + session.minutes;
      }, 0),
      unscheduledMinutes: 0
    };
    var status =
      totals.sessions === 0
        ? "No sessions needed from your current saved work. Add an exam, deadline or DSA goal and generate again."
        : totals.sessions +
          " session" +
          (totals.sessions === 1 ? "" : "s") +
          " · " +
          totals.minutes +
          "m planned" +
          (totals.unscheduledMinutes
            ? " · " + totals.unscheduledMinutes + "m did not fit"
            : " · everything fit");
    return (
      '<div class="swp-head"><div><h2 class="swp-title" id="swp-title">Smart Weekly Planner</h2>' +
      '<p class="swp-sub">A realistic next-seven-days draft from your exams, DSA, revision and calendar.</p></div>' +
      '<span class="swp-badge">' +
      (accepted ? "In your calendar" : "Draft") +
      "</span></div>" +
      '<p class="swp-summary">' +
      esc(status) +
      "</p>" +
      settingsHtml(config) +
      '<div class="swp-actions"><button type="button" class="swp-btn" data-swp-action="generate">' +
      (accepted ? "Generate a replacement" : "Regenerate draft") +
      '</button><button type="button" class="swp-btn swp-btn-primary" data-swp-action="accept"' +
      (totals.sessions === 0 ? " disabled" : "") +
      ">" +
      (accepted ? "Replace calendar plan" : "Add to calendar") +
      "</button>" +
      (accepted
        ? '<button type="button" class="swp-btn swp-btn-danger" data-swp-action="clear">Clear plan</button>'
        : "") +
      '</div><p class="swp-status" role="status" aria-live="polite">' +
      esc(statusMessage) +
      '</p><div class="swp-days">' +
      plan.days
        .map(function (day) {
          return dayHtml(day, accepted);
        })
        .join("") +
      "</div>" +
      '<p class="swp-contract">Drafts never write to your trackers. Accepting adds only the sessions above; clearing removes only those planner-created events.</p>'
    );
  }

  function render(options) {
    if (!mounted) return;
    var body = mounted.querySelector(".swp-body");
    if (!body) return;
    var now = (options && options.now) || new Date();
    var plan = visiblePlan(now);
    var accepted = !draft && !!current({ now: now });
    var html = cardHtml(plan, accepted, settings({ now: now }));
    if (body.innerHTML === html || (lastHtml === html && body.firstChild)) return;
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
      mounted.id = "swp-card";
      mounted.className = "glass-card rounded-2xl p-5 swp-card";
      mounted.setAttribute("aria-labelledby", "swp-title");
      mounted.innerHTML = '<div class="swp-body"></div>';
      mounted.addEventListener("click", onClick);
      mounted.addEventListener("submit", onSubmit);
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

  function onClick(event) {
    var button =
      event.target && event.target.closest ? event.target.closest("[data-swp-action]") : null;
    if (!button) return;
    var action = button.getAttribute("data-swp-action");
    var now = new Date();
    if (action === "generate") {
      draft = generate({ now: now });
      autoDraft = null;
      statusMessage = "Draft regenerated. Review the sessions before adding them to your calendar.";
      render({ now: now });
      return;
    }
    if (action === "accept") {
      var plan = draft || visiblePlan(now);
      var result = accept(plan);
      if (result.ok) {
        draft = null;
        autoDraft = null;
        statusMessage = "Plan added to your academic calendar.";
      } else {
        statusMessage = result.error || "Could not add the plan.";
      }
      render({ now: now });
      return;
    }
    if (action === "clear") {
      var cleared = clear({ now: now });
      statusMessage = cleared.ok
        ? "Planner events removed from your calendar."
        : cleared.error || "Could not clear the plan.";
      if (cleared.ok) {
        draft = null;
        autoDraft = null;
      }
      render({ now: now });
      return;
    }
    if (action === "toggle") {
      var id = button.getAttribute("data-swp-id");
      var done = button.getAttribute("aria-pressed") !== "true";
      var toggled = toggleSession(id, done);
      statusMessage = toggled.ok ? "Session updated." : toggled.error;
      render({ now: now });
    }
  }

  function onSubmit(event) {
    var form = event.target;
    if (!form || form.id !== "swp-settings-form") return;
    event.preventDefault();
    var data = new FormData(form);
    var availability = {};
    for (var day = 0; day < 7; day++) availability[day] = Number(data.get("day-" + day));
    var result = saveSettings({
      availability: availability,
      sessionMinutes: Number(data.get("sessionMinutes")),
      startTime: data.get("startTime")
    });
    statusMessage = result.ok
      ? "Availability saved. A fresh draft is ready to review."
      : result.error || "Could not save availability.";
    if (result.ok) {
      draft = null;
      autoDraft = null;
      autoDraftKey = "";
    }
    render();
  }

  function refresh(options) {
    render(options);
  }

  /* --------------------------------------------------------------- boot -- */

  var scheduled = null;
  function tick() {
    try {
      if (routeIsDashboard()) mount();
      else if (mounted && mounted.isConnected) unmount();
    } catch {}
  }

  function schedule() {
    if (scheduled) return;
    scheduled = setTimeout(function () {
      scheduled = null;
      tick();
    }, 240);
  }

  function start() {
    tick();
    function onMutations(records) {
      if (
        Array.isArray(records) &&
        mounted &&
        mounted.isConnected &&
        records.every(function (record) {
          return record && mounted.contains(record.target);
        })
      ) {
        return;
      }
      schedule();
    }
    var bus = window.__ARISE_MUTATION_BUS__;
    if (bus && typeof bus.subscribe === "function") bus.subscribe(onMutations);
    else if (typeof MutationObserver === "function" && document.body) {
      new MutationObserver(onMutations).observe(document.body, { childList: true, subtree: true });
    }
    var watch = window.__ARISE_STORAGE_WATCH_BUS__;
    if (watch && typeof watch.watch === "function") {
      try {
        watch.watch(STORE_KEY, schedule);
        watch.watch("arise-academic-calendar-v1", schedule);
      } catch {}
    }
    window.addEventListener("storage", schedule);
  }

  window.ArisePlanner = {
    storageKey: STORE_KEY,
    settings: settings,
    saveSettings: saveSettings,
    generate: generate,
    accept: accept,
    current: current,
    clear: clear,
    toggleSession: toggleSession,
    mount: mount,
    unmount: unmount,
    refresh: refresh
  };

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
