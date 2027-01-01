# ARISE website-wide design enhancement — Phase 1 audit (2027-01-01)

Branch: `arena/d4cdcc93-arise-com`, base `42694cb`.
Status: **audit and baseline only.** No application CSS or JavaScript was changed in this pass. Implementation phases 2–7 from the master brief remain open (see §6).

## 1. Architecture found

- Static shell `index.html` with 44 stylesheet links. Several stylesheets are promoted from `media="print"` after load (`src/boot/promote-stylesheets.js`).
- CSS is layered, in load order: `styles/theme.css` (41 themes, active-theme variables) → `assets/app-styles.css` (generated utility bundle) → `styles/saas-upgrade.css` → `assets/responsive-patch.css` → feature CSS → `styles/animation-upgrade.css` → `styles/loading-system.css` → `styles/typography-upgrade.css` → `styles/design-system.css` (semantic token aliases, last) → `styles/features/**`.
- Theme manager: `src/theme-system.js` exposes `window.AriseThemeSystem` (`applyTheme`, `getStoredTheme`, accent overrides, schedules, import/export). The no-flash bootstrap is `src/boot/theme-bootstrap.js`, which reads `arise-dashboard-theme` and `arise-dashboard-theme-mode` before first paint. Do not write these keys directly from tests or scripts. Doing so triggers the legacy-progress adoption prompt in the cloud gate. Use `AriseThemeSystem.applyTheme` instead.
- Design tokens: `styles/design-system.css` already defines brand, surface, text, border, status (`--success/warning/danger/info` fg/bg/border), focus and chart tokens, plus spacing, radius, elevation and motion scales. These are aliases over the active theme, so every theme and imported theme receives them.
- Typography: local variable fonts only, Inter (`assets/fonts/inter-latin-wght-normal.woff2`, preloaded) and JetBrains Mono. Both use `font-display: optional`. Weights 400/500/600/700 are in use. Type tokens `--fs-*`, `--lh-*`, `--ls-*` are defined and use `clamp()` for display and headings.
- Loading: `styles/loading-system.css` (`.ars-*`, 30 skeleton kinds, shimmer, spinners, progress bars, boot loader, offline banner) and `src/loading-system.js` (`window.AriseLoading`). Shimmer is disabled under `prefers-reduced-motion`, `html.reduce-motion` and `html.perf-lite`.
- Reduced-motion blocks exist in 33 of 44 stylesheets. Focus-visible rules exist in 34.

## 2. Measured baseline (this pass)

| Check | Result |
|---|---|
| `npm ci`, `npm run build` | Pass. 29 stylesheets → 368 KiB shell CSS; 12 widget chunks. |
| `npm test` (full suite including cloud tests) | Exit 0, no failures. |
| Browser QA: Dashboard at 320, 375, 430, 768, 1024, 1366, 1440, 1920 px, dark (`cyberMidnightPro`) and light (`white`) | No horizontal overflow (document scrollWidth ≤ clientWidth) at any width. Zero console errors and zero page errors. |
| Browser QA: Learning, Development, DSA Tracker, Certificates, CGPA Tracker, Hackathon Tracker, Analytics at 375 and 1440 px, both themes | No horizontal overflow. Zero console or page errors. |
| Hardcoded color literals (raw `#hex`/`rgba()`), counted per file | `styles/theme.css` 63 hex (theme definitions, expected); `saas-upgrade.css` 33 hex; `cloud-auth.css` 33 hex; `animation-upgrade.css` 24 hex and 15 rgba; `features/certificates/certificates.css` 13 hex and 38 rgba; `features/placement-tracker/placement-tracker.css` 26 rgba; `features/exam-tracker/exam-tracker.css` 9 rgba; `widget-nav.css` 5 hex and 9 rgba. Many of these sit inside `var(--token, fallback)`, so they are not yet classified as real hardcoding. |

Screenshots: `.probe/shots/baseline/` (gitignored). They show the dashboard and secondary sections in dark and light at all viewports.

## 3. Visual findings from the screenshots

1. **Floating controls crowd mobile content.** At 375 px, the "Session log" launcher (`.fsa-launcher`, `styles/focus-session-audit.css`), the "Saved" sync pill, a round theme button and a circular avatar/help button cluster at the bottom edges. They sit over stat cards and the last widget row, above the bottom navigation. The launcher already has a mobile `bottom` offset, but the cluster still reads as clutter. Needs a single bottom-inset contract for floating UI.
2. **Stat card badge wraps on mobile (light).** "STUDY TODAY" breaks onto two lines in the dashboard stat card at 375 px. The label needs `white-space: nowrap` with a shorter fallback, or a layout change.
3. **Certificates on mobile.** The stats block renders as a narrow, centered column (about 160 px) under the header, not as a full-width grid. Stat-card grid behaviour differs from the dashboard.
4. **Missing-glyph boxes (□).** Emoji used as icons ("Exam Tracker", "Certificates", "Backup", "Smart Import") render as empty boxes in the headless sandbox. This probably reflects the sandbox lacking an emoji font, not an app defect. It must be confirmed on a real device and against `docs/EMOJI-ICON-AUDIT.md` before any change.
5. **Positive observations.** Dark dashboard hierarchy is clear (stat values use colour with tonal icon chips; section headings and muted metadata are distinct). Light theme contrast of body text looked adequate in the screenshots. Bottom navigation is consistent across pages.

## 4. Gaps against the master brief

- Semantic tokens exist, but widget stylesheets still contain literal colours. Migration is needed in certificates, placement tracker, exam tracker, cloud auth, widget nav and animation upgrade.
- Fonts: the brief asks to evaluate Manrope and Plus Jakarta Sans. Not evaluated in this pass. The prior design doc chose Inter and kept the local file count low. That decision is reasonable but should be re-tested visually.
- `font-display: optional` is used instead of `swap`. This avoids layout shift for local fonts, so it is kept unless measurement shows a problem.
- Theme transitions, tooltip and modal behaviour, and keyboard traversal across every widget were not tested in this pass.
- Skeleton coverage for every asynchronous section was not re-audited. The prior loading audit (`docs/LOADING-SYSTEM-2026-11-07.md`) covers the main cases.
- Contrast was not re-measured per theme. The prior design doc records 656 tested pairs (`tests/test-design-system.cjs`).

## 5. Recommended next steps (not executed)

1. Define one floating-UI inset token (bottom-nav height plus safe area) and apply it to the Session log launcher, the sync pill and the theme/help buttons. Verify at 320, 375 and 430 px.
2. Fix the stat badge wrapping and the Certificates stats grid at mobile widths.
3. Classify every literal colour as either a theme definition or a token-migration candidate. Migrate candidates to `design-system.css` tokens with no visual change in the dark and light defaults. Check with the existing `tests/test-design-system.cjs`.
4. Confirm emoji rendering on a real device and decide whether the icon system should replace them.
5. Run the per-theme contrast check across all 41 themes after any token change.
6. Re-run the QA probe (`.probe/qa.cjs`, gitignored) and compare before and after screenshots.

## 6. Status of the master brief

| Phase | State |
|---|---|
| 1. Codebase audit | Done (this document) |
| 2. Design tokens | Existing tokens reviewed. No changes yet. |
| 3. Skeleton loading | Existing system reviewed. No changes yet. |
| 4. Typography | Existing scale reviewed. No changes yet. |
| 5. Component redesign | Not started |
| 6. Theme integration | Not started |
| 7. Responsive and accessibility | Overflow baseline measured. Floating-UI and badge issues identified. Not fixed. |
| 8. QA | Build and full test suite pass on the baseline. Visual before-and-after comparison pending implementation. |

## 7. Implemented in this pass

| Change | File | Verification |
|---|---|---|
| Single mobile dock contract (`--dock-row-1`, `--dock-row-2`, scoped below 1024px). The bell, knowledge-assistant compass, Session log, Saved pill, theme switcher, Top button and toast now sit in two non-overlapping rows above the bottom navigation. This supersedes conflicting per-widget bottom offsets. | `styles/design-system.css` | Measured fixed-element rectangles at 375px: no overlaps. Visual check of dashboard at 375px. |
| Certificates stats block fills its flex row and renders two columns (previously a 164px single column). | `styles/features/certificates/certificates.css` | Measured: 325px wide, two 140px columns. |
| `.stat-badge` labels stay on one line ("STUDY TODAY" no longer wraps). | `styles/design-system.css` | Measured: `white-space: nowrap`, 88px wide. |

Post-change checks: the QA probe (dashboard at eight viewports and seven secondary sections, dark and light) reported 44 rows with zero overflow, zero page errors and zero console errors. `npm test` exits 0.

Not addressed in this pass: the emoji glyph boxes (§3.4), the token migration of literal colours (§5.3), font evaluation (§4), per-theme contrast and theme-transition testing (§4).
