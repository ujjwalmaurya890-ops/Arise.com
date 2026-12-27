/* ==========================================================================
   src/srs.js — shared SM-2 spaced-repetition maths
   --------------------------------------------------------------------------
   The DSA and Dev revision schedulers each carry their own copy of this maths.
   They are intentionally left untouched (their keys and behaviour must not
   change under existing users). New retrieval features call this module
   instead of adding a third copy:

     window.AriseSRS.newState(now)                -> fresh card schedule
     window.AriseSRS.review(state, grade, now)    -> next schedule
     window.AriseSRS.isDue(state, now)            -> boolean
     window.AriseSRS.queue(cards, now, limit)     -> due cards, stable order
     window.AriseSRS.preview(state, now)          -> interval per grade

   Grades are the SM-2 0-5 scale, exposed as named constants. Anything below
   `HARD` (3) is a lapse: the card returns tomorrow and its ease is reduced.
   Ease is clamped to 1.3-3.0 and intervals to 1-365 days so a stored value can
   never become negative, non-finite or absurd after a bad import.
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseSRS) return;

  var GRADES = { AGAIN: 1, HARD: 3, GOOD: 4, EASY: 5 };
  var PASS = 3;
  var MIN_EASE = 1.3;
  var MAX_EASE = 3.0;
  var MAX_INTERVAL = 365;
  var DAY_MS = 86400000;

  function clamp(value, min, max) {
    var number = Number(value);
    if (!isFinite(number)) number = min;
    return Math.min(max, Math.max(min, number));
  }

  function asDate(value) {
    var date = value instanceof Date ? value : new Date(value == null ? Date.now() : value);
    return isNaN(date.getTime()) ? new Date() : date;
  }

  function pad(value) {
    return (value < 10 ? "0" : "") + value;
  }

  function dayKey(value) {
    var date = asDate(value);
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  }

  function addDays(value, days) {
    var date = asDate(value);
    return new Date(date.getTime() + Math.round(days) * DAY_MS);
  }

  function normalize(state) {
    var source = state && typeof state === "object" ? state : {};
    return {
      ease: clamp(source.ease == null ? 2.5 : source.ease, MIN_EASE, MAX_EASE),
      intervalDays: Math.round(
        clamp(source.intervalDays == null ? 0 : source.intervalDays, 0, MAX_INTERVAL)
      ),
      reps: Math.round(clamp(source.reps == null ? 0 : source.reps, 0, 10000)),
      lapses: Math.round(clamp(source.lapses == null ? 0 : source.lapses, 0, 10000)),
      due:
        typeof source.due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(source.due)
          ? source.due
          : null,
      lastGrade: source.lastGrade == null ? null : clamp(source.lastGrade, 0, 5),
      lastReviewedAt: typeof source.lastReviewedAt === "string" ? source.lastReviewedAt : null,
      suspended: source.suspended === true
    };
  }

  function newState(now) {
    return {
      ease: 2.5,
      intervalDays: 0,
      reps: 0,
      lapses: 0,
      due: dayKey(now),
      lastGrade: null,
      lastReviewedAt: null,
      suspended: false
    };
  }

  // Pure: returns the next schedule and never mutates the input.
  function review(state, grade, now) {
    var current = normalize(state);
    var quality = Math.round(clamp(grade, 0, 5));
    var next = {
      ease: current.ease,
      intervalDays: current.intervalDays,
      reps: current.reps,
      lapses: current.lapses,
      due: current.due,
      lastGrade: quality,
      lastReviewedAt: asDate(now).toISOString(),
      suspended: current.suspended
    };
    if (quality < PASS) {
      next.reps = 0;
      next.lapses = current.lapses + 1;
      next.intervalDays = 1;
    } else {
      next.reps = current.reps + 1;
      if (next.reps === 1) next.intervalDays = 1;
      else if (next.reps === 2) next.intervalDays = 6;
      else next.intervalDays = Math.round(Math.max(1, current.intervalDays || 1) * current.ease);
    }
    next.ease = clamp(
      current.ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)),
      MIN_EASE,
      MAX_EASE
    );
    next.intervalDays = Math.round(clamp(next.intervalDays, 1, MAX_INTERVAL));
    next.due = dayKey(addDays(now, next.intervalDays));
    return next;
  }

  function isDue(state, now) {
    var card = normalize(state);
    if (card.suspended) return false;
    var due = card.due || dayKey(now);
    return due <= dayKey(now);
  }

  function queue(cards, now, limit) {
    var today = dayKey(now);
    var due = (Array.isArray(cards) ? cards : []).filter(function (card) {
      if (!card || typeof card !== "object" || card.suspended === true) return false;
      var when =
        typeof card.due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(card.due) ? card.due : today;
      return when <= today;
    });
    due.sort(function (a, b) {
      var aDue = a.due || today;
      var bDue = b.due || today;
      if (aDue !== bDue) return aDue < bDue ? -1 : 1;
      var aLapses = Number(a.lapses) || 0;
      var bLapses = Number(b.lapses) || 0;
      if (aLapses !== bLapses) return bLapses - aLapses;
      var aCreated = String(a.createdAt || "");
      var bCreated = String(b.createdAt || "");
      if (aCreated !== bCreated) return aCreated < bCreated ? -1 : 1;
      return String(a.id || "").localeCompare(String(b.id || ""));
    });
    var cap = Math.round(clamp(limit == null ? due.length : limit, 0, 500));
    return due.slice(0, cap);
  }

  // What each button would schedule, so the UI can print "2d / 6d / 15d".
  function preview(state, now) {
    return {
      again: review(state, GRADES.AGAIN, now).intervalDays,
      hard: review(state, GRADES.HARD, now).intervalDays,
      good: review(state, GRADES.GOOD, now).intervalDays,
      easy: review(state, GRADES.EASY, now).intervalDays
    };
  }

  window.AriseSRS = {
    GRADES: GRADES,
    PASS: PASS,
    MIN_EASE: MIN_EASE,
    MAX_EASE: MAX_EASE,
    MAX_INTERVAL: MAX_INTERVAL,
    normalize: normalize,
    newState: newState,
    review: review,
    isDue: isDue,
    queue: queue,
    preview: preview,
    dayKey: dayKey,
    addDays: addDays
  };
})();
