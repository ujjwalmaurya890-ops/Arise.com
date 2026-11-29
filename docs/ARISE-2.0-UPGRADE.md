# Arise 2.0 upgrade — audit, implementation and verification

**Date:** 2026-11-29 (UTC)
**Branch:** `arena/c728b342-arise-com`, based on `e037c16`
**Environment:** Node v22.22.3, npm 10.9.8 (package engines: `>=22.22.0 <25`), `npm ci` → 275 packages
**Scope of this pass:** one coherent integration layer (unified command center, AI
learning coach, smart academic calendar) plus the audit, the measurements and the
regression tests that support it. No existing feature was removed, replaced or
re-architected.

---

## 1. Audit

### 1.1 What was inspected

`package.json` / lockfile, `index.html` (boot order, protected script
declarations, widget manifest), all 175 script inputs under `src/`,
`src/cloud/*` (schema, bridge, sync engine, auth controller, backup codec,
protected runtime), `server/*` (access, rate limit, http policy, firebase),
`netlify/functions/*`, `firestore.rules`, `service-worker.js`,
`scripts/build.mjs`, `scripts/tools/build-widget-chunks.cjs`,
`scripts/serve.mjs`, `styles/*`, `tests/*` (96 test files), and the existing
engineering reports in `docs/` and `REPOSITORY-AUDIT.md`.

### 1.2 Systems verified as sound — protected, not touched

| System | Evidence |
| --- | --- |
| Approved-account auth | `server/access.cjs` enforces Google sign-in, verified email, allowlist and UID ownership on every protected request; `firestore.rules` denies all direct client access (`allow read, write: if false`) |
| Secret handling | `netlify/functions/ai-ask.js` reads `ANTHROPIC_API_KEY` server-side only; upstream error text is never returned to the client |
| API abuse bounds | per-UID minute and daily limits in `ai-ask.js`, token cap 800, 6 KB field cap, 64 KB body cap, 20 s upstream timeout |
| UID-isolated sync | `src/cloud/storage-bridge.js` replaces `window.localStorage` with a UID-prefixed facade; only keys in `src/cloud/storage-schema.js` are eligible |
| Offline + PWA | `npm run test:browser:ux` step 8: offline banner appears and clears with saved content visible |
| Lazy chunk scheduler | `src/boot/widget-loader.js`: 3 startup chunks, background pacing, per-mount demand loading |
| Test coverage | `npm test`: 96 test files + cloud TAP 72/72 and 4/4, exit 0 |

### 1.3 Confirmed defects

**D1 — `npm run test:browser:engineering` fails at the base commit. (P2, pre-existing)**

- **Location:** `scripts/verify-engineering-browser.cjs:80` against
  `src/boot/widget-loader.js:266` and `tests/browser/harness.cjs:95`.
- **Evidence:** `assert.equal(chunks.length, 12)` receives `3`. Reproduced
  identically in a clean worktree of `e037c16` (same command, same failure,
  same line), so it is not caused by this pass.
- **Cause:** `notifyCoreReady()` sets `window.__ariseWidgetsReady = true` when
  the three **startup** chunks have executed. `openDashboard()` waits only on
  that flag, so the assertion runs before the paced background prefetch has
  issued the remaining nine chunk requests. Measured directly: at
  `__ariseWidgetsReady`, 3 chunk requests; 3 s later, all 12, with
  `__ariseWidgetLoadFailures: []` and `__ariseMountErrors: []`.
- **User impact:** none in the app — every chunk does load and every widget
  mounts. The impact is on QA: the 20-route × 8-width sweep never runs.
- **Recommended fix:** wait on `arise:widgets-settled` (`window.__ariseWidgetsSettled`)
  in `openDashboard()`, or assert on the settled flag. Not applied here: it
  changes a shared harness used by four verification scripts and deserves its
  own reviewed change.
- **Verification once fixed:** `npm run test:browser:engineering` reaches the
  responsive sweep and reports zero page errors.

**D2 — Formatting drift in four files breaks `npm run lint`, so CI is red. (P1, pre-existing)**

- **Location:** `scripts/check-syntax.cjs` (the `lint` script), which parses
  294 files cleanly and then runs `prettier --check`.
- **Evidence:** `npm run lint` **exits 1**, naming `src/boot/mount-stubs.js`,
  `src/boot/widget-loader.js`, `src/saas-widget-enhancer.js` and
  `scripts/tools/build-widget-chunks.cjs`. `git diff --name-only
  origin/main..HEAD -- <those paths>` is empty, so none of them is touched by
  this pass. A clean worktree of the base commit `e037c16` exits 1 on the same
  four files, which makes this pre-existing rather than inferred.
- **User impact:** the `verify` workflow (`.github/workflows/secure-sync.yml`)
  runs `npm run lint` as its second step, so **CI fails at ~29 s before reaching
  the Firestore emulator or any browser check**. `main` is red at the same step:
  the PR #39 and PR #38 merge runs failed in ~35 s and ~32 s, both too fast to
  have reached those steps.
- **Severity note:** this was first recorded here as P3 "cosmetic drift". That
  was wrong — an exit code of 1 on a CI step is a build blocker for every PR,
  not a style nit, so it is P1.
- **Recommended fix:** `npx prettier --write` on those four files, as its own
  commit. Not applied in this pass: it reformats `src/boot/widget-loader.js`,
  the boot-critical protected-runtime loader, and burying that inside a feature
  commit would make the diff harder to review. It is a one-command change and
  should be the next commit on `main`.
- **Verification once fixed:** `npm run lint` exits 0 and the `verify` job
  reaches the emulator and browser steps.

**D3 — Emoji audit reports shipped UI glyphs. (P3, pre-existing)**

`npm run check:emojis` exits 0 (advisory) and reports 1179 matches across 39
files, including the notification launcher at `src/notification-center.js:533`
and three glyphs in `src/theme-system.js`. None of the files added in this pass
appear in that list.

### 1.4 Optional improvements, not taken

- `server/rate-limit.cjs` is per-lambda-instance by design and says so; a
  Firestore-backed counter would make the AI budget bound global.
- `server/http-policy.cjs` keeps `style-src 'unsafe-inline'` because widgets set
  style attributes; removing it needs a style refactor.
- `assets/app-bundle.js` is a checked-in compiled React shell with no source in
  this repository (documented in `docs/APP-BUNDLE-PROVENANCE.md`). It was not
  modified.

---

## 2. What was built

Three modules, each a **composition layer over stores that already exist**. None
duplicates an existing feature; each names the module or store it reads.

### 2.1 Smart Academic Calendar — `src/academic-calendar-widget.js`

- **What it does:** day / week / month views over the student's real deadlines,
  plus events the student adds by hand. Conflict detection distinguishes clock
  overlaps (two timed manual events) from whole-day collisions (an exam and an
  interview on the same date). A per-day load label (`light` / `heavy` /
  `overloaded`) drives the grid colouring.
- **Where it appears:** Dashboard route, as a `.glass-card` next to the Today
  card. Keyboard: every day cell is a real `<button>` with an `aria-label`, and
  arrow keys move focus through the month grid.
- **How it works:** automatic events come from
  `window.AriseNotifications.list()` with a wider per-source look-ahead. The
  module contains **no** second reader for the exam, hackathon, placement or
  task stores — `tests/test-academic-calendar.cjs` asserts this against the
  source text.
- **Data it stores:** `arise-academic-calendar-v1` (schemaVersion 1) — manual
  events and view preferences only. Derived events are recomputed on every
  render and never copied in.
- **Tested by:** `tests/test-academic-calendar.cjs` — 74 assertions.

### 2.2 AI Learning Coach — `src/ai-learning-coach-widget.js`

- **What it does:** four study questions the Career Mentor does not answer —
  what is weak, what to do this week, practice questions for a topic, and an
  explanation of a concept.
- **Where it appears:** Learning and DSA Tracker routes.
- **How it works:** it reuses the existing AI path (`window.__ariseAI.ask` →
  `/api/ai-ask`), so the approved-account check, the per-UID rate limit and the
  token cap stay server-side. The prompt is a compact evidence snapshot built
  from the student's own stores.
- **Safeguards, each with a test:**
  - *Nothing invented.* Weak topics and the weekly plan are deterministic and
    work with no AI, no network and no key.
  - *No false completion claims.* The card renders counts with the store name
    beside each one; the system prompt forbids claiming completed work.
  - *Facts and suggestions stay separate.* "From your saved data" and
    "(computed, no AI)" blocks are structurally distinct from the AI answer
    block, which carries its model and timestamp, or the label
    "No AI was used".
  - *PII cannot reach a prompt.* `safeLabel()` strips everything outside
    `[A-Za-z0-9 .+#/()-]` and caps at 40 characters; `redact()` then drops any
    field containing `@`, `://` or over 60 characters. The test seeds a topic
    named `See https://evil.example/steal?token=abc` and an email address and
    asserts neither survives into the serialised prompt.
  - *Honest degradation.* A failing upstream call rejects with `offline: true`
    and caches nothing; a missing AI bridge resolves to a message that says
    plainly nothing was generated.
  - *No stale advice.* Answers are cached against an evidence digest, so
    changing the underlying data forces a fresh request.
- **Data it stores:** `arise-ai-learning-coach-v1` (schemaVersion 1) — cached
  answers plus the panel preference.
- **Tested by:** `tests/test-ai-learning-coach.cjs` — 81 assertions.

### 2.3 Student Command Center — `src/command-center.js`

- **What it does:** one ranked answer to "what should I do first, and why?"
  Ten signals, bucketed `now` / `today` / `week` / `watch`, top three shown with
  an explicit expand control.
- **Where it appears:** Dashboard route, appended to the card stack.
- **How it works:** pure composition of `AriseNotifications`, `AriseDayPlan`,
  `AriseHorizon`, `AriseProgress`, `AriseCalendar` and `AriseCoach`. It reads no
  store directly and writes nothing — it owns no storage key, and the test
  asserts both that `localStorage` is byte-identical after rendering and that
  the source contains no `localStorage` read or write at all.
- **Every item carries evidence:** the value and the store or module it came
  from, rendered under the recommendation.
- **Tested by:** `tests/test-command-center.cjs` — 54 assertions.

### 2.4 One change to an existing module

`src/notification-center.js` gained an optional `windows` argument on
`list()`, widening the per-source look-ahead (`exam`, `hackathon`, `placement`,
`task`, `revision`) for callers that need a longer horizon than the panel.

The defaults are byte-identical to the previous hard-coded values, so the panel
itself is unchanged — `tests/test-academic-calendar.cjs` suite 2 asserts that an
exam 40 days out is still hidden from the default panel while being visible to a
caller that asks for the wider window, and that the existing
`tests/test-notification-center.cjs` expectation still holds. This exists so the
calendar does not re-implement six store readers.

---

## 3. Storage and schema changes

| Key | Owner | Synced | Backup | Offline |
| --- | --- | --- | --- | --- |
| `arise-academic-calendar-v1` | `src/academic-calendar-widget.js` | yes (in `storage-schema.js`) | via the existing backup codec | writes queue locally, replay on reconnect |
| `arise-ai-learning-coach-v1` | `src/ai-learning-coach-widget.js` | yes (in `storage-schema.js`) | via the existing backup codec | a failed AI call simply caches nothing |

Both are registered in `src/cloud/storage-schema.js` **and** documented in
`src/storage-keys.js`. `npm run audit:storage` went from 185 keys / 173 inputs
to **186 keys / 175 inputs** with no unknown-key findings.

The command center deliberately owns no key: a ranking is a view, and adding a
store for it would create a second copy of state that could drift.

No existing key, schema version or migration was modified.

---

## 4. Security review of the new code

| Check | Result |
| --- | --- |
| Authentication enforcement | Unchanged. The coach goes through `window.AriseAuth.fetch` → `/api/ai-ask`, which calls `authorize()` before anything else |
| No new endpoint, no new key surface | The coach adds no function and no secret; `ANTHROPIC_API_KEY` stays server-side |
| Rate limiting | Inherited from `ai-ask.js` (per-UID minute + daily). The coach also refuses a second concurrent request and aborts the first |
| UID ownership / cross-user isolation | New keys are ordinary audited keys, so the bridge prefixes them by UID like every other store |
| Input validation | Client: title ≤ 80 chars, note ≤ 240, category allowlist, date must parse, end-before-start dropped. Server caps unchanged |
| XSS | Every rendered value goes through the module's `esc()`. Tests assert no injected `img`/`script`/`iframe` element is created from hostile stored titles |
| CSP | No inline script added; the three new stylesheets are external files and `script-src 'self'` is untouched. `tests/test-csp-policy.cjs` still passes |
| Prompt injection surface | Reduced by construction: the snapshot carries aggregates and 40-char labels, never note bodies, links or addresses |
| Dependency security | No dependency added or changed |

---

## 5. Verification

### 5.1 Commands and exact results

| Command | Result |
| --- | --- |
| `npm ci` | 275 packages, exit 0 |
| `npm test` | **exit 0** — 96 test files (baseline 93), cloud TAP **72/72** and **4/4**, 0 failures |
| `npm run lint` | **exit 1** — syntax OK (294 files parse), then `prettier --check` reports drift in 4 pre-existing files (D2). None of them is touched here, and the base commit fails identically |
| `npm run build` | `dist/` built; offline shell revision stamped; Firebase Auth bundle 168 KiB |
| `npm run audit:storage` | 186 constant keys across 175 script inputs, no unknown keys |
| `npm run check:emojis` | exit 0; none of the new files listed (D3 is pre-existing) |
| `npm run test:browser` | **10/10 PASS** — locked gate, authenticated dashboard, IndexedDB journaling, cross-device restore, ZIP export/import, offline queue reconnect, logout lock, no uncaught errors |
| `npm run test:browser:ux` | **8/8 PASS** — dashboard CLS 0.0025, 12 routes with zero blank screens, `mobileNoOverflow: true` at 320–1920px, reduced-motion honoured |
| `npm run test:browser:engineering` | **Fails at line 80 — pre-existing (D1)**, reproduced identically at `e037c16` |
| `npm run test:performance` | see 5.2 |
| New: `node tests/test-academic-calendar.cjs` | 74 assertions, 0 failures |
| New: `node tests/test-ai-learning-coach.cjs` | 81 assertions, 0 failures |
| New: `node tests/test-command-center.cjs` | 54 assertions, 0 failures |

`npm run test:rules` (Firestore emulator) was **not run**: it needs the Firebase
emulator, which is not installed in this sandbox. Not reported as passed.

### 5.2 Performance, before and after

Same protocol (`scripts/measure-dashboard.cjs`), same machine, three runs per
viewport. Baseline is a clean worktree of `e037c16` built with `npm run build`
and served on its own port.

| Viewport | Metric | Baseline (`e037c16`) | After |
| --- | --- | --- | --- |
| 1440 | FCP (ms) | 280 / 148 / 160 | 316 / 196 / 144 |
| 1440 | LCP (ms) | 824 / 388 / 844 | 900 / 248 / 196 |
| 1440 | CLS | 0.0018 / 0.0019 / 0.0019 | 0.0019 / 0.0030 / 0.0142 |
| 1440 | widgets ready (ms) | 654 / 708 / 760 | 705 / 863 / 735 |
| 1440 | requests | 67 | 70 |
| 390 | FCP (ms) | 132 / 148 / 136 | 188 / 148 / 160 |
| 390 | LCP (ms) | 188 / 184 / 188 | 188 / 360 / 212 |
| 390 | CLS | 0.0317 / 0.0003 / 0.0003 | 0.0003 / 0.0003 / 0.0003 |
| 390 | widgets ready (ms) | 700 / 778 / 804 | 759 / 774 / 785 |
| 390 | requests | 67 | 70 |

The three extra requests are the three new stylesheets. Startup chunk count is
unchanged at 3, so the new modules are not on the critical path.

**A regression this pass introduced, and the measurement that caught it.** The
first version of the command center inserted its card at the *top* of the
dashboard stack. Because the card mounts after the shell has painted, that
pushed every existing card down:

| Viewport | CLS with top insertion | CLS after switching to append |
| --- | --- | --- |
| 1440 | 0.0893 / 0.1357 / 0.1383 | 0.0019 / 0.0030 / 0.0142 |
| 390 | 0.3891 / 0.3891 / 0.4205 | 0.0003 / 0.0003 / 0.0003 |

0.1 is the usual "good" ceiling, so 0.42 on a phone was unacceptable. The fix
was to append like every other self-mounting card; `tests/test-command-center.cjs`
now asserts the append so the regression cannot return silently.

---

## 6. Defects found in the new code by its own tests, and fixed

| Defect | Found by | Fix |
| --- | --- | --- |
| `options.now instanceof Date` silently discarded a `Date` built in another realm, so `evidence()` answered for today instead of the moment asked about | coach suite 4 | `toDate()` accepts a Date from any realm, a timestamp or a date string |
| `refresh()` lost the injected `now`, so expanding the list re-rendered at wall-clock time | command-center suite 6 (`3/9`) | remember the render options and reuse them |
| An untouched account was nagged about a DSA goal it never set (Day Plan defaults to 2) | command-center suite 3 | the today signal now requires evidence of a real plan |
| The 7-day study fallback summed every session ever logged while being labelled `minutesLast7` | coach suite 1 | the fallback now applies the same 7-day cutoff |
| Untimed events sorted before timed ones because `""` sorts before `"09:00"` | calendar suite 4 | untimed events sort last within a day |
| A hand-rolled day-key formatter tripped `tests/test-day-key-utils.cjs` | full suite | all three modules now delegate to `__ARISE_WIDGET_UTILS__.dayKey` |
| Top-of-stack insertion caused CLS 0.09–0.42 | `npm run test:performance` | append instead, with a test asserting it |

---

## 7. Files

**Created (11)**

```
src/academic-calendar-widget.js      src/command-center.js
src/ai-learning-coach-widget.js      styles/academic-calendar.css
styles/ai-learning-coach.css         styles/command-center.css
tests/test-academic-calendar.cjs     tests/test-ai-learning-coach.cjs
tests/test-command-center.cjs        docs/ARISE-2.0-UPGRADE.md
```

**Modified (5)**

```
index.html                            3 stylesheet links + 3 manifest entries
src/notification-center.js            optional `windows` argument (defaults unchanged)
src/cloud/storage-schema.js           2 new audited keys
src/storage-keys.js                   2 new key records
scripts/tools/sw-extended-base.json   3 new offline-cache entries
```

`service-worker.js` and `assets/chunks/*` are regenerated by
`npm run build` / `npm run build:chunks`; chunks are gitignored by design.

---

## 8. Deploy and rollback

**Deploy** — unchanged from the existing process: `npm ci && npm run build`,
publish `dist/`. `npm test` and `npm run build` both regenerate the widget
chunks and the service-worker cache name, so a stale chunk list cannot ship.
No environment variable, no Firestore rule and no Netlify function changed.

**Rollback** — `git revert` the commit. Because the two new keys are only ever
written by the two new modules, reverting leaves them dormant in the user's
storage and in their next backup; nothing else reads them, and no existing key
was migrated or rewritten. If the keys must be dropped as well, remove them from
`src/cloud/storage-schema.js` and `src/storage-keys.js` and run
`npm run audit:storage`.

---

## 9. Remaining limitations and the next phase

1. **D1 still blocks the engineering sweep.** Fixing `openDashboard()` to wait
   on `arise:widgets-settled` would unlock the 20-route × 8-width responsive and
   offline assertions for every future change. Highest-value next step.
2. **No Firestore emulator run here.** `npm run test:rules` should be run in CI
   before release; nothing in this pass changes the rules, but the new keys do
   travel through the same sync path.
3. **The calendar does not read the attendance timetable.** Classes live inside
   `arise-attendance-tracker-v1`, which the notification aggregator does not
   expose; adding a `kind` for timetable slots would put real class blocks on
   the grid without duplicating the store.
4. **The coach does not yet use the mistake journal's own text.** Only category
   counts are sent, by design; a user-opt-in "include my notes" toggle would
   need an explicit privacy decision before shipping.
5. **D2 is the one that blocks CI.** `npm run lint` exits 1 on four
   pre-existing drifted files, so the `verify` workflow dies at its second step
   for this branch *and* for `main`. One `prettier --write` commit fixes it and
   unblocks the emulator and browser steps for every future PR.
6. **D3 (emoji audit)** remains open by choice; it is advisory (exit 0) and
   repo-wide.
