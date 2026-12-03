/* ==========================================================================
   Calendar Sync & Reminders (src/calendar-sync-reminders.js)
   --------------------------------------------------------------------------
   The Academic Calendar already owns the unified event list. This module adds
   the two things that list could not do: take events to an external calendar,
   and remind the student without pretending a web page can run forever.

   What it provides
   ----------------
     * a standards-shaped .ics export (all-day and timed events, VALARM);
     * per-event Google Calendar template links;
     * opt-in browser notifications while Arise is open, with lead time,
       quiet hours, an all-day reminder time and deduplication;
     * an honest boundary: exported VALARM entries are handled by the user's
       calendar app after Arise is closed. No push/background-sync claim is
       made, and no notification permission prompt appears without a click.

   It never writes an exam, task, hackathon, placement or calendar event. The
   only owned store is:

     arise-calendar-sync-v1 (schemaVersion 1)
       settings: { enabled, leadMinutes, quietStart, quietEnd, allDayTime,
                   icsReminderMinutes }
       notified: { "<event id>@<trigger ISO>": timestamp }

   Public API (window.AriseCalendarSync)
   --------------------------------------
   settings() / saveSettings(patch)
   exportICS({ now, days })          -> iCalendar text
   downloadICS({ now, days })        -> { ok, count, filename } | { ok: false }
   googleCalendarUrl(event)          -> https://calendar.google.com/... | ""
   checkReminders({ now })           -> sent reminder descriptors (and notifies)
   enableReminders()                 -> Promise<{ ok, error? }>
   sendTestNotification()            -> { ok, error? }
   mount() / unmount() / refresh()
   storageKey
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseCalendarSync) return;

  var STORE_KEY = "arise-calendar-sync-v1";
  var SCHEMA_VERSION = 1;
  var DEFAULT_LEAD = 15;
  var DEFAULT_QUIET_START = "22:00";
  var DEFAULT_QUIET_END = "07:00";
  var DEFAULT_ALL_DAY_TIME = "08:00";
  var DEFAULT_ICS_REMINDER = 15;
  var LEAD_CHOICES = [0, 5, 10, 15, 30, 60, 120, 1440];
  var REMINDER_GRACE_MS = 15 * 60 * 1000;
  var NOTIFIED_TTL_MS = 7 * 86400000;
  var CHECK_INTERVAL_MS = 30000;

  var utils = window.__ARISE_WIDGET_UTILS__ || {};

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function pad(value) {
    return (value < 10 ? "0" : "") + value;
  }

  function list(value) {
    return Array.isArray(value) ? value : [];
  }

  function isTime(value) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || ""));
  }

  function minutesOf(time) {
    if (!isTime(time)) return null;
    var parts = String(time).split(":");
    return Number(parts[0]) * 60 + Number(parts[1]);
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

  function dayKey(value) {
    var date = value instanceof Date ? value : new Date(value);
    if (isNaN(date.getTime())) return "";
    if (utils && typeof utils.dayKey === "function") {
      var shared = utils.dayKey(date);
      if (shared) return shared;
    }
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  }

  function storedDay(value) {
    if (fromKey(value)) return String(value);
    return dayKey(value);
  }

  function addDays(date, amount) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  /* --------------------------------------------------------------- store -- */

  function normalizeSettings(raw) {
    var source = raw && typeof raw === "object" ? raw : {};
    var lead = Number(source.leadMinutes);
    var icsReminder = Number(source.icsReminderMinutes);
    return {
      enabled: source.enabled === true,
      leadMinutes: LEAD_CHOICES.indexOf(lead) !== -1 ? lead : DEFAULT_LEAD,
      quietStart: isTime(source.quietStart) ? String(source.quietStart) : DEFAULT_QUIET_START,
      quietEnd: isTime(source.quietEnd) ? String(source.quietEnd) : DEFAULT_QUIET_END,
      allDayTime: isTime(source.allDayTime) ? String(source.allDayTime) : DEFAULT_ALL_DAY_TIME,
      icsReminderMinutes:
        LEAD_CHOICES.indexOf(icsReminder) !== -1 ? icsReminder : DEFAULT_ICS_REMINDER
    };
  }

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
      return { settings: null, notified: {} };
    }
    var notified = {};
    if (raw.notified && typeof raw.notified === "object" && !Array.isArray(raw.notified)) {
      Object.keys(raw.notified).forEach(function (key) {
        var stamp = Number(raw.notified[key]);
        if (isFinite(stamp) && stamp > 0) notified[key] = stamp;
      });
    }
    return {
      settings: raw.settings && typeof raw.settings === "object" ? raw.settings : null,
      notified: notified
    };
  }

  function writeStore(store) {
    var payload = {
      __schemaVersion: SCHEMA_VERSION,
      settings: store.settings || null,
      notified: store.notified || {}
    };
    if (typeof utils.safeSet === "function") return utils.safeSet(STORE_KEY, payload);
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  function settings() {
    return normalizeSettings(readStore().settings);
  }

  function saveSettings(patch) {
    var current = settings();
    var source = patch && typeof patch === "object" ? patch : {};
    var next = normalizeSettings({
      enabled: source.enabled == null ? current.enabled : source.enabled,
      leadMinutes: source.leadMinutes == null ? current.leadMinutes : source.leadMinutes,
      quietStart: source.quietStart == null ? current.quietStart : source.quietStart,
      quietEnd: source.quietEnd == null ? current.quietEnd : source.quietEnd,
      allDayTime: source.allDayTime == null ? current.allDayTime : source.allDayTime,
      icsReminderMinutes:
        source.icsReminderMinutes == null ? current.icsReminderMinutes : source.icsReminderMinutes
    });
    var store = readStore();
    store.settings = next;
    if (!writeStore(store)) return { ok: false, error: "Could not save reminder settings." };
    return { ok: true, settings: next };
  }

  /* ------------------------------------------------------ calendar input -- */

  function eventsFor(options) {
    var opts = options || {};
    var now = opts.now instanceof Date ? opts.now : new Date(opts.now || Date.now());
    var days = Math.max(1, Math.min(370, Number(opts.days) || 90));
    var calendar = window.AriseCalendar;
    if (!calendar || typeof calendar.events !== "function") return [];
    try {
      return list(
        calendar.events({
          now: now,
          from: startOfDay(now),
          to: addDays(now, days - 1)
        })
      );
    } catch {
      return [];
    }
  }

  function eventTimes(entry) {
    var date = fromKey(entry && entry.date);
    if (!date) return null;
    if (!isTime(entry.startTime)) {
      return {
        allDay: true,
        start: date,
        end: addDays(date, 1)
      };
    }
    var startParts = entry.startTime.split(":");
    var start = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      Number(startParts[0]),
      Number(startParts[1])
    );
    var end;
    if (isTime(entry.endTime)) {
      var endParts = entry.endTime.split(":");
      end = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        Number(endParts[0]),
        Number(endParts[1])
      );
      if (end.getTime() <= start.getTime()) end = new Date(start.getTime() + 60 * 60000);
    } else {
      end = new Date(start.getTime() + 60 * 60000);
    }
    return { allDay: false, start: start, end: end };
  }

  /* ----------------------------------------------------------- ICS export -- */

  function icsEscape(value) {
    return String(value == null ? "" : value)
      .replace(/\\/g, "\\\\")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,")
      .replace(/\r?\n/g, "\\n");
  }

  function foldLine(line) {
    var text = String(line);
    if (text.length <= 75) return text;
    var parts = [];
    var cursor = 0;
    while (cursor < text.length) {
      var size = cursor === 0 ? 75 : 74;
      parts.push((cursor === 0 ? "" : " ") + text.slice(cursor, cursor + size));
      cursor += size;
    }
    return parts.join("\r\n");
  }

  function utcStamp(date) {
    return (
      date.getUTCFullYear() +
      pad(date.getUTCMonth() + 1) +
      pad(date.getUTCDate()) +
      "T" +
      pad(date.getUTCHours()) +
      pad(date.getUTCMinutes()) +
      pad(date.getUTCSeconds()) +
      "Z"
    );
  }

  function dateStamp(date) {
    return date.getFullYear() + pad(date.getMonth() + 1) + pad(date.getDate());
  }

  function uidFor(entry) {
    return (
      "arise-" +
      String((entry && entry.id) || "event")
        .replace(/[^A-Za-z0-9_.-]/g, "-")
        .slice(0, 120) +
      "@arise.local"
    );
  }

  function alarmTrigger(minutes) {
    if (minutes === 0) return "PT0M";
    if (minutes === 1440) return "-P1D";
    if (minutes === 60) return "-PT1H";
    if (minutes === 120) return "-PT2H";
    return "-PT" + minutes + "M";
  }

  function exportICS(options) {
    var opts = options || {};
    var now = opts.now instanceof Date ? opts.now : new Date(opts.now || Date.now());
    var config = settings();
    var entries = eventsFor({ now: now, days: opts.days || 90 });
    var lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Arise//Academic Calendar//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:Arise Academic Calendar"
    ];
    entries.forEach(function (entry) {
      var times = eventTimes(entry);
      if (!times) return;
      var title = String(entry.title || "Untitled event");
      lines.push("BEGIN:VEVENT");
      lines.push("UID:" + uidFor(entry));
      lines.push("DTSTAMP:" + utcStamp(now));
      if (times.allDay) {
        lines.push("DTSTART;VALUE=DATE:" + dateStamp(times.start));
        lines.push("DTEND;VALUE=DATE:" + dateStamp(times.end));
      } else {
        lines.push("DTSTART:" + utcStamp(times.start));
        lines.push("DTEND:" + utcStamp(times.end));
      }
      lines.push("SUMMARY:" + icsEscape(title));
      if (entry.detail) lines.push("DESCRIPTION:" + icsEscape(entry.detail));
      if (entry.kind) lines.push("CATEGORIES:" + icsEscape(entry.kind));
      lines.push("BEGIN:VALARM");
      lines.push("TRIGGER:" + alarmTrigger(config.icsReminderMinutes));
      lines.push("ACTION:DISPLAY");
      lines.push("DESCRIPTION:" + icsEscape("Reminder: " + title));
      lines.push("END:VALARM");
      lines.push("END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    return lines.map(foldLine).join("\r\n") + "\r\n";
  }

  function downloadICS(options) {
    var opts = options || {};
    var text = exportICS(opts);
    var count = (text.match(/BEGIN:VEVENT/g) || []).length;
    if (!count) return { ok: false, error: "There are no events to export." };
    if (typeof Blob === "undefined" || !window.URL || !window.URL.createObjectURL) {
      return { ok: false, error: "This browser cannot create a calendar download." };
    }
    var now = opts.now instanceof Date ? opts.now : new Date(opts.now || Date.now());
    var filename = "arise-calendar-" + dayKey(now) + ".ics";
    var url;
    try {
      var blob = new Blob([text], { type: "text/calendar;charset=utf-8" });
      url = window.URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(function () {
        try {
          window.URL.revokeObjectURL(url);
        } catch {}
      }, 1000);
      return { ok: true, count: count, filename: filename };
    } catch (error) {
      if (url) {
        try {
          window.URL.revokeObjectURL(url);
        } catch {}
      }
      return { ok: false, error: "Could not create the calendar download." };
    }
  }

  /* ------------------------------------------------------- Google links -- */

  function googleCalendarUrl(entry) {
    var times = eventTimes(entry || {});
    if (!times) return "";
    var dates;
    if (times.allDay) {
      dates = dateStamp(times.start) + "/" + dateStamp(times.end);
    } else {
      dates = utcStamp(times.start) + "/" + utcStamp(times.end);
    }
    var params = [
      "action=TEMPLATE",
      "text=" + encodeURIComponent(String((entry && entry.title) || "Arise event")),
      "dates=" + encodeURIComponent(dates),
      "details=" +
        encodeURIComponent(
          String((entry && entry.detail) || "") +
            (entry && entry.source ? "\nSource: " + entry.source : "")
        )
    ];
    return "https://calendar.google.com/calendar/render?" + params.join("&");
  }

  /* ------------------------------------------------------------ reminders -- */

  function isQuiet(date, config) {
    var start = minutesOf(config.quietStart);
    var end = minutesOf(config.quietEnd);
    if (start == null || end == null || start === end) return false;
    var minutes = date.getHours() * 60 + date.getMinutes();
    return start < end ? minutes >= start && minutes < end : minutes >= start || minutes < end;
  }

  function reminderStart(entry, config) {
    var times = eventTimes(entry);
    if (!times) return null;
    if (!times.allDay) return times.start;
    var parts = config.allDayTime.split(":");
    return new Date(
      times.start.getFullYear(),
      times.start.getMonth(),
      times.start.getDate(),
      Number(parts[0]),
      Number(parts[1])
    );
  }

  function notificationBody(entry, start) {
    var when = entry.startTime
      ? entry.startTime + (entry.endTime ? "–" + entry.endTime : "")
      : "All day";
    return when + (entry.source ? " · " + entry.source : "");
  }

  function showNotification(entry, start) {
    if (typeof window.Notification === "undefined") return false;
    if (window.Notification.permission !== "granted") return false;
    var title = String(entry.title || "Upcoming event");
    var options = {
      body: notificationBody(entry, start),
      tag: "arise-" + String(entry.id || title).slice(0, 120)
    };
    try {
      var notification = new window.Notification(title, options);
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

  function checkReminders(options) {
    var config = settings();
    if (!config.enabled) return [];
    if (typeof window.Notification === "undefined") return [];
    if (window.Notification.permission !== "granted") return [];
    var opts = options || {};
    var now = opts.now instanceof Date ? opts.now : new Date(opts.now || Date.now());
    var nowMs = now.getTime();
    var store = readStore();
    var notified = store.notified || {};
    var sent = [];
    var changed = false;

    Object.keys(notified).forEach(function (key) {
      if (nowMs - notified[key] > NOTIFIED_TTL_MS) {
        delete notified[key];
        changed = true;
      }
    });

    eventsFor({ now: now, days: 3 }).forEach(function (entry) {
      var start = reminderStart(entry, config);
      if (!start) return;
      var startMs = start.getTime();
      var triggerMs = startMs - config.leadMinutes * 60000;
      var dedupeKey = String(entry.id || entry.title) + "@" + new Date(triggerMs).toISOString();
      if (notified[dedupeKey]) return;
      if (nowMs < triggerMs || nowMs > startMs + REMINDER_GRACE_MS) return;
      if (isQuiet(now, config)) return;
      if (!showNotification(entry, start)) return;
      notified[dedupeKey] = nowMs;
      changed = true;
      sent.push({
        id: entry.id,
        title: String(entry.title || "Upcoming event"),
        at: now.toISOString(),
        trigger: new Date(triggerMs).toISOString()
      });
    });

    if (changed) {
      store.notified = notified;
      writeStore(store);
    }
    return sent;
  }

  function enableReminders() {
    if (typeof window.Notification === "undefined") {
      return Promise.resolve({
        ok: false,
        error: "Browser notifications are not supported here. Export an .ics file instead."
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
    } catch (error) {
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
      { id: "test", title: "Arise reminders are on", source: "Test notification" },
      new Date()
    );
    return shown ? { ok: true } : { ok: false, error: "The browser did not show a notification." };
  }

  /* ------------------------------------------------------------------- UI -- */

  var panel = null;
  var lastHtml = "";
  var statusMessage = "";

  function permissionLabel() {
    if (typeof window.Notification === "undefined") return "unsupported";
    return String(window.Notification.permission || "default");
  }

  function leadLabel(minutes) {
    if (minutes === 0) return "At event time";
    if (minutes === 1440) return "1 day before";
    if (minutes === 60) return "1 hour before";
    if (minutes === 120) return "2 hours before";
    return minutes + " minutes before";
  }

  function leadOptions(selected) {
    return LEAD_CHOICES.map(function (value) {
      return (
        '<option value="' +
        value +
        '"' +
        (selected === value ? " selected" : "") +
        ">" +
        esc(leadLabel(value)) +
        "</option>"
      );
    }).join("");
  }

  function upcomingHtml(now) {
    var entries = eventsFor({ now: now, days: 30 }).slice(0, 5);
    if (!entries.length)
      return '<p class="ars-empty">No upcoming events to send to Google Calendar.</p>';
    return (
      '<ul class="ars-google-list">' +
      entries
        .map(function (entry) {
          var url = googleCalendarUrl(entry);
          return (
            '<li><span class="ars-google-title">' +
            esc(entry.title) +
            '</span><span class="ars-google-date">' +
            esc(entry.date + (entry.startTime ? " · " + entry.startTime : " · all day")) +
            "</span>" +
            (url
              ? '<a class="ars-google-link" href="' +
                esc(url) +
                '" target="_blank" rel="noopener noreferrer">Add to Google Calendar</a>'
              : "") +
            "</li>"
          );
        })
        .join("") +
      "</ul>"
    );
  }

  function panelHtml(now) {
    var config = settings();
    var permission = permissionLabel();
    var supported = permission !== "unsupported";
    return (
      '<div class="ars-head"><div><h3 class="ars-title">Calendar sync &amp; reminders</h3>' +
      '<p class="ars-sub">Take the next 90 days with you, or let Arise remind you while it is open.</p></div>' +
      '<span class="ars-badge" data-on="' +
      (config.enabled && permission === "granted" ? "true" : "false") +
      '">' +
      (config.enabled && permission === "granted" ? "Reminders on" : "Reminders off") +
      "</span></div>" +
      '<p class="ars-note">Browser reminders work while Arise is open. Export an .ics file to hand the alarms to your calendar app, which can remind you when Arise is closed.</p>' +
      '<div class="ars-actions"><button type="button" class="ars-btn ars-btn-primary" data-ars-action="export">Download .ics</button>' +
      '<button type="button" class="ars-btn" data-ars-action="enable"' +
      (!supported || permission === "denied" ? " disabled" : "") +
      ">" +
      (permission === "granted"
        ? "Browser permission granted"
        : permission === "denied"
          ? "Blocked in browser settings"
          : supported
            ? "Enable browser reminders"
            : "Notifications unsupported") +
      "</button>" +
      (permission === "granted"
        ? '<button type="button" class="ars-btn" data-ars-action="test">Send test</button>'
        : "") +
      "</div>" +
      '<details class="ars-settings"><summary>Reminder timing &amp; quiet hours</summary>' +
      '<form id="ars-settings" class="ars-form">' +
      '<label class="ars-check"><input type="checkbox" name="enabled"' +
      (config.enabled ? " checked" : "") +
      "> Remind me in this browser</label>" +
      '<div class="ars-form-grid">' +
      '<label>Lead time<select name="leadMinutes">' +
      leadOptions(config.leadMinutes) +
      "</select></label>" +
      '<label>All-day events at<input type="time" name="allDayTime" value="' +
      esc(config.allDayTime) +
      '"></label>' +
      '<label>Quiet from<input type="time" name="quietStart" value="' +
      esc(config.quietStart) +
      '"></label>' +
      '<label>Quiet until<input type="time" name="quietEnd" value="' +
      esc(config.quietEnd) +
      '"></label>' +
      '<label>.ics alarm<select name="icsReminderMinutes">' +
      leadOptions(config.icsReminderMinutes) +
      "</select></label>" +
      '</div><div class="ars-form-actions"><button type="submit" class="ars-btn ars-btn-primary">Save reminder settings</button></div>' +
      '<p class="ars-hint">Quiet hours suppress browser alerts; exported calendar alarms follow your calendar app\'s own notification settings.</p>' +
      "</form></details>" +
      '<div class="ars-google"><h4 class="ars-subtitle">Add an upcoming event to Google Calendar</h4>' +
      upcomingHtml(now) +
      "</div>" +
      '<p class="ars-status" role="status" aria-live="polite">' +
      esc(statusMessage) +
      "</p>"
    );
  }

  function ensurePanel() {
    var card = document.getElementById("cal-card");
    if (!card) return null;
    if (!panel || !panel.isConnected || panel.parentElement !== card) {
      panel = document.createElement("div");
      panel.id = "ars-panel";
      panel.className = "ars-panel";
      panel.addEventListener("click", onClick);
      panel.addEventListener("submit", onSubmit);
      card.appendChild(panel);
      lastHtml = "";
    }
    return panel;
  }

  function render(options) {
    var host = ensurePanel();
    if (!host) return;
    var now = (options && options.now) || new Date();
    var html = panelHtml(now);
    if (html === lastHtml) return;
    lastHtml = html;
    host.innerHTML = html;
  }

  function mount(options) {
    var host = ensurePanel();
    if (!host) return false;
    render(options);
    return true;
  }

  function unmount() {
    if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
    panel = null;
    lastHtml = "";
  }

  function onClick(event) {
    var control =
      event.target && event.target.closest ? event.target.closest("[data-ars-action]") : null;
    if (!control) return;
    var action = control.getAttribute("data-ars-action");
    if (action === "export") {
      var result = downloadICS({ now: new Date(), days: 90 });
      statusMessage = result.ok
        ? "Downloaded " +
          result.count +
          " event" +
          (result.count === 1 ? "" : "s") +
          " to " +
          result.filename +
          "."
        : result.error;
      render();
      return;
    }
    if (action === "enable") {
      statusMessage = "Requesting browser permission…";
      render();
      enableReminders().then(function (result) {
        statusMessage = result.ok
          ? "Browser reminders are on. Keep Arise open for these alerts."
          : result.error;
        render();
      });
      return;
    }
    if (action === "test") {
      var test = sendTestNotification();
      statusMessage = test.ok ? "Test notification sent." : test.error;
      render();
    }
  }

  function onSubmit(event) {
    var form = event.target;
    if (!form || form.id !== "ars-settings") return;
    event.preventDefault();
    var data = new FormData(form);
    var wantsEnabled = data.get("enabled") === "on";
    var patch = {
      enabled: wantsEnabled,
      leadMinutes: Number(data.get("leadMinutes")),
      quietStart: data.get("quietStart"),
      quietEnd: data.get("quietEnd"),
      allDayTime: data.get("allDayTime"),
      icsReminderMinutes: Number(data.get("icsReminderMinutes"))
    };
    if (wantsEnabled && permissionLabel() !== "granted") {
      enableReminders().then(function (result) {
        patch.enabled = !!result.ok;
        saveSettings(patch);
        statusMessage = result.ok
          ? "Reminder settings saved and browser reminders enabled."
          : result.error;
        render();
      });
      return;
    }
    var saved = saveSettings(patch);
    statusMessage = saved.ok ? "Reminder settings saved." : saved.error;
    render();
  }

  function refresh(options) {
    render(options);
  }

  /* --------------------------------------------------------------- boot -- */

  var scheduled = null;
  function schedule() {
    if (scheduled) return;
    scheduled = setTimeout(function () {
      scheduled = null;
      render();
    }, 200);
  }

  function start() {
    render();
    if (typeof MutationObserver === "function" && document.body) {
      new MutationObserver(function (records) {
        if (
          panel &&
          records.every(function (record) {
            return panel.contains(record.target);
          })
        ) {
          return;
        }
        schedule();
      }).observe(document.body, { childList: true, subtree: true });
    }
    window.addEventListener("storage", schedule);
    window.setInterval(function () {
      if (document.visibilityState && document.visibilityState === "hidden") return;
      checkReminders();
    }, CHECK_INTERVAL_MS);
  }

  window.AriseCalendarSync = {
    storageKey: STORE_KEY,
    settings: settings,
    saveSettings: saveSettings,
    exportICS: exportICS,
    downloadICS: downloadICS,
    googleCalendarUrl: googleCalendarUrl,
    checkReminders: checkReminders,
    enableReminders: enableReminders,
    sendTestNotification: sendTestNotification,
    mount: mount,
    unmount: unmount,
    refresh: refresh
  };

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
