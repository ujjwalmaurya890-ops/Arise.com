/* Shared by the browser and trusted API. Only audited application stores are eligible. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AriseSyncSchema = factory();
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";
  var keys = [
    "achievements",
    "appSettings",
    "arise-academic-calendar-v1",
    "arise-calendar-sync-v1",
    "arise-reminder-center-v1",
    "arise-smart-planner-v1",
    "arise-resume-portfolio-v1",
    "arise-jd-gap-analyzer-v1",
    "arise-github-verification-v1",
    "arise-mock-interview-v1",
    "arise-first-run-setup-v1",
    "arise-ai-career-mentor-ai-cache-v1",
    "arise-ai-career-mentor-snapshots-v1",
    "arise-widget-retry-v1",
    "arise-ai-connect-v2",
    "arise-ai-learning-coach-v1",
    "arise-aptitude-log-v1",
    "arise-aptitude-summary-v1",
    "arise-attendance-ai-insight-v1",
    "arise-attendance-tracker-v1",
    "arise-career-readiness-history-v1",
    "arise-career-intelligence-v1",
    "arise-command-recents-v1",
    "arise-cert-goals-v1",
    "arise-certificates-collapsed-categories-v1",
    "arise-cgpa",
    "arise-cgpa-tracker-v1",
    "arise-cp-ac-upcoming-cache-v1",
    "arise-cp-atcoder-cache-v1",
    "arise-cp-cc-upcoming-cache-v1",
    "arise-cp-cf-upcoming-cache-v1",
    "arise-cp-codechef-cache-v1",
    "arise-cp-codeforces-cache-v1",
    "arise-cp-codewars-cache-v1",
    "arise-cp-custom-platform-cache-v1",
    "arise-cp-gfg-cache-v1",
    "arise-cp-github-cache-v1",
    "arise-cp-leetcode-cache-v1",
    "arise-cp-studyplan-v1",
    "arise-cp-tracker-v1",
    "arise-design-drill-v1",
    "arise-recall-deck-v1",
    "arise-speak-drill-v1",
    "arise-study-pod-v1",
    "arise-daily-learning-tasks-v1",
    "arise-dashboard-accent-override",
    "arise-dashboard-layout-v1",
    "arise-dashboard-custom-themes",
    "arise-dashboard-theme",
    "arise-dashboard-theme-mode",
    "arise-dashboard-theme-schedule",
    "arise-expenses-ai-insights-v1",
    "arise-expenses-alert-thresholds-v1",
    "arise-expenses-budgets-v1",
    "arise-expenses-custom-categories-v1",
    "arise-expenses-debt-plan-v1",
    "arise-expenses-fee-reserves-v1",
    "arise-expenses-goals-v1",
    "arise-expenses-ie-view-v1",
    "arise-expenses-investments-v1",
    "arise-expenses-iou-v1",
    "arise-expenses-loan-categories-v1",
    "arise-expenses-loans-v1",
    "arise-expenses-month-seen-v1",
    "arise-expenses-monthly-budget-v1",
    "arise-expenses-net-worth-v1",
    "arise-expenses-networth-history-v1",
    "arise-expenses-next-inflow-v1",
    "arise-expenses-notify-enabled-v1",
    "arise-expenses-pdf-prefs-v1",
    "arise-expenses-recurring-v1",
    "arise-expenses-scenario-v1",
    "arise-expenses-semester-v1",
    "arise-expenses-v1",
    "arise-expenses-weekly-budget-v1",
    "arise-focus-mode-v1",
    "arise-la-config-v1",
    "arise-mc-backfill-dismissed-v1",
    "arise-mc-backfill-info-v1",
    "arise-mc-lag-mode-v1",
    "arise-mc-weeks-window-v1",
    "arise-nav-groups-collapsed",
    "arise-notification-read-v1",
    "arise-knowledge-ui-v1",
    "arise-analytics-integrity-v1",
    "arise-day-plan-v1",
    "arise-focus-audit-v1",
    "arise-notes-app-v1",
    "arise-personal-wiki-v1",
    "arise-quick-toggle-last-theme-v1",
    "arise-resume-linkedin-readiness-v1",
    "arise-semester-mastery-trend-v1",
    "arise-sessions",
    "arise-sidebar-collapsed",
    "arise-skills-timeline-v1",
    "arise-social-media-v1",
    "arise-today-revision-v1",
    "arise-ui-density-v1",
    "arise-water-reminder-log-v1",
    "arise-water-reminder-settings-v1",
    "arise-water-reminder-weather-v1",
    "arise-weekly-ai-report-v1",
    "arise-weekly-summary-snapshots-v1",
    "arise-widget-nav-attendance",
    "ariseAmbientSound:v1",
    "ariseWhatILearnedLog",
    "arise_certificates_readiness_signal_v1",
    "arise_certificates_v1",
    "arise_exam_tracker_v1",
    "arise_placement_tracker_v1",
    "cdn_streak_checkins_v1",
    "cdn_streak_freezes_v1",
    "cdn_streak_v1",
    "cdn_streak_xp_v1",
    "cgpa",
    "cse-syllabus-ai-insights-v1",
    "cse-syllabus-completion-timestamps-v1",
    "cse-syllabus-custom-v1",
    "cse-syllabus-difficulty-v1",
    "cse-syllabus-exam-dates-v1",
    "cse-syllabus-gate-mode-v1",
    "cse-syllabus-ia-settings-v1",
    "cse-syllabus-ia-tracker-v1",
    "cse-syllabus-internal-marks-v1",
    "cse-syllabus-notes-v1",
    "cse-syllabus-notif-seen-v1",
    "cse-syllabus-portfolio-suggested-v1",
    "cse-syllabus-progress-v1",
    "cse-syllabus-pyq-custom-v1",
    "cse-syllabus-resources-v1",
    "cse-syllabus-revision-v1",
    "cse-syllabus-score-mode-v1",
    "cse-syllabus-tab-state-v1",
    "cse-syllabus-topic-progress-v1",
    "cse-syllabus-undo-stack-v1",
    "cse-syllabus-xp-awarded-v1",
    "cseSyllabusCompletionLog-v1",
    "csu-rs-goal-v1",
    "csu-rs-history-v3",
    "csu-rs-level-seen-v3",
    "csu-rs-mode-v2",
    "csu-rs-open-v2",
    "csu-unified-tab-v1",
    "devGithubProjects-v1",
    "devInterviewPrep-v1",
    "devMasteryActivity-v1",
    "devMasteryJDCheck-v1",
    "devMasteryOpenings-v1",
    "devMasterySnapshots",
    "devPortfolioStarred-v1",
    "devRevisionSRS",
    "devTaskInsights",
    "devTaskTimestamps-v1",
    "devTasks",
    "devTasksCompletionLog-v1",
    "dsaDailyGoal",
    "dsaMasterySnapshots",
    "dsaMistakeJournal-v1",
    "dsaMockOAActive",
    "dsaMockOAHistory",
    "dsaMockOASettings",
    "dsaProblemInsights",
    "dsaProgress",
    "dsaQuestions",
    "dsaRevisionSRS",
    "dsaStudyPlanner-v1",
    "examLiveTimers-v1",
    "exams",
    "exw-filter-mode",
    "exw-month-filter",
    "exw-sort-mode",
    "focusSessionsV2",
    "hackathonExpenseTrackerV1",
    "hackathonExpenseTrackerV2",
    "hackathonPipelineNotifyV1",
    "hackathonPipelineV1",
    "hackathonTeamDirectoryV1",
    "hackathonTimelineV1",
    "hackathonTrackerV1",
    "interviewSheetsProgress",
    "notes",
    "pjw-sort-mode",
    "placement90DayPlan-v1",
    "placementDefense-v1",
    "placementJD-v1",
    "placementPatternTransfer-v1",
    "placementSprintLog-v1",
    "projects",
    "revisionSystemProgress",
    "revisionSystemProgress__migrated_v2",
    "revisionSystemProgress__migration_backup_v2",
    "showLanding",
    "smartLearningPathProgress",
    "stopwatchSessions",
    "streak",
    "studySessions",
    "tasks",
    "xp",
    "xpEngineDailyLog"
  ];
  var databases = {
    "arise-local-files-db-v1": "files",
    "arise-certificates-files-db-v1": "certFiles"
  };
  function isLocalOnly(key) {
    return /^(backupCenter:|userSession$|cloudSyncState$|arise-perf-mode$|arise-chunks$|arise-loading-config$|arise-navigation-state-v1$|__arise_.*_test__$)/.test(
      key
    );
  }
  function isLocalKey(key) {
    return keys.indexOf(key) >= 0 || /^arise-widget-nav-[a-z0-9-]{1,60}$/.test(key);
  }
  function isAttachmentKey(key) {
    return /^idb:(arise-local-files-db-v1|arise-certificates-files-db-v1):[A-Za-z0-9_-]{1,400}$/.test(
      key
    );
  }
  function isKey(key) {
    return typeof key === "string" && (isLocalKey(key) || isAttachmentKey(key));
  }
  function attachmentKey(database, id) {
    var bytes = new TextEncoder().encode(JSON.stringify([typeof id, id]));
    var text = "";
    bytes.forEach(function (byte) {
      text += String.fromCharCode(byte);
    });
    return (
      "idb:" +
      database +
      ":" +
      btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
    );
  }
  function sortRecords(records) {
    return records.slice().sort(function (a, b) {
      return (
        (a.sequence || 0) - (b.sequence || 0) ||
        (String(a.id || a.key) < String(b.id || b.key)
          ? -1
          : String(a.id || a.key) > String(b.id || b.key)
            ? 1
            : 0)
      );
    });
  }
  return {
    version: 1,
    keys: keys,
    databases: databases,
    isLocalOnly: isLocalOnly,
    isLocalKey: isLocalKey,
    isAttachmentKey: isAttachmentKey,
    isKey: isKey,
    attachmentKey: attachmentKey,
    sortRecords: sortRecords
  };
});
