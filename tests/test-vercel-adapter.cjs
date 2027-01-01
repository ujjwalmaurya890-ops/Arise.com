"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { Readable } = require("node:stream");
const root = path.resolve(__dirname, "..");
// public-config handler is pure (no Firebase services needed beyond env check)
const { adapt } = require(path.join(root, "api/_netlify-adapter.cjs"));
(async () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
  assert.equal(vercel.buildCommand, "npm run build");
  assert.equal(vercel.outputDirectory, "dist");
  for (const name of [
    "cloud",
    "ai-ask",
    "public-config",
    "sync",
    "pod",
    "leetcode",
    "codechef",
    "gfg",
    "public-api"
  ]) {
    assert.ok(fs.existsSync(path.join(root, "api", name + ".js")), "api/" + name + ".js exists");
  }
  // CSP in vercel.json must match the single source of truth.
  const { CONTENT_SECURITY_POLICY } = require(path.join(root, "server/http-policy.cjs"));
  const cspHeader = vercel.headers[0].headers.find(h => h.key === "Content-Security-Policy");
  assert.equal(cspHeader.value, CONTENT_SECURITY_POLICY);
  // Cache policy must stay aligned with netlify.toml/server/http-policy.cjs:
  // fixed-name bundles revalidate; only generated chunk/font/sound assets are immutable.
  const cacheRules = new Map(
    vercel.headers
      .map(rule => [
        rule.source,
        rule.headers.find(h => h.key.toLowerCase() === "cache-control")?.value
      ])
      .filter(([, value]) => value)
  );
  for (const [source, value] of [
    ["/index.html", "no-cache, no-store, must-revalidate"],
    ["/service-worker.js", "no-cache, no-store, must-revalidate"],
    ["/assets/chunks/:path*", "public, max-age=31536000, s-maxage=31536000, immutable"],
    ["/assets/fonts/:path*", "public, max-age=31536000, s-maxage=31536000, immutable"],
    ["/assets/sounds/:path*", "public, max-age=31536000, s-maxage=31536000, immutable"],
    ["/assets/*.json", "public, max-age=60, must-revalidate"],
    ["/src/:path*", "public, max-age=60, must-revalidate"],
    ["/styles/:path*", "public, max-age=60, must-revalidate"],
    ["/assets/cloud-auth.js", "no-cache, must-revalidate"],
    ["/:path*.js", "public, max-age=60, must-revalidate"],
    ["/:path*.css", "public, max-age=60, must-revalidate"],
    ["/manifest.webmanifest", "no-cache, must-revalidate"],
    ["/api/:path*", "no-store, private"]
  ])
    assert.equal(cacheRules.get(source), value, "Vercel cache policy for " + source);
  const netlify = fs.readFileSync(path.join(root, "netlify.toml"), "utf8");
  for (const [route, cache] of [
    ["/index.html", "no-cache, no-store, must-revalidate"],
    ["/service-worker.js", "no-cache, no-store, must-revalidate"],
    ["/assets/chunks/*", "public, max-age=31536000, s-maxage=31536000, immutable"],
    ["/assets/fonts/*", "public, max-age=31536000, s-maxage=31536000, immutable"],
    ["/assets/sounds/*", "public, max-age=31536000, s-maxage=31536000, immutable"],
    ["/assets/*.json", "public, max-age=60, must-revalidate"],
    ["/api/*", "no-store, private"]
  ]) {
    const section = netlify.split(`for = "${route}"`)[1]?.split("[[headers]]")[0] || "";
    assert.ok(section, "Netlify header rule exists for " + route);
    assert.ok(section.includes(`Cache-Control = "${cache}"`), "Netlify cache policy for " + route);
  }
  // Routing shape: API rewrite first, and the SPA fallback must never shadow
  // real assets (a 200 HTML response cached as JavaScript breaks the app).
  const rewrites = vercel.rewrites || [];
  const apiRoutes = rewrites.filter(rule => rule.source.startsWith("/api/"));
  assert.equal(apiRoutes.length, 9, "every API path is rewritten to its function");
  assert.ok(
    apiRoutes.some(rule => rule.source === "/api/pod" && rule.destination === "/api/pod.js"),
    "the Study Pod endpoint has its own rewrite"
  );
  const fallback = rewrites[rewrites.length - 1];
  assert.equal(fallback.destination, "/index.html");
  for (const prefix of ["api", "assets", "src", "styles"]) {
    assert.ok(
      fallback.source.includes(prefix),
      "the SPA fallback excludes /" + prefix + " so missing files stay 404"
    );
  }
  assert.ok(
    !rewrites.some(rule => rule.destination === "/404.html"),
    "no rewrite returns 404.html with a 200 status"
  );
  // Adapter bridges (req,res) -> Netlify (event) correctly.
  const handler = adapt(async event => {
    assert.equal(event.httpMethod, "POST");
    assert.equal(event.path, "/api/cloud");
    assert.equal(event.queryStringParameters.x, "1");
    assert.equal(event.body, '{"a":1}');
    return { statusCode: 201, headers: { "X-Test": "yes" }, body: "ok" };
  });
  const req = Readable.from([Buffer.from('{"a":1}')]);
  req.method = "POST";
  req.url = "/api/cloud?x=1";
  req.headers = { "content-type": "application/json" };
  let status,
    headers = {},
    body = "";
  const res = {
    setHeader: (k, v) => {
      headers[k] = v;
    },
    end: b => {
      body = b;
    }
  };
  Object.defineProperty(res, "statusCode", {
    set: v => {
      status = v;
    },
    get: () => status
  });
  await handler(req, res);
  assert.equal(status, 201);
  assert.equal(headers["X-Test"], "yes");
  assert.equal(body, "ok");
  console.log(
    "Vercel adapter: vercel.json, api/* functions, CSP parity, asset-safe SPA fallback and req/res bridging passed."
  );
})().catch(e => {
  console.error(e);
  process.exit(1);
});
