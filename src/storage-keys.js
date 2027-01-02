(function () {
  if (window.__ARISE_STORAGE_KEYS__) return;
  var e = [
      {
        key: "dsaQuestions",
        owner: "assets/app-bundle.js",
        description:
          "DSA question list — React-owned state; many DSA-track bolt-ons read it, none write it.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "devTasks",
        owner: "assets/app-bundle.js",
        description:
          "Dev Mastery task list — React-owned state; many dev-track bolt-ons read it, none write it.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "projects",
        owner: "src/projects-widget.js",
        description: "Projects tracker entries.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "notes",
        owner: "assets/app-bundle.js",
        description:
          "Legacy/simple notes array — separate from arise-notes-app-v1 (the full Notes App widget).",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "tasks",
        owner: "assets/app-bundle.js",
        description:
          "Legacy generic task list read by several widgets (weekly report, command palette, battle plan).",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "studySessions",
        owner: "assets/app-bundle.js",
        description: "Focus Timer session log — read by streak/heatmap/analytics widgets.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "interviewSheetsProgress",
        owner: "src/interview-sheets-widget.js",
        description:
          "Per-question solved/unsolved map for the bundled interview sheets (Blind75/NeetCode150/etc).",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "hackathonTrackerV1",
        owner: "src/hackathon-tracker-widget.js",
        description:
          "Hackathon entries — Pipeline/Prize Wall/Team Directory/Expense/Timeline sub-widgets all key off this.",
        schemaVersion: 2,
        sensitive: !1
      },
      {
        key: "arise-notification-read-v1",
        owner: "src/notification-center.js",
        description:
          "Read markers for the notification center: notification id -> ISO timestamp of when it was marked read. Source records are never modified; an item whose date changes gets a new id and returns unread.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-notes-app-v1",
        owner: "src/notes-app-widget.js",
        description: "Notes App: folders, tags, full note bodies.",
        schemaVersion: 2,
        sensitive: !1
      },
      {
        key: "arise-knowledge-ui-v1",
        owner: "src/knowledge-assistant.js",
        description:
          "Knowledge health panel UI state only (last selected tab). The panel itself is a read-only lens over arise-notes-app-v1 and arise-personal-wiki-v1; no note or page content is ever stored here.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-personal-wiki-v1",
        owner: "src/personal-wiki-widget.js",
        description: "Personal Wiki pages.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-skills-timeline-v1",
        owner: "src/skills-timeline-widget.js",
        description: "Skills Timeline entries (Timeline + Roadmap views).",
        schemaVersion: 2,
        sensitive: !1
      },
      {
        key: "arise-attendance-tracker-v1",
        owner: "src/attendance-tracker-widget.js",
        description: "Attendance Tracker: subjects, daily log, timetable.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-cgpa-tracker-v1",
        owner: "src/cgpa-tracker-widget.js",
        description: "CGPA Tracker: semester grades, full 56-subject/8-semester syllabus config.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-cp-tracker-v1",
        owner: "src/competitive-programming-widget.js",
        description:
          "Competitive Programming: platforms, ratings, problems, contests, activity log.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise_placement_tracker_v1",
        owner: "src/features/placement-tracker/placement-storage.js",
        description: "Placement Tracker: applications, offers, internships.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-water-reminder-settings-v1",
        owner: "src/water-reminder-widget.js",
        description: "Water Reminder settings.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "hackathonExpenseTrackerV2",
        owner: "src/hackathon-expense-tracker-widget.js",
        description:
          "Hackathon Expense Tracker entries (v2 shape; v1 kept only as a migration source).",
        schemaVersion: 2,
        sensitive: !1
      },
      {
        key: "arise-social-media-v1",
        owner: "src/social-media-widget.js",
        description: "Social Media widget: per-platform handles/links + custom platforms.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "devTaskInsights",
        owner: "src/dev-task-insights-widget.js",
        description: "Dev Mastery companion: per-task stack tags + build-quality rating.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "devRevisionSRS",
        owner: "src/dev-revision-scheduler-widget.js",
        description:
          "Dev Mastery companion: SM-2 spaced-repetition schedule for revision-flagged tasks.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "dsaProblemInsights",
        owner: "src/dsa-problem-insights-widget.js",
        description: "DSA companion: per-question company tags + solve pattern.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "dsaRevisionSRS",
        owner: "src/dsa-revision-scheduler-widget.js",
        description: "DSA companion: SM-2 spaced-repetition schedule for solved questions.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "devTaskTimestamps-v1",
        owner: "src/dev-task-timestamps-widget.js",
        description: "Completion timestamps for devTasks (React state has no dates of its own).",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "revisionSystemProgress",
        owner: "src/revision-system-widget.js",
        description:
          "Forgetting-curve revision engine progress map (stage/lastActionAt/history/stability per topic).",
        schemaVersion: null,
        sensitive: !1,
        notes:
          "Has its own one-time legacy-shape migration + backup key (revisionSystemProgress__migration_backup_v2 / __migrated_v2) predating this manifest — not yet unified with readVersioned()."
      },
      {
        key: "arise-focus-mode-v1",
        owner: "src/focus-mode-widget.js",
        description:
          "Focus Mode on/off flag — raw '1'/'0' string, not JSON, so schema versioning doesn't apply.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-expenses-v1",
        owner: "src/expenses.js",
        description: "Expense entries.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-expenses-budgets-v1",
        owner: "src/expenses.js",
        description: "Per-category budgets.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-expenses-goals-v1",
        owner: "src/expenses.js",
        description: "Savings/spending goals.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-expenses-fee-reserves-v1",
        owner: "src/expenses.js",
        description:
          "College Fee Reserve: fee obligations (tuition/hostel/exam/etc.) with total required + manually-allocated reserved amount.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-expenses-recurring-v1",
        owner: "src/expenses.js",
        description: "Recurring-expense templates.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-expenses-month-seen-v1",
        owner: "src/expenses.js",
        description:
          "Last locally-observed calendar month (YYYY-MM) used only to detect a month rollover so the widget can auto-select the new current month.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-expenses-weekly-budget-v1",
        owner: "src/expenses.js",
        description: "Weekly spending budget.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-expenses-investments-v1",
        owner: "src/expenses.js",
        description:
          "Investments/savings tracker: SIP/FD/RD/stocks/PPF/gold/other entries with invested amount vs current value.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise_exam_tracker_v1",
        owner: "src/features/exam-tracker/exam-tracker-storage.js",
        description:
          "Exam Tracker v2: exams, syllabus topics, revision, results, topic PYQ practice, study-hours preference, per-day plan state.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "cse-syllabus-exam-dates-v1",
        owner: "src/features/semester-risk/cse-syllabus-plus-widget.js",
        description:
          "CSE Syllabus Plus: per-subject exam date overrides. Merged at read-time with arise_exam_tracker_v1 (ET default when no override); only written when user explicitly diverges from the ET date.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise_certificates_v1",
        owner: "src/features/certificates/certificates-storage.js",
        description: "Certificates list + tags/pins/verification metadata.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-certificates-files-db-v1",
        owner: "src/features/certificates/certificates-storage.js",
        description: "Certificate attachment blobs (IndexedDB-backed, key name is legacy).",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-local-files-db-v1",
        owner: "src/local-files-widget.js",
        description:
          "Shared attachment store used by Projects/Certificates/Notes/Internships (IndexedDB-backed).",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "hackathonPipelineV1",
        owner: "src/hackathon-pipeline-widget.js",
        description: "Hackathon Pipeline entries + deliverables checklists.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "hackathonPipelineNotifyV1",
        owner: "src/hackathon-pipeline-widget.js",
        description: "Pipeline deadline-notification state.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "hackathonTeamDirectoryV1",
        owner: "src/hackathon-team-directory-widget.js",
        description: "Hackathon team member directory.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "hackathonTimelineV1",
        owner: "src/hackathon-timeline-widget.js",
        description: "Hackathon timeline/milestone entries.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-ai-connect-v2",
        owner: "src/ai-connect-shared.js",
        description: "Shared AI-provider connection settings used by the AI-powered widgets.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-ai-career-mentor-snapshots-v1",
        owner: "src/ai-career-mentor-widget.js",
        description: "AI Career Mentor: saved readiness snapshots.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-ai-career-mentor-ai-cache-v1",
        owner: "src/ai-real-insights-widget.js",
        description: "Cached AI-generated career insights.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-career-readiness-history-v1",
        owner: "src/readiness-50lpa-widget.js",
        description: "Historical readiness-score snapshots over time.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-weekly-ai-report-v1",
        owner: "src/weekly-ai-report-widget.js",
        description: "Generated weekly AI report content.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-weekly-summary-snapshots-v1",
        owner: "src/weekly-ai-report-widget.js",
        description: "Weekly summary snapshots feeding the AI report.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-resume-linkedin-readiness-v1",
        owner: "src/premium-productivity-features.js",
        description: "Resume/LinkedIn readiness checklist state.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-today-revision-v1",
        owner: "src/premium-productivity-features.js",
        description: "Today's revision-due cache for the command palette.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-navigation-state-v1",
        owner: "src/navigation-state.js",
        description:
          "Device-local navigation state: favourited destinations, recently visited destinations (most recent first, capped) and the last-visited destination. Stores destination ids only, never page content; ids that no longer resolve are dropped on read.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-command-recents-v1",
        owner: "src/premium-productivity-features.js",
        description:
          'Last five commands run from the command palette, most recent first, so the palette can show a "Recently used" group. Stores only stable item keys; a key that no longer exists is ignored.',
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "devMasteryActivity-v1",
        owner: "src/dev-mastery-heatmap-widget.js",
        description:
          "Dev daily-activity heatmap data, shared by the streak/pace/solve-speed dev-track widgets.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "devTasksCompletionLog-v1",
        owner: "src/learning-mastery-correlation-widget.js",
        description:
          "Dev task completion log used for the study-time-vs-mastery correlation chart.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "cseSyllabusCompletionLog-v1",
        owner: "src/learning-mastery-correlation-widget.js",
        description: "CSE syllabus completion log for the same correlation chart.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-semester-mastery-trend-v1",
        owner: "src/features/semester-risk/semester-mastery-trend-widget.js",
        description:
          "Append-only weekly snapshots of completion % + priority score per semester, used by the Semester Trend sparkline block inside the Semester Mastery Heatmap widget. Cap: 24 entries per semester (≈6 months).",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-focus-audit-v1",
        owner: "src/focus-session-audit.js",
        description:
          "Session-log audit state: ids of stopwatch runs the user explicitly imported into focusSessionsV2, plus the last import timestamp. No session data is stored here.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "focusSessionsV2",
        owner: "src/focus-timer-upgrade-widget.js",
        description:
          "Focus Timer session records (v2 shape) read by learning-session-analytics and the semester-risk widget.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-analytics-integrity-v1",
        owner: "src/analytics-integrity.js",
        description:
          "Period-accuracy card state only: the last chosen range (7/30/90 days). Sessions themselves are read from focusSessionsV2 and never rewritten here.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-la-config-v1",
        owner: "src/learning-session-analytics-widget.js",
        description:
          "Session Analytics v153 settings: per-category weekly hour targets, placement season date, DSA hours-needed target.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "smartLearningPathProgress",
        owner: "src/ai-smart-learning-path-widget.js",
        description: "AI Smart Learning Path progress state.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "waterReminder:updated",
        owner: "src/water-reminder-widget.js",
        description: "Same-tab pub/sub event key (not real stored data — a change signal).",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "studySessions:updated",
        owner: "src/focus-timer-upgrade-widget.js",
        description: "Same-tab pub/sub event key for studySessions changes.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-dashboard-theme",
        owner: "src/theme-system.js",
        description: "Selected color theme.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-dashboard-theme-mode",
        owner: "src/theme-system.js",
        description: "Light/dark mode override.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-dashboard-theme-schedule",
        owner: "src/theme-system.js",
        description: "Scheduled light/dark auto-switch config.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-dashboard-custom-themes",
        owner: "src/theme-system.js",
        description: "User-defined custom themes.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-dashboard-layout-v1",
        owner: "src/dashboard-personalization.js",
        description:
          "Dashboard card personalization: card order, hidden cards and pinned cards for the React dashboard stack. Keys are element ids or label slugs; a stored key that matches no live card is ignored.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-dashboard-accent-override",
        owner: "src/theme-system.js",
        description: "Accent-color override.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-widget-nav-attendance",
        owner: "src/widget-nav.js",
        description:
          "Last-active tab, one key per widget using AriseWidgetNav (pattern: 'arise-widget-nav-<widget>').",
        schemaVersion: null,
        sensitive: !1,
        notes:
          "Representative entry — see src/widget-nav.js consumers (attendance/backup/cgpa/certificates/expenses/hackathon/projects/skills-timeline/social) for the rest; not enumerated individually."
      },
      {
        key: "xpEngineDailyLog",
        owner: "src/xp-engine.js",
        description:
          "Daily XP award log (used for diminishing-returns + per-day caps like hydrationXP).",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "backupCenter:lastBackupAt",
        owner: "src/backup-center-widget.js",
        description: "Timestamp of the last local export.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "backupCenter:gistId",
        owner: "src/backup-center-widget.js",
        description: "RETIRED Gist id (legacy sync removed; purged on boot).",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "backupCenter:gistToken",
        owner: "src/boot/purge-legacy-secrets.js",
        description:
          "RETIRED: legacy Gist PAT. Purged on boot by src/boot/purge-legacy-secrets.js; never store again. Owner must rotate the token.",
        schemaVersion: null,
        sensitive: !0
      },
      {
        key: "backupCenter:deviceLabel",
        owner: "src/backup-center-widget.js",
        description: "User-set label identifying this device for multi-device sync.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "backupCenter:autoSyncEnabled",
        owner: "src/backup-center-widget.js",
        description: "Gist auto-sync on/off.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "backupCenter:lastSyncPushAt",
        owner: "src/backup-center-widget.js",
        description: "Timestamp of last Gist push.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "backupCenter:lastSyncPullAt",
        owner: "src/backup-center-widget.js",
        description: "Timestamp of last Gist pull.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "backupCenter:blobSyncCode",
        owner: "src/backup-center-widget.js",
        description: "RETIRED Netlify Blobs sync code (legacy sync removed; purged on boot).",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "backupCenter:blobAutoSyncEnabled",
        owner: "src/backup-center-widget.js",
        description: "Netlify Blobs auto-sync on/off.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "backupCenter:blobRemoteStamp",
        owner: "src/backup-center-widget.js",
        description: "Last-seen remote-data stamp for Netlify Blobs sync conflict detection.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "backupCenter:blobLastPushAt",
        owner: "src/backup-center-widget.js",
        description: "Timestamp of last Netlify Blobs push.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "backupCenter:blobLastPullAt",
        owner: "src/backup-center-widget.js",
        description: "Timestamp of last Netlify Blobs pull.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "placementPatternTransfer-v1",
        owner: "src/placement-engine.js",
        description:
          "Placement intelligence: Pattern Transfer Test history + in-progress test state (pattern, problem, timing, quality self-ratings).",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "placementDefense-v1",
        owner: "src/placement-engine.js",
        description:
          "Placement intelligence: per-project Defense Simulator sessions (self-scored answers 0-4, weak categories).",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "placement90DayPlan-v1",
        owner: "src/placement-engine.js",
        description:
          "Placement intelligence: 90-day plan start date + recalculation history (missed-day redistributions).",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "placementSprintLog-v1",
        owner: "src/placement-engine.js",
        description:
          "Placement intelligence: weekly sprint completion checks per ISO week (drives next week's auto-adjusted targets; ~12 weeks kept).",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "placementJD-v1",
        owner: "src/dev-placement-engine-widget.js",
        description:
          "Placement intelligence: last pasted job description for the JD -> Skill Gap engine (plain text).",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "dsaDailyGoal",
        owner: "src/dsa-daily-goal-widget.js",
        description: "DSA Daily Goal: per-day solve target (1-10).",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "dsaMistakeJournal-v1",
        owner: "src/dsa-mistake-journal-widget.js",
        description:
          "DSA Mastery: dated mistake entries with optional problem references, takeaways and resolved state.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "dsaStudyPlanner-v1",
        owner: "src/dsa-study-planner-widget.js",
        description:
          "DSA Mastery: user-defined recurring weekly study sessions, exam date, low-availability mode and self-reported check-offs.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "dsaMockOAActive",
        owner: "src/dsa-mock-oa-widget.js",
        description:
          "DSA Mock OA: the running or just-finished timed mock session (cleared once saved or abandoned).",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "dsaMockOAHistory",
        owner: "src/dsa-mock-oa-widget.js",
        description: "DSA Mock OA: last 40 finished mocks with per-problem miss reasons.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "dsaMockOASettings",
        owner: "src/dsa-mock-oa-widget.js",
        description: "DSA Mock OA: chosen preset and topic scope.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-daily-learning-tasks-v1",
        owner: "src/daily-learning-tasks-widget.js",
        description:
          "Daily Tasks: today's task list (text/priority/tag/note/pomodoro count), per-day archive and heatmap, plus the task streak. Archived days are pruned after 7 days by the widget itself.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-ai-learning-coach-v1",
        owner: "src/ai-learning-coach-widget.js",
        description:
          "AI Learning Coach: cached model answers (text, mode, subject, model, timestamp, evidence digest) and the panel's own preference. The cache is keyed by a digest of the evidence snapshot, so advice recorded against older data is never served as current. No other widget's data is copied in — the evidence snapshot is rebuilt from the owning stores on every render.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-academic-calendar-v1",
        owner: "src/academic-calendar-widget.js",
        description:
          "Smart Academic Calendar: events the user adds by hand (title, date, optional start/end time, category, note) plus its own view preferences. Automatic entries — exams, hackathon deadlines, interviews, dated tasks and due revision cards — are derived on every render from AriseNotifications.list() and are never copied into this store.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-calendar-sync-v1",
        owner: "src/calendar-sync-reminders.js",
        description:
          "Calendar Sync & Reminders: opt-in browser-reminder preferences (lead time, quiet hours, all-day time), .ics alarm lead time and per-event notification dedupe markers. Events are read from AriseCalendar; the module never writes the calendar or any source tracker. Browser notifications are only claimed while Arise is open; .ics VALARM entries are delegated to the user's calendar app.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-reminder-center-v1",
        owner: "src/reminder-center.js",
        description:
          "Reminder Center: opt-in day-level reminder preferences (daily digest, exam countdown lead days, grouped revision nudge, evening DSA-goal guard, morning/evening times, quiet hours) and bounded per-day notification dedupe markers. Deadlines are read from AriseNotifications.list() and today's plan from AriseDayPlan.today(); no source tracker is ever written. Reminders are only claimed while Arise is open; there is no push server. Per-event start alerts remain owned by Calendar Sync.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-resume-portfolio-v1",
        owner: "src/resume-portfolio.js",
        description:
          "Resume & Portfolio: user-entered identity/contact/education overrides, section visibility, optional read-only portfolio switch and a custom summary. The resume and portfolio are derived on demand from projects, skills, internships, certificates, CGPA, DSA/dev evidence and social links; the module never writes those source stores or publishes a public URL.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-jd-gap-analyzer-v1",
        owner: "src/job-description-gap-analyzer.js",
        description:
          "Job-Description Gap Analyzer: the pasted job description, optional target role, bounded analysis history and checkable seven-day preparation-plan progress. Skill extraction comes from the placement engine; evidence is read on demand from projects, skills timeline, dev mastery, internships, certificates and DSA history. The module never writes those source stores or predicts hiring outcomes.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-github-verification-v1",
        owner: "src/github-project-verification.js",
        description:
          "GitHub Project Verification: bounded per-project snapshots of public repository metadata, language evidence, README quality, tests/CI, push activity and deployment-link presence. Verification is user-triggered and read-only; the module never writes projects, stores README bodies, uses a token or claims a deployment is online.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-mock-interview-v1",
        owner: "src/mock-interview-loop.js",
        description:
          "Mock Interview Loop: last interview settings, the current timed/scoreable session, bounded session summaries, saved weak answers with attempt history, and generated revision-task progress. Technical question order uses DSA topic evidence; project questions are built from active projects and their saved prep notes. Scoring is explicit rubric self-assessment, not AI, and source trackers are never written.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-first-run-setup-v1",
        owner: "src/first-run-setup.js",
        description:
          "First-Run Setup & Data Import: onboarding draft/completion state for semester, subjects, goals, placement date and planner availability, plus bounded CSV import summaries. Applying setup merges into the existing attendance, CGPA, DSA-goal, placement-readiness, job-gap and Smart Planner stores; CSV imports preview and append unique subjects, DSA problems and projects without clearing source trackers.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-smart-planner-v1",
        owner: "src/smart-weekly-planner.js",
        description:
          "Smart Weekly Planner: per-weekday availability, session-length/start-time preferences and accepted plan snapshots with their planner-created calendar event ids. Drafts are derived from AriseHorizon and AriseCalendar and are never persisted; accepting writes through AriseCalendar.addEvent(), while clearing removes only planner-created events.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-day-plan-v1",
        owner: "src/day-plan.js",
        description:
          "Today card UI flag only. The card is a read-only composition of arise-daily-learning-tasks-v1, dsaQuestions, dsaDailyGoal and focusSessionsV2; tasks are created and completed only through the Daily Tasks widget.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-widget-retry-v1",
        owner: "src/reliability-watch.js",
        description:
          "Bounded retry bookkeeping for widget chunks that failed to load: one entry per source file with attempt count and last reason. Holds no user data and is cleared as soon as the module loads.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-aptitude-log-v1",
        owner: "src/aptitude-practice-widget.js",
        description:
          "Aptitude practice sets (section/topic/attempted/correct/time) plus target accuracy and weekly-set goal.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-aptitude-summary-v1",
        owner: "src/aptitude-practice-widget.js",
        description:
          "Write-through aptitude score (60-day accuracy) read by src/readiness-engine.js.",
        schemaVersion: null,
        sensitive: !1
      },
      {
        key: "arise-career-intelligence-v1",
        owner: "src/career-intelligence-dashboard.js",
        description: "Career Intelligence dashboard entries, preferences and active tab.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-recall-deck-v1",
        owner: "src/recall-deck-widget.js",
        description:
          "Recall Deck: theory/SRS cards (prompt, guidance, schedule) and the last 600 grades. Reads weak interview answers, notes and syllabus config; writes only this key.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-speak-drill-v1",
        owner: "src/speak-drill-widget.js",
        description:
          "Speak Drill: settings, the current/last timed answer session and 20 delivery summaries (pace, fillers, pauses). Audio is never stored; transcripts only with opt-in.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-design-drill-v1",
        owner: "src/design-drill-widget.js",
        description:
          "Design Drill: up to 30 timed attempts with rubric scores, notes and missed concepts.",
        schemaVersion: 1,
        sensitive: !1
      },
      {
        key: "arise-study-pod-v1",
        owner: "src/study-pod-widget.js",
        description:
          "Study Pod client cache: pod id, locally kept invite code, last server snapshot and last error. The pod itself lives in server-owned Firestore documents.",
        schemaVersion: 1,
        sensitive: !1
      }
    ],
    t = {};
  e.forEach(function (s) {
    (t[s.key] &&
      console &&
      console.warn &&
      console.warn("[src/storage-keys.js] duplicate manifest entry for key: " + s.key),
      (t[s.key] = !0));
  });
  function n(s) {
    for (var i = 0; i < e.length; i++) if (e[i].key === s) return e[i];
    return null;
  }
  window.__ARISE_STORAGE_KEYS__ = { all: e, find: n };
})();
