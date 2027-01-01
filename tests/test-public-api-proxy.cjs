"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const fresh = name => {
  const file = path.join(root, "netlify/functions", name + ".js");
  delete require.cache[require.resolve(file)];
  return require(file);
};
const event = (requestPath, queryStringParameters = {}) => ({
  httpMethod: "GET",
  path: requestPath,
  queryStringParameters,
  headers: { "x-nf-client-connection-ip": "192.0.2.44" }
});
const jsonResponse = (value, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () => JSON.stringify(value),
  json: async () => value
});

(async () => {
  const calls = [];
  const originalFetch = global.fetch;
  global.fetch = async url => {
    calls.push(String(url));
    if (String(url).includes("codechef-api")) return jsonResponse({ future_contests: [] });
    return jsonResponse({ status: "OK", result: [] });
  };
  try {
    const api = fresh("public-api");
    const codeforces = await api.handler(
      event("/api/public-api/codeforces/api/user.info", { handles: "tourist" })
    );
    assert.equal(codeforces.statusCode, 200);
    assert.equal(calls[0], "https://codeforces.com/api/user.info?handles=tourist");
    assert.equal(codeforces.headers["x-arise-cache"], "miss");

    const cached = await api.handler(
      event("/api/public-api/codeforces/api/user.info", { handles: "tourist" })
    );
    assert.equal(cached.statusCode, 200);
    assert.equal(cached.headers["x-arise-cache"], "hit");
    assert.equal(calls.length, 1, "a fresh response is served from the bounded cache");

    const codewars = await api.handler(event("/api/public-api/codewars/api/v1/users/tourist"));
    assert.equal(codewars.statusCode, 200);
    assert.equal(calls[1], "https://www.codewars.com/api/v1/users/tourist");

    const atcoder = await api.handler(event("/api/public-api/atcoder/users/tourist/history/json"));
    assert.equal(atcoder.statusCode, 200);
    assert.equal(calls[2], "https://atcoder.jp/users/tourist/history/json");

    const contests = await api.handler(event("/api/public-api/atcoder/resources/contests.json"));
    assert.equal(contests.statusCode, 200);
    assert.equal(calls[3], "https://kenkoooo.com/atcoder/resources/contests.json");

    const beforeInvalid = calls.length;
    const invalidQuery = await api.handler(
      event("/api/public-api/codeforces/api/user.status", {
        handle: "tourist",
        arbitrary: "https://evil.test"
      })
    );
    assert.equal(invalidQuery.statusCode, 400);
    const invalidPath = await api.handler(
      event("/api/public-api/atcoder/users/..%2F..%2Fetc/history/json")
    );
    assert.equal(invalidPath.statusCode, 400);
    assert.equal(calls.length, beforeInvalid, "invalid routes never reach upstream");

    const codechef = fresh("codechef");
    const codechefContests = await codechef.handler(event("/api/codechef/contests"));
    assert.equal(codechefContests.statusCode, 200);
    assert.equal(calls.at(-1), "https://codechef-api.vercel.app/contests");
    assert.deepEqual(JSON.parse(codechefContests.body), { future_contests: [] });

    const widget = fs.readFileSync(
      path.join(root, "src/competitive-programming-widget.js"),
      "utf8"
    );
    assert.ok(widget.includes('Fe = "/api/public-api/codeforces/api"'));
    assert.ok(widget.includes('yr = "/api/public-api/codewars/api/v1"'));
    assert.ok(!widget.includes('Ee("https://codeforces.com/api/contest.list'));
    assert.ok(!widget.includes('Ee("https://kenkoooo.com/atcoder/resources/contests.json"'));
    console.log(
      "Public API proxy: allowlist, validation, cache, CodeChef contests, and client routes passed."
    );
  } finally {
    global.fetch = originalFetch;
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
