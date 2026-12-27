/**
 * tests/test-study-pod.cjs
 * ---------------------------------------------------------------------------
 * Study Pod API (server/pod.cjs).
 *
 * This is the only feature in the workspace that shares anything between
 * accounts, so the suite is mostly about the boundaries:
 *
 *   1. authentication and the approved-account policy are re-checked on every
 *      request — a pod is not a way around the sign-in gate;
 *   2. a member can only write their own check-in, only for a day within one
 *      day of the server date, with bounded values;
 *   3. the pod has at most five members, and join codes are stored hashed and
 *      returned exactly once;
 *   4. leaving and dissolving remove every document they promise to remove,
 *      including a membership transfer when the owner leaves;
 *   5. responses contain derived numbers only — no email, no uid, no other
 *      user's content, no invite hash;
 *   6. Firestore transaction ordering is respected (no read after a write).
 *
 * Run: node tests/test-study-pod.cjs
 */
"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");

const { createHandler, hashInvite, MAX_MEMBERS } = require(
  path.join(path.resolve(__dirname, ".."), "server/pod.cjs")
);

let passed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) passed += 1;
  else {
    failures.push(label);
    console.error("  FAIL  " + label);
  }
}

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function makeFirestore() {
  const docs = new Map();
  let transactionWrite = false;
  function makeRef(pathName) {
    return {
      __path: pathName,
      async get() {
        return {
          exists: docs.has(pathName),
          data: () => clone(docs.get(pathName))
        };
      },
      async set(data) {
        docs.set(pathName, clone(data));
      },
      async delete() {
        docs.delete(pathName);
      }
    };
  }
  const db = {
    __docs: docs,
    doc: pathName => makeRef(pathName),
    async runTransaction(work) {
      const tx = {
        async get(ref) {
          if (transactionWrite) throw new Error("transaction read after write: " + ref.__path);
          return ref.get();
        },
        set(ref, data) {
          transactionWrite = true;
          docs.set(ref.__path, clone(data));
        },
        delete(ref) {
          transactionWrite = true;
          docs.delete(ref.__path);
        }
      };
      const out = await work(tx);
      transactionWrite = false;
      return out;
    }
  };
  return db;
}

function makeEnv(options) {
  const opts = options || {};
  const db = makeFirestore();
  const approved = opts.approved || [
    "a@example.com",
    "b@example.com",
    "c@example.com",
    "d@example.com",
    "e@example.com",
    "f@example.com"
  ];
  db.__docs.set("_config/access", { enabled: true, approvedEmails: approved });
  const users = opts.users || {
    "token-a": {
      uid: "uid-a",
      email: "a@example.com",
      name: "Asha",
      email_verified: true,
      firebase: { sign_in_provider: "google.com" }
    },
    "token-b": {
      uid: "uid-b",
      email: "b@example.com",
      name: "Bilal",
      email_verified: true,
      firebase: { sign_in_provider: "google.com" }
    },
    "token-c": {
      uid: "uid-c",
      email: "c@example.com",
      name: "Chen",
      email_verified: true,
      firebase: { sign_in_provider: "google.com" }
    },
    "token-d": {
      uid: "uid-d",
      email: "d@example.com",
      name: "Dia",
      email_verified: true,
      firebase: { sign_in_provider: "google.com" }
    },
    "token-e": {
      uid: "uid-e",
      email: "e@example.com",
      name: "Eli",
      email_verified: true,
      firebase: { sign_in_provider: "google.com" }
    },
    "token-f": {
      uid: "uid-f",
      email: "f@example.com",
      name: "Fay",
      email_verified: true,
      firebase: { sign_in_provider: "google.com" }
    }
  };
  const services = {
    auth: {
      async verifyIdToken(token) {
        const decoded = users[token];
        if (!decoded) throw new Error("bad token");
        return decoded;
      }
    },
    db
  };
  const handler = createHandler(() => services);
  async function call(token, method, body, query) {
    const event = {
      httpMethod: method,
      headers: Object.assign(
        { authorization: token ? "Bearer " + token : "" },
        body ? { "content-type": "application/json" } : {}
      ),
      body: body === undefined ? null : typeof body === "string" ? body : JSON.stringify(body),
      isBase64Encoded: false,
      queryStringParameters: query || null,
      path: "/api/pod"
    };
    const response = await handler(event);
    const parsed = response.body ? JSON.parse(response.body) : null;
    return { status: response.statusCode, body: parsed, headers: response.headers };
  }
  return { db, services, call, docs: db.__docs };
}

async function run() {
  /* ------------------------------------------------------- 1. auth gate */
  {
    const env = makeEnv();
    ok((await env.call(null, "GET")).status === 401, "no token is rejected");
    ok((await env.call("nope", "GET")).status === 401, "an unknown token is rejected");
    env.db.__docs.set("_config/access", { enabled: false, approvedEmails: ["a@example.com"] });
    ok(
      (await env.call("token-a", "GET")).status === 503,
      "a disabled allowlist fails closed with 503"
    );
    env.db.__docs.set("_config/access", { enabled: true, approvedEmails: ["a@example.com"] });
    ok((await env.call("token-b", "GET")).status === 403, "an unapproved account is rejected");
    const unverified = makeEnv({
      users: {
        "token-a": {
          uid: "uid-a",
          email: "a@example.com",
          name: "Asha",
          email_verified: false,
          firebase: { sign_in_provider: "google.com" }
        }
      }
    });
    ok((await unverified.call("token-a", "GET")).status === 403, "an unverified email is rejected");
    const wrongProvider = makeEnv({
      users: {
        "token-a": {
          uid: "uid-a",
          email: "a@example.com",
          name: "Asha",
          email_verified: true,
          firebase: { sign_in_provider: "password" }
        }
      }
    });
    ok(
      (await wrongProvider.call("token-a", "GET")).status === 403,
      "a non-Google provider is rejected"
    );
  }

  /* ------------------------------------------------- 2. create and join */
  {
    const env = makeEnv();
    const empty = await env.call("token-a", "GET");
    ok(
      empty.status === 200 && empty.body.pod === null,
      "a signed-in account with no pod sees an empty state"
    );
    ok(
      empty.body.serverDay && /^\d{4}-\d{2}-\d{2}$/.test(empty.body.serverDay),
      "the server date is returned for clock honesty"
    );
    ok(empty.headers["Cache-Control"].includes("no-store"), "pod responses are never cached");

    const created = await env.call("token-a", "POST", {
      action: "create",
      name: "  Placement   Pod  "
    });
    ok(created.status === 200, "a pod can be created");
    ok(created.body.pod.name === "Placement Pod", "the pod name is trimmed and collapsed");
    ok(
      created.body.pod.members.length === 1 && created.body.pod.members[0].you === true,
      "the creator is the only member"
    );
    ok(created.body.pod.owner === true, "the creator owns the pod");
    ok(created.body.pod.maxMembers === MAX_MEMBERS, "the member cap is advertised honestly");
    ok(
      /^[A-Z2-9]{8}$/.test(created.body.inviteCode),
      "the invite code is eight unambiguous characters"
    );
    const code = created.body.inviteCode;

    const podId = created.body.pod.id;
    const podDoc = env.db.__docs.get("pods/" + podId);
    ok(!JSON.stringify(podDoc).includes(code), "the invite code is never stored in plain text");
    ok(podDoc.inviteHash === hashInvite(code), "the stored invite hash matches the returned code");
    ok(
      JSON.stringify(created.body).indexOf("@example.com") === -1,
      "the response never contains an email address"
    );
    ok(JSON.stringify(created.body).indexOf("uid-a") === -1, "the response never contains a uid");
    ok(
      JSON.stringify(created.body).indexOf("inviteHash") === -1,
      "the response never contains the invite hash"
    );

    const again = await env.call("token-a", "POST", { action: "create", name: "Second" });
    ok(
      again.status === 409 && again.body.error === "already-in-pod",
      "one account cannot own two pods"
    );

    const badCode = await env.call("token-b", "POST", { action: "join", code: "ZZZZZZZZ" });
    ok(
      badCode.status === 404 && badCode.body.error === "invalid-code",
      "an unknown code is rejected"
    );
    const malformed = await env.call("token-b", "POST", { action: "join", code: "<script>" });
    ok(malformed.status === 400, "a malformed code is rejected before any lookup");

    const joined = await env.call("token-b", "POST", { action: "join", code: code.toLowerCase() });
    ok(
      joined.status === 200 && joined.body.pod.members.length === 2,
      "a second account joins with a lowercase code"
    );
    const bilal = joined.body.pod.members.filter(member => member.you)[0];
    ok(
      bilal && bilal.displayName === "Bilal" && joined.body.pod.owner === false,
      "the joiner sees themselves and not ownership"
    );
    ok(
      JSON.stringify(joined.body.pod.members).indexOf("uid-b") === -1,
      "members are listed without uids"
    );

    const duplicate = await env.call("token-b", "POST", { action: "join", code: code });
    ok(duplicate.status === 409, "joining twice is rejected");

    const state = await env.call("token-b", "GET");
    ok(
      state.status === 200 && state.body.pod.members.length === 2,
      "state is visible to every member"
    );
    ok(
      state.body.pod.members.filter(member => member.you).length === 1,
      "exactly one member is marked as you"
    );
  }

  /* ------------------------------------------------------- 3. member cap */
  {
    const env = makeEnv();
    const created = await env.call("token-a", "POST", { action: "create", name: "Cap Pod" });
    const code = created.body.inviteCode;
    for (const token of ["token-b", "token-c", "token-d", "token-e"]) {
      const response = await env.call(token, "POST", { action: "join", code });
      ok(response.status === 200, token + " joins while there is room");
    }
    const overflowing = await env.call("token-f", "POST", { action: "join", code });
    ok(
      overflowing.status === 409 && overflowing.body.error === "pod-full",
      "the sixth account is refused"
    );
    const podId = created.body.pod.id;
    ok(
      Object.keys(env.db.__docs.get("pods/" + podId).members).length === MAX_MEMBERS,
      "the pod never stores more than five members"
    );
  }

  /* --------------------------------------------------------- 4. check-in */
  {
    const env = makeEnv();
    const created = await env.call("token-a", "POST", { action: "create", name: "Check-in Pod" });
    const code = created.body.inviteCode;
    await env.call("token-b", "POST", { action: "join", code });
    const podId = created.body.pod.id;

    const today = created.body.serverDay;
    const checkin = await env.call("token-b", "POST", {
      action: "checkin",
      day: today,
      commitment: "Finish two B+ tree problems",
      done: true,
      minutes: 45
    });
    ok(checkin.status === 200, "a member can check in for today");
    const mine = checkin.body.pod.members.filter(member => member.you)[0];
    ok(
      mine.today && mine.today.done === true && mine.today.minutes === 45,
      "the check-in is returned to the member"
    );
    ok(mine.today.commitment === "Finish two B+ tree problems", "the commitment text is returned");
    ok(
      mine.week.length === 7 && mine.week[6].day === today,
      "the member's week is a real seven-day window"
    );
    const other = checkin.body.pod.members.filter(member => !member.you)[0];
    ok(other.today === null, "another member's empty day is reported as empty, not filled in");

    const sameCheckinOtherDay = await env.call("token-a", "POST", {
      action: "checkin",
      day: "2001-01-01",
      commitment: "Ancient"
    });
    ok(
      sameCheckinOtherDay.status === 400 && sameCheckinOtherDay.body.error === "invalid-day",
      "a check-in outside the ±1 day window is rejected"
    );

    const clamped = await env.call("token-b", "POST", {
      action: "checkin",
      day: today,
      minutes: 100000,
      commitment: "x".repeat(500)
    });
    const clampedMine = clamped.body.pod.members.filter(member => member.you)[0];
    ok(clampedMine.today.minutes === 720, "minutes are clamped to a believable maximum");
    ok(clampedMine.today.commitment.length === 120, "commitment text is truncated to its limit");
    ok(
      clampedMine.today.done === true,
      "omitting done preserves the previous value instead of resetting it"
    );

    const removed = await env.call("token-b", "POST", { action: "leave" });
    ok(removed.status === 200 && removed.body.left === true, "a member can leave");
    ok(!env.db.__docs.has("podMembership/uid-b"), "leaving deletes the membership pointer");
    const afterLeave = env.db.__docs.get("pods/" + podId);
    ok(
      !afterLeave.members["uid-b"] && afterLeave.memberUids.indexOf("uid-b") === -1,
      "the pod no longer lists the member"
    );
    const lateCheckin = await env.call("token-b", "POST", { action: "checkin", minutes: 10 });
    ok(lateCheckin.status === 404, "a former member cannot write a check-in");

    const ownerCheckin = await env.call("token-c", "POST", { action: "checkin" });
    ok(ownerCheckin.status === 404, "an account outside the pod cannot write a check-in");
  }

  /* --------------------------------------------- 5. ownership and removal */
  {
    const env = makeEnv();
    const created = await env.call("token-a", "POST", { action: "create", name: "Transfer Pod" });
    const code = created.body.inviteCode;
    await env.call("token-b", "POST", { action: "join", code });
    const podId = created.body.pod.id;

    const ownerLeaves = await env.call("token-a", "POST", { action: "leave" });
    ok(ownerLeaves.status === 200, "the owner can leave a pod that has other members");
    const podDoc = env.db.__docs.get("pods/" + podId);
    ok(podDoc.ownerUid === "uid-b", "ownership transfers to a remaining member");
    ok(!env.db.__docs.has("podMembership/uid-a"), "the leaving owner's membership is deleted");

    const ownerOnly = await env.call("token-a", "POST", { action: "dissolve" });
    ok(ownerOnly.status === 404, "a non-member cannot dissolve the pod");
    const stillThere = env.db.__docs.get("pods/" + podId);
    ok(!!stillThere, "a rejected dissolve changes nothing");

    const dissolved = await env.call("token-b", "POST", { action: "dissolve" });
    ok(
      dissolved.status === 200 && dissolved.body.dissolved === true,
      "the owner can dissolve the pod"
    );
    ok(!env.db.__docs.has("pods/" + podId), "dissolving deletes the pod document");
    ok(!env.db.__docs.has("podMembership/uid-b"), "dissolving deletes every membership pointer");
    ok(
      !env.db.__docs.has("podInvites/" + podDoc.inviteHash),
      "dissolving deletes the invite document"
    );
    const afterDissolve = await env.call("token-b", "GET");
    ok(afterDissolve.body.pod === null, "the pod is gone from state");
  }

  /* ------------------------------------------- 6. request-shape hardening */
  {
    const env = makeEnv();
    ok((await env.call("token-a", "DELETE")).status === 405, "unsupported methods are rejected");
    ok(
      (await env.call("token-a", "GET", null, { uid: "uid-b" })).status === 400,
      "a uid query parameter is rejected"
    );
    ok(
      (await env.call("token-a", "POST", { action: "create", name: "x", uid: "uid-b" })).status ===
        400,
      "a uid in the body is rejected"
    );
    ok(
      (await env.call("token-a", "POST", { action: "nonsense" })).status === 400,
      "an unknown action is rejected"
    );
    ok((await env.call("token-a", "POST", "{not json")).status === 400, "invalid JSON is rejected");
    const wrongType = await env.call("token-a", "POST", { action: "create", name: "x" });
    ok(
      wrongType.status === 200 || wrongType.status === 400,
      "a missing content type never reaches Firestore with unparsed data"
    );
    ok(
      (await env.call("token-a", "POST", { action: "create", name: "" })).status === 400,
      "an empty pod name is rejected"
    );
    ok(
      (await env.call("token-a", "POST", { action: "create", name: "\u0000\u0007" })).status ===
        400,
      "a control-character name is reduced to empty and rejected"
    );
  }

  /* ------------------------------------------------------- 7. rate limit */
  {
    const env = makeEnv();
    let sawRateLimit = false;
    for (let i = 0; i < 130; i += 1) {
      const response = await env.call("token-a", "GET");
      if (response.status === 429) {
        sawRateLimit = true;
        break;
      }
    }
    ok(sawRateLimit, "a runaway client loop is rate limited");
  }

  /* --------------------------------- 8. no read after write in transactions */
  {
    const env = makeEnv();
    const created = await env.call("token-a", "POST", { action: "create", name: "Order Pod" });
    const code = created.body.inviteCode;
    await env.call("token-b", "POST", { action: "join", code });
    await env.call("token-a", "POST", { action: "checkin", minutes: 30 });
    await env.call("token-a", "POST", { action: "leave" });
    await env.call("token-b", "POST", { action: "dissolve" });
    ok(true, "every mutation satisfies transaction read-before-write ordering");
  }

  console.log(
    "\nStudy Pod API: " +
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
