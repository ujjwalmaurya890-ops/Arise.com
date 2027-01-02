(function () {
  "use strict";
  if (window.__ARISE_PLACEMENT_TRACKER_V2__) return;
  window.__ARISE_PLACEMENT_TRACKER_V2__ = !0;
  var b = window.ArisePlacementStorage,
    g = window.ArisePlacementCalculations,
    v = null,
    u = b.load(),
    c = {
      query: "",
      editing: null,
      form: !1,
      view: "list",
      iSort: "latest",
      iFilters: { payment: null, workMode: null, status: null },
      filesOpenId: null,
      selected: {},
      starExpanded: null,
      roundExpanded: null,
      companyView: null
    },
    P = [
      ["overview", "Overview"],
      ["applications", "Applications"],
      ["tier3", "🎓 Tier-3 Reality"],
      ["offers", "Offers"],
      ["internships", "Internships"],
      ["upsolve", "Contest Upsolve"],
      ["contests", "Contests"],
      ["patterns", "Code Patterns"],
      ["bugs", "Bug Journal"],
      ["interviews", "Interview Prep"],
      ["sprints", "Project Sprints"],
      ["mocks", "Mock Interviews"],
      ["starStories", "STAR Stories"],
      ["rounds", "Round Log"]
    ],
    w = {
      applications: {
        entity: "applications",
        title: "Application Pipeline",
        name: "company",
        subtitle: "role",
        fields: [
          ["company", "Company", "text"],
          ["role", "Job role", "text"],
          ["logoUrl", "Company logo URL", "url"],
          ["employmentType", "Type", "select", "Internship|Full-time"],
          ["location", "Location", "text"],
          ["workMode", "Work mode", "select", "Remote|Hybrid|On-site"],
          [
            "source",
            "Source",
            "select",
            "Company Website|LinkedIn|Referral|College Placement Cell|Job Portal|Email|Other"
          ],
          [
            "driveType",
            "Drive type",
            "select",
            "On-Campus|Off-Campus|Pool Campus (Multiple Colleges)|Walk-in"
          ],
          ["minCgpaEligibility", "Min CGPA required to apply (if known)", "number"],
          [
            "backlogPolicy",
            "Backlog policy (if known)",
            "select",
            "Not specified|No active backlogs allowed|Backlogs allowed"
          ],
          [
            "nocRequired",
            "Off-campus NOC from college",
            "select",
            "Not Applicable|Required|Not Required"
          ],
          ["nocStatus", "NOC status", "select", "Not Requested|Requested|Granted|Denied"],
          [
            "status",
            "Status",
            "select",
            "Interested|Preparing|Applied|Online Assessment|Technical Interview|HR Interview|Final Round|Offer|Rejected|Withdrawn"
          ],
          ["priority", "Priority", "select", "Low|Medium|High|Critical"],
          ["dateApplied", "Date applied", "date"],
          ["deadline", "Deadline", "date"],
          ["nextAction", "Next action", "text"],
          ["nextActionDate", "Next action date", "date"],
          ["interviewDate", "Interview date", "date"],
          [
            "reminderBefore",
            "Interview reminder",
            "select",
            "None|Same day|1 day before|2 days before"
          ],
          ["interviewMode", "Interview mode", "select", "Online|Offline"],
          ["officeLocation", "Office location (if offline)", "text"],
          ["recruiterName", "Recruiter name", "text"],
          ["recruiterEmail", "Recruiter email", "email"],
          ["recruiterContact", "Recruiter phone / contact", "text"],
          ["feedbackRating", "Interview feedback rating (1-5)", "select", "1|2|3|4|5"],
          ["salary", "Salary / stipend", "text"],
          ["ctcOffered", "Offer package — CTC (LPA)", "number"],
          ["offerLetterUrl", "Offer letter URL", "url"],
          ["postingUrl", "Posting URL", "url"],
          ["notes", "Notes", "textarea"]
        ]
      },
      offers: {
        entity: "offers",
        title: "Offer Comparison",
        name: "company",
        subtitle: "role",
        fields: [
          ["company", "Company", "text"],
          ["role", "Job role", "text"],
          ["ctcBase", "Base CTC (LPA)", "number"],
          ["ctcBonus", "Bonus / Variable (LPA)", "number"],
          ["ctcStocks", "Stocks / ESOPs (LPA)", "number"],
          ["location", "Location", "text"],
          ["workMode", "Work mode", "select", "Remote|Hybrid|On-site"],
          ["joiningDate", "Joining date", "date"],
          ["decisionDeadline", "Decision deadline", "date"],
          ["bondPeriod", "Service bond period (if any)", "text"],
          ["bondPenalty", "Bond penalty for early exit (INR)", "number"],
          ["offerStatus", "Status", "select", "Pending|Negotiating|Accepted|Declined|Expired"],
          ["growthRating", "Growth potential (1-5)", "select", "1|2|3|4|5"],
          ["brandRating", "Brand / reputation (1-5)", "select", "1|2|3|4|5"],
          ["notes", "Notes", "textarea"]
        ]
      },
      internships: {
        entity: "internships",
        title: "Internship Timeline",
        name: "company",
        subtitle: "role",
        fields: [
          ["company", "Company", "text"],
          ["role", "Role / Position", "text"],
          ["paymentType", "Payment", "select", "Paid|Unpaid|Stipend-based"],
          ["stipend", "Stipend (INR/month)", "number"],
          ["workMode", "Work mode", "select", "Remote|Hybrid|On-site"],
          ["status", "Status", "select", "Upcoming|Current|Completed"],
          ["startDate", "Start date", "date"],
          ["endDate", "End date", "date"],
          ["location", "Location", "text"],
          ["mentor", "Mentor / Manager", "text"],
          ["skills", "Skills used", "text"],
          ["offerUrl", "Offer letter / certificate URL", "url"],
          ["responsibilities", "Responsibilities", "textarea"],
          ["notes", "Notes", "textarea"]
        ]
      },
      upsolve: {
        entity: "upsolves",
        title: "Contest Upsolve Tracker",
        name: "problemTitle",
        subtitle: "contestName",
        fields: [
          ["contestName", "Contest name", "text"],
          ["platform", "Platform", "text"],
          ["contestDate", "Contest date", "date"],
          ["problemTitle", "Problem title", "text"],
          ["problemUrl", "Problem URL", "url"],
          ["difficulty", "Difficulty", "text"],
          ["tags", "Tags", "text"],
          ["status", "Upsolve status", "select", "Pending|Attempting|Solved|Revisit Required"],
          ["attempts", "Attempts", "number"],
          [
            "mistakeType",
            "Mistake type",
            "select",
            "Problem misunderstood|Wrong algorithm|Time complexity issue|Edge case missed|Implementation bug|Overflow|Syntax issue|Excessive time taken|Editorial dependency|Could not derive solution|Custom"
          ],
          ["correctApproach", "Correct approach", "textarea"],
          ["timeComplexity", "Time complexity", "text"],
          ["spaceComplexity", "Space complexity", "text"],
          ["nextRetryDate", "Next retry date", "date"],
          ["notes", "Notes", "textarea"]
        ]
      },
      contests: {
        entity: "contests",
        title: "Contest Tracker",
        name: "name",
        subtitle: "platform",
        fields: [
          ["name", "Contest name", "text"],
          [
            "platform",
            "Platform",
            "select",
            "Codeforces|LeetCode|AtCoder|HackerRank|HackerEarth|CodeChef|Google Kick Start|Google Hash Code|ICPC|Snackdown|Div.1|Div.2|Div.3|Virtual|Other"
          ],
          ["contestDate", "Contest date", "date"],
          ["contestType", "Contest type", "select", "Individual|Team|Virtual|Practice"],
          [
            "status",
            "Status",
            "select",
            "Upcoming|Registered|Participated|Did Not Participate|Virtual Completed"
          ],
          ["rank", "Final rank", "number"],
          ["totalParticipants", "Total participants", "number"],
          ["problemsSolved", "Problems solved", "number"],
          ["totalProblems", "Total problems", "number"],
          ["ratingBefore", "Rating before", "number"],
          ["ratingAfter", "Rating after", "number"],
          ["ratingChange", "Rating change (+/−)", "number"],
          ["division", "Division / level", "text"],
          ["contestUrl", "Contest URL", "url"],
          [
            "performance",
            "Performance feeling",
            "select",
            "Terrible|Below average|Average|Good|Excellent"
          ],
          [
            "mistakeType",
            "Primary mistake",
            "select",
            "None|Wrong algorithm|Implementation bug|Time limit exceeded|Memory limit exceeded|Wrong answer|Runtime error|Time management|Misread problem|Did not attempt enough|Custom"
          ],
          ["upsolveCount", "Problems upsolved after", "number"],
          ["keyLearning", "Key takeaway / learning", "textarea"],
          ["notes", "Notes", "textarea"]
        ]
      },
      patterns: {
        entity: "patterns",
        title: "Code Pattern Vault",
        name: "name",
        subtitle: "category",
        fields: [
          ["name", "Pattern name", "text"],
          [
            "category",
            "Category",
            "select",
            "Arrays|Strings|Hashing|Two Pointers|Sliding Window|Binary Search|Prefix Sum|Recursion|Backtracking|Linked List|Stack|Queue|Trees|Graphs|BFS|DFS|Dynamic Programming|Greedy|Heap|Trie|Disjoint Set Union|Segment Tree|Fenwick Tree|Bit Manipulation|Number Theory|Custom"
          ],
          ["explanation", "Short explanation", "textarea"],
          ["whenToUse", "When to use", "textarea"],
          ["identify", "How to identify", "textarea"],
          ["approach", "Standard approach", "textarea"],
          ["codeTemplate", "Code template", "textarea"],
          ["language", "Preferred language", "text"],
          ["timeComplexity", "Time complexity", "text"],
          ["spaceComplexity", "Space complexity", "text"],
          ["confidence", "Confidence 1-5", "number"],
          ["mastery", "Mastery status", "select", "Learning|Practising|Mastered"],
          ["nextRevisionDate", "Next revision", "date"],
          ["tags", "Tags", "text"]
        ]
      },
      bugs: {
        entity: "bugs",
        title: "Bug & Error Journal",
        name: "title",
        subtitle: "technology",
        fields: [
          ["title", "Bug title", "text"],
          ["errorMessage", "Error message", "textarea"],
          [
            "sourceType",
            "Source type",
            "select",
            "Personal projects|Competitive Programming|DSA|Assignments|Coding assessments|Interviews|Deployment|APIs|Databases|UI development"
          ],
          ["project", "Linked project", "text"],
          ["technology", "Technology", "text"],
          ["language", "Language", "text"],
          ["severity", "Severity", "select", "Low|Medium|High|Critical"],
          ["status", "Status", "select", "Open|Investigating|Fixed|Verified|Reopened"],
          ["dateDiscovered", "Date discovered", "date"],
          ["dateFixed", "Date fixed", "date"],
          ["steps", "Steps to reproduce", "textarea"],
          ["rootCause", "Root cause", "textarea"],
          ["solution", "Final solution", "textarea"],
          ["prevention", "Prevention rule", "textarea"],
          ["timeSpent", "Time spent", "text"],
          ["tags", "Tags", "text"]
        ]
      },
      interviews: {
        entity: "interviewQuestions",
        title: "Interview Preparation Hub",
        name: "question",
        subtitle: "category",
        fields: [
          ["question", "Question", "textarea"],
          [
            "category",
            "Category",
            "select",
            "DSA|Operating Systems|DBMS|Computer Networks|OOP|SQL|System Design|JavaScript|React|Backend|Projects|Behavioural|HR Questions|Company-specific Questions|Custom"
          ],
          ["company", "Company", "text"],
          ["role", "Role", "text"],
          ["difficulty", "Difficulty", "select", "Easy|Medium|Hard"],
          [
            "questionType",
            "Question type",
            "select",
            "Technical|Behavioural|HR|Coding|Project|System Design"
          ],
          ["shortAnswer", "Short answer", "textarea"],
          ["detailedAnswer", "Detailed answer", "textarea"],
          ["confidence", "Confidence 1-5", "number"],
          ["status", "Status", "select", "Not Prepared|Learning|Practising|Interview Ready"],
          ["nextPracticeDate", "Next practice", "date"],
          ["attempts", "Attempts", "number"],
          ["weakPoints", "Weak points", "textarea"],
          ["tags", "Tags", "text"]
        ]
      },
      sprints: {
        entity: "sprintTasks",
        title: "Project Sprint Board",
        name: "title",
        subtitle: "project",
        fields: [
          ["title", "Task title", "text"],
          ["project", "Project", "text"],
          ["description", "Description", "textarea"],
          [
            "taskType",
            "Task type",
            "select",
            "Feature|Bug|Refactor|Testing|Documentation|Security|Performance|Deployment|Research"
          ],
          ["priority", "Priority", "select", "Low|Medium|High|Critical"],
          [
            "status",
            "Status",
            "select",
            "Backlog|Planned|In Progress|Blocked|Testing|Review|Completed"
          ],
          ["estimatedTime", "Estimated time", "text"],
          ["actualTime", "Actual time", "text"],
          ["startDate", "Start date", "date"],
          ["deadline", "Deadline", "date"],
          ["definitionDone", "Definition of done", "textarea"],
          ["blocker", "Blocker", "textarea"],
          ["githubIssue", "GitHub issue", "url"],
          ["commit", "Commit", "url"],
          ["pullRequest", "Pull request", "url"],
          ["notes", "Notes", "textarea"]
        ]
      },
      mocks: {
        entity: "mockInterviews",
        title: "Mock Interview Log",
        name: "interviewer",
        subtitle: "type",
        fields: [
          ["interviewer", "Interviewer / platform", "text"],
          [
            "type",
            "Mock type",
            "select",
            "Peer Mock|Platform Mock|Self Mock|College Mock|Mentor Mock"
          ],
          ["date", "Date", "date"],
          ["company", "Target company (if any)", "text"],
          ["role", "Target role", "text"],
          ["duration", "Duration (minutes)", "number"],
          [
            "rounds",
            "Rounds covered",
            "select",
            "DSA|System Design|Behavioural|HR|Mixed|Full Loop"
          ],
          ["performanceRating", "Performance rating (1-5)", "select", "1|2|3|4|5"],
          ["dsaScore", "DSA round score (0-100)", "number"],
          ["sdScore", "System design score (0-100)", "number"],
          ["behaviouralScore", "Behavioural score (0-100)", "number"],
          ["questionsAsked", "Questions / topics asked", "textarea"],
          ["strongPoints", "Strong points", "textarea"],
          ["weakPoints", "Weak points / gaps", "textarea"],
          ["feedback", "Interviewer feedback", "textarea"],
          ["actionItems", "Action items to fix before next mock", "textarea"],
          [
            "platform",
            "Platform",
            "select",
            "Pramp|Interviewing.io|LeetCode|Codeforces|Friend|College senior|Other"
          ],
          ["status", "Status", "select", "Scheduled|Completed|Cancelled"],
          ["notes", "Notes", "textarea"]
        ]
      },
      starStories: {
        entity: "starStories",
        title: "STAR Story Bank",
        name: "title",
        subtitle: "competency",
        fields: [
          ["title", "Story title (memorable short name)", "text"],
          [
            "competency",
            "Competency / theme",
            "select",
            "Leadership|Teamwork|Problem Solving|Conflict Resolution|Ownership|Initiative|Failure & Learning|Communication|Time Management|Innovation|Adaptability|Technical Excellence|Custom"
          ],
          ["company", "Company this story targets (optional)", "text"],
          ["situation", "Situation — what was the context?", "textarea"],
          ["task", "Task — what was your responsibility?", "textarea"],
          ["action", "Action — what did YOU specifically do?", "textarea"],
          ["result", "Result — measurable outcome?", "textarea"],
          ["keyMetric", "Headline metric (e.g. reduced latency by 40%)", "text"],
          ["duration", "Duration of the effort", "text"],
          ["skills", "Skills / technologies used", "text"],
          ["difficulty", "Difficulty", "select", "Easy|Medium|Hard|Very Hard"],
          ["confidence", "Confidence in delivery (1-5)", "select", "1|2|3|4|5"],
          ["status", "Status", "select", "Draft|Ready|Polished|Retired"],
          ["lastPracticed", "Last practiced date", "date"],
          ["notes", "Notes / variations for different companies", "textarea"]
        ]
      },
      rounds: {
        entity: "applicationRounds",
        title: "Interview Round Log",
        name: "company",
        subtitle: "roundType",
        fields: [
          ["company", "Company", "text"],
          ["role", "Role", "text"],
          ["applicationId", "Linked application ID (optional)", "text"],
          [
            "roundType",
            "Round type",
            "select",
            "Online Assessment|Coding Round|Technical Interview|System Design|Machine Coding|HR|Managerial|Group Discussion|Case Study|Assignment|Other"
          ],
          ["roundNumber", "Round number", "number"],
          ["date", "Date", "date"],
          ["duration", "Duration (minutes)", "number"],
          ["mode", "Mode", "select", "Online|Offline|Phone"],
          [
            "platform",
            "Platform / tool",
            "select",
            "HackerRank|HackerEarth|CodeSignal|Leetcode|Custom|Zoom|Google Meet|Teams|In-person|Other"
          ],
          ["interviewer", "Interviewer name (if known)", "text"],
          ["status", "Outcome", "select", "Pending|Cleared|Rejected|On Hold"],
          ["questionsAsked", "Questions / topics asked", "textarea"],
          ["yourAnswer", "Your approach / answer summary", "textarea"],
          ["feedback", "Feedback received", "textarea"],
          ["difficulty", "Difficulty", "select", "Easy|Medium|Hard|Very Hard"],
          ["performanceRating", "Self performance rating (1-5)", "select", "1|2|3|4|5"],
          ["mistakesMade", "Mistakes / what to fix", "textarea"],
          ["notes", "Notes", "textarea"]
        ]
      }
    },
    M = [
      ["massRecruiter", "Mass Recruiter"],
      ["service", "Service Company"],
      ["product", "Product Company"],
      ["dream", "Dream Company"]
    ];
  ((window.__mountPlacementTracker = function (t) {
    ((v = t), (u = b.load()), y());
  }),
    (window.__unmountPlacementTracker = function (t) {
      v === t && ((t.innerHTML = ""), (v = null));
    }),
    (window.__ARISE_PLACEMENT_API__ = {
      open: function (t, e) {
        (t && C(t),
          (c.editing = null),
          (c.form = !1),
          y(),
          e &&
            setTimeout(function () {
              var a = v && v.querySelector('[data-edit="' + CSS.escape(e) + '"]');
              a &&
                a.scrollIntoView({
                  behavior:
                    window.matchMedia &&
                    window.matchMedia("(prefers-reduced-motion: reduce)").matches
                      ? "auto"
                      : "smooth",
                  block: "center"
                });
            }, 50));
      },
      search: function () {
        var t = [];
        return (
          P.slice(1).forEach(function (e) {
            var a = w[e[0]];
            a &&
              (u[a.entity] || []).forEach(function (i) {
                t.push({
                  tab: e[0],
                  id: i.id,
                  title: i[a.name] || "Untitled",
                  preview: i[a.subtitle] || i.status || "",
                  text: JSON.stringify(i)
                });
              });
          }),
          t
        );
      },
      getState: function () {
        return b.load();
      }
    }));
  function n(t) {
    return String(t ?? "").replace(/[&<>"']/g, function (e) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[e];
    });
  }
  function C(t) {
    ((u.settings.activeTab = t), b.save(u));
  }
  function j(t) {
    for (var e = 0, a = 0; a < t.length; a++) e = (e * 31 + t.charCodeAt(a)) >>> 0;
    return e % 360;
  }
  function R(t) {
    var e = String(t || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    return e.length ? (e[0][0] + (e[1] ? e[1][0] : "")).toUpperCase() : "?";
  }
  function H(t) {
    var e = t.company || "Company",
      a = j(e);
    return (
      '<span class="ptx-a-logo ptx-a-logo-fallback" style="background:hsl(' +
      a +
      ",55%,32%);color:hsl(" +
      a +
      ',85%,88%)" aria-hidden="true">' +
      n(R(e)) +
      "</span>"
    );
  }
  function O(t) {
    return (g.STAGE_COLORS && g.STAGE_COLORS[t]) || "var(--text-tertiary)";
  }
  function D(t) {
    var e = O(t),
      a = (b.TERMINAL_APPLICATION_STATUSES || []).indexOf(t) >= 0;
    return (
      '<span class="ptx-badge ptx-a-stage-badge" style="border-color:' +
      e +
      ";color:" +
      e +
      ";background:color-mix(in srgb," +
      e +
      ' 16%,transparent)">' +
      (a ? "🔒 " : "") +
      n(t || "—") +
      "</span>"
    );
  }
  function N(t) {
    var e = Number(t) || 0;
    if (!e) return "";
    for (var a = "", i = 1; i <= 5; i++) a += i <= e ? "★" : "☆";
    return (
      '<span class="ptx-a-rating" title="Interview feedback rating: ' +
      e +
      '/5" aria-label="Feedback rating ' +
      e +
      ' out of 5">' +
      a +
      "</span>"
    );
  }
  function B(t) {
    if (!g.interviewReminderDue(t)) return "";
    var e = g.daysUntil(t.interviewDate),
      a = e === 0 ? "today" : e === 1 ? "tomorrow" : "in " + e + " day(s)";
    return (
      '<div class="ptx-a-reminder" role="status">⏰ Interview ' +
      a +
      (t.interviewMode ? " · " + n(t.interviewMode) : "") +
      (t.interviewMode === "Offline" && t.officeLocation ? " · " + n(t.officeLocation) : "") +
      "</div>"
    );
  }
  function U(t, e, a) {
    var i = n(t.company || "Untitled"),
      s = e === t.id,
      p = [];
    (t.workMode && p.push('<span class="ptx-badge">' + n(t.workMode) + "</span>"),
      t.interviewMode && p.push('<span class="ptx-badge">🖥 ' + n(t.interviewMode) + "</span>"),
      t.priority && p.push('<span class="ptx-badge">' + n(t.priority) + "</span>"));
    var o = [];
    (t.interviewDate && o.push("🗓 Interview " + n(t.interviewDate)),
      t.officeLocation && o.push("📍 " + n(t.officeLocation)),
      t.recruiterName && o.push("🧑‍💼 " + n(t.recruiterName)),
      t.status === "Offer" && t.ctcOffered && o.push("💰 " + n(t.ctcOffered) + " LPA"));
    var l =
        (b.TERMINAL_APPLICATION_STATUSES || []).indexOf(t.status) >= 0 ||
        t.status === "Rejected" ||
        t.status === "Withdrawn",
      x = l ? null : g.daysInStage(t),
      d =
        x == null
          ? ""
          : '<span class="ptx-badge ptx-a-stage-age' +
            (x >= 10 ? " ptx-a-stage-stale" : "") +
            '" title="Days since this application last moved stage">⏳ ' +
            x +
            "d in stage</span>";
    return (
      '<article class="ptx-card ptx-a-card' +
      (a ? " ptx-a-card-selected" : "") +
      '"><div class="ptx-row"><div class="ptx-a-identity"><label class="ptx-a-select" title="Select for bulk action"><input type="checkbox" data-bulk-select="' +
      n(t.id) +
      '"' +
      (a ? " checked" : "") +
      "></label>" +
      H(t) +
      '<div><h4><button class="ptx-btn ptx-company-link" data-company-view="' +
      n(t.company || "") +
      '">' +
      i +
      '</button></h4><p class="ptx-muted">' +
      n(t.role || "—") +
      '</p></div></div><div class="ptx-actions">' +
      (t.offerLetterUrl
        ? '<a class="ptx-btn ptx-icon" href="' +
          n(t.offerLetterUrl) +
          '" target="_blank" rel="noopener noreferrer" aria-label="Open offer letter for ' +
          i +
          '" title="Offer letter">🔗</a>'
        : "") +
      '<button class="ptx-btn ptx-icon' +
      (s ? " ptx-chip-active" : "") +
      '" data-toggle-files="' +
      n(t.id) +
      '" data-tab="applications" aria-label="' +
      (s ? "Hide" : "Show") +
      " attachments for " +
      i +
      '" title="Attachments">📎</button><button class="ptx-btn ptx-icon" data-edit="' +
      n(t.id) +
      '" data-tab="applications" aria-label="Edit ' +
      i +
      '">✎</button><button class="ptx-btn ptx-icon ptx-danger" data-delete="' +
      n(t.id) +
      '" data-tab="applications" aria-label="Delete ' +
      i +
      '">×</button></div></div>' +
      B(t) +
      '<div class="ptx-meta">' +
      D(t.status) +
      d +
      p.join("") +
      "</div>" +
      (o.length ? '<p class="ptx-muted ptx-a-details">' + o.join(" · ") + "</p>" : "") +
      (t.feedbackRating ? '<div class="ptx-a-rating-row">' + N(t.feedbackRating) + "</div>" : "") +
      (s
        ? '<div class="ptx-i-attachments"><p class="ptx-muted" style="margin:.6rem 0 .4rem">Offer letters, interview docs &amp; other files for this application — stored locally in your browser.</p><div data-lf-owner="' +
          n(t.id) +
          '"></div></div>'
        : "") +
      "</article>"
    );
  }
  function _(t) {
    var e = [];
    return (
      t.forEach(function (a) {
        var i =
          Array.isArray(a.stageHistory) && a.stageHistory.length
            ? a.stageHistory
            : [
                {
                  status: a.status,
                  changedAt: a.updatedAt || a.createdAt,
                  feedbackRating: a.feedbackRating || null
                }
              ];
        i.forEach(function (s) {
          e.push({
            company: a.company || "Untitled",
            role: a.role || "",
            status: s.status || a.status,
            changedAt: s.changedAt || a.updatedAt,
            feedbackRating: s.feedbackRating
          });
        });
      }),
      e.sort(function (a, i) {
        return new Date(i.changedAt || 0) - new Date(a.changedAt || 0);
      }),
      (e = e.slice(0, 25)),
      e.length
        ? '<div class="ptx-i-timeline" role="list" aria-label="Application stage timeline">' +
          e
            .map(function (a, i) {
              var s = O(a.status),
                p = i === e.length - 1,
                o = a.changedAt ? n(String(a.changedAt).slice(0, 10)) : "—";
              return (
                '<div class="ptx-i-row" role="listitem"><div class="ptx-i-rail" aria-hidden="true"><div class="ptx-i-dot" style="background:' +
                s +
                ";border-color:" +
                s +
                '"></div>' +
                (p ? "" : '<div class="ptx-i-line"></div>') +
                '</div><div class="ptx-i-content"><div class="ptx-card ptx-a-timeline-item" style="border-left:3px solid ' +
                s +
                '"><div class="ptx-row"><div><strong>' +
                n(a.company) +
                "</strong>" +
                (a.role ? ' <span class="ptx-muted">· ' + n(a.role) + "</span>" : "") +
                '</div><span class="ptx-muted">' +
                o +
                '</span></div><div class="ptx-meta" style="margin-top:.3rem">' +
                D(a.status) +
                (a.feedbackRating ? N(a.feedbackRating) : "") +
                "</div></div></div></div>"
              );
            })
            .join("") +
          "</div>"
        : '<div class="ptx-empty">No stage history yet. Timeline fills in as applications move through stages.</div>'
    );
  }
  function q(t) {
    var e = g.applicationAnalytics(t),
      a = [
        ["Total Applications", e.total],
        ["OA Cleared", e.oaCleared],
        ["Interviews Cleared", e.interviewsCleared],
        ["Offers Received", e.offers],
        ["Success Rate", e.successRate + "%"]
      ];
    return (
      '<div class="ptx-card ptx-a-analytics"><h3>📊 Pipeline Analytics</h3><div class="ptx-grid">' +
      a
        .map(function (i) {
          return (
            '<div class="ptx-card ptx-stat"><strong>' +
            n(i[1]) +
            "</strong><span>" +
            n(i[0]) +
            "</span></div>"
          );
        })
        .join("") +
      "</div></div>"
    );
  }
  function F(t) {
    var e = t.length;
    return e
      ? '<div class="ptx-card ptx-bulk-bar"><span><strong>' +
          e +
          '</strong> selected</span><div class="ptx-actions"><button class="ptx-btn" data-bulk-action="withdraw">Mark Withdrawn</button><button class="ptx-btn" data-bulk-action="reject">Mark Rejected</button><button class="ptx-btn ptx-danger" data-bulk-action="delete">Delete</button><button class="ptx-btn" data-bulk-action="clear">Clear selection</button></div></div>'
      : '<div class="ptx-card ptx-bulk-bar ptx-bulk-bar-empty"><p class="ptx-muted">Tick applications above to bulk-update or delete them.</p></div>';
  }
  function G(t) {
    var e = g.stageFunnel(t).filter(function (i) {
      return i.count > 0;
    });
    if (!e.length)
      return '<div class="ptx-card ptx-funnel"><h3>⏱ Stage Duration Funnel</h3><div class="ptx-empty">Not enough stage-change history yet. This fills in as applications move through stages.</div></div>';
    var a =
      Math.max.apply(
        null,
        e.map(function (i) {
          return i.avgDays || 0;
        })
      ) || 1;
    return (
      '<div class="ptx-card ptx-funnel"><h3>⏱ Stage Duration Funnel</h3><p class="ptx-muted">Average days spent per pipeline hop, based on ' +
      e.reduce(function (i, s) {
        return i + s.count;
      }, 0) +
      ' recorded stage change(s).</p><div class="ptx-funnel-rows">' +
      e
        .map(function (i) {
          var s = Math.round(((i.avgDays || 0) / a) * 100);
          return (
            '<div class="ptx-funnel-row"><span class="ptx-funnel-label">' +
            n(i.from) +
            " → " +
            n(i.to) +
            '</span><div class="ptx-bar ptx-funnel-bar"><i style="width:' +
            Math.max(s, 4) +
            '%"></i></div><span class="ptx-funnel-value">' +
            i.avgDays +
            'd <span class="ptx-muted">(n=' +
            i.count +
            ")</span></span></div>"
          );
        })
        .join("") +
      "</div></div>"
    );
  }
  var W = ["Paid", "Unpaid", "Stipend-based"],
    V = ["Remote", "Hybrid", "On-site"],
    J = ["Upcoming", "Current", "Completed"],
    z = [
      ["latest", "Latest"],
      ["oldest", "Oldest"],
      ["stipend", "Highest Stipend"],
      ["duration", "Longest Duration"]
    ];
  function S(t) {
    var e = t.startDate ? new Date(t.startDate).getTime() : NaN;
    return isNaN(e) ? (t.createdAt && new Date(t.createdAt).getTime()) || 0 : e;
  }
  function E(t) {
    if (!t.startDate) return 0;
    var e = new Date(t.startDate);
    if (isNaN(e)) return 0;
    var a = t.endDate ? new Date(t.endDate) : new Date();
    isNaN(a) && (a = new Date());
    var i = Math.round((a - e) / 864e5);
    return i > 0 ? i : 0;
  }
  function Q(t, e) {
    var a = t.slice();
    return e === "oldest"
      ? a.sort(function (i, s) {
          return S(i) - S(s);
        })
      : e === "stipend"
        ? a.sort(function (i, s) {
            return (Number(s.stipend) || 0) - (Number(i.stipend) || 0);
          })
        : e === "duration"
          ? a.sort(function (i, s) {
              return E(s) - E(i);
            })
          : a.sort(function (i, s) {
              return S(s) - S(i);
            });
  }
  function Y(t) {
    return (
      '<select data-isort aria-label="Sort internships by">' +
      z
        .map(function (e) {
          return (
            '<option value="' +
            e[0] +
            '"' +
            (t === e[0] ? " selected" : "") +
            ">" +
            e[1] +
            "</option>"
          );
        })
        .join("") +
      "</select>"
    );
  }
  function T(t, e, a, i) {
    return (
      '<div class="ptx-chip-group"><span class="ptx-chip-group-label">' +
      n(t) +
      "</span>" +
      a
        .map(function (s) {
          return (
            '<button type="button" class="ptx-chip' +
            (i === s ? " ptx-chip-active" : "") +
            '" data-ifilter-group="' +
            e +
            '" data-ifilter-value="' +
            n(s) +
            '">' +
            n(s) +
            "</button>"
          );
        })
        .join("") +
      "</div>"
    );
  }
  function X(t) {
    return (
      '<div class="ptx-card ptx-filters-row">' +
      T("Payment", "payment", W, t.payment) +
      T("Work mode", "workMode", V, t.workMode) +
      T("Status", "status", J, t.status) +
      "</div>"
    );
  }
  function K(t) {
    var e = t.filter(function (o) {
        return o.status === "Current";
      }).length,
      a = t.filter(function (o) {
        return o.status === "Upcoming";
      }).length,
      i = t.filter(function (o) {
        return o.status === "Completed";
      }).length,
      s = t.filter(function (o) {
        return Number(o.stipend) > 0;
      }),
      p = s.length
        ? Math.round(
            s.reduce(function (o, l) {
              return o + Number(l.stipend);
            }, 0) / s.length
          )
        : 0;
    return { total: t.length, active: e, upcoming: a, completed: i, avgStipend: p };
  }
  function Z(t, e) {
    var a = t.status === "Current",
      i = t.workMode || "—",
      s = t.paymentType || "—",
      p = t.status || "—",
      o =
        (t.startDate ? n(t.startDate) : "—") +
        " – " +
        (a && !t.endDate ? "Present" : t.endDate ? n(t.endDate) : "—"),
      l = t.stipend ? "₹" + n(t.stipend) + "/mo" : s === "Unpaid" ? "Unpaid" : "",
      x = n(t.company || "this internship"),
      d = e === t.id,
      r = [];
    (t.location && r.push("<span>📍 " + n(t.location) + "</span>"),
      t.mentor && r.push("<span>🧑‍🏫 " + n(t.mentor) + "</span>"));
    var m = String(t.skills || "")
      .split(",")
      .map(function (f) {
        return f.trim();
      })
      .filter(Boolean);
    return (
      '<article class="ptx-card ptx-i-card' +
      (a ? " ptx-i-card-current" : "") +
      '"><div class="ptx-row"><div><h4><button class="ptx-btn ptx-company-link" data-company-view="' +
      n(t.company || "") +
      '">' +
      n(t.company || "Untitled") +
      "</button>" +
      (a
        ? ' <span class="ptx-badge ptx-i-current-badge"><span aria-hidden="true">●</span> Current</span>'
        : "") +
      '</h4><p class="ptx-muted">' +
      n(t.role || "—") +
      '</p><div class="ptx-meta"><span class="ptx-badge">' +
      n(i) +
      '</span><span class="ptx-badge">' +
      n(s) +
      '</span><span class="ptx-badge">' +
      n(p) +
      "</span>" +
      (l ? '<span class="ptx-badge">' + n(l) + "</span>" : "") +
      '</div><p class="ptx-muted" style="margin-top:.4rem">' +
      o +
      "</p>" +
      (r.length ? '<p class="ptx-muted ptx-i-details">' + r.join(" · ") + "</p>" : "") +
      (m.length
        ? '<div class="ptx-meta ptx-i-skills">' +
          m
            .map(function (f) {
              return '<span class="ptx-badge ptx-i-skill">' + n(f) + "</span>";
            })
            .join("") +
          "</div>"
        : "") +
      '</div><div class="ptx-actions">' +
      (t.offerUrl
        ? '<a class="ptx-btn ptx-icon" href="' +
          n(t.offerUrl) +
          '" target="_blank" rel="noopener noreferrer" aria-label="Open offer letter or certificate for ' +
          x +
          '" title="Offer letter / certificate">🔗</a>'
        : "") +
      '<button class="ptx-btn ptx-icon' +
      (d ? " ptx-chip-active" : "") +
      '" data-toggle-files="' +
      n(t.id) +
      '" data-tab="internships" aria-label="' +
      (d ? "Hide" : "Show") +
      " attachments for " +
      x +
      '" title="Attachments">📎</button><button class="ptx-btn ptx-icon" data-edit="' +
      n(t.id) +
      '" data-tab="internships" aria-label="Edit ' +
      x +
      '">✎</button><button class="ptx-btn ptx-icon ptx-danger" data-delete="' +
      n(t.id) +
      '" data-tab="internships" aria-label="Delete ' +
      x +
      '">×</button></div></div>' +
      (d
        ? '<div class="ptx-i-attachments"><p class="ptx-muted" style="margin:.6rem 0 .4rem">Offer letters, certificates &amp; other files for this internship — stored locally in your browser.</p><div data-lf-owner="' +
          n(t.id) +
          '"></div></div>'
        : "") +
      "</article>"
    );
  }
  function $(t, e) {
    return t.length
      ? '<div class="ptx-i-timeline" role="list" aria-label="Internship timeline">' +
          t
            .map(function (a, i) {
              var s = a.status === "Current",
                p = i === t.length - 1;
              return (
                '<div class="ptx-i-row" role="listitem"><div class="ptx-i-rail" aria-hidden="true"><div class="ptx-i-dot' +
                (s ? " ptx-i-dot-current" : "") +
                '"></div>' +
                (p ? "" : '<div class="ptx-i-line"></div>') +
                '</div><div class="ptx-i-content">' +
                Z(a, e) +
                "</div></div>"
              );
            })
            .join("") +
          "</div>"
      : '<div class="ptx-empty">No internships yet. Add one to start the timeline.</div>';
  }
  function A(t, e) {
    var a = Number(t) || 0;
    if (!a) return "";
    var i = a * 20;
    return (
      '<div class="ptx-mock-score-row"><span class="ptx-muted">' +
      n(e) +
      '</span><div class="ptx-bar ptx-mock-bar"><i style="width:' +
      i +
      '%"></i></div><strong>' +
      a +
      "/5</strong></div>"
    );
  }
  function tt(t) {
    var e = Number(t.performanceRating) || 0,
      a =
        e >= 4
          ? "var(--success)"
          : e === 3
            ? "var(--warning)"
            : e
              ? "var(--danger)"
              : "var(--text-tertiary)",
      i =
        t.status === "Completed"
          ? "var(--success)"
          : t.status === "Scheduled"
            ? "var(--info)"
            : "var(--text-tertiary)";
    return (
      '<article class="ptx-card ptx-mock-card"><div class="ptx-row"><div style="flex:1;min-width:0"><div style="display:flex;align-items:center;gap:.5rem;flex-wrap:wrap"><h4 style="margin:0">' +
      n(t.interviewer || "Untitled") +
      '</h4><span class="ptx-badge" style="border-color:' +
      i +
      ";color:" +
      i +
      ";background:color-mix(in srgb," +
      i +
      ' 14%,transparent)">' +
      n(t.status || "Completed") +
      "</span>" +
      (t.type ? '<span class="ptx-badge">' + n(t.type) + "</span>" : "") +
      (t.rounds ? '<span class="ptx-badge">' + n(t.rounds) + "</span>" : "") +
      "</div>" +
      (t.company || t.role
        ? '<p class="ptx-muted" style="margin:.2rem 0 0">' +
          [t.company, t.role].filter(Boolean).map(n).join(" · ") +
          "</p>"
        : "") +
      (t.date
        ? '<p class="ptx-muted" style="margin:.15rem 0 0">📅 ' +
          n(t.date) +
          (t.duration ? "  ·  ⏱ " + n(t.duration) + " min" : "") +
          "</p>"
        : "") +
      '</div><div class="ptx-actions"><button class="ptx-btn ptx-icon" data-edit="' +
      n(t.id) +
      '" data-tab="mocks" aria-label="Edit">✎</button><button class="ptx-btn ptx-icon ptx-danger" data-delete="' +
      n(t.id) +
      '" data-tab="mocks" aria-label="Delete">×</button></div></div>' +
      (e
        ? '<div class="ptx-mock-perf-row"><span class="ptx-muted">Overall</span><div style="display:flex;gap:.25rem">' +
          [1, 2, 3, 4, 5]
            .map(function (s) {
              return (
                '<span style="color:' +
                (s <= e ? a : "var(--border-strong)") +
                ';font-size:1rem">★</span>'
              );
            })
            .join("") +
          '</div><strong style="color:' +
          a +
          '">' +
          e +
          "/5</strong></div>"
        : "") +
      (t.dsaScore || t.sdScore || t.behaviouralScore
        ? '<div class="ptx-mock-subscores">' +
          (t.dsaScore ? A(Math.round(t.dsaScore / 20), "DSA") : "") +
          (t.sdScore ? A(Math.round(t.sdScore / 20), "Sys Design") : "") +
          (t.behaviouralScore ? A(Math.round(t.behaviouralScore / 20), "Behavioural") : "") +
          "</div>"
        : "") +
      (t.weakPoints
        ? '<div class="ptx-mock-section"><span class="ptx-badge ptx-mock-gap-badge">⚠ Gaps</span> <span class="ptx-muted">' +
          n(t.weakPoints) +
          "</span></div>"
        : "") +
      (t.actionItems
        ? '<div class="ptx-mock-section"><span class="ptx-badge ptx-mock-action-badge">→ Fix</span> <span class="ptx-muted">' +
          n(t.actionItems) +
          "</span></div>"
        : "") +
      "</article>"
    );
  }
  function et(t) {
    var e = t.filter(function (s) {
      return s.status !== "Scheduled" && s.status !== "Cancelled";
    });
    if (!e.length) return "";
    var a =
        e.reduce(function (s, p) {
          return s + (Number(p.performanceRating) || 0);
        }, 0) / e.length,
      i =
        e.length >= 2 &&
        Number(e[0].performanceRating || 0) > Number(e[e.length - 1].performanceRating || 0);
    return (
      '<div class="ptx-card ptx-mock-summary"><div class="ptx-grid"><div class="ptx-card ptx-stat"><strong>' +
      e.length +
      '</strong><span>Completed</span></div><div class="ptx-card ptx-stat"><strong>' +
      a.toFixed(1) +
      '/5</strong><span>Avg rating</span></div><div class="ptx-card ptx-stat"><strong>' +
      t.filter(function (s) {
        return s.status === "Scheduled";
      }).length +
      '</strong><span>Scheduled</span></div><div class="ptx-card ptx-stat"><strong>' +
      (i ? "📈 Yes" : e.length >= 2 ? "📉 No" : "—") +
      '</strong><span>Trending up</span></div></div><p class="ptx-muted" style="margin:.6rem 0 0">This score feeds directly into the <strong>Placement Probability → Mocks</strong> signal on the Overview. Higher ratings = higher overall probability estimate.</p></div>'
    );
  }
  function at(t) {
    var e = c.query.toLowerCase(),
      a = e
        ? t.filter(function (o) {
            return JSON.stringify(o).toLowerCase().indexOf(e) >= 0;
          })
        : t,
      i = a.filter(function (o) {
        return o.status === "Scheduled";
      }),
      s = a.filter(function (o) {
        return o.status !== "Scheduled";
      }),
      p = i.concat(s);
    return (
      '<div class="ptx-card ptx-head"><div><h2>🎤 Mock Interview Log</h2><p class="ptx-muted">' +
      a.length +
      ' record(s). Every completed mock updates your Mocks score in Placement Probability.</p></div><button class="ptx-btn ptx-btn-primary" data-add="mocks">Log mock</button></div><div class="ptx-card ptx-toolbar"><input type="search" data-search aria-label="Search mocks" placeholder="Search mocks…" value="' +
      n(c.query) +
      '"><button class="ptx-btn" data-export>Export</button><button class="ptx-btn" data-import>Import</button><input type="file" data-import-file accept="application/json" hidden></div>' +
      et(a) +
      '<div class="ptx-list">' +
      (p.length
        ? p.map(tt).join("")
        : '<div class="ptx-empty">No mock interviews yet. Log your first one — it directly improves your Placement Probability score.</div>') +
      "</div>"
    );
  }
  var I = {
    Leadership: "var(--secondary)",
    Teamwork: "var(--info)",
    "Problem Solving": "var(--success)",
    "Conflict Resolution": "var(--warning)",
    Ownership: "var(--chart-7)",
    Initiative: "var(--chart-6)",
    "Failure & Learning": "var(--danger)",
    Communication: "var(--chart-3)",
    "Time Management": "var(--warning)",
    Innovation: "#e879f9",
    Adaptability: "#34d399",
    "Technical Excellence": "var(--chart-5)"
  };
  function nt(t) {
    var e = Number(t.confidence) || 0,
      a =
        t.status === "Polished"
          ? "var(--success)"
          : t.status === "Ready"
            ? "var(--info)"
            : t.status === "Draft"
              ? "var(--text-tertiary)"
              : "var(--text-tertiary)",
      i = I[t.competency] || "var(--text-tertiary)";
    return (
      '<article class="ptx-card ptx-star-card"><div class="ptx-row"><div style="flex:1;min-width:0"><div style="display:flex;align-items:center;gap:.5rem;flex-wrap:wrap"><h4 style="margin:0">' +
      n(t.title || "Untitled") +
      "</h4>" +
      (t.competency
        ? '<span class="ptx-badge" style="border-color:' +
          i +
          ";color:" +
          i +
          ";background:color-mix(in srgb," +
          i +
          ' 14%,transparent)">' +
          n(t.competency) +
          "</span>"
        : "") +
      '<span class="ptx-badge" style="border-color:' +
      a +
      ";color:" +
      a +
      ";background:color-mix(in srgb," +
      a +
      ' 14%,transparent)">' +
      n(t.status || "Draft") +
      "</span>" +
      (t.company ? '<span class="ptx-badge">🏢 ' + n(t.company) + "</span>" : "") +
      "</div>" +
      (t.keyMetric
        ? '<p class="ptx-muted" style="margin:.25rem 0 0">🎯 <strong>' +
          n(t.keyMetric) +
          "</strong></p>"
        : "") +
      (e
        ? '<div style="display:flex;align-items:center;gap:.4rem;margin-top:.3rem"><span class="ptx-muted" style="font-size:.7rem">Delivery confidence</span>' +
          [1, 2, 3, 4, 5]
            .map(function (s) {
              return (
                '<span style="color:' +
                (s <= e ? "var(--warning)" : "var(--border-strong)") +
                ';font-size:.85rem">★</span>'
              );
            })
            .join("") +
          "</div>"
        : "") +
      (t.lastPracticed
        ? '<p class="ptx-muted" style="margin:.15rem 0 0">Last practiced ' +
          n(t.lastPracticed) +
          "</p>"
        : "") +
      '</div><div class="ptx-actions"><button class="ptx-btn ptx-icon" data-star-expand="' +
      n(t.id) +
      '" title="View STAR breakdown">👁</button><button class="ptx-btn ptx-icon" data-edit="' +
      n(t.id) +
      '" data-tab="starStories" aria-label="Edit">✎</button><button class="ptx-btn ptx-icon ptx-danger" data-delete="' +
      n(t.id) +
      '" data-tab="starStories" aria-label="Delete">×</button></div></div>' +
      (c.starExpanded === t.id ? it(t) : "") +
      "</article>"
    );
  }
  function it(t) {
    var e = [
      ["S — Situation", t.situation],
      ["T — Task", t.task],
      ["A — Action", t.action],
      ["R — Result", t.result]
    ].filter(function (a) {
      return a[1];
    });
    return e.length
      ? '<div class="ptx-star-breakdown">' +
          e
            .map(function (a) {
              return (
                '<div class="ptx-star-row"><span class="ptx-star-label">' +
                n(a[0]) +
                "</span><p>" +
                n(a[1]) +
                "</p></div>"
              );
            })
            .join("") +
          (t.skills
            ? '<p class="ptx-muted" style="margin:.4rem 0 0">🛠 ' + n(t.skills) + "</p>"
            : "") +
          "</div>"
      : '<p class="ptx-muted" style="margin:.5rem 0 0">No STAR content yet — edit to fill it in.</p>';
  }
  function st(t) {
    if (!t.length) return "";
    var e = {};
    t.forEach(function (i) {
      var s = i.competency || "Other";
      e[s] = (e[s] || 0) + 1;
    });
    var a = Object.keys(e).sort(function (i, s) {
      return e[s] - e[i];
    });
    return (
      '<div class="ptx-card ptx-star-summary"><h3 style="margin:0 0 .6rem">Story Bank Coverage</h3><div class="ptx-star-coverage">' +
      a
        .map(function (i) {
          var s = I[i] || "var(--text-tertiary)";
          return (
            '<div class="ptx-star-cov-row"><span class="ptx-badge" style="border-color:' +
            s +
            ";color:" +
            s +
            ";background:color-mix(in srgb," +
            s +
            ' 14%,transparent);min-width:9rem">' +
            n(i) +
            '</span><span class="ptx-muted">' +
            e[i] +
            " story" +
            (e[i] > 1 ? "s" : "") +
            "</span></div>"
          );
        })
        .join("") +
      '</div><p class="ptx-muted" style="margin:.6rem 0 0">Aim for at least 1 polished story per high-frequency competency: Leadership, Teamwork, Problem Solving, Failure &amp; Learning, Ownership.</p></div>'
    );
  }
  function rt(t) {
    var e = c.query.toLowerCase(),
      a = e
        ? t.filter(function (p) {
            return JSON.stringify(p).toLowerCase().indexOf(e) >= 0;
          })
        : t,
      i = { Polished: [], Ready: [], Draft: [], Retired: [] };
    a.forEach(function (p) {
      var o = p.status || "Draft";
      (i[o] || (i[o] = []), i[o].push(p));
    });
    var s = i.Polished.concat(i.Ready, i.Draft, i.Retired);
    return (
      '<div class="ptx-card ptx-head"><div><h2>⭐ STAR Story Bank</h2><p class="ptx-muted">' +
      a.length +
      ' story(s). Polished stories are interview-ready. Use the 👁 button to review your full S/T/A/R breakdown.</p></div><button class="ptx-btn ptx-btn-primary" data-add="starStories">Add story</button></div><div class="ptx-card ptx-toolbar"><input type="search" data-search aria-label="Search STAR stories" placeholder="Search stories, competencies, companies…" value="' +
      n(c.query) +
      '"><button class="ptx-btn" data-export>Export</button><button class="ptx-btn" data-import>Import</button><input type="file" data-import-file accept="application/json" hidden></div>' +
      st(a) +
      '<div class="ptx-list">' +
      (s.length
        ? s.map(nt).join("")
        : '<div class="ptx-empty">No STAR stories yet. Add your first — behavioural rounds can be won or lost purely on story quality.</div>') +
      "</div>"
    );
  }
  var ot = {
    Cleared: "var(--success)",
    Rejected: "var(--danger)",
    Pending: "var(--warning)",
    "On Hold": "var(--text-tertiary)"
  };
  function lt(t) {
    var e = Number(t.performanceRating) || 0,
      a = ot[t.status] || "var(--text-tertiary)";
    return (
      '<article class="ptx-card ptx-round-card"><div class="ptx-row"><div style="flex:1;min-width:0"><div style="display:flex;align-items:center;gap:.5rem;flex-wrap:wrap"><h4 style="margin:0"><button class="ptx-btn ptx-company-link" data-company-view="' +
      n(t.company || "") +
      '">' +
      n(t.company || "Company") +
      "</button></h4>" +
      (t.roundType ? '<span class="ptx-badge">' + n(t.roundType) + "</span>" : "") +
      (t.roundNumber ? '<span class="ptx-badge">Round ' + n(t.roundNumber) + "</span>" : "") +
      '<span class="ptx-badge" style="border-color:' +
      a +
      ";color:" +
      a +
      ";background:color-mix(in srgb," +
      a +
      ' 14%,transparent)">' +
      n(t.status || "Pending") +
      "</span></div>" +
      (t.role ? '<p class="ptx-muted" style="margin:.2rem 0 0">📌 ' + n(t.role) + "</p>" : "") +
      (t.date || t.duration
        ? '<p class="ptx-muted" style="margin:.15rem 0 0">' +
          (t.date ? "📅 " + n(t.date) : "") +
          (t.duration ? "  ·  ⏱ " + n(t.duration) + " min" : "") +
          (t.mode ? "  ·  " + n(t.mode) : "") +
          (t.platform ? "  ·  " + n(t.platform) : "") +
          "</p>"
        : "") +
      (t.interviewer
        ? '<p class="ptx-muted" style="margin:.1rem 0 0">🧑‍💼 ' + n(t.interviewer) + "</p>"
        : "") +
      (e
        ? '<div style="display:flex;align-items:center;gap:.35rem;margin-top:.3rem"><span class="ptx-muted" style="font-size:.7rem">Self-rating</span>' +
          [1, 2, 3, 4, 5]
            .map(function (i) {
              return (
                '<span style="color:' +
                (i <= e ? "var(--warning)" : "var(--border-strong)") +
                ';font-size:.85rem">★</span>'
              );
            })
            .join("") +
          "</div>"
        : "") +
      '</div><div class="ptx-actions"><button class="ptx-btn ptx-icon" data-round-expand="' +
      n(t.id) +
      '" title="View details">👁</button><button class="ptx-btn ptx-icon" data-edit="' +
      n(t.id) +
      '" data-tab="rounds" aria-label="Edit">✎</button><button class="ptx-btn ptx-icon ptx-danger" data-delete="' +
      n(t.id) +
      '" data-tab="rounds" aria-label="Delete">×</button></div></div>' +
      (c.roundExpanded === t.id ? dt(t) : "") +
      "</article>"
    );
  }
  function dt(t) {
    var e = [
      ["Questions / topics asked", t.questionsAsked],
      ["Your approach", t.yourAnswer],
      ["Feedback received", t.feedback],
      ["Mistakes / what to fix", t.mistakesMade]
    ].filter(function (a) {
      return a[1];
    });
    return e.length
      ? '<div class="ptx-round-breakdown">' +
          e
            .map(function (a) {
              return (
                '<div class="ptx-round-section"><span class="ptx-round-label">' +
                n(a[0]) +
                "</span><p>" +
                n(a[1]) +
                "</p></div>"
              );
            })
            .join("") +
          "</div>"
      : '<p class="ptx-muted" style="margin:.5rem 0 0">No details yet — edit to add questions asked, your approach, and feedback.</p>';
  }
  function ct(t) {
    if (!t.length) return "";
    var e = t.filter(function (l) {
        return l.status === "Cleared";
      }).length,
      a = t.filter(function (l) {
        return l.status === "Rejected";
      }).length,
      i = t.filter(function (l) {
        return l.status === "Pending" || l.status === "On Hold";
      }).length,
      s = e + a ? Math.round((e / (e + a)) * 100) : 0,
      p = {};
    t.forEach(function (l) {
      var x = l.roundType || "Other";
      p[x] = (p[x] || 0) + 1;
    });
    var o = Object.keys(p).sort(function (l, x) {
      return p[x] - p[l];
    })[0];
    return (
      '<div class="ptx-card ptx-round-summary"><div class="ptx-grid"><div class="ptx-card ptx-stat"><strong>' +
      t.length +
      '</strong><span>Total rounds</span></div><div class="ptx-card ptx-stat"><strong style="color:var(--success)">' +
      e +
      '</strong><span>Cleared</span></div><div class="ptx-card ptx-stat"><strong style="color:var(--danger)">' +
      a +
      '</strong><span>Rejected</span></div><div class="ptx-card ptx-stat"><strong>' +
      s +
      '%</strong><span>Clear rate</span></div><div class="ptx-card ptx-stat"><strong>' +
      i +
      "</strong><span>Pending</span></div>" +
      (o
        ? '<div class="ptx-card ptx-stat"><strong>' +
          n(o) +
          "</strong><span>Most frequent</span></div>"
        : "") +
      "</div></div>"
    );
  }
  function pt(t) {
    var e = c.query.toLowerCase(),
      a = e
        ? t.filter(function (s) {
            return JSON.stringify(s).toLowerCase().indexOf(e) >= 0;
          })
        : t,
      i = a.slice().sort(function (s, p) {
        return new Date(p.date || p.createdAt || 0) - new Date(s.date || s.createdAt || 0);
      });
    return (
      '<div class="ptx-card ptx-head"><div><h2>🔄 Interview Round Log</h2><p class="ptx-muted">' +
      a.length +
      ' round(s). Log every round separately — questions asked, your approach, feedback. This is your preparation evidence.</p></div><button class="ptx-btn ptx-btn-primary" data-add="rounds">Log round</button></div><div class="ptx-card ptx-toolbar"><input type="search" data-search aria-label="Search rounds" placeholder="Search by company, round type, questions…" value="' +
      n(c.query) +
      '"><button class="ptx-btn" data-export>Export</button><button class="ptx-btn" data-import>Import</button><input type="file" data-import-file accept="application/json" hidden></div>' +
      ct(a) +
      '<div class="ptx-list">' +
      (i.length
        ? i.map(lt).join("")
        : '<div class="ptx-empty">No rounds logged yet. Add your first — even OA/coding round details belong here.</div>') +
      "</div>"
    );
  }
  function ut() {
    var t = g.upcomingDeadlines ? g.upcomingDeadlines(u) : null;
    if (!t) return "";
    var e = [
        ["overdue", "Overdue"],
        ["today", "Due Today"],
        ["week", "This Week"],
        ["month", "This Month"]
      ],
      a = e.reduce(function (s, p) {
        return s + t[p[0]].length;
      }, 0),
      i = a
        ? e
            .map(function (s) {
              var p = t[s[0]];
              return p.length
                ? '<div class="ptx-upcoming-group"><h4 class="ptx-upcoming-heading' +
                    (s[0] === "overdue" ? " ptx-danger" : "") +
                    '">' +
                    s[1] +
                    " (" +
                    p.length +
                    ')</h4><div class="ptx-list">' +
                    p
                      .map(function (o) {
                        var l =
                          o.daysUntil < 0
                            ? Math.abs(o.daysUntil) + "d overdue"
                            : o.daysUntil === 0
                              ? "Today"
                              : "in " + o.daysUntil + "d";
                        return (
                          '<div class="ptx-card ptx-upcoming-item"><div><h4>' +
                          o.icon +
                          " " +
                          n(o.type) +
                          ' — <button class="ptx-btn ptx-company-link" data-company-view="' +
                          n(o.company) +
                          '">' +
                          n(o.company) +
                          "</button></h4>" +
                          (o.sub ? '<p class="ptx-muted">' + n(o.sub) + "</p>" : "") +
                          '</div><div class="ptx-actions"><span class="ptx-badge' +
                          (o.daysUntil < 0 ? " ptx-danger" : "") +
                          '">' +
                          l +
                          '</span><button class="ptx-btn" data-open-tab="' +
                          o.tab +
                          '">Open</button></div></div>'
                        );
                      })
                      .join("") +
                    "</div></div>"
                : "";
            })
            .join("")
        : '<div class="ptx-empty">Nothing due in the next 30 days across applications, offers or interview rounds.</div>';
    return '<div class="ptx-card ptx-upcoming"><h3>📅 Upcoming Deadlines</h3>' + i + "</div>";
  }
  function mt() {
    var t = {
        applications: u.applications.length,
        progress: u.applications.filter(function (d) {
          return (
            [
              "Applied",
              "Online Assessment",
              "Technical Interview",
              "HR Interview",
              "Final Round"
            ].indexOf(d.status) >= 0
          );
        }).length,
        interviews: u.applications.filter(function (d) {
          return d.interviewDate;
        }).length,
        offers: u.applications.filter(function (d) {
          return d.status === "Offer";
        }).length,
        rejections: u.applications.filter(function (d) {
          return d.status === "Rejected";
        }).length,
        followups: u.applications.filter(function (d) {
          var r = g.daysUntil(d.nextActionDate);
          return r !== null && r <= 1;
        }).length,
        upsolves: u.upsolves.filter(function (d) {
          return d.status !== "Solved";
        }).length
      },
      e = K(u.internships),
      a = g.readiness(u, u.settings.readinessWeights),
      i = g.placementProbability(u.mockInterviews),
      s = g.actions(u).filter(function (d) {
        return !b.isActionDismissed(u, d.id);
      }),
      p = g.activityStreak ? g.activityStreak(u) : 0,
      o = [
        ["Total Applications", t.applications],
        ["In Progress", t.progress],
        ["Interviews", t.interviews],
        ["Offers", t.offers],
        ["Rejections", t.rejections],
        ["Follow-ups Due", t.followups],
        ["Pending Upsolves", t.upsolves],
        ["Active Internships", e.active],
        ["Completed Internships", e.completed],
        ["Interview Readiness", Math.round(a.categories.interviews) + "%"],
        ["Project Readiness", Math.round(a.categories.projects) + "%"],
        ["Preparation Streak", p + (p === 1 ? " day" : " days")]
      ],
      l =
        '<div class="ptx-grid">' +
        o
          .map(function (d) {
            return (
              '<div class="ptx-card ptx-stat"><strong>' +
              n(d[1]) +
              "</strong><span>" +
              n(d[0]) +
              "</span></div>"
            );
          })
          .join("") +
        "</div>";
    e.total > 0 &&
      (l +=
        '<div class="ptx-card ptx-i-snapshot"><h3>💼 Internship Snapshot</h3><div class="ptx-grid">' +
        [
          ["Total", e.total],
          ["Upcoming", e.upcoming],
          ["Current", e.active],
          ["Completed", e.completed],
          ["Avg Stipend", e.avgStipend ? "₹" + e.avgStipend + "/mo" : "—"]
        ]
          .map(function (d) {
            return (
              '<div><span class="ptx-muted">' +
              n(d[0]) +
              "</span><strong>" +
              n(d[1]) +
              "</strong></div>"
            );
          })
          .join("") +
        '</div><button class="ptx-btn" data-open-tab="internships">View Internships</button></div>');
    var x = g.bestFitTier ? g.bestFitTier(i.tiers) : null;
    return (
      (l +=
        '<div class="ptx-card ptx-readiness-panel"><div class="ptx-score ptx-score-hero"><div class="ptx-score-number ptx-score-number-hero">' +
        i.overall +
        '%</div><div style="flex:1"><h3>🎯 Placement Probability <span class="ptx-badge ptx-primary-badge">Primary score</span></h3><div class="ptx-bar ptx-bar-hero"><i style="width:' +
        i.overall +
        '%"></i></div><p class="ptx-muted">Cross-signal estimate from Attendance, DSA Progress, Resume, Projects, Aptitude, Mock Interviews &amp; Coding Activity — the most complete number in this app.' +
        (i.missing.length ? " Missing data: " + n(i.missing.join(", ")) + "." : "") +
        (i.explainNotes && i.explainNotes.length ? " " + n(i.explainNotes.join(" ")) : "") +
        '</p></div></div><div class="ptx-tier-grid">' +
        M.map(function (d) {
          var r = d[0] === x;
          return (
            '<div class="ptx-tier' +
            (r ? " ptx-tier-best" : "") +
            '"><span class="ptx-muted">' +
            n(d[1]) +
            (r ? ' <span class="ptx-badge ptx-primary-badge">Best fit</span>' : "") +
            "</span><strong>" +
            i.tiers[d[0]] +
            '%</strong><div class="ptx-bar ptx-bar-compact"><i style="width:' +
            i.tiers[d[0]] +
            '%"></i></div></div>'
          );
        }).join("") +
        '</div><div class="ptx-readiness-secondary" style="margin-top:.9rem;padding-top:.9rem;border-top:1px solid rgba(255,255,255,.08)"><div class="ptx-score"><div class="ptx-score-number">' +
        a.overall +
        '%</div><div style="flex:1"><h3>Tracker Activity Score</h3><div class="ptx-bar"><i style="width:' +
        a.overall +
        '%"></i></div><p class="ptx-muted">A narrower, secondary signal — how actively you’re using this Placement Tracker itself (applications logged, upsolves, patterns, interview prep, sprints). Use it to spot which module inside the tracker is lagging, not as a second placement forecast. Highest-impact area to improve: ' +
        n(a.highestImpact) +
        '.</p></div></div><div class="ptx-grid" style="margin-top:.6rem">' +
        Object.keys(a.categories)
          .map(function (d) {
            return (
              '<div><span class="ptx-muted">' +
              n(d) +
              "</span><strong>" +
              Math.round(a.categories[d]) +
              '%</strong><div class="ptx-bar"><i style="width:' +
              Math.round(a.categories[d]) +
              '%"></i></div></div>'
            );
          })
          .join("") +
        "</div></div></div>" +
        ut() +
        '<div class="ptx-card"><h3>Today’s Placement Actions</h3><div class="ptx-list">' +
        (s.length
          ? s
              .map(function (d) {
                return (
                  '<div class="ptx-card ptx-action"><div><h4>' +
                  n(d.title) +
                  '</h4><p class="ptx-muted"><b>' +
                  n(d.module) +
                  "</b> · " +
                  n(d.reason) +
                  '</p><span class="ptx-badge">' +
                  n(d.priority) +
                  '</span> <span class="ptx-badge">' +
                  n(d.estimatedTime) +
                  '</span></div><div class="ptx-actions"><button class="ptx-btn" data-open-tab="' +
                  n(d.tab) +
                  '">Open</button><button class="ptx-btn" data-snooze-action="' +
                  n(d.id) +
                  '" title="Hide for 3 days, then it reappears">Snooze 3d</button><button class="ptx-btn" data-dismiss-action="' +
                  n(d.id) +
                  '" title="Dismiss permanently">Dismiss</button></div></div>'
                );
              })
              .join("")
          : '<div class="ptx-empty">No urgent actions. Either you are organised, or the tracker is still empty. Data decides.</div>') +
        "</div></div>"),
      l
    );
  }
  var ft = { comp: 50, growth: 30, brand: 20 };
  function vt(t) {
    var e = t.role ? t.role : "a role",
      a = t.company || "a company",
      i = (Number(t.ctcBase) || 0) + (Number(t.ctcBonus) || 0) + (Number(t.ctcStocks) || 0),
      s = i > 0 ? " with a " + i.toFixed(1) + " LPA package" : "",
      p = t.workMode ? " (" + t.workMode + ")" : "",
      o =
        t.offerStatus === "Accepted" ? "Secured and accepted an offer for" : "Secured an offer for";
    return o + " " + e + " at " + a + s + p + ".";
  }
  function xt(t) {
    return new Promise(function (e) {
      var a = function () {
        try {
          var i = document.createElement("textarea");
          ((i.value = t),
            (i.style.position = "fixed"),
            (i.style.opacity = "0"),
            document.body.appendChild(i),
            i.focus(),
            i.select(),
            document.execCommand("copy"),
            document.body.removeChild(i));
        } catch {}
        e();
      };
      navigator.clipboard && navigator.clipboard.writeText
        ? navigator.clipboard.writeText(t).then(e).catch(a)
        : a();
    });
  }
  function gt(t) {
    var e = [
      ["comp", "Compensation"],
      ["growth", "Growth potential"],
      ["brand", "Brand / reputation"]
    ];
    return (
      '<div class="ptx-card ptx-offer-weights"><h3>⚖️ Decision score weights</h3><p class="ptx-muted">Adjust how much each factor counts toward the weighted decision score below. Growth &amp; brand come from your 1-5 ratings on each offer.</p><div class="ptx-form" data-offer-weights>' +
      e
        .map(function (a) {
          return (
            '<label class="ptx-field">' +
            a[1] +
            " (" +
            t[a[0]] +
            ')<input type="range" name="' +
            a[0] +
            '" min="0" max="100" step="5" value="' +
            t[a[0]] +
            '"></label>'
          );
        })
        .join("") +
      "</div></div>"
    );
  }
  function bt(t, e) {
    if (!t.length)
      return '<div class="ptx-empty">No offers yet. Add one to start comparing packages side by side.</div>';
    var a = 0,
      i = 0;
    t.forEach(function (o) {
      var l = (Number(o.ctcBase) || 0) + (Number(o.ctcBonus) || 0) + (Number(o.ctcStocks) || 0);
      (l > a && (a = l), l > i && (i = l));
    });
    var s = t.map(function (o) {
        return { rec: o, score: g.offerWeightedScore ? g.offerWeightedScore(o, e, i) : 0 };
      }),
      p = Math.max.apply(
        null,
        s.map(function (o) {
          return o.score;
        })
      );
    return (
      gt(e) +
      '<div class="ptx-table-wrap"><table class="ptx-table"><thead><tr><th>Company</th><th>Role</th><th>Total CTC</th><th>Base</th><th>Bonus</th><th>Stocks</th><th>Decision Score</th><th>Location</th><th>Mode</th><th>Decision Deadline</th><th>Status</th><th></th></tr></thead><tbody>' +
      s
        .map(function (o) {
          var l = o.rec,
            x = (Number(l.ctcBase) || 0) + (Number(l.ctcBonus) || 0) + (Number(l.ctcStocks) || 0),
            d = g.daysUntil(l.decisionDeadline),
            r = l.decisionDeadline
              ? d === null
                ? n(l.decisionDeadline)
                : d < 0
                  ? "Passed " + Math.abs(d) + "d ago"
                  : d === 0
                    ? "Today"
                    : d + "d left"
              : "—",
            m = x > 0 && x === a,
            f = o.score > 0 && o.score === p;
          return (
            "<tr" +
            (f ? ' style="background:color-mix(in srgb,var(--primary) 8%,transparent)"' : "") +
            '><td><button class="ptx-btn ptx-company-link" data-company-view="' +
            n(l.company || "") +
            '">' +
            n(l.company || "Untitled") +
            "</button>" +
            (m ? ' <span class="ptx-badge">🏆 Highest CTC</span>' : "") +
            "</td><td>" +
            n(l.role || "—") +
            "</td><td><strong>" +
            (x ? x.toFixed(1) + " LPA" : "—") +
            "</strong></td><td>" +
            n(l.ctcBase || "—") +
            "</td><td>" +
            n(l.ctcBonus || "—") +
            "</td><td>" +
            n(l.ctcStocks || "—") +
            "</td><td><strong>" +
            o.score +
            "%</strong>" +
            (f ? ' <span class="ptx-badge">⭐ Top pick</span>' : "") +
            "</td><td>" +
            n(l.location || "—") +
            "</td><td>" +
            n(l.workMode || "—") +
            '</td><td><span class="ptx-badge' +
            (d !== null && d <= 3 ? " ptx-danger" : "") +
            '">' +
            n(r) +
            '</span></td><td><span class="ptx-badge">' +
            n(l.offerStatus || "Pending") +
            '</span></td><td class="ptx-actions"><button class="ptx-btn ptx-icon" data-copy-bullet="' +
            n(l.id) +
            '" data-tab="offers" aria-label="Copy resume bullet" title="Copy resume bullet">📋</button><button class="ptx-btn ptx-icon" data-edit="' +
            n(l.id) +
            '" data-tab="offers" aria-label="Edit">✎</button><button class="ptx-btn ptx-icon ptx-danger" data-delete="' +
            n(l.id) +
            '" data-tab="offers" aria-label="Delete">×</button></td></tr>'
          );
        })
        .join("") +
      "</tbody></table></div>"
    );
  }
  function L(t, e, a) {
    return (
      '<article class="ptx-card ptx-row"><div><h4>' +
      n(e[t.name] || "Untitled") +
      '</h4><div class="ptx-meta"><span class="ptx-badge">' +
      n(e[t.subtitle] || e.status || "Uncategorised") +
      "</span>" +
      (e.status ? '<span class="ptx-badge">' + n(e.status) + "</span>" : "") +
      (e.priority ? '<span class="ptx-badge">' + n(e.priority) + "</span>" : "") +
      '</div><p class="ptx-muted">Updated ' +
      n((e.updatedAt || "").slice(0, 10)) +
      '</p></div><div class="ptx-actions"><button class="ptx-btn ptx-icon" data-edit="' +
      n(e.id) +
      '" data-tab="' +
      a +
      '" aria-label="Edit">✎</button><button class="ptx-btn ptx-icon ptx-danger" data-delete="' +
      n(e.id) +
      '" data-tab="' +
      a +
      '" aria-label="Delete">×</button></div></article>'
    );
  }
  function yt(t) {
    var e = String(t || "")
      .trim()
      .toLowerCase();
    if (!e) return null;
    function a(i) {
      return (
        String(i.company || "")
          .trim()
          .toLowerCase() === e
      );
    }
    return {
      applications: u.applications.filter(a),
      offers: u.offers.filter(a),
      internships: u.internships.filter(a),
      rounds: u.applicationRounds.filter(a),
      mocks: u.mockInterviews.filter(a),
      starStories: u.starStories.filter(a)
    };
  }
  function ht(t) {
    var e = yt(t);
    if (!e) return '<div class="ptx-empty">No company selected.</div>';
    var a = [
        [
          "applications",
          "Applications",
          e.applications,
          function (s) {
            return n(s.status || "—") + (s.role ? " · " + n(s.role) : "");
          }
        ],
        [
          "offers",
          "Offers",
          e.offers,
          function (s) {
            var p =
              (Number(s.ctcBase) || 0) + (Number(s.ctcBonus) || 0) + (Number(s.ctcStocks) || 0);
            return (p ? p.toFixed(1) + " LPA · " : "") + n(s.offerStatus || "Pending");
          }
        ],
        [
          "internships",
          "Internships",
          e.internships,
          function (s) {
            return n(s.status || "—") + (s.role ? " · " + n(s.role) : "");
          }
        ],
        [
          "rounds",
          "Interview Rounds",
          e.rounds,
          function (s) {
            return n(s.roundType || "Round") + " · " + n(s.status || "Pending");
          }
        ],
        [
          "mocks",
          "Mock Interviews",
          e.mocks,
          function (s) {
            return (
              n(s.type || "Mock") +
              (s.performanceRating ? " · " + n(s.performanceRating) + "/5" : "")
            );
          }
        ],
        [
          "starStories",
          "STAR Stories tagged",
          e.starStories,
          function (s) {
            return n(s.competency || "");
          }
        ]
      ],
      i = a.reduce(function (s, p) {
        return s + p[2].length;
      }, 0);
    return (
      '<div class="ptx-card ptx-head"><div><h2>🏢 ' +
      n(t) +
      '</h2><p class="ptx-muted">' +
      i +
      ' record(s) across the tracker reference this company.</p></div><button class="ptx-btn" data-company-back>← Back</button></div>' +
      (i === 0
        ? '<div class="ptx-empty">No records reference this company yet.</div>'
        : a
            .map(function (s) {
              var p = s[0],
                o = s[1],
                l = s[2],
                x = s[3];
              return l.length
                ? '<div class="ptx-card"><h3>' +
                    o +
                    " (" +
                    l.length +
                    ')</h3><div class="ptx-list">' +
                    l
                      .map(function (d) {
                        return (
                          '<article class="ptx-card ptx-row"><div><h4>' +
                          n(d.role || d.roundType || d.type || d.competency || "Record") +
                          '</h4><p class="ptx-muted">' +
                          x(d) +
                          '</p></div><div class="ptx-actions"><button class="ptx-btn ptx-icon" data-company-edit="' +
                          n(d.id) +
                          '" data-company-edit-tab="' +
                          p +
                          '" aria-label="Edit">✎</button></div></article>'
                        );
                      })
                      .join("") +
                    "</div></div>"
                : "";
            })
            .join(""))
    );
  }
  var kt = {
    Excellent: "var(--success)",
    Good: "var(--success)",
    Average: "var(--warning)",
    "Below average": "var(--warning)",
    Terrible: "var(--danger)"
  };
  function wt(t) {
    var e = Number(t.ratingBefore) || 0,
      a = Number(t.ratingAfter) || 0,
      i = t.ratingChange != null ? Number(t.ratingChange) : e && a ? a - e : null;
    if (i === null || isNaN(i)) return "";
    var s = i >= 0,
      p = s ? "ptx-ct-delta-up" : "ptx-ct-delta-dn";
    return '<span class="ptx-badge ' + p + '">' + (s ? "+" : "") + i + " Δ</span>";
  }
  function St(t) {
    var e = Number(t.rank),
      a = Number(t.totalParticipants);
    if (!e || !a || e > a) return "";
    var i = Math.round((1 - (e - 1) / a) * 100);
    return '<span class="ptx-badge" title="Percentile">Top ' + (100 - i + 1) + "%</span>";
  }
  function Ct(t) {
    var e = kt[t.performance] || "var(--text-tertiary)",
      a = [];
    (t.status && a.push('<span class="ptx-badge">' + n(t.status) + "</span>"),
      t.division && a.push('<span class="ptx-badge">' + n(t.division) + "</span>"),
      t.performance &&
        a.push(
          '<span class="ptx-badge" style="border-color:' +
            e +
            ";color:" +
            e +
            ";background:color-mix(in srgb," +
            e +
            ' 14%,transparent)">' +
            n(t.performance) +
            "</span>"
        ));
    var i = [];
    return (
      t.problemsSolved != null &&
        t.totalProblems != null &&
        i.push("✅ " + n(t.problemsSolved) + "/" + n(t.totalProblems) + " solved"),
      t.rank && i.push("🏅 Rank " + n(t.rank)),
      t.contestDate && i.push("📅 " + n(t.contestDate)),
      '<article class="ptx-card ptx-ct-card"><div class="ptx-row"><div><h4>' +
        n(t.name || "Untitled") +
        (t.contestUrl
          ? ' <a class="ptx-btn ptx-icon" href="' +
            n(t.contestUrl) +
            '" target="_blank" rel="noopener noreferrer" aria-label="Open contest" title="Open contest">🔗</a>'
          : "") +
        '</h4><p class="ptx-muted">' +
        n(t.platform || "—") +
        '</p></div><div class="ptx-actions"><button class="ptx-btn ptx-icon" data-edit="' +
        n(t.id) +
        '" data-tab="contests" aria-label="Edit">✎</button><button class="ptx-btn ptx-icon ptx-danger" data-delete="' +
        n(t.id) +
        '" data-tab="contests" aria-label="Delete">×</button></div></div><div class="ptx-meta">' +
        a.join("") +
        wt(t) +
        St(t) +
        "</div>" +
        (i.length ? '<p class="ptx-muted ptx-ct-details">' + i.join(" · ") + "</p>" : "") +
        (t.keyLearning ? '<p class="ptx-ct-learning">💡 ' + n(t.keyLearning) + "</p>" : "") +
        "</article>"
    );
  }
  function Tt(t) {
    var e = g.contestAnalytics ? g.contestAnalytics(t) : null;
    if (!e) return "";
    var a = [
      ["Total Contests", e.total],
      ["Participated", e.participated],
      ["Avg Problems Solved", e.avgSolved || "—"],
      ["Best Rank", e.bestRank || "—"],
      ["Total Rating Gain", e.totalRatingGain >= 0 ? "+" + e.totalRatingGain : e.totalRatingGain],
      ["Upsolved After", e.totalUpsolves || 0]
    ];
    return (
      '<div class="ptx-card ptx-ct-analytics"><h3>📊 Contest Analytics</h3><div class="ptx-grid">' +
      a
        .map(function (i) {
          return (
            '<div class="ptx-card ptx-stat"><strong>' +
            n(i[1]) +
            "</strong><span>" +
            n(i[0]) +
            "</span></div>"
          );
        })
        .join("") +
      "</div>" +
      (e.total > 0 ? At(e.byPlatform) : "") +
      "</div>"
    );
  }
  function At(t) {
    var e = Object.keys(t || {}).sort(function (i, s) {
      return t[s] - t[i];
    });
    if (!e.length) return "";
    var a = t[e[0]] || 1;
    return (
      '<div class="ptx-ct-platform-bars"><h4 style="margin:.7rem 0 .4rem;font-size:.82rem">By Platform</h4>' +
      e
        .map(function (i) {
          var s = Math.round((t[i] / a) * 100);
          return (
            '<div class="ptx-ct-pb-row"><span class="ptx-ct-pb-label">' +
            n(i) +
            '</span><div class="ptx-bar ptx-ct-pb-bar"><i style="width:' +
            Math.max(s, 4) +
            '%"></i></div><span class="ptx-ct-pb-val">' +
            t[i] +
            "</span></div>"
          );
        })
        .join("") +
      "</div>"
    );
  }
  function Pt(t) {
    return (
      Tt(t) +
      '<div class="ptx-list">' +
      (t.length
        ? t
            .map(function (e) {
              return Ct(e);
            })
            .join("")
        : '<div class="ptx-empty">No contests logged yet. Start adding to track rating, rank and what you learned from each contest.</div>') +
      "</div>"
    );
  }
  function Rt(t) {
    try {
      if (window.__XP_ENGINE__ && typeof window.__XP_ENGINE__.cpXP == "function") {
        var e = t.status === "Participated" || t.status === "Virtual Completed",
          a = t.status === "Virtual Completed" || t.contestType === "Virtual";
        e && window.__XP_ENGINE__.cpXP("contest", { name: t.name || "Contest", virtual: a }, 0);
      }
    } catch {}
  }
  function Ot(t) {
    return (
      '<div class="ptx-card ptx-t3-policy"><h3>🎓 Your Campus Reality</h3><p class="ptx-muted">Fill this in once — every check below runs off it. Nothing here leaves this browser.</p><div class="ptx-form" data-t3-policy><label class="ptx-field">Your CGPA<input type="number" step="0.01" min="0" max="10" name="cgpa" value="' +
      n(t.cgpa == null ? "" : t.cgpa) +
      '"></label><label class="ptx-field">Active backlogs<input type="number" min="0" name="activeBacklogs" value="' +
      n(t.activeBacklogs || 0) +
      '"></label><label class="ptx-field ptx-wide">CTC (LPA) above which your college lets you keep interviewing elsewhere after an on-campus offer<input type="number" step="0.1" min="0" name="dreamExemptionCtc" value="' +
      n(t.dreamExemptionCtc == null ? "" : t.dreamExemptionCtc) +
      '" placeholder="e.g. 10 — leave blank if any acceptance locks you in"></label><label class="ptx-field ptx-wide" style="flex-direction:row;align-items:center;gap:.5rem"><input type="checkbox" name="lockInEnabled"' +
      (t.lockInEnabled ? " checked" : "") +
      "> My college enforces a lock-in / one-offer placement policy</label></div></div>"
    );
  }
  function Dt(t) {
    return (
      '<div class="ptx-card"><h3>🎯 Eligibility Gate Checker</h3><p class="ptx-muted">Only applications with a CGPA cutoff or backlog policy logged (in the Applications form) show up here — fill those fields in before a drive to avoid wasting a slot.</p>' +
      (t.length
        ? '<div class="ptx-list">' +
          t
            .map(function (e) {
              return (
                '<div class="ptx-card ptx-row"><div><h4>' +
                n(e.company) +
                (e.role ? ' <span class="ptx-muted">· ' + n(e.role) + "</span>" : "") +
                "</h4>" +
                (e.reasons.length
                  ? '<p class="ptx-muted">' + n(e.reasons.join(" · ")) + "</p>"
                  : "") +
                '</div><span class="ptx-badge ' +
                (e.eligible ? "ptx-t3-ok" : "ptx-t3-warn") +
                '">' +
                (e.eligible ? "✅ Eligible" : "⚠️ Check before applying") +
                "</span></div>"
              );
            })
            .join("") +
          "</div>"
        : '<div class="ptx-empty">No applications have a CGPA cutoff or backlog policy logged yet.</div>') +
      "</div>"
    );
  }
  function Nt(t, e) {
    var a;
    return (
      t.lockInEnabled
        ? e.length
          ? (a =
              '<div class="ptx-list">' +
              e
                .map(function (i) {
                  return (
                    '<div class="ptx-card ptx-row"><div><h4>' +
                    n(i.company) +
                    '</h4><p class="ptx-muted">' +
                    (i.ctc != null ? i.ctc + " LPA" : "CTC not logged") +
                    (i.threshold != null
                      ? " · your exemption threshold is " + i.threshold + " LPA"
                      : " · no exemption threshold set, so any acceptance is assumed to lock in") +
                    '</p></div><span class="ptx-badge ptx-t3-warn">⚠️ Accepting locks out ' +
                    i.otherLiveCount +
                    " other application(s)</span></div>"
                  );
                })
                .join("") +
              "</div>")
          : (a =
              '<div class="ptx-empty">No on-campus offer (or company close to one) is currently at risk of locking out other live applications.</div>')
        : (a =
            '<div class="ptx-empty">Tick “My college enforces a lock-in / one-offer placement policy” above to turn this on.</div>'),
      '<div class="ptx-card"><h3>🔒 Campus Lock-In Radar</h3><p class="ptx-muted">Tier-3 colleges often bar further drives once you clear enough rounds of — or accept — an on-campus offer. Flags that trade-off before you confirm.</p>' +
        a +
        "</div>"
    );
  }
  function Et(t) {
    return (
      '<div class="ptx-card"><h3>📡 On-Campus vs Off-Campus Conversion</h3><p class="ptx-muted">On-campus drives at tier-3 colleges skew toward mass recruiters &amp; service companies; off-campus effort (LinkedIn, referrals, job portals) is usually the only route to product/dream companies. This shows where your real results come from, not just where most applications sit.</p><div class="ptx-grid">' +
      [
        ["On-Campus", t.onCampus],
        ["Off-Campus", t.offCampus]
      ]
        .map(function (e) {
          var a = e[1];
          return (
            '<div class="ptx-card ptx-stat"><strong>' +
            a.successRate +
            "%</strong><span>" +
            e[0] +
            " success rate (" +
            a.total +
            " applied, " +
            a.offers +
            " offer(s))</span></div>"
          );
        })
        .join("") +
      "</div></div>"
    );
  }
  function It(t) {
    return (
      '<div class="ptx-card"><h3>💰 Service Bond Overview</h3><p class="ptx-muted">Mass recruiters &amp; service companies commonly attach a service bond to on-campus offers. Log the penalty on the Offers tab to see it here as a share of first-year CTC — no judgement made about what counts as high, just the number next to the offer.</p>' +
      (t.length
        ? '<div class="ptx-list">' +
          t
            .map(function (e) {
              return (
                '<div class="ptx-card ptx-row"><div><h4>' +
                n(e.company) +
                (e.bondPeriod ? ' <span class="ptx-muted">· ' + n(e.bondPeriod) + "</span>" : "") +
                '</h4><p class="ptx-muted">Bond penalty ₹' +
                n(e.bondPenalty.toLocaleString("en-IN")) +
                (e.ctcTotal ? " · CTC " + e.ctcTotal.toFixed(1) + " LPA" : " · CTC not logged") +
                "</p></div>" +
                (e.pctOfCtc != null
                  ? '<span class="ptx-badge">' + e.pctOfCtc + "% of first-year CTC</span>"
                  : '<span class="ptx-badge ptx-muted">CTC not logged</span>') +
                "</div>"
              );
            })
            .join("") +
          "</div>"
        : '<div class="ptx-empty">No offer has a bond penalty logged yet.</div>') +
      "</div>"
    );
  }
  function Lt(t) {
    return (
      '<div class="ptx-card"><h3>🧾 Off-Campus NOC Tracker</h3><p class="ptx-muted">Some colleges require a No Objection Certificate from the placement cell before continuing an off-campus process once you’re registered for on-campus drives. Flags any application already past the applied stage where you marked an NOC Required but not yet Granted.</p>' +
      (t.length
        ? '<div class="ptx-list">' +
          t
            .map(function (e) {
              return (
                '<div class="ptx-card ptx-row"><div><h4>' +
                n(e.company) +
                '</h4><p class="ptx-muted">Stage: ' +
                n(e.status) +
                '</p></div><span class="ptx-badge ptx-t3-warn">⚠️ NOC ' +
                n(e.nocStatus) +
                "</span></div>"
              );
            })
            .join("") +
          "</div>"
        : '<div class="ptx-empty">No application needs NOC follow-up right now.</div>') +
      "</div>"
    );
  }
  function Mt() {
    var t = Object.assign(
        { cgpa: null, activeBacklogs: 0, dreamExemptionCtc: null, lockInEnabled: !1 },
        u.settings.campusPolicy || {}
      ),
      e = u.applications || [];
    return (
      '<div class="ptx-card ptx-head"><div><h2>🎓 Tier-3 Reality</h2><p class="ptx-muted">Eligibility cutoffs, campus lock-in policy, service bonds, off-campus NOC status and on-campus vs off-campus conversion — the tier-3-specific gaps a generic pipeline tracker misses.</p></div></div>' +
      Ot(t) +
      Dt(g.eligibilityCheck(e, t)) +
      Nt(t, g.lockInWarnings(e, t)) +
      Lt(g.nocGaps(e)) +
      It(g.bondOverview(u.offers || [])) +
      Et(g.driveTypeSplit(e))
    );
  }
  function jt(t) {
    if (t === "tier3") return Mt();
    var e = w[t],
      a;
    if (t === "internships") {
      var i = c.query.toLowerCase(),
        s = c.iFilters;
      ((a = u[e.entity].filter(function (f) {
        var h =
          !i ||
          String(f.company || "")
            .toLowerCase()
            .indexOf(i) >= 0 ||
          String(f.role || "")
            .toLowerCase()
            .indexOf(i) >= 0;
        return (
          h &&
          (!s.payment || f.paymentType === s.payment) &&
          (!s.workMode || f.workMode === s.workMode) &&
          (!s.status || f.status === s.status)
        );
      })),
        (a = Q(a, c.iSort)));
    } else {
      var p = c.query.toLowerCase();
      a = u[e.entity].filter(function (f) {
        return !p || JSON.stringify(f).toLowerCase().indexOf(p) >= 0;
      });
    }
    var o = "Search " + e.title + (t === "internships" ? " by company or role" : ""),
      l =
        '<div class="ptx-card ptx-head"><div><h2>' +
        e.title +
        '</h2><p class="ptx-muted">' +
        a.length +
        ' record(s), linked through IDs where references are available.</p></div><button class="ptx-btn ptx-btn-primary" data-add="' +
        t +
        '">Add record</button></div><div class="ptx-card ptx-toolbar"><input type="search" data-search aria-label="' +
        n(o) +
        '" placeholder="' +
        n(o) +
        '" value="' +
        n(c.query) +
        '">' +
        (t === "internships" ? Y(c.iSort) : "") +
        '<button class="ptx-btn" data-export>Export</button><button class="ptx-btn" data-import>Import</button><input type="file" data-import-file accept="application/json" hidden></div>';
    if (t === "internships") l += X(c.iFilters) + $(a, c.filesOpenId);
    else if (t === "applications") {
      var x = [
        "Interested",
        "Preparing",
        "Applied",
        "Online Assessment",
        "Technical Interview",
        "HR Interview",
        "Final Round",
        "Offer",
        "Rejected"
      ];
      ((l += q(a)),
        (l += G(a)),
        (l += F(
          Object.keys(c.selected).filter(function (f) {
            return c.selected[f];
          })
        )),
        (l +=
          '<div class="ptx-kanban">' +
          x
            .map(function (f) {
              var h = a.filter(function (k) {
                return k.status === f;
              });
              return (
                '<div class="ptx-card ptx-column"><h4>' +
                f +
                ' <span class="ptx-badge">' +
                h.length +
                "</span></h4>" +
                h
                  .map(function (k) {
                    return U(k, c.filesOpenId, !!c.selected[k.id]);
                  })
                  .join("") +
                "</div>"
              );
            })
            .join("") +
          "</div>"),
        (l +=
          '<div class="ptx-card ptx-a-timeline-wrap"><h3>🕒 Color-coded Timeline</h3>' +
          _(a) +
          "</div>"));
    } else if (t === "sprints") {
      var d = ["Backlog", "Planned", "In Progress", "Blocked", "Testing", "Review", "Completed"];
      l +=
        '<div class="ptx-kanban">' +
        d
          .map(function (f) {
            var h = a.filter(function (k) {
              return k.status === f;
            });
            return (
              '<div class="ptx-card ptx-column"><h4>' +
              f +
              ' <span class="ptx-badge">' +
              h.length +
              "</span></h4>" +
              h
                .map(function (k) {
                  return L(e, k, t);
                })
                .join("") +
              "</div>"
            );
          })
          .join("") +
        "</div>";
    } else if (t === "offers") {
      var r = Object.assign({}, ft, u.settings.offerWeights || {});
      l += bt(a, r);
    } else {
      if (t === "mocks") return at(u.mockInterviews || []);
      if (t === "starStories") return rt(u.starStories || []);
      if (t === "rounds") return pt(u.applicationRounds || []);
      if (t === "contests") {
        var m =
          '<div class="ptx-card ptx-head"><div><h2>' +
          e.title +
          '</h2><p class="ptx-muted">' +
          a.length +
          ' contest(s) logged — tracks rating, rank, solved count and key learnings.</p></div><button class="ptx-btn ptx-btn-primary" data-add="' +
          t +
          '">Add contest</button></div><div class="ptx-card ptx-toolbar"><input type="search" data-search aria-label="Search contests" placeholder="Search contests…" value="' +
          n(c.query) +
          '"><button class="ptx-btn" data-export>Export</button><button class="ptx-btn" data-import>Import</button><input type="file" data-import-file accept="application/json" hidden></div>';
        return m + Pt(a);
      } else
        l +=
          '<div class="ptx-list">' +
          (a.length
            ? a
                .map(function (f) {
                  return L(e, f, t);
                })
                .join("")
            : '<div class="ptx-empty">No records yet. Add one instead of trusting memory, humanity’s least reliable database.</div>') +
          "</div>";
    }
    return l;
  }
  function Ht(t, e) {
    var a = w[t],
      i = e || {},
      s =
        t === "applications" &&
        b.TERMINAL_APPLICATION_STATUSES &&
        b.TERMINAL_APPLICATION_STATUSES.indexOf(i.status) >= 0;
    return (
      '<div class="ptx-modal" role="presentation"><div class="ptx-card ptx-dialog" role="dialog" aria-modal="true"><div class="ptx-head"><div><h2>' +
      (i.id ? "Edit " : "Add ") +
      n(a.title) +
      '</h2></div><button class="ptx-btn" data-close>Close</button></div>' +
      (s
        ? '<p class="ptx-muted ptx-wide ptx-a-locked-note">🔒 This application reached a final stage (' +
          n(i.status) +
          ") — the pipeline stage is locked. Other details like notes and feedback can still be edited.</p>"
        : "") +
      '<form class="ptx-form" data-form="' +
      t +
      '">' +
      a.fields
        .map(function (p) {
          var o = p[0],
            l = p[1],
            x = p[2],
            d = p[3],
            r = i[o] || "",
            m = s && o === "status";
          return x === "textarea"
            ? '<label class="ptx-field ptx-wide">' +
                l +
                '<textarea name="' +
                o +
                '">' +
                n(r) +
                "</textarea></label>"
            : x === "select"
              ? '<label class="ptx-field">' +
                l +
                '<select name="' +
                o +
                '"' +
                (m ? " disabled" : "") +
                '><option value="">Select</option>' +
                d
                  .split("|")
                  .map(function (f) {
                    return (
                      "<option" + (String(r) === f ? " selected" : "") + ">" + n(f) + "</option>"
                    );
                  })
                  .join("") +
                "</select></label>"
              : '<label class="ptx-field">' +
                l +
                '<input name="' +
                o +
                '" type="' +
                x +
                '" value="' +
                n(r) +
                '"' +
                (o === a.name ? " required" : "") +
                "></label>";
        })
        .join("") +
      '<div class="ptx-wide ptx-actions"><button class="ptx-btn ptx-btn-primary" type="submit">Save</button><button class="ptx-btn" type="button" data-close>Cancel</button></div><input type="hidden" name="id" value="' +
      n(i.id || "") +
      '"></form></div></div>'
    );
  }
  function y() {
    if (v) {
      var t = u.settings.activeTab || "overview";
      if (
        ((v.innerHTML =
          '<section class="ptx"><div class="ptx-card ptx-head"><div><h2>💼 Placement Tracker</h2><p class="ptx-muted">Applications, coding rounds, interview prep and engineering evidence in one workspace.</p></div></div><nav class="ptx-card ptx-tabs" data-wnav-adopt="true" aria-label="Placement Tracker modules">' +
          P.map(function (i) {
            return (
              '<button class="ptx-tab" data-tab="' +
              i[0] +
              '" aria-current="' +
              (t === i[0]) +
              '">' +
              i[1] +
              "</button>"
            );
          }).join("") +
          "</nav>" +
          (c.companyView ? ht(c.companyView) : t === "overview" ? mt() : jt(t)) +
          (c.form ? Ht(t, c.editing) : "") +
          "</section>"),
        Bt(t),
        (t === "internships" || t === "applications") && c.filesOpenId && window.__mountLocalFiles)
      ) {
        var e = v.querySelector('[data-lf-owner="' + CSS.escape(c.filesOpenId) + '"]'),
          a = t === "internships" ? "internship" : "application";
        e && window.__mountLocalFiles(e, a, c.filesOpenId);
      }
    }
  }
  function Bt(t) {
    v.querySelectorAll("[data-tab],[data-open-tab]").forEach(function (r) {
      r.onclick = function () {
        var m = r.getAttribute("data-tab") || r.getAttribute("data-open-tab");
        ((c.form = !1),
          (c.editing = null),
          (c.query = ""),
          (c.selected = {}),
          (c.companyView = null),
          C(m),
          y());
      };
    });
    var e = v.querySelector("[data-add]");
    (e &&
      (e.onclick = function () {
        ((c.form = !0), (c.editing = null), y());
      }),
      v.querySelectorAll("[data-close]").forEach(function (r) {
        r.onclick = function () {
          ((c.form = !1), (c.editing = null), y());
        };
      }));
    var a = v.querySelector("[data-search]");
    (a &&
      (a.oninput = function () {
        ((c.query = a.value), y());
      }),
      v.querySelectorAll("[data-edit]").forEach(function (r) {
        r.onclick = function () {
          var m = w[r.dataset.tab];
          ((c.editing =
            u[m.entity].find(function (f) {
              return f.id === r.dataset.edit;
            }) || null),
            (c.form = !0),
            y());
        };
      }),
      v.querySelectorAll("[data-copy-bullet]").forEach(function (r) {
        r.onclick = function () {
          var m = u.offers.find(function (h) {
              return h.id === r.dataset.copyBullet;
            }),
            f = m ? vt(m) : "";
          f &&
            xt(f).then(function () {
              var h = r.textContent;
              ((r.textContent = "✅"),
                setTimeout(function () {
                  r.textContent = h;
                }, 1200));
            });
        };
      }),
      v.querySelectorAll("[data-delete]").forEach(function (r) {
        r.onclick = function () {
          var m = w[r.dataset.tab];
          confirm("Delete this record?") &&
            (b.remove(u, m.entity, r.dataset.delete), (u = b.load()), y());
        };
      }));
    var i = v.querySelector("[data-form]");
    (i &&
      (i.onsubmit = function (r) {
        r.preventDefault();
        var m = i.dataset.form,
          f = w[m],
          h = {};
        if (
          (new FormData(i).forEach(function (_t, qt) {
            h[qt] = _t;
          }),
          m === "applications" && b.updateInterviewStage)
        ) {
          if (b.findDuplicateApplication) {
            var k = b.findDuplicateApplication(u, h.company, h.role, h.id || null);
            if (
              k &&
              !confirm(
                "You already have a live application for " +
                  (k.company || "this company") +
                  (k.role ? " (" + k.role + ")" : "") +
                  " — status: " +
                  (k.status || "Interested") +
                  `.

Save this as a separate application anyway?`
              )
            )
              return;
          }
          b.updateInterviewStage(u, h.id || null, h);
        } else {
          var Ut = b.upsert(u, f.entity, h);
          m === "contests" && !h.id && Rt(Ut || h);
        }
        ((u = b.load()), (c.form = !1), (c.editing = null), y());
      }),
      v.querySelectorAll("[data-dismiss-action]").forEach(function (r) {
        r.onclick = function () {
          (b.dismissAction(u, r.dataset.dismissAction), y());
        };
      }));
    var s = v.querySelector("[data-export]");
    s &&
      (s.onclick = function () {
        var r = new Blob([JSON.stringify(b.exportData(u), null, 2)], { type: "application/json" }),
          m = document.createElement("a");
        ((m.href = URL.createObjectURL(r)),
          (m.download = "placement-tracker-backup.json"),
          document.body.appendChild(m),
          m.click(),
          document.body.removeChild(m),
          setTimeout(function () {
            URL.revokeObjectURL(m.href);
          }, 1e3));
      });
    var p = v.querySelector("[data-import]"),
      o = v.querySelector("[data-import-file]");
    p &&
      o &&
      ((p.onclick = function () {
        o.click();
      }),
      (o.onchange = function () {
        var r = o.files[0];
        r &&
          r
            .text()
            .then(function (m) {
              ((u = b.importData(JSON.parse(m), "merge")), y());
            })
            .catch(function () {
              alert("Invalid Placement Tracker backup.");
            });
      }));
    var l = v.querySelector("[data-isort]");
    (l &&
      (l.onchange = function () {
        ((c.iSort = l.value), y());
      }),
      v.querySelectorAll("[data-ifilter-group]").forEach(function (r) {
        r.onclick = function () {
          var m = r.dataset.ifilterGroup,
            f = r.dataset.ifilterValue;
          ((c.iFilters[m] = c.iFilters[m] === f ? null : f), y());
        };
      }),
      v.querySelectorAll("[data-toggle-files]").forEach(function (r) {
        r.onclick = function () {
          var m = r.dataset.toggleFiles;
          ((c.filesOpenId = c.filesOpenId === m ? null : m), y());
        };
      }),
      v.querySelectorAll("[data-bulk-select]").forEach(function (r) {
        r.onchange = function () {
          var m = r.dataset.bulkSelect;
          (r.checked ? (c.selected[m] = !0) : delete c.selected[m], y());
        };
      }),
      v.querySelectorAll("[data-bulk-action]").forEach(function (r) {
        r.onclick = function () {
          var m = Object.keys(c.selected).filter(function (k) {
              return c.selected[k];
            }),
            f = r.dataset.bulkAction;
          if (f === "clear") {
            ((c.selected = {}), y());
            return;
          }
          if (m.length) {
            if (f === "delete") {
              if (
                !confirm("Delete " + m.length + " selected application(s)? This cannot be undone.")
              )
                return;
              m.forEach(function (k) {
                b.remove(u, "applications", k);
              });
            } else if (f === "withdraw" || f === "reject") {
              var h = f === "withdraw" ? "Withdrawn" : "Rejected";
              m.forEach(function (k) {
                b.updateInterviewStage(u, k, { status: h });
              });
            }
            ((u = b.load()), (c.selected = {}), y());
          }
        };
      }),
      v.querySelectorAll("[data-snooze-action]").forEach(function (r) {
        r.onclick = function () {
          (b.snoozeAction(u, r.dataset.snoozeAction, 3), y());
        };
      }));
    var x = v.querySelector("[data-t3-policy]");
    x &&
      x.querySelectorAll("input").forEach(function (r) {
        r.onchange = function () {
          ((u.settings.campusPolicy = u.settings.campusPolicy || {}),
            r.type === "checkbox"
              ? (u.settings.campusPolicy[r.name] = r.checked)
              : r.value === ""
                ? (u.settings.campusPolicy[r.name] = null)
                : (u.settings.campusPolicy[r.name] = Number(r.value)),
            b.save(u),
            y());
        };
      });
    var d = v.querySelector("[data-offer-weights]");
    (d &&
      d.querySelectorAll("input[type=range]").forEach(function (r) {
        r.oninput = function () {
          ((u.settings.offerWeights = u.settings.offerWeights || {}),
            (u.settings.offerWeights[r.name] = Number(r.value)),
            b.save(u),
            y());
        };
      }),
      v.querySelectorAll("[data-star-expand]").forEach(function (r) {
        r.onclick = function () {
          var m = r.dataset.starExpand;
          ((c.starExpanded = c.starExpanded === m ? null : m), y());
        };
      }),
      v.querySelectorAll("[data-round-expand]").forEach(function (r) {
        r.onclick = function () {
          var m = r.dataset.roundExpand;
          ((c.roundExpanded = c.roundExpanded === m ? null : m), y());
        };
      }),
      v.querySelectorAll("[data-company-view]").forEach(function (r) {
        r.onclick = function () {
          r.dataset.companyView && ((c.companyView = r.dataset.companyView), y());
        };
      }),
      v.querySelectorAll("[data-company-back]").forEach(function (r) {
        r.onclick = function () {
          ((c.companyView = null), y());
        };
      }),
      v.querySelectorAll("[data-company-edit]").forEach(function (r) {
        r.onclick = function () {
          var m = r.dataset.companyEditTab,
            f = w[m];
          f &&
            ((c.editing =
              u[f.entity].find(function (h) {
                return h.id === r.dataset.companyEdit;
              }) || null),
            (c.form = !0),
            (c.companyView = null),
            C(m),
            y());
        };
      }));
  }
})();
