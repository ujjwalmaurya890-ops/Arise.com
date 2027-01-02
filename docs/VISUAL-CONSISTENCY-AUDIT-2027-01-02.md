# Visual consistency audit — addons 1–5 (2027-01-02)

Scope: the five features that shipped on 2026-12-27 — Recall Deck, Speak Drill,
Study Pod, Design Drill and the Markdown vault export — measured against the
existing ARISE interface across **all 41 themes**, light and dark.

The rule for the whole pass: **ARISE does not move.** `styles/theme.css`,
`styles/design-system.css`, `styles/typography-upgrade.css`,
`styles/animation-upgrade.css` and `styles/loading-system.css` were treated as
fixed contracts. Only the five features were allowed to change, and only onto
tokens and components that already exist.

---

## 1. Method

### 1.1 What was measured

| Check                       | How it was measured                                                                                                                                                                 |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hardcoded colours           | Static scan of the four feature stylesheets and the five widget scripts for `#hex`, `rgb()/rgba()`, `hsl()`, `white`, `black`, `color-mix()`, and inline `style="…"` colour values. |
| Typography                  | Static scan for `font-size:`/`font-weight:`/`line-height:`/`letter-spacing:` literals, then rendered screenshots at 1180 px.                                                        |
| Spacing                     | Static scan for numeric `margin`/`padding`/`gap` values.                                                                                                                            |
| Border radius               | Static scan for numeric `border-radius` values, plus rendered comparison of control vs card vs badge corners.                                                                       |
| Shadows                     | Static scan for `box-shadow` literals; elevation is expected to come from the shell card, not from feature rules.                                                                   |
| Hover states                | Inventory of every interactive selector against its `:hover` rules, and every hover colour re-checked for token use (no `opacity` dimming left).                                    |
| Focus states                | Inventory vs `:focus-visible` rules (`outline: 2px solid var(--focus-ring)` + `0 0 0 4px var(--ring)`).                                                                             |
| Readable text               | Computed fg/bg pairs → WCAG 2.1 contrast, alpha composited over the real ancestor chain, in all 41 themes.                                                                          |
| Icon colours                | The features draw no icons of their own; the only glyphs are the shared `.wnav-icon`/pill markers, which keep the shared `--primary-ink` rule.                                      |
| Theme-switching consistency | Each theme applied at runtime, then measured **after** the shell cross-fade settles (see §4.2).                                                                                     |
| Modals and dropdowns        | Design Drill/Recall Deck/Study Pod/Speak Drill have no custom modals; `<select>` and `<details>` surfaces were rendered in every mode.                                              |

### 1.2 Harness

A dev-only harness (git-ignored, not part of the build) replays `index.html`'s
stylesheet order and mounts one feature card per page:

- `.qa-shots/harness.html` — `?route=Learning|Placement|Dashboard&only=recall|speak|design|pod|export`,
  mirrors the production CSS order, loads `theme-system.js`, `widget-shared-utils.js`,
  `widget-nav.js`, `srs.js` and the feature widgets.
- `.qa-shots/audit.mjs` — headless Chromium driver. Scenes: `recall-due`,
  `recall-decks`, `recall-add`, `recall-stats`, `speak-idle`, `speak-results`,
  `design-list`, `design-attempt`, `design-result`, `pod-empty`, `pod-populated`,
  `export`. Modes: `cyberMidnightPro` (dark), `white` (light), `oceanBlue`
  (light, blue-tinted), `amoled` (dark, pure black). Flags:
  `--shots`, `--contrast`, `--all-themes`.
- Output: `.qa-shots/out/<scene>-<mode>.png` plus `.qa-shots/out/report.json`.

Reproduce:

```bash
node .qa-shots/audit.mjs --shots --contrast      # 12 scenes × 4 modes → 48 screenshots + contrast
node .qa-shots/audit.mjs --contrast --all-themes # every one of the 41 themes × 5 features
```

The contrast pass composites translucent surfaces, normalises any CSS colour
(`rgb`, `color(srgb …)`, `oklab(…)`) by painting one pixel and reading it back,
and skips `:disabled` controls (inactive controls are exempt from 1.4.3, and
ARISE deliberately keeps disabled ink quiet).

---

## 2. What was wrong

The features were written against the earlier `.glass-*` look, before
`design-system.css` existed. Every one of them re-declared a private design
system: numeric font sizes on the old 0.7 rem scale, heavy 700/800 label weights,
hand-picked corner radii, `outline: none` focus suppression, and `opacity` hovers
on primary buttons.

Counted in the four stylesheets **before** the pass:

| Stylesheet         | `font-size:` literals | spacing literals | `border-radius:` literals | `font-weight: 700/800` | `outline: none` | `opacity` primary hover |
| ------------------ | --------------------: | ---------------: | ------------------------: | ---------------------: | --------------: | ----------------------: |
| `recall-deck.css`  |                    18 |               37 |                         9 |                     10 |               1 |                1× `.92` |
| `speak-drill.css`  |                    20 |               29 |                         7 |                     10 |               1 |                 1× `.9` |
| `study-pod.css`    |                    19 |               27 |                         9 |                     10 |               1 |                 1× `.9` |
| `design-drill.css` |                    26 |               42 |                        10 |                     13 |               1 |                 1× `.9` |
| **total**          |                **83** |          **135** |                    **35** |                 **43** |           **4** |                   **4** |

Concrete symptoms that followed from those numbers:

1. **A private button language.** Every addon button was a fully rounded pill:
   `.rd-btn` `0.78rem/700` at `999px`, `.sd-btn` `0.78rem/700` at `999px` with
   `0.45rem 0.85rem` padding, `.sp-btn` `0.78rem/700` at `999px` with
   `0.42rem 0.85rem`, `.dd-btn` `0.78rem/700` at `999px` with `0.4rem 0.8rem`.
   Four paddings, one wrong shape: ARISE controls are 8 px radii at 13 px/600
   (`.arem-btn` in reminder-center, the design system's `--radius-control`), and
   pill radii are reserved for badges.
2. **Three different "tab" implementations** for the same job:
   `.sp-tab` (Create/Join, `role=tab`), `.dd-filter` (`role=group` +
   `aria-pressed`), and the shared `.wnav` pill rail the Learning page already
   uses — with different radii, weights, heights and focus treatment for the
   same affordance.
3. **Typography on a private scale.** Card titles at 1.15 rem/800; four different
   section-label recipes (`.rd-h3` 0.8 rem, `.sd-h3`/`.sp-h3` 0.76 rem,
   `.dd-h3` 0.74 rem, all uppercase, all 800); body copy down to 0.64–0.68 rem
   (10.2 px). None of it came from `--fs-*`, so the app's `--fs-h2` clamp,
   `--fs-body-sm` and `--fs-overline` never reached the features and compact
   density did not change them.
4. **Focus was removed or recoloured.** `outline: none` on inputs, plus
   `outline: 2px solid var(--primary)` — the brand colour instead of
   `--focus-ring`, and no `--ring` halo, so keyboard focus was weaker than every
   other ARISE surface.
5. **Hover used opacity.** Primary buttons dimmed to `.92`, which lightens the
   label as well as the fill, and on tinted themes drops the label under 4.5:1.
6. **Spacing drift.** 135 numeric paddings/gaps meant the four cards had four
   different internal rhythms (8/10/12/14/16 px mixes) that did not line up with
   the shell's `p-5` card padding or with `--space-*`.
7. **Chip contrast.** `.sp-chip` (Study Pod member/day chips) sat at **4.4:1** on
   the `white` theme: `--text-tertiary` on `--surface-muted` in a 10.9 px/700
   pill. Every other neutral pill copied the same pairing.
8. **A dead surface behind the header.** `.rd-head/.sd-head/.sp-head/.dd-head`
   were `<header class="…-head">`, and `theme.css` ships
   `header[class] { background: var(--navbar-bg) }` — a _translucent_ navbar
   tint (`rgba(0, 121, 191, .95)` on `trelloBlue`). That painted a stray blue
   band across the top of every addon card, and on that theme made the card
   title measure 3.27:1 against its own header.
9. **Filter rails could render unstyled.** `styles/widget-nav.css` was linked
   only by the Learning page's runtime injection, so `.wnav` surfaces on
   Placement/Dashboard routes were unstyled on a cold load. Harmless while only
   the Learning page used the rail; not harmless once the addons adopt it.

---

## 3. What changed

### 3.1 Token mapping actually used

| Need                     | Replacement (existing token/component)                                                                                                                          |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Corner radii             | `--radius-control` (8 px), `--radius-card` (12 px), `--radius-panel`, `--radius-pill` (badges only)                                                             |
| Spacing / rhythm         | `--space-1 … --space-8`                                                                                                                                         |
| Type scale               | `--fs-overline`, `--fs-caption`, `--fs-body-sm`, `--fs-body`, `--fs-body-lg`, `--fs-h3`, `--fs-button`, `--fs-label`; sizes come from `h2`/`--fs-h2` for titles |
| Weights / leading        | `--fw-regular/medium/semibold/bold` (nothing above 600 for labels, 700 for titles), `--lh-tight/snug/body`, `--ls-label`, `--ls-data`                           |
| Surfaces                 | `--surface-card`, `--surface-section`, `--surface-interactive`, `--surface-input`                                                                               |
| Ink                      | `--text-primary`, `--text-body`, `--text-body-secondary`, `--text-body-tertiary`, `--danger-ink`, `--success-ink`, `--warning-ink`, `--primary-ink`             |
| Borders                  | `--border-subtle`, `--border-primary`, `--border-divider`, `--border-strong`, `--border-selected`, `--border-focus`                                             |
| Status                   | `--success-bg/border/ink`, `--warning-*`, `--danger-*`, `--primary-soft`, `--brand-primary`, `--brand-primary-hover`, `--brand-on-primary(-hover)`              |
| Focus                    | `outline: 2px solid var(--focus-ring)` + `box-shadow: 0 0 0 4px var(--ring)` on every button/summary                                                            |
| Control height           | `--control-height-sm` (32 px) for in-card actions                                                                                                               |
| Disabled                 | `--disabled-bg`, `--disabled-border`, `--disabled-fg`                                                                                                           |
| Motion                   | `--motion-fast`/`--motion-normal` + `--ease-standard`; `prefers-reduced-motion` switches transitions/animations off                                             |
| Charts                   | `--chart-primary` for the recall sparkline, `--border-strong` stubs for empty days                                                                              |
| Tabs / segmented control | Shared `.wnav` + `.wnav-pill` + `.wnav-pill-active` rail (now linked in `index.html`)                                                                           |
| Progress                 | Shared `.ars-progress` / `.ars-progress-track` / `.ars-progress-fill` (loading-system)                                                                          |
| Empty / dashed panels    | `--border-primary` + `1px dashed` only for genuine empty states (`--empty` panels)                                                                              |

Result: **0** numeric font sizes, **0** numeric paddings/gaps, **0** numeric
radii and **0** colour literals in the four stylesheets; 709 token references
replace them.

### 3.2 Per-category edits

| Category           | Fix                                                                                                                                                                                                               |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hardcoded colours  | No hex literals existed, but the cards hand-mixed their own tints — 25 `color-mix(in srgb, var(--primary                                                                                                          | success | danger) N%, var(--surface | border))`calls — instead of using`--primary-soft`, `--success-bg`, `--danger-bg`and the`*-ink`inks, and hovered with`opacity`. All fills/inks now use the semantic tokens (each with a plain value), and `--brand-primary-hover`replaces every`opacity` hover. |
| Typography         | Titles inherit the app `h2` scale; labels → `--fs-body-sm`; meta → `--fs-caption`; pills → `--fs-overline`; mono data → `--font-mono` + `--ls-data`. Uppercase is limited to pills/table heads/eyebrows.          |
| Spacing            | All gaps/paddings/tops on `--space-*`; internal card rhythm now matches the shell's `p-5`.                                                                                                                        |
| Border radius      | 8 px controls, 12 px cards/panels, pill badges only. The features no longer set their own `section` radius (`theme.css`'s `[class*=glass-]` `!important` owns it).                                                |
| Shadows            | No feature-level shadows: elevation belongs to the shell card (`--shadow-sm`), and card hover elevation comes from the shell's `.glass-card:hover`. The only `box-shadow` left in the features is the focus ring. |
| Hover states       | Explicit `:hover` for every button, quiet link, summary and segmented pill; primary hovers go to `--brand-primary-hover`/`--brand-on-primary-hover`, never `opacity`.                                             |
| Focus states       | `.rd-btn`, `.sd-btn`, `.sp-btn`, `.dd-btn`, `.wnav-pill` (shared), `<summary>` disclosures all get `--focus-ring` + `--ring`; inputs/selects/textareas take the design-system focus contract.                     |
| Unreadable text    | `.sp-chip` and the other neutral pills moved from `--text-body-tertiary` to `--text-body-secondary` on `--border-primary`; disabled ink stays on `--disabled-*` (exempt).                                         |
| Icon colours       | No feature draws icons beyond the shared rail glyph; `.wnav-icon` keeps its `--primary-ink` rule.                                                                                                                 |
| Theme switching    | All 41 themes measured; see §4.                                                                                                                                                                                   |
| Modals / dropdowns | No custom modals to align. `<select>`/`<details>` inherit the design-system field + disclosure treatment; `<details>` got the same focus ring as buttons.                                                         |
| Header bands       | `.rd-head/.sd-head/.sp-head/.dd-head` are now plain `<div>`s, so `theme.css`'s `header` background can no longer paint a translucent navbar band inside a card.                                                   |

### 3.3 Component adoption (markup changes)

| Feature      | Change                                                                                                                                                                                                          |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Study Pod    | Create/Join `role=tablist`/`.sp-tab` → shared `.wnav` rail with `role=group` + `aria-pressed` (same semantics as Design Drill's filter and the Learning page's tabs). Pod-loading bar → `.ars-progress` markup. |
| Design Drill | Track filter `.dd-filter` → `.wnav-pill` inside `.wnav`; rubric/`aria-pressed` semantics unchanged.                                                                                                             |
| Recall Deck  | Header `<header>` → `<div>`; sparkline empty days now render a visible `--border-strong` stub; source counts render mono/tabular and stay next to their label.                                                  |
| Speak Drill  | Metrics are a `dl` grid that fits one row at desktop width; the primary action moved out of a field column onto its own row; table caption is a real caption.                                                   |
| All four     | `*-muted` → `*-dim` for tertiary metadata; `<header>` → `<div>`; chips unified on the quiet-pill recipe.                                                                                                        |

### 3.4 Shell change (one line, no theme change)

`index.html` now links `styles/widget-nav.css` with the other component sheets
instead of relying on the Learning page to inject it at runtime. Without this,
the rails the addons now share would be unstyled on a cold load of
`/placement` or `/dashboard` — a latent bug that also affected existing widgets.
The stylesheet itself is unchanged.

---

## 4. Verification

### 4.1 Contrast — 253 theme/scene combinations

```
node .qa-shots/audit.mjs --contrast --all-themes
=== contrast failures (below 4.5:1) ===
  none
253 theme/scene combinations audited.
```

Covers all 41 themes × one representative scene per feature (recall-due,
speak-results, design-attempt, pod-populated, export) plus the 12 scenes × 4
modes matrix. Every text/status pair used by the features clears 4.5:1.

Sample ratios (light and dark):

| Selector (scene)                   | `white` | `oceanBlue` | `cyberMidnightPro` |
| ---------------------------------- | ------: | ----------: | -----------------: |
| `.rd-title` (recall-due)           |   17.85 |       17.85 |              16.67 |
| `.rd-sub` (recall-due)             |    7.58 |       10.35 |              12.30 |
| `.rd-chip-quiet` (recall-due)      |    6.92 |        9.61 |              12.82 |
| `.rd-btn-quiet` (recall-due)       |    4.72 |        8.22 |               7.32 |
| `.rd-prompt` (recall-due)          |    6.92 |        9.61 |              12.82 |
| `.wnav-pill` inactive (recall-due) |    6.92 |        9.61 |              12.82 |
| `.sp-chip` (pod-populated)         |    8.86 |        9.09 |               9.78 |
| `.dd-title` (design-list)          |   17.85 |       17.85 |              16.67 |

The thinnest pair in the whole matrix is `.rd-btn-quiet` (the "Show key points"
link) at 4.72:1 on `white` — above the 4.5:1 minimum, and it is a large-ish
13 px semibold control rather than body copy.

### 4.2 Two measurement traps worth recording

Both looked like design bugs and were not:

1. **Translucent headers.** Before the `<header>` → `<div>` fix, text inside a
   `.rd-head` measured 3.27:1 on `trelloBlue` because the header painted
   `rgba(0, 121, 191, .95)` and the audit originally compared ink against a
   partially transparent background. Fixed properly (opaque card surface) _and_
   the audit now composites alpha over the real ancestor chain.
2. **Theme cross-fade.** `theme-system.js` sets `data-theme-switching` for two
   frames and the shell then cross-fades surfaces for ~280 ms, so a sample taken
   immediately after `applyTheme()` can read white-on-white or dark-on-dark.
   Early all-theme runs "found" `.dd-title` at 1.02:1 and `.sd-title` at 1:1;
   with a settled frame (transition freeze + `getAnimations().finish()`) both
   are 12–16:1. The audit now always samples the settled frame.

### 4.3 Build and test gates

```
npm run build     # 143 scripts → 12 chunks; shell CSS 30 sheets → app.d946a2a273.css; dist written
npm run lint      # Syntax OK: 332 files parse
npm run format:check # All matched files use Prettier code style
npm test          # every suite, 0 failures (addon suites: recall 61, speak 47, pod 69, pod-ui 38, design 43, markdown 59, wiring 88)
node tests/test-design-system.cjs  # 41 themes, 656 text/status pairs
```

### 4.4 Rendered review

The shot pass writes 48 scene screenshots (12 scenes × 4 modes) plus four
extreme-theme captures (`x-recall-due-bloombergTerminal.png`,
`x-recall-due-highContrastMono.png`, `x-design-list-bloombergTerminal.png`,
`x-pod-populated-highContrastMono.png`). Every one of the 12 scenes was reviewed
in at least one mode, most in two (recall-due, recall-stats, speak-results,
design-result, pod-populated and the export card were checked in both light and
dark), plus Bloomberg Terminal and High Contrast Mono for the two densest cards.
Typography, spacing, radii, chips, buttons, progress bars, tables, disclosures,
empty states and the printed-invite-card surface are consistent within each card
and with the shell.

---

## 5. Deliberate non-changes

Reported, not touched — changing these would move ARISE to fit the addons,
which is the opposite of the brief:

| Surface                                              | Observation                                                                                                                                                                            | Why left alone                                                                                                                                                                                                                                                                                  |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.cloud-button` / `.cloud-card` (Markdown export UI) | 12 px radius, 44 px height, `outline: 3px solid var(--primary)`, `translateY(-1px)` hover — chunkier than `.arem-btn` (8 px) and uses `--primary` for focus instead of `--focus-ring`. | Defined in `styles/cloud-auth.css` for the auth gate and account panel; it is pre-existing ARISE chrome. `src/markdown-export.js` itself ships **no CSS** — the export feature adds zero styling and only reuses the backup-center card. Fixing `.cloud-button` is a separate, app-wide change. |
| `--primary-soft` in `theme.css`                      | Reads as a pale blue in every theme.                                                                                                                                                   | It is the theme's own token; the features read it, they do not redefine it.                                                                                                                                                                                                                     |
| `.wnav` scroll-fade rules                            | Reference an undefined `--bg`.                                                                                                                                                         | `styles/widget-nav.css` is shared; the addons only consume `.wnav-pill`.                                                                                                                                                                                                                        |
| Compact density (`data-density=compact`)             | The addon cards shrink with the shell padding but their own rhythm stays on the default scale.                                                                                         | Out of scope for this pass; noted for the next one.                                                                                                                                                                                                                                             |
| `header` rule in `theme.css`                         | `header[class] { background: var(--navbar-bg) }` still targets real page headers.                                                                                                      | It is correct for page headers; the features stopped being `<header>` elements instead.                                                                                                                                                                                                         |

---

## 6. Files touched

```
index.html                    + link rel=stylesheet styles/widget-nav.css
src/recall-deck-widget.js     header → div, muted→dim, stats source list/sparkline markup
src/speak-drill-widget.js     header → div, muted→dim, metrics dl, table caption
src/study-pod-widget.js       header → div, muted→dim, .wnav Create/Join rail, .ars-progress
src/design-drill-widget.js    header → div, muted→dim, .wnav track filter, pluralised hand-off label
styles/recall-deck.css        rewritten on tokens
styles/speak-drill.css        rewritten on tokens
styles/study-pod.css          rewritten on tokens
styles/design-drill.css       rewritten on tokens
service-worker.js             regenerated (chunk hash)
```

No theme file, no shared design-system file, no token was edited.
