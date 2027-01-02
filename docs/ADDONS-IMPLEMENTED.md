# Addons 1–5: what shipped

The five proposals in [`ADDON-FEATURE-PROPOSALS.md`](ADDON-FEATURE-PROPOSALS.md)
are implemented. This page is the short, factual map of what exists, what each
feature owns, what it reads, and what it explicitly does not do. It is written
for whoever touches these files next — not as marketing copy.

Shipped 2026-12-27, on top of the 2026-12-04 optimisation pass.

| #   | Feature               | Client                                                                              | Store (owned)                     | Tests                                                                                                |
| --- | --------------------- | ----------------------------------------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 1   | Recall Deck           | `src/recall-deck-widget.js` + `src/srs.js`, `styles/recall-deck.css`                | `arise-recall-deck-v1`            | `tests/test-recall-deck.cjs` (60)                                                                    |
| 2   | Speak Drill           | `src/speak-drill-widget.js`, `styles/speak-drill.css`                               | `arise-speak-drill-v1`            | `tests/test-speak-drill.cjs` (47)                                                                    |
| 3   | Study Pod             | `src/study-pod-widget.js`, `styles/study-pod.css`, `server/pod.cjs`, `api/pod.js`   | `arise-study-pod-v1` (cache only) | `tests/test-study-pod.cjs` (69), `tests/test-study-pod-ui.cjs` (38), `tests/test-vercel-adapter.cjs` |
| 4   | Design Drill          | `src/design-drill-widget.js`, `styles/design-drill.css`, `assets/design-cases.json` | `arise-design-drill-v1`           | `tests/test-design-drill.cjs` (43)                                                                   |
| 5   | Markdown vault export | `src/markdown-export.js` (+ `zipFiles` in `src/cloud/backup-codec.js`)              | none (reads an allowlist)         | `tests/test-markdown-export.cjs` (59)                                                                |

All five mount lazily on their route through the existing widget stack, are in
the offline shell (`scripts/tools/sw-extended-base.json`), and are registered in
`src/storage-keys.js` and the cloud allowlist in `src/cloud/storage-schema.js`.
None of them adds a dependency: Speak Drill and Study Pod use platform APIs,
the archive uses the existing `fflate` bundle.

## 1. Recall Deck

The exam tracker could schedule a "close the book and recall" block with no tool
behind it, and the mock-interview loop remembered weak answers without ever
asking them again. The deck closes that gap with real SM-2 scheduling.

- Owns `arise-recall-deck-v1`: `cards[]` (bounded 2000), `reviews[]` (600 most
  recent grades), `settings` (`dailyCap`, `includeCore`, `syllabusScope`,
  active tab).
- Reads, never writes: `arise-mock-interview-v1` weak answers, note titles from
  `arise-notes-app-v1`, `AriseCSEFullSyllabusConfig` units, `AriseDayPlan.today()`
  for today's planned minutes.
- Cards come from four visible sources only — core prompts, syllabus units,
  note titles, weak answers — and every import is a click, never a boot-time
  surprise. Re-adding an existing card is a no-op (`duplicate`), so imports are
  idempotent.
- `src/srs.js` is the scheduler shared with the DSA revision flow: `grade()`
  returns the next interval/ease and the deck stores it verbatim.
- Grades are `again` / `hard` / `good` / `easy`; "again" resets the interval and
  logs a lapse. Due counts are computed from the stored schedule — the card
  never claims "all caught up" while cards are overdue.

## 2. Speak Drill

The interview loop was text-only and self-scored; real rounds are spoken. Speak
Drill measures delivery on-device.

- Audio goes to the browser's `SpeechRecognition` and **never** leaves it. The
  transcript is stored only when "save transcript" is on, and that defaults to
  off. Nothing is uploaded, so there is no AI grader and no score.
- Metrics are computed from the transcript and its event timestamps: words per
  minute (excluding leading silence), filler counts for a fixed word list, pauses
  over two seconds, and time-to-first-sentence.
- Browsers without speech recognition get a plain timed answer loop and an
  explicit "no delivery metrics in this browser" state. The widget never prints
  a fabricated 0 wpm.
- Owns `arise-speak-drill-v1`: `settings` (`mode`, `count`, `seconds`,
  `saveTranscript`, `lang`), `current` session (transcript bounded),
  `history` (20 delivery summaries). History stores summaries, not text.
- A missed point can be handed to `window.AriseRecallDeck.addCard()` — the same
  one-way handoff Design Drill uses.

## 3. Study Pod

Arise is a closed, UID-isolated workspace. A Study Pod is the single opt-in
exception, and the boundary is enforced server-side in `server/pod.cjs`.

- Shared: display name, joined date, commitment text, done flag, minutes and the
  last seven days of derived numbers.
- Never shared, never read by the server: notes, problem names, applications,
  focus-session details, email, uid. The pod document has no field for them.
- Membership works through a server-issued invite code (hashed at rest); the
  client keeps the code locally only so the user can re-share it. Pods are
  capped at a small fixed size, and leaving a pod deletes the membership.
- The client caches the last server snapshot in `arise-study-pod-v1` so an
  offline visit shows the last-known numbers with a "last updated" stamp instead
  of an invented chart. Any error state says what failed.
- `/api/pod` exists for Vercel (`api/pod.js`) and Netlify
  (`netlify/functions/pod.js`); both are thin adapters over `server/pod.cjs`.

## 4. Design Drill

Design practice existed as an optional external link while the readiness
engines already counted it. This is the loop that makes that count real.

- Cases live in `assets/design-cases.json` (12 cases, two tracks — HLD and LLD —
  with anchored 0–2 rubrics, follow-ups and a suggested time). `loadCases()`
  prefers `window.AriseDesignCases` (used by tests and offline snapshots) and
  falls back to `fetch("./assets/design-cases.json")`; malformed cases are
  dropped rather than rendered half-broken.
- One running attempt at a time. The clock counts up and derives `minutes` from
  the wall clock at finish — it does not invent a duration.
- `finish({ scores, notes, missed })` clamps each rubric score to 0–2, ignores
  unknown rubric ids, and computes `percent = round(score / (rubric.length * 2)
× 100)`, so a short rubric cannot produce a fake 100 %.
- Owns `arise-design-drill-v1`: `settings.track`, and at most 30 attempts with
  4000-character notes and 12 missed concepts each. Abandoning an attempt
  records nothing that could look like practice.
- Missed concepts are offered to the Recall Deck as cards (`source: "design"`,
  `sourceRef` = attempt id) — again, only on a click.

## 5. Markdown vault export

The only previous export was a JSON/ZIP backup, which is a restore format, not
something readable in Obsidian or a Git repo in four years. This is the readable,
one-way counterpart, triggered from **Backup & Restore → Export Markdown vault**.

Layout:

```
index.md
notes/<folder>/<title>.md
wiki/<category>/<title>.md
dsa/problem-log.md
dsa/mistake-journal.md
interview/weak-answers.md
design/attempts.md
recall/deck.md
```

- Every file starts with YAML front matter (`title`, `folder`/`category`, `tags`,
  `created`, `updated`, `linked_to`, …) and the body is the user's own Markdown,
  unmodified.
- Filenames are slugs; duplicates get `-2`, `-3` … instead of overwriting, and
  nothing can escape the archive root.
- The allowlist is exactly seven stores. Anything else in localStorage —
  including credential-shaped keys — is never read, only reported as skipped in
  `index.md`.
- Limits are explicit: 2000 files, 4 MiB per file, 25 MiB total, 400 items per
  source. Hitting one truncates with a warning in the index; it never throws
  halfway through a download.
- The archive is built by `window.AriseBackupCodec.zipFiles()` (the existing
  `fflate` bundle) when that module is loaded; otherwise the export falls back
  to a single `.md` file with `===== path =====` sections. Both paths are tested.
- This export is **not** restorable. `index.md` says so; the restorable formats
  remain the JSON and ZIP backups.

## Verification

```
node tests/test-recall-deck.cjs      # 60
node tests/test-speak-drill.cjs      # 47
node tests/test-study-pod.cjs        # 69
node tests/test-study-pod-ui.cjs     # 38
node tests/test-design-drill.cjs     # 43
node tests/test-markdown-export.cjs  # 59
node tests/test-vercel-adapter.cjs
node tests/test-addon-wiring.cjs     # 87 (manifest, offline shell, keys)
npm test                             # build:chunks + every suite + cloud
npm run audit:storage                # new keys registered, no unreviewed writes
npm run build                        # public bundle, credential guard, offline shell
```

The suites cover the honest-failure paths as well as the happy ones: missing and
throwing source APIs, denied/absent speech recognition, offline pods, malformed
cases, empty accounts, hostile note titles, duplicate slugs and the size limits.

## Visual language

The five features were re-styled onto the existing ARISE token contract on
2027-01-02 — no theme file, token or shared component was changed to
accommodate them. What was audited (hardcoded colours, typography, spacing,
radii, shadows, hover/focus states, contrast, icon colours, theme switching,
modals and dropdowns), what was fixed, and the numbers behind it are in
[`VISUAL-CONSISTENCY-AUDIT-2027-01-02.md`](VISUAL-CONSISTENCY-AUDIT-2027-01-02.md).

Two things that matter for future edits:

- The addon cards consume the shared components rather than re-implementing
  them: `.wnav` pill rails for tabs/filters, `.ars-progress` for progress,
  `--focus-ring` + `--ring` for focus, `--brand-primary-hover` for primary
  hovers (never `opacity`).
- `styles/widget-nav.css` is now linked from `index.html`. It used to be
  injected at runtime by the Learning page only, so `.wnav` surfaces on other
  routes could render unstyled on a cold load.
