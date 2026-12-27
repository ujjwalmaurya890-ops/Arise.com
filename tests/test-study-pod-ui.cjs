/**
 * tests/test-study-pod-ui.cjs
 * ---------------------------------------------------------------------------
 * Study Pod client (src/study-pod-widget.js).
 *
 * The server (server/pod.cjs) enforces the rules; this suite proves the client
 * does not undermine them and stays honest when the network is not there:
 *
 *   1. it never calls the API without a signed-in auth bridge;
 *   2. it sends exactly the documented fields, and only for the actions it says;
 *   3. server errors are translated into plain language and nothing is cached as
 *      if it had succeeded;
 *   4. a cached snapshot is labelled with its real age instead of being shown as
 *      live;
 *   5. it owns one storage key, and escaped member/pod names cannot inject HTML;
 *   6. the card mounts on the Dashboard only.
 *
 * Run: node tests/test-study-pod-ui.cjs
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

let passed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) passed += 1;
  else {
    failures.push(label);
    console.error("  FAIL  " + label);
  }
}

const DASH =
  '<div id="arise-main"><header><h1>Dashboard</h1></header><div class="space-y-6"></div></div>';
const LEARNING =
  '<div id="arise-main"><header><h1>Learning</h1></header><div class="space-y-6"></div></div>';

function podPayload(overrides) {
  const base = {
    id: "pod_1",
    name: "Placement Pod",
    owner: true,
    memberCount: 2,
    maxMembers: 5,
    serverDay: "2026-12-27",
    members: [
      {
        displayName: "Asha",
        joinedAt: "2026-12-20T10:00:00.000Z",
        you: true,
        today: {
          commitment: "Two B+ tree problems",
          done: true,
          minutes: 45,
          updatedAt: "2026-12-27T10:00:00.000Z"
        },
        week: [
          { day: "2026-12-21", done: true, minutes: 30 },
          { day: "2026-12-22", done: false, minutes: 0 },
          { day: "2026-12-23", done: true, minutes: 60 },
          { day: "2026-12-24", done: true, minutes: 20 },
          { day: "2026-12-25", done: false, minutes: 0 },
          { day: "2026-12-26", done: true, minutes: 45 },
          { day: "2026-12-27", done: true, minutes: 45 }
        ]
      },
      {
        displayName: "Bilal",
        joinedAt: "2026-12-21T10:00:00.000Z",
        you: false,
        today: null,
        week: [{ day: "2026-12-27", done: false, minutes: 0 }]
      }
    ]
  };
  return Object.assign({ pod: base, serverDay: "2026-12-27" }, overrides || {});
}

function response(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status: status,
    json: async () => body
  };
}

function boot(options) {
  const opts = options || {};
  const dom = new JSDOM("<!doctype html><html><body>" + (opts.body || DASH) + "</body></html>", {
    url: "https://arise.test/",
    runScripts: "outside-only",
    pretendToBeVisual: true
  });
  const w = dom.window;
  w.confirm = () => true;
  for (const [key, value] of Object.entries(opts.storage || {})) {
    w.localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  }
  w.eval(read("src/study-pod-widget.js"));
  const calls = [];
  if (opts.fetch) {
    w.AriseAuth = {
      fetch: async (url, init) => {
        calls.push({ url: url, init: init });
        return opts.fetch(url, init, calls.length);
      }
    };
  }
  return { w, dom, calls };
}

async function flush() {
  await new Promise(resolve => setTimeout(resolve, 20));
}

async function run() {
  /* ------------------------------------------- 1. no auth, no network call */
  {
    const { w, dom } = boot({});
    const pod = w.AriseStudyPod;
    ok(
      !!pod && pod.storageKey === "arise-study-pod-v1",
      "the client exposes its single storage key"
    );
    ok(pod.api === "/api/pod", "the client targets the same-origin pod route");
    pod.mount();
    ok(!!w.document.querySelector("#study-pod-card"), "the card mounts on the Dashboard");
    const result = await pod.refresh();
    ok(
      result === null,
      "refresh without an auth bridge resolves without a pod, not with fake data"
    );
    ok(
      /Sign in with your approved Google account/.test(
        w.document.querySelector("#study-pod-card").textContent
      ),
      "the signed-out state explains what is required"
    );
    dom.window.close();
  }

  /* ----------------------------------------------- 2. create and render */
  {
    const { w, dom, calls } = boot({
      fetch: async (url, init) => {
        if (init.method === "GET") return response(200, { pod: null, serverDay: "2026-12-27" });
        const body = init.body ? JSON.parse(init.body) : {};
        return response(
          200,
          Object.assign(podPayload(), body.action === "create" ? { inviteCode: "ABCD2345" } : {})
        );
      }
    });
    const pod = w.AriseStudyPod;
    pod.mount();
    await flush();
    ok(calls.length === 1 && calls[0].init.method === "GET", "mounting loads state with a GET");
    ok(!("body" in calls[0].init) || calls[0].init.body == null, "a GET sends no body");
    ok(
      /No pod yet/.test(w.document.querySelector("#study-pod-card").textContent),
      "an empty pod list is shown as empty"
    );

    const created = await pod.create({ name: "  Placement   Pod ", displayName: "Asha" });
    const post = calls[calls.length - 1];
    const body = JSON.parse(post.init.body);
    ok(
      post.init.method === "POST" && body.action === "create",
      "create posts the documented action"
    );
    ok(body.name === "Placement Pod" && body.displayName === "Asha", "create trims its input");
    ok(
      Object.keys(body).sort().join(",") === "action,displayName,name",
      "create sends only its documented fields"
    );
    ok(!!created, "the created pod is returned to the caller");
    await flush();

    const card = w.document.querySelector("#study-pod-card");
    ok(/Placement Pod/.test(card.textContent), "the pod name renders");
    ok(/2 of 5 members/.test(card.textContent), "the member cap from the server is shown");
    ok(/Two B\+ tree problems/.test(card.textContent), "the member's commitment renders");
    ok(card.querySelectorAll(".sp-member").length === 2, "every member gets a row");
    ok(
      card.querySelectorAll(".sp-day").length === 8,
      "the seven-day grid is drawn from the days the server returned, no more"
    );
    const store = JSON.parse(w.localStorage.getItem("arise-study-pod-v1"));
    ok(store.lastState && store.lastState.id === "pod_1", "the last successful state is cached");
    ok(
      store.inviteCode === "ABCD2345",
      "the invite code from creation is kept locally for sharing"
    );
    dom.window.close();
  }

  /* -------------------------------------------- 3. error translation */
  {
    const { w, dom } = boot({
      fetch: async (url, init) => {
        const body = init.body ? JSON.parse(init.body) : {};
        if (body.action === "join") return response(409, { error: "pod-full" });
        if (body.action === "checkin") return response(400, { error: "invalid-day" });
        return response(401, { error: "sign-in-required" });
      }
    });
    const pod = w.AriseStudyPod;
    pod.mount();
    await flush();
    ok(
      /Sign in with your approved Google account/.test(
        w.document.querySelector("#study-pod-card").textContent
      ),
      "a 401 is translated"
    );

    const join = await pod.join({ code: "abcd2345", displayName: "Asha" });
    ok(join === null, "a failed join returns null");
    const afterJoin = w.document.querySelector("#study-pod-card").textContent;
    ok(/already has five members/.test(afterJoin), "a full pod is explained in plain language");

    const checkin = await pod.checkIn({
      day: "2026-12-27",
      commitment: "x",
      done: true,
      minutes: 30
    });
    ok(checkin === null, "a failed check-in returns null");
    ok(
      /rejected that date/.test(w.document.querySelector("#study-pod-card").textContent),
      "an invalid day is explained"
    );
    const store = JSON.parse(w.localStorage.getItem("arise-study-pod-v1"));
    ok(!store.lastState, "a failed request is not cached as a pod state");
    dom.window.close();
  }

  /* ----------------------------------------- 4. check-in field contract */
  {
    const { w, dom, calls } = boot({
      fetch: async () => response(200, podPayload())
    });
    const pod = w.AriseStudyPod;
    await pod.create({ name: "Pod", displayName: "Asha" });
    await pod.checkIn({ day: "2026-12-27", commitment: "  Revision  ", done: true, minutes: 900 });
    const body = JSON.parse(calls[calls.length - 1].init.body);
    ok(body.action === "checkin" && body.day === "2026-12-27", "check-in sends the server day");
    ok(body.commitment === "Revision", "commitment text is normalised");
    ok(body.minutes === 720, "minutes are clamped before leaving the browser");
    ok(
      Object.keys(body).sort().join(",") === "action,commitment,day,done,minutes",
      "check-in sends only its documented fields"
    );
    dom.window.close();
  }

  /* --------------------------------------------- 5. cached offline state */
  {
    const cached = podPayload().pod;
    const { w, dom } = boot({
      storage: {
        "arise-study-pod-v1": {
          schemaVersion: 1,
          podId: "pod_1",
          inviteCode: "ABCD2345",
          podName: "Placement Pod",
          displayName: "Asha",
          lastState: cached,
          lastFetchedAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
          lastError: ""
        }
      },
      fetch: async () => {
        throw new Error("network down");
      }
    });
    const pod = w.AriseStudyPod;
    pod.mount();
    await flush();
    const card = w.document.querySelector("#study-pod-card");
    ok(
      /Last synced 3 h ago/.test(card.textContent),
      "a cached snapshot is labelled with its real age"
    );
    ok(
      /could not be reached|offline/i.test(card.textContent),
      "a failed refresh is reported, not hidden"
    );
    ok(/Placement Pod/.test(card.textContent), "the cached pod stays visible offline");
    dom.window.close();
  }

  /* ------------------------------------------------- 6. leave and dissolve */
  {
    const { w, dom } = boot({ fetch: async () => response(200, podPayload()) });
    const pod = w.AriseStudyPod;
    await pod.create({ name: "Pod", displayName: "Asha" });
    await pod.leave();
    const store = JSON.parse(w.localStorage.getItem("arise-study-pod-v1"));
    ok(
      !store.lastState && !store.inviteCode && !store.podId,
      "leaving clears the cached pod and invite code"
    );
    ok(
      /left the pod/.test(w.document.querySelector("#study-pod-card").textContent),
      "leaving is confirmed in the UI"
    );
    dom.window.close();
  }

  /* ----------------------------------------------- 7. escaping and mounting */
  {
    const hostile = podPayload();
    hostile.pod.name = '<img src=x onerror="window.__pwned=true">';
    hostile.pod.members[0].displayName = "<script>window.__pwned=true</script>";
    const { w, dom } = boot({ fetch: async () => response(200, hostile) });
    const pod = w.AriseStudyPod;
    await pod.create({ name: "x", displayName: "y" });
    await flush();
    const card = w.document.querySelector("#study-pod-card");
    ok(
      !card.querySelector("img") && !card.querySelector("script"),
      "hostile pod or member names are escaped"
    );
    ok(w.__pwned !== true, "no injected handler executed");

    const learning = boot({ body: LEARNING });
    learning.w.AriseStudyPod.mount();
    ok(
      !learning.w.document.querySelector("#study-pod-card"),
      "the card does not mount outside the Dashboard"
    );
    dom.window.close();
    learning.dom.window.close();
  }

  /* ------------------------------------------ 8. single storage key */
  {
    const { w, dom } = boot({ fetch: async () => response(200, podPayload()) });
    const pod = w.AriseStudyPod;
    await pod.create({ name: "Pod", displayName: "Asha" });
    const keys = Object.keys(w.localStorage);
    ok(keys.length === 1 && keys[0] === "arise-study-pod-v1", "the client writes only its own key");
    dom.window.close();
  }

  console.log(
    "\nStudy Pod client: " +
      passed +
      " assertion" +
      (passed === 1 ? "" : "s") +
      " passed" +
      (failures.length ? ", " + failures.length + " failed" : "")
  );
  if (failures.length) {
    console.error(failures.map(label => " - " + label).join("\n"));
    process.exit(1);
  }
}

run().catch(error => {
  console.error(error);
  process.exit(1);
});
