"use strict";

// Single source of truth for the Content-Security-Policy. netlify.toml must
// carry the identical value (tests/test-csp-policy.cjs asserts they match),
// so the local server (scripts/serve.mjs) and Netlify enforce the same policy.
// script-src is 'self' only: all former inline bootstrap scripts now live in
// src/boot/*.js, so no 'unsafe-inline'/'unsafe-eval' is needed for scripts.
// style-src keeps 'unsafe-inline' because widgets set style attributes and
// index.html ships <style> blocks; CSS injection is a far smaller privilege
// than script execution, and removing it would require a full style refactor.
// frame-src 'self' blob: — the local-files and certificates widgets preview a
//   user-uploaded PDF in a sandboxed <iframe sandbox="allow-scripts"> whose src
//   is a same-origin blob: URL they create from the stored bytes. Without an
//   explicit frame-src the iframe fell back to default-src 'self' and the
//   preview never loaded. blob: is same-origin (no external grant) and the
//   frame has no allow-same-origin, so it cannot reach the parent's data.
// connect-src blob: — lets the app (and the engineering gate) read back the
//   same-origin blob: URLs it creates to verify the previewed MIME type. Like
//   worker-src blob: already allowed, this grants no external network access.
// connect-src https://api.github.com — lets the GitHub Project Verification
//   module read public repository metadata/README/tree data after an explicit
//   user click. No token is sent; the URL is built from a validated owner/repo.
const CONTENT_SECURITY_POLICY =
  "default-src 'self'; base-uri 'self'; object-src 'none'; frame-src 'self' blob:; frame-ancestors 'none'; form-action 'self'; " +
  "script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self' data:; " +
  "media-src 'self' blob: data:; connect-src 'self' blob: https://identitytoolkit.googleapis.com " +
  "https://securetoken.googleapis.com https://api.open-meteo.com https://api.github.com; worker-src 'self' blob:; manifest-src 'self'";

const DEPLOYMENT_SECURITY_HEADERS = Object.freeze({
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Content-Security-Policy": CONTENT_SECURITY_POLICY
});

// Netlify applies these to every /api/* route. Function-specific headers can
// add CORS, Vary, or a stricter referrer policy without dropping the defaults.
const API_SECURITY_HEADERS = Object.freeze({
  ...DEPLOYMENT_SECURITY_HEADERS,
  "Cache-Control": "no-store, private"
});

function cacheControlFor(urlPath) {
  const pathname = typeof urlPath === "string" ? urlPath.split("?")[0] : "/";
  if (pathname === "/" || pathname === "/index.html" || pathname === "/service-worker.js") {
    return "no-cache, no-store, must-revalidate";
  }
  // The authentication entry is security-sensitive and intentionally follows
  // the explicit Netlify rule even on the local production-like server.
  if (pathname === "/404.html") return "no-store";
  if (pathname === "/manifest.webmanifest") return "no-cache, must-revalidate";
  // JSON data files ship with a deployment. The browser still revalidates after
  // a minute; a shared cache (CDN/proxy) may hold the copy for an hour because a
  // deploy purges the edge, and the SW's own cache is separate from this header.
  if (pathname.startsWith("/assets/") && pathname.endsWith(".json"))
    return "public, max-age=60, must-revalidate";
  if (pathname === "/assets/cloud-auth.js") return "no-cache, must-revalidate";
  // Content-hashed output (chunk names carry their digest; the consolidated
  // shell CSS is emitted as assets/css/app.<hash>.css) and the vendored media
  // never change under the same name, so they are safe to pin for a year.
  if (
    pathname.startsWith("/assets/chunks/") ||
    pathname.startsWith("/assets/css/") ||
    pathname.startsWith("/assets/fonts/") ||
    pathname.startsWith("/assets/sounds/")
  ) {
    // s-maxage makes the shared-cache lifetime explicit instead of inheriting
    // the browser's: content-hashed names never change, on the edge or locally.
    return "public, max-age=31536000, s-maxage=31536000, immutable";
  }
  // Unhashed source, app bundles and styles must revalidate shortly after a
  // deployment; otherwise a browser can keep an old fixed-name bundle for a year.
  if (
    pathname.startsWith("/src/") ||
    pathname.startsWith("/styles/") ||
    /\.(?:js|css)$/.test(pathname)
  ) {
    return "public, max-age=60, must-revalidate";
  }
  return "public, max-age=31536000, stale-while-revalidate=86400";
}

// HTTP header names are case-insensitive. Normalize them while merging so a
// function's lower-case `content-type` cannot coexist with an upper-case copy.
function mergeHeaders(...sets) {
  const headers = new Map();
  for (const set of sets) {
    for (const [name, value] of Object.entries(set || {})) {
      headers.set(name.toLowerCase(), { name, value });
    }
  }
  return Object.fromEntries([...headers.values()].map(({ name, value }) => [name, value]));
}

module.exports = {
  CONTENT_SECURITY_POLICY,
  DEPLOYMENT_SECURITY_HEADERS,
  API_SECURITY_HEADERS,
  cacheControlFor,
  mergeHeaders
};
