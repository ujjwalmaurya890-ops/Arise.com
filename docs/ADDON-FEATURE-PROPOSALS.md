# Addon feature proposals for Arise

Status: proposal, nothing implemented.
Scope: five product addons plus four quick wins, each checked against what the
repository already ships so nothing here rebuilds an existing widget.

> **Status (2026-12-27):** all five addons in this document are implemented and
> shipped. See [`ADDONS-IMPLEMENTED.md`](ADDONS-IMPLEMENTED.md) for the file map,
> the store each feature owns, the privacy boundary of each, and the test counts.
> The analysis below is kept as written — it is the reasoning the implementation
> was held to, not a description of the current UI.

---

## 1. How this list was produced

The workspace is already very large: `src/` holds roughly 120 modules and the
widget manifest in `index.html` loads about 85 of them, covering DSA, dev
mastery, placement, hackathons, academics, notes, focus, AI coaching, backups,
a11y and offline support. So "another tracker" is not a useful proposal.

The five addons below were selected from the gaps left after reading the actual
code, not from a generic feature list. Each one:

- sits on data that already exists (no invented sample data, per `CONTRIBUTING.md`),
- has exactly one owning module and one new storage key (or extends an existing
  owner),
- can be verified with a `tests/test-*.cjs` regression and the existing
  `npm test` / `audit:storage` / `build` loop,
- stays inside the security model (UID-isolated sync, no client Firestore access,
  no secrets in the browser, no new third-party relay).

### What is already covered (do not rebuild)

| Area                                                                      | Existing implementation                                                                                                                         |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Next contests + exam-clash radar                                          | `src/competitive-programming-widget.js` (Codeforces, CodeChef, AtCoder live lists, `arise-cp-*-upcoming-cache-v1`)                              |
| Spaced repetition for DSA + dev tasks                                     | `dsaRevisionSRS`, `devRevisionSRS`, `src/dsa-revision-scheduler-widget.js`, `src/dev-revision-scheduler-widget.js`                              |
| Timed mock interviews, STAR stories, round log, application pipeline      | `src/mock-interview-loop.js`, `src/features/placement-tracker/*`                                                                                |
| Personal CRM of wins                                                      | `src/resume-portfolio.js` (print styles), `src/features/certificates/*`, `src/hackathon-prize-wall-widget.js`                                   |
| Global search, command palette, notifications, reminders, calendar export | `src/knowledge-assistant.js`, `src/command-center.js`, `src/notification-center.js`, `src/reminder-center.js`, `src/calendar-sync-reminders.js` |
| Backup, integrity, storage hygiene, offline shell                         | `src/backup-center-widget.js`, `src/backup-integrity.js`, `src/pwa-status.js`, `service-worker.js`                                              |

---

## 2. Ranked summary

| #   | Addon                 | Gap it closes                                                                                                | Effort | Risk                             | Fit         |
| --- | --------------------- | ------------------------------------------------------------------------------------------------------------ | ------ | -------------------------------- | ----------- |
| 1   | Recall Deck           | No active-recall card system outside DSA/dev; exam tracker schedules a "recall" block with no tool behind it | 4-6 d  | Low                              | Very high   |
| 2   | Speak Mode            | Mock interviews are typed and self-scored; nothing trains spoken delivery                                    | 3-4 d  | Low                              | High        |
| 3   | Study Pod             | Five approved accounts exist, but every store is strictly single-user; no accountability layer               | 6-9 d  | Medium-high (new server surface) | High        |
| 4   | Design Drill          | System design appears only as an external link in the mock interview                                         | 4-6 d  | Low-medium (content)             | Medium-high |
| 5   | Markdown Vault Export | Notes/wiki/problem logs are readable only inside the app                                                     | 1-2 d  | Very low                         | Medium      |

Recommended order: 1, then 2, then 5 (cheap trust win), then 4, with 3 only
after the Firestore/API work has a written threat model.

---

## 3. Proposal details

### 3.1 Recall Deck — the missing active-recall surface

**The gap (evidence).**

- Spaced repetition exists in exactly two places: `dsaRevisionSRS` and
  `devRevisionSRS` (see `src/storage-keys.js` lines about "SM-2 spaced-repetition
  schedule for solved questions" / "revision-flagged tasks").
- `src/features/exam-tracker/exam-tracker-intelligence.js` literally schedules a
  20-minute block whose reason is "Active recall — close the book and write
  everything you remember". There is no card bank, no prompt, no grading and no
  review history for that block.
- `src/features/semester-risk/cse-full-syllabus-config.js` already encodes 56
  subjects with units and weightages, and `src/features/cse-placement-critical/`
  already labels which subjects are interview-critical (OS, DBMS, CN, OOP, COA).
  Nothing turns those units into questions.
- The only question banks are DSA sheets (`assets/interview_sheets_data.json`)
  and aptitude (`src/aptitude-practice-widget.js`). Theory subjects and viva
  prep have no retrieval practice at all.

**What it is.** A deck widget over three card sources: syllabus units (generated
prompts such as "Explain the difference between paging and segmentation, with one
cost example"), questions missed in `arise-mock-interview-v1.weak`, and cards the
user writes from a note or wiki page. Each card carries a confidence rating and
an SM-2 schedule; the daily queue is the top N due cards, capped by the user's
available minutes from `AriseDayPlan`.

**Design.**

- Owner: new `src/recall-deck-widget.js`, single store
  `arise-recall-deck-v1` (`{ cards, reviews, settings }`), bounded (for example
  2000 cards, 90 days of reviews) so a sync record cannot grow without limit.
- Read-only joins: `cse-syllabus-progress-v1`, `arise-mock-interview-v1`,
  `arise-notes-app-v1`, `arise-personal-wiki-v1`, `AriseDayPlan.today()`.
  Following `CONTRIBUTING.md` rule 3, it must never write to those stores.
- Reuse the existing SRS maths rather than inventing a fourth scheduler: extract
  the SM-2 step from `src/dev-revision-scheduler-widget.js` into a shared helper
  and have all three callers use it (with the existing keys unchanged).
- UI: `window.AriseWidgetNav` sections `Due`, `Decks`, `Add`, `History`; keyboard
  grade shortcuts; `window.AriseLoading` skeletons; `aria-live` on the grade
  result; no images, tokens only.
- Output hooks: "cards due" appears in `AriseNotifications`/Reminder Center, and
  the exam tracker's recall block becomes a deep link into the deck.

**Why it matters.** Retrieval practice is the only study technique with strong
evidence behind it, and it is the one thing a workspace full of _trackers_ cannot
do for you. It also converts existing content (syllabus, weak interview answers,
notes) into study value at almost no authoring cost.

**Tests.** `tests/test-recall-deck.cjs` (SM-2 intervals for known grades, due
queue ordering, cap enforcement, corrupt-store recovery, no writes to foreign
keys), plus a `storage-schema`/`storage-keys` registration assertion.

**Effort.** 4-6 days including the shared SRS extraction and 60 seed prompts for
OS/DBMS/CN/OOP.

---

### 3.2 Speak Mode — oral delivery practice inside the existing mock interview

**The gap.** `src/mock-interview-loop.js` is deliberately text-only and
self-scored ("There is no AI grader here"), which is honest, but placement
interviews are spoken. Nothing in the repo touches `SpeechRecognition`,
`MediaRecorder` or `getUserMedia` (verified by grep across `src/` and `assets/`),
so there is no practice loop for pace, filler words, or rambling, and no way to
rehearse a project-defense answer out loud.

**What it is.** A new answer mode on the existing owner, not a new store:

- Optional speech capture using the browser's `SpeechRecognition` (Chrome/Edge).
  Audio never leaves the page and is never persisted; only the transcript text is
  saved, and only with an explicit toggle.
- Deterministic, on-device delivery metrics: words per minute, filler-word count
  (`um`, `uh`, `like`, `basically`, `you know`), longest pause, time to first
  sentence. No AI call, no cost, works offline for the timer path.
- Delivery metrics are stored per answer in the existing
  `arise-mock-interview-v1` (schemaVersion bump), so history, weak-answer replay
  and revision-task generation keep working unchanged.
- Graceful degradation: unsupported browsers keep the typed path and the metric
  panel simply says speech input is unavailable — no fake numbers.

**Design notes.** Prompt for microphone only on an explicit click, immediately
before recording; stop the recognizer on route change and on `unmount` (the repo
treats leaked observers at the shell boundary as defects). Show a visible
recording indicator and a one-click "discard transcript".

**Why it matters.** It is the cheapest realistic proxy for a real interview, and
it makes the existing weak-answer → revision-task loop cover _how_ you answered,
not only _what_ you wrote.

**Tests.** `tests/test-mock-interview-speak.cjs` with a stubbed
`SpeechRecognition` (metrics maths, empty/blocked permission, store schema
migration from v1 to v2, recognizer teardown on unmount).

**Effort.** 3-4 days.

---

### 3.3 Study Pod — opt-in accountability for the approved accounts

**The gap.** The deployment is explicitly multi-account (the sign-in gate is a
closed allowlist, five addresses today and a ceiling of 50 in
`server/access.cjs`), yet every store is UID-isolated and there is
no cross-account surface at all. Notifications, reminders and streaks are all
private. For a small closed cohort (classmates on the same deployment), the single
biggest motivator — someone noticing you skipped two days — is unavailable.

**What it is.** An opt-in pod of 2-5 approved accounts that shares _derived
numbers only_: weekly commitment (for example "3 DSA problems + 2 focus hours by
Sunday"), today's check-in state, streak, and a 7-day sparkline. No notes, no
problem names, no application data, ever.

**Design (deliberately conservative).**

- New server route under the existing authenticated API (`netlify/functions/`,
  mirrored by an `api/` adapter for Vercel), not a direct client Firestore call —
  `firestore.rules` denies all client access and that must stay true.
- Collections: `pods/{podId}` (members, createdBy, invite code hash) and
  `pods/{podId}/checkins/{uid-day}` (commitment, done, minutes, submittedAt).
  Server-side validation: the caller may only write their own check-in, only for
  today or yesterday, only for a pod they belong to, with a bounded payload.
- Reads return aggregate + per-member derived fields; content stores are never
  read server-side for this feature.
- Consent and exit: joining requires an explicit screen listing exactly what is
  shared; leaving deletes the member's check-ins; the pod owner can dissolve the
  pod.
- Failure policy: if the API fails or is unconfigured, the widget shows
  "pod unavailable" and the rest of the workspace is untouched (same rule as the
  existing cloud gate).

**Why it matters.** It is the only proposal that changes _behaviour_ rather than
reporting on it, and it fits the existing five-account deployment instead of
turning Arise into a social network.

**Risks to write down before building.** Privacy expectations of a shared
leaderboard, the temptation to expand what is shared, rate limiting and payload
limits on the new route, Firestore quota per pod, and the fact that
`tests/emulator/firestore-rules.test.cjs` must be extended even though all access
is server-side. Budget 2 of the 6-9 days for threat modelling and tests.

**Tests.** Server route tests (auth, membership, cross-pod write rejection,
payload bounds, rate limit), emulator rules test additions, a jsdom test for the
consent/exit flow, and a `storage-schema` update for the small local
`arise-study-pod-v1` cache (pod id + last seen state only).

**Effort.** 6-9 days.

---

### 3.4 Design Drill — system design and LLD practice

**The gap.** "System design" appears in the mock-interview data only as an
optional external URL (`system-design-url`), and in the placement tracker only as
an interview-prep topic. There is no case library, no timed design drill, no
component checklist and no review of the design decisions you missed — even
though `dsa-tier3-readiness` and the 50-LPA readiness engine both count
"placement readiness" as if this skill were being practised.

**What it is.** A drill widget with a bundled case library
(`assets/design-cases.json`, about 12 cases: URL shortener, rate limiter, chat,
feed, payments, plus 4 LLD cases such as parking lot and splitwise):

- 30-minute timed attempt reusing the existing focus timer rather than a new one.
- A per-case rubric of anchored requirements (capacity estimate, API contract,
  storage choice, bottleneck, failure mode) that the user self-tiers, same
  philosophy as the mock interview (no AI grader claim).
- "Missed concept" entries are pushed to the Recall Deck (proposal 3.1) as cards,
  which is where the two features compound.
- Read-only input from projects/JD gap analyzer so a case can be framed against
  a real target role.

**Design.** New owner `src/design-drill-widget.js`, store
`arise-design-drill-v1` (bounded attempts + rubrics), no server component, case
data checked in as JSON and precached in `scripts/tools/sw-extended-base.json`.

**Why it matters.** It is the highest-value unclaimed area of placement prep, and
it is authorable without a backend. The honest limit: the value is in the rubric
and the case content, so shipping only the UI would be theatre — write the 12
rubrics first.

**Tests.** `tests/test-design-drill.cjs` (case schema validation, timer/attempt
lifecycle, rubric score maths, bounded history, Recall Deck handoff payload).

**Effort.** 4-6 days, roughly half of it content.

---

### 3.5 Markdown Vault Export — make the local-first promise portable

**The gap.** Notes (`arise-notes-app-v1`), wiki (`arise-personal-wiki-v1`),
problem logs, mock-interview weak answers and syllabus notes can only be read
inside Arise. The only export is the whole-account JSON backup
(`src/backup-center-widget.js`), which is a restore format, not something a
student can read in Obsidian, Notion or a Git repo over the next four years.
`fflate` is already a dependency and `src/cloud/backup-codec.js` already builds
and reads zips, so the mechanism exists.

**What it is.** An export action (in Backup Center or the notes widget) that
produces a `.zip` of Markdown files with YAML front matter (title, tags, dates,
source), an `index.md` manifest, and stable filenames. One-way, user-initiated,
no sync impact.

**Design.** Pure function in a small module plus a thin UI action; no new store.
Escape YAML strings, keep filenames unique and filesystem-safe, cap the archive
size and surface the same size guard the backup code already uses, and stream the
zip rather than doubling memory. Explicitly exclude sensitive keys (the existing
`tests/test-backup-secrets.cjs` pattern applies).

**Why it matters.** "Your data is yours" is a stated product value, and a readable
export is a cheap, verifiable proof of it. It also derisks the app: a student
willing to invest four years in it needs to know they can leave.

**Tests.** `tests/test-markdown-export.cjs` (front-matter escaping, filename
collisions, secret exclusion, size cap, empty-state output).

**Effort.** 1-2 days.

---

## 4. Quick wins (half a day or less each)

1. **Recall deep link.** Once the deck exists, the exam tracker's recall block and
   the notification item open it with the right subject filter. One route value,
   no new store.
2. **Weak answer → card.** "Turn this into a card" button on
   `AriseMockInterview.weakAnswers()`. Read-only source, writes only the deck.
3. **Streak repair token.** One earned freeze per month, spent only on a day with
   a logged session, clearly reported in XP history. Cheap motivation fix, but
   keep it visible so streaks stay honest.
4. **Printable weekly recap.** The weekly AI report already computes the numbers;
   add print CSS so it becomes a one-page PDF for a mentor or parent.

Do **not** add a second task manager, a second revision scheduler, a second
search, or a peer leaderboard that shares raw progress. Those already exist,
and two writers for one number is the exact defect this repo has been fixing.

---

## 5. If only one thing gets built

Build the Recall Deck. It is the only proposal that:

- connects four stores that already exist (syllabus, weak answers, notes,
  day plan) without copying their data,
- makes an already-scheduled but empty study block useful,
- and produces daily value for both exams and interviews.

Suggested first commit sequence: shared SM-2 helper + tests, then the store and
registration, then the deck UI, then the 60 seed prompts, then the exam-tracker
deep link.
