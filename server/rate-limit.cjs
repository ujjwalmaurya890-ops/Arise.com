"use strict";
// Per-instance (per-lambda) limiter used for low-cost/general endpoints. This
// bounds a runaway client loop within one instance but is NOT distributed.
// Costly AI requests use consumeFirestoreQuota below for a shared atomic cap.
// Limits are generous by design so legitimate sync bursts never trip them.

function createRateLimiter(options = {}) {
  const buckets = new Map(); // key -> { count, resetAt }
  const maxKeys = options.maxKeys || 5000;
  function check(key, limit, windowMs) {
    const now = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    if (buckets.size > maxKeys) {
      for (const [name, value] of buckets) if (value.resetAt <= now) buckets.delete(name);
      while (buckets.size > maxKeys) buckets.delete(buckets.keys().next().value);
    }
    const allowed = bucket.count <= limit;
    return {
      allowed,
      remaining: Math.max(0, limit - bucket.count),
      retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
    };
  }
  return { check, buckets };
}

// Shared, atomic quota for costly operations. Firestore Admin bypasses client
// rules; the caller must authenticate and scope `uid` before calling this.
// Fixed-window documents are keyed by a one-way hash and are replaced at the
// next window. A scheduled TTL policy is optional cleanup, not enforcement.
const { createHash } = require("node:crypto");

async function consumeFirestoreQuota(db, uid, limits, now = Date.now()) {
  if (!db || typeof db.runTransaction !== "function" || typeof uid !== "string" || !uid) {
    throw new TypeError("Firestore quota requires a database and authenticated uid");
  }
  const windows = limits.map(({ key, limit, windowMs }) => {
    if (
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      !Number.isSafeInteger(windowMs) ||
      windowMs < 1
    ) {
      throw new TypeError("Invalid quota limit");
    }
    const start = Math.floor(now / windowMs) * windowMs;
    const id = createHash("sha256").update(`${uid}:${key}:${start}`).digest("hex");
    return { ref: db.doc(`_rateLimits/${id}`), limit, start, windowMs };
  });
  return db.runTransaction(async tx => {
    const snapshots = await Promise.all(windows.map(window => tx.get(window.ref)));
    const counts = snapshots.map(snapshot =>
      snapshot.exists ? Number(snapshot.data().count) || 0 : 0
    );
    const denied = windows.some((window, i) => counts[i] >= window.limit);
    if (denied) {
      const retryAfter = Math.max(
        ...windows.map((window, i) =>
          counts[i] >= window.limit ? Math.ceil((window.start + window.windowMs - now) / 1000) : 0
        )
      );
      return { allowed: false, retryAfter: Math.max(1, retryAfter) };
    }
    windows.forEach((window, i) =>
      tx.set(window.ref, {
        count: counts[i] + 1,
        expiresAt: window.start + window.windowMs
      })
    );
    return {
      allowed: true,
      remaining: Math.min(...windows.map((window, i) => window.limit - counts[i] - 1))
    };
  });
}

module.exports = { createRateLimiter, consumeFirestoreQuota };
