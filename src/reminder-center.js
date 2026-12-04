/* ==========================================================================
   Reminder Center (src/reminder-center.js)
   --------------------------------------------------------------------------
   Calendar Sync already reminds at an event's start (lead minutes before a
   timed event, one notification per event). What students still missed was
   the day-level layer: one morning digest, a multi-day exam heads-up, a
   grouped "cards due" nudge and an evening guard for the DSA goal and task
   streak. This module is that layer. It is a pure composition:

     * deadlines come from AriseNotifications.list() — never from a feature
       store read here, so a count can never disagree with the panel;
     * today's tasks, DSA goal and streak come from AriseDayPlan.today();
     * it writes nothing except its own key, and it never requests the
       notification permission without an explicit click.

   Honest boundary: these reminders fire while Arise is open in a browser
   tab. There is no push server and no background-sync claim. For alerts
   after Arise is closed, Calendar Sync exports .ics VALARM entries that the
   user's own calendar app delivers.

   Owned store (arise-reminder-center-v1, schemaVersion 1)
   -------------------------------------------------------
     settings: { enabled, digest, examAdvance, revision, goalGuard,
                 morningTime, eveningTime, examLeadDays,
                 quietStart, quietEnd }
     sent:     { "<type>@<day>[/<id>]": timestamp }   (bounded, 7-day TTL)

   Public API (window.AriseReminders)
   ----------------------------------
   settings() / saveSettings(patch)
   status()                  -> { supported, permission, enabled }
   enableReminders()         -> Promise<{ ok, error? }>  (click-only prompt)
   sendTestNotification()    -> { ok, error? }
   checkReminders({ now })   -> sent descriptors (and notifies); `now` is
                                injectable so every rule is testable at a
                                fixed moment
   mount() / unmount() / refresh()
   storageKey
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseReminders) return;

  var STORE_KEY = "arise-reminder-center-v1";
  var SCHEMA_VERSION = 1;
  var DEFAULT_MORNING = "08:30";
  var DEFAULT_EVENING = "20:00";
  var DEFAULT_QUIET_START = "22:00";
  var DEFAULT_QUIET_END = "07:00";
  var LEAD_CHOICES = [1, 2, 3, 5, 7];
  var DEFAULT_LEAD_DAYS = 3;
  var SENT_TTL_MS = 7 * 86400000;
  var MAX_SENT = 250;
  var CHECK_INTERVAL_MS = 60000;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function pad(value) {
    return (value < 10 ? "0" : "") + value;
  }

  // Local calendar day, never UTC: a reminder belongs to the student's day.
  function dayKey(now) {
    return now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
  }

  function isTime(value) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || ""));
  }

  function minutesOf(time) {
    if (!isTime(time)) return null;
    var parts = String(time).split(":");
    return Number(parts[0]) * 60 + Number(parts[1]);
  }

  function nowMinutes(now) {
    return now.getHours() * 60 + now.getMinutes();
  }

  // Quiet hours may wrap midnight (22:00 -> 07:00). Equal start/end means
  // "no quiet window", matching Calendar Sync's behaviour.
  function isQuiet(now, config) {
    var start = minutesOf(config.quietStart);
    var end = minutesOf(config.quietEnd);
    if (start == null || end == null || start === end) return false;
    var current = nowMinutes(now);
    if (start < end) return current >= start && current < end;
    return current >= start || current < end;
  }

  function defaults() {
    return {
      enabled: false,
      digest: true,
      examAdvance: true,
      revision: true,
      goalGuard: true,
      morningTime: DEFAULT_MORNING,
      eveningTime: DEFAULT_EVENING,
      examLeadDays: DEFAULT_LEAD_DAYS,
      quietStart: DEFAULT_QUIET_START,
      quietEnd: DEFAULT_QUIET_END
    };
  }

  // `base` is the fallback for invalid fields: factory defaults when reading
  // storage, the current settings when saving a patch — so a bad input keeps
  // the last valid preference instead of silently resetting it.
  function normalize(raw, current) {
    var base = current || defaults();
    if (!raw || typeof raw !== "object") return base;
    ["enabled", "digest", "examAdvance", "revision", "goalGuard"].forEach(function (flag) {
      if (typeof raw[flag] === "boolean") base[flag] = raw[flag];
    });
    if (isTime(raw.morningTime)) base.morningTime = raw.morningTime;
    if (isTime(raw.eveningTime)) base.eveningTime = raw.eveningTime;
    if (isTime(raw.quietStart)) base.quietStart = raw.quietStart;
    if (isTime(raw.quietEnd)) base.quietEnd = raw.quietEnd;
    var lead = Number(raw.examLeadDays);
    if (LEAD_CHOICES.indexOf(lead) !== -1) base.examLeadDays = lead;
    return base;
  }

  function readStore() {
    var fallback = { __schemaVersion: SCHEMA_VERSION, settings: defaults(), sent: {} };
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw == null || raw === "") return fallback;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fallback;
      var sent = {};
      if (parsed.sent && typeof parsed.sent === "object" && !Array.isArray(parsed.sent)) {
        Object.keys(parsed.sent).forEach(function (key) {
          var stamp = Number(parsed.sent[key]);
          if (Number.isFinite(stamp) && stamp > 0) sent[key] = stamp;
        });
      }
      return {
        __schemaVersion: SCHEMA_VERSION,
        settings: normalize(parsed.settings),
        sent: sent
      };
    } catch {
      return fallback;
    }
  }

  function writeStore(store) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
      return true;
    } catch {
      return false;
    }
  }

  function settings() {
    return readStore().settings;
  }

  function saveSettings(patch) {
    var store = readStore();
    var merged = {};
    Object.keys(store.settings).forEach(function (key) {
      merged[key] = store.settings[key];
    });
    if (patch && typeof patch === "object") {
      Object.keys(patch).forEach(function (key) {
        if (merged.hasOwnProperty(key)) merged[key] = patch[key];
      });
    }
    store.settings = normalize(merged, store.settings);
    var ok = writeStore(store);
    return ok ? { ok: true, settings: store.settings } : { ok: false, error: "Storage is full." };
  }

  function status() {
    var supported = typeof window.Notification !== "undefined";
    return {
      supported: supported,
      permission: supported ? String(window.Notification.permission || "default") : "unsupported",
      enabled: settings().enabled
    };
  }

  /* ------------------------------------------------------- notifications -- */

  function showNotification(title, body, tag) {
    if (typeof window.Notification === "undefined") return false;
    if (window.Notification.permission !== "granted") return false;
    try {
      var notification = new window.Notification(String(title), {
        body: String(body || ""),
        tag: "arise-reminder-" + String(tag || title).slice(0, 120)
      });
      if (notification && typeof notification.addEventListener === "function") {
        notification.addEventListener("click", function () {
          try {
            window.focus();
          } catch {}
        });
      }
      return true;
    } catch {
      return false;
    }
  }

  function planFor(now) {
    var api = window.AriseDayPlan;
    if (!api || typeof api.today !== "function") return null;
    try {
      return api.today({ now: now });
    } catch {
      return null;
    }
  }

  function itemsFor(now, config) {
    var api = window.AriseNotifications;
    if (!api || typeof api.list !== "function") return null;
    try {
      // AriseNotifications.list() only accepts a numeric timestamp; a Date
      // would silently fall back to the wall clock inside compute().
      return api.list({
        now: now.getTime(),
        withinDays: Math.max(config.examLeadDays, 7),
        windows: { exam: config.examLeadDays + 1, revision: 0 }
      });
    } catch {
      return null;
    }
  }

  function plural(count, word) {
    return count + " " + word + (count === 1 ? "" : "s");
  }

  // Each candidate is { key, title, body }. A candidate fires at most once
  // per dedupe key; the caller persists the marker only after the browser
  // actually showed the notification.
  function candidates(now, config, plan, items) {
    var out = [];
    var key = dayKey(now);
    var current = nowMinutes(now);
    var morning = minutesOf(config.morningTime);
    var evening = minutesOf(config.eveningTime);
    var afterMorning = morning != null && current >= morning;
    var afterEvening = evening != null && current >= evening;

    if (config.digest && afterMorning && (plan || items)) {
      var parts = [];
      if (plan) {
        if (plan.total > 0) parts.push(plan.done + "/" + plan.total + " tasks done");
        if (plan.dsa) parts.push("DSA " + plan.dsa.solved + "/" + plan.dsa.target);
      }
      var soon = items
        ? items.filter(function (entry) {
            return entry && entry.kind !== "Revision" && entry.days >= 0 && entry.days <= 7;
          }).length
        : 0;
      if (soon > 0) parts.push(plural(soon, "deadline") + " this week");
      if (parts.length) {
        out.push({
          key: "digest@" + key,
          title: "Your day at a glance",
          body: parts.join(" · ")
        });
      }
    }

    if (config.examAdvance && afterMorning && items) {
      items.forEach(function (entry) {
        if (!entry || entry.kind !== "Exam") return;
        var days = Number(entry.days);
        if (days !== config.examLeadDays && days !== 1) return;
        if (days <= 0) return;
        out.push({
          key: "exam@" + key + "/" + String(entry.id),
          title: String(entry.title || "Exam") + " in " + plural(days, "day"),
          body: (entry.detail ? String(entry.detail) + " · " : "") + "Review the topics today."
        });
      });
    }

    if (config.revision && afterMorning && items) {
      var due = items.filter(function (entry) {
        return entry && entry.kind === "Revision" && entry.days <= 0;
      }).length;
      if (due > 0) {
        out.push({
          key: "revision@" + key,
          title: plural(due, "revision card") + " due today",
          body: "One grouped nudge — clear them in the Revision system."
        });
      }
    }

    if (config.goalGuard && afterEvening && plan && plan.dsa && !plan.dsa.met) {
      var left = Math.max(0, Number(plan.dsa.remaining) || 0);
      var streak = Math.max(0, Number(plan.streak) || 0);
      out.push({
        key: "goal@" + key,
        title: "DSA goal: " + plan.dsa.solved + " of " + plan.dsa.target + " solved",
        body:
          plural(left, "problem") +
          " left today" +
          (streak > 0 ? " · " + streak + "-day task streak on the line" : "")
      });
    }

    return out;
  }

  function pruneSent(sent, nowMs) {
    var changed = false;
    Object.keys(sent).forEach(function (key) {
      if (nowMs - sent[key] > SENT_TTL_MS) {
        delete sent[key];
        changed = true;
      }
    });
    var keys = Object.keys(sent);
    if (keys.length > MAX_SENT) {
      keys
        .sort(function (a, b) {
          return sent[a] - sent[b];
        })
        .slice(0, keys.length - MAX_SENT)
        .forEach(function (key) {
          delete sent[key];
          changed = true;
        });
    }
    return changed;
  }

  function checkReminders(options) {
    var config = settings();
    if (!config.enabled) return [];
    if (typeof window.Notification === "undefined") return [];
    if (window.Notification.permission !== "granted") return [];
    var opts = options || {};
    var now = opts.now instanceof Date ? opts.now : new Date(opts.now || Date.now());
    if (isNaN(now.getTime())) return [];
    var nowMs = now.getTime();
    var store = readStore();
    var sent = store.sent || {};
    var changed = pruneSent(sent, nowMs);
    var out = [];

    if (!isQuiet(now, config)) {
      var plan = planFor(now);
      var items = itemsFor(now, config);
      candidates(now, config, plan, items).forEach(function (candidate) {
        if (sent[candidate.key]) return;
        if (!showNotification(candidate.title, candidate.body, candidate.key)) return;
        sent[candidate.key] = nowMs;
        changed = true;
        out.push({
          key: candidate.key,
          title: candidate.title,
          body: candidate.body,
          at: now.toISOString()
        });
      });
    }

    if (changed) {
      // Enforce the bound again after adding today's markers; the freshest
      // entries sort last, so a just-sent marker is never the one dropped.
      pruneSent(sent, nowMs);
      store.sent = sent;
      writeStore(store);
    }
    return out;
  }

  function enableReminders() {
    if (typeof window.Notification === "undefined") {
      return Promise.resolve({
        ok: false,
        error:
          "Browser notifications are not supported here. Calendar Sync's .ics export still works."
      });
    }
    if (window.Notification.permission === "granted") {
      var saved = saveSettings({ enabled: true });
      return Promise.resolve(saved.ok ? { ok: true } : saved);
    }
    if (window.Notification.permission === "denied") {
      return Promise.resolve({
        ok: false,
        error: "Notifications are blocked in this browser's site settings."
      });
    }
    var request;
    try {
      request = window.Notification.requestPermission();
    } catch {
      return Promise.resolve({ ok: false, error: "Could not request notification permission." });
    }
    return Promise.resolve(request).then(function (permission) {
      if (permission !== "granted") {
        return { ok: false, error: "Notification permission was not granted." };
      }
      var result = saveSettings({ enabled: true });
      return result.ok ? { ok: true } : result;
    });
  }

  function sendTestNotification() {
    if (typeof window.Notification === "undefined") {
      return { ok: false, error: "Browser notifications are not supported here." };
    }
    if (window.Notification.permission !== "granted") {
      return { ok: false, error: "Enable browser notifications first." };
    }
    var shown = showNotification(
      "Arise reminders are on",
      "Digest, exam countdowns, revision nudges and the evening goal guard will appear here.",
      "test"
    );
    return shown ? { ok: true } : { ok: false, error: "The browser did not show a notification." };
  }

  /* ------------------------------------------------------------------- UI -- */

  var mounted = null;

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

  function stateLabel(state) {
    if (!state.supported) return "Not supported here";
    if (state.permission === "denied") return "Blocked in browser settings";
    if (state.enabled && state.permission === "granted") return "On";
    return "Off";
  }

  function timeInput(id, label, value) {
    return (
      '<label class="arem-field"><span>' +
      esc(label) +
      '</span><input type="time" id="' +
      id +
      '" name="' +
      id +
      '" value="' +
      esc(value) +
      '" /></label>'
    );
  }

  function toggleInput(name, label, checked, hint) {
    return (
      '<label class="arem-toggle"><input type="checkbox" name="' +
      name +
      '"' +
      (checked ? " checked" : "") +
      " /><span>" +
      esc(label) +
      (hint ? '<small class="arem-hint">' + esc(hint) + "</small>" : "") +
      "</span></label>"
    );
  }

  function cardHtml(config, state) {
    var leadOptions = LEAD_CHOICES.map(function (days) {
      return (
        '<option value="' +
        days +
        '"' +
        (config.examLeadDays === days ? " selected" : "") +
        ">" +
        plural(days, "day") +
        "</option>"
      );
    }).join("");
    var enableLabel =
      state.enabled && state.permission === "granted" ? "Pause reminders" : "Enable reminders";
    var disabled = !state.supported || state.permission === "denied";
    return (
      '<section id="reminder-center-card" class="arem-card" aria-labelledby="arem-title">' +
      '<header class="arem-head"><h2 id="arem-title">Reminders</h2>' +
      '<span class="arem-state" data-state="' +
      esc(stateLabel(state).toLowerCase().replace(/\s+/g, "-")) +
      '">' +
      esc(stateLabel(state)) +
      "</span></header>" +
      '<p class="arem-sub">A morning digest, exam countdowns, one grouped revision nudge and an evening DSA-goal guard — built only from records you already keep.</p>' +
      '<div class="arem-actions">' +
      '<button type="button" class="arem-btn arem-primary" data-arem-action="enable"' +
      (disabled ? " disabled" : "") +
      ">" +
      esc(enableLabel) +
      "</button>" +
      '<button type="button" class="arem-btn" data-arem-action="test"' +
      (state.permission !== "granted" ? " disabled" : "") +
      ">Send test</button></div>" +
      '<form id="arem-settings" class="arem-form">' +
      '<div class="arem-toggles">' +
      toggleInput(
        "digest",
        "Daily digest",
        config.digest,
        "Tasks, DSA goal and this week's deadlines, once each morning."
      ) +
      toggleInput(
        "examAdvance",
        "Exam countdown",
        config.examAdvance,
        "A heads-up several days before each exam, and again the day before."
      ) +
      toggleInput(
        "revision",
        "Revision nudge",
        config.revision,
        "One grouped notification when cards are due — not one per card."
      ) +
      toggleInput(
        "goalGuard",
        "Evening goal guard",
        config.goalGuard,
        "Only if the DSA goal is still unmet; mentions a streak when one exists."
      ) +
      "</div>" +
      '<div class="arem-grid">' +
      timeInput("arem-morning", "Morning time", config.morningTime) +
      timeInput("arem-evening", "Evening check", config.eveningTime) +
      '<label class="arem-field"><span>Exam heads-up</span><select name="arem-lead">' +
      leadOptions +
      "</select></label>" +
      timeInput("arem-quiet-start", "Quiet from", config.quietStart) +
      timeInput("arem-quiet-end", "Quiet until", config.quietEnd) +
      "</div>" +
      '<button type="submit" class="arem-btn">Save preferences</button>' +
      "</form>" +
      '<p class="arem-status" role="status" aria-live="polite"></p>' +
      '<p class="arem-boundary">Reminders fire while Arise is open in this browser tab — there is no push server. For alerts after Arise is closed, export the .ics file in Calendar Sync and let your calendar app deliver them. Per-event start alerts also live in Calendar Sync; this card adds the day-level layer.</p>' +
      "</section>"
    );
  }

  function setStatus(message) {
    if (!mounted) return;
    var node = mounted.querySelector(".arem-status");
    if (node) node.textContent = message || "";
  }

  function bind(card) {
    var enable = card.querySelector('[data-arem-action="enable"]');
    if (enable) {
      enable.addEventListener("click", function () {
        var state = status();
        if (state.enabled && state.permission === "granted") {
          saveSettings({ enabled: false });
          refresh();
          setStatus("Reminders paused. Your preferences are kept.");
          return;
        }
        enableReminders().then(function (result) {
          refresh();
          setStatus(
            result.ok ? "Reminders are on." : result.error || "Could not enable reminders."
          );
        });
      });
    }
    var test = card.querySelector('[data-arem-action="test"]');
    if (test) {
      test.addEventListener("click", function () {
        var result = sendTestNotification();
        setStatus(result.ok ? "Test notification sent." : result.error || "The test failed.");
      });
    }
    var form = card.querySelector("#arem-settings");
    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var data = new FormData(form);
        var saved = saveSettings({
          digest: data.get("digest") === "on",
          examAdvance: data.get("examAdvance") === "on",
          revision: data.get("revision") === "on",
          goalGuard: data.get("goalGuard") === "on",
          morningTime: String(data.get("arem-morning") || ""),
          eveningTime: String(data.get("arem-evening") || ""),
          examLeadDays: Number(data.get("arem-lead")),
          quietStart: String(data.get("arem-quiet-start") || ""),
          quietEnd: String(data.get("arem-quiet-end") || "")
        });
        refresh();
        setStatus(saved.ok ? "Preferences saved." : saved.error || "Could not save preferences.");
      });
    }
  }

  function mount() {
    if (!routeIsDashboard()) return false;
    var host = stack();
    if (!host) return false;
    if (mounted && mounted.isConnected) return true;
    var wrapper = document.createElement("div");
    wrapper.innerHTML = cardHtml(settings(), status());
    var card = wrapper.firstElementChild;
    card.className = "glass-card rounded-2xl p-5 arem-card";
    // Append, never insert: a late-mounting card that pushes content down
    // shows up as layout shift (see ARCHITECTURE.md §3).
    host.appendChild(card);
    mounted = card;
    bind(card);
    return true;
  }

  function unmount() {
    if (mounted && mounted.parentNode) mounted.parentNode.removeChild(mounted);
    mounted = null;
  }

  function refresh() {
    if (!mounted || !mounted.isConnected) {
      mounted = null;
      return mount();
    }
    var replacement = document.createElement("div");
    replacement.innerHTML = cardHtml(settings(), status());
    var card = replacement.firstElementChild;
    card.className = "glass-card rounded-2xl p-5 arem-card";
    mounted.parentNode.replaceChild(card, mounted);
    mounted = card;
    bind(card);
    return true;
  }

  window.AriseReminders = {
    settings: settings,
    saveSettings: saveSettings,
    status: status,
    enableReminders: enableReminders,
    sendTestNotification: sendTestNotification,
    checkReminders: checkReminders,
    mount: mount,
    unmount: unmount,
    refresh: refresh,
    storageKey: STORE_KEY
  };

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

  function checkTick() {
    try {
      var state = status();
      if (state.enabled && state.permission === "granted") checkReminders({ now: new Date() });
    } catch {}
  }

  function start() {
    tick();
    function onMutations(records) {
      if (
        Array.isArray(records) &&
        mounted &&
        mounted.isConnected &&
        records.every(function (r) {
          return r && mounted.contains(r.target);
        })
      )
        return;
      schedule();
    }
    var bus = window.__ARISE_MUTATION_BUS__;
    if (bus && typeof bus.subscribe === "function") {
      bus.subscribe(onMutations);
    } else if (typeof MutationObserver === "function" && document.body) {
      new MutationObserver(onMutations).observe(document.body, { childList: true, subtree: true });
    }
    window.addEventListener("storage", schedule);
    // Interval-only, like Calendar Sync: no notification burst during boot.
    // Returning to a visible tab catches up immediately; otherwise the first
    // check happens one interval after load.
    setInterval(function () {
      if (document.visibilityState && document.visibilityState === "hidden") return;
      checkTick();
    }, CHECK_INTERVAL_MS);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) checkTick();
    });
  }

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
