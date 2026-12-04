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

### 2.3 First install no longer downloads duplicate JavaScript (finished in §5.1)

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

scripts/tools/build-widget-chunks.cjs  derive the offline list from the chunk manifest
src/saas-widget-enhancer.js            signature-guarded bar/chip sync
src/boot/ambient-sound.js              build the panel on first interaction
src/animation-upgrade.js               coalesce modal adoption to one scan per frame
styles/shell-overrides.css             new: the three inline <style> blocks, verbatim
index.html                             link the sheet; drop 305 lines of inline CSS
server/http-policy.cjs, netlify.toml, vercel.json, scripts/lib/css-bundle.mjs
                                       s-maxage on content-hashed assets only
tests/test-placement-engine.js         assert offline coverage, not the literal list
tests/test-optimization-pass.cjs, test-motion-overhaul-2026-11-30.cjs,
test-readiness-path-planner.js         read the extracted stylesheet
tests/test-server-http-policy.cjs, test-vercel-adapter.cjs, test-p0-cache-pass.cjs
                                       pin the new cache headers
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
node scripts/measure-dashboard.cjs after-p1p2-2026-12-04
npm run test:browser:icons                      # icon + ambient-panel integration
```

Second-visit re-measure for this branch (unthrottled, `measure-dashboard.cjs`):
**45 requests** at both 1440 px and 390 px, CLS 0.0018–0.0019 (baseline `23897ed`
on the same harness: 77 requests, CLS 0.0018/**0.0175**/**0.0298** in the same
three runs, so the CLS spread belongs to the baseline build).

Baseline for the A/B was built from a clean `git archive HEAD` export of
`23897ed` and served by the same `scripts/serve.mjs`.

`tests/test-p0-cache-pass.cjs` fails on `23897ed` (no bundler, no immutable
branch, guarded source skip, no `/assets/css/` cache rule) and passes here, so
the suite is a regression test and not a restatement of the code.

## 5. P1 — offline cache and boot-path duplicate work

### 5.1 The extended offline cache stops storing a second copy of every widget

`scripts/tools/sw-extended-base.json` listed 160 URLs; 121 of them were
`./src/*.js` widget sources that are embedded **verbatim** inside the 12 boot
chunks, which were already in the same cache list. A first install therefore
downloaded roughly 4.1 MB of JavaScript twice.

`scripts/tools/build-widget-chunks.cjs` now derives the list: any base entry that
the chunk manifest covers is dropped, unless `index.html` loads it directly
(a `src=` tag or a `data-src` protected placeholder), in which case it stays.
The result is generated, not hand-maintained, so it cannot drift:

| | before | after |
|---|---|---|
| `EXTENDED_SHELL` entries | 172 (160 base + 12 chunks) | **51** |
| cached bytes | 9.66 MB | **5.53 MB** |
| `./src/*.js` entries | 121 | **0** |

Nothing loses offline coverage: the bytes are in the chunks, and the `?chunks=0`
debug path still resolves sources through the fetch handler's
network-or-cache branch. `tests/test-placement-engine.js` was asserting the old
literal list; it now asserts the property that actually matters ("this file is
available offline — listed directly, or embedded in a cached chunk"), so it keeps
guarding the behaviour instead of the mechanism.

### 5.2 The widget enhancer stops re-scanning the route on every mutation

`src/saas-widget-enhancer.js` runs its bar/chip sync from the mutation bus, from
the header observer, and from a 140 ms trailing debounce — three triggers for one
React commit. The first two already coalesce (150 ms), but the scan itself was
unconditional: `discoverWidgets()` re-walked the route body and re-read every
card's text just to rebuild identical chips.

`syncEnhancements()` now computes a signature (route title + the ordered widget
labels the bar would show) and returns early when the settled bar already
matches it. The signature is written where the chips are actually committed, so
it cannot get ahead of the DOM.

### 5.3 Ambient-sound panel builds on first interaction

`src/boot/ambient-sound.js` built its controls, `<audio>` element and listeners
during boot (~130 ms of self time at 4× CPU) for a panel most sessions never
open. The builder is now deferred to the first `pointerdown` / `keydown` /
`touchstart`, `arise:widgets-ready`, or an explicit
`window.__ariseStartAmbientSound()` call. `scripts/verify-icon-browser.cjs` now
presses a key before asserting the panel, which is what a keyboard user does.

### 5.4 Modal adoption is coalesced to one scan per frame

`src/animation-upgrade.js` re-ran `adoptModals()` on every mutation batch. The
selector spans four branches (`[data-open]`, `[aria-modal]`, `[role="dialog"]`)
and measured ~560 ms of self time during boot on a 4×-throttled phone. Calls are
now coalesced through a single trailing `requestAnimationFrame`; the public
`adoptModals` API stays synchronous and unchanged.

### 5.5 Measured effect (Chromium, 4× CPU, 390 px)

| | before | after |
|---|---|---|
| Slowest self-time frame during boot | `adoptModals` 559 ms | 328 ms |
| `document.querySelectorAll` calls in boot | 99 | **66** |
| `document.querySelector` calls in boot | 84 | **74** |
| Ambient-sound self time in boot | 99–131 ms | **0** (not built) |

## 6. P2 — shared-cache lifetimes, inline shell CSS

### 6.1 `s-maxage` on content-hashed assets only

Content-hashed assets (`/assets/chunks/*`, `/assets/css/app.<hash>.css`, fonts,
sounds) now name their shared-cache lifetime explicitly:
`public, max-age=31536000, s-maxage=31536000, immutable` — in
`server/http-policy.cjs`, `netlify.toml`, `vercel.json` and the
`CSS_BUNDLE_CACHE_CONTROL` constant the bundler exports.

Fixed-name code (`app-bundle.js`, `app-styles.css`, `/src/*`, `/styles/*`) was
deliberately **not** given `s-maxage`: a CDN holding an hour-old unhashed bundle
right after a deploy is exactly the failure the SW policy exists to prevent.

### 6.2 The 22 KB of inline `<style>` blocks moved to a pre-paint stylesheet

`index.html` carried three inline `<style>` blocks (`arise-instant-shell-css`,
`perf-lite-css`, `ambient-sound-system-style`, ~22 KB) plus a duplicate
`@font-face` pair that `styles/typography-upgrade.css` already declares. They are
now `styles/shell-overrides.css`, linked from the `<head>` **before** the first
paint, verbatim (rules unchanged, only the `-webkit-backdrop-filter` twin added
that the cross-browser gate requires). The committed `index.html` loses 305 lines
and the document no longer re-sends CSS that is identical on every navigation.

Tests that intentionally assert against the shell CSS now read the stylesheet
(`tests/test-optimization-pass.cjs`, `test-motion-overhaul-…`,
`test-readiness-path-planner.js`); the assertions themselves were not loosened.

### 6.3 Readiness-slot CLS: investigated, not changed

The 0.017 CLS attributed to the readiness slot swap could not be reproduced on
this build or on the baseline under the app's own conditions (repeat visit,
150 ms RTT / 200 kbps, 4× CPU, 1440 px): **0.0002 CLS, one shift, 0.0002** —
the reservation in `styles/shell-overrides.css` already holds the final height
(`#lpa50-readiness-card` 572 px vs 568 px reserved, planner measured 470 px vs
469 px reserved at 1440 px). It only appears in unthrottled single runs where the
widget chunks land after the measurement window. No further reservation was
added: padding the reservation to the worst case would add permanent empty space
on every load to chase a shift that the reservation already removes when the
widgets actually mount inside the window.

## 7. Known trade-offs / follow-ups

1. **The `idleAnimations` counter in `verify-loading-browser-e2e.cjs` is noisy.**
   It read 2 for this build and 19 for the baseline in one run, and 19 for this
   build in the next; the animation inventory is unaffected by this pass (no
   keyframes or selectors were added or removed — the applied CSS bytes are
   identical). A single-run sample of a live animation count is not a stable
   metric.
2. **The 0.017 CLS run** is a stale measurement of the readiness slot swap:
   see §6.3 for the reproductions. The reservation fixed it; the remaining runs
   that show it are unthrottled ones where the widget lands after the window.
3. **`/assets/app-analytics.js` is still network-first** even though it is a
   lazy singleton. It was left alone deliberately: its name is not hashed, so it
   belongs in the "a deploy must win" set. If it is ever content-hashed, it can
   move to the immutable branch with no other change.
4. **The per-feature stylesheets are still shipped.** They are no longer linked
   from the built page, but `dist/styles/*` and `dist/assets/app-styles.css`
   remain because the `?chunks=0` debug path and 20 feature tests reference them.
   Removing them entirely would be a separate, larger decision.
