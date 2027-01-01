"use strict";
/*
 * Same-origin proxy for the small set of public competitive-programming APIs
 * used by the widget. It is deliberately not a general URL proxy:
 *
 *   - only the routes below can be requested;
 *   - handles and query parameters are validated before upstream access;
 *   - no credentials or user-provided URL are forwarded;
 *   - responses are JSON, size-limited, cached in a bounded LRU, and rate limited
 *     by the same guard as the existing community API proxies.
 *
 * The browser keeps receiving the upstream JSON shape. Profile links remain
 * ordinary external links and are not fetched by this function.
 */
const guard = require("./_proxy-guard");

const CACHE_TTL_MS = 5 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
const HANDLE = /^[A-Za-z0-9_.-]{1,100}$/;
const CODEFORCES_ENDPOINTS = new Set(["user.info", "user.rating", "user.status", "contest.list"]);
const cache = new guard.BoundedCache();

function decodedSegment(value) {
  try {
    const decoded = decodeURIComponent(value);
    return HANDLE.test(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

function validHandleList(value) {
  if (typeof value !== "string" || !value || value.length > 1000) return false;
  return value.split(",").every(handle => HANDLE.test(handle));
}

function positiveInteger(value, maximum) {
  return (
    typeof value === "string" &&
    /^\d{1,6}$/.test(value) &&
    Number(value) >= 1 &&
    Number(value) <= maximum
  );
}

function cleanQuery(event, allowed) {
  const input = event.queryStringParameters || {};
  const output = new URLSearchParams();
  for (const key of Object.keys(input)) {
    if (!allowed.includes(key) || typeof input[key] !== "string") return null;
  }
  for (const key of allowed) {
    const value = input[key];
    if (value == null) continue;
    if (key === "handle" || key === "handles") {
      if (!validHandleList(value)) return null;
    } else if (key === "from") {
      if (!positiveInteger(value, 1000000)) return null;
    } else if (key === "count") {
      if (!positiveInteger(value, 10000)) return null;
    } else if (key === "gym") {
      if (!/^(?:true|false|0|1)$/.test(value)) return null;
    } else {
      return null;
    }
    output.set(key, value);
  }
  return output;
}

function resolveUpstream(event) {
  const parts = String(event.path || "")
    .split("/")
    .filter(Boolean);
  const marker = parts.lastIndexOf("public-api");
  if (marker < 0) return null;
  const provider = parts[marker + 1];
  const rest = parts.slice(marker + 2);

  if (provider === "codeforces") {
    if (rest.length !== 2 || rest[0] !== "api" || !CODEFORCES_ENDPOINTS.has(rest[1])) return null;
    const endpoint = rest[1];
    const allowed =
      endpoint === "user.info"
        ? ["handles"]
        : endpoint === "user.rating"
          ? ["handle"]
          : endpoint === "user.status"
            ? ["handle", "from", "count"]
            : ["gym"];
    const query = cleanQuery(event, allowed);
    if (!query) return null;
    const suffix = query.toString() ? "?" + query.toString() : "";
    return "https://codeforces.com/api/" + endpoint + suffix;
  }

  if (provider === "codewars") {
    if (rest.length !== 4 || rest[0] !== "api" || rest[1] !== "v1" || rest[2] !== "users")
      return null;
    if (Object.keys(event.queryStringParameters || {}).length) return null;
    const handle = decodedSegment(rest[3]);
    return handle ? "https://www.codewars.com/api/v1/users/" + encodeURIComponent(handle) : null;
  }

  if (provider === "atcoder") {
    if (Object.keys(event.queryStringParameters || {}).length) return null;
    if (rest.length === 4 && rest[0] === "users" && rest[2] === "history" && rest[3] === "json") {
      const handle = decodedSegment(rest[1]);
      return handle
        ? "https://atcoder.jp/users/" + encodeURIComponent(handle) + "/history/json"
        : null;
    }
    if (rest.length === 2 && rest[0] === "resources" && rest[1] === "contests.json") {
      return "https://kenkoooo.com/atcoder/resources/contests.json";
    }
  }
  return null;
}

function respond(statusCode, value, cors, extraHeaders) {
  return {
    statusCode,
    headers: Object.assign(
      {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store, private"
      },
      cors,
      extraHeaders || {}
    ),
    body: JSON.stringify(value)
  };
}

async function fetchJson(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: controller.signal
    });
    if (!response.ok) {
      const error = new Error("Upstream HTTP " + response.status);
      error.status = response.status === 404 ? 404 : response.status === 429 ? 429 : 502;
      throw error;
    }
    const text = await response.text();
    if (Buffer.byteLength(text, "utf8") > MAX_RESPONSE_BYTES) {
      const error = new Error("Upstream response too large");
      error.status = 502;
      throw error;
    }
    try {
      const value = JSON.parse(text);
      if (!value || typeof value !== "object") throw new Error("not an object");
      return value;
    } catch {
      const error = new Error("Upstream returned invalid JSON");
      error.status = 502;
      throw error;
    }
  } catch (error) {
    if (error && error.name === "AbortError") {
      const timeoutError = new Error("Upstream timed out");
      timeoutError.status = 504;
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

exports.handler = async function (event) {
  const cors = guard.corsHeaders(event);
  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers: cors, body: "" };
  const refused = guard.rejected(event, cors);
  if (refused) return refused;
  if (event.httpMethod !== "GET") return respond(405, { error: "Method not allowed." }, cors);

  const upstream = resolveUpstream(event);
  if (!upstream) return respond(400, { error: "Invalid public API route." }, cors);
  const cached = cache.get(upstream);
  if (cached && cached.expiresAt > Date.now()) {
    return respond(200, cached.data, cors, { "x-arise-cache": "hit" });
  }

  try {
    const data = await fetchJson(upstream);
    cache.set(upstream, { data, expiresAt: Date.now() + CACHE_TTL_MS });
    return respond(200, data, cors, { "x-arise-cache": "miss" });
  } catch (error) {
    const status = [404, 429, 504].includes(error.status) ? error.status : 502;
    const message =
      status === 404
        ? "The public resource was not found."
        : status === 429
          ? "The public API is rate limiting requests. Please try again shortly."
          : status === 504
            ? "The public API timed out. Please try again shortly."
            : "The public API is temporarily unavailable. Please try again shortly.";
    return respond(
      status,
      { error: message },
      cors,
      status === 429 ? { "Retry-After": "60" } : undefined
    );
  }
};

// Exported for focused route-validation tests; the public handler remains the
// only deployment entrypoint.
exports.resolveUpstream = resolveUpstream;
