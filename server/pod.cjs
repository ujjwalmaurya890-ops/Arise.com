"use strict";
/* ==========================================================================
   server/pod.cjs — Study Pod API
   --------------------------------------------------------------------------
   The workspace is a closed multi-account deployment (approved Google accounts
   only) where every store is UID-isolated. That is the right default, but it
   also means two classmates on the same deployment cannot see each other's
   weekly commitment at all. A Study Pod is an explicit, opt-in exception that
   shares derived numbers only:

     shared inside a pod
       display name, joined date, weekly commitment text, done flag, minutes,
       and the last 7 days of check-ins

     never shared
       notes, problem names, applications, focus session contents, email,
       uid, or any other store

   Storage shape (all single documents, so every mutation is transactional and
   no composite index is required):

     pods/{podId}
       { name, ownerUid, createdAt, inviteHash, memberUids: [uid],
         members: { uid: { displayName, joinedAt, checkins: { "YYYY-MM-DD": {...} } } } }
     podInvites/{sha256(code)}   { podId, createdAt }
     podMembership/{uid}         { podId, joinedAt }

   The invite code is only ever returned once, at creation time. It is stored as
   a hash, so losing it means creating a new code, not recovering the old one.

   All access is through this authenticated handler: clients cannot reach
   Firestore directly (firestore.rules denies every client read and write).
   ========================================================================== */
const { createHash, randomBytes } = require("node:crypto");
const { ApiError, authorize } = require("./access.cjs");
const { respond, fail, readBody } = require("./http.cjs");
const { createRateLimiter } = require("./rate-limit.cjs");

const MAX_MEMBERS = 5;
const MAX_NAME = 40;
const MAX_COMMITMENT = 120;
const MAX_MINUTES = 720;
const CHECKIN_KEEP_DAYS = 35;
const WINDOW_DAYS = 7;
const INVITE_LENGTH = 8;
const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I/O/0/1
const POD_RATE_LIMIT = 120;
const POD_RATE_WINDOW_MS = 60 * 1000;
const ACTIONS = ["create", "join", "checkin", "leave", "dissolve"];

function hashInvite(code) {
  return createHash("sha256")
    .update(String(code || ""))
    .digest("hex");
}

function isoDay(value) {
  const date = value instanceof Date ? value : new Date(value == null ? Date.now() : value);
  return isNaN(date.getTime())
    ? new Date().toISOString().slice(0, 10)
    : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function utcDay(value) {
  const date = value instanceof Date ? value : new Date(value == null ? Date.now() : value);
  return (isNaN(date.getTime()) ? new Date() : date).toISOString().slice(0, 10);
}

function shiftDay(day, delta) {
  const date = new Date(day + "T00:00:00.000Z");
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

function validDay(day) {
  return (
    typeof day === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    !isNaN(new Date(day + "T00:00:00Z").getTime())
  );
}

// A client clock can legitimately be one day off from the server's UTC date.
function allowedDay(day, now) {
  if (!validDay(day)) return false;
  const today = utcDay(now);
  return day === today || day === shiftDay(today, -1) || day === shiftDay(today, 1);
}

function cleanText(value, max) {
  return String(value == null ? "" : value)
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function podName(value) {
  return cleanText(value, MAX_NAME);
}

function displayName(value, fallback) {
  return cleanText(value, MAX_NAME) || cleanText(fallback, MAX_NAME) || "Teammate";
}

function randomCode() {
  const bytes = randomBytes(INVITE_LENGTH);
  let code = "";
  for (let i = 0; i < INVITE_LENGTH; i += 1)
    code += INVITE_ALPHABET[bytes[i] % INVITE_ALPHABET.length];
  return code;
}

function randomId() {
  return randomBytes(9).toString("hex");
}

function pruneCheckins(checkins, now) {
  const keepFrom = shiftDay(utcDay(now), -CHECKIN_KEEP_DAYS);
  const out = {};
  Object.keys(checkins || {}).forEach(day => {
    if (validDay(day) && day >= keepFrom) out[day] = checkins[day];
  });
  return out;
}

function normalizeCheckin(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const minutes = Number(source.minutes);
  return {
    commitment: cleanText(source.commitment, MAX_COMMITMENT),
    done: source.done === true,
    minutes: isFinite(minutes) ? Math.min(MAX_MINUTES, Math.max(0, Math.round(minutes))) : 0,
    updatedAt: typeof source.updatedAt === "string" ? source.updatedAt.slice(0, 40) : null
  };
}

function memberEntry(raw, now) {
  const source = raw && typeof raw === "object" ? raw : {};
  return {
    displayName: displayName(source.displayName),
    joinedAt: typeof source.joinedAt === "string" ? source.joinedAt.slice(0, 40) : null,
    checkins: pruneCheckins(source.checkins, now)
  };
}

// What a member is allowed to see about the pod. Derived numbers only.
function summarize(pod, uid, now) {
  const members = pod && pod.members && typeof pod.members === "object" ? pod.members : {};
  const days = [];
  for (let i = WINDOW_DAYS - 1; i >= 0; i -= 1) days.push(shiftDay(utcDay(now), -i));
  const list = Object.keys(members).map(memberUid => {
    const entry = memberEntry(members[memberUid], now);
    return {
      displayName: entry.displayName,
      joinedAt: entry.joinedAt,
      you: memberUid === uid,
      today: entry.checkins[utcDay(now)] || null,
      week: days.map(day => ({
        day: day,
        done: !!(entry.checkins[day] && entry.checkins[day].done),
        minutes: entry.checkins[day] ? entry.checkins[day].minutes : 0
      }))
    };
  });
  list.sort((a, b) => (a.joinedAt || "").localeCompare(b.joinedAt || ""));
  return {
    id: pod.id,
    name: pod.name,
    owner: pod.ownerUid === uid,
    memberCount: list.length,
    maxMembers: MAX_MEMBERS,
    members: list,
    serverDay: utcDay(now)
  };
}

function refFor(db, path) {
  if (!db || typeof db.doc !== "function") throw new ApiError(503, "configuration-unavailable");
  return db.doc(path);
}

function dataStore(db) {
  return {
    get: async function (path) {
      const snapshot = await refFor(db, path).get();
      return snapshot && snapshot.exists ? snapshot.data() : null;
    }
  };
}

async function readPod(store, podId, now) {
  const snapshot = await store.get("pods/" + podId);
  if (!snapshot) return null;
  return {
    id: podId,
    name: podName(snapshot.name),
    ownerUid: typeof snapshot.ownerUid === "string" ? snapshot.ownerUid : "",
    createdAt: typeof snapshot.createdAt === "string" ? snapshot.createdAt : null,
    inviteHash: typeof snapshot.inviteHash === "string" ? snapshot.inviteHash : "",
    memberUids: Array.isArray(snapshot.memberUids) ? snapshot.memberUids.slice(0, MAX_MEMBERS) : [],
    members: snapshot.members && typeof snapshot.members === "object" ? snapshot.members : {},
    now: now
  };
}

async function transaction(db, work) {
  if (!db || typeof db.runTransaction !== "function")
    throw new ApiError(503, "configuration-unavailable");
  return db.runTransaction(work);
}

async function membershipOf(db, uid) {
  const snapshot = await refFor(db, "podMembership/" + uid).get();
  return snapshot && snapshot.exists ? snapshot.data() : null;
}

async function createPod(services, actor, body, now) {
  const db = services.db;
  const uid = actor.identity.uid;
  const name = podName(body.name);
  if (!name) throw new ApiError(400, "invalid-name");
  const existing = await membershipOf(db, uid);
  if (existing) throw new ApiError(409, "already-in-pod");
  const podId = "pod_" + randomId();
  const code = randomCode();
  const inviteHash = hashInvite(code);
  const joinedAt = new Date(now).toISOString();
  await transaction(db, async tx => {
    const membershipRef = refFor(db, "podMembership/" + uid);
    const current = await tx.get(membershipRef);
    if (current.exists) throw new ApiError(409, "already-in-pod");
    const pod = {
      name: name,
      ownerUid: uid,
      createdAt: joinedAt,
      inviteHash: inviteHash,
      memberUids: [uid],
      members: {
        [uid]: {
          displayName: displayName(body.displayName, actor.identity.name),
          joinedAt: joinedAt,
          checkins: {}
        }
      }
    };
    tx.set(refFor(db, "pods/" + podId), pod);
    tx.set(membershipRef, { podId: podId, joinedAt: joinedAt });
    tx.set(refFor(db, "podInvites/" + inviteHash), { podId: podId, createdAt: joinedAt });
  });
  const pod = await readPod(dataStore(db), podId, now);
  return { pod: summarize(pod, uid, now), inviteCode: code, serverDay: utcDay(now) };
}

async function joinPod(services, actor, body, now) {
  const db = services.db;
  const uid = actor.identity.uid;
  const code = cleanText(body.code, 12).toUpperCase();
  if (!/^[A-Z0-9]{8}$/.test(code)) throw new ApiError(400, "invalid-code");
  const inviteHash = hashInvite(code);
  const joinedAt = new Date(now).toISOString();
  let podIdOut = "";
  await transaction(db, async tx => {
    const inviteRef = refFor(db, "podInvites/" + inviteHash);
    const membershipRef = refFor(db, "podMembership/" + uid);
    const invite = await tx.get(inviteRef);
    const membership = await tx.get(membershipRef);
    if (membership.exists) throw new ApiError(409, "already-in-pod");
    if (!invite.exists) throw new ApiError(404, "invalid-code");
    const podId = String(invite.data().podId || "");
    const podRef = refFor(db, "pods/" + podId);
    const podSnapshot = await tx.get(podRef);
    if (!podSnapshot.exists) throw new ApiError(404, "invalid-code");
    const pod = podSnapshot.data();
    const members = pod.members && typeof pod.members === "object" ? pod.members : {};
    if (Object.keys(members).length >= MAX_MEMBERS) throw new ApiError(409, "pod-full");
    if (members[uid]) throw new ApiError(409, "already-in-pod");
    members[uid] = {
      displayName: displayName(body.displayName, actor.identity.name),
      joinedAt: joinedAt,
      checkins: {}
    };
    const memberUids = (Array.isArray(pod.memberUids) ? pod.memberUids : []).filter(
      memberUid => typeof memberUid === "string"
    );
    if (!memberUids.includes(uid)) memberUids.push(uid);
    tx.set(
      podRef,
      Object.assign({}, pod, { members: members, memberUids: memberUids.slice(0, MAX_MEMBERS) })
    );
    tx.set(membershipRef, { podId: podId, joinedAt: joinedAt });
    podIdOut = podId;
  });
  const pod = await readPod(dataStore(db), podIdOut, now);
  return { pod: summarize(pod, uid, now), serverDay: utcDay(now) };
}

async function checkIn(services, actor, body, now) {
  const db = services.db;
  const uid = actor.identity.uid;
  const day = cleanText(body.day, 10) || utcDay(now);
  if (!allowedDay(day, now)) throw new ApiError(400, "invalid-day");
  let podIdOut = "";
  await transaction(db, async tx => {
    const membershipRef = refFor(db, "podMembership/" + uid);
    const membership = await tx.get(membershipRef);
    if (!membership.exists) throw new ApiError(404, "not-in-pod");
    const podId = String(membership.data().podId || "");
    const podRef = refFor(db, "pods/" + podId);
    const podSnapshot = await tx.get(podRef);
    if (!podSnapshot.exists) throw new ApiError(404, "not-in-pod");
    const pod = podSnapshot.data();
    const members = pod.members && typeof pod.members === "object" ? pod.members : {};
    const member = members[uid];
    if (!member) throw new ApiError(403, "not-a-member");
    const checkins = pruneCheckins(member.checkins, now);
    const previous = checkins[day] || {};
    checkins[day] = normalizeCheckin({
      commitment: body.commitment == null ? previous.commitment : body.commitment,
      done: body.done == null ? previous.done : body.done === true,
      minutes: body.minutes == null ? previous.minutes : body.minutes,
      updatedAt: new Date(now).toISOString()
    });
    members[uid] = Object.assign({}, member, { checkins: checkins });
    tx.set(podRef, Object.assign({}, pod, { members: members }));
    podIdOut = podId;
  });
  const pod = await readPod(dataStore(db), podIdOut, now);
  return { pod: summarize(pod, uid, now), serverDay: utcDay(now) };
}

async function leavePod(services, actor, now) {
  const db = services.db;
  const uid = actor.identity.uid;
  await transaction(db, async tx => {
    const membershipRef = refFor(db, "podMembership/" + uid);
    const membership = await tx.get(membershipRef);
    if (!membership.exists) throw new ApiError(404, "not-in-pod");
    const podId = String(membership.data().podId || "");
    const podRef = refFor(db, "pods/" + podId);
    const podSnapshot = await tx.get(podRef);
    const pod = podSnapshot.exists ? podSnapshot.data() : null;
    const members = pod && pod.members && typeof pod.members === "object" ? pod.members : {};
    // Every read must happen before the first write in a transaction.
    const inviteRef = pod && pod.inviteHash ? refFor(db, "podInvites/" + pod.inviteHash) : null;
    const invite = inviteRef ? await tx.get(inviteRef) : null;
    tx.delete(membershipRef);
    if (!pod) return;
    delete members[uid];
    const remaining = Object.keys(members);
    if (!remaining.length) {
      if (inviteRef && invite && invite.exists) tx.delete(inviteRef);
      tx.delete(podRef);
      return;
    }
    const nextOwner = pod.ownerUid === uid ? remaining[0] : pod.ownerUid;
    tx.set(
      podRef,
      Object.assign({}, pod, {
        ownerUid: nextOwner,
        memberUids: (Array.isArray(pod.memberUids) ? pod.memberUids : []).filter(
          memberUid => memberUid !== uid
        ),
        members: members
      })
    );
  });
  return { pod: null, left: true, serverDay: utcDay(now) };
}

async function dissolvePod(services, actor, now) {
  const db = services.db;
  const uid = actor.identity.uid;
  let dissolved = false;
  await transaction(db, async tx => {
    const membershipRef = refFor(db, "podMembership/" + uid);
    const membership = await tx.get(membershipRef);
    if (!membership.exists) throw new ApiError(404, "not-in-pod");
    const podId = String(membership.data().podId || "");
    const podRef = refFor(db, "pods/" + podId);
    const podSnapshot = await tx.get(podRef);
    if (!podSnapshot.exists) {
      tx.delete(membershipRef);
      return;
    }
    const pod = podSnapshot.data();
    if (pod.ownerUid !== uid) throw new ApiError(403, "owner-only");
    const inviteRef = pod.inviteHash ? refFor(db, "podInvites/" + pod.inviteHash) : null;
    if (inviteRef) {
      const invite = await tx.get(inviteRef);
      if (invite.exists) tx.delete(inviteRef);
    }
    const memberUids = Object.keys(
      pod.members && typeof pod.members === "object" ? pod.members : {}
    );
    memberUids.forEach(memberUid => {
      if (memberUid !== uid) tx.delete(refFor(db, "podMembership/" + memberUid));
    });
    tx.delete(membershipRef);
    tx.delete(podRef);
    dissolved = true;
  });
  return { pod: null, dissolved: dissolved, serverDay: utcDay(now) };
}

async function readState(services, actor, now) {
  const db = services.db;
  const uid = actor.identity.uid;
  const membership = await membershipOf(db, uid);
  if (!membership || !membership.podId) return { pod: null, serverDay: utcDay(now) };
  const pod = await readPod(dataStore(db), String(membership.podId), now);
  if (!pod || !pod.members[uid]) return { pod: null, serverDay: utcDay(now) };
  return { pod: summarize(pod, uid, now), serverDay: utcDay(now) };
}

function createHandler(getServices) {
  const limiter = createRateLimiter();
  return async function handler(event) {
    try {
      if (!["GET", "POST"].includes(event.httpMethod))
        throw new ApiError(405, "method-not-allowed");
      const services = getServices();
      const actor = await authorize(event, services);
      const uid = actor.identity.uid;
      const limited = limiter.check("pod:" + uid, POD_RATE_LIMIT, POD_RATE_WINDOW_MS);
      if (!limited.allowed) throw new ApiError(429, "rate-limited");
      const query = event.queryStringParameters || {};
      if (query.uid || query.path) throw new ApiError(400, "invalid-request");
      const now = Date.now();
      if (event.httpMethod === "GET") {
        if (query.action && query.action !== "state") throw new ApiError(400, "invalid-request");
        return respond(200, await readState(services, actor, now));
      }
      const body = readBody(event);
      if (body.uid || body.path) throw new ApiError(400, "invalid-request");
      if (!ACTIONS.includes(body.action)) throw new ApiError(400, "invalid-request");
      if (body.action === "create")
        return respond(200, await createPod(services, actor, body, now));
      if (body.action === "join") return respond(200, await joinPod(services, actor, body, now));
      if (body.action === "checkin") return respond(200, await checkIn(services, actor, body, now));
      if (body.action === "leave") return respond(200, await leavePod(services, actor, now));
      return respond(200, await dissolvePod(services, actor, now));
    } catch (error) {
      return fail(error);
    }
  };
}

module.exports = {
  createHandler,
  hashInvite,
  summarize,
  normalizeCheckin,
  allowedDay,
  pruneCheckins,
  podName,
  displayName,
  isoDay,
  utcDay,
  MAX_MEMBERS,
  CHECKIN_KEEP_DAYS,
  WINDOW_DAYS,
  MAX_MINUTES,
  MAX_COMMITMENT
};
