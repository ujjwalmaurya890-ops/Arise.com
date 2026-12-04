# Reminder Center — day-level browser reminders

`src/reminder-center.js` · `styles/reminder-center.css` · Dashboard card ·
regression: `tests/test-reminder-center.cjs`

## Why this exists

Calendar Sync & Reminders (`src/calendar-sync-reminders.js`) already notifies
at an **event's start**: lead minutes before a timed event, one notification
per event, plus `.ics` export for closed-tab delivery. What it deliberately
does not do is the day-level layer:

| Type | Fires | Content |
| --- | --- | --- |
| Daily digest | once per day, from the morning time | tasks done, DSA goal progress, deadlines in the next 7 days |
| Exam countdown | on milestone days only | each exam `examLeadDays` before (1/2/3/5/7, default 3) and again 1 day before |
| Revision nudge | once per day when cards are due | one grouped "N revision cards due today" — never one per card |
| Evening goal guard | from the evening time, only if unmet | DSA goal progress; mentions the task streak when one exists |

Exam-day itself and per-event start alerts remain owned by Calendar Sync.

## Contracts kept

- **Composition only.** Deadlines come from `AriseNotifications.list()` and
  today's plan from `AriseDayPlan.today()`. No feature store is read or written
  here. Note: `list()` accepts a **numeric timestamp** — passing a `Date`
  silently falls back to the wall clock inside `compute()`.
- **One owned key:** `arise-reminder-center-v1` (schemaVersion 1) holds
  settings and `sent` dedupe markers (`<type>@<day>[/<id>]`), pruned at a
  7-day TTL and bounded to 250 entries (re-enforced after each send batch).
  Registered in `storage-schema.js`, `storage-keys.js`, the ordered manifest
  (after `calendar-sync-reminders.js`, inside a startup chunk) and the offline
  shell (`sw-extended-base.json`).
- **Click-only permission.** `enableReminders()` is the sole path that calls
  `Notification.requestPermission()`. Denied/unsupported browsers get honest
  error states and a disabled enable button; the `.ics` fallback is named.
- **Quiet hours** (default 22:00–07:00, midnight-wrap aware) suppress every
  type. Checks run on a 60 s interval (skipped while hidden) and on tab
  re-focus — never as a boot-time burst, matching Calendar Sync's precedent.
- **Append, never insert.** The card appends to the Dashboard stack like the
  other self-mounting cards (ARCHITECTURE.md §3); it uses the shared
  `glass-card` classes and `.arem-*`-scoped, theme-token CSS with reduced-motion
  and ≤680px handling.

## Honest boundary

Reminders fire **while Arise is open in a browser tab**. There is no push
server, no VAPID subscription and no background-sync claim. For alerts after
Arise is closed, Calendar Sync exports `.ics` `VALARM` entries that the user's
own calendar app delivers. The card states this in the UI.

Because dedupe markers live in a synced key, two devices on the same account
share "already reminded today" state — a reminder fired on the laptop is not
repeated on the phone.

## Verification

- `node tests/test-reminder-center.cjs` — 83 assertions: validated settings
  (invalid input keeps the last valid value), click-only permission flow,
  all four types against real seeded stores, milestone-only exam days,
  quiet-hour wrap, dedupe across reloads, bounded/expiring markers,
  missing/throwing source APIs, appended card placement, form round-trip,
  XSS safety, loader/offline/storage registration.
- Real-Chromium probe (`.probe/reminder-center-browser.cjs`, gitignored):
  fixture auth, desktop 1440px + mobile 390px, consented migration, all four
  types notify, dedupe holds, zero page errors. Headless builds without the
  Notification API use a probe-only recording shim.
- Full gates: `npm test`, `npm run lint`, `npm run audit:storage`,
  `npm run build`, `npm run test:browser:ux` — all pass.

## Screenshots

Real-Chromium captures with fixture data (enabled state):

- Desktop 1440px: `docs/screenshots/reminders/reminders-desktop.png`
- Mobile 390px: `docs/screenshots/reminders/reminders-mobile.png`

## Settings reference

```
enabled      false   opt-in master switch (button; permission-gated)
digest       true    morning digest
examAdvance  true    milestone exam heads-ups
revision     true    grouped due-cards nudge
goalGuard    true    evening unmet-goal guard
morningTime  "08:30" digest / exam / revision earliest time
eveningTime  "20:00" goal-guard earliest time
examLeadDays 3       one of 1, 2, 3, 5, 7
quietStart   "22:00"
quietEnd     "07:00" equal start/end disables the quiet window
```
