/* ==========================================================================
   Study Pod (src/study-pod-widget.js)
   --------------------------------------------------------------------------
   Arise is a closed multi-account workspace (approved Google accounts only)
   where every store is UID-isolated. That isolation is deliberate, but it also
   meant two classmates on the same deployment could not see whether the other
   kept their weekly promise.

   A Study Pod is an explicit, opt-in exception that shares derived numbers
   only. It is the only feature in this repository that reads another account's
   data, so the client half is deliberately small and the server half
   (server/pod.cjs) enforces every rule:

     shared     display name, joined date, commitment text, done flag, minutes,
                last 7 days
     never      notes, problem names, applications, focus session details,
                email, uid

   The client owns one key:

     arise-study-pod-v1 (schemaVersion 1)
       podId, inviteCode (shown once, kept locally for sharing), podName,
       displayName, lastState (for an honest offline view), lastFetchedAt,
       lastError

   Public API (window.AriseStudyPod)
   ---------------------------------
     storageKey
     state()                     cached pod snapshot (never invented)
     refresh({ signal })         GET /api/pod
     create({ name, displayName })
     join({ code, displayName })
     checkIn({ day, commitment, done, minutes })
     leave() / dissolve()
     mount() / unmount() / refreshCard() / open()
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseStudyPod) return;

  var STORE_KEY = "arise-study-pod-v1";
  var SCHEMA_VERSION = 1;
  var API = "/api/pod";
  var ROOT_ID = "study-pod-card";
  var MAX_COMMITMENT = 120;

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function oneLine(value, max) {
    return String(value == null ? "" : value)
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max);
  }

  function readStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return blankStore();
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? normalizeStore(parsed) : blankStore();
    } catch (error) {
      return blankStore();
    }
  }

  function blankStore() {
    return {
      schemaVersion: SCHEMA_VERSION,
      podId: "",
      inviteCode: "",
      podName: "",
      displayName: "",
      lastState: null,
      lastFetchedAt: null,
      lastError: ""
    };
  }

  function normalizeMember(raw) {
    if (!raw || typeof raw !== "object") return null;
    var week = Array.isArray(raw.week) ? raw.week.slice(-7) : [];
    return {
      displayName: oneLine(raw.displayName, 40) || "Teammate",
      joinedAt: typeof raw.joinedAt === "string" ? raw.joinedAt : null,
      you: raw.you === true,
      today:
        raw.today && typeof raw.today === "object"
          ? {
              commitment: oneLine(raw.today.commitment, MAX_COMMITMENT),
              done: raw.today.done === true,
              minutes: Math.min(720, Math.max(0, Math.round(Number(raw.today.minutes) || 0))),
              updatedAt: typeof raw.today.updatedAt === "string" ? raw.today.updatedAt : null
            }
          : null,
      week: week
        .map(function (entry) {
          if (!entry || typeof entry !== "object") return null;
          return {
            day: typeof entry.day === "string" ? entry.day.slice(0, 10) : "",
            done: entry.done === true,
            minutes: Math.min(720, Math.max(0, Math.round(Number(entry.minutes) || 0)))
          };
        })
        .filter(Boolean)
    };
  }

  function normalizePod(raw) {
    if (!raw || typeof raw !== "object") return null;
    var members = (Array.isArray(raw.members) ? raw.members : [])
      .map(normalizeMember)
      .filter(Boolean);
    if (!raw.id || !members.length) return null;
    return {
      id: String(raw.id).slice(0, 60),
      name: oneLine(raw.name, 40) || "Study Pod",
      owner: raw.owner === true,
      memberCount: members.length,
      maxMembers: Math.min(6, Math.max(1, Math.round(Number(raw.maxMembers) || 5))),
      members: members,
      serverDay: typeof raw.serverDay === "string" ? raw.serverDay.slice(0, 10) : ""
    };
  }

  function normalizeStore(raw) {
    var store = blankStore();
    store.podId = typeof raw.podId === "string" ? raw.podId.slice(0, 60) : "";
    store.inviteCode = typeof raw.inviteCode === "string" ? raw.inviteCode.slice(0, 12) : "";
    store.podName = oneLine(raw.podName, 40);
    store.displayName = oneLine(raw.displayName, 40);
    store.lastState = normalizePod(raw.lastState);
    store.lastFetchedAt = typeof raw.lastFetchedAt === "string" ? raw.lastFetchedAt : null;
    store.lastError = typeof raw.lastError === "string" ? raw.lastError.slice(0, 200) : "";
    return store;
  }

  function persist(patch) {
    var store = readStore();
    Object.keys(patch || {}).forEach(function (key) {
      if (key in store) store[key] = patch[key];
    });
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
      return true;
    } catch (error) {
      state.message = "Could not save the pod cache: browser storage is full.";
      state.tone = "danger";
      return false;
    }
  }

  /* ---------------------------------------------------------------- network */

  function describeError(status, body) {
    var code = body && body.error ? String(body.error) : "";
    if (status === 401 || status === 403)
      return "Sign in with your approved Google account to use Study Pod.";
    if (status === 429) return "Too many pod actions just now. Try again in a minute.";
    if (code === "pod-full") return "That pod already has five members.";
    if (code === "already-in-pod") return "This account is already in a pod. Leave it first.";
    if (code === "invalid-code") return "That invite code does not match an active pod.";
    if (code === "invalid-day")
      return "The server rejected that date. Check your device date and try again.";
    if (code === "invalid-name") return "Give the pod a name of 1-40 characters.";
    if (code === "not-in-pod") return "This account is not in a pod.";
    if (code === "owner-only") return "Only the pod owner can dissolve a pod.";
    if (status === 503)
      return "Study Pod is not configured on this deployment. Nothing else is affected.";
    return "The pod request failed (" + status + "). Nothing was changed.";
  }

  function authFetch(path, options) {
    if (!window.AriseAuth || typeof window.AriseAuth.fetch !== "function") {
      var missing = new Error("Sign in with your approved Google account to use Study Pod.");
      missing.authRequired = true;
      return Promise.reject(missing);
    }
    return window.AriseAuth.fetch(path, options);
  }

  function request(options) {
    var opts = options || {};
    var init = { method: opts.method || "GET" };
    if (opts.body !== undefined) {
      init.method = "POST";
      init.headers = { "content-type": "application/json" };
      init.body = JSON.stringify(opts.body);
    }
    if (opts.signal) init.signal = opts.signal;
    return Promise.resolve()
      .then(function () {
        return authFetch(API, init);
      })
      .then(function (response) {
        return Promise.resolve(
          response.json().catch(function () {
            return {};
          })
        ).then(function (data) {
          if (!response.ok) {
            var error = new Error(describeError(response.status, data));
            error.status = response.status;
            error.code = data && data.error;
            throw error;
          }
          return data;
        });
      })
      .catch(function (error) {
        if (error && error.name === "AbortError") throw error;
        if (error && (error.status || error.authRequired)) throw error;
        throw new Error(
          navigator && navigator.onLine === false
            ? "You are offline. The pod will refresh when the connection returns."
            : "Study Pod could not be reached. Your workspace is unaffected."
        );
      });
  }

  function applyPod(payload) {
    var pod = normalizePod(payload && payload.pod);
    persist({
      podId: pod ? pod.id : "",
      podName: pod ? pod.name : "",
      lastState: pod,
      lastFetchedAt: new Date().toISOString(),
      lastError: ""
    });
    return pod;
  }

  function refresh(options) {
    var opts = options || {};
    state.busy = true;
    render();
    return request({ signal: opts.signal })
      .then(function (payload) {
        var pod = applyPod(payload);
        state.busy = false;
        state.message = pod ? "Pod up to date." : "No pod yet. Create or join one below.";
        state.tone = pod ? "success" : "muted";
        render();
        return pod;
      })
      .catch(function (error) {
        if (error && error.name === "AbortError") return null;
        state.busy = false;
        state.message = error.message;
        state.tone = "danger";
        persist({ lastError: error.message });
        render();
        return null;
      });
  }

  function create(input) {
    var body = {
      action: "create",
      name: oneLine(input && input.name, 40),
      displayName: oneLine(input && input.displayName, 40)
    };
    return mutate(body, function (payload) {
      persist({ inviteCode: payload.inviteCode || "", displayName: body.displayName });
      return "Pod created. Share the invite code — it is shown only on this device.";
    });
  }

  function join(input) {
    var body = {
      action: "join",
      code: oneLine(input && input.code, 12).toUpperCase(),
      displayName: oneLine(input && input.displayName, 40)
    };
    return mutate(body, function () {
      persist({ inviteCode: body.code, displayName: body.displayName });
      return "Joined. The pod’s last seven days are loaded below.";
    });
  }

  function checkIn(input) {
    var source = input || {};
    var body = {
      action: "checkin",
      day: oneLine(source.day, 10),
      commitment: oneLine(source.commitment, MAX_COMMITMENT),
      done: source.done === true,
      minutes: Math.min(720, Math.max(0, Math.round(Number(source.minutes) || 0)))
    };
    return mutate(body, function () {
      return "Today’s check-in saved. Only the numbers you see are shared.";
    });
  }

  function leave() {
    return mutate({ action: "leave" }, function () {
      persist({ inviteCode: "", lastState: null, podId: "", podName: "" });
      return "You left the pod. Your check-ins were removed with your membership.";
    });
  }

  function dissolve() {
    return mutate({ action: "dissolve" }, function () {
      persist({ inviteCode: "", lastState: null, podId: "", podName: "" });
      return "Pod dissolved. Every member’s membership record was deleted.";
    });
  }

  function mutate(body, okMessage) {
    state.busy = true;
    render();
    return request({ body: body })
      .then(function (payload) {
        applyPod(payload);
        state.busy = false;
        state.message = typeof okMessage === "function" ? okMessage(payload) : "Saved.";
        state.tone = "success";
        render();
        return payload;
      })
      .catch(function (error) {
        state.busy = false;
        state.message = error.message;
        state.tone = "danger";
        persist({ lastError: error.message });
        render();
        return null;
      });
  }

  function stateSnapshot() {
    return readStore();
  }

  /* --------------------------------------------------------------------- UI */

  var state = { busy: false, message: "", tone: "muted", mode: "idle" };
  var mounted = null;
  var lastSignature = "";
  var abortController = null;
  var lastAutoRefreshAt = 0;

  function routeWantsCard() {
    var main = document.getElementById("arise-main");
    var heading = main && main.querySelector("header h1");
    if (!heading) return false;
    return /dashboard/i.test(heading.textContent || "");
  }

  function stack() {
    var main = document.getElementById("arise-main");
    if (!main) return null;
    return (
      main.querySelector(".space-y-6") ||
      main.querySelector(".space-y-5") ||
      (function () {
        var routeState = main.querySelector(":scope > div.flex-1 > .arise-route-state");
        return routeState ? routeState.firstElementChild : null;
      })()
    );
  }

  function runMuted(fn) {
    var bus = window.__ARISE_MUTATION_BUS__;
    if (bus && typeof bus.mute === "function") return bus.mute(fn);
    return fn();
  }

  function relativeTime(iso) {
    if (!iso) return "never";
    var then = new Date(iso).getTime();
    if (!isFinite(then)) return "unknown";
    var minutes = Math.round((Date.now() - then) / 60000);
    if (minutes < 1) return "just now";
    if (minutes < 60) return minutes + " min ago";
    var hours = Math.round(minutes / 60);
    if (hours < 24) return hours + " h ago";
    return Math.round(hours / 24) + " d ago";
  }

  function weekGridHtml(member) {
    var cells = member.week
      .map(function (entry) {
        var tone = entry.done ? "done" : entry.minutes ? "partial" : "empty";
        return (
          '<span class="sp-day" data-tone="' +
          tone +
          '" title="' +
          escapeHtml(
            entry.day +
              ": " +
              (entry.done ? "done" : entry.minutes ? "partial" : "no check-in") +
              (entry.minutes ? ", " + entry.minutes + " min" : "")
          ) +
          '" aria-label="' +
          escapeHtml(entry.day + " " + (entry.done ? "done" : "not done")) +
          '"></span>'
        );
      })
      .join("");
    var total = member.week.reduce(function (sum, entry) {
      return sum + (entry.minutes || 0);
    }, 0);
    return (
      '<div class="sp-week"><div class="sp-days" role="img" aria-label="Last seven days">' +
      cells +
      '</div><span class="sp-dim sp-small">' +
      total +
      " min</span></div>"
    );
  }

  function membersHtml(pod) {
    return (
      '<ul class="sp-members">' +
      pod.members
        .map(function (member) {
          return (
            '<li class="sp-member">' +
            '<div class="sp-member-head"><strong>' +
            escapeHtml(member.displayName) +
            (member.you ? ' <span class="sp-you">you</span>' : "") +
            "</strong>" +
            (member.today && member.today.done
              ? '<span class="sp-chip sp-chip-done">checked in</span>'
              : '<span class="sp-chip">no check-in today</span>') +
            "</div>" +
            (member.today && member.today.commitment
              ? '<p class="sp-commitment">' + escapeHtml(member.today.commitment) + "</p>"
              : "") +
            weekGridHtml(member) +
            "</li>"
          );
        })
        .join("") +
      "</ul>"
    );
  }

  function myCheckin(pod) {
    var mine = pod.members.filter(function (member) {
      return member.you;
    })[0];
    return (mine && mine.today) || null;
  }

  function podHtml(pod, store) {
    var today = myCheckin(pod);
    var day = pod.serverDay || new Date().toISOString().slice(0, 10);
    return (
      '<div class="sp-pod-head"><div><div class="sp-pod-name">' +
      escapeHtml(pod.name) +
      '</div><div class="sp-dim sp-small">' +
      pod.memberCount +
      " of " +
      pod.maxMembers +
      " members · server day " +
      escapeHtml(day) +
      (pod.owner ? " · you own this pod" : "") +
      "</div></div>" +
      '<button type="button" class="sp-btn" data-sp-action="refresh"' +
      (state.busy ? " disabled" : "") +
      ">Refresh</button></div>" +
      (store.inviteCode
        ? '<div class="sp-invite"><div><div class="sp-dim sp-small">Invite code (shown only on this device)</div>' +
          '<code class="sp-code">' +
          escapeHtml(store.inviteCode) +
          "</code></div>" +
          '<button type="button" class="sp-btn" data-sp-action="copy-code">Copy</button></div>'
        : '<p class="sp-dim sp-small">No invite code stored on this device. A new code is only issued when a pod is created.</p>') +
      '<form class="sp-checkin" data-sp-form="checkin">' +
      '<div class="sp-checkin-head"><strong>Today’s check-in</strong><label class="sp-check"><input type="checkbox" data-sp-done' +
      (today && today.done ? " checked" : "") +
      "> Done</label></div>" +
      '<label class="sp-label">What did you commit to?<input type="text" maxlength="120" data-sp-commitment value="' +
      escapeHtml(today ? today.commitment : "") +
      '" placeholder="e.g. Two B+ tree problems and 45 minutes of revision"></label>' +
      '<label class="sp-label">Minutes<input type="number" min="0" max="720" step="5" data-sp-minutes value="' +
      (today ? today.minutes : 0) +
      '"></label>' +
      '<button type="submit" class="sp-btn sp-btn-primary"' +
      (state.busy ? " disabled" : "") +
      ">Save check-in</button>" +
      '<input type="hidden" data-sp-day value="' +
      escapeHtml(day) +
      '">' +
      "</form>" +
      '<h3 class="sp-h3">This week</h3>' +
      membersHtml(pod) +
      '<div class="sp-actions">' +
      '<button type="button" class="sp-btn sp-btn-danger" data-sp-action="leave"' +
      (state.busy ? " disabled" : "") +
      ">Leave pod</button>" +
      (pod.owner
        ? '<button type="button" class="sp-btn sp-btn-danger" data-sp-action="dissolve"' +
          (state.busy ? " disabled" : "") +
          ">Dissolve pod</button>"
        : "") +
      "</div>" +
      '<p class="sp-dim sp-small">Leaving deletes your membership and check-ins. ' +
      (pod.owner ? "Dissolving removes the pod for everyone. " : "") +
      "Arise never re-shares this data outside the pod.</p>"
    );
  }

  function emptyHtml(store) {
    var mode = state.mode;
    return (
      '<p class="sp-intro">A pod is a small accountability group inside this deployment. ' +
      "It shares your display name, today’s commitment, whether you did it, minutes and the last seven days. " +
      "It never shares notes, problems, applications or your email.</p>" +
      // Shared ARISE pill rail + segmented-control semantics (role=group with
      // aria-pressed), so hover, focus and 44px touch targets come from
      // styles/widget-nav.css instead of a second tab implementation.
      '<div class="wnav sp-tabs" role="group" aria-label="Create or join a pod">' +
      '<button type="button" class="wnav-pill' +
      (mode !== "join" ? " wnav-pill-active" : "") +
      '" aria-pressed="' +
      (mode !== "join") +
      '" data-sp-action="mode-create">Create</button>' +
      '<button type="button" class="wnav-pill' +
      (mode === "join" ? " wnav-pill-active" : "") +
      '" aria-pressed="' +
      (mode === "join") +
      '" data-sp-action="mode-join">Join</button></div>' +
      (mode === "join"
        ? '<form class="sp-form" data-sp-form="join">' +
          '<label class="sp-label">Invite code<input type="text" maxlength="8" data-sp-code placeholder="ABCD2345" autocomplete="off" spellcheck="false" required></label>' +
          '<label class="sp-label">Display name in the pod<input type="text" maxlength="40" data-sp-display value="' +
          escapeHtml(store.displayName) +
          '" placeholder="How teammates see you"></label>' +
          '<button type="submit" class="sp-btn sp-btn-primary"' +
          (state.busy ? " disabled" : "") +
          ">Join pod</button></form>"
        : '<form class="sp-form" data-sp-form="create">' +
          '<label class="sp-label">Pod name<input type="text" maxlength="40" data-sp-name placeholder="Placement Pod 2027" required></label>' +
          '<label class="sp-label">Display name in the pod<input type="text" maxlength="40" data-sp-display value="' +
          escapeHtml(store.displayName) +
          '" placeholder="How teammates see you"></label>' +
          '<button type="submit" class="sp-btn sp-btn-primary"' +
          (state.busy ? " disabled" : "") +
          ">Create pod</button></form>") +
      '<p class="sp-dim sp-small">Sign-in is still required, and only the five approved accounts can join. ' +
      "A pod holds at most five people.</p>"
    );
  }

  function shellHtml() {
    var store = readStore();
    var pod = store.lastState;
    var cachedNote =
      !pod || !store.lastFetchedAt
        ? ""
        : '<span class="sp-dim sp-small">Last synced ' +
          escapeHtml(relativeTime(store.lastFetchedAt)) +
          "</span>";
    return (
      '<div class="sp-head"><div><h2 class="sp-title" id="sp-title">Study Pod</h2>' +
      '<p class="sp-sub">Opt-in accountability with the other approved accounts on this deployment. Derived numbers only.</p></div>' +
      (cachedNote ? '<div class="sp-sync">' + cachedNote + "</div>" : "") +
      "</div>" +
      (state.message
        ? '<p class="sp-notice" data-tone="' +
          escapeHtml(state.tone) +
          '" role="status" aria-live="polite">' +
          escapeHtml(state.message) +
          "</p>"
        : "") +
      (state.busy
        ? '<div class="ars-progress sp-progress" data-mode="indeterminate" role="progressbar" aria-label="Contacting the pod service"><div class="ars-progress-track"><div class="ars-progress-fill"></div></div></div>'
        : "") +
      (pod ? podHtml(pod, store) : emptyHtml(store))
    );
  }

  function signature() {
    var store = readStore();
    return [
      state.busy ? "busy" : "idle",
      state.message,
      state.tone,
      state.mode,
      store.podId,
      store.inviteCode,
      store.lastFetchedAt,
      store.lastState ? store.lastState.memberCount : 0,
      store.lastState
        ? JSON.stringify(
            store.lastState.members.map(function (member) {
              return [
                member.displayName,
                member.today ? member.today.done + "|" + member.today.minutes : "",
                member.week
              ];
            })
          )
        : "none"
    ].join("|");
  }

  function render() {
    if (!mounted) return;
    var body = mounted.querySelector(".sp-shell");
    if (!body) return;
    var sig = signature();
    if (sig === lastSignature && body.childElementCount) return;
    lastSignature = sig;
    var html = shellHtml();
    runMuted(function () {
      body.innerHTML = html;
    });
  }

  function refreshCard() {
    lastSignature = "";
    render();
  }

  function onSubmit(event) {
    var form = event.target && event.target.closest ? event.target.closest("[data-sp-form]") : null;
    if (!form) return;
    event.preventDefault();
    var kind = form.getAttribute("data-sp-form");
    if (kind === "create") {
      create({
        name: form.querySelector("[data-sp-name]")
          ? form.querySelector("[data-sp-name]").value
          : "",
        displayName: form.querySelector("[data-sp-display]")
          ? form.querySelector("[data-sp-display]").value
          : ""
      });
      return;
    }
    if (kind === "join") {
      join({
        code: form.querySelector("[data-sp-code]")
          ? form.querySelector("[data-sp-code]").value
          : "",
        displayName: form.querySelector("[data-sp-display]")
          ? form.querySelector("[data-sp-display]").value
          : ""
      });
      return;
    }
    if (kind === "checkin") {
      checkIn({
        day: form.querySelector("[data-sp-day]") ? form.querySelector("[data-sp-day]").value : "",
        commitment: form.querySelector("[data-sp-commitment]")
          ? form.querySelector("[data-sp-commitment]").value
          : "",
        done: !!(
          form.querySelector("[data-sp-done]") && form.querySelector("[data-sp-done]").checked
        ),
        minutes: form.querySelector("[data-sp-minutes]")
          ? form.querySelector("[data-sp-minutes]").value
          : 0
      });
    }
  }

  function onClick(event) {
    var control =
      event.target && event.target.closest ? event.target.closest("[data-sp-action]") : null;
    if (!control || !mounted || !mounted.contains(control)) return;
    var action = control.getAttribute("data-sp-action");
    if (action === "mode-create" || action === "mode-join") {
      state.mode = action === "mode-join" ? "join" : "idle";
      refreshCard();
      return;
    }
    if (action === "refresh") {
      refresh();
      return;
    }
    if (action === "copy-code") {
      var store = readStore();
      if (!store.inviteCode) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(store.inviteCode).then(
          function () {
            state.message = "Invite code copied. Share it in person, not in a public channel.";
            state.tone = "success";
            refreshCard();
          },
          function () {
            state.message = "Could not copy automatically. The code is shown above.";
            state.tone = "danger";
            refreshCard();
          }
        );
      } else {
        state.message =
          "Clipboard access is unavailable. Select the code above and copy it manually.";
        state.tone = "muted";
        refreshCard();
      }
      return;
    }
    if (action === "leave") {
      if (!window.confirm("Leave this pod? Your check-ins are deleted with your membership."))
        return;
      leave();
      return;
    }
    if (action === "dissolve") {
      if (!window.confirm("Dissolve this pod for everyone? This cannot be undone.")) return;
      dissolve();
    }
  }

  function mount() {
    if (!routeWantsCard()) return false;
    var host = stack();
    if (!host) return false;
    if (!mounted || !mounted.isConnected) {
      mounted = document.createElement("section");
      mounted.id = ROOT_ID;
      mounted.className = "glass-card rounded-2xl p-5 sp-card";
      mounted.setAttribute("aria-labelledby", "sp-title");
      mounted.setAttribute("data-arise-bus-idle", "1");
      mounted.innerHTML = '<div class="sp-shell"></div>';
      mounted.addEventListener("click", onClick);
      mounted.addEventListener("submit", onSubmit);
      lastSignature = "";
    }
    if (mounted.parentElement !== host) {
      runMuted(function () {
        host.appendChild(mounted);
      });
    }
    render();
    maybeAutoRefresh();
    return true;
  }

  // Loads the real state the first time the card appears on the Dashboard and
  // then at most once a minute, so a MutationObserver tick storm cannot turn
  // into a request storm. Failures still update lastAutoRefreshAt, which is kept
  // in memory only: a signed-out reload always tries again.
  function maybeAutoRefresh() {
    if (!window.AriseAuth || typeof window.AriseAuth.fetch !== "function") return;
    if (state.busy) return;
    var now = Date.now();
    if (lastAutoRefreshAt && now - lastAutoRefreshAt < 60000) return;
    lastAutoRefreshAt = now;
    if (abortController) abortController.abort();
    abortController = typeof AbortController === "function" ? new AbortController() : null;
    refresh({ signal: abortController ? abortController.signal : undefined });
  }

  function unmount() {
    if (abortController) {
      try {
        abortController.abort();
      } catch (error) {
        /* nothing to abort */
      }
      abortController = null;
    }
    if (mounted && mounted.parentNode) {
      runMuted(function () {
        if (mounted && mounted.parentNode) mounted.parentNode.removeChild(mounted);
      });
    }
    mounted = null;
    lastSignature = "";
    lastAutoRefreshAt = 0;
  }

  function reduceMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (error) {
      return false;
    }
  }

  function open() {
    var host = stack();
    if (host && (!mounted || !mounted.isConnected)) mount();
    if (mounted && mounted.scrollIntoView) {
      try {
        mounted.scrollIntoView({
          block: "center",
          behavior: reduceMotion() ? "auto" : "smooth"
        });
      } catch (error) {
        mounted.scrollIntoView();
      }
    }
    return !!mounted;
  }

  /* ------------------------------------------------------------------ boot */

  var pending = null;

  function tick() {
    try {
      if (routeWantsCard()) mount();
      else if (mounted && mounted.isConnected) unmount();
    } catch (error) {
      if (window.__ariseReportWidgetError) window.__ariseReportWidgetError("study-pod", error);
    }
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

  window.AriseStudyPod = {
    storageKey: STORE_KEY,
    apiVersion: 1,
    api: API,
    state: stateSnapshot,
    refresh: refresh,
    create: create,
    join: join,
    checkIn: checkIn,
    leave: leave,
    dissolve: dissolve,
    mount: mount,
    unmount: unmount,
    refreshCard: refreshCard,
    open: open
  };

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
