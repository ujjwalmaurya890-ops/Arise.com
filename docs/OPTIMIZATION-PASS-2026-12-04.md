# Arise — P0 cache & payload pass (2026-12-04)

Branch: `arena/983f5c3b-arise-com` (base `23897ed` on `main`).
Scope: the two P0 items from the optimization review of this build — **the
service worker revalidating every asset on every visit**, and **the 31 blocking
shell stylesheets**. Nothing else was touched.

Every number below comes from the repository's own harness on this checkout.
Lighthouse was not run; field/CrUX data does not exist for this app.

---

## 1. Result

| Metric (repeat visit, 150 ms RTT / 200 kbps, SW installed, 1440 px) | Before | After |
|---|---|---|
| HTTP responses on a repeat visit | **71** | **38** |
| …stylesheet responses | **38** | **6** |
| …script responses | 25 | 24 |
| First contentful paint (median of 3) | **472 ms** | **260 ms** |
| Dashboard interactive `__ariseWidgetsReady` (median) | 1215 ms | 852 ms |
| Responses on the very first visit | 80 (38 CSS) | 48 (6 CSS) |
| `document.styleSheets` after boot, all 20 routes visited | 116 | 84 |
| CSS bytes applied | 14 066 KB of rule text | **14 066 KB — identical** |
| Dashboard bytes/requests in `measure-dashboard.cjs` | 77 req, 4511 KB | **45 req, 4511 KB** |
| Boot CLS (gate) | 0.0018–0.0019 | 0.0018–0.0019 (one 0.017 run, identical on both builds) |
| `npm test` | 104 files green | **105 files green** |
| Engineering gate / UX gate / coverage / icons / storage | pass | **pass** |

Unchanged on purpose: the app shell bytes (`app-bundle.js` 632 KB, chunks 2.8 MB,
fonts 86 KB). This pass removes *round trips and duplicate work*, not features.

## 2. What changed

### 2.1 One content-hashed shell stylesheet (`scripts/lib/css-bundle.mjs`, new)

`scripts/build.mjs` now consolidates the 33 first-party `<link rel="stylesheet">`
elements of the **built** `dist/index.html` into `./assets/css/app.<hash>.css`,
**in document order**, after minification.

* Order is preserved, so the cascade is bit-for-bit what it was (`theme.css`
  before `design-system.css`, animation tokens before `loading-system.css`, …).
* `url()` targets are rewritten against each file's original location, so
  `styles/typography-upgrade.css`'s `url(../assets/fonts/…)` still resolves from
  the new directory. Verified in Chromium: both WOFF2 fonts load
  (`Inter 100 900`, `JetBrains Mono 100 800`), theme tokens apply
  (`--background: #090B10`).
* `@import` is refused at build time rather than silently shipped broken.
* The bundler is idempotent and leaves `./assets/css/app.*.css` alone on re-runs.
* Committed `index.html` is untouched: per-feature links remain the source of
  truth (20 feature tests assert them, and every stylesheet stays independently
  loadable for the `?chunks=0` path).
* The empty `<noscript>` wrappers that only existed to un-defer
  `media="print"` sheets are removed with the links they wrapped.

Why this is safe where the 2026-11-22 experiment was not: that attempt deferred
sheets *after* first paint and paid a promote-then-relayout (0.0227 CLS at
1440 px, 0.1459 at 390 px). Here the sheets are never deferred — they are one
blocking file that arrives before the first paint. Measured effect on the
previously-fragmented CSS coverage: **identical applied bytes**, 32 fewer sheet
objects.

### 2.2 Service worker: cache-first for immutable assets (`service-worker.js`)

`networkFirst()` was answering *every* script and stylesheet, which puts a real
network round trip in front of bytes the browser already holds. There is now an
explicit split:

| Path | Strategy |
|---|---|
| `/assets/chunks/wNN.<hash>.js`, `/assets/css/app.<hash>.css`, `/assets/fonts/*`, `/assets/sounds/*` | `cacheFirst` — these are exactly the paths the server declares `public, max-age=31536000, immutable` |
| documents / navigations | `networkFirst` (unchanged, 3 s cached fallback) |
| `/assets/cloud-auth.js`, `/src/cloud/*` | `networkFirst` + `cache: "no-store"` (unchanged, now decided first) |
| fixed-name code: `app-bundle.js`, `app-styles.css`, `app-analytics.js`, `/src/*`, `/styles/*` | `networkFirst` (unchanged) |

A stale-while-revalidate tier for the fixed-name shell was implemented, measured
and then **removed on purpose**: `tests/cloud/service-worker-lifecycle.test.cjs`
pins the rule that "fixed-name code prefers the current response, not one-hour-old
code", and that is a deploy-safety property worth more than the milliseconds it
would buy. Three new tests now pin the immutable split in both directions.

### 2.3 First install no longer downloads 3.4 MB of duplicate JavaScript

`fillExtendedCache()` skipped the individual `/src/*.js` files only *after* the
first chunk had been cached (`if (chunksOk && …)`), so a first install fetched
every widget source **and** the chunks that already contain those sources
verbatim. The guard is now unconditional while chunks are succeeding; the
`?chunks=0` source-file path still works and falls back to network-or-cache.

### 2.4 Cache policy for the new hashed directory

`server/http-policy.cjs` (single source of truth), `netlify.toml` and
`vercel.json` all serve `/assets/css/*` as `immutable` — the bundle's name
changes whenever its bytes change, so it can never be stale. Fixed-name CSS
(`/styles/*`, `app-styles.css`) keeps `max-age=60, must-revalidate`.

## 3. Files changed

```
scripts/lib/css-bundle.mjs            new: consolidation + url() rewriting + @import guard
scripts/build.mjs                     run the bundler on dist/, minify the result
service-worker.js                     assetIsImmutable → cacheFirst; unconditional source skip
server/http-policy.cjs                /assets/css/ is immutable
netlify.toml, vercel.json             mirror that rule
tests/test-p0-cache-pass.cjs          new: 15 checks (red on 23897ed)
tests/cloud/service-worker-lifecycle.test.cjs  +3 runtime tests for the immutable split
tests/test-cross-browser-compat.cjs   source scan now skips build outputs (dist/, .test-artifacts/)
docs/OPTIMIZATION-PASS-2026-12-04.md  this report
```

## 4. Verification

```bash
npm run build                     # "Shell CSS: 33 stylesheets -> ./assets/css/app.<hash>.css (379 KiB)"
npm test                          # 105 files, 0 failures (incl. the new suite)
npm run lint && npm run format:check
npm start &                       # :8123
node scripts/verify-engineering-browser.cjs   # 8/8
node scripts/verify-loading-browser-e2e.cjs   # 8/8, boot CLS 0.0018
node scripts/audit-loading-coverage.cjs       # 20 routes × 2 viewports, 6/6 throttled
node scripts/verify-icon-browser.cjs          # pass
node scripts/measure-dashboard.cjs after-p0-2026-12-04
```

Baseline for the A/B was built from a clean `git archive HEAD` export of
`23897ed` and served by the same `scripts/serve.mjs`.

`tests/test-p0-cache-pass.cjs` fails on `23897ed` (no bundler, no immutable
branch, guarded source skip, no `/assets/css/` cache rule) and passes here, so
the suite is a regression test and not a restatement of the code.

## 5. Known trade-offs / follow-ups

1. **The `idleAnimations` counter in `verify-loading-browser-e2e.cjs` is noisy.**
   It read 2 for this build and 19 for the baseline in one run, and 19 for this
   build in the next; the animation inventory is unaffected by this pass (no
   keyframes or selectors were added or removed — the applied CSS bytes are
   identical). A single-run sample of a live animation count is not a stable
   metric.
2. **The one 0.017 CLS run** comes from the two readiness widget slots being
   replaced by their real cards; it reproduces identically on the baseline and is
   a separate P2 item (reserve the final card height, or mount in place).
3. **`/assets/app-analytics.js` is still network-first** even though it is a
   lazy singleton. It was left alone deliberately: its name is not hashed, so it
   belongs in the "a deploy must win" set. If it is ever content-hashed, it can
   move to the immutable branch with no other change.
4. **The per-feature stylesheets are still shipped.** They are no longer linked
   from the built page, but `dist/styles/*` and `dist/assets/app-styles.css`
   remain because the `?chunks=0` debug path and 20 feature tests reference them.
   Removing them entirely would be a separate, larger decision.
