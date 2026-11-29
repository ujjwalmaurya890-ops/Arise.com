# Changelog

All notable changes to Arise. Versions are the repository's own build stamps and
shell cache names; the entries below are grouped by the work that introduced
them.

## Unreleased

### Arise 2.0 integration layer (2026-11-29)

Three composition modules that connect the widgets that already own the data.
Full audit, measurements and rollback plan in `docs/ARISE-2.0-UPGRADE.md`.

- **Student Command Center** (`src/command-center.js`, Dashboard): one ranked
  answer to "what should I do first, and why?" — ten signals bucketed
  now/today/week/watch, each carrying the value and the store it came from.
  Reads only from `AriseNotifications`, `AriseDayPlan`, `AriseHorizon`,
  `AriseProgress`, `AriseCalendar` and `AriseCoach`; owns no storage key and
  writes nothing.
- **Smart Academic Calendar** (`src/academic-calendar-widget.js`, Dashboard):
  day/week/month views over existing exams, hackathon deadlines, interviews,
  dated tasks and due revision cards, plus events the student adds by hand.
  Conflict detection separates clock overlaps from whole-day collisions. New
  audited key `arise-academic-calendar-v1` holds manual events only — derived
  events are never copied in, and the module has no second reader for any
  feature store.
- **AI Learning Coach** (`src/ai-learning-coach-widget.js`, Learning and DSA
  Tracker): weak topics, a weekly plan, practice questions and concept
  explanations, built on the existing `__ariseAI` → `/api/ai-ask` path so the
  approved-account check, rate limit and token cap stay server-side. Weak topics
  and the weekly plan are deterministic and work with no AI at all; prompts
  carry only aggregates and 40-character labels, so note bodies, links and
  addresses cannot reach the model; a failing or missing AI service says so
  instead of fabricating an answer. New audited key
  `arise-ai-learning-coach-v1` caches answers against an evidence digest.
- **Notification aggregator:** `AriseNotifications.list()` accepts an optional
  `windows` argument to widen the per-source look-ahead for callers that need a
  longer horizon than the panel. Defaults are unchanged, so the panel's own
  output is identical.

Layout-shift note: an earlier revision of the command center inserted its card at
the top of the dashboard stack and measured CLS 0.089 (1440px) / 0.42 (390px)
against a 0.002 baseline, because the card mounts after the shell has painted.
It now appends like every other self-mounting card, and
`tests/test-command-center.cjs` asserts the append.

### Security, reliability and portability pass (2026-11-22)

Ranked hardening work, applied in order.

- **CSP without `unsafe-inline`:** the seven inline `index.html` scripts moved to
  `src/boot/*.js` (classic scripts, manifest stays `application/json`), so every
  deployment now sends `script-src 'self'`. `style-src` still allows inline
  styles, which is required for the theme variables and skeleton bars.
- **One HTML choke point:** `sanitizeHTML` / `setSafeHTML` in
  `src/widget-shared-utils.js`; `setHTMLIfChanged` now sanitizes, and
  `escapeText` remains the default for plain user text.
- **Dead credential paths removed:** `src/boot/purge-legacy-secrets.js` erases the
  retired Gist/Blobs sync keys (`backupCenter:gistToken`, `:gistId`,
  `:blobSyncCode`) on boot and refuses to let them be written again. Anyone who
  ever pasted a GitHub PAT must still revoke it on GitHub.
- **AI quota:** `ai-ask` has a per-identity budget (120/minute, 1000/day,
  `ARISE_AI_RATE_LIMIT` / `ARISE_AI_DAILY_LIMIT`) and returns generic upstream
  errors; provider text is logged server-side only.
- **Firestore growth:** `cloud` applies a per-identity write budget, deletes
  superseded attachment uploads on commit and stamps staged chunks with
  `expiresAtMs` for a TTL policy. Text payloads are intentionally retained as
  activity history.
- **Sync robustness:** request-sized or invalid operations are quarantined and
  surfaced instead of wedging the queue, and other stores keep syncing; `state`
  reads are paginated (500 default, 1000 max) and the client follows pages.
- **Access policy fails soft:** the allowlist accepts 1–50 distinct addresses;
  missing, disabled or wholly malformed policies still fail closed (503), but one
  bad or duplicate row no longer locks every approved account out. The owner
  script stays strict.
- **Readable source:** all application JS (285 files) is Prettier-formatted with a
  checked-in config; the vendored `assets/app-bundle.js` /
  `assets/app-analytics.js` are documented in `docs/APP-BUNDLE-PROVENANCE.md`.
- **Generated files out of Git:** `assets/chunks/` is ignored and built by
  `npm run build`; the service worker's extended cache list is regenerated too.
- **Gates:** `npm run lint` (syntax + Prettier) runs in CI, Dependabot checks npm
  weekly, and `tests/test-http-limits.cjs`, `tests/test-rate-limit.cjs`,
  `tests/test-backup-size-guard.js` cover the request limits, the quota window
  logic and the export size guard.
- **Local server:** response cache bounded to 200 entries (LRU), and the extended
  service-worker fill is parallel instead of serial with a delay.
- **Backup safety:** the 512 MiB archive limit is now checked before base64
  encoding, so an oversized export fails by message instead of exhausting memory.
- **Docs and licence:** MIT `LICENSE`, `docs/ARCHIVE.md` for dated audits, and
  `upgrade/README.md` marks unbuilt upgrade proposals as not shipped.
- **Vercel adapter (optional):** `vercel.json` + `api/*` reuse the Netlify
  handlers with identical CSP; the SPA fallback never shadows real assets. Netlify
  remains the primary target.

### Interface without images (2026-11-10)

- The dashboard renders no images: logos, avatars, company marks and attachment
  previews are drawn as text, initials or CSS. Attachment bytes and metadata are
  unchanged and still downloadable.
- Only the PWA identity set remains tracked (`arise-logo.svg`, the 32px favicon,
  the 192/512 PNG+WebP icons); CSP `img-src 'self'`.

### Command palette

- Recent commands are remembered and committed with Enter.
- Matches are highlighted and the result list is a real listbox with
  `aria-activedescendant`.
- One palette, not two: the existing `Ctrl/Cmd+K` overlay was extended.

### Global search

- The palette index now covers attendance, CGPA, placement, certificates,
  hackathons, skills, competitive programming, syllabus, exams, expenses and
  folders in addition to the existing modules, notes and DSA entries.

### Dashboard personalization

- Card order, visibility and pins are persisted per account, with a reset that
  restores the authored order.

### Notification center

- One inbox derived from real exam, hackathon, placement, task and revision
  records, with explicit read state. No push claims, no invented events.

### Notes and knowledge

- Backlinks, unresolved wiki links, duplicate notes and weak-topic detection
  across notes and the personal wiki, preserving the existing schema and export.

### Analytics

- Study sessions are bucketed by local calendar day, and periods are compared
  against an equally long previous window instead of a fixed-length one.

### Daily planner

- A Today card that composes the existing task, DSA and study records. It does
  not create a second task manager.

### Focus session audit

- The three study-time writers (`focusSessionsV2`, legacy `studySessions`, the
  stopwatch) are reconciled in one panel, which reports what each one dropped.
- Stopwatch runs can be imported once; the streak counter is checked against the
  session log.

### Study horizon

- A fourteen-day load plan built from exam dates (including the CSE syllabus
  override), open and weak topics, and the DSA backlog.
- Every planned minute is attributed to a driver, capacity is derived from the
  last week's real study days, and each day is classified
  free/light/full/overloaded.

### Progress overview

- One read-only row per area (study time, DSA, attendance, CGPA, skills,
  projects, certificates, competitive coding) computed from real stores only.
- Widget demo rows are deliberately excluded, and empty areas are excluded from
  the average instead of being scored zero.

### Accessibility

- The skip link now moves focus into `#arise-main`, which is a labelled main
  landmark.
- Route changes are announced through one polite live region.
- The audit surface reports landmark, skip link and control-naming state, and
  flags positive `tabindex`.

### Performance

- Measured idle cost on the built dashboard dropped from 3,985 `querySelectorAll`
  calls and 5 long tasks per 4 s to 1,187 and none.
- The mutation bus no longer notifies subscribers about records produced by the
  subscribers themselves.
- The dashboard layout only moves cards that are actually out of place.
- Animation frames inside a self-updating card are filtered out
  (`data-arise-bus-idle`), with counters in `window.ArisePerf`.

### PWA status

- A small notice reports the installed shell version, a newly installed version,
  a background update that needs a reload, and offline state with or without a
  populated cache.

### Backup integrity

- A restored file is inspected before the ownership confirmation: incomplete
  files are blocked, empty stores, missing attachment bytes and unknown stores
  are explained, and nothing is written by the inspection.

### Reliability

- A widget chunk that fails to load is retried up to three times with growing
  delays; deterministic failures are retried once and then reported as
  unfixable by reloading.
- Attempts are remembered in `arise-widget-retry-v1`, and cleared when the module
  loads.

### Developer experience

- Added `ARCHITECTURE.md`, `CONTRIBUTING.md`, `CHANGELOG.md` and
  `docs/CONTRIBUTION-REPORT.md`.
