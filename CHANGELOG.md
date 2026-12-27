# Changelog

All notable changes to Arise. Versions are the repository's own build stamps and
shell cache names; the entries below are grouped by the work that introduced
them.

## Unreleased

### Recall Deck, Speak Drill, Study Pod, Design Drill and Markdown export

Five practice/data-ownership surfaces, each owning exactly one store and reading
others only through their public APIs. Full file map in
[`docs/ADDONS-IMPLEMENTED.md`](docs/ADDONS-IMPLEMENTED.md).

- **Recall Deck** (`src/recall-deck-widget.js`, `src/srs.js`,
  `styles/recall-deck.css`): the exam tracker could schedule a "recall" block
  and the interview loop remembered weak answers, but there was no card bank.
  Cards come from four explicit sources (core prompts, syllabus units, note
  titles, weak answers), imports are idempotent, grading is SM-2 through the
  shared scheduler, and due counts are computed from the stored schedule.
  Owns `arise-recall-deck-v1` (2000 cards, 600 reviews).
- **Speak Drill** (`src/speak-drill-widget.js`): timed out-loud answers with
  on-device delivery metrics (pace excluding leading silence, fillers, pauses
  over two seconds, time to first sentence). Audio never leaves the browser and
  transcripts are opt-in; browsers without speech recognition get a timed loop
  and an honest "no metrics here" state instead of a fabricated 0 wpm. Owns
  `arise-speak-drill-v1` (settings, current session, 20 summaries).
- **Study Pod** (`src/study-pod-widget.js`, `server/pod.cjs`, `api/pod.js`,
  `netlify/functions/pod.js`): the one deliberate exception to UID isolation —
  an opt-in pod sharing derived numbers only (display name, commitment, done
  flag, minutes, last seven days). Membership is a server-issued, hashed-at-rest
  invite code; notes, problem names, applications, focus details, email and uid
  are never in the pod document. The client caches the last snapshot so offline
  shows last-known numbers with a timestamp. Owns `arise-study-pod-v1` (cache).
- **Design Drill** (`src/design-drill-widget.js`, `assets/design-cases.json`):
  12 HLD/LLD cases with anchored 0–2 rubrics and follow-ups, one timed attempt
  at a time, `percent` derived from the real rubric length, at most 30 attempts
  with bounded notes. Missed concepts become Recall Deck cards on a click.
  Owns `arise-design-drill-v1`.
- **Markdown vault export** (`src/markdown-export.js`, `zipFiles` in
  `src/cloud/backup-codec.js`): one-way, user-initiated export from Backup &
  Restore to `index.md` plus `notes/`, `wiki/`, `dsa/`, `interview/`, `design/`
  and `recall/` Markdown, each with YAML front matter. The allowlist is exactly
  seven stores — credential-shaped keys are reported as skipped, never read.
  Limits (2000 files, 4 MiB each, 25 MiB total, 400 items per source) truncate
  with a warning in the index. Uses the existing `fflate` bundle via
  `AriseBackupCodec.zipFiles`, or a single `.md` fallback. Not restorable, and
  the index says so.
- **Verification:** 403 assertions across eight suites (recall 60, speak 47, pod
  69 + 38 UI, design 43, markdown 59, wiring 87) plus the Vercel adapter test; new keys
  registered in `src/storage-keys.js` and the cloud allowlist;
  `npm run build:chunks`, `npm test`, `npm run audit:storage`, `npm run lint`
  and `npm run build` all pass, with the new scripts and styles in the offline
  shell.

### Reminder Center

- **Day-level browser reminders, opt-in** (`src/reminder-center.js`, Dashboard
  card). Calendar Sync already alerts at an event's start; this adds the layer
  students still missed: one morning digest (tasks done, DSA goal progress,
  deadlines this week), a multi-day exam heads-up (configurable 1/2/3/5/7 days
  ahead, plus the day before), one grouped "N revision cards due today" nudge
  instead of one notification per card, and an evening goal guard that fires
  only when the DSA daily goal is unmet and mentions an existing task streak.
- **Composition, not a second dataset:** deadlines come from
  `AriseNotifications.list()` (numeric timestamp — a Date would silently fall
  back to the wall clock) and today's plan from `AriseDayPlan.today()`. No
  feature store is read or written directly; the only owned key is
  `arise-reminder-center-v1` (settings + bounded per-day dedupe markers,
  7-day TTL, max 250).
- **Honest boundary:** reminders fire while Arise is open in a browser tab;
  there is no push server and no background-sync claim. The card says so and
  points to Calendar Sync's `.ics` export for alerts after Arise is closed.
  The notification permission is only requested on an explicit click; denied
  and unsupported browsers get honest states, never a silent failure. Quiet
  hours (with midnight wrap) suppress every type; checks run on an interval
  and on tab re-focus, never as a boot-time burst.
- **Verification:** `tests/test-reminder-center.cjs` — 83 assertions covering
  validated settings, click-only permission, all four reminder types against
  real seeded stores, milestone-only exam days, quiet hours, dedupe across
  reloads, bounded/expiring markers, missing/throwing source APIs, appended
  card placement, form round-trip, XSS safety and loader/offline/storage
  registration. A real-Chromium probe (desktop 1440px + mobile 390px, fixture
  auth) confirmed the card renders, all four types notify, dedupe holds and
  page errors are zero; the full `npm test` suite, lint, storage audit and
  `test:browser:ux` gate pass.

### First-Run Setup & Data Import

- **A guided first-run path, without a blocking popup**
  (`src/first-run-setup.js`, Dashboard launcher + focused setup dialog).
  New workspaces are invited to set their current semester, program, subjects,
  target CGPA, DSA daily target, target role, focused weekly hours, placement
  date and per-weekday availability. The dialog is opened explicitly so normal
  navigation is never intercepted. Returning users see their existing
  academic, placement, job-gap and planner state instead of an empty form.
- **Setup writes through existing owners:** subjects and attendance merge into
  `arise-attendance-tracker-v1`, semester/subject/target data into
  `arise-cgpa-tracker-v1`, the daily goal into `dsaDailyGoal`, the placement
  countdown into `arise-la-config-v1`, role/weekly budget into
  `arise-jd-gap-analyzer-v1`, and availability into the Smart Weekly Planner.
  Existing records are preserved, re-applying is idempotent, and blank optional
  fields do not erase an existing placement date or target role.
- **Safe CSV import, not a parallel dataset:** subjects, DSA problems and
  projects can be previewed before import. The parser handles quoted commas,
  escaped quotes, CRLF and BOMs; validates attendance totals, credits,
  thresholds, difficulty, URLs, dates and progress; reports row-level errors;
  catches duplicates by normalized name, title, URL and semester; and appends
  only new records. Corrupt or unexpectedly shaped source stores stop the
  import instead of being overwritten. Downloaded templates make the expected
  columns explicit.
- **Audited storage:** `arise-first-run-setup-v1` holds the setup draft,
  complete/skipped state and a bounded import history. It never clears or
  replaces a source tracker; imports merge into the same stores the rest of
  Arise already reads.
- **Verification:** `tests/test-first-run-setup.cjs` covers validation,
  idempotent setup application, inferred existing state, blank-field
  preservation, quoted/malformed CSV, row errors, duplicate-safe merges for all
  three import types, corrupt-source refusal, dashboard/dialog behavior, XSS
  safety and offline/storage/widget registration.

### Mock Interview Loop

- **Timed technical, HR and project-defense interviews** (`src/mock-interview-loop.js`,
  Dashboard launcher + focused practice dialog). Technical questions prioritize
  weak topics derived from the existing DSA question history; project prompts use
  active projects, their real stacks and saved interview-prep notes. HR prompts
  cover introduction, teamwork, failure, ownership, motivation and prioritization.
  Every question has its own countdown, draft auto-save and honest timeout state.
- **Rubric scoring, not invented AI feedback:** after the timed round, each answer
  is scored 0/1/2 against four type-specific criteria. The module computes a
  normalized score, identifies weak answers (below 60% or timed out), and shows
  the named rubric gaps to improve. It never claims to understand or grade the
  answer automatically.
- **A closed revision loop:** weak answers and their original responses are saved
  with attempt history and best scores; each weak answer generates a concrete
  revision task with a due date. Practice can restart from either a weak answer
  or its task. A strong retry marks the answer mastered and completes the related
  task, while manual task toggles, deletes and bounded history keep the loop
  manageable.
- **Audited storage:** `arise-mock-interview-v1` holds only settings, the current
  session, bounded summaries, weak answers and generated tasks. DSA questions,
  projects, notes and every other source tracker are read-only to this module.
  Corrupt storage and archived projects are handled safely, and all prompts,
  answers and project-derived text are escaped.
- **Verification:** `tests/test-mock-interview-loop.cjs` covers deterministic
  technical/HR/project generation, DSA weak-topic prioritization, real project
  stacks/prep notes, archived-data exclusion, countdowns, drafts, timeouts,
  rubric scoring, weak-answer retries, task completion, bounded/corrupt storage,
  dashboard/dialog behavior, XSS safety, zero source writes and registration.

### GitHub Project Verification

- **Public repositories are checked against the project claims Arise already
  holds** (`src/github-project-verification.js`, Dashboard launcher + focused
  verification dialog). A strict GitHub URL parser rejects non-GitHub,
  credentialed and profile/gist links before any request. Verification is
  user-triggered, token-free and reads only public repository metadata,
  languages, README, file tree and push activity. The CSP allow-list is extended
  only for `https://api.github.com`.
- **Evidence, not vanity metrics:** language bytes are compared with the
  project's claimed stack; README checks cover substance, setup, usage, stack,
  visuals, tests and license; test paths/frameworks and GitHub Actions are
  detected; recent pushes and deployment-link presence are scored. Forks,
  archives and missing evidence produce concrete recommendations. A deployment
  link is not presented as a live-uptime check.
- **Audited storage:** `arise-github-verification-v1` stores bounded per-project
  verification snapshots and honest error states. It never writes the projects
  store, stores README bodies or uses credentials. Results are cached to avoid
  unnecessary GitHub API calls, rate limits are surfaced, and failures never
  overwrite project data.
- **Verification:** `tests/test-github-project-verification.cjs` covers URL
  parsing, README scoring, language/stack matching, test/CI detection, activity,
  deployment links, caching, missing/private/rate-limited/network failures,
  verify-all, zero source writes, dashboard/modal behavior, XSS safety and
  registration.

### Job-Description Gap Analyzer

- **A pasted job description is checked against evidence Arise already owns**
  (`src/job-description-gap-analyzer.js`, Dashboard launcher + focused
  analyzer): the placement engine extracts required/preferred skills and
  flags DSA, project and experience expectations. Projects, the skills
  timeline, development mastery, internships, certificates and DSA history
  then score each skill as strong, partial or missing; required skills weigh
  more than preferred ones. The percentage is an evidence signal, not a hiring
  prediction.
- **A focused seven-day preparation plan:** missing skills become concrete
  build tasks, partial skills become strengthening work, and explicitly tested
  DSA/project expectations become interview-condition practice and a
  project-proof step. Checkboxes persist progress so the plan remains useful
  across visits.
- **Audited storage:** `arise-jd-gap-analyzer-v1` holds the pasted draft,
  target role, a bounded six-analysis history and checkable plan progress.
  Source trackers are never written. Corrupt storage and unavailable analysis
  engines fail safely, and user-entered role/project text is escaped.
- **Verification:** `tests/test-job-description-gap-analyzer.cjs` covers
  required/preferred extraction, weighted scoring, project/skill/internship/
  certificate/DSA evidence, archived-data exclusion, plan generation and
  completion, bounded history, drafts, corrupt storage, unavailable engines,
  dashboard/modal behavior, XSS safety, zero source writes and registration.

### Resume & Portfolio Generator

- **A one-page resume built from Arise evidence, not a blank template**
  (`src/resume-portfolio.js`, Dashboard launcher + focused builder dialog):
  projects, skills, education/CGPA, internships, certificates, social links and
  completed DSA/development evidence are read from their existing stores. The
  owned store holds only presentation settings, so editing a source tracker
  updates the generated document and no private notes, expenses, applications
  or archived projects leak into an export.
- **Real hand-offs:** Print / Save PDF renders an A4 document through a hidden
  print frame, "copy resume text" produces a plain-text resume, and Share uses
  the native share sheet when available before falling back to the clipboard.
  The optional read-only portfolio downloads as a self-contained HTML file
  with scripts disabled; no public URL is fabricated.
- **Audited storage:** `arise-resume-portfolio-v1` stores identity/contact/
  education overrides, section visibility, the optional portfolio switch and a
  custom summary. It is registered in the sync schema, storage manifest,
  ordered widget manifest and offline shell. Project URLs are protocol-checked
  and all exported text is escaped.
- **Verification:** `tests/test-resume-portfolio.cjs` covers real-data
  composition, zero writes to source stores, settings validation, corrupt
  storage, CGPA calculation, certificate filtering, XSS-safe resume and
  portfolio documents, download/print/share hand-offs, dashboard/modal
  behavior and asset registration.

### Calendar Sync & Real Reminders

- **Export the real academic calendar, not a separate event list**
  (`src/calendar-sync-reminders.js`, mounted inside the existing calendar card):
  `.ics` downloads and per-event Google Calendar links are generated from
  `AriseCalendar.events({ now, from, to })`, so manual events, exams and other
  aggregated deadlines use the same local-day boundaries as the on-screen
  calendar. All-day events export as `VALUE=DATE`; timed events export in UTC.
- **Real reminders with an honest lifetime:** optional browser notifications
  have configurable lead time, all-day reminder time, overnight quiet hours and
  per-event deduplication. Permission is requested only after a click. The UI
  states that browser alerts require Arise to be open; exported `VALARM` entries
  are handed to the user's calendar app, which can remind them when Arise is
  closed.
- **Audited storage:** `arise-calendar-sync-v1` stores reminder preferences and
  notification markers only. The module never writes the calendar or any
  source tracker and is registered in the sync schema, storage manifest,
  ordered widget manifest and offline shell.
- **Verification:** `tests/test-calendar-sync-reminders.cjs` covers ICS shape,
  escaping, all-day/UTC date handling, safe Google links, settings validation,
  opt-in permission-gated reminders, quiet hours, all-day reminders,
  deduplication, zero writes to source stores, route mounting and registration.

### Smart Weekly Planner

- **A seven-day plan built from evidence, not a second task manager**
  (`src/smart-weekly-planner.js`, Dashboard): `AriseHorizon.days()` supplies
  exam/DSA load, while `AriseCalendar.events()` supplies due revision and other
  dated work through the existing notification aggregator. Timed calendar events
  are busy intervals, so generated sessions never double-book a class, viva or
  meeting.
- **Availability-aware and explainable:** per-weekday minute limits, 25/45/60/90
  minute sessions and a preferred start time. Work that cannot fit is reported
  as unscheduled instead of being silently dropped or overbooking the day.
- **Draft first, explicit accept:** generation performs no storage or calendar
  writes. Accepting adds timed sessions through `AriseCalendar.addEvent()`;
  regenerating replaces only the planner-created set, and clearing removes only
  those events. Accepted sessions can be marked done without touching the
  underlying trackers.
- **Audited storage:** `arise-smart-planner-v1` holds availability, scheduling
  preferences and accepted plan/calendar-event snapshots. It is registered in
  the sync schema, storage manifest, ordered widget manifest and offline shell.
- **Verification:** `tests/test-smart-weekly-planner.cjs` covers composition,
  zero-write drafts, availability limits, conflict avoidance, accept/replace/
  clear, done state, corrupt storage, hostile labels, route mounting and asset
  registration. The notification-center suite now freezes its browser clock so
  its November 2026 fixtures do not become date-sensitive.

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
