// Build-time CSS consolidation for the public shell.
//
// WHY: index.html shipped 31 blocking first-party stylesheets (32 links, one
// duplicated asset). Even from the service worker's cache each one costs a
// round trip, and because they are separate origins-of-layout the browser must
// wait for the whole set before it can consider the render-blocking phase done.
// Measured on repeat visits with the cache warm this dominated first paint
// (304-512 ms) compared with a single consolidated sheet (212-236 ms).
//
// WHAT: every first-party `<link rel="stylesheet" href="./styles/…|./assets/…">`
// in the document body/head is replaced by ONE content-hashed file,
// `assets/css/app.<hash>.css`, whose order is exactly the order the links had.
// Order matters: theme.css must precede design-system.css, animation tokens
// must precede loading-system.css, etc. Nothing is reordered or dropped.
//
// The file is content-hashed because it is served with an immutable cache
// header (it replaces 31 unhashed URLs, so the old "revalidate every 60 s"
// policy would otherwise defeat the point of bundling).
//
// URL REWRITING: a stylesheet moved from /styles/x.css to /assets/css/… must
// still resolve its own relative url()s (the two self-hosted WOFF2 fonts in
// typography-upgrade.css are `url(../assets/fonts/…)`). Each url() is resolved
// against the file's ORIGINAL location and re-emitted relative to
// /assets/css/, so the compiled bundle fetches exactly the same bytes as before.
//
// @import is NOT flattened (none of the 31 sheets use it today, asserted by
// tests/test-css-bundle.cjs). If one appears, the build fails loudly instead of
// silently shipping a relative import that no longer resolves.
//
// The bundler is idempotent: `index.html` is edited in place, so run it only
// from scripts/build.mjs on the generated `dist/` copy.

import { createHash } from "node:crypto";
import { readFile, writeFile, stat } from "node:fs/promises";
import path from "node:path";

const LINK_RE = /[ \t]*<link\b[^>]*\brel="stylesheet"[^>]*>[ \t]*\n?/g;
const HREF_RE = /\bhref="([^"]+)"/;

/** Sheets this module has already produced are never inputs again (idempotent). */
const GENERATED_RE = /^\/assets\/css\/app\.[a-f0-9]+\.css$/;

/** Only first-party, same-directory-tree sheets are consolidated. */
function isConsolidatable(href) {
  if (typeof href !== "string") return false;
  const pathname = href.replace(/^\./, "");
  if (GENERATED_RE.test(pathname)) return false;
  return href.startsWith("./styles/") || href.startsWith("./assets/");
}

/** Resolve `url(...)` targets against the sheet's original location. */
function rewriteUrls(css, sourceHref, outHref) {
  const fromDir = path.posix.dirname(sourceHref.replace(/^\.\//, ""));
  const toDir = path.posix.dirname(outHref.replace(/^\.\//, ""));
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (match, quote, target) => {
    const value = target.trim();
    if (
      !value ||
      value.startsWith("data:") ||
      value.startsWith("#") ||
      value.startsWith("/") ||
      /^[a-z][a-z0-9+.-]*:/i.test(value) // http:, https:, blob:, …
    )
      return match;
    const absolute = path.posix.normalize(path.posix.join(fromDir, value));
    let relative = path.posix.relative(toDir, absolute);
    if (!relative.startsWith(".")) relative = "./" + relative;
    return `url(${quote || ""}${relative}${quote || ""})`;
  });
}

/**
 * Consolidate the shell stylesheets of a built `dist/` tree.
 *
 * @param {string} distDir        directory containing index.html + the css trees
 * @param {object} [options]
 * @param {string} [options.indexFile="index.html"]
 * @param {string} [options.outHref]  output href; default content-hashed
 * @returns {Promise<{applied:boolean,bundleHref:string|null,files:number,bytes:number,reason?:string}>}
 */
export async function consolidateShellCss(distDir, options = {}) {
  const indexFile = options.indexFile || "index.html";
  const indexAbs = path.join(distDir, indexFile);
  let html;
  try {
    html = await readFile(indexAbs, "utf8");
  } catch {
    return { applied: false, bundleHref: null, files: 0, bytes: 0, reason: "no index.html" };
  }

  const links = [...html.matchAll(LINK_RE)];
  if (!links.length)
    return { applied: false, bundleHref: null, files: 0, bytes: 0, reason: "no stylesheet links" };

  const sheets = []; // { href, css }
  const consolidated = new Set();
  for (const match of links) {
    const href = match[0].match(HREF_RE)?.[1];
    if (!isConsolidatable(href) || consolidated.has(href)) continue;
    consolidated.add(href);
    const abs = path.join(distDir, href.replace(/^\.\//, ""));
    sheets.push({ href, css: await readFile(abs, "utf8") });
  }
  if (!sheets.length)
    return {
      applied: false,
      bundleHref: null,
      files: 0,
      bytes: 0,
      reason: "nothing to consolidate"
    };

  // Detect @import: flattening it here (with correct nesting + media) is a
  // bigger change than this pass needs. Fail the build rather than ship a
  // broken relative import.
  const imports = sheets.filter(({ css }) => /@import\b/.test(css));
  if (imports.length)
    throw new Error(
      "CSS bundle cannot flatten @import in: " + imports.map(({ href }) => href).join(", ")
    );

  // Content for the bundle, in the exact document order the links appeared.
  const body = sheets.map(({ href, css }) => `/* ---- ${href} ---- */\n${css}`).join("\n");
  const hash = createHash("sha256").update(body).digest("hex").slice(0, 10);
  const outHref = options.outHref || `./assets/css/app.${hash}.css`;
  const outAbs = path.join(distDir, outHref.replace(/^\.\//, ""));

  const bundled = sheets
    .map(({ href, css }) => `/* ---- ${href} ---- */\n${rewriteUrls(css, href, outHref)}`)
    .join("\n");

  await stat(path.dirname(outAbs)).catch(async () => {
    const { mkdir } = await import("node:fs/promises");
    await mkdir(path.dirname(outAbs), { recursive: true });
  });
  await writeFile(outAbs, bundled);

  // Replace the link set with one link at the position of the FIRST
  // consolidated link, so relative order against any stylesheet we left alone
  // (there are none today, but the code does not assume that) is preserved.
  let replaced = false;
  // NOTE: in a replace() callback the first argument is the matched STRING, so
  // the href has to be re-extracted from it (an earlier version indexed it as
  // if it were a match array and silently matched nothing).
  html = html.replace(LINK_RE, matched => {
    const href = matched.match(HREF_RE)?.[1];
    if (!consolidated.has(href)) return matched;
    if (replaced) return "";
    replaced = true;
    const indent = (matched.match(/^[ \t]*/) || [""])[0];
    return `${indent}<link rel="stylesheet" href="${outHref}" />\n`;
  });
  // A <noscript> fallback for a consolidated sheet would now point at a file
  // that is still shipped but no longer linked: leave those alone (they are
  // valid standalone sheets) — only the promoted-link copies above change.
  // Empty wrappers left behind by that replacement are removed, and the blank
  // lines it leaves in the head are collapsed.
  html = html.replace(/[ \t]*<noscript>\s*<\/noscript>\n?/g, "").replace(/\n{3,}/g, "\n\n");

  await writeFile(indexAbs, html);

  return {
    applied: true,
    bundleHref: outHref,
    files: sheets.length,
    bytes: Buffer.byteLength(bundled, "utf8")
  };
}

/** Cache-Control value the bundle must be served with (immutable, hashed). */
// The bundle filename carries a content hash, so both the browser and any
// shared cache (CDN/proxy) may keep it for a year; naming the shared-cache
// lifetime explicitly stops a proxy from inheriting a shorter browser TTL or
// applying its own heuristic freshness.
export const CSS_BUNDLE_CACHE_CONTROL = "public, max-age=31536000, s-maxage=31536000, immutable";

/** Shape the cache policy and both deploy adapters must recognise. */
export const CSS_BUNDLE_PATH_PREFIX = "/assets/css/";
