(function () {
  "use strict";
  if (window.__ARISE_EXAM_TRACKER_V1__) return;
  window.__ARISE_EXAM_TRACKER_V1__ = !0;
  var v = window.AriseExamStorage,
    c = window.AriseExamCalculations,
    D = window.AriseExamDDay;
  if (!v || !c) return;
  var F = ["Unit Test", "Mid Sem", "End Sem", "Practical", "Viva", "Competitive", "Other"],
    B = ["Low", "Medium", "High", "Critical"],
    G = ["Not Started", "In Progress", "Revision", "Completed"],
    Q = ["Easy", "Medium", "Hard"],
    K = [
      ["today", "Today"],
      ["upcoming", "Upcoming"],
      ["all", "All Exams"],
      ["completed", "Completed"],
      ["overdue", "Overdue"],
      ["calendar", "Calendar"],
      ["subjects", "By Subject"],
      ["vtu", "VTU Pass Calc"],
      ["planner", "Revision Planner"]
    ],
    X = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
    H = new WeakMap(),
    x = null,
    q = null;
  function i(e) {
    return String(e ?? "").replace(/[&<>"']/g, function (t) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[t];
    });
  }
  function h(e) {
    var t = e ? new Date(e + "T00:00:00") : null;
    return !t || isNaN(t.getTime())
      ? "—"
      : t.toLocaleDateString(void 0, { day: "2-digit", month: "short", year: "numeric" });
  }
  function T(e) {
    var t = c.daysUntil(e);
    return t == null
      ? "date TBD"
      : t < 0
        ? Math.abs(t) + "d overdue"
        : t === 0
          ? "today"
          : "in " + t + "d";
  }
  function w(e, t) {
    return e
      .map(function (a) {
        return (
          '<option value="' + i(a) + '"' + (a === t ? " selected" : "") + ">" + i(a) + "</option>"
        );
      })
      .join("");
  }
  function z(e) {
    var t = {},
      a = [];
    return (
      e.forEach(function (n) {
        var s = (n.subjectName || "").trim();
        s && !t[s] && ((t[s] = !0), a.push(s));
      }),
      a.sort(),
      a
    );
  }
  function $(e) {
    return {
      container: e,
      root: null,
      tab: "today",
      query: "",
      subject: "",
      examType: "",
      priority: "",
      sort: "risk",
      from: "",
      to: "",
      form: !1,
      editing: null,
      detailId: null,
      expandedPyqTopicId: null,
      calendarCursor: (function () {
        var t = new Date();
        return (t.setDate(1), t);
      })(),
      toast: null,
      toastTimer: null
    };
  }
  function C(e, t, a) {
    ((e.toast = { message: t, type: a || "info" }),
      p(e),
      clearTimeout(e.toastTimer),
      (e.toastTimer = setTimeout(function () {
        e.toast = null;
        var n = e.root && e.root.querySelector(".et-toast");
        n && n.setAttribute("data-show", "false");
      }, 3e3)));
  }
  function O(e) {
    if (!e) return "";
    var t = [e.level];
    return (
      e.daysRemaining != null &&
        (e.daysRemaining < 0
          ? t.push(Math.abs(e.daysRemaining) + "d overdue")
          : e.daysRemaining === 0
            ? t.push("today")
            : t.push(e.daysRemaining + "d")),
      t.push(e.preparation + "% prepared"),
      t.join(" · ")
    );
  }
  function V(e) {
    var t = (e || []).filter(function (l) {
      return l && !l.completed;
    });
    if (!t.length) return null;
    var a = c.sortExamsByRisk(t),
      n = a[0],
      s = c.calculateExamRisk(n);
    return s && s.level !== "Safe" ? n : null;
  }
  function J(e, t) {
    var a = V(t),
      n = a ? c.calculateExamRisk(a) : null;
    return (
      '<div class="et-card et-hero"><div class="et-hero-main"><div><p class="et-kicker">Exam Tracker</p><h2 class="et-title">Stay ahead of every exam</h2><p class="et-subtitle">' +
      e.upcoming +
      " upcoming · " +
      e.overdueCount +
      " overdue · " +
      (e.nextExam
        ? i(e.nextExam.examName) + " " + T(e.nextExam.examDate)
        : "no upcoming exams yet") +
      "</p>" +
      (a && n
        ? '<p class="et-subtitle et-hero-risk">Most at risk: <button type="button" class="et-link-btn" data-detail="' +
          a.id +
          '">' +
          i(a.examName || "Untitled exam") +
          "</button> — " +
          i(O(n)) +
          "</p>"
        : "") +
      '</div><button class="et-btn et-btn-primary" type="button" data-add>+ Add Exam</button></div><div class="et-hero-stats"><div class="et-hero-stat"><strong>' +
      e.total +
      '</strong><span>Total exams</span></div><div class="et-hero-stat"><strong>' +
      e.upcoming +
      '</strong><span>Upcoming</span></div><div class="et-hero-stat"><strong>' +
      (e.avgPreparation == null ? "—" : e.avgPreparation + "%") +
      '</strong><span>Avg. preparation</span></div><div class="et-hero-stat"><strong>' +
      (e.avgResultPercentage == null ? "—" : e.avgResultPercentage + "%") +
      "</strong><span>Avg. result</span></div></div></div>"
    );
  }
  function Z(e) {
    return (
      '<nav class="et-card et-toolbar" aria-label="Exam Tracker views"><div class="et-tabs" data-wnav-adopt="true">' +
      K.map(function (t) {
        return (
          '<button class="et-tab" type="button" data-tab="' +
          t[0] +
          '" data-active="' +
          (e === t[0]) +
          '">' +
          t[1] +
          "</button>"
        );
      }).join("") +
      "</div></nav>"
    );
  }
  function ee(e, t) {
    var a = z(t);
    return (
      '<div class="et-card et-toolbar"><div class="et-filter-grid"><input class="et-input" type="search" placeholder="Search exam, subject, venue…" data-query value="' +
      i(e.query) +
      '"><select class="et-select" data-subject><option value="">All subjects</option>' +
      w(a, e.subject) +
      '</select><select class="et-select" data-exam-type><option value="">All types</option>' +
      w(F, e.examType) +
      '</select><select class="et-select" data-priority><option value="">All priorities</option>' +
      w(B, e.priority) +
      '</select><select class="et-select" data-sort><option value="risk"' +
      (e.sort === "risk" ? " selected" : "") +
      '>Risk (smart)</option><option value="date-asc"' +
      (e.sort === "date-asc" ? " selected" : "") +
      '>Date ↑</option><option value="date-desc"' +
      (e.sort === "date-desc" ? " selected" : "") +
      '>Date ↓</option><option value="priority"' +
      (e.sort === "priority" ? " selected" : "") +
      '>Priority</option><option value="prep-asc"' +
      (e.sort === "prep-asc" ? " selected" : "") +
      '>Least prepared first</option></select><div class="et-date-pair"><input class="et-input" type="date" data-from value="' +
      i(e.from) +
      '" aria-label="From date"><input class="et-input" type="date" data-to value="' +
      i(e.to) +
      '" aria-label="To date"></div></div></div>'
    );
  }
  function te(e) {
    var t = c.deadlineStatus(e),
      a = c.examPreparation(e),
      n = e.completed ? null : c.calculateExamRisk(e);
    return (
      '<article class="et-card et-exam-card" data-deadline="' +
      t +
      '"><div class="et-card-head"><div><h4 class="et-card-title">' +
      i(e.examName || "Untitled exam") +
      '</h4><p class="et-card-subject">' +
      i(e.subjectName || "General") +
      (e.subjectCode ? " · " + i(e.subjectCode) : "") +
      " · " +
      i(e.examType) +
      '</p></div><button class="et-icon-btn" type="button" data-pin="' +
      e.id +
      '" aria-label="' +
      (e.pinned ? "Unpin" : "Pin") +
      " " +
      i(e.examName) +
      '">' +
      (e.pinned ? "★" : "☆") +
      '</button></div><div class="et-badges"><span class="et-badge" data-priority="' +
      i(e.priority) +
      '">' +
      i(e.priority) +
      '</span><span class="et-badge" data-status="' +
      (e.completed ? "completed" : "") +
      '">' +
      (e.completed ? "Completed" : T(e.examDate)) +
      "</span>" +
      (n
        ? '<span class="et-badge" data-risk="' +
          i(n.level) +
          '" title="' +
          i(n.reasons.join(" · ")) +
          '">' +
          i(O(n)) +
          "</span>"
        : "") +
      '</div><div class="et-meta"><div class="et-meta-item">Date<strong>' +
      h(e.examDate) +
      '</strong></div><div class="et-meta-item">Target<strong>' +
      (e.targetPercentage != null ? e.targetPercentage + "%" : "—") +
      '</strong></div></div><div class="et-progress-row"><div class="et-progress-label"><span>' +
      (e.completed ? "Result" : "Preparation") +
      "</span><span>" +
      (e.completed ? (e.resultPercentage != null ? e.resultPercentage + "%" : "—") : a + "%") +
      '</span></div><div class="et-progress-track"><div class="et-progress-fill" style="width:' +
      (e.completed ? e.resultPercentage || 0 : a) +
      '%"></div></div></div><div class="et-card-actions"><button class="et-btn et-btn-ghost" type="button" data-detail="' +
      e.id +
      '">Details</button><button class="et-btn et-btn-ghost" type="button" data-edit="' +
      e.id +
      '">Edit</button>' +
      (e.completed
        ? '<button class="et-btn et-btn-ghost" type="button" data-reopen="' +
          e.id +
          '">Reopen</button>'
        : '<button class="et-btn et-btn-ghost" type="button" data-detail="' +
          e.id +
          '" data-open-result="1">Mark done</button>') +
      '<button class="et-btn et-btn-ghost et-btn-danger" type="button" data-delete="' +
      e.id +
      '">Delete</button></div></article>'
    );
  }
  function ae(e, t) {
    var a = c.generateRecommendations(e.exams, new Date(), 6, { settings: e.settings }),
      n = e.exams
        .filter(function (s) {
          return s.completed;
        })
        .sort(function (s, l) {
          return (l.updatedAt || "") < (s.updatedAt || "") ? -1 : 1;
        })
        .slice(0, 5);
    return (
      '<div class="et-side-stack"><section class="et-card et-side-panel"><h3 class="et-panel-title">💡 Recommendations</h3><p class="et-panel-subtitle">What to prioritize right now.</p>' +
      (a.length
        ? '<div class="et-rec-list">' +
          a
            .map(function (s) {
              return '<div class="et-rec">' + i(s.message) + "</div>";
            })
            .join("") +
          "</div>"
        : '<p class="et-empty"><strong>All caught up</strong>Nothing urgent right now.</p>') +
      '</section><section class="et-card et-side-panel"><h3 class="et-panel-title">🕓 Recent Results</h3><p class="et-panel-subtitle">Your last few completed exams.</p>' +
      (n.length
        ? '<div class="et-history-list">' +
          n
            .map(function (s) {
              return (
                '<div class="et-rec">' +
                i(s.examName) +
                " — " +
                (s.resultPercentage != null ? s.resultPercentage + "%" : "no result logged") +
                " (" +
                h(s.examDate) +
                ")</div>"
              );
            })
            .join("") +
          "</div>"
        : '<p class="et-empty"><strong>No results yet</strong>Completed exams will show up here.</p>') +
      "</section></div>"
    );
  }
  function ne(e) {
    return e.toLocaleDateString(void 0, { weekday: "long", day: "2-digit", month: "short" });
  }
  function M(e) {
    return e == null
      ? "—"
      : (Math.round(e * 100) % 100 === 0
          ? String(Math.round(e))
          : String(Math.round(e * 100) / 100)) + "h";
  }
  function ie(e) {
    var t;
    if (!e.perExam.length && !e.examsWithoutDates.length)
      t =
        '<p class="et-empty"><strong>No upcoming exams</strong>Add exam dates and the hours needed per subject will show up here.</p>';
    else {
      var a;
      (e.hasPreference
        ? (a = e.allocation
            .map(function (n) {
              var s =
                e.capacity > 0 ? Math.min(100, Math.round((n.hoursPerDay / e.capacity) * 100)) : 0;
              return (
                '<div class="et-alloc-row"><div class="et-alloc-main"><strong>' +
                i(n.subject === "General" ? n.examName : n.subject) +
                "</strong><span>" +
                M(n.hoursPerDay) +
                "/day" +
                (n.underallocated ? " · needs " + M(n.recommendedPerDay) : "") +
                (n.riskLevel && n.riskLevel !== "Safe" ? " · " + i(n.riskLevel) + " risk" : "") +
                '</span></div><div class="et-alloc-bar" role="img" aria-label="' +
                i(n.subject) +
                " allocated " +
                M(n.hoursPerDay) +
                " of " +
                M(e.capacity) +
                ' per day"><div class="et-alloc-fill" style="width:' +
                s +
                '%"></div></div></div>'
              );
            })
            .join(""))
        : (a = e.perExam
            .map(function (n) {
              return (
                '<div class="et-alloc-row"><div class="et-alloc-main"><strong>' +
                i(n.subject === "General" ? n.examName : n.subject) +
                "</strong><span>would need ~" +
                M(n.recommendedPerDay) +
                "/day · " +
                (n.daysRemaining === 0 ? "today" : n.daysRemaining + "d left") +
                "</span></div></div>"
              );
            })
            .join("")),
        (t =
          a +
          (e.examsWithoutDates.length
            ? '<p class="eta-hint">No date set for: ' +
              i(e.examsWithoutDates.join(", ")) +
              " — they are excluded from the plan.</p>"
            : "") +
          (e.message
            ? '<div class="et-plan-alert" data-tone="' +
              (e.overloaded ? "danger" : "info") +
              '">' +
              i(e.message) +
              "</div>"
            : "")));
    }
    return (
      '<section class="et-card et-side-panel"><h3 class="et-panel-title">⏱ Study Hours</h3><p class="et-panel-subtitle">How your available time maps onto upcoming exams.</p><label class="et-hours-field"><span>Available study hours per day</span><input class="et-input" type="number" min="0" max="16" step="0.5" data-study-hours value="' +
      (e.hasPreference ? i(e.studyHoursPerDay) : "") +
      '" placeholder="e.g. 4" inputmode="decimal"></label>' +
      t +
      "</section>"
    );
  }
  function se(e, t) {
    var a = new Date().toISOString().slice(0, 10),
      n = t.today || {},
      s;
    e.blocks.length
      ? ((s = e.blocks
          .map(function (o) {
            var f = !!n[o.id];
            return (
              '<label class="et-plan-block" data-done="' +
              f +
              '"><input type="checkbox" data-plan-block="' +
              i(o.id) +
              '"' +
              (f ? " checked" : "") +
              '><span class="et-plan-time">' +
              i(o.start) +
              "–" +
              i(o.end) +
              '</span><span class="et-plan-body"><strong>' +
              i(o.subject === "General" ? o.examName : o.subject) +
              (o.topic
                ? " → " + i(o.topic)
                : o.kind === "pyq"
                  ? " → Previous Year Questions"
                  : o.kind === "recall"
                    ? " → Active recall"
                    : "") +
              '</strong><span class="et-plan-reason">' +
              i(o.reason) +
              '</span></span><span class="et-badge" data-risk="' +
              i(o.priority) +
              '">' +
              i(o.priority) +
              "</span></label>"
            );
          })
          .join("")),
        (s += '<p class="eta-hint">' + i(e.note) + "</p>"))
      : (s =
          '<p class="et-empty"><strong>Nothing scheduled</strong>' +
          i(e.note || "Add an upcoming exam to generate today's plan.") +
          "</p>");
    var l = [];
    e.hours != null && l.push(e.hours + "h planned");
    var d = e.blocks.filter(function (o) {
      return n[o.id];
    }).length;
    return (
      e.blocks.length && l.push(d + "/" + e.blocks.length + " done"),
      `<section class="et-card et-side-panel"><h3 class="et-panel-title">🎯 Today's Plan</h3><p class="et-panel-subtitle">` +
        i(ne(new Date())) +
        (l.length ? " · " + i(l.join(" · ")) : "") +
        "</p>" +
        s +
        "</section>"
    );
  }
  function re(e) {
    var t;
    return (
      e.length
        ? (t =
            '<div class="et-rec-list">' +
            e
              .map(function (a) {
                var n = [];
                return (
                  a.difficulty && n.push(a.difficulty),
                  n.push("confidence " + a.confidence + "/5"),
                  a.daysRemaining != null &&
                    n.push(
                      a.daysRemaining < 0
                        ? "exam overdue"
                        : a.daysRemaining === 0
                          ? "exam today"
                          : "exam in " + a.daysRemaining + "d"
                    ),
                  a.pyqImportant && n.push("repeated in PYQs"),
                  '<div class="et-rec"><strong>' +
                    i(a.title) +
                    "</strong> — " +
                    i(a.subject) +
                    '<div class="et-weak-meta"><span class="et-badge" data-risk="' +
                    i(a.level) +
                    '">' +
                    i(a.level) +
                    "</span> " +
                    i(n.join(" · ")) +
                    "</div></div>"
                );
              })
              .join("") +
            "</div>")
        : (t =
            '<p class="et-empty"><strong>No weak topics detected</strong>Add syllabus topics and rate your confidence to unlock weak-topic intelligence.</p>'),
      '<section class="et-card et-side-panel"><h3 class="et-panel-title">⚠️ Weak Topics</h3><p class="et-panel-subtitle">Highest-impact gaps across your upcoming exams.</p>' +
        t +
        "</section>"
    );
  }
  var le = {
    overdue: "Overdue",
    "result-missing": "Result",
    "stale-revision": "Revision",
    "missed-plan": "Plan"
  };
  function oe(e) {
    return e.hasBacklog
      ? '<section class="et-card et-side-panel"><h3 class="et-panel-title">🧯 Backlog Recovery</h3><p class="et-panel-subtitle">' +
          e.total +
          " item" +
          (e.total === 1 ? "" : "s") +
          ' need a decision — top ones first.</p><div class="et-rec-list">' +
          e.items
            .map(function (t) {
              return (
                '<div class="et-rec"><span class="et-badge" data-kind="backlog">' +
                i(le[t.kind] || "Backlog") +
                "</span> " +
                (t.examId
                  ? '<button type="button" class="et-link-btn" data-detail="' +
                    i(t.examId) +
                    '">' +
                    i(t.examName) +
                    "</button> — "
                  : "") +
                i(t.message) +
                "</div>"
              );
            })
            .join("") +
          "</div></section>"
      : "";
  }
  function de(e) {
    return e.hasData
      ? '<section class="et-card et-side-panel"><h3 class="et-panel-title">📈 Learning Loop</h3><p class="et-panel-subtitle">What your past results say about your preparation (descriptive stats, not predictions).</p><div class="et-rec-list">' +
          e.insights
            .map(function (t) {
              return '<div class="et-rec">' + i(t) + "</div>";
            })
            .join("") +
          "</div></section>"
      : "";
  }
  function ce(e) {
    var t = new Date(),
      a = t.toISOString().slice(0, 10),
      n = e.settings,
      s = c.calculateStudyLoad(e.exams, n, { now: t }),
      l = c.generateTodayPlan(e.exams, n, { now: t }),
      d = v.getPlanDoneState(a),
      o = c.calculateWeakTopics(e.exams, { limit: 5 }),
      f = c.detectBacklog(e.exams, { now: t, planDonePrev: d.prev, limit: 5 }),
      y = c.buildLearningInsights(e.exams);
    return (
      v.setPlanPlanned(
        l.blocks.map(function (P) {
          return P.id;
        }),
        a
      ),
      e.exams.length
        ? '<div class="et-today-grid"><div class="et-today-main">' +
          se(l, d) +
          ie(s) +
          '</div><div class="et-side-stack">' +
          re(o) +
          oe(f) +
          de(y) +
          "</div></div>"
        : '<div class="et-card et-empty"><strong>Welcome to your command center</strong>Add your first exam and its syllabus topics — this page will then tell you what to study today, which exam is most dangerous, and how your hours should be split.</div>'
    );
  }
  function ue(e, t) {
    var a = e.sort;
    e.sort === "risk" &&
      (e.tab === "completed" || e.tab === "overdue") &&
      (a = e.tab === "completed" ? "date-desc" : "date-asc");
    var n = c.filterAndSortExams(t.exams, {
      view: e.tab,
      query: e.query,
      subject: e.subject,
      examType: e.examType,
      priority: e.priority,
      sort: a,
      from: e.from,
      to: e.to
    });
    if (e.sort === "risk" && a === "risk") {
      var s = n.filter(function (o) {
          return o.pinned;
        }),
        l = n.filter(function (o) {
          return !o.pinned;
        });
      n = s.concat(c.sortExamsByRisk(l));
    }
    var d = n.length
      ? '<div class="et-exam-grid">' + n.map(te).join("") + "</div>"
      : '<div class="et-card et-empty"><strong>No exams here</strong>' +
        (t.exams.length
          ? "Try adjusting your filters."
          : 'Click "+ Add Exam" to log your first one.') +
        "</div>";
    return '<div class="et-content-grid"><div>' + d + "</div>" + ae(t, n) + "</div>";
  }
  function pe(e, t) {
    var a = e.calendarCursor,
      n = a.getFullYear(),
      s = a.getMonth(),
      l = a.toLocaleDateString(void 0, { month: "long", year: "numeric" }),
      d = {};
    t.exams.forEach(function (r) {
      r.examDate && (d[r.examDate] = d[r.examDate] || []).push(r);
    });
    for (
      var o = new Date(n, s, 1),
        f = o.getDay(),
        y = new Date(n, s, 1 - f),
        P = new Date().toISOString().slice(0, 10),
        A = "",
        S = 0;
      S < 42;
      S++
    ) {
      var E = new Date(y.getFullYear(), y.getMonth(), y.getDate() + S),
        j = E.toISOString().slice(0, 10),
        N = d[j] || [],
        _ = E.getMonth() !== s;
      A +=
        '<button type="button" class="et-calendar-day" data-other="' +
        _ +
        '" data-selected="' +
        (j === P) +
        '" data-calendar-day="' +
        j +
        '"><strong>' +
        E.getDate() +
        '</strong><div class="et-calendar-dots">' +
        N.slice(0, 3)
          .map(function (r) {
            return (
              '<span class="et-calendar-event" data-calendar-event="' +
              r.id +
              '">' +
              i(r.examName) +
              "</span>"
            );
          })
          .join("") +
        (N.length > 3
          ? '<span class="et-calendar-event">+' + (N.length - 3) + " more</span>"
          : "") +
        "</div></button>";
    }
    return (
      '<section class="et-card et-calendar"><div class="et-calendar-head"><h3 class="et-panel-title">' +
      l +
      '</h3><div class="et-calendar-nav"><button class="et-icon-btn" type="button" data-cal-prev aria-label="Previous month">‹</button><button class="et-icon-btn" type="button" data-cal-today aria-label="This month">•</button><button class="et-icon-btn" type="button" data-cal-next aria-label="Next month">›</button></div></div><div class="et-calendar-grid">' +
      X.map(function (r) {
        return '<div class="et-calendar-weekday">' + r + "</div>";
      }).join("") +
      A +
      "</div></section>"
    );
  }
  function ve(e) {
    var t = {};
    e.exams.forEach(function (n) {
      var s = n.subjectName || "General";
      (t[s] = t[s] || []).push(n);
    });
    var a = Object.keys(t).sort();
    return a.length
      ? '<div class="et-subject-groups">' +
          a
            .map(function (n) {
              var s = t[n].slice().sort(function (d, o) {
                  return (d.examDate || "") < (o.examDate || "") ? -1 : 1;
                }),
                l = Math.round(
                  s.reduce(function (d, o) {
                    return d + c.examPreparation(o);
                  }, 0) / s.length
                );
              return (
                '<section class="et-card et-subject-group"><div class="et-subject-head"><h4 class="et-panel-title">' +
                i(n) +
                '</h4><span class="et-panel-subtitle">' +
                s.length +
                " exam" +
                (s.length === 1 ? "" : "s") +
                " · avg " +
                l +
                '% prepared</span></div><div class="et-subject-list">' +
                s
                  .map(function (d) {
                    var o = c.calculateSyllabusCoverage(d);
                    return (
                      '<div class="et-subject-row"><span>' +
                      i(d.examName) +
                      "</span><span>" +
                      h(d.examDate) +
                      " · " +
                      (d.completed ? "Completed" : T(d.examDate)) +
                      (o.coveragePct != null ? " · " + o.coveragePct + "% covered" : "") +
                      "</span></div>"
                    );
                  })
                  .join("") +
                "</div></section>"
              );
            })
            .join("") +
          "</div>"
      : '<div class="et-card et-empty"><strong>No exams yet</strong>Add an exam to see it grouped by subject.</div>';
  }
  function me(e) {
    var t = "";
    return e.cieObtained == null
      ? ((t +=
          '<span class="et-badge" data-vtu-status="">Add CIE marks to project SEE needed</span>'),
        t)
      : ((t += e.passFeasible
          ? '<span class="et-badge" data-vtu-status="ok">Pass needs ' +
            e.seeNeededPass +
            "/" +
            e.seeMax +
            " in SEE</span>"
          : '<span class="et-badge" data-vtu-status="danger">Not passable — max possible is ' +
            e.maxPossiblePercent +
            "%</span>"),
        e.target != null &&
          (t += e.targetFeasible
            ? '<span class="et-badge" data-vtu-status="info">Target ' +
              e.target +
              "% needs " +
              e.seeNeededTarget +
              "/" +
              e.seeMax +
              " in SEE</span>"
            : '<span class="et-badge" data-vtu-status="warning">Target ' +
              e.target +
              "% out of reach — max possible is " +
              e.maxPossiblePercent +
              "%</span>"),
        t);
  }
  function I(e, t, a, n) {
    return (
      '<label class="et-vtu-field"><span>' +
      i(e) +
      '</span><input class="et-input" type="number" min="0" data-vtu="' +
      t +
      '" data-exam-id="' +
      a +
      '"' +
      (n == null ? "" : ' value="' + i(n) + '"') +
      (t === "cieObtained" ? ' placeholder="e.g. 42"' : "") +
      "></label>"
    );
  }
  function ge(e) {
    var t = c.vtuPassProjection(e);
    return (
      '<article class="et-card et-vtu-row" data-vtu-risk="' +
      (t.cieObtained != null && !t.passFeasible) +
      '"><div class="et-card-head"><div><h4 class="et-card-title">' +
      i(e.subjectName || e.examName) +
      '</h4><p class="et-card-subject">' +
      i(e.examName) +
      " · " +
      h(e.examDate) +
      " · " +
      T(e.examDate) +
      (e.targetPercentage != null ? " · target " + e.targetPercentage + "%" : "") +
      '</p></div></div><div class="et-vtu-grid">' +
      I("CIE Max", "cieMax", e.id, t.cieMax) +
      I("CIE Obtained", "cieObtained", e.id, t.cieObtained) +
      I("SEE Max", "seeMax", e.id, t.seeMax) +
      I("Min SEE %", "seeMinPercent", e.id, t.seeMinPercent) +
      I("Min Aggregate %", "aggregateMinPercent", e.id, t.aggregateMinPercent) +
      '</div><div class="et-badges">' +
      me(t) +
      "</div></article>"
    );
  }
  function fe(e) {
    var t = c.filterAndSortExams(e.exams, { view: "upcoming", sort: "date-asc" });
    if (!t.length)
      return '<div class="et-card et-empty"><strong>No upcoming exams</strong>Add an upcoming exam to use the VTU Pass Calculator.</div>';
    var a = t.filter(function (l) {
        return l.cieObtained != null;
      }),
      n = a.filter(function (l) {
        return !c.vtuPassProjection(l).passFeasible;
      }),
      s;
    return (
      a.length
        ? n.length
          ? (s =
              '<div class="et-card et-vtu-banner" data-banner="danger"><strong>⚠️ ' +
              n.length +
              " subject" +
              (n.length === 1 ? "" : "s") +
              " at risk</strong><p>" +
              n
                .map(function (l) {
                  return i(l.subjectName || l.examName);
                })
                .join(", ") +
              " — CIE marks are too low to clear the aggregate even with full SEE marks. Talk to your faculty about improvement/retest options.</p></div>")
          : (s =
              '<div class="et-card et-vtu-banner" data-banner="success"><strong>✅ All tracked subjects are passable</strong><p>Hit the SEE numbers shown below and you clear every subject.</p></div>')
        : (s =
            '<div class="et-card et-empty"><strong>Enter your CIE marks below</strong>Add your internal assessment marks per subject to see exactly how many marks you need in the SEE to pass — or to hit your target %.</div>'),
      s +
        '<div class="et-vtu-list">' +
        t.map(ge).join("") +
        `</div><p class="et-vtu-disclaimer">Defaults follow the common VTU CBCS pattern (CIE out of 50, SEE out of 100 scaled to 50, min 35% in SEE, min 40% aggregate) — check your own scheme's annexure and adjust the numbers above if your college/scheme differs.</p>`
    );
  }
  function be(e, t, a) {
    var n = e === 0 ? "Today" : t ? "Exam day" : h(a).replace(/, \d{4}$/, "");
    return "<strong>" + n + "</strong><span>" + h(a) + "</span>";
  }
  function Y(e) {
    return e
      .map(function (t) {
        return (
          '<span class="et-plan-tag" data-difficulty="' +
          i(t.difficulty) +
          '">' +
          i(t.title) +
          "</span>"
        );
      })
      .join("");
  }
  function ye(e) {
    var t = new Date();
    t.setHours(0, 0, 0, 0);
    var a = e.slots
      .map(function (n, s) {
        var l = new Date(t.getFullYear(), t.getMonth(), t.getDate() + s),
          d = l.toISOString().slice(0, 10),
          o = s === e.slots.length - 1,
          f = o
            ? '<span class="et-plan-tag et-plan-tag-exam">Light revision only — no new topics</span>'
            : n.length
              ? Y(n)
              : '<span class="et-plan-tag et-plan-tag-empty">Buffer / revision day</span>';
        return (
          '<div class="et-plan-day" data-sprint="' +
          o +
          '"><div class="et-plan-day-label">' +
          be(s, o, d) +
          '</div><div class="et-plan-day-topics">' +
          f +
          "</div></div>"
        );
      })
      .join("");
    return '<div class="et-plan-days">' + a + "</div>";
  }
  function he(e) {
    var t = new Date();
    t.setHours(0, 0, 0, 0);
    var a = e.weekBuckets
        .map(function (s, l) {
          var d = new Date(t.getFullYear(), t.getMonth(), t.getDate() + l * 7),
            o = Math.min(e.coverageDays - 1, l * 7 + 6),
            f = new Date(t.getFullYear(), t.getMonth(), t.getDate() + o),
            y = s.length
              ? Y(s)
              : '<span class="et-plan-tag et-plan-tag-empty">No topics assigned</span>';
          return (
            '<div class="et-plan-day"><div class="et-plan-day-label"><strong>Week ' +
            (l + 1) +
            "</strong><span>" +
            h(d.toISOString().slice(0, 10)) +
            " – " +
            h(f.toISOString().slice(0, 10)) +
            '</span></div><div class="et-plan-day-topics">' +
            y +
            "</div></div>"
          );
        })
        .join(""),
      n = new Date(t.getFullYear(), t.getMonth(), t.getDate() + e.coverageDays);
    return (
      (a +=
        '<div class="et-plan-day" data-sprint="true"><div class="et-plan-day-label"><strong>Final ' +
        e.sprintWindow +
        "-day sprint</strong><span>from " +
        h(n.toISOString().slice(0, 10)) +
        '</span></div><div class="et-plan-day-topics"><span class="et-plan-tag et-plan-tag-exam">Pure revision of all ' +
        e.pendingCount +
        " topic" +
        (e.pendingCount === 1 ? "" : "s") +
        " — no new material</span></div></div>"),
      '<div class="et-plan-days">' + a + "</div>"
    );
  }
  function ke(e) {
    var t = c.daysUntil(e.examDate),
      a = (e.topics || []).filter(function (f) {
        return f.status !== "Completed";
      }),
      n = e.completed ? null : c.calculateExamRisk(e),
      s =
        '<div class="et-card-head"><div><h4 class="et-card-title">' +
        i(e.subjectName || e.examName) +
        '</h4><p class="et-card-subject">' +
        i(e.examName) +
        " · " +
        h(e.examDate) +
        " · " +
        T(e.examDate) +
        (n
          ? ' · <span class="et-badge" data-risk="' + i(n.level) + '">' + i(O(n)) + "</span>"
          : "") +
        "</p></div></div>";
    if (t == null)
      return (
        '<article class="et-card et-plan-row">' +
        s +
        '<p class="eta-hint">No exam date set — add one to generate a revision plan.</p></article>'
      );
    if (t < 0)
      return (
        '<article class="et-card et-plan-row">' +
        s +
        '<p class="eta-hint">This date has passed' +
        (a.length
          ? " with " + a.length + " topic" + (a.length === 1 ? "" : "s") + " still pending"
          : "") +
        " — mark it completed or update the date.</p></article>"
      );
    if (!a.length) {
      var l = (e.topics || []).length
        ? "All logged topics are marked Completed — nice work. Revisit the exam's Details view if the syllabus grows."
        : "No syllabus topics logged yet — add them from the exam's Details view to get a day-wise plan here.";
      return (
        '<article class="et-card et-plan-row">' + s + '<p class="eta-hint">' + l + "</p></article>"
      );
    }
    var d = c.buildRevisionPlan(e),
      o = d.mode === "weeks" ? he(d) : ye(d);
    return (
      '<article class="et-card et-plan-row">' +
      s +
      '<p class="eta-hint">' +
      a.length +
      " topic" +
      (a.length === 1 ? "" : "s") +
      " pending, prioritized hardest & least-confident first.</p>" +
      o +
      "</article>"
    );
  }
  function Ee(e) {
    var t = c.filterAndSortExams(e.exams, { view: "upcoming", sort: "date-asc" });
    return (
      (t = c.sortExamsByRisk(t)),
      t.length
        ? '<div class="et-vtu-list">' +
          t.map(ke).join("") +
          `</div><p class="et-vtu-disclaimer">Plans within a week of the exam are day-by-day; further out they're grouped by week with the final 7 days set aside as a pure-revision sprint. Purely a suggestion based on topic difficulty and your self-rated confidence — adjust to fit your own pace.</p>`
        : '<div class="et-card et-empty"><strong>No upcoming exams</strong>Add an upcoming exam with syllabus topics to get a day-wise revision plan.</div>'
    );
  }
  function xe(e) {
    var t = e || {};
    return (
      '<div class="et-modal-backdrop" data-form-backdrop><div class="et-modal" role="dialog" aria-modal="true" aria-labelledby="et-form-title"><div class="et-modal-head"><h2 id="et-form-title">' +
      (t.id ? "Edit Exam" : "Add Exam") +
      '</h2><button class="et-icon-btn" type="button" data-close aria-label="Close">✕</button></div><div class="et-modal-body"><form data-exam-form><input type="hidden" name="id" value="' +
      i(t.id || "") +
      '"><div class="et-form-grid"><div class="et-field"><label class="et-label" for="ef-name">Exam name <span class="et-required">*</span></label><input class="et-input" id="ef-name" name="examName" required value="' +
      i(t.examName) +
      '"></div><div class="et-field"><label class="et-label" for="ef-subject">Subject</label><input class="et-input" id="ef-subject" name="subjectName" value="' +
      i(t.subjectName) +
      '"></div><div class="et-field"><label class="et-label" for="ef-code">Subject code</label><input class="et-input" id="ef-code" name="subjectCode" value="' +
      i(t.subjectCode) +
      '"></div><div class="et-field"><label class="et-label" for="ef-type">Exam type</label><select class="et-select" id="ef-type" name="examType">' +
      w(F, t.examType || "Other") +
      '</select></div><div class="et-field"><label class="et-label" for="ef-date">Exam date <span class="et-required">*</span></label><input class="et-input" id="ef-date" type="date" name="examDate" required value="' +
      i(t.examDate) +
      '"></div><div class="et-field"><label class="et-label" for="ef-time">Exam time</label><input class="et-input" id="ef-time" type="time" name="examTime" value="' +
      i(t.examTime) +
      '"></div><div class="et-field"><label class="et-label" for="ef-priority">Priority</label><select class="et-select" id="ef-priority" name="priority">' +
      w(B, t.priority || "Medium") +
      '</select></div><div class="et-field"><label class="et-label" for="ef-target">Target %</label><input class="et-input" id="ef-target" type="number" min="0" max="100" name="targetPercentage" value="' +
      (t.targetPercentage != null ? t.targetPercentage : "") +
      '"></div><div class="et-field"><label class="et-label" for="ef-venue">Venue</label><input class="et-input" id="ef-venue" name="venue" value="' +
      i(t.venue) +
      '"></div><div class="et-field"><label class="et-label" for="ef-link">Syllabus link</label><input class="et-input" id="ef-link" type="url" name="syllabusLink" value="' +
      i(t.syllabusLink) +
      '"></div><div class="et-field" data-span="2"><label class="et-label" for="ef-notes">Notes</label><textarea class="et-textarea" id="ef-notes" name="notes">' +
      i(t.notes) +
      '</textarea></div></div><div class="et-modal-actions"><button class="et-btn" type="button" data-close>Cancel</button><button class="et-btn et-btn-primary" type="submit">Save exam</button></div></form></div></div></div>'
    );
  }
  function Se(e, t) {
    var a = "";
    if (t.pyqAttempted != null && t.pyqAttempted > 0) {
      var n =
        t.pyqCorrect != null && t.pyqAttempted > 0
          ? Math.round((t.pyqCorrect / t.pyqAttempted) * 100) + "% accuracy"
          : "";
      a = " · PYQ " + t.pyqSolved + "/" + t.pyqAttempted + (n ? " · " + n : "");
    } else t.pyqAttempted != null && (a = " · PYQ logged, none attempted yet");
    return (
      '<div class="et-topic" data-topic-id="' +
      t.id +
      '"><div class="et-topic-head"><div><div class="et-topic-title">' +
      i(t.title) +
      (t.pyqImportant
        ? ' <span class="et-badge" data-risk="Critical" title="Flagged as important / repeated in past papers">PYQ ★</span>'
        : "") +
      '</div><div class="et-topic-meta">' +
      i(t.unitChapter || "—") +
      i(a) +
      '</div></div><button class="et-icon-btn" type="button" data-delete-topic="' +
      t.id +
      '" aria-label="Delete topic">✕</button></div><div class="et-topic-actions"><select class="et-select" data-topic-status="' +
      t.id +
      '" aria-label="Status for ' +
      i(t.title) +
      '">' +
      w(G, t.status) +
      '</select><select class="et-select" data-topic-difficulty="' +
      t.id +
      '" aria-label="Difficulty for ' +
      i(t.title) +
      '">' +
      w(Q, t.difficulty) +
      '</select><span class="et-confidence" data-topic-confidence="' +
      t.id +
      '">' +
      [1, 2, 3, 4, 5]
        .map(function (s) {
          return (
            '<button type="button" data-star="' +
            s +
            '" data-active="' +
            (s <= t.confidence) +
            '" aria-label="Confidence ' +
            s +
            " for " +
            i(t.title) +
            '">★</button>'
          );
        })
        .join("") +
      '</span><button class="et-btn et-btn-ghost" type="button" data-pyq-toggle="' +
      t.id +
      '" aria-expanded="false">PYQ</button></div><div class="et-topic-pyq" data-pyq-fields="' +
      t.id +
      '" hidden><label class="et-pyq-field"><span>Attempted</span><input class="et-input" type="number" min="0" data-pyq-field="pyqAttempted" data-topic-id="' +
      t.id +
      '" value="' +
      (t.pyqAttempted != null ? i(t.pyqAttempted) : "") +
      '" inputmode="numeric"></label><label class="et-pyq-field"><span>Solved</span><input class="et-input" type="number" min="0" data-pyq-field="pyqSolved" data-topic-id="' +
      t.id +
      '" value="' +
      (t.pyqSolved != null ? i(t.pyqSolved) : "") +
      '" inputmode="numeric"></label><label class="et-pyq-field"><span>Correct</span><input class="et-input" type="number" min="0" data-pyq-field="pyqCorrect" data-topic-id="' +
      t.id +
      '" value="' +
      (t.pyqCorrect != null ? i(t.pyqCorrect) : "") +
      '" inputmode="numeric"></label><label class="et-pyq-important"><input type="checkbox" data-pyq-field="pyqImportant" data-topic-id="' +
      t.id +
      '"' +
      (t.pyqImportant ? " checked" : "") +
      '> Important / repeated</label><span class="et-pyq-last">' +
      (t.lastPracticedAt ? "Last practiced " + i(h(t.lastPracticedAt)) : "No practice logged yet") +
      "</span></div></div>"
    );
  }
  function we(e) {
    var t = c.graceMarksProjection(e),
      a =
        '<label class="et-vtu-field" style="margin-top:.75rem;"><span>SEE marks obtained (out of ' +
        (e.seeMax || 100) +
        ')</span><input class="et-input" type="number" min="0" data-vtu="seeObtained" data-exam-id="' +
        e.id +
        '"' +
        (e.seeObtained != null ? ' value="' + i(e.seeObtained) + '"' : "") +
        ' placeholder="e.g. 38"></label>';
    if (!t)
      return (
        `<div class="et-detail-section" style="margin-top:.85rem;"><h4 class="eta-chart-title">Grace Marks Check</h4><p class="eta-hint">Enter your SEE marks to check VTU grace-marks (GMR) eligibility if you're borderline.</p>` +
        a +
        "</div>"
      );
    var n;
    return (
      t.passed
        ? (n =
            '<span class="et-badge" data-vtu-status="ok">Cleared without grace — ' +
            t.seePercent +
            "% in SEE" +
            (t.aggregatePercent != null ? " · " + t.aggregatePercent + "% aggregate" : "") +
            "</span>")
        : t.feasibleWithGrace
          ? (n =
              '<span class="et-badge" data-vtu-status="warning">Needs ' +
              t.graceNeeded +
              " grace mark" +
              (t.graceNeeded === 1 ? "" : "s") +
              " (within the " +
              t.graceMax +
              "-mark / 2% cap) to pass</span>")
          : (n =
              '<span class="et-badge" data-vtu-status="danger">Short by ' +
              t.graceNeeded +
              " mark" +
              (t.graceNeeded === 1 ? "" : "s") +
              " — beyond the " +
              t.graceMax +
              "-mark grace cap, likely a backlog</span>"),
      '<div class="et-detail-section" style="margin-top:.85rem;"><h4 class="eta-chart-title">Grace Marks Check</h4><div class="et-badges">' +
        n +
        "</div>" +
        a +
        (t.cieObtained == null
          ? '<p class="eta-hint">Add CIE Obtained marks (VTU Pass Calc tab) too, for a full aggregate check instead of just the SEE-alone floor.</p>'
          : "") +
        `<p class="eta-hint">VTU's GMR rule allows grace marks up to 2% of max SEE marks per subject (in effect since 1 Oct 2024), applied only if it lets you pass — double-check your scheme's exact annexure if you're right on the edge.</p></div>`
    );
  }
  function Pe(e) {
    var t = c.calculateSyllabusCoverage(e);
    return t.total
      ? '<div class="et-coverage" role="group" aria-label="Syllabus coverage summary"><div class="et-coverage-pct"><strong>' +
          t.coveragePct +
          '%</strong><span>covered</span></div><div class="et-coverage-counts"><span>' +
          t.completed +
          " completed</span><span>" +
          t.inProgress +
          " in progress</span><span>" +
          t.revision +
          " in revision</span><span>" +
          t.weak +
          " weak</span><span>" +
          t.unstarted +
          " unstarted</span></div>" +
          (t.highImpact.length
            ? '<div class="et-coverage-impact"><span class="et-coverage-impact-label">Highest-impact remaining:</span>' +
              t.highImpact
                .slice(0, 3)
                .map(function (a) {
                  return (
                    '<span class="et-plan-tag" data-difficulty="' +
                    i(a.difficulty) +
                    '">' +
                    i(a.title) +
                    " · " +
                    i(a.level) +
                    "</span>"
                  );
                })
                .join("") +
              "</div>"
            : '<div class="et-coverage-impact"><span class="et-coverage-impact-label">Nothing pending — syllabus fully worked through.</span></div>') +
          "</div>"
      : "";
  }
  function Ae(e) {
    var t = c.calculatePyqReadiness(e);
    if (!t.hasData)
      return '<p class="eta-hint">Log PYQ practice on your topics below to see question readiness.</p>';
    var a = [
        "PYQ readiness: <strong>" + t.readiness + "%</strong>",
        t.attempted + " attempted",
        t.solved + " solved",
        t.accuracy != null ? t.accuracy + "% accuracy" : null
      ].filter(Boolean),
      n = '<p class="eta-hint">' + a.join(" · ") + "</p>";
    return (
      t.neglected.length &&
        (n +=
          '<p class="eta-hint">No PYQs logged for: ' +
          i(t.neglected.slice(0, 4).join(", ")) +
          (t.neglected.length > 4 ? " +" + (t.neglected.length - 4) + " more" : "") +
          ".</p>"),
      t.stale &&
        (n +=
          '<p class="eta-hint">Last PYQ practice was ' +
          i(h(t.lastPracticedAt)) +
          " — a refresher set would help.</p>"),
      n
    );
  }
  function De(e, t) {
    var a = c.calculateTargetRisk(e, t.exams);
    return a.hasTarget
      ? '<div class="et-detail-section" style="margin-top:.85rem;"><h4 class="eta-chart-title">Target Simulator</h4><div class="et-badges"><span class="et-badge" data-risk="' +
          i(a.status === "On Track" ? "Safe" : a.status === "At Risk" ? "Medium" : "Critical") +
          '">' +
          i(a.status) +
          '</span><span class="et-badge">Target ' +
          a.target +
          '%</span><span class="et-badge">Projected ' +
          a.projectedRange[0] +
          "–" +
          a.projectedRange[1] +
          '%</span></div><p class="eta-hint">' +
          i(a.requiredPerformance) +
          '</p><details class="et-assumptions"><summary>Assumptions behind these numbers</summary><ul>' +
          a.assumptions
            .map(function (n) {
              return "<li>" + i(n) + "</li>";
            })
            .join("") +
          "</ul></details></div>"
      : "";
  }
  function qe(e, t) {
    var a = c.examPreparation(e),
      n = e.topics || [],
      s = n.filter(function (d) {
        return d.status === "Completed";
      }).length,
      l = e.completed
        ? '<div class="et-detail-section"><h4 class="eta-chart-title">Result</h4><p class="et-panel-subtitle">' +
          (e.resultPercentage != null
            ? e.resultPercentage +
              "% · " +
              (e.grade || c.gradeFromPercentage(e.resultPercentage) || "")
            : "No result logged") +
          "</p>" +
          (e.resultPercentage != null && e.targetPercentage != null
            ? '<p class="eta-hint">' +
              (e.resultPercentage >= e.targetPercentage
                ? "Target met — target was " +
                  e.targetPercentage +
                  "% (" +
                  (e.resultPercentage - e.targetPercentage) +
                  "% above)."
                : "Missed target by " +
                  (e.targetPercentage - e.resultPercentage) +
                  "% — target was " +
                  e.targetPercentage +
                  "%. The Learning Loop on the Today tab tracks these patterns.") +
              "</p>"
            : "") +
          '<button class="et-btn et-btn-ghost" type="button" data-reopen="' +
          e.id +
          '">Reopen exam</button></div>' +
          we(e)
        : '<div class="et-detail-section"><h4 class="eta-chart-title">Mark as completed</h4><form data-result-form data-exam-id="' +
          e.id +
          '"><div class="et-form-grid"><div class="et-field"><label class="et-label">Result %</label><input class="et-input" type="number" min="0" max="100" name="resultPercentage"></div><div class="et-field"><label class="et-label">Grade (optional)</label><input class="et-input" name="grade" placeholder="auto from %"></div><div class="et-field"><label class="et-label">Max marks</label><input class="et-input" type="number" name="maxMarks"></div><div class="et-field"><label class="et-label">Obtained marks</label><input class="et-input" type="number" name="obtainedMarks"></div><div class="et-field" data-span="2"><label class="et-label">SEE marks obtained (optional)</label><input class="et-input" type="number" min="0" name="seeObtained" placeholder="e.g. 38 — enables the Grace Marks Check below"></div></div><div class="et-modal-actions"><button class="et-btn et-btn-primary" type="submit">Mark completed</button></div></form></div>';
    return (
      '<div class="et-modal-backdrop" data-detail-backdrop><div class="et-modal" role="dialog" aria-modal="true" aria-labelledby="et-detail-title"><div class="et-modal-head"><h2 id="et-detail-title">' +
      i(e.examName) +
      '</h2><button class="et-icon-btn" type="button" data-close aria-label="Close">✕</button></div><div class="et-modal-body"><div class="et-detail-grid"><div class="et-detail-section"><h4 class="eta-chart-title">Syllabus topics (' +
      s +
      "/" +
      n.length +
      " completed · " +
      a +
      "% ready)</h4>" +
      Pe(e) +
      Ae(e) +
      '<form class="et-topic-toolbar" data-topic-form data-exam-id="' +
      e.id +
      '"><input class="et-input" name="title" placeholder="Topic title" required><input class="et-input" name="unitChapter" placeholder="Unit / chapter"><button class="et-btn et-btn-primary" type="submit">Add</button></form><div class="et-topic-list">' +
      (n.length
        ? n
            .map(function (d) {
              return Se(e.id, d);
            })
            .join("")
        : '<p class="eta-hint">No topics logged yet — add the syllabus units above and track confidence as you revise.</p>') +
      "</div></div><div>" +
      l +
      (e.completed ? "" : De(e, t)) +
      '<div class="et-detail-section" style="margin-top:.85rem;"><h4 class="eta-chart-title">Details</h4><div class="et-meta"><div class="et-meta-item">Date<strong>' +
      h(e.examDate) +
      (e.examTime ? " · " + i(e.examTime) : "") +
      '</strong></div><div class="et-meta-item">Priority<strong>' +
      i(e.priority) +
      '</strong></div><div class="et-meta-item">Target<strong>' +
      (e.targetPercentage != null ? e.targetPercentage + "%" : "—") +
      '</strong></div><div class="et-meta-item">Venue<strong>' +
      i(e.venue || "—") +
      "</strong></div></div>" +
      (e.syllabusLink
        ? '<p class="eta-hint"><a href="' +
          i(e.syllabusLink) +
          '" target="_blank" rel="noopener">Syllabus link ↗</a></p>'
        : "") +
      (e.notes ? '<p class="eta-hint">' + i(e.notes) + "</p>" : "") +
      "</div></div></div></div></div></div>"
    );
  }
  function p(e) {
    if (e.root) {
      var t = v.load(),
        a = c.calculateSummary(t.exams),
        n = D ? D.cardHtml(c.dDayData(c.nearestExam(t.exams))) : "",
        s;
      e.tab === "today"
        ? (s = ce(t))
        : e.tab === "calendar"
          ? (s = pe(e, t))
          : e.tab === "subjects"
            ? (s = ve(t))
            : e.tab === "vtu"
              ? (s = fe(t))
              : e.tab === "planner"
                ? (s = Ee(t))
                : (s = ee(e, t.exams) + ue(e, t));
      var l = e.detailId
        ? t.exams.find(function (y) {
            return y.id === e.detailId;
          })
        : null;
      if (
        ((e.root.innerHTML =
          '<div class="et-app">' +
          J(a, t.exams) +
          n +
          Z(e.tab) +
          s +
          "</div>" +
          (e.form ? xe(e.editing) : "") +
          (l ? qe(l, t) : "") +
          '<div class="et-toast" role="status" aria-live="polite" data-show="' +
          (e.toast ? "true" : "false") +
          '" data-type="' +
          (e.toast ? e.toast.type : "info") +
          '">' +
          (e.toast ? i(e.toast.message) : "") +
          "</div>"),
        Te(e),
        e.expandedPyqTopicId)
      ) {
        var d = e.root.querySelector('[data-pyq-fields="' + e.expandedPyqTopicId + '"]');
        d && (d.hidden = !1);
        var o = e.root.querySelector('[data-pyq-toggle="' + e.expandedPyqTopicId + '"]');
        o && o.setAttribute("aria-expanded", "true");
      }
      if (
        (D && D.animate(e.root),
        (x = e),
        q &&
          t.exams.some(function (y) {
            return y.id === q;
          }))
      ) {
        var f = q;
        ((q = null), (e.detailId = f), p(e));
      }
    }
  }
  function Te(e) {
    var t = e.root;
    t.querySelectorAll("[data-tab]").forEach(function (r) {
      r.onclick = function () {
        ((e.tab = r.getAttribute("data-tab")), p(e));
      };
    });
    var a = t.querySelector("[data-add]");
    (a &&
      (a.onclick = function () {
        ((e.editing = null), (e.form = !0), p(e));
      }),
      t.querySelectorAll("[data-close]").forEach(function (r) {
        r.onclick = function () {
          ((e.form = !1),
            (e.editing = null),
            (e.detailId = null),
            (e.expandedPyqTopicId = null),
            p(e));
        };
      }),
      t.querySelectorAll("[data-form-backdrop],[data-detail-backdrop]").forEach(function (r) {
        r.onclick = function (m) {
          m.target === r &&
            ((e.form = !1),
            (e.editing = null),
            (e.detailId = null),
            (e.expandedPyqTopicId = null),
            p(e));
        };
      }));
    var n = t.querySelector("[data-query]");
    n &&
      (n.oninput = function () {
        ((e.query = n.value), p(e));
      });
    var s = t.querySelector("[data-subject]");
    s &&
      (s.onchange = function () {
        ((e.subject = s.value), p(e));
      });
    var l = t.querySelector("[data-exam-type]");
    l &&
      (l.onchange = function () {
        ((e.examType = l.value), p(e));
      });
    var d = t.querySelector("[data-priority]");
    d &&
      (d.onchange = function () {
        ((e.priority = d.value), p(e));
      });
    var o = t.querySelector("[data-sort]");
    o &&
      (o.onchange = function () {
        ((e.sort = o.value), p(e));
      });
    var f = t.querySelector("[data-from]");
    f &&
      (f.onchange = function () {
        ((e.from = f.value), p(e));
      });
    var y = t.querySelector("[data-to]");
    (y &&
      (y.onchange = function () {
        ((e.to = y.value), p(e));
      }),
      t.querySelectorAll("[data-pin]").forEach(function (r) {
        r.onclick = function () {
          (v.togglePin(r.getAttribute("data-pin")), p(e));
        };
      }),
      t.querySelectorAll("[data-edit]").forEach(function (r) {
        r.onclick = function () {
          ((e.editing = v.getExam(r.getAttribute("data-edit"))), (e.form = !0), p(e));
        };
      }),
      t.querySelectorAll("[data-delete]").forEach(function (r) {
        r.onclick = function () {
          var m = r.getAttribute("data-delete"),
            u = v.getExam(m);
          u &&
            confirm('Delete "' + u.examName + `"? This can't be undone.`) &&
            (v.deleteExam(m), C(e, "Exam deleted.", "info"));
        };
      }),
      t.querySelectorAll("[data-reopen]").forEach(function (r) {
        r.onclick = function () {
          (v.reopenExam(r.getAttribute("data-reopen")), C(e, "Exam reopened.", "info"));
        };
      }),
      t.querySelectorAll("[data-detail]").forEach(function (r) {
        r.onclick = function () {
          ((e.detailId = r.getAttribute("data-detail")), p(e));
        };
      }));
    var P = t.querySelector("[data-exam-form]");
    P &&
      (P.onsubmit = function (r) {
        r.preventDefault();
        var m = {};
        (new FormData(P).forEach(function (u, g) {
          m[g] = u;
        }),
          v.upsertExam(m),
          (e.form = !1),
          (e.editing = null),
          C(e, "Exam saved.", "success"));
      });
    var A = t.querySelector("[data-topic-form]");
    (A &&
      (A.onsubmit = function (r) {
        r.preventDefault();
        var m = A.getAttribute("data-exam-id"),
          u = {};
        (new FormData(A).forEach(function (g, b) {
          u[b] = g;
        }),
          !(!u.title || !u.title.trim()) && (v.upsertTopic(m, u), p(e)));
      }),
      t.querySelectorAll("[data-delete-topic]").forEach(function (r) {
        r.onclick = function () {
          (v.deleteTopic(e.detailId, r.getAttribute("data-delete-topic")), p(e));
        };
      }),
      t.querySelectorAll("[data-topic-status]").forEach(function (r) {
        r.onchange = function () {
          var m = r.getAttribute("data-topic-status"),
            u = v.getExam(e.detailId),
            g =
              u &&
              u.topics.find(function (b) {
                return b.id === m;
              });
          g && (v.upsertTopic(e.detailId, Object.assign({}, g, { status: r.value })), p(e));
        };
      }),
      t.querySelectorAll("[data-topic-difficulty]").forEach(function (r) {
        r.onchange = function () {
          var m = r.getAttribute("data-topic-difficulty"),
            u = v.getExam(e.detailId),
            g =
              u &&
              u.topics.find(function (b) {
                return b.id === m;
              });
          g && (v.upsertTopic(e.detailId, Object.assign({}, g, { difficulty: r.value })), p(e));
        };
      }),
      t.querySelectorAll("[data-topic-confidence]").forEach(function (r) {
        r.querySelectorAll("[data-star]").forEach(function (m) {
          m.onclick = function () {
            var u = r.getAttribute("data-topic-confidence"),
              g = v.getExam(e.detailId),
              b =
                g &&
                g.topics.find(function (R) {
                  return R.id === u;
                });
            if (b) {
              var k = Number(m.getAttribute("data-star")),
                U = b.confidence === k ? k - 1 : k;
              (v.upsertTopic(e.detailId, Object.assign({}, b, { confidence: U })), p(e));
            }
          };
        });
      }));
    var S = t.querySelector("[data-result-form]");
    (S &&
      (S.onsubmit = function (r) {
        r.preventDefault();
        var m = S.getAttribute("data-exam-id"),
          u = {};
        (new FormData(S).forEach(function (g, b) {
          u[b] = g;
        }),
          u.resultPercentage !== "" &&
            !u.grade &&
            (u.grade = c.gradeFromPercentage(Number(u.resultPercentage))),
          v.markCompleted(m, u),
          C(e, "Marked as completed.", "success"));
      }),
      t.querySelectorAll('[data-detail][data-open-result="1"]').forEach(function (r) {
        r.onclick = function () {
          ((e.detailId = r.getAttribute("data-detail")), p(e));
        };
      }),
      t.querySelectorAll("[data-vtu]").forEach(function (r) {
        r.onchange = function () {
          var m = r.getAttribute("data-vtu"),
            u = r.getAttribute("data-exam-id"),
            g = {};
          ((g[m] = r.value), v.updatePassCalc(u, g), p(e));
        };
      }));
    var E = t.querySelector("[data-study-hours]");
    (E &&
      (E.onchange = function () {
        var r = Number(E.value);
        (v.updateSettings({ dailyStudyHours: E.value === "" || isNaN(r) || r <= 0 ? null : r }),
          C(
            e,
            E.value === "" || r <= 0 || isNaN(r)
              ? "Study hours cleared."
              : "Daily study hours set to " + r + "h.",
            "success"
          ));
      }),
      t.querySelectorAll("[data-plan-block]").forEach(function (r) {
        r.onchange = function () {
          var m = r.getAttribute("data-plan-block"),
            u = new Date().toISOString().slice(0, 10);
          (v.markPlanBlockDone(m, r.checked, u), p(e));
        };
      }),
      t.querySelectorAll("[data-pyq-toggle]").forEach(function (r) {
        r.onclick = function () {
          var m = r.getAttribute("data-pyq-toggle"),
            u = t.querySelector('[data-pyq-fields="' + m + '"]');
          if (u) {
            var g = u.hidden;
            if (
              ((u.hidden = !g),
              r.setAttribute("aria-expanded", g ? "true" : "false"),
              (e.expandedPyqTopicId = g ? m : null),
              g)
            ) {
              var b = u.querySelector("input[data-pyq-field]");
              b && b.focus();
            }
          }
        };
      }),
      t.querySelectorAll("[data-pyq-field]").forEach(function (r) {
        r.onchange = function () {
          var m = r.getAttribute("data-topic-id"),
            u = r.getAttribute("data-pyq-field"),
            g = v.getExam(e.detailId),
            b =
              g &&
              g.topics.find(function (Ce) {
                return Ce.id === m;
              });
          if (b) {
            var k = {};
            if (u === "pyqImportant") k.pyqImportant = r.checked;
            else {
              var U = r.value;
              if (U === "") k[u] = null;
              else {
                var R = Number(U);
                isNaN(R) || R < 0
                  ? (k[u] = null)
                  : ((k[u] = Math.round(R)),
                    (k.lastPracticedAt = new Date().toISOString().slice(0, 10)));
              }
            }
            (v.upsertTopic(e.detailId, Object.assign({}, b, k)), p(e));
          }
        };
      }));
    var j = t.querySelector("[data-cal-prev]");
    j &&
      (j.onclick = function () {
        ((e.calendarCursor = new Date(
          e.calendarCursor.getFullYear(),
          e.calendarCursor.getMonth() - 1,
          1
        )),
          p(e));
      });
    var N = t.querySelector("[data-cal-next]");
    N &&
      (N.onclick = function () {
        ((e.calendarCursor = new Date(
          e.calendarCursor.getFullYear(),
          e.calendarCursor.getMonth() + 1,
          1
        )),
          p(e));
      });
    var _ = t.querySelector("[data-cal-today]");
    (_ &&
      (_.onclick = function () {
        var r = new Date();
        (r.setDate(1), (e.calendarCursor = r), p(e));
      }),
      t.querySelectorAll("[data-calendar-event]").forEach(function (r) {
        r.onclick = function (m) {
          (m.stopPropagation(), (e.detailId = r.getAttribute("data-calendar-event")), p(e));
        };
      }));
  }
  function je(e) {
    if (!(!e || H.has(e))) {
      var t = document.createElement("div");
      t.className = "exam-tracker-root et-host";
      var a = document.createElement("div");
      ((a.className = "et-root"), t.appendChild(a), e.appendChild(t));
      var n = $(e);
      n.root = a;
      var s = function () {
        p(n);
      };
      (window.addEventListener(v.EVENT_NAME, s), window.addEventListener("storage", s));
      var l = D
        ? D.scheduleDailyRefresh(function () {
            p(n);
          })
        : null;
      (H.set(e, { host: t, state: n, onExternalUpdate: s, disposeDailyRefresh: l }), p(n));
    }
  }
  function Ne(e) {
    var t = e && H.get(e);
    t &&
      (window.removeEventListener(v.EVENT_NAME, t.onExternalUpdate),
      window.removeEventListener("storage", t.onExternalUpdate),
      t.disposeDailyRefresh && t.disposeDailyRefresh(),
      clearTimeout(t.state.toastTimer),
      t.host.parentNode && t.host.parentNode.removeChild(t.host),
      x === t.state && (x = null),
      H.delete(e));
  }
  ((window.__mountExamTracker = je), (window.__unmountExamTracker = Ne));
  var L = new WeakMap();
  function W(e) {
    var t = v.load(),
      a = c.calculateSummary(t.exams),
      n = V(t.exams),
      s = n ? c.calculateExamRisk(n) : null;
    e.innerHTML =
      '<div class="exam-tracker-root"><div class="et-card et-dashboard-widget"><h3 class="et-panel-title">📋 Exam Tracker</h3><p class="et-panel-subtitle">' +
      (a.nextExam
        ? i(a.nextExam.examName) + " — " + T(a.nextExam.examDate)
        : "No upcoming exams logged.") +
      "</p>" +
      (n && s
        ? '<p class="et-panel-subtitle"><strong>Most at risk:</strong> ' +
          i(n.examName || "Untitled exam") +
          " — " +
          i(O(s)) +
          "</p>"
        : "") +
      '<div class="et-dashboard-grid"><div class="et-dashboard-stat"><strong>' +
      a.total +
      '</strong><span>Total</span></div><div class="et-dashboard-stat"><strong>' +
      a.upcoming +
      '</strong><span>Upcoming</span></div><div class="et-dashboard-stat"><strong>' +
      a.overdueCount +
      '</strong><span>Overdue</span></div><div class="et-dashboard-stat"><strong>' +
      (a.avgPreparation == null ? "—" : a.avgPreparation + "%") +
      '</strong><span>Avg. prep</span></div><div class="et-dashboard-stat"><strong>' +
      (a.nextExamDays == null ? "—" : a.nextExamDays + "d") +
      "</strong><span>Next exam</span></div></div></div></div>";
  }
  ((window.__mountExamTrackerDashboard = function (e) {
    if (!(!e || L.has(e))) {
      var t = function () {
        W(e);
      };
      (window.addEventListener(v.EVENT_NAME, t),
        window.addEventListener("storage", t),
        L.set(e, { onUpdate: t }),
        W(e));
    }
  }),
    (window.__unmountExamTrackerDashboard = function (e) {
      var t = e && L.get(e);
      t &&
        (window.removeEventListener(v.EVENT_NAME, t.onUpdate),
        window.removeEventListener("storage", t.onUpdate),
        (e.innerHTML = ""),
        L.delete(e));
    }),
    (window.__ARISE_EXAM_TRACKER_API__ = {
      getStore: function () {
        return v.load();
      },
      navigate: function (e) {
        if (((q = e), x && x.root && document.contains(x.root))) {
          var t = v.load();
          t.exams.some(function (s) {
            return s.id === e;
          }) && ((q = null), (x.detailId = e), p(x));
          return;
        }
        try {
          var a = Array.prototype.slice.call(document.querySelectorAll("button")),
            n = a.filter(function (s) {
              var l = (s.getAttribute("title") || s.getAttribute("aria-label") || "").trim(),
                d = (s.textContent || "").replace(/\s+/g, " ").trim();
              return (
                l === "Exam Tracker" || d === "Exam Tracker" || d.indexOf("Exam Tracker") !== -1
              );
            })[0];
          n && n.click();
        } catch {}
      }
    }));
})();
