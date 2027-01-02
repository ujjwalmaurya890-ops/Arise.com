# Widget Navigation Engine 3.0

Verified on 2027-01-02 on branch `arena/44aa16e2-arise-com`.

Engine 3.0 provides one shared navigation implementation for two integration
styles:

- `create()` preserves the existing `navHtml()` / `panelWrap()` / `wire()` API
  used by the shared widgets.
- `adopt()` and `autoAdopt()` progressively enhance widget-owned tablists without
  taking ownership of the widget's selection, persistence, or lazy-loading logic.

The public namespace is `window.AriseWidgetNav`; its version is `3.0.0`.

## Integration

### 1. Existing shared-widget API (`create()`)

Render the rail and panels into a host, then wire that host after mounting:

```js
const nav = window.AriseWidgetNav.create({
  label: "Example sections",
  storageKey: "arise-widget-nav-example",
  defaultSection: "overview",
  sections: [
    { id: "overview", label: "Overview" },
    { id: "details", label: "Details" },
    { id: "settings", label: "Settings", disabled: true }
  ]
});

host.innerHTML =
  nav.navHtml() +
  nav.panelWrap("overview", () => "<p>Overview</p>") +
  nav.panelWrap("details", () => Promise.resolve("<p>Details</p>")) +
  nav.panelWrap("settings", () => "<p>Settings</p>");

nav.wire(host, {
  onChange(id) {
    // Optional widget-specific side effect after a user tab change.
  }
});
```

A factory may return HTML or a promise. Inactive factories are lazy; the active
factory is evaluated when needed. Synchronous factories, promises, thrown errors,
and retries are covered by the focused suite.

The returned controller also exposes `setActive(id, host, options)`,
`getActive()`, `sections`, `refresh(host)`, `cleanupObservers()`, `prune()`, and
`destroy()`. Call `destroy()` when a controller is permanently disposed. A normal
rerender should call `wire(host)` again so stale transitions and listeners are
cleaned up before the new DOM is wired.

Important options include:

- `sections`, `defaultSection`, `label`, `storageKey`, and `sticky`.
- `animate: false` to disable panel motion.
- `swipe: false` to disable touch/swipe navigation.
- `animation`: `exitMs`, `enterMs`, `indicatorMs`, `ease`, and `slidePx`.
- `onLoadError(id, error)`, `onPanelShown(id, panel)`, and `debug`.
- `wire(host, { onChange(id) })` for a change callback.
- `setActive(id, host, { instant: true, silent: true })` for an immediate,
  non-announced programmatic change.

`storageKey` persistence is best effort when storage is unavailable. Navigation
keys use the `arise-widget-nav-<widget>` convention and the cloud schema accepts
keys matching `/^arise-widget-nav-[a-z0-9-]{1,60}$/`.

### 2. Explicit adoption (`adopt()` / marked rails)

Mark an audited legacy rail with `data-wnav-adopt="true"`. Unmarked rails need an
explicit tab/panel relationship; the engine does not infer compatibility from a
`role="tablist"` attribute alone.

```html
<div class="example-tabs" data-wnav-adopt="true" role="tablist">
  <button type="button" data-tab="a" data-active="true">A</button>
  <button type="button" data-tab="b" data-active="false">B</button>
</div>
<div data-tab-panel="a">A panel</div>
<div data-tab-panel="b" hidden>B panel</div>
```

Call `window.AriseWidgetNav.adopt(root)` after mounting, or let the automatic
scanner discover the marked rail. The returned object has `destroy()`. The widget
keeps its own click handlers and state; the adapter synchronizes ARIA, keyboard
focus, the shared indicator, and motion after those handlers run.

Current explicit integrations are:

| Widget | Rail marker |
| --- | --- |
| Exam Tracker | `src/features/exam-tracker/exam-tracker.js` — `.et-tabs` |
| Placement Tracker | `src/features/placement-tracker/placement-tracker.js` — `.ptx-tabs` |
| CSE Syllabus | `src/features/semester-risk/cse-syllabus-unified-widget.js` — `.csu-tabs` |
| Competitive Programming | `src/competitive-programming-widget.js` — `.cp-tabs` |
| Knowledge Assistant | `src/knowledge-assistant.js` — `.ka-tabs` |

First-run setup deliberately opts out of adoption on `.frs-steps` and
`.frs-import-types` in `src/first-run-setup.js`. Add `data-wnav-optout="true"` to
a rail or its ancestor to opt out explicitly; dialog-contained unmarked rails
are also left alone.

### 3. Dynamic mounting (`autoAdopt()`)

The engine enables its document scanner at `DOMContentLoaded`. For an explicit
scan after a mount, call:

```js
window.AriseWidgetNav.autoAdopt(widgetRoot);
```

`enableAutoAdopt()` starts the scanner and `disableAutoAdopt()` stops it.
Replacement rails are discovered again, while an existing adapter refreshes when
its panels are replaced. `getInstances()` and `getAdopted()` return snapshots of
the live controllers for diagnostics and tests.

## Behavior contract

### Keyboard and ARIA

Both paths provide tablist/tab/tabpanel semantics where the widget does not
already own them. `create()` generates `aria-selected`, `aria-controls`,
`aria-labelledby`, and roving `tabindex` values. The keyboard contract is:

- ArrowRight / ArrowDown: next enabled tab.
- ArrowLeft / ArrowUp: previous enabled tab.
- Home / End: first / last enabled tab.
- Enter / Space: activate the focused tab.

Focus follows keyboard navigation. Disabled tabs are skipped. `create()` also
uses a polite live region for tab announcements. Adopted widgets retain their
own panel visibility and persistence behavior; the adapter reconciles stale
widget state, including special panels that are not shared tabs.

### Touch and swipe

A horizontal swipe of at least 56 px changes tabs when horizontal movement
dominates vertical movement by the engine's 1.35 ratio. Multi-touch, text
selection, interactive controls, and horizontally scrollable content are ignored.
`touchcancel` cancels tracking. The browser regression suite uses synthetic touch
events; it does not claim a physical-device swipe test.

### Responsive layout and indicators

The shared stylesheet supplies the indicator, scroll fades, chevrons, focus
states, async states, and fallback rules. Narrow/coarse-pointer layouts retain
44 px minimum tab targets where applicable. The rail scrolls internally instead
of forcing document or main-pane overflow. The indicator is recalculated after
rerenders, resize, and relevant DOM changes.

### Motion and reduced motion

Default motion tokens are:

| Token | Value |
| --- | --- |
| Exit | 110 ms |
| Enter | 200 ms |
| Indicator | 220 ms |
| Hover | 140 ms |
| Focus | 120 ms |
| Slide | 8 px |
| Easing | `cubic-bezier(0.22, 1, 0.36, 1)` |

WAAPI is used only when animation and layout support are available. Rapid
switches cancel only engine-owned animations and settle on one visible panel.
Hidden documents, `perf-lite`, `prefers-reduced-motion: reduce`, missing WAAPI,
and missing layout use an instant safe switch. Reduced-motion CSS also removes
indicator, hover, retry, and spinner animation.

### Loading, errors, and rerenders

Lazy panels expose loading state with `aria-busy`; the spinner is delayed to avoid
flashing for immediately resolved work. Failures render a local error alert and
Retry button without exposing internal error details. Request/generation guards
prevent late promises from overwriting a newer tab or rerender. The panel emits
`arise:panel-shown` when shown, and `onPanelShown` can be used by an integration.

`src/boot/widget-loader.js` remains responsible for ordered, route-scoped chunk
mounts, source fallback, retry, and readiness flags. Generated chunk names are
referenced consistently by `index.html` and `service-worker.js`.

## Verification

### Reproduce the checks

From the repository root, install dependencies and build the production `dist`:

```sh
npm install --no-audit --no-fund
npm run build:chunks && npm run build
```

Start the production-faithful server in one terminal (default port 8123):

```sh
node scripts/serve.mjs 8123
```

Run the focused and browser checks in another terminal:

```sh
node tests/test-widget-nav-engine.js
npm run test:browser:widget-nav
npm run test:browser:engineering
npm run test:browser:ux
npm test
npm run lint
npm run test:performance -- widget-nav
```

The browser harnesses default to `http://127.0.0.1:8123`; set `ARISE_TEST_URL`
to use another local origin. The performance command also uses that origin.

### Recorded results

| Check | Result |
| --- | --- |
| Focused jsdom engine suite | **59 passed, 0 failed** |
| Full `npm test` | Exit **0**, including cloud tests **75/75** |
| `npm run lint` | Exit **0**; **332 files** parsed successfully |
| Production build | Exit **0**; **143 scripts → 12 chunks** |
| Widget Navigation Chromium suite | Exit **0**; report `status: "passed"` |
| Engineering browser suite | Exit **0**; 20 routes × 8 actual viewports (320–1920 px) |
| UX/loading browser suite | Exit **0**; loading, modal, retry, reduced-motion, mobile, and offline checks passed |
| Performance lab command | Exit **0**; six runs completed with `errors: []` |

The Chromium widget suite ran on **Chromium 153.0.8010.0**. Its report is
`.test-artifacts/widget-nav/report.json`. It verifies routed click and keyboard
switches for Exam, Placement, Competitive Programming, and CSE Syllabus;
rerender adapter/indicator counts; Placement Campus clear/restore behavior;
Learning keyboard and horizontal swipe with vertical swipe ignored; Knowledge
Health shared-panel close/reopen; responsive geometry at 320, 390, 768, and
1440 px; and motion/reduced-motion behavior. No uncaught engine `pageerror`
was recorded.

The engineering report is
`.test-artifacts/overhaul/engineering-browser.json`. It records 12 ordered chunk
requests, no locked-gate widget preload, responsive/theme/keyboard checks,
recovery geometry, attachment/PDF safety, Analytics retry with delayed CLS
`0.0001005229766803841`, and PWA/offline checks. The UX run recorded boot FCP
320 ms, DOMContentLoaded 130 ms, load 133 ms, boot CLS 0.0019, and post-route CLS
0.002.

### Lab performance measurements

`npm run test:performance -- widget-nav` uses cold browser contexts, a local
server, fixture authentication, no CPU/network throttling, and service workers
blocked. Three runs were made at each viewport. Values below are the final
snapshot in `.test-artifacts/overhaul/widget-nav-metrics.json`:

| Viewport | Run | FCP / LCP (ms) | CLS | Synthetic max interaction (ms) | Widgets ready (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1440 × 900 | 1 | 380 / 1232 | 0.0018109289 | 232 | 869 |
| 1440 × 900 | 2 | 136 / 192 | 0.0019385701 | 104 | 761 |
| 1440 × 900 | 3 | 144 / 196 | 0.0019385701 | 88 | 817 |
| 390 × 844 | 1 | 176 / 176 | 0.0003376396 | 96 | 773 |
| 390 × 844 | 2 | 180 / 180 | 0.0006752791 | 120 | 774 |
| 390 × 844 | 3 | 192 / 192 | 0.0006752791 | 104 | 773 |

Each final snapshot recorded 56 same-origin resources and no page errors. The
locked performance gate requested **0 widget chunks** before interaction.

These are **lab measurements only**. Touch events are synthetic, Event Timing's
maximum is not field INP, and no field FPS or INP claim is made. Real-device
touch, network conditions, and field Core Web Vitals require separate testing.

## Regression coverage

- `tests/test-widget-nav-engine.js` — independent instances, persistence,
  keyboard, rapid switching, swipe/reduced motion, async loading/errors/retry,
  WAAPI direction/cancellation, hidden panels, rerenders, adoption relationships,
  and replacement-panel swiping.
- `tests/browser/widget-nav-e2e.cjs` — real Chromium routed widgets, Learning,
  Knowledge Health, lifecycle, keyboard/touch, motion, and responsive geometry.
- Existing loader, lazy-panel, IE smoke, expenses, Tier-3 Prep, cross-browser,
  Learning tabs, loading-system, and widget-chunk suites remain in the full
  `npm test` gate.
