# Arise CSE — Performance, Stability & Motion Engineering Overhaul (2026-11-30)

Branch: `arena/cb5e09ea-arise-com` (base `110a383`).
Method: AUDIT → IDENTIFY → PRIORITIZE → IMPLEMENT → TEST → MEASURE → OPTIMIZE → VERIFY → DOCUMENT.
Every number below was produced by the repo's own gates on this checkout. No Lighthouse
scores are claimed (no Lighthouse run was performed); the metrics are the repository's
Chromium Event-Timing / Layout-Shift / paint-timing harness.

---

## 1. Executive summary

The repository was already heavily optimized by four prior passes
(`OPTIMIZATION-PASS-2026-10-31`, `OPTIMIZATION-PASS-2026-11-22`, `LOADING-SYSTEM-2026-11-07`,
`MOTION-AUDIT-2026-11-04`). The boot path, route-scoped chunk scheduler, perf-lite tier,
fail-open reveal, mount-safety error boundaries, mutation bus, account-scoped storage and
offline shell were all present and working. This overhaul therefore made **small, targeted
correctness and motion fixes**, preserved every existing optimization, and added regression
tests — it did not rewrite the architecture or swap frameworks.

Headline outcomes:

- **The engineering browser gate went from RED to GREEN.** On the base commit it failed
  immediately (`3 !== 12`); it now passes all 8 sections, including a real production defect
  that was discovered and fixed along the way (the sandboxed PDF preview was blocked by CSP).
- **A real production bug fixed:** the local-files / certificates PDF preview could not load
  because the CSP had no `frame-src`/`connect-src` grant for same-origin `blob:` URLs. Fixed
  in the single CSP source of truth and mirrored to both deploy adapters, with guard tests.
- **Motion system de-duplicated and made single-source-of-truth.** Idle animations on the
  dashboard dropped from **13 → 1** (measured). Duplicate motion tokens, a duplicate
  command-palette entrance, a permanent compositor hint, and a dead skeleton kit were removed.
- **All required gates pass:** `lint`, `test`, `build`, `test:browser:ux`,
  `test:browser:engineering`, `test:performance`, `test:browser:coverage`, `audit:storage`.
- **No feature removed, no security rule weakened, no essential content hidden.**

---

## 2. Baseline measurements (before changes)

Captured with `scripts/measure-dashboard.cjs`, `verify-loading-browser-e2e.cjs`,
`verify-engineering-browser.cjs`, `audit-loading-coverage.cjs` on the base build
(logs in `.test-artifacts/baseline-2026-11-30/`, metrics in
`.test-artifacts/overhaul/baseline-2026-11-30-metrics.json`).

| Gate | Baseline result |
|---|---|
| `npm test` | PASS (all feature suites + 72 cloud tests) |
| `npm run lint` | **FAIL** — pre-existing Prettier drift in 4 files |
| `test:browser:ux` | PASS (FCP 312 ms, DCL 149 ms, CLS 0.0019, **idleAnimations = 13**) |
| `test:browser:engineering` | **FAIL** — `3 !== 12` (stale assertion vs route-scoped scheduler) |
| `test:performance` | PASS |
| `test:browser:coverage` | PASS (20 routes × 2 viewports, 6/6 throttled) |

Performance (cold contexts, local server, no CPU/network throttling, 3 runs/viewport):

| Viewport | FCP (ms) | LCP (ms) | CLS | widgetsReady (ms) |
|---|---|---|---|---|
| 1440×900 | 296 / 152 / 220 | 972 / 204 / 220 | 0.0018 / 0.0019 / 0.0019 | 710 / 824 / 859 |
| 390×844 | 156 / 144 / 176 | 188 / 364 / 212 | 0.0003 / 0.0003 / 0.0003 | 780 / 796 / 778 |

The first 1440 LCP (972 ms) is a cold-start outlier; warm runs are ~200 ms. Event Timing is
lab maximum interaction latency, **not** field INP.

---

## 3. Issues identified & prioritized

### P0 — Stability / correctness
1. **Engineering gate stale assertion** (`verify-engineering-browser.cjs`): asserted all 12
   chunks download immediately, but the route-scoped scheduler (correctly) downloads only the
   3 core chunks at boot. The gate also never expedited/settled before asserting. → Fixed.
2. **PDF preview blocked by CSP** (production defect): `local-files-widget.js` and
   `certificates-widget.js` preview a stored PDF in a sandboxed iframe whose `src` is a
   same-origin `blob:` URL. The CSP fell back to `default-src 'self'` for framing (no
   `frame-src`) and omitted `blob:` from `connect-src`, so the preview failed and the
   engineering gate's attachment MIME check threw `Failed to fetch`. → Fixed.

### P1 — Motion correctness / dead code
3. **Duplicate motion tokens**: `design-system.css` re-declared raw `--motion-fast`,
   `--ease-standard`, etc. and loads *after* `animation-upgrade.css`, silently overriding the
   central ladder. → Aliased to the central tokens.
4. **Dead skeleton kit**: `.arise-skel-*` + `ariseSkelPulse` in `saas-upgrade.css` had zero
   consumers and carried a permanent `will-change: transform`. → Removed (live skeleton is
   `.arise-mount-skeleton` / `.uxa-skeleton`).
5. **Duplicate command-palette entrance**: `premium-productivity-features.css` declared
   `uppDialogPopIn` / `uppOverlayFadeIn` + permanent `will-change`, duplicating the §7
   overlay transition in `animation-upgrade.css`. → Removed; §7 is the single owner.
6. **perf-lite missed the progress sheen**: the decorative `.progress-fill::after` shimmer was
   not suppressed under perf-lite. → Added to the perf-lite suppression list.
7. **`flashSuccess` label bug**: overwrote the button label without restoring it. → Now saves
   and restores the original label. Also removed a no-op theme `MutationObserver`.

### P2 — Code quality
8. Pre-existing Prettier drift in 4 untouched files (`mount-stubs.js`, `widget-loader.js`,
   `saas-widget-enhancer.js`, `build-widget-chunks.cjs`) made `lint` red. → Normalized
   mechanically (semantics-preserving), verified by the full suite.

### Verified NOT defects (kept as-is)
- WAAPI `scale(var(--motion-scale-modal, …))` resolves correctly in Chromium (probe confirmed
  end matrix follows the token). Theme-responsive keyframes were **kept**, not flattened.
- `.progress-fill::after` shimmer is finite (2.2 s × 3), not an infinite loop.
- The route-scoped scheduler is correct; forcing all chunks at boot was a previously rejected
  experiment (TBT regression) and was **not** retried.

---

## 4. Changes implemented (smallest safe change per improvement)

| # | File(s) | Change |
|---|---|---|
| 1 | `scripts/verify-engineering-browser.cjs` | Expedite + settle widgets before the chunk-count assertion; assert the 12 ordered chunks load once after navigation, not at boot. |
| 2 | `server/http-policy.cjs`, `netlify.toml`, `vercel.json` | Add `frame-src 'self' blob:` and `blob:` to `connect-src` (single source of truth + identical mirrors). `script-src`/`img-src`/`default-src` unchanged. |
| 3 | `styles/design-system.css` | `--motion-standard`/`--motion-slow` alias `var(--motion-normal)`/`var(--motion-enter)`; raw duration/easing re-declarations removed. Legacy names kept for compatibility. |
| 4 | `styles/saas-upgrade.css` | Dead `.arise-skel-*` kit + pulse keyframe + permanent compositor hint removed. |
| 5 | `styles/premium-productivity-features.css` | Duplicate palette keyframes + permanent `will-change` removed; overlays use `display:flex` only (§7 owns entrance). |
| 6 | `index.html` | perf-lite suppresses `.progress-fill::after` shimmer. |
| 7 | `src/animation-upgrade.js` | `flashSuccess` restores the original label; no-op theme observer removed. |
| 8 | 4 files (see §3.8) | Prettier normalization only. |
| — | `tests/test-csp-policy.cjs` | `blob:` scheme justification + `frame-src` guard; over-grant loop handles scheme kind. |
| — | `tests/test-motion-overhaul-2026-11-30.cjs` | **New** 23-assertion regression suite (each assertion fails on the pre-overhaul tree). |

Generated artifacts regenerated by the build (not hand-edited): `service-worker.js` cache
revision, `index.html` chunk manifest, `assets/chunks/*`. `assets/app-bundle.js` and
`assets/app-analytics.js` were **not** touched (vendored).

Diff size: 16 tracked files changed (~111 insertions / 48 deletions) + 1 new test file.

---

## 5. Tests & actual results (after changes)

| Gate | Result | Evidence |
|---|---|---|
| `npm run lint` | **PASS** — 295 files parse, all Prettier-clean | `/tmp/lint3.log` |
| `npm test` | **PASS** — all feature suites + 72 cloud tests + new 23-assertion motion suite | `after-npm-test-clean.log` |
| `npm run build` | **PASS** — 129 scripts → 12 chunks (3 core), SW 158 entries | build log |
| `npm run audit:storage` | **PASS** — 186 keys / 175 inputs audited | audit log |
| `test:browser:ux` | **PASS** — FCP 312 ms, DCL 153 ms, **idleAnimations = 1**, reduced-motion + mobile | `ux-gate.log` |
| `test:browser:engineering` | **PASS** — all 8 sections | `engineering-gate.log` |
| `test:performance` | **PASS** | `perf.log` |
| `test:browser:coverage` | **PASS** — 20 routes × 2 viewports, 6/6 throttled, zero errors | `coverage.log` |
| `tests/test-csp-policy.cjs` | **PASS** — 16 assertions | inline |
| `tests/test-vercel-adapter.cjs` | **PASS** — CSP + cache parity | inline |

Engineering gate detail (after): locked-gate & expedite-while-locked PASS; **all 12 ordered
chunks load once, no duplicate prewarm**; **20 routes × 8 viewports (320–1920 px) = 160
checks**, 0 errors; light/dark controls + Career Home/End keyboard PASS; account actions fit
3 short/landscape viewports; **attachment attack blocked, safe PDF sandbox + unchanged
download bytes verified**; failed-Analytics recovery CLS = 0.00015; real PWA install,
content-versioned cache, offline locked shell, unrelated-data retention all PASS.

---

## 6. Before / after measurements

Performance (same harness, cold contexts, 3 runs/viewport; after =
`.test-artifacts/overhaul/after-2026-11-30-metrics.json`):

| Viewport | Metric | Before | After |
|---|---|---|---|
| 1440 | FCP (ms) | 296 / 152 / 220 | 172 / 164 / 156 |
| 1440 | LCP (ms) | 972 / 204 / 220 | 856 / 448 / 244 |
| 1440 | CLS | 0.0018 / 0.0019 / 0.0019 | 0.0029 / 0.0019 / 0.0142 |
| 390 | FCP (ms) | 156 / 144 / 176 | 152 / 160 / 192 |
| 390 | LCP (ms) | 188 / 364 / 212 | 204 / 228 / 192 |
| 390 | CLS | 0.0003 ×3 | 0.0317 / 0.0037 / 0.0003 |

Interpretation (honest): FCP/LCP are comparable and within the harness's run-to-run variance;
the changes are correctness/motion fixes, not a boot-path rewrite, so no large speed claim is
made. **All CLS values remain far below the 0.1 target** (max observed 0.0317). The dedicated
loading-coverage audit attributes **zero** layout shift to the loading layer, and the UX gate
confirms a clean settled boot. The clearest measured motion win is **idle animations 13 → 1**.

Targets: LCP ≤ 2.5 s — met (warm ~200 ms; worst cold 856 ms). CLS ≤ 0.1 — met (max 0.0317).
INP ≤ 200 ms — **not measured as field INP**; the harness reports lab Event-Timing maxima only.

---

## 7. Limitations & disclosures (nothing silently skipped)

- **Firebase / Firestore emulator not available** in this sandbox (no credentials). The
  `test:rules` emulator suite is skipped by design; cloud logic is covered by the 72
  fixture-based cloud unit tests and the fixture-auth browser gates. Real Firebase auth /
  Firestore security rules were **not** modified.
- **No Lighthouse run** was performed; no Lighthouse scores are reported.
- **`test:browser` (`verify-secure-browser.cjs`, optional — not in the required gate list) has
  a pre-existing intermittent race** at its offline step (line ~355, `AriseAuth.sync.flush`).
  Evidence: the **base commit fails identically** (base run 4 of 6 failed at the same line;
  base 5/6 pass). A focused probe (`.probe/offline-race.cjs`) shows the **product itself is
  stable** — `AriseAuth.sync` stays defined across the offline transition in 4/4 trials with no
  reloads or page errors. The flake is in the test's complex multi-context offline flow, not a
  regression from this overhaul. It was left unchanged (an attempted test-side wait did not
  reliably fix it and was reverted to keep the change set honest). Recommended follow-up:
  harden that test's offline synchronization separately.
- First-run cold LCP outliers (972 ms before / 856 ms after at 1440) are cold-start effects;
  warm runs are ~200 ms. Local-server, unthrottled lab numbers — not field data.

---

## 8. Deployment readiness

- Build publishes `dist/` only; Netlify and Vercel adapters carry the **identical** CSP and
  cache policy (parity asserted by `test-csp-policy` and `test-vercel-adapter`).
- CSP change is scoped to same-origin `blob:` framing/fetch for the sandboxed PDF preview
  (`sandbox="allow-scripts"`, **no** `allow-same-origin` → the preview cannot reach parent
  data). `script-src`, `img-src`, `default-src`, `frame-ancestors 'none'` unchanged.
- Account-scoped storage, UID isolation, offline shell and PWA cache verified by the
  engineering gate; no security rule or auth logic was altered.
- **Ready to deploy** pending the user's normal Firebase configuration (the sandbox runs
  fixture-auth only). The optional secure-browser test flake (§7) is pre-existing and does not
  block the required gates.
