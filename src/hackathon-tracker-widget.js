(function () {
  "use strict";
  if (window.__ARISE_HACKATHON_TRACKER__) return;
  window.__ARISE_HACKATHON_TRACKER__ = !0;
  var Te = "hackathonTrackerV1",
    Oe = "hackathonPipelineV1",
    Ae = ["Winner", "Finalist", "Participant"],
    Ee = [
      "id",
      "name",
      "date",
      "organizer",
      "teamName",
      "teamMembers",
      "myRole",
      "rank",
      "totalTeams",
      "hoursWorked",
      "satisfaction",
      "position",
      "prizeMoney",
      "projectDescription",
      "technologiesUsed",
      "technicalChallenges",
      "biggestMistake",
      "biggestLearning",
      "whatWouldImprove",
      "githubRepo",
      "liveDemo",
      "presentationLink",
      "certificateLink",
      "mode",
      "venueCity",
      "registrationFee",
      "organizerType",
      "problemStatementTheme",
      "internalRoundStatus",
      "odStatus",
      "odNote",
      "pipelineId",
      "createdAt",
      "updatedAt"
    ],
    nt = [
      { key: "date-desc", label: "Date (Newest first)" },
      { key: "date-asc", label: "Date (Oldest first)" },
      { key: "rank-asc", label: "Rank (Best first)" },
      { key: "prize-desc", label: "Prize Money (High to low)" },
      { key: "satisfaction-desc", label: "Satisfaction (High to low)" },
      { key: "name-asc", label: "Name (A-Z)" }
    ],
    Ce = [
      ["whyNotWin", "Why We Didn't Win"],
      ["biggestTechnicalMistake", "Biggest Technical Mistake"],
      ["biggestPlanningMistake", "Biggest Planning Mistake"],
      ["biggestSuccess", "Biggest Success"],
      ["whatToImprove", "What Should Improve Next Time"]
    ],
    Y = [
      ["innovation", "Innovation & Creativity"],
      ["technical", "Technical Execution"],
      ["design", "UI/UX & Design"],
      ["impact", "Impact & Practicality"],
      ["presentation", "Presentation & Pitch"]
    ],
    Re = ["Online", "Offline"],
    Le = ["Corporate", "College/University", "Government/PSU", "Community/Nonprofit"],
    Ne = ["Internal Round", "Nominated to Nationals", "Selected for Nationals", "Not Selected"],
    fe = ["Not Needed", "Requested", "Approved", "Rejected"],
    it = {
      "Not Needed": { tone: "flat" },
      Requested: { tone: "warning" },
      Approved: { tone: "success" },
      Rejected: { tone: "danger" }
    },
    De = 85,
    ot = [
      {
        key: "first",
        icon: "🚀",
        label: "First Hackathon",
        test: function (e) {
          return e.total >= 1;
        }
      },
      {
        key: "three",
        icon: "🔥",
        label: "3 Hackathons",
        test: function (e) {
          return e.total >= 3;
        }
      },
      {
        key: "five",
        icon: "💪",
        label: "5 Hackathons",
        test: function (e) {
          return e.total >= 5;
        }
      },
      {
        key: "ten",
        icon: "🏔️",
        label: "10 Hackathons",
        test: function (e) {
          return e.total >= 10;
        }
      },
      {
        key: "firstwin",
        icon: "🏆",
        label: "First Win",
        test: function (e) {
          return e.wins >= 1;
        }
      },
      {
        key: "prize",
        icon: "💰",
        label: "Prize Winner",
        test: function (e) {
          return e.totalPrize > 0;
        }
      },
      {
        key: "reflective",
        icon: "📝",
        label: "Reflective Builder",
        test: function (e) {
          return e.postmortemCount >= 3;
        }
      },
      {
        key: "self-aware",
        icon: "🧑‍⚖️",
        label: "Self-Aware",
        test: function (e) {
          return e.scorecardCount >= 3;
        }
      },
      {
        key: "repeat",
        icon: "🔁",
        label: "Repeat Player",
        test: function (e) {
          return e.repeatOrganizer;
        }
      },
      {
        key: "marathon",
        icon: "⏱️",
        label: "100+ Hours Logged",
        test: function (e) {
          return e.totalHours >= 100;
        }
      }
    ],
    R = null,
    J = null;
  function st() {
    J && (clearTimeout(J), (J = null));
  }
  var u = {
      formOpen: !1,
      editingId: null,
      expandedIds: {},
      analyticsOpen: !0,
      filterOrg: [],
      filterTech: [],
      filterYear: [],
      searchQuery: "",
      sortBy: "date-desc",
      duplicateOfId: null,
      selectedIds: {}
    },
    lt = 5e3,
    D = null;
  function ge() {
    D && D.timerId && clearTimeout(D.timerId);
  }
  function je(e) {
    (ge(),
      (D = { items: e, timerId: null }),
      (D.timerId = setTimeout(function () {
        ((D = null), y());
      }, lt)));
  }
  function dt(e, t) {
    je([{ rec: e, index: t }]);
  }
  function Pe(e, t) {
    var a = e.slice(),
      n = t.slice().sort(function (r, i) {
        return r.index - i.index;
      });
    return (
      n.forEach(function (r) {
        var i = Math.max(0, Math.min(r.index, a.length));
        a.splice(i, 0, r.rec);
      }),
      a
    );
  }
  function ct() {
    D && (ge(), N(Pe(E(), D.items)), (D = null));
  }
  var C = null;
  ((window.__mountHackathonTracker = function (e) {
    e &&
      (ma(),
      (R = e),
      (u.formOpen = !1),
      (u.editingId = null),
      (u.duplicateOfId = null),
      (u.selectedIds = {}),
      (C = null),
      y());
  }),
    (window.__unmountHackathonTracker = function (e) {
      R === e &&
        (ge(), st(), (D = null), (C = null), (u.selectedIds = {}), (R.innerHTML = ""), (R = null));
    }),
    window.__ARISE_STORAGE_WATCH_BUS__ &&
      window.__ARISE_STORAGE_WATCH_BUS__.watch(Oe, function () {
        R && y();
      }));
  var ve = null;
  function we() {
    return (
      ve === null &&
        window.AriseWidgetNav &&
        window.AriseWidgetNav.create &&
        (ve = window.AriseWidgetNav.create({
          storageKey: "arise-widget-nav-hackathon",
          sections: [
            { id: "overview", label: "Overview", icon: "🏠" },
            { id: "hackathons", label: "Hackathons", icon: "🚀" },
            { id: "pipeline", label: "Pipeline", icon: "📥" },
            { id: "expenses", label: "Expenses", icon: "💰" },
            { id: "timeline", label: "Timeline", icon: "🗓️" },
            { id: "team", label: "Team", icon: "👥" },
            { id: "prizes", label: "Prizes", icon: "🏆" },
            { id: "funnel", label: "Funnel", icon: "📊" }
          ]
        })),
      ve
    );
  }
  function ut() {
    var e = we();
    return e ? e.navHtml() : "";
  }
  function U(e, t) {
    var a = we();
    return a ? a.panelWrap(e, t) : typeof t == "function" ? t() : t;
  }
  function ht() {
    var e = we();
    e && e.wire(R);
  }
  function f(e) {
    return String(e ?? "").replace(/[&<>"']/g, function (t) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[t];
    });
  }
  function v(e) {
    return f(e).replace(/`/g, "&#96;");
  }
  function re() {
    return "hk_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 9);
  }
  function be(e) {
    var t = parseInt(e, 10);
    return isNaN(t) ? null : t;
  }
  function _e(e) {
    if (e === "" || e == null) return null;
    var t = parseFloat(e);
    return isNaN(t) || t < 0 ? null : t;
  }
  function mt(e) {
    if (e === "" || e == null) return null;
    var t = parseFloat(e);
    return isNaN(t) || t <= 0 ? null : t;
  }
  function pt(e) {
    if (e === "" || e == null) return null;
    var t = parseInt(e, 10);
    return isNaN(t) ? null : t < 1 ? 1 : t > 10 ? 10 : t;
  }
  function K(e) {
    if (!e) return !0;
    try {
      var t = new URL(e);
      return t.protocol === "http:" || t.protocol === "https:";
    } catch {
      return !1;
    }
  }
  function X(e) {
    return String(e.technologiesUsed || "")
      .split(",")
      .map(function (t) {
        return t.trim();
      })
      .filter(Boolean);
  }
  function ye(e) {
    if (!e) return "—";
    try {
      var t = new Date(e + "T00:00:00");
      return isNaN(t.getTime())
        ? "—"
        : t.toLocaleDateString(void 0, { day: "numeric", month: "short", year: "numeric" });
    } catch {
      return "—";
    }
  }
  function ne(e) {
    if (e == null) return "₹0";
    try {
      return "₹" + e.toLocaleString(void 0, { maximumFractionDigits: 2 });
    } catch {
      return "₹" + e;
    }
  }
  function ft(e) {
    if (e == null) return "";
    var t = Math.round(e * 100) / 100;
    return t + " hr" + (t === 1 ? "" : "s");
  }
  function ke() {
    var e = new Date();
    function t(a) {
      return a < 10 ? "0" + a : "" + a;
    }
    return e.getFullYear() + "-" + t(e.getMonth() + 1) + "-" + t(e.getDate());
  }
  function We(e, t, a) {
    var n = new Blob([e], { type: a }),
      r = URL.createObjectURL(n),
      i = document.createElement("a");
    ((i.href = r),
      (i.download = t),
      document.body.appendChild(i),
      i.click(),
      setTimeout(function () {
        (document.body.removeChild(i), URL.revokeObjectURL(r));
      }, 1e3));
  }
  function Be(e) {
    var t = e == null ? "" : String(e);
    return (/[",\r\n]/.test(t) && (t = '"' + t.replace(/"/g, '""') + '"'), t);
  }
  function gt(e) {
    for (var t = [], a = [], n = "", r = !1, i = 0; i < e.length; i++) {
      var o = e[i];
      r
        ? o === '"'
          ? e[i + 1] === '"'
            ? ((n += '"'), i++)
            : (r = !1)
          : (n += o)
        : o === '"'
          ? (r = !0)
          : o === ","
            ? (a.push(n), (n = ""))
            : o === "\r" ||
              (o ===
              `
`
                ? (a.push(n), t.push(a), (a = []), (n = ""))
                : (n += o));
    }
    if (
      ((n.length || a.length) && (a.push(n), t.push(a)),
      (t = t.filter(function (g) {
        return !(g.length === 1 && String(g[0]).trim() === "");
      })),
      !t.length)
    )
      return [];
    for (
      var s = t[0].map(function (g) {
          return String(g ?? "").trim();
        }),
        d = [],
        m = 1;
      m < t.length;
      m++
    ) {
      var p = {};
      (s.forEach(function (g, S) {
        p[g] = t[m][S];
      }),
        d.push(p));
    }
    return d;
  }
  function ie(e) {
    return {
      id: e.id,
      name: e.name || "",
      date: e.date || "",
      organizer: e.organizer || "",
      teamName: e.teamName || "",
      teamMembers: e.teamMembers === "" || e.teamMembers == null ? null : be(e.teamMembers),
      myRole: e.myRole || "",
      rank: e.rank === "" || e.rank == null ? null : be(e.rank),
      totalTeams: e.totalTeams === "" || e.totalTeams == null ? null : be(e.totalTeams),
      hoursWorked: e.hoursWorked === "" || e.hoursWorked == null ? null : mt(e.hoursWorked),
      satisfaction: e.satisfaction === "" || e.satisfaction == null ? null : pt(e.satisfaction),
      projectDescription: e.projectDescription || "",
      technologiesUsed: e.technologiesUsed || "",
      technicalChallenges: e.technicalChallenges || "",
      biggestMistake: e.biggestMistake || "",
      biggestLearning: e.biggestLearning || "",
      whatWouldImprove: e.whatWouldImprove || "",
      position: Ae.indexOf(e.position) !== -1 ? e.position : "",
      prizeMoney: e.prizeMoney === "" || e.prizeMoney == null ? null : _e(e.prizeMoney),
      githubRepo: (K(e.githubRepo) && e.githubRepo) || "",
      liveDemo: (K(e.liveDemo) && e.liveDemo) || "",
      presentationLink: (K(e.presentationLink) && e.presentationLink) || "",
      certificateLink: (K(e.certificateLink) && e.certificateLink) || "",
      mode: Re.indexOf(e.mode) !== -1 ? e.mode : "",
      venueCity: e.venueCity || "",
      registrationFee:
        e.registrationFee === "" || e.registrationFee == null ? null : _e(e.registrationFee),
      organizerType: Le.indexOf(e.organizerType) !== -1 ? e.organizerType : "",
      problemStatementTheme: e.problemStatementTheme || "",
      internalRoundStatus: Ne.indexOf(e.internalRoundStatus) !== -1 ? e.internalRoundStatus : "",
      odStatus: fe.indexOf(e.odStatus) !== -1 ? e.odStatus : "",
      odNote: e.odNote || "",
      interviewMentions: Array.isArray(e.interviewMentions)
        ? e.interviewMentions
            .filter(function (t) {
              return t && typeof t == "object";
            })
            .map(function (t) {
              return {
                id: t.id || re(),
                company: String(t.company || "").trim(),
                note: String(t.note || "").trim(),
                createdAt: t.createdAt || new Date().toISOString()
              };
            })
            .filter(function (t) {
              return t.company;
            })
        : [],
      pipelineId: e.pipelineId || null,
      xpOutcomeAwarded: !!e.xpOutcomeAwarded,
      createdAt: e.createdAt,
      updatedAt: e.updatedAt,
      postmortem:
        e.postmortem && typeof e.postmortem == "object"
          ? {
              whyNotWin: e.postmortem.whyNotWin || "",
              biggestTechnicalMistake: e.postmortem.biggestTechnicalMistake || "",
              biggestPlanningMistake: e.postmortem.biggestPlanningMistake || "",
              biggestSuccess: e.postmortem.biggestSuccess || "",
              whatToImprove: e.postmortem.whatToImprove || ""
            }
          : null
    };
  }
  function E() {
    try {
      var e = localStorage.getItem(Te);
      if (!e) return [];
      var t = JSON.parse(e);
      return Array.isArray(t) ? t.map(ie) : [];
    } catch {
      return [];
    }
  }
  function N(e) {
    try {
      localStorage.setItem(Te, JSON.stringify(e));
    } catch {}
  }
  function de(e) {
    var t = E(),
      a = t.findIndex(function (i) {
        return i.id === e.id;
      }),
      n = a === -1;
    if (n) ((e.xpOutcomeAwarded = Fe(e.position)), t.unshift(e));
    else {
      var r = t[a];
      (!r.xpOutcomeAwarded && Fe(e.position)
        ? (wt(e), (e.xpOutcomeAwarded = !0))
        : (e.xpOutcomeAwarded = r.xpOutcomeAwarded),
        (t[a] = e));
    }
    return (N(t), n && vt(e), t);
  }
  function Fe(e) {
    return e === "Winner" || e === "Finalist";
  }
  function xe(e) {
    var t = 0;
    return (
      e.position === "Winner" ? (t += 20) : e.position === "Finalist" && (t += 10),
      e.prizeMoney && Number(e.prizeMoney) > 0 && (t += 5),
      Math.min(25, t)
    );
  }
  function vt(e) {
    try {
      window.__XP_ENGINE__ &&
        typeof window.__XP_ENGINE__.certificateXP == "function" &&
        window.__XP_ENGINE__.certificateXP(
          { category: "Hackathon", title: e.name || "Hackathon" },
          xe(e)
        );
    } catch {}
  }
  function wt(e) {
    try {
      window.__XP_ENGINE__ &&
        typeof window.__XP_ENGINE__.certificateXP == "function" &&
        window.__XP_ENGINE__.certificateXP(
          { category: "Hackathon", title: (e.name || "Hackathon") + " — result confirmed" },
          xe(e)
        );
    } catch {}
  }
  function Q(e, t) {
    return (
      (e = String(e || "").trim()),
      (t = t || 160),
      e.length > t ? e.slice(0, t).trim() + "…" : e
    );
  }
  function bt(e) {
    var t = e.position === "Winner",
      a =
        e.rank && e.totalTeams
          ? "ranked #" + e.rank + " of " + e.totalTeams + " teams"
          : e.rank
            ? "ranked #" + e.rank
            : "",
      n = t
        ? "We won this one — no loss to analyze here."
        : (e.technicalChallenges || e.biggestMistake
            ? [
                e.technicalChallenges
                  ? "a technical hurdle (" + Q(e.technicalChallenges) + ")"
                  : "",
                e.biggestMistake ? "a noted mistake (" + Q(e.biggestMistake) + ")" : ""
              ]
                .filter(Boolean)
                .join(" and ")
            : "No specific blocker was logged") + (t ? "" : a ? "; we finished " + a + "." : "."),
      r = e.biggestMistake
        ? Q(e.biggestMistake)
        : e.technicalChallenges
          ? "Possibly the challenge we hit: " + Q(e.technicalChallenges)
          : "No technical mistake was recorded for this hackathon.",
      i = e.hoursWorked,
      o = e.satisfaction,
      s = e.teamMembers,
      d =
        i && o && i >= 24 && o <= 5
          ? "Likely over-committed hours (" +
            i +
            " hrs logged) without a clear plan — satisfaction only " +
            o +
            "/10."
          : s && s <= 2
            ? "A small team (" + s + " members) may have stretched scope and planning thin."
            : "No specific planning mistake was recorded — consider logging one next time.",
      m = e.biggestLearning
        ? Q(e.biggestLearning)
        : e.position
          ? "Reached " +
            e.position +
            " position" +
            (e.prizeMoney ? " and won ₹" + e.prizeMoney : "") +
            "."
          : e.prizeMoney
            ? "Won prize money of ₹" + e.prizeMoney + "."
            : "Shipped a working project within the hackathon timeframe.",
      p = e.whatWouldImprove
        ? Q(e.whatWouldImprove)
        : "Tighten scope earlier and start testing sooner next time.";
    return {
      whyNotWin: n,
      biggestTechnicalMistake: r,
      biggestPlanningMistake: d,
      biggestSuccess: m,
      whatToImprove: p
    };
  }
  function yt(e) {
    var t = bt(e),
      a = e.postmortem || {};
    return {
      whyNotWin: a.whyNotWin || t.whyNotWin,
      biggestTechnicalMistake: a.biggestTechnicalMistake || t.biggestTechnicalMistake,
      biggestPlanningMistake: a.biggestPlanningMistake || t.biggestPlanningMistake,
      biggestSuccess: a.biggestSuccess || t.biggestSuccess,
      whatToImprove: a.whatToImprove || t.whatToImprove
    };
  }
  function kt(e) {
    return e.postmortem
      ? Ce.every(function (t) {
          return String(e.postmortem[t[0]] || "").trim();
        })
      : !1;
  }
  function xt(e, t, a) {
    var n = E(),
      r = n.find(function (i) {
        return i.id === e;
      });
    r &&
      ((r.postmortem = r.postmortem && typeof r.postmortem == "object" ? r.postmortem : {}),
      (r.postmortem[t] = a),
      (r.updatedAt = new Date().toISOString()),
      N(n));
  }
  function St(e) {
    var t = E(),
      a = t.find(function (n) {
        return n.id === e;
      });
    a && ((a.postmortem = null), (a.updatedAt = new Date().toISOString()), N(t));
  }
  function He(e, t, a) {
    if (((t = String(t || "").trim()), !!t)) {
      var n = E(),
        r = n.find(function (i) {
          return i.id === e;
        });
      r &&
        ((r.interviewMentions = Array.isArray(r.interviewMentions) ? r.interviewMentions : []),
        r.interviewMentions.push({
          id: re(),
          company: t,
          note: String(a || "").trim(),
          createdAt: new Date().toISOString()
        }),
        (r.updatedAt = new Date().toISOString()),
        N(n));
    }
  }
  function qe(e, t) {
    var a = E(),
      n = a.find(function (r) {
        return r.id === e;
      });
    !n ||
      !Array.isArray(n.interviewMentions) ||
      ((n.interviewMentions = n.interviewMentions.filter(function (r) {
        return r.id !== t;
      })),
      (n.updatedAt = new Date().toISOString()),
      N(a));
  }
  function Mt(e) {
    var t = yt(e);
    return (
      '<div class="htw-pm" data-pm-id="' +
      v(e.id) +
      '"><div class="htw-pm-header"><span class="htw-pm-title">🤖 AI Postmortem</span><button type="button" class="htw-btn htw-btn-secondary" data-act="pm-regen" data-id="' +
      v(e.id) +
      '" title="Regenerate from hackathon data">↻ Regenerate</button></div><div class="htw-pm-grid">' +
      Ce.map(function (a) {
        return (
          '<label class="htw-field htw-field-full"><span>' +
          f(a[1]) +
          '</span><textarea class="htw-pm-input" data-act="pm-field" data-id="' +
          v(e.id) +
          '" data-field="' +
          a[0] +
          '" maxlength="2000" rows="2">' +
          f(t[a[0]]) +
          "</textarea></label>"
        );
      }).join("") +
      "</div></div>"
    );
  }
  function zt(e) {
    var t = Array.isArray(e.interviewMentions) ? e.interviewMentions : [],
      a = t.length
        ? '<div class="htw-mileage-list">' +
          t
            .map(function (n) {
              return (
                '<span class="htw-mileage-chip">🎯 ' +
                f(n.company) +
                (n.note
                  ? ' <span class="htw-mileage-note" title="' + v(n.note) + '">ⓘ</span>'
                  : "") +
                '<button type="button" class="htw-mileage-remove" data-act="remove-mention" data-id="' +
                v(e.id) +
                '" data-mention-id="' +
                v(n.id) +
                '" title="Remove">✕</button></span>'
              );
            })
            .join("") +
          "</div>"
        : '<div class="htw-ad-insight-empty">Not mentioned in an interview yet — tag it below the first time it comes up.</div>';
    return (
      '<div class="htw-mileage" data-mileage-id="' +
      v(e.id) +
      '"><div class="htw-pm-header"><span class="htw-pm-title">🎯 Interview Mileage</span></div>' +
      a +
      '<div class="htw-mileage-form"><input type="text" class="htw-mileage-company" data-id="' +
      v(e.id) +
      '" maxlength="120" placeholder="Company name, e.g. TCS"><input type="text" class="htw-mileage-note" data-id="' +
      v(e.id) +
      '" maxlength="200" placeholder="What came up? (optional)"><button type="button" class="htw-btn htw-btn-secondary" data-act="add-mention" data-id="' +
      v(e.id) +
      '">+ Tag</button></div></div>'
    );
  }
  function It(e, t, a) {
    var n = Y.some(function (s) {
      return s[0] === t;
    });
    if (n) {
      var r = parseInt(a, 10);
      if (r >= 1 && r <= 5) {
        var i = E(),
          o = i.find(function (s) {
            return s.id === e;
          });
        o &&
          ((o.scorecard = o.scorecard && typeof o.scorecard == "object" ? o.scorecard : {}),
          o.scorecard[t] === r ? delete o.scorecard[t] : (o.scorecard[t] = r),
          (o.updatedAt = new Date().toISOString()),
          N(i));
      }
    }
  }
  function Tt(e) {
    var t = e.scorecard;
    if (!t || typeof t != "object") return null;
    var a = Y.map(function (n) {
      return t[n[0]];
    }).filter(function (n) {
      return n >= 1 && n <= 5;
    });
    return a.length
      ? Math.round(
          (a.reduce(function (n, r) {
            return n + r;
          }, 0) /
            a.length) *
            10
        ) / 10
      : null;
  }
  function Ue(e) {
    var t = e.scorecard;
    return t
      ? Y.every(function (a) {
          return t[a[0]] >= 1 && t[a[0]] <= 5;
        })
      : !1;
  }
  function Ot(e) {
    var t = e.scorecard && typeof e.scorecard == "object" ? e.scorecard : {},
      a = Tt(e),
      n = Y.map(function (r) {
        for (var i = r[0], o = r[1], s = t[i] || 0, d = "", m = 1; m <= 5; m++)
          d +=
            '<button type="button" class="htw-sc-star' +
            (m <= s ? " htw-sc-star-filled" : "") +
            '" data-act="sc-star" data-id="' +
            v(e.id) +
            '" data-field="' +
            i +
            '" data-value="' +
            m +
            '" title="' +
            o +
            ": " +
            m +
            '/5" aria-label="' +
            v(o) +
            ": " +
            m +
            ' of 5 stars">' +
            (m <= s ? "★" : "☆") +
            "</button>";
        return (
          '<div class="htw-sc-row"><span class="htw-sc-label">' +
          f(o) +
          '</span><span class="htw-sc-stars">' +
          d +
          "</span></div>"
        );
      }).join("");
    return (
      '<div class="htw-sc" data-sc-id="' +
      v(e.id) +
      '"><div class="htw-pm-header"><span class="htw-pm-title">🧑‍⚖️ Judge Scorecard' +
      (a != null ? ' <span class="htw-sc-avg">' + a + "/5</span>" : "") +
      '</span></div><div class="htw-sc-sub">Rate your own project the way a judge would — right after the demo, while it’s still fresh.</div>' +
      n +
      "</div>"
    );
  }
  function At(e) {
    var t = e.myRole ? e.myRole : "Contributor",
      a = X(e),
      n = a.length ? " using " + a.slice(0, 4).join(", ") : "",
      r =
        e.rank != null && e.totalTeams != null
          ? " placing #" + e.rank + " of " + e.totalTeams + " teams"
          : e.position
            ? " achieving " + e.position + " position"
            : "",
      i =
        e.prizeMoney != null && e.prizeMoney > 0
          ? " and winning ₹" + e.prizeMoney.toLocaleString() + " in prizes"
          : "",
      o = e.name || "a hackathon";
    return "Built a project as " + t + n + " at " + o + r + i + ".";
  }
  function Et(e) {
    return new Promise(function (t) {
      var a = function () {
        try {
          var n = document.createElement("textarea");
          ((n.value = e),
            (n.style.position = "fixed"),
            (n.style.opacity = "0"),
            document.body.appendChild(n),
            n.focus(),
            n.select(),
            document.execCommand("copy"),
            document.body.removeChild(n));
        } catch {}
        t();
      };
      navigator.clipboard && navigator.clipboard.writeText
        ? navigator.clipboard.writeText(e).then(t).catch(a)
        : a();
    });
  }
  function Se(e) {
    return e.rank != null && e.rank >= 1 && e.totalTeams != null && e.totalTeams > 0
      ? 100 * Math.max(0, Math.min(1, 1 - (Math.min(e.rank, e.totalTeams) - 1) / e.totalTeams))
      : e.rank != null && e.rank >= 1
        ? e.rank <= 1
          ? 100
          : e.rank <= 3
            ? 85
            : e.rank <= 10
              ? 60
              : 35
        : null;
  }
  function W(e) {
    var t = [],
      a = Se(e);
    if ((a != null && t.push({ w: 45, s: a }), e.teamMembers != null && e.teamMembers > 0)) {
      var n = e.teamMembers,
        r = n >= 3 && n <= 5 ? 100 : n === 2 || n === 6 ? 75 : n === 1 || n === 7 ? 55 : 40;
      t.push({ w: 15, s: r });
    }
    var i = X(e);
    if (i.length) {
      var o = i.length,
        s = o >= 3 && o <= 6 ? 100 : o === 2 || o === 7 ? 75 : 55;
      t.push({ w: 15, s });
    }
    if (e.hoursWorked != null && e.hoursWorked > 0) {
      var d = e.hoursWorked,
        m = d >= 24 && d <= 48 ? 100 : d >= 12 && d < 72 ? 75 : 50;
      t.push({ w: 15, s: m });
    }
    if (
      (e.satisfaction != null &&
        t.push({ w: 10, s: (Math.max(0, Math.min(10, e.satisfaction)) / 10) * 100 }),
      !t.length)
    )
      return null;
    var p = t.reduce(function (S, x) {
        return S + x.w;
      }, 0),
      g = t.reduce(function (S, x) {
        return S + x.w * x.s;
      }, 0);
    return Math.round(Math.max(0, Math.min(100, g / p)));
  }
  function Ge(e) {
    return String(e || "")
      .toLowerCase()
      .trim()
      .replace(/\s+/g, " ");
  }
  function Ct(e, t) {
    var a = new Date(e + "T00:00:00"),
      n = new Date(t + "T00:00:00");
    return isNaN(a.getTime()) || isNaN(n.getTime())
      ? null
      : Math.abs(a.getTime() - n.getTime()) / 864e5;
  }
  function Me(e, t, a, n) {
    var r = Ge(t);
    if (!r) return null;
    for (var i = 0; i < e.length; i++) {
      var o = e[i];
      if (!(n && o.id === n) && Ge(o.name) === r) {
        if (!a || !o.date) return o;
        var s = Ct(a, o.date);
        if (s != null && s <= 3) return o;
      }
    }
    return null;
  }
  function Rt(e) {
    var t = e
      .filter(function (o) {
        return o.hoursWorked > 0 && o.prizeMoney > 0;
      })
      .map(function (o) {
        return { name: o.name || "Hackathon", rate: o.prizeMoney / o.hoursWorked };
      })
      .sort(function (o, s) {
        return s.rate - o.rate;
      });
    if (t.length) {
      var a = t[0],
        n = "₹" + Math.round(a.rate).toLocaleString();
      return (
        '<div class="htw-ad-insight-body">' +
        f(a.name) +
        '</div><div class="htw-ad-metric-sub">' +
        n +
        "/hr — best prize-to-effort ratio" +
        (t.length > 1 ? " across " + t.length + " paid hackathons" : "") +
        "</div>"
      );
    }
    var r = e
      .filter(function (o) {
        return o.hoursWorked > 0 && W(o) != null;
      })
      .map(function (o) {
        return { name: o.name || "Hackathon", rate: W(o) / o.hoursWorked };
      })
      .sort(function (o, s) {
        return s.rate - o.rate;
      });
    if (r.length) {
      var i = r[0];
      return (
        '<div class="htw-ad-insight-body">' +
        f(i.name) +
        '</div><div class="htw-ad-metric-sub">' +
        Math.round(i.rate * 10) / 10 +
        " score pts/hr — most efficient use of your time so far</div>"
      );
    }
    return '<div class="htw-ad-insight-empty">Log hours worked (plus prize money or rank) to see time ROI.</div>';
  }
  function Lt(e) {
    var t = e.filter(Ue);
    if (!t.length)
      return '<div class="htw-ad-insight-empty">Fill in a Judge Scorecard on a couple of hackathons to see your skill radar.</div>';
    var a = {},
      n = {};
    (Y.forEach(function (s) {
      ((a[s[0]] = 0), (n[s[0]] = 0));
    }),
      t.forEach(function (s) {
        Y.forEach(function (d) {
          var m = s.scorecard[d[0]];
          m >= 1 && m <= 5 && ((a[d[0]] += m), n[d[0]]++);
        });
      }));
    var r = Y.map(function (s) {
      return { key: s[0], label: s[1], avg: n[s[0]] ? a[s[0]] / n[s[0]] : null };
    }).filter(function (s) {
      return s.avg != null;
    });
    if (!r.length)
      return '<div class="htw-ad-insight-empty">Fill in a Judge Scorecard on a couple of hackathons to see your skill radar.</div>';
    var i = r.slice().sort(function (s, d) {
        return s.avg - d.avg;
      })[0],
      o = r.slice().sort(function (s, d) {
        return d.avg - s.avg;
      })[0];
    return (
      '<div class="htw-ad-insight-body">Weakest: ' +
      f(i.label) +
      " (" +
      Math.round(i.avg * 10) / 10 +
      '/5)</div><div class="htw-ad-metric-sub">Strongest: ' +
      f(o.label) +
      " (" +
      Math.round(o.avg * 10) / 10 +
      "/5) — from " +
      t.length +
      " self-scored hackathon" +
      (t.length === 1 ? "" : "s") +
      "</div>"
    );
  }
  function Nt(e, t) {
    var a = 25;
    if (t >= a)
      return (
        '<div class="htw-ad-insight-body">Goal reached! 🎉</div><div class="htw-ad-metric-sub">You’ve logged ' +
        t +
        " of " +
        a +
        " hackathons.</div>"
      );
    var n = e
      .filter(function (g) {
        return g.date;
      })
      .map(function (g) {
        return g.date;
      })
      .sort();
    if (n.length < 2)
      return '<div class="htw-ad-insight-empty">Log dates on at least 2 hackathons to see your pace projection.</div>';
    var r = new Date(n[0]),
      i = new Date(n[n.length - 1]),
      o = (i - r) / 864e5;
    if (o <= 0)
      return '<div class="htw-ad-insight-empty">Log a wider date range to see your pace projection.</div>';
    var s = t / (o / 30),
      d = a - t,
      m = s > 0 ? Math.ceil(d / s) : null,
      p = Math.round(s * 10) / 10;
    return (
      '<div class="htw-ad-insight-body">' +
      p +
      ' hackathons / month</div><div class="htw-ad-metric-sub">' +
      (m != null
        ? "At this pace, ~" + m + " month" + (m === 1 ? "" : "s") + " to reach the 25 goal."
        : "Log more dated hackathons to project a finish date.") +
      "</div>"
    );
  }
  function Dt(e) {
    var t = {};
    e.forEach(function (r) {
      var i = String(r.organizer || "").trim();
      if (i) {
        var o = i.toLowerCase(),
          s = W(r);
        (t[o] || (t[o] = { name: i, count: 0, scores: [] }),
          t[o].count++,
          s != null && t[o].scores.push(s));
      }
    });
    var a = Object.keys(t)
      .map(function (r) {
        return t[r];
      })
      .filter(function (r) {
        return r.count >= 2 && r.scores.length;
      });
    if (!a.length)
      return '<div class="htw-ad-insight-empty">Log 2+ hackathons with the same organizer to spot patterns.</div>';
    (a.forEach(function (r) {
      r.avg = Math.round(
        r.scores.reduce(function (i, o) {
          return i + o;
        }, 0) / r.scores.length
      );
    }),
      a.sort(function (r, i) {
        return i.avg - r.avg;
      }));
    var n = a[0];
    return (
      '<div class="htw-ad-insight-body">' +
      f(n.name) +
      '</div><div class="htw-ad-metric-sub">' +
      n.avg +
      "% avg score across " +
      n.count +
      " events — your strongest recurring organizer</div>"
    );
  }
  function jt(e) {
    var t = {};
    e.forEach(function (i) {
      if (!(i.teamMembers == null || i.teamMembers <= 0)) {
        var o = W(i);
        if (o != null) {
          var s = i.teamMembers,
            d =
              s === 1
                ? "Solo (1)"
                : s === 2
                  ? "Duo (2)"
                  : s <= 4
                    ? "Small team (3-4)"
                    : s <= 6
                      ? "Mid team (5-6)"
                      : "Large team (7+)";
          (t[d] || (t[d] = { name: d, scores: [] }), t[d].scores.push(o));
        }
      }
    });
    var a = Object.keys(t).filter(function (i) {
      return t[i].scores.length >= 1;
    });
    if (a.length < 2)
      return '<div class="htw-ad-insight-empty">Log team size plus rank/position across 2+ different team sizes to see what works best.</div>';
    var n = a
        .map(function (i) {
          var o = t[i];
          return {
            name: o.name,
            avg: Math.round(
              o.scores.reduce(function (s, d) {
                return s + d;
              }, 0) / o.scores.length
            ),
            count: o.scores.length
          };
        })
        .sort(function (i, o) {
          return o.avg - i.avg;
        }),
      r = n[0];
    return (
      '<div class="htw-ad-insight-body">' +
      f(r.name) +
      '</div><div class="htw-ad-metric-sub">' +
      r.avg +
      "% avg score across " +
      r.count +
      " hackathon" +
      (r.count === 1 ? "" : "s") +
      " — your best-performing team size</div>"
    );
  }
  function Pt(e) {
    var t = {};
    e.forEach(function (i) {
      var o = String(i.myRole || "").trim();
      if (o) {
        var s = W(i);
        if (s != null) {
          var d = o.toLowerCase();
          (t[d] || (t[d] = { name: o, scores: [] }), t[d].scores.push(s));
        }
      }
    });
    var a = Object.keys(t);
    if (a.length < 2)
      return '<div class="htw-ad-insight-empty">Log your role plus rank/position across 2+ different roles to compare performance.</div>';
    var n = a
        .map(function (i) {
          var o = t[i];
          return {
            name: o.name,
            avg: Math.round(
              o.scores.reduce(function (s, d) {
                return s + d;
              }, 0) / o.scores.length
            ),
            count: o.scores.length
          };
        })
        .sort(function (i, o) {
          return o.avg - i.avg;
        }),
      r = n[0];
    return (
      '<div class="htw-ad-insight-body">' +
      f(r.name) +
      '</div><div class="htw-ad-metric-sub">' +
      r.avg +
      "% avg score across " +
      r.count +
      " hackathon" +
      (r.count === 1 ? "" : "s") +
      " — your strongest role</div>"
    );
  }
  function _t(e) {
    var t = [],
      a = [];
    if (
      (e.forEach(function (d) {
        if (d.satisfaction != null) {
          var m = W(d);
          m != null && (m >= 70 ? t : a).push(d.satisfaction);
        }
      }),
      !t.length || !a.length)
    )
      return '<div class="htw-ad-insight-empty">Log satisfaction plus rank/position on both strong and weak results to see the correlation.</div>';
    function n(d) {
      return (
        Math.round(
          (d.reduce(function (m, p) {
            return m + p;
          }, 0) /
            d.length) *
            10
        ) / 10
      );
    }
    var r = n(t),
      i = n(a),
      o = Math.round((r - i) * 10) / 10,
      s =
        Math.abs(o) < 0.5
          ? "You stay just as satisfied whether you place well or not — good sign you enjoy the process itself."
          : o > 0
            ? "Your satisfaction rises noticeably when you place well."
            : "You often enjoy hackathons even when the results don’t go your way.";
    return (
      '<div class="htw-ad-insight-body">' +
      r +
      "/10 vs " +
      i +
      '/10</div><div class="htw-ad-metric-sub">Avg satisfaction when placing well vs not — ' +
      s +
      "</div>"
    );
  }
  function Wt(e) {
    var t = [],
      a = [];
    if (
      (e.forEach(function (s) {
        if (s.date) {
          var d = W(s);
          if (d != null) {
            var m = new Date(s.date + "T00:00:00");
            if (!isNaN(m.getTime())) {
              var p = m.getDay();
              (p === 0 || p === 6 ? a : t).push(d);
            }
          }
        }
      }),
      !t.length || !a.length)
    )
      return '<div class="htw-ad-insight-empty">Log dates plus rank/position on both weekday- and weekend-start hackathons to spot a pattern.</div>';
    function n(s) {
      return Math.round(
        s.reduce(function (d, m) {
          return d + m;
        }, 0) / s.length
      );
    }
    var r = n(t),
      i = n(a),
      o = r >= i ? "Weekday-start hackathons" : "Weekend-start hackathons";
    return (
      '<div class="htw-ad-insight-body">' +
      o +
      '</div><div class="htw-ad-metric-sub">' +
      r +
      "% avg (weekday) vs " +
      i +
      "% avg (weekend) — go with what’s worked before</div>"
    );
  }
  function Bt(e) {
    var t = {};
    return (
      e.forEach(function (a) {
        var n = a.date ? String(a.date).slice(0, 4) : null;
        if (!(!n || !/^\d{4}$/.test(n))) {
          t[n] || (t[n] = { year: n, total: 0, wins: 0, prize: 0 });
          var r = t[n];
          (r.total++, a.position === "Winner" && r.wins++, (r.prize += a.prizeMoney || 0));
        }
      }),
      Object.keys(t)
        .map(function (a) {
          return t[a];
        })
        .sort(function (a, n) {
          return n.year.localeCompare(a.year);
        })
    );
  }
  function Ye(e) {
    var t = 0,
      a = 0;
    e.forEach(function (r) {
      r.mode === "Online" ? t++ : r.mode === "Offline" && a++;
    });
    var n = t + a;
    return {
      online: t,
      offline: a,
      total: e.length,
      offlinePct: n ? Math.round((a / n) * 100) : null
    };
  }
  function Je(e) {
    var t = e
      .filter(function (n) {
        return n.hoursWorked > 0 && (n.prizeMoney != null || n.registrationFee != null);
      })
      .map(function (n) {
        var r = (n.prizeMoney || 0) - (n.registrationFee || 0);
        return { name: n.name || "Hackathon", net: r, rate: r / n.hoursWorked };
      })
      .sort(function (n, r) {
        return r.rate - n.rate;
      });
    if (!t.length) return null;
    var a = e.reduce(function (n, r) {
      return n + (r.registrationFee || 0);
    }, 0);
    return { best: t[0], totalFees: a };
  }
  function Xe(e) {
    var t = e.filter(function (r) {
      return r.organizerType === "Government/PSU";
    });
    if (!t.length) return null;
    var a = {};
    t.forEach(function (r) {
      var i = r.internalRoundStatus || "Not tracked";
      a[i] = (a[i] || 0) + 1;
    });
    var n = t
      .map(function (r) {
        return r.problemStatementTheme;
      })
      .filter(Boolean);
    return { total: t.length, counts: a, themes: n };
  }
  function Ve(e) {
    var t = e.filter(function (n) {
      return n.mode === "Offline";
    });
    if (!t.length) return null;
    var a = {};
    return (
      t.forEach(function (n) {
        var r = fe.indexOf(n.odStatus) !== -1 ? n.odStatus : "Not set";
        a[r] = (a[r] || 0) + 1;
      }),
      { total: t.length, counts: a, missing: a["Not set"] || 0 }
    );
  }
  function Ke(e) {
    var t = e.filter(function (r) {
        return Array.isArray(r.interviewMentions) && r.interviewMentions.length;
      }),
      a = {},
      n = [];
    return (
      t.forEach(function (r) {
        r.interviewMentions.forEach(function (i) {
          i.company && !a[i.company] && ((a[i.company] = !0), n.push(i.company));
        });
      }),
      { total: e.length, mentioned: t.length, companies: n }
    );
  }
  function Qe() {
    try {
      var e = localStorage.getItem("arise-attendance-tracker-v1");
      if (!e) return null;
      var t = JSON.parse(e),
        a = t && Array.isArray(t.subjects) ? t.subjects : null;
      if (!a || !a.length) return null;
      var n = 0;
      return (
        a.forEach(function (r) {
          var i = Number(r.total) || 0,
            o = Math.max(0, Math.min(Number(r.attended) || 0, i));
          i > 0 && (o / i) * 100 < De && n++;
        }),
        { risky: n, totalSubjects: a.length }
      );
    } catch {
      return null;
    }
  }
  function Ft(e) {
    if (!e.length) return "";
    var t = Ye(e),
      a = Je(e),
      n = Xe(e),
      r = Ve(e),
      i = Ke(e),
      o = Qe(),
      s;
    t.online + t.offline === 0
      ? (s =
          '<div class="htw-ad-insight-empty">Set Mode (Online/Offline) on a hackathon to see your exposure split.</div>')
      : t.offline === 0
        ? (s =
            '<div class="htw-ad-insight-body">' +
            t.online +
            ' Online · 0 Offline</div><div class="htw-ad-metric-sub">All logged so far are online — on-site exposure signals networking and pressure-tested teamwork that recruiters weigh differently. Worth targeting one in-person event.</div>')
        : (s =
            '<div class="htw-ad-insight-body">' +
            t.online +
            " Online · " +
            t.offline +
            ' Offline</div><div class="htw-ad-metric-sub">' +
            t.offlinePct +
            "% on-site exposure so far.</div>");
    var d = a
        ? '<div class="htw-ad-insight-body">' +
          f(a.best.name) +
          '</div><div class="htw-ad-metric-sub">' +
          ne(Math.round(a.best.rate)) +
          "/hr net of registration fees" +
          (a.totalFees ? " · " + ne(a.totalFees) + " spent on entry fees overall" : "") +
          "</div>"
        : '<div class="htw-ad-insight-empty">Log a registration fee or prize money alongside hours worked to see fee-adjusted ROI.</div>',
      m;
    if (!n)
      m =
        '<div class="htw-ad-insight-empty">Tag a hackathon’s Organizer Type as Government/PSU (e.g. SIH) to track its internal-round funnel here.</div>';
    else {
      var p = Object.keys(n.counts)
        .map(function (T) {
          return T + ": " + n.counts[T];
        })
        .join(" · ");
      m =
        '<div class="htw-ad-insight-body">' +
        n.total +
        " govt/PSU hackathon" +
        (n.total === 1 ? "" : "s") +
        '</div><div class="htw-ad-metric-sub">' +
        f(p) +
        (n.themes.length ? "<br>Themes: " + f(n.themes.slice(0, 3).join(", ")) : "") +
        "</div>";
    }
    var g;
    if (!r) g = '<div class="htw-ad-insight-empty">No offline hackathons logged yet.</div>';
    else {
      var S = Object.keys(r.counts)
        .map(function (T) {
          return T + ": " + r.counts[T];
        })
        .join(" · ");
      g =
        '<div class="htw-ad-insight-body">' +
        r.total +
        " offline hackathon" +
        (r.total === 1 ? "" : "s") +
        '</div><div class="htw-ad-metric-sub">' +
        f(S) +
        (r.missing
          ? "<br>⚠ " + r.missing + " with no permission status set — mark it before the next one."
          : "") +
        "</div>";
    }
    var x = i.mentioned
        ? '<div class="htw-ad-insight-body">' +
          i.mentioned +
          " of " +
          i.total +
          ' logged hackathons</div><div class="htw-ad-metric-sub">have come up in an interview so far' +
          (i.companies.length ? " — mentioned to " + f(i.companies.slice(0, 4).join(", ")) : "") +
          ". These are your go-to talking points.</div>"
        : '<div class="htw-ad-insight-empty">Tag a hackathon under "Interview Mileage" on its card the first time it comes up in an interview to start this leaderboard.</div>',
      A =
        o && o.risky > 0
          ? '<div class="htw-t3-warn" role="status">🏛 ' +
            o.risky +
            " of " +
            o.totalSubjects +
            " subjects in your Attendance Tracker are already below " +
            De +
            "% — get college permission (OD) sorted before committing to another offline hackathon.</div>"
          : "";
    return (
      '<div><h4 class="htw-ad-section-title">🎓 Tier-3 Reality Check</h4>' +
      A +
      '<div class="htw-ad-insights"><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">📶 Online vs On-site Exposure</span>' +
      s +
      '</div><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">💸 Fee-Adjusted ROI</span>' +
      d +
      '</div><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">🏛️ SIH / Govt Pipeline</span>' +
      m +
      '</div><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">📝 College Permission (OD) Status</span>' +
      g +
      '</div><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">🎯 Interview Mileage</span>' +
      x +
      "</div></div></div>"
    );
  }
  function Ht(e) {
    var t = ke(),
      a = e
        .filter(function (d) {
          return d.date && d.date >= t;
        })
        .slice()
        .sort(function (d, m) {
          return d.date < m.date ? -1 : d.date > m.date ? 1 : 0;
        });
    if (!a.length) return "";
    var n = a[0],
      r = new Date(t + "T00:00:00"),
      i = new Date(n.date + "T00:00:00"),
      o = Math.round((i - r) / 864e5),
      s = o === 0 ? "Today" : o === 1 ? "1 day" : o + " days";
    return (
      '<div class="htw-countdown">🔥 <span class="htw-countdown-num">' +
      s +
      "</span> until " +
      f(n.name || "your next hackathon") +
      (n.organizer ? " (" + f(n.organizer) + ")" : "") +
      "</div>"
    );
  }
  function qt(e) {
    var t = {};
    return (
      e.forEach(function (a) {
        var n = String(a.organizer || "")
          .trim()
          .toLowerCase();
        n && (t[n] = (t[n] || 0) + 1);
      }),
      {
        total: e.length,
        wins: e.filter(function (a) {
          return a.position === "Winner";
        }).length,
        totalPrize: e.reduce(function (a, n) {
          return a + (n.prizeMoney || 0);
        }, 0),
        totalHours:
          Math.round(
            e.reduce(function (a, n) {
              return a + (n.hoursWorked || 0);
            }, 0) * 10
          ) / 10,
        postmortemCount: e.filter(kt).length,
        scorecardCount: e.filter(Ue).length,
        repeatOrganizer: Object.keys(t).some(function (a) {
          return t[a] >= 2;
        })
      }
    );
  }
  function Ut(e) {
    if (!e.length) return [];
    var t = qt(e);
    return ot.filter(function (a) {
      return a.test(t);
    });
  }
  function Gt(e) {
    var t = Ut(e);
    return t.length
      ? '<div class="htw-badges">' +
          t
            .map(function (a) {
              return (
                '<span class="htw-badge-chip" title="' +
                v(a.label) +
                '">' +
                a.icon +
                " " +
                f(a.label) +
                "</span>"
              );
            })
            .join("") +
          "</div>"
      : "";
  }
  function $e() {
    try {
      var e = localStorage.getItem(Oe);
      if (!e) return [];
      var t = JSON.parse(e);
      return Array.isArray(t) ? t : [];
    } catch {
      return [];
    }
  }
  function Yt(e) {
    var t = {};
    return (
      e.forEach(function (a) {
        a.pipelineId && (t[a.pipelineId] = !0);
      }),
      $e().filter(function (a) {
        return a && a.status === "Confirmed" && a.id && !t[a.id];
      })
    );
  }
  function Jt(e) {
    return e.length
      ? '<div class="htw-pipeline-banner"><div class="htw-pipeline-banner-title">📥 ' +
          e.length +
          " confirmed hackathon" +
          (e.length === 1 ? "" : "s") +
          " from your Pipeline " +
          (e.length === 1 ? "isn't" : "aren't") +
          " logged here yet</div>" +
          e
            .map(function (t) {
              return (
                '<div class="htw-pipeline-item"><span>' +
                f(t.name || "Untitled hackathon") +
                (t.eventDate ? " — " + f(ye(t.eventDate)) : "") +
                (t.platform ? " · " + f(t.platform) : "") +
                '</span><button type="button" class="htw-btn htw-btn-primary" data-act="import-pipeline" data-pipeline-id="' +
                v(t.id) +
                '">+ Import</button></div>'
              );
            })
            .join("") +
          "</div>"
      : "";
  }
  function Xt(e) {
    var t = $e(),
      a = t.find(function (i) {
        return i.id === e;
      });
    if (!a) return null;
    var n = new Date().toISOString(),
      r = ie({
        id: re(),
        name: a.name || "",
        date: a.eventDate || "",
        organizer: a.platform || "",
        teamMembers: a.team && a.team.length ? a.team.length : null,
        pipelineId: a.id,
        createdAt: n,
        updatedAt: n
      });
    return (de(r), r);
  }
  function Vt() {
    var e = E(),
      t = {
        schema: "hackathonTracker",
        version: 2,
        exportedAt: new Date().toISOString(),
        count: e.length,
        data: e
      };
    We(JSON.stringify(t, null, 2), "hackathon-tracker-" + ke() + ".json", "application/json");
  }
  function Kt() {
    var e = [Ee.map(Be).join(",")];
    (E().forEach(function (t) {
      e.push(
        Ee.map(function (a) {
          return Be(t[a]);
        }).join(",")
      );
    }),
      We(
        "\uFEFF" +
          e.join(`\r
`),
        "hackathon-tracker-" + ke() + ".csv",
        "text/csv"
      ));
  }
  function Qt(e, t) {
    var a = new FileReader();
    ((a.onload = function () {
      var n = String(a.result || ""),
        r = /\.json$/i.test(e.name) || (!/\.csv$/i.test(e.name) && /^\s*[\[{]/.test(n)),
        i;
      try {
        if (r) {
          var o = JSON.parse(n);
          if (Array.isArray(o)) i = o;
          else if (o && Array.isArray(o.data)) i = o.data;
          else throw new Error("Unrecognized JSON structure.");
        } else i = gt(n);
      } catch (s) {
        return (
          window.alert(
            "Import failed: the file isn't a valid Hackathon Tracker JSON or CSV export." +
              (s && s.message
                ? `
(` +
                  s.message +
                  ")"
                : "")
          ),
          t(null)
        );
      }
      t(i);
    }),
      (a.onerror = function () {
        (window.alert("Could not read the selected file."), t(null));
      }),
      a.readAsText(e));
  }
  function Ze(e) {
    var t = E(),
      a = new Date().toISOString(),
      n = 0,
      r = 0,
      i = 0,
      o = 0;
    return (
      e.forEach(function (s) {
        if (!s || !String(s.name || "").trim()) {
          i++;
          return;
        }
        var d = s.id && String(s.id).trim() ? String(s.id).trim() : re(),
          m = t.findIndex(function (x) {
            return x.id === d;
          }),
          p = ie({
            id: d,
            name: s.name,
            date: s.date,
            organizer: s.organizer,
            teamName: s.teamName,
            teamMembers: s.teamMembers,
            myRole: s.myRole,
            rank: s.rank,
            totalTeams: s.totalTeams,
            hoursWorked: s.hoursWorked,
            satisfaction: s.satisfaction,
            position: s.position,
            prizeMoney: s.prizeMoney,
            projectDescription: s.projectDescription,
            technologiesUsed: s.technologiesUsed,
            technicalChallenges: s.technicalChallenges,
            biggestMistake: s.biggestMistake,
            biggestLearning: s.biggestLearning,
            whatWouldImprove: s.whatWouldImprove,
            githubRepo: s.githubRepo,
            liveDemo: s.liveDemo,
            presentationLink: s.presentationLink,
            certificateLink: s.certificateLink,
            pipelineId: s.pipelineId,
            createdAt: s.createdAt || a,
            updatedAt: s.updatedAt || a,
            postmortem: s.postmortem
          });
        if (m === -1) {
          var g = Me(t, p.name, p.date, null);
          if (g) {
            var S = t.findIndex(function (x) {
              return x.id === g.id;
            });
            ((p.id = g.id),
              (p.createdAt = g.createdAt || p.createdAt),
              (p.pipelineId = g.pipelineId),
              (p.xpOutcomeAwarded = g.xpOutcomeAwarded),
              s.postmortem == null && g.postmortem && (p.postmortem = g.postmortem),
              (t[S] = p),
              o++);
          } else (t.push(p), n++);
        } else
          (s.postmortem == null && t[m].postmortem && (p.postmortem = t[m].postmortem),
            (t[m] = p),
            r++);
      }),
      N(t),
      { added: n, updated: r, merged: o, skipped: i, total: t.length }
    );
  }
  function ze(e, t) {
    var a = String(t.searchQuery || "")
        .trim()
        .toLowerCase(),
      n = t.filterOrg || [],
      r = t.filterTech || [],
      i = t.filterYear || [];
    return e.filter(function (o) {
      if (n.length) {
        var s = String(o.organizer || "")
          .trim()
          .toLowerCase();
        if (n.indexOf(s) === -1) return !1;
      }
      if (i.length) {
        var d = o.date ? String(o.date).slice(0, 4) : "";
        if (i.indexOf(d) === -1) return !1;
      }
      if (r.length) {
        var m = X(o).map(function (S) {
            return S.toLowerCase();
          }),
          p = r.some(function (S) {
            return m.indexOf(S) !== -1;
          });
        if (!p) return !1;
      }
      if (a) {
        var g = [
          o.name,
          o.organizer,
          o.teamName,
          o.myRole,
          o.projectDescription,
          o.technologiesUsed,
          o.biggestLearning
        ].map(function (S) {
          return String(S || "").toLowerCase();
        }).join(` 
 `);
        if (g.indexOf(a) === -1) return !1;
      }
      return !0;
    });
  }
  function et(e, t) {
    var a = e.slice();
    function n(r, i) {
      return (r.date || "") < (i.date || "") ? -1 : (r.date || "") > (i.date || "") ? 1 : 0;
    }
    switch (t) {
      case "date-asc":
        a.sort(n);
        break;
      case "date-desc":
        a.sort(function (r, i) {
          return -n(r, i);
        });
        break;
      case "rank-asc":
        a.sort(function (r, i) {
          var o = r.rank == null ? 1 / 0 : r.rank,
            s = i.rank == null ? 1 / 0 : i.rank;
          return o - s;
        });
        break;
      case "prize-desc":
        a.sort(function (r, i) {
          return (i.prizeMoney || 0) - (r.prizeMoney || 0);
        });
        break;
      case "satisfaction-desc":
        a.sort(function (r, i) {
          var o = r.satisfaction == null ? -1 : r.satisfaction,
            s = i.satisfaction == null ? -1 : i.satisfaction;
          return s - o;
        });
        break;
      case "name-asc":
        a.sort(function (r, i) {
          return String(r.name || "").localeCompare(String(i.name || ""));
        });
        break;
      default:
        a.sort(function (r, i) {
          return -n(r, i);
        });
    }
    return a;
  }
  function $t(e, t) {
    if (!e.length) return "";
    var a = {},
      n = {},
      r = {};
    e.forEach(function (p) {
      var g = String(p.organizer || "").trim();
      if (
        (g && (a[g.toLowerCase()] = { name: g, key: g.toLowerCase() }),
        X(p).forEach(function (x) {
          var A = x.toLowerCase();
          n[A] = { name: x, key: A };
        }),
        p.date)
      ) {
        var S = String(p.date).slice(0, 4);
        /^\d{4}$/.test(S) && (r[S] = !0);
      }
    });
    var i = Object.keys(a)
        .map(function (p) {
          return a[p];
        })
        .sort(function (p, g) {
          return p.name.localeCompare(g.name);
        }),
      o = Object.keys(n)
        .map(function (p) {
          return n[p];
        })
        .sort(function (p, g) {
          return p.name.localeCompare(g.name);
        }),
      s = Object.keys(r).sort().reverse();
    if (!i.length && !o.length && !s.length) return "";
    var d = !!(
      (t.filterOrg && t.filterOrg.length) ||
      (t.filterTech && t.filterTech.length) ||
      (t.filterYear && t.filterYear.length)
    );
    function m(p, g, S, x) {
      return g.length
        ? ((x = x || []),
          '<div class="htw-filter-group"><span class="htw-filter-label">' +
            f(p) +
            "</span>" +
            g
              .map(function (A) {
                var T = x.indexOf(A.key) !== -1;
                return (
                  '<button type="button" class="htw-filter-chip' +
                  (T ? " htw-filter-chip-active" : "") +
                  '" data-act="' +
                  S +
                  '" data-value="' +
                  v(A.key) +
                  '" aria-pressed="' +
                  T +
                  '">' +
                  f(A.name) +
                  "</button>"
                );
              })
              .join("") +
            "</div>")
        : "";
    }
    return (
      '<div class="htw-filters">' +
      m("Organizer", i, "filter-org", t.filterOrg) +
      m("Tech", o, "filter-tech", t.filterTech) +
      m(
        "Year",
        s.map(function (p) {
          return { name: p, key: p };
        }),
        "filter-year",
        t.filterYear
      ) +
      (d
        ? '<button type="button" class="htw-filter-clear" data-act="filter-clear">✕ Clear filters</button>'
        : "") +
      "</div>"
    );
  }
  function Zt() {
    var e = E(),
      t = {};
    e.forEach(function (r) {
      var i = String(r.organizer || "").trim();
      if (i) {
        var o = i.toLowerCase();
        ((t[o] = t[o] || {}), (t[o][i] = (t[o][i] || 0) + 1));
      }
    });
    var a = {};
    Object.keys(t).forEach(function (r) {
      var i = t[r],
        o = null,
        s = -1;
      (Object.keys(i).forEach(function (d) {
        i[d] > s && ((o = d), (s = i[d]));
      }),
        (a[r] = o));
    });
    var n = 0;
    return (
      e.forEach(function (r) {
        var i = String(r.organizer || "").trim();
        if (i) {
          var o = a[i.toLowerCase()];
          o &&
            o !== r.organizer &&
            ((r.organizer = o), (r.updatedAt = new Date().toISOString()), n++);
        }
      }),
      n && N(e),
      n
    );
  }
  function oe(e, t, a) {
    return (
      '<div class="htw-stat-card"><div class="htw-stat-label">' +
      f(e) +
      '</div><div class="htw-stat-value">' +
      f(t ?? "—") +
      "</div>" +
      (a ? '<div class="htw-stat-sub">' + f(a) + "</div>" : "") +
      "</div>"
    );
  }
  function ce(e, t) {
    return t && K(t)
      ? '<a class="htw-btn htw-btn-secondary htw-link-btn" href="' +
          v(t) +
          '" target="_blank" rel="noopener noreferrer">' +
          f(e) +
          " ↗</a>"
      : "";
  }
  function H(e, t) {
    return t
      ? '<div class="htw-detail"><div class="htw-detail-label">' +
          f(e) +
          '</div><div class="htw-detail-value">' +
          f(t) +
          "</div></div>"
      : "";
  }
  function ue(e, t, a, n) {
    return (
      '<label class="htw-field"><span>' +
      f(t) +
      '</span><input type="url" name="' +
      v(e) +
      '" maxlength="500" value="' +
      v(a || "") +
      '" placeholder="' +
      v(n || "") +
      '"><span class="htw-field-error" data-error-for="' +
      v(e) +
      '"></span></label>'
    );
  }
  function ea(e) {
    var t = it[e] || { tone: "flat" };
    return '<span class="htw-od-badge" data-tone="' + t.tone + '">🏛 OD: ' + f(e) + "</span>";
  }
  function $(e, t, a, n, r) {
    var i = a == null ? 0 : Math.max(0, Math.min(100, a));
    return (
      '<div class="htw-ad-metric"><div class="htw-ad-metric-top"><span class="htw-ad-metric-label">' +
      f(e) +
      '</span><span class="htw-ad-metric-value">' +
      f(t) +
      '</span></div><div class="htw-ad-bar-track"><div class="htw-ad-bar-fill" style="width:' +
      i +
      "%;background:" +
      r +
      '"></div></div>' +
      (n ? '<div class="htw-ad-metric-sub">' + f(n) + "</div>" : "") +
      "</div>"
    );
  }
  function ta(e) {
    return !!(
      e.projectDescription ||
      e.technologiesUsed ||
      e.technicalChallenges ||
      e.biggestMistake ||
      e.biggestLearning ||
      e.whatWouldImprove ||
      e.githubRepo ||
      e.liveDemo ||
      e.presentationLink ||
      e.certificateLink ||
      e.organizerType ||
      e.problemStatementTheme ||
      e.internalRoundStatus ||
      e.odNote
    );
  }
  function aa(e) {
    var t = X(e),
      a = t.length
        ? '<div class="htw-detail"><div class="htw-detail-label">Technologies Used</div><div class="htw-detail-tags">' +
          t
            .map(function (i) {
              return '<span class="htw-tag">' + f(i) + "</span>";
            })
            .join("") +
          "</div></div>"
        : "",
      n =
        ce("GitHub Repository", e.githubRepo) +
        ce("Live Demo", e.liveDemo) +
        ce("Presentation", e.presentationLink) +
        ce("Certificate", e.certificateLink),
      r =
        H("Project Description", e.projectDescription) +
        a +
        H("Technical Challenges", e.technicalChallenges) +
        H("Biggest Mistake", e.biggestMistake) +
        H("Biggest Learning", e.biggestLearning) +
        H("What would I improve next time?", e.whatWouldImprove) +
        H("Organizer Type", e.organizerType) +
        H("Internal Round Status", e.internalRoundStatus) +
        H("Problem Statement / Theme", e.problemStatementTheme) +
        H("OD / Permission Note", e.odNote) +
        (n ? '<div class="htw-links">' + n + "</div>" : "") +
        '<div class="htw-media-section"><div class="htw-media-label">📎 Screenshots, certificates &amp; other files</div><div class="htw-media-mount" data-media-id="' +
        v(e.id) +
        '"></div></div>';
    return r ? '<div class="htw-details">' + r + "</div>" : "";
  }
  function ra(e) {
    var t = !!u.expandedIds[e.id],
      a = ta(e),
      n = W(e),
      r =
        n == null
          ? ""
          : '<div class="htw-wp"><div class="htw-wp-label"><span>Winning Probability</span><span class="htw-wp-value">' +
            n +
            '%</span></div><div class="htw-wp-track"><div class="htw-wp-fill" style="width:' +
            n +
            "%;background:" +
            (n >= 70 ? "var(--success, var(--primary))" : n >= 40 ? "#e2b93b" : "var(--danger)") +
            '"></div></div></div>',
      i =
        e.rank == null
          ? ""
          : '<span class="htw-badge">' +
            f("Rank #" + e.rank + (e.totalTeams != null ? " / " + e.totalTeams : "")) +
            "</span>",
      o = e.position
        ? '<span class="htw-badge htw-badge-position">' + f(e.position) + "</span>"
        : "",
      s =
        (e.organizer ? '<span class="htw-tag">' + f(e.organizer) + "</span>" : "") +
        (e.teamName
          ? '<span class="htw-meta-item">👥 ' +
            f(e.teamName) +
            (e.teamMembers != null ? " (" + e.teamMembers + ")" : "") +
            "</span>"
          : "") +
        (e.myRole ? '<span class="htw-meta-item">' + f(e.myRole) + "</span>" : "") +
        (e.prizeMoney != null
          ? '<span class="htw-meta-item">🏆 ' + f(ne(e.prizeMoney)) + "</span>"
          : "") +
        (e.hoursWorked != null
          ? '<span class="htw-meta-item">⏱ ' + f(ft(e.hoursWorked)) + "</span>"
          : "") +
        (e.satisfaction != null
          ? '<span class="htw-meta-item">⭐ ' + f(e.satisfaction) + "/10</span>"
          : "") +
        (e.registrationFee != null
          ? '<span class="htw-meta-item">🎟 Fee: ' + f(ne(e.registrationFee)) + "</span>"
          : "") +
        (e.mode
          ? '<span class="htw-meta-item">' +
            (e.mode === "Offline"
              ? "🏟️ Offline" + (e.venueCity ? " · " + f(e.venueCity) : "")
              : "📶 Online") +
            "</span>"
          : "") +
        (e.mode === "Offline" && e.odStatus ? ea(e.odStatus) : "") +
        i +
        o;
    return (
      '<div class="htw-row" data-id="' +
      v(e.id) +
      '"><div class="htw-row-top"><div class="htw-row-main"><div class="htw-row-title"><strong>' +
      f(e.name) +
      "</strong>" +
      (e.date ? '<span class="htw-row-date">' + f(ye(e.date)) + "</span>" : "") +
      '</div><div class="htw-row-meta">' +
      s +
      "</div>" +
      r +
      '</div><div class="htw-row-actions"><input type="checkbox" class="htw-row-check" data-act="select-row" data-id="' +
      v(e.id) +
      '" title="Select for bulk actions"' +
      (u.selectedIds[e.id] ? " checked" : "") +
      ">" +
      (a
        ? '<button type="button" class="htw-icon-btn" data-act="toggle-details" title="' +
          (t ? "Hide details" : "View details") +
          '">' +
          (t ? "▴" : "▾") +
          "</button>"
        : "") +
      '<button type="button" class="htw-icon-btn" data-act="copy-bullet" title="Copy resume bullet">📋</button><button type="button" class="htw-icon-btn" data-act="edit" title="Edit">✎</button><button type="button" class="htw-icon-btn htw-icon-danger" data-act="delete" title="Delete">✕</button></div></div>' +
      (t ? aa(e) : "") +
      "</div>" +
      Ot(e) +
      Mt(e) +
      zt(e)
    );
  }
  function na(e) {
    if (!e.length) return "";
    var t = e.length,
      a = e.filter(function (l) {
        return l.position === "Winner";
      }).length,
      n = e.map(Se).filter(function (l) {
        return l != null;
      }),
      r = n.length
        ? Math.round(
            n.reduce(function (l, w) {
              return l + w;
            }, 0) / n.length
          )
        : null,
      i = e
        .map(function (l) {
          return l.rank;
        })
        .filter(function (l) {
          return l != null;
        }),
      o = i.length
        ? Math.round(
            (i.reduce(function (l, w) {
              return l + w;
            }, 0) /
              i.length) *
              10
          ) / 10
        : null,
      s = e
        .map(function (l) {
          return l.satisfaction;
        })
        .filter(function (l) {
          return l != null;
        }),
      d = s.length
        ? Math.round(
            (s.reduce(function (l, w) {
              return l + w;
            }, 0) /
              s.length) *
              10
          ) / 10
        : null,
      m = e
        .map(function (l) {
          return l.prizeMoney;
        })
        .filter(function (l) {
          return l != null;
        })
        .reduce(function (l, w) {
          return l + w;
        }, 0),
      p =
        Math.round(
          e
            .map(function (l) {
              return l.hoursWorked;
            })
            .filter(function (l) {
              return l != null;
            })
            .reduce(function (l, w) {
              return l + w;
            }, 0) * 10
        ) / 10,
      g = {},
      S = [];
    e.forEach(function (l) {
      X(l).forEach(function (w) {
        var I = w.toLowerCase();
        (g[I] || ((g[I] = { name: w, count: 0 }), S.push(I)), g[I].count++);
      });
    });
    var x = S.map(function (l) {
        return g[l];
      }).sort(function (l, w) {
        return w.count - l.count;
      }),
      A = {};
    e.forEach(function (l) {
      var w = X(l);
      if (w.length) {
        var I = W(l);
        if (I != null) {
          var V = w
            .slice()
            .sort(function (za, Ia) {
              return za.localeCompare(Ia);
            })
            .join(", ");
          (A[V] || (A[V] = { key: V, total: 0, count: 0 }), (A[V].total += I), A[V].count++);
        }
      }
    });
    var T = null;
    Object.keys(A).forEach(function (l) {
      var w = A[l],
        I = w.total / w.count;
      (!T || I > T.avg) && (T = { key: w.key, avg: Math.round(I), count: w.count });
    });
    var q = {},
      Z = [];
    e.forEach(function (l) {
      var w = String(l.biggestMistake || "").trim();
      if (w) {
        var I = w.toLowerCase();
        (q[I] || ((q[I] = { text: w, count: 0 }), Z.push(I)), q[I].count++);
      }
    });
    var j = Z.map(function (l) {
        return q[l];
      })
        .sort(function (l, w) {
          return w.count - l.count;
        })
        .slice(0, 4),
      se = e
        .filter(function (l) {
          return l.date;
        })
        .slice()
        .sort(function (l, w) {
          return l.date < w.date ? -1 : l.date > w.date ? 1 : 0;
        }),
      G = se
        .map(function (l) {
          return { label: l.name || "Hackathon", score: W(l) };
        })
        .filter(function (l) {
          return l.score != null;
        }),
      P = { points: G, direction: null, delta: null };
    if (G.length >= 2) {
      let l = function (w) {
        return (
          w.reduce(function (I, V) {
            return I + V.score;
          }, 0) / w.length
        );
      };
      var le = Math.floor(G.length / 2),
        ee = Math.round(l(G.slice(le)) - l(G.slice(0, le)));
      ((P.direction = ee > 5 ? "up" : ee < -5 ? "down" : "flat"), (P.delta = ee));
    }
    var he = Rt(e),
      h = Nt(e, t),
      c = Dt(e),
      b = jt(e),
      O = Pt(e),
      z = _t(e),
      k = Wt(e),
      B = Lt(e),
      _ =
        '<div><h4 class="htw-ad-section-title">📌 Growth &amp; Patterns</h4><div class="htw-ad-insights"><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">💰 Time ROI</span>' +
        he +
        '</div><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">🎯 Pace to 25-Goal</span>' +
        h +
        '</div><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">🔁 Recurring Organizer Radar</span>' +
        c +
        '</div><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">🤝 Team Synergy</span>' +
        b +
        '</div><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">🎭 Role Performance</span>' +
        O +
        '</div><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">😊 Satisfaction vs Outcome</span>' +
        z +
        '</div><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">📅 Timing Pattern</span>' +
        k +
        '</div><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">🧑‍⚖️ Skill Radar (self-scored)</span>' +
        B +
        "</div></div></div>",
      M = Bt(e),
      L = M.length
        ? Math.max.apply(
            null,
            M.map(function (l) {
              return l.total;
            })
          )
        : 0,
      te = M.length
        ? '<div><h4 class="htw-ad-section-title">📅 Yearly Summary</h4><div class="htw-ad-tech-list">' +
          M.map(function (l) {
            var w = L ? Math.round((l.total / L) * 100) : 0,
              I = l.prize ? " · ₹" + l.prize.toLocaleString() : "";
            return (
              '<div class="htw-ad-tech-row"><div class="htw-ad-tech-top"><span>' +
              f(l.year) +
              '</span><span class="htw-ad-tech-count">' +
              l.total +
              " hackathon" +
              (l.total === 1 ? "" : "s") +
              (l.wins ? " · " + l.wins + " win" + (l.wins === 1 ? "" : "s") : "") +
              I +
              '</span></div><div class="htw-ad-bar-track"><div class="htw-ad-bar-fill" style="width:' +
              w +
              '%;background:var(--chart-3)"></div></div></div>'
            );
          }).join("") +
          "</div></div>"
        : "",
      F = Ft(e),
      ae = !!u.analyticsOpen,
      me = Math.round(Math.min(100, (t / 25) * 100)),
      tt = t ? Math.round((a / t) * 100) : 0,
      pa = r ?? 0,
      at = d == null ? 0 : Math.round((d / 10) * 100),
      fa = Math.round(Math.min(100, (m / 1e5) * 100)),
      ga = Math.round(Math.min(100, (p / 500) * 100)),
      va =
        $("Total Hackathons", String(t), me, "of 25 goal", "var(--chart-1)") +
        $("Wins", String(a), tt, tt + "% win rate", "var(--chart-3)") +
        $(
          "Average Rank",
          o == null ? "—" : "#" + o,
          pa,
          r == null ? "no ranked events yet" : r + "% avg percentile",
          "var(--chart-2)"
        ) +
        $(
          "Average Satisfaction",
          d == null ? "—" : d + "/10",
          at,
          d == null ? "no ratings yet" : at + "% of max",
          "var(--chart-4)"
        ) +
        $("Total Prize Money", ne(m), fa, "of ₹1,00,000 goal", "var(--chart-5)") +
        $("Total Hours Worked", p + " hrs", ga, "of 500 hr goal", "var(--chart-1)"),
      rt = x.length ? x[0].count : 0,
      wa = x.length
        ? x
            .slice(0, 6)
            .map(function (l) {
              var w = rt ? Math.round((l.count / rt) * 100) : 0;
              return (
                '<div class="htw-ad-tech-row"><div class="htw-ad-tech-top"><span>' +
                f(l.name) +
                '</span><span class="htw-ad-tech-count">' +
                l.count +
                " use" +
                (l.count === 1 ? "" : "s") +
                '</span></div><div class="htw-ad-bar-track"><div class="htw-ad-bar-fill" style="width:' +
                w +
                '%;background:var(--chart-2)"></div></div></div>'
              );
            })
            .join("")
        : '<div class="htw-ad-insight-empty">Add technologies used to see your top stack.</div>',
      pe = x.length ? x[0] : null,
      ba = T
        ? '<div class="htw-ad-insight-body">' +
          f(T.key) +
          '</div><div class="htw-ad-metric-sub">' +
          T.avg +
          "% avg score across " +
          T.count +
          " hackathon" +
          (T.count === 1 ? "" : "s") +
          "</div>"
        : '<div class="htw-ad-insight-empty">Log technologies plus rank or position to surface your best stack.</div>',
      ya = pe
        ? '<div class="htw-ad-insight-body">' +
          f(pe.name) +
          '</div><div class="htw-ad-metric-sub">used in ' +
          pe.count +
          " hackathon" +
          (pe.count === 1 ? "" : "s") +
          "</div>"
        : '<div class="htw-ad-insight-empty">No technology data yet.</div>',
      ka = j.length
        ? '<div class="htw-ad-mistake-wrap">' +
          j
            .map(function (l) {
              return (
                '<span class="htw-ad-mistake-tag">' +
                f(l.text.length > 60 ? l.text.slice(0, 57) + "…" : l.text) +
                (l.count > 1 ? ' <span class="htw-ad-mistake-count">×' + l.count + "</span>" : "") +
                "</span>"
              );
            })
            .join("") +
          "</div>"
        : '<div class="htw-ad-insight-empty">No mistakes logged yet — nice, or just early days!</div>',
      Ie;
    if (P.points.length < 2)
      Ie =
        '<div class="htw-ad-insight-empty">Log rank or position on a few more hackathons to see your trend.</div>';
    else {
      var xa =
          P.direction === "up"
            ? "htw-ad-trend-up"
            : P.direction === "down"
              ? "htw-ad-trend-down"
              : "htw-ad-trend-flat",
        Sa =
          P.direction === "up"
            ? "↑ Improving"
            : P.direction === "down"
              ? "↓ Declining"
              : "→ Steady",
        Ma = P.points
          .map(function (l) {
            var w = Math.max(4, Math.round((l.score / 100) * 48)),
              I =
                l.score >= 70
                  ? "var(--success)"
                  : l.score >= 40
                    ? "var(--warning)"
                    : "var(--danger)";
            return (
              '<div class="htw-ad-trend-bar" title="' +
              v(l.label) +
              ": " +
              l.score +
              '%" style="height:' +
              w +
              "px;background:" +
              I +
              '"></div>'
            );
          })
          .join("");
      Ie =
        '<span class="htw-ad-trend-badge ' +
        xa +
        '">' +
        Sa +
        '</span><div class="htw-ad-trend-bars">' +
        Ma +
        "</div>";
    }
    return (
      '<div class="htw-ad"><div class="htw-ad-header"><div><h3 class="htw-ad-title">📊 Analytics Dashboard</h3><p class="htw-ad-subtitle">Every metric below is a progress bar built from your logged hackathons.</p></div><button type="button" class="htw-ad-toggle" data-act="toggle-analytics">' +
      (ae ? "▴ Hide" : "▾ Show") +
      "</button></div>" +
      (ae
        ? '<div class="htw-ad-body"><div class="htw-ad-grid">' +
          va +
          '</div><div><h4 class="htw-ad-section-title">Top Technologies</h4><div class="htw-ad-tech-list">' +
          wa +
          '</div></div><div class="htw-ad-insights"><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">🏆 Best Performing Tech Stack</span>' +
          ba +
          '</div><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">🔥 Most Used Technology</span>' +
          ya +
          '</div><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">⚠️ Most Common Mistakes</span>' +
          ka +
          '</div><div class="htw-ad-insight-card"><span class="htw-ad-insight-label">📈 Performance Trend</span>' +
          Ie +
          "</div></div>" +
          _ +
          te +
          F +
          "</div>"
        : "") +
      "</div>"
    );
  }
  function ia(e) {
    if (!e.length) return "";
    var t = e.length,
      a = e
        .map(function (m) {
          return m.rank;
        })
        .filter(function (m) {
          return m != null && !isNaN(m);
        }),
      n = a.length ? Math.min.apply(null, a) : null,
      r = a.length
        ? Math.round(
            (a.reduce(function (m, p) {
              return m + p;
            }, 0) /
              a.length) *
              10
          ) / 10
        : null,
      i = e.filter(function (m) {
        return (m.teamName && m.teamName.trim()) || (m.teamMembers != null && m.teamMembers > 1);
      }).length,
      o = {};
    e.forEach(function (m) {
      var p = (m.myRole || "").trim();
      p && (o[p] = (o[p] || 0) + 1);
    });
    var s = null,
      d = 0;
    return (
      Object.keys(o).forEach(function (m) {
        o[m] > d && ((s = m), (d = o[m]));
      }),
      '<div class="htw-stats">' +
        oe("Total Hackathons", t) +
        oe("Best Rank", n == null ? "—" : "#" + n) +
        oe("Average Rank", r ?? "—") +
        oe("Total Team Projects", i) +
        oe("Most Common Role", s ?? "—", s == null ? null : d + " time" + (d === 1 ? "" : "s")) +
        "</div>"
    );
  }
  function oa(e) {
    var t = e.date ? " on " + ye(e.date) : "";
    return (
      '<div class="htw-dup-warning" role="alert"><div class="htw-dup-warning-title">⚠️ This looks like a duplicate</div><div class="htw-dup-warning-body">You already have <strong>' +
      f(e.name || "a hackathon") +
      "</strong>" +
      f(t) +
      ' logged. Merge these details into that entry, or add this as a separate one anyway?</div><div class="htw-form-actions"><button type="button" class="htw-btn htw-btn-primary" data-act="dup-merge">↔ Merge into existing</button><button type="button" class="htw-btn htw-btn-secondary" data-act="dup-add-anyway">+ Add anyway</button><button type="button" class="htw-btn htw-btn-secondary" data-act="dup-cancel">Cancel</button></div></div>'
    );
  }
  function sa(e, t) {
    var a = e || {},
      n = a.pipelineId
        ? '<div class="htw-form-linked-note">🔗 Linked from your Hackathon Pipeline application.</div>'
        : "";
    return (
      '<form class="htw-form" data-id="' +
      v(a.id || "") +
      '">' +
      n +
      '<div class="htw-form-grid"><label class="htw-field"><span>Hackathon Name *</span><input type="text" name="name" required maxlength="150" value="' +
      v(a.name || "") +
      '" placeholder="e.g. Smart India Hackathon"></label><label class="htw-field"><span>Date</span><input type="date" name="date" value="' +
      v(a.date || "") +
      '"></label><label class="htw-field"><span>Organizer</span><input type="text" name="organizer" maxlength="150" value="' +
      v(a.organizer || "") +
      '" placeholder="e.g. MIC / Devfolio"></label><label class="htw-field"><span>Team Name</span><input type="text" name="teamName" maxlength="120" value="' +
      v(a.teamName || "") +
      '" placeholder="e.g. Code Crusaders"></label><label class="htw-field"><span>Number of Team Members</span><input type="number" min="1" name="teamMembers" value="' +
      v(a.teamMembers == null ? "" : a.teamMembers) +
      '" placeholder="e.g. 4"></label><label class="htw-field"><span>My Role</span><input type="text" name="myRole" maxlength="120" value="' +
      v(a.myRole || "") +
      '" placeholder="e.g. Team Lead / Backend Dev"></label><label class="htw-field"><span>Rank</span><input type="number" min="1" name="rank" value="' +
      v(a.rank == null ? "" : a.rank) +
      '" placeholder="e.g. 3"></label><label class="htw-field"><span>Total Teams</span><input type="number" min="1" name="totalTeams" value="' +
      v(a.totalTeams == null ? "" : a.totalTeams) +
      '" placeholder="e.g. 120"></label><label class="htw-field"><span>Hours Worked</span><input type="number" name="hoursWorked" min="0.01" step="any" inputmode="decimal" value="' +
      v(a.hoursWorked == null ? "" : a.hoursWorked) +
      '" placeholder="e.g. 36"></label><label class="htw-field"><span>Overall Satisfaction<output class="htw-satisfaction-output" for="htw-satisfaction-input" name="satisfactionOutput">' +
      f(a.satisfaction == null ? 5 : a.satisfaction) +
      '</output></span><input type="range" id="htw-satisfaction-input" class="htw-satisfaction-slider" name="satisfaction" min="1" max="10" step="1" value="' +
      v(a.satisfaction == null ? 5 : a.satisfaction) +
      '"></label><label class="htw-field"><span>Position</span><select name="position"><option value=""' +
      (a.position ? "" : " selected") +
      ">—</option>" +
      Ae.map(function (r) {
        return (
          '<option value="' +
          v(r) +
          '"' +
          (a.position === r ? " selected" : "") +
          ">" +
          f(r) +
          "</option>"
        );
      }).join("") +
      '</select></label><label class="htw-field"><span>Prize Money (optional)</span><div class="htw-currency-input"><span class="htw-currency-symbol">₹</span><input type="number" name="prizeMoney" min="0" step="any" inputmode="decimal" value="' +
      v(a.prizeMoney == null ? "" : a.prizeMoney) +
      '" placeholder="e.g. 50000"></div></label></div><div class="htw-form-grid"><div class="htw-form-section-label">🎓 Tier-3 Context (optional)</div><label class="htw-field"><span>Mode</span><select name="mode"><option value=""' +
      (a.mode ? "" : " selected") +
      ">—</option>" +
      Re.map(function (r) {
        return (
          '<option value="' +
          v(r) +
          '"' +
          (a.mode === r ? " selected" : "") +
          ">" +
          f(r) +
          "</option>"
        );
      }).join("") +
      '</select></label><label class="htw-field"><span>Venue / City</span><input type="text" name="venueCity" maxlength="120" value="' +
      v(a.venueCity || "") +
      '" placeholder="e.g. Bengaluru (if offline)"></label><label class="htw-field"><span>Organizer Type</span><select name="organizerType"><option value=""' +
      (a.organizerType ? "" : " selected") +
      ">—</option>" +
      Le.map(function (r) {
        return (
          '<option value="' +
          v(r) +
          '"' +
          (a.organizerType === r ? " selected" : "") +
          ">" +
          f(r) +
          "</option>"
        );
      }).join("") +
      '</select></label><label class="htw-field"><span>Registration Fee (optional)</span><div class="htw-currency-input"><span class="htw-currency-symbol">₹</span><input type="number" name="registrationFee" min="0" step="any" inputmode="decimal" value="' +
      v(a.registrationFee == null ? "" : a.registrationFee) +
      '" placeholder="e.g. 500"></div></label><label class="htw-field"><span>Internal Round Status <span style="text-transform:none;font-weight:400">(SIH/govt only)</span></span><select name="internalRoundStatus"><option value=""' +
      (a.internalRoundStatus ? "" : " selected") +
      ">—</option>" +
      Ne.map(function (r) {
        return (
          '<option value="' +
          v(r) +
          '"' +
          (a.internalRoundStatus === r ? " selected" : "") +
          ">" +
          f(r) +
          "</option>"
        );
      }).join("") +
      '</select></label><label class="htw-field"><span>Problem Statement / Theme</span><input type="text" name="problemStatementTheme" maxlength="200" value="' +
      v(a.problemStatementTheme || "") +
      '" placeholder="e.g. Smart Agriculture (SIH)"></label><label class="htw-field"><span>College Permission (OD) Status</span><select name="odStatus"><option value=""' +
      (a.odStatus ? "" : " selected") +
      ">—</option>" +
      fe
        .map(function (r) {
          return (
            '<option value="' +
            v(r) +
            '"' +
            (a.odStatus === r ? " selected" : "") +
            ">" +
            f(r) +
            "</option>"
          );
        })
        .join("") +
      '</select></label><label class="htw-field"><span>OD / Permission Note</span><input type="text" name="odNote" maxlength="200" value="' +
      v(a.odNote || "") +
      '" placeholder="e.g. Submitted to HOD on 12 Aug"></label></div><div class="htw-form-grid htw-form-grid-full"><label class="htw-field htw-field-full"><span>Project Description</span><textarea name="projectDescription" maxlength="2000" rows="3" placeholder="What did you build?">' +
      f(a.projectDescription || "") +
      '</textarea></label><label class="htw-field htw-field-full"><span>Technologies Used</span><input type="text" name="technologiesUsed" maxlength="300" value="' +
      v(a.technologiesUsed || "") +
      '" placeholder="e.g. React, Node.js, MongoDB"></label><label class="htw-field htw-field-full"><span>Technical Challenges</span><textarea name="technicalChallenges" maxlength="2000" rows="3" placeholder="What was technically hard, and how did you handle it?">' +
      f(a.technicalChallenges || "") +
      '</textarea></label><label class="htw-field htw-field-full"><span>Biggest Mistake</span><textarea name="biggestMistake" maxlength="2000" rows="3" placeholder="What went wrong that you’d avoid next time?">' +
      f(a.biggestMistake || "") +
      '</textarea></label><label class="htw-field htw-field-full"><span>Biggest Learning</span><textarea name="biggestLearning" maxlength="2000" rows="3" placeholder="What’s the key takeaway from this hackathon?">' +
      f(a.biggestLearning || "") +
      '</textarea></label><label class="htw-field htw-field-full"><span>What would I improve next time?</span><textarea name="whatWouldImprove" maxlength="2000" rows="3" placeholder="What would you do differently?">' +
      f(a.whatWouldImprove || "") +
      '</textarea></label></div><div class="htw-form-grid">' +
      ue("githubRepo", "GitHub Repository", a.githubRepo, "https://github.com/user/repo") +
      ue("liveDemo", "Live Demo", a.liveDemo, "https://your-demo.example.com") +
      ue(
        "presentationLink",
        "Presentation Link",
        a.presentationLink,
        "https://slides.example.com/deck"
      ) +
      ue(
        "certificateLink",
        "Certificate Link",
        a.certificateLink,
        "https://certificate.example.com"
      ) +
      "</div>" +
      (t ||
        '<div class="htw-form-actions"><button type="submit" class="htw-btn htw-btn-primary">' +
          (a.id ? "Save changes" : "Add hackathon") +
          '</button><button type="button" class="htw-btn htw-btn-secondary" data-act="cancel-form">Cancel</button></div>') +
      "</form>"
    );
  }
  function la(e) {
    var t =
      e.length > 0 &&
      e.every(function (a) {
        return !!u.selectedIds[a];
      });
    return (
      '<div class="htw-toolbar-row"><label class="htw-select-all-label"><input type="checkbox" class="htw-row-check" data-act="select-all"' +
      (t ? " checked" : "") +
      ' title="Select all currently visible hackathons"> Select all</label><input type="search" class="htw-search-input" id="htw-search-input" placeholder="Search name, organizer, team, tech, learnings…" value="' +
      v(u.searchQuery) +
      '"><select class="htw-sort-select" id="htw-sort-select">' +
      nt
        .map(function (a) {
          return (
            '<option value="' +
            a.key +
            '"' +
            (u.sortBy === a.key ? " selected" : "") +
            ">Sort: " +
            f(a.label) +
            "</option>"
          );
        })
        .join("") +
      "</select></div>"
    );
  }
  function da(e) {
    return e
      ? '<div class="htw-bulk-bar"><span class="htw-bulk-count">' +
          e +
          ' selected</span><div class="htw-bulk-actions"><button type="button" class="htw-btn htw-btn-secondary" data-act="bulk-set-organizer">🏷 Set Organizer</button><button type="button" class="htw-btn htw-btn-secondary htw-icon-danger" data-act="bulk-delete">✕ Delete Selected</button><button type="button" class="htw-btn htw-btn-secondary" data-act="bulk-clear">Clear selection</button></div></div>'
      : "";
  }
  function ca() {
    if (!D) return "";
    var e = D.items,
      t =
        e.length === 1
          ? 'Deleted "' + f(e[0].rec.name || "hackathon") + '".'
          : "Deleted " + e.length + " hackathons.";
    return (
      '<div class="htw-toast" role="status"><span class="htw-toast-msg">' +
      t +
      '</span><button type="button" class="htw-btn htw-btn-secondary htw-toast-undo" data-act="undo-delete">↺ Undo</button></div>'
    );
  }
  function y() {
    if (R) {
      var e = E(),
        t = et(ze(e, u), u.sortBy),
        a = $t(e, u),
        n = Yt(e),
        r =
          (u.editingId &&
            e.find(function (p) {
              return p.id === u.editingId;
            })) ||
          null,
        i = {};
      (e.forEach(function (p) {
        i[p.id] = !0;
      }),
        Object.keys(u.selectedIds).forEach(function (p) {
          i[p] || delete u.selectedIds[p];
        }));
      var o = Object.keys(u.selectedIds).length,
        s = '<div class="htw-wrap">';
      if (
        ((s +=
          '<div class="htw-header"><div><h3 class="htw-title">🚀 Hackathon Tracker</h3><p class="htw-subtitle">Log the hackathons you’ve competed in — team, role, and result.</p></div><div class="htw-header-actions"><input type="file" class="htw-file-input" id="htw-import-input" accept=".json,application/json,.csv,text/csv"><button type="button" class="htw-btn htw-btn-secondary" data-act="import" title="Import from a JSON or CSV export">⬆ Import</button><button type="button" class="htw-btn htw-btn-secondary" data-act="export-json" title="Download all hackathons as JSON">⬇ JSON</button><button type="button" class="htw-btn htw-btn-secondary" data-act="export-csv" title="Download all hackathons as CSV">⬇ CSV</button><button type="button" class="htw-btn htw-btn-secondary" data-act="normalize-organizers" title="Merge organizer names that only differ by case or spacing">🧹 Normalize Organizers</button>' +
          (u.formOpen
            ? ""
            : '<button type="button" class="htw-btn htw-btn-primary htw-add-btn" data-act="open-form">+ Add Hackathon</button>') +
          "</div></div>"),
        (s += Gt(e)),
        (s += Jt(n)),
        (s += Ht(e)),
        u.formOpen)
      ) {
        var d =
            C && u.duplicateOfId
              ? e.find(function (p) {
                  return p.id === u.duplicateOfId;
                })
              : null,
          m = C ? C.rec : r || {};
        s += sa(m, d ? oa(d) : null);
      }
      ((s += ut()),
        (s += U("overview", function () {
          return e.length
            ? ia(e) + na(e)
            : '<div class="htw-empty"><div class="htw-empty-icon">📊</div><div class="htw-empty-title">Your hackathon overview starts here</div><div class="htw-empty-body">Once you log your first hackathon, this overview fills in with totals, best and average rank, team projects and your most common role. Click "Add Hackathon" to begin.</div></div>';
        })),
        (s += U("hackathons", function () {
          var p = "";
          return (
            e.length &&
              (p += la(
                t.map(function (g) {
                  return g.id;
                })
              )),
            (p += a),
            (p += da(o)),
            e.length
              ? (p += t.length
                  ? '<div class="htw-list">' + t.map(ra).join("") + "</div>"
                  : '<div class="htw-empty"><div class="htw-empty-icon">🔍</div><div class="htw-empty-title">No hackathons match these filters</div><div class="htw-empty-body">Try clearing a filter or search term to see the rest of your history.</div></div>')
              : (p += u.formOpen
                  ? ""
                  : '<div class="htw-empty"><div class="htw-empty-icon">🚀</div><div class="htw-empty-title">No hackathons logged yet</div><div class="htw-empty-body">Track every hackathon you take part in — team, role, and how you ranked — so it’s all in one place for your resume and portfolio. Click "Add Hackathon" to log your first one.</div></div>'),
            p
          );
        })),
        (s += U("pipeline", '<div class="htw-embed-mount" data-embed="pipeline"></div>')),
        (s += U("expenses", '<div class="htw-embed-mount" data-embed="expenses"></div>')),
        (s += U("timeline", '<div class="htw-embed-mount" data-embed="timeline"></div>')),
        (s += U("team", '<div class="htw-embed-mount" data-embed="team"></div>')),
        (s += U("prizes", '<div class="htw-embed-mount" data-embed="prizes"></div>')),
        (s += U("funnel", '<div class="htw-embed-mount" data-embed="funnel"></div>')),
        (s += ca()),
        (s += "</div>"),
        (R.innerHTML = s),
        ha(e),
        ua(),
        ht());
    }
  }
  function ua() {
    !R ||
      typeof window.__mountLocalFiles != "function" ||
      R.querySelectorAll(".htw-media-mount").forEach(function (e) {
        var t = e.getAttribute("data-media-id");
        t && window.__mountLocalFiles(e, "hackathon", t);
      });
  }
  function ha(e) {
    if (!R) return;
    var t = R,
      a = t.querySelector('[data-act="open-form"]');
    a &&
      a.addEventListener("click", function () {
        ((C = null), (u.duplicateOfId = null), (u.formOpen = !0), (u.editingId = null), y());
        var h = t.querySelector('.htw-form input[name="name"]');
        h && h.focus();
      });
    var n = t.querySelector('[data-act="undo-delete"]');
    n &&
      n.addEventListener("click", function () {
        (ct(), y());
      });
    var r = t.querySelector('[data-act="export-json"]');
    r && r.addEventListener("click", Vt);
    var i = t.querySelector('[data-act="export-csv"]');
    i && i.addEventListener("click", Kt);
    var o = t.querySelector('[data-act="import"]'),
      s = t.querySelector("#htw-import-input");
    o &&
      s &&
      (o.addEventListener("click", function () {
        s.click();
      }),
      s.addEventListener("change", function () {
        var h = s.files && s.files[0];
        ((s.value = ""),
          h &&
            Qt(h, function (c) {
              if (!c || !c.length) {
                c && window.alert("No hackathon records were found in that file.");
                return;
              }
              var b = Ze(c);
              ((u.formOpen = !1),
                (u.editingId = null),
                y(),
                window.alert(
                  "Import complete: " +
                    b.added +
                    " added, " +
                    b.updated +
                    " updated" +
                    (b.merged
                      ? ", " + b.merged + " merged into existing (looked like duplicates)"
                      : "") +
                    (b.skipped ? ", " + b.skipped + " skipped (missing name)" : "") +
                    "."
                ));
            }));
      }));
    var d = t.querySelector('[data-act="cancel-form"]');
    d &&
      d.addEventListener("click", function () {
        ((C = null), (u.duplicateOfId = null), (u.formOpen = !1), (u.editingId = null), y());
      });
    var m = t.querySelector('[data-act="dup-merge"]');
    m &&
      m.addEventListener("click", function () {
        if (C) {
          var h = C.rec,
            c = E().find(function (b) {
              return b.id === u.duplicateOfId;
            });
          (c &&
            ((h.id = c.id),
            (h.createdAt = c.createdAt),
            (h.pipelineId = c.pipelineId),
            (h.xpOutcomeAwarded = c.xpOutcomeAwarded),
            (h.postmortem = c.postmortem)),
            de(h),
            (C = null),
            (u.duplicateOfId = null),
            (u.formOpen = !1),
            (u.editingId = null),
            y());
        }
      });
    var p = t.querySelector('[data-act="dup-add-anyway"]');
    p &&
      p.addEventListener("click", function () {
        C &&
          (de(C.rec),
          (C = null),
          (u.duplicateOfId = null),
          (u.formOpen = !1),
          (u.editingId = null),
          y());
      });
    var g = t.querySelector('[data-act="dup-cancel"]');
    g &&
      g.addEventListener("click", function () {
        ((C = null), (u.duplicateOfId = null), y());
      });
    var S = t.querySelector('[data-act="toggle-analytics"]');
    S &&
      S.addEventListener("click", function () {
        ((u.analyticsOpen = !u.analyticsOpen), y());
      });
    var x = t.querySelector('[data-act="normalize-organizers"]');
    x &&
      x.addEventListener("click", function () {
        var h = Zt();
        (window.alert(
          h
            ? h +
                " hackathon record" +
                (h === 1 ? "" : "s") +
                " updated to a consistent organizer name."
            : "No duplicate organizer name variants found."
        ),
          y());
      });
    function A(h, c) {
      var b = u[h] || (u[h] = []),
        O = b.indexOf(c);
      O === -1 ? b.push(c) : b.splice(O, 1);
    }
    (t.querySelectorAll('[data-act="filter-org"]').forEach(function (h) {
      h.addEventListener("click", function () {
        (A("filterOrg", h.getAttribute("data-value")), y());
      });
    }),
      t.querySelectorAll('[data-act="filter-tech"]').forEach(function (h) {
        h.addEventListener("click", function () {
          (A("filterTech", h.getAttribute("data-value")), y());
        });
      }),
      t.querySelectorAll('[data-act="filter-year"]').forEach(function (h) {
        h.addEventListener("click", function () {
          (A("filterYear", h.getAttribute("data-value")), y());
        });
      }));
    var T = t.querySelector('[data-act="filter-clear"]');
    T &&
      T.addEventListener("click", function () {
        ((u.filterOrg = []), (u.filterTech = []), (u.filterYear = []), y());
      });
    var q = t.querySelector("#htw-search-input");
    q &&
      q.addEventListener("input", function () {
        u.searchQuery = q.value;
        var h = q.selectionStart;
        (J && clearTimeout(J),
          (J = setTimeout(function () {
            ((J = null), y());
            var c = R && R.querySelector("#htw-search-input");
            if (c) {
              c.focus();
              try {
                c.setSelectionRange(h, h);
              } catch {}
            }
          }, 120)));
      });
    var Z = t.querySelector("#htw-sort-select");
    (Z &&
      Z.addEventListener("change", function () {
        ((u.sortBy = Z.value), y());
      }),
      t.querySelectorAll('[data-act="import-pipeline"]').forEach(function (h) {
        h.addEventListener("click", function () {
          var c = h.getAttribute("data-pipeline-id"),
            b = Xt(c);
          (b && ((u.editingId = b.id), (u.formOpen = !0)), y());
        });
      }));
    var j = t.querySelector(".htw-form");
    if (j) {
      var se = j.querySelector(".htw-satisfaction-slider"),
        G = j.querySelector(".htw-satisfaction-output");
      (se &&
        G &&
        se.addEventListener("input", function () {
          G.textContent = se.value;
        }),
        j.addEventListener("submit", function (h) {
          h.preventDefault();
          var c = new FormData(j),
            b = String(c.get("name") || "").trim();
          if (b) {
            j.querySelectorAll(".htw-field-error").forEach(function (F) {
              F.textContent = "";
            });
            var O = ["githubRepo", "liveDemo", "presentationLink", "certificateLink"],
              z = {},
              k = null;
            if (
              (O.forEach(function (F) {
                var ae = String(c.get(F) || "").trim();
                if (((z[F] = ae), ae && !K(ae))) {
                  var me = j.querySelector('[data-error-for="' + F + '"]');
                  (me && (me.textContent = "Enter a valid http(s) URL."),
                    k || (k = j.querySelector('[name="' + F + '"]')));
                }
              }),
              k)
            ) {
              k.focus();
              return;
            }
            var B = j.getAttribute("data-id"),
              _ = new Date().toISOString(),
              M = B
                ? e.find(function (F) {
                    return F.id === B;
                  })
                : null,
              L = ie({
                id: B || re(),
                name: b,
                date: String(c.get("date") || ""),
                organizer: String(c.get("organizer") || "").trim(),
                teamName: String(c.get("teamName") || "").trim(),
                teamMembers: c.get("teamMembers"),
                myRole: String(c.get("myRole") || "").trim(),
                rank: c.get("rank"),
                totalTeams: c.get("totalTeams"),
                hoursWorked: c.get("hoursWorked"),
                satisfaction: c.get("satisfaction"),
                projectDescription: String(c.get("projectDescription") || "").trim(),
                technologiesUsed: String(c.get("technologiesUsed") || "").trim(),
                technicalChallenges: String(c.get("technicalChallenges") || "").trim(),
                biggestMistake: String(c.get("biggestMistake") || "").trim(),
                biggestLearning: String(c.get("biggestLearning") || "").trim(),
                whatWouldImprove: String(c.get("whatWouldImprove") || "").trim(),
                position: String(c.get("position") || "").trim(),
                prizeMoney: c.get("prizeMoney"),
                githubRepo: z.githubRepo,
                liveDemo: z.liveDemo,
                presentationLink: z.presentationLink,
                certificateLink: z.certificateLink,
                mode: String(c.get("mode") || "").trim(),
                venueCity: String(c.get("venueCity") || "").trim(),
                registrationFee: c.get("registrationFee"),
                organizerType: String(c.get("organizerType") || "").trim(),
                problemStatementTheme: String(c.get("problemStatementTheme") || "").trim(),
                internalRoundStatus: String(c.get("internalRoundStatus") || "").trim(),
                odStatus: String(c.get("odStatus") || "").trim(),
                odNote: String(c.get("odNote") || "").trim(),
                interviewMentions: M ? M.interviewMentions : [],
                pipelineId: M ? M.pipelineId : null,
                xpOutcomeAwarded: M ? M.xpOutcomeAwarded : !1,
                createdAt: M ? M.createdAt : _,
                updatedAt: _,
                postmortem: M ? M.postmortem : null
              });
            if (!M) {
              var te = Me(e, L.name, L.date, L.id);
              if (te) {
                ((C = { rec: L }), (u.duplicateOfId = te.id), y());
                return;
              }
            }
            (de(L),
              (C = null),
              (u.duplicateOfId = null),
              (u.formOpen = !1),
              (u.editingId = null),
              y());
          }
        }));
    }
    t.querySelectorAll(".htw-row").forEach(function (h) {
      var c = h.getAttribute("data-id"),
        b = h.querySelector('[data-act="edit"]'),
        O = h.querySelector('[data-act="delete"]'),
        z = h.querySelector('[data-act="toggle-details"]'),
        k = h.querySelector('[data-act="copy-bullet"]'),
        B = h.querySelector('[data-act="select-row"]');
      (B &&
        B.addEventListener("change", function () {
          (B.checked ? (u.selectedIds[c] = !0) : delete u.selectedIds[c], y());
        }),
        k &&
          k.addEventListener("click", function () {
            var _ = E().find(function (L) {
                return L.id === c;
              }),
              M = _ ? At(_) : "";
            M &&
              Et(M).then(function () {
                var L = k.textContent;
                ((k.textContent = "✅"),
                  setTimeout(function () {
                    k.textContent = L;
                  }, 1200));
              });
          }),
        z &&
          z.addEventListener("click", function () {
            ((u.expandedIds[c] = !u.expandedIds[c]), y());
          }),
        b &&
          b.addEventListener("click", function () {
            ((C = null), (u.duplicateOfId = null), (u.editingId = c), (u.formOpen = !0), y());
          }),
        O &&
          O.addEventListener("click", function () {
            var _ = E(),
              M = _.findIndex(function (te) {
                return te.id === c;
              });
            if (M !== -1) {
              var L = _[M];
              (_.splice(M, 1),
                N(_),
                dt(L, M),
                u.editingId === c && ((u.editingId = null), (u.formOpen = !1)),
                delete u.expandedIds[c],
                delete u.selectedIds[c],
                y());
            }
          }));
    });
    var P = t.querySelector('[data-act="select-all"]');
    P &&
      P.addEventListener("change", function () {
        var h = et(ze(e, u), u.sortBy).map(function (c) {
          return c.id;
        });
        (P.checked
          ? h.forEach(function (c) {
              u.selectedIds[c] = !0;
            })
          : h.forEach(function (c) {
              delete u.selectedIds[c];
            }),
          y());
      });
    var le = t.querySelector('[data-act="bulk-clear"]');
    le &&
      le.addEventListener("click", function () {
        ((u.selectedIds = {}), y());
      });
    var ee = t.querySelector('[data-act="bulk-delete"]');
    ee &&
      ee.addEventListener("click", function () {
        var h = Object.keys(u.selectedIds);
        if (h.length) {
          var c = {};
          if (
            (h.forEach(function (k) {
              c[k] = !0;
            }),
            !!window.confirm(
              "Delete " +
                h.length +
                " selected hackathon" +
                (h.length === 1 ? "" : "s") +
                "? You can undo this from the toast for a few seconds."
            ))
          ) {
            var b = E(),
              O = [],
              z = [];
            (b.forEach(function (k, B) {
              c[k.id] ? O.push({ rec: k, index: B }) : z.push(k);
            }),
              O.length &&
                (N(z),
                je(O),
                O.forEach(function (k) {
                  (delete u.selectedIds[k.rec.id],
                    delete u.expandedIds[k.rec.id],
                    u.editingId === k.rec.id && ((u.editingId = null), (u.formOpen = !1)));
                }),
                y()));
          }
        }
      });
    var he = t.querySelector('[data-act="bulk-set-organizer"]');
    (he &&
      he.addEventListener("click", function () {
        var h = Object.keys(u.selectedIds);
        if (h.length) {
          var c = window.prompt(
            "Set organizer for " +
              h.length +
              " selected hackathon" +
              (h.length === 1 ? "" : "s") +
              ":",
            ""
          );
          if (c !== null && ((c = c.trim()), !!c)) {
            var b = E(),
              O = {};
            h.forEach(function (k) {
              O[k] = !0;
            });
            var z = 0;
            (b.forEach(function (k) {
              O[k.id] &&
                k.organizer !== c &&
                ((k.organizer = c), (k.updatedAt = new Date().toISOString()), z++);
            }),
              N(b),
              y(),
              window.alert(
                z
                  ? z +
                      " hackathon record" +
                      (z === 1 ? "" : "s") +
                      ' updated to organizer "' +
                      c +
                      '".'
                  : "Selected records already had that organizer."
              ));
          }
        }
      }),
      t.querySelectorAll('[data-act="pm-field"]').forEach(function (h) {
        h.addEventListener("change", function () {
          xt(h.getAttribute("data-id"), h.getAttribute("data-field"), h.value);
        });
      }),
      t.querySelectorAll('[data-act="pm-regen"]').forEach(function (h) {
        h.addEventListener("click", function () {
          window.confirm(
            "Regenerate the AI postmortem? This will overwrite any manual edits for this hackathon."
          ) && (St(h.getAttribute("data-id")), y());
        });
      }),
      t.querySelectorAll('[data-act="sc-star"]').forEach(function (h) {
        h.addEventListener("click", function () {
          (It(
            h.getAttribute("data-id"),
            h.getAttribute("data-field"),
            h.getAttribute("data-value")
          ),
            y());
        });
      }),
      t.querySelectorAll('[data-act="add-mention"]').forEach(function (h) {
        h.addEventListener("click", function () {
          var c = h.getAttribute("data-id"),
            b = t.querySelector('.htw-mileage-company[data-id="' + c + '"]'),
            O = t.querySelector('.htw-mileage-note[data-id="' + c + '"]'),
            z = b ? b.value : "";
          if (!String(z || "").trim()) {
            b && b.focus();
            return;
          }
          (He(c, z, O ? O.value : ""), y());
        });
      }),
      t.querySelectorAll('[data-act="remove-mention"]').forEach(function (h) {
        h.addEventListener("click", function () {
          (qe(h.getAttribute("data-id"), h.getAttribute("data-mention-id")), y());
        });
      }));
  }
  window.__ARISE_HACKATHON_TRACKER_SCORING__ = {
    computeScorePct: Se,
    computeWeightedScore: W,
    xpBonusFactor: xe,
    findDuplicateCandidate: Me,
    mergeImportedRows: Ze,
    loadAll: E,
    applyFilters: ze,
    reinsertDeletedItems: Pe,
    normalizeRecord: ie,
    saveAll: N,
    addInterviewMention: He,
    removeInterviewMention: qe,
    computeExposureSplit: Ye,
    computeFeeAdjustedRoi: Je,
    computeGovtPipeline: Xe,
    computeOdSummary: Ve,
    computeInterviewMileage: Ke,
    readAttendanceRiskSummary: Qe
  };
  function ma() {
    if (!document.getElementById("hackathon-tracker-style")) {
      var e = document.createElement("style");
      ((e.id = "hackathon-tracker-style"),
        (e.textContent =
          '.htw-wrap{display:flex;flex-direction:column;gap:1rem;font-family:var(--font-body)}.htw-header{display:flex;flex-wrap:wrap;gap:.75rem;align-items:flex-start;justify-content:space-between}.htw-header-actions{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}.htw-file-input{display:none}.htw-title{margin:0;font-size:1rem;font-weight:700;color:var(--text-primary)}.htw-subtitle{margin:.2rem 0 0;font-size:.78rem;color:var(--text-tertiary)}.htw-btn{border-radius:10px;padding:.55rem .9rem;font-size:.8rem;font-weight:600;border:1px solid var(--border);cursor:pointer;transition:opacity .15s;white-space:nowrap}.htw-btn:hover{opacity:.85}.htw-btn-primary{background:var(--primary-soft);color:var(--primary-ink);border-color:color-mix(in srgb, var(--primary) 35%, var(--border))}.htw-btn-secondary{background:var(--surface);color:var(--text-primary)}.htw-add-btn{flex-shrink:0}.htw-form{background:var(--surface-soft, var(--surface));border:1px solid var(--border);border-radius:var(--radius-md);padding:1rem;display:flex;flex-direction:column;gap:.85rem}.htw-form-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:.75rem}.htw-form-grid-full{grid-template-columns:1fr}.htw-field{display:flex;flex-direction:column;gap:.3rem;font-size:.72rem;color:var(--text-tertiary);font-weight:600}.htw-field-full{grid-column:1/-1}.htw-field input,.htw-field select,.htw-field textarea{font-family:inherit;font-size:.82rem;color:var(--text-primary);background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:.5rem .6rem;resize:vertical}.htw-field input:focus,.htw-field select:focus,.htw-field textarea:focus{outline:2px solid color-mix(in srgb, var(--primary) 45%, transparent);outline-offset:1px}.htw-currency-input{display:flex;align-items:stretch}.htw-currency-input .htw-currency-symbol{display:flex;align-items:center;padding:0 .55rem;border:1px solid var(--border);border-right:none;border-radius:8px 0 0 8px;background:var(--surface-muted, var(--surface));color:var(--text-secondary);font-size:.82rem;font-weight:700}.htw-currency-input input{border-radius:0 8px 8px 0;flex:1;min-width:0}.htw-currency-input input:focus{outline-offset:-1px}.htw-field span{display:flex;align-items:center;justify-content:space-between;gap:.5rem}.htw-satisfaction-output{font-size:.85rem;font-weight:800;color:var(--primary);min-width:1.4em;text-align:right}.htw-satisfaction-slider{width:100%;accent-color:var(--primary);cursor:pointer;padding:.35rem 0}.htw-form-actions{display:flex;gap:.6rem;flex-wrap:wrap}.htw-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:.65rem}.htw-stat-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-md);padding:.75rem .9rem;display:flex;flex-direction:column;gap:.25rem}.htw-stat-label{font-size:.66rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-tertiary)}.htw-stat-value{font-size:1.15rem;font-weight:800;color:var(--primary);line-height:1.2}.htw-stat-sub{font-size:.68rem;color:var(--text-tertiary)}.htw-list{display:flex;flex-direction:column;gap:.6rem}.htw-row{display:flex;flex-direction:column;gap:.75rem;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-md);padding:.85rem 1rem}.htw-row-top{display:flex;justify-content:space-between;align-items:flex-start;gap:.75rem}.htw-row-title{display:flex;align-items:baseline;gap:.5rem;flex-wrap:wrap}.htw-row-title strong{color:var(--text-primary);font-size:.9rem}.htw-row-date{color:var(--text-secondary);font-size:.8rem}.htw-row-meta{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin-top:.4rem}.htw-tag{font-size:.66rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-tertiary);background:var(--surface-muted, var(--surface));border:1px solid var(--border);border-radius:6px;padding:.15rem .45rem}.htw-badge{font-size:.68rem;font-weight:700;border-radius:999px;padding:.18rem .6rem;border:1px solid color-mix(in srgb, var(--primary) 35%, var(--border));color:var(--primary);background:color-mix(in srgb, var(--primary) 14%, var(--surface))}.htw-meta-item{font-size:.72rem;color:var(--text-tertiary)}.htw-row-actions{display:flex;gap:.35rem;flex-shrink:0}.htw-details{display:flex;flex-direction:column;gap:.65rem;border-top:1px dashed var(--border);padding-top:.75rem}.htw-detail-label{font-size:.66rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-tertiary);margin-bottom:.2rem}.htw-detail-value{font-size:.8rem;color:var(--text-secondary);line-height:1.55;white-space:pre-wrap}.htw-detail-tags{display:flex;flex-wrap:wrap;gap:.35rem}.htw-badge-position{border-color:color-mix(in srgb, var(--success, var(--primary)) 35%, var(--border));color:var(--success, var(--primary));background:color-mix(in srgb, var(--success, var(--primary)) 14%, var(--surface))}.htw-field-error{font-size:.68rem;font-weight:600;color:var(--danger);min-height:.9em}.htw-links{display:flex;flex-wrap:wrap;gap:.5rem}.htw-link-btn{display:inline-flex;align-items:center;gap:.3rem;text-decoration:none;font-size:.76rem;padding:.4rem .75rem}.htw-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:1.9rem;height:1.9rem;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text-secondary);text-decoration:none;cursor:pointer;font-size:.85rem;transition:opacity .15s}.htw-icon-btn:hover{opacity:.8}.htw-icon-danger{color:var(--danger)}.htw-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:.4rem;padding:2rem 1rem;border:1px dashed var(--border);border-radius:var(--radius-md);color:var(--text-tertiary)}.htw-empty-icon{font-size:1.8rem}.htw-empty-title{font-weight:700;color:var(--text-primary);font-size:.9rem}.htw-empty-body{font-size:.78rem;max-width:32rem;line-height:1.5}.htw-wp{display:flex;flex-direction:column;gap:.3rem;margin-top:.5rem}.htw-wp-label{display:flex;align-items:center;justify-content:space-between;font-size:.68rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-tertiary)}.htw-wp-value{font-size:.72rem;font-weight:800;color:var(--text-primary)}.htw-wp-track{position:relative;width:100%;height:.5rem;border-radius:999px;background:var(--surface-muted, var(--surface));border:1px solid var(--border);overflow:hidden}.htw-wp-fill{height:100%;border-radius:999px;transition:width .4s ease}.htw-ad{display:flex;flex-direction:column;gap:1rem;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-md);padding:1rem}.htw-ad-header{display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap}.htw-ad-title{margin:0;font-size:.92rem;font-weight:700;color:var(--text-primary);display:flex;align-items:center;gap:.4rem}.htw-ad-subtitle{margin:.2rem 0 0;font-size:.74rem;color:var(--text-tertiary)}.htw-ad-toggle{background:var(--surface-muted, var(--surface));border:1px solid var(--border);border-radius:8px;padding:.35rem .65rem;cursor:pointer;color:var(--text-secondary);font-size:.74rem;font-weight:600;transition:opacity .15s}.htw-ad-toggle:hover{opacity:.8}.htw-ad-body{display:flex;flex-direction:column;gap:1.1rem}.htw-ad-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:.7rem}.htw-ad-metric{background:var(--surface-muted, var(--surface));border:1px solid var(--border);border-radius:var(--radius-md);padding:.7rem .85rem;display:flex;flex-direction:column;gap:.45rem}.htw-ad-metric-top{display:flex;align-items:baseline;justify-content:space-between;gap:.5rem}.htw-ad-metric-label{font-size:.64rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-tertiary)}.htw-ad-metric-value{font-size:1.05rem;font-weight:800;color:var(--text-primary);white-space:nowrap}.htw-ad-bar-track{position:relative;width:100%;height:.45rem;border-radius:999px;background:var(--surface);border:1px solid var(--border);overflow:hidden}.htw-ad-bar-fill{height:100%;border-radius:999px;transition:width .4s ease}.htw-ad-metric-sub{font-size:.66rem;color:var(--text-tertiary)}.htw-ad-section-title{font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-tertiary);margin:0 0 .5rem}.htw-ad-tech-list{display:flex;flex-direction:column;gap:.5rem}.htw-ad-tech-row{display:flex;flex-direction:column;gap:.25rem}.htw-ad-tech-top{display:flex;align-items:center;justify-content:space-between;font-size:.76rem;color:var(--text-primary);font-weight:600}.htw-ad-tech-count{color:var(--text-tertiary);font-weight:600;font-size:.68rem}.htw-ad-insights{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:.7rem}.htw-ad-insight-card{background:var(--surface-muted, var(--surface));border:1px solid var(--border);border-radius:var(--radius-md);padding:.7rem .85rem;display:flex;flex-direction:column;gap:.4rem}.htw-ad-insight-label{font-size:.64rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-tertiary);display:flex;align-items:center;gap:.35rem}.htw-ad-insight-body{font-size:.82rem;color:var(--text-primary);font-weight:700;line-height:1.4}.htw-ad-insight-empty{font-size:.76rem;color:var(--text-tertiary);font-style:italic;line-height:1.45}.htw-ad-mistake-wrap{display:flex;flex-wrap:wrap}.htw-ad-mistake-tag{display:inline-flex;align-items:center;gap:.3rem;font-size:.7rem;font-weight:600;color:var(--text-secondary);background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:.3rem .55rem;margin:0 .3rem .3rem 0}.htw-ad-mistake-count{color:var(--primary);font-weight:800}.htw-ad-trend-badge{display:inline-flex;align-items:center;gap:.3rem;font-size:.72rem;font-weight:700;border-radius:999px;padding:.2rem .6rem;width:fit-content}.htw-ad-trend-up{color:var(--success);background:color-mix(in srgb, var(--success) 16%, var(--surface));border:1px solid color-mix(in srgb, var(--success) 35%, var(--border))}.htw-ad-trend-down{color:var(--danger);background:color-mix(in srgb, var(--danger) 16%, var(--surface));border:1px solid color-mix(in srgb, var(--danger) 35%, var(--border))}.htw-ad-trend-flat{color:var(--text-tertiary);background:var(--surface);border:1px solid var(--border)}.htw-ad-trend-bars{display:flex;align-items:flex-end;gap:.25rem;height:3.4rem;overflow-x:auto;padding-top:.3rem}.htw-ad-trend-bar{flex:0 0 auto;width:.5rem;border-radius:4px 4px 0 0;min-height:3px}.htw-pm{display:flex;flex-direction:column;gap:.6rem;background:var(--surface-muted, var(--surface));border:1px dashed var(--border);border-radius:var(--radius-md);padding:.85rem 1rem;margin-top:.15rem}.htw-pm-header{display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap}.htw-pm-title{font-size:.82rem;font-weight:700;color:var(--text-primary)}.htw-pm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:.65rem}.htw-pm-input{min-height:3.2rem}.htw-countdown{display:flex;align-items:center;gap:.5rem;background:color-mix(in srgb, var(--primary) 12%, var(--surface));border:1px solid color-mix(in srgb, var(--primary) 35%, var(--border));border-radius:var(--radius-md);padding:.6rem .9rem;font-size:.8rem;color:var(--text-primary);font-weight:600}.htw-countdown-num{color:var(--primary);font-weight:800}.htw-filters{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center}.htw-filter-group{display:flex;flex-wrap:wrap;gap:.35rem;align-items:center}.htw-filter-label{font-size:.66rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-tertiary);margin-right:.15rem}.htw-filter-chip{border-radius:999px;padding:.28rem .7rem;font-size:.72rem;font-weight:600;border:1px solid var(--border);background:var(--surface);color:var(--text-secondary);cursor:pointer;transition:opacity .15s}.htw-filter-chip:hover{opacity:.8}.htw-filter-chip-active{background:color-mix(in srgb, var(--primary) 16%, var(--surface));border-color:color-mix(in srgb, var(--primary) 40%, var(--border));color:var(--primary)}.htw-filter-clear{border-radius:999px;padding:.28rem .7rem;font-size:.72rem;font-weight:700;border:1px dashed var(--border);background:var(--surface);color:var(--danger);cursor:pointer}@media(max-width:640px){.htw-header{flex-direction:column;align-items:stretch}.htw-header-actions{width:100%}.htw-header-actions .htw-btn{flex:1 1 auto}.htw-add-btn{width:100%}.htw-row-top{flex-direction:column}.htw-row-actions{width:100%;justify-content:flex-end}.htw-ad-header{flex-direction:column;align-items:stretch}.htw-ad-toggle{width:100%}}.htw-toolbar-row{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center}.htw-search-input{flex:1 1 220px;font-family:inherit;font-size:.8rem;color:var(--text-primary);background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:.5rem .7rem}.htw-search-input:focus{outline:2px solid color-mix(in srgb, var(--primary) 45%, transparent);outline-offset:1px}.htw-sort-select{font-family:inherit;font-size:.78rem;color:var(--text-primary);background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:.45rem .6rem;cursor:pointer}.htw-badges{display:flex;flex-wrap:wrap;gap:.4rem}.htw-badge-chip{display:inline-flex;align-items:center;gap:.3rem;font-size:.72rem;font-weight:700;border-radius:999px;padding:.25rem .65rem;border:1px solid color-mix(in srgb, var(--primary) 35%, var(--border));background:color-mix(in srgb, var(--primary) 12%, var(--surface));color:var(--primary)}.htw-pipeline-banner{display:flex;flex-direction:column;gap:.5rem;background:color-mix(in srgb, var(--success, var(--primary)) 10%, var(--surface));border:1px dashed color-mix(in srgb, var(--success, var(--primary)) 40%, var(--border));border-radius:var(--radius-md);padding:.75rem .9rem}.htw-pipeline-banner-title{font-size:.8rem;font-weight:700;color:var(--text-primary)}.htw-pipeline-item{display:flex;align-items:center;justify-content:space-between;gap:.6rem;font-size:.78rem;color:var(--text-secondary);flex-wrap:wrap}.htw-media-section{margin-top:.6rem}.htw-media-label{font-size:.66rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-tertiary);margin-bottom:.35rem}.htw-media-mount{min-height:2px}.htw-form-linked-note{font-size:.74rem;color:var(--text-tertiary);background:var(--surface-muted, var(--surface));border:1px dashed var(--border);border-radius:8px;padding:.5rem .7rem}@media(max-width:640px){.htw-toolbar-row{flex-direction:column;align-items:stretch}.htw-sort-select{width:100%}}.htw-toast{position:sticky;bottom:.5rem;left:0;display:flex;align-items:center;justify-content:space-between;gap:.75rem;background:var(--text-primary);color:var(--surface);border-radius:var(--radius-md);padding:.65rem .9rem;font-size:.8rem;box-shadow:0 6px 20px rgba(0,0,0,.18);z-index:5}.htw-toast-msg{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.htw-toast-undo{flex-shrink:0;background:transparent;color:inherit;border-color:color-mix(in srgb, var(--surface) 45%, transparent)}.htw-dup-warning{display:flex;flex-direction:column;gap:.5rem;background:color-mix(in srgb, var(--danger) 10%, var(--surface));border:1px dashed color-mix(in srgb, var(--danger) 45%, var(--border));border-radius:var(--radius-md);padding:.85rem 1rem}.htw-dup-warning-title{font-size:.85rem;font-weight:700;color:var(--text-primary)}.htw-dup-warning-body{font-size:.8rem;color:var(--text-secondary);line-height:1.5}@media(max-width:640px){.htw-toast{flex-direction:column;align-items:stretch;text-align:center}}.htw-row-check{width:1.05rem;height:1.05rem;flex-shrink:0;cursor:pointer;accent-color:var(--primary);margin-right:.15rem}.htw-select-all-label{display:inline-flex;align-items:center;gap:.4rem;font-size:.78rem;font-weight:600;color:var(--text-secondary);cursor:pointer;flex-shrink:0}.htw-select-all-label .htw-row-check{margin-right:0}.htw-bulk-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.6rem;background:color-mix(in srgb, var(--primary) 10%, var(--surface));border:1px solid color-mix(in srgb, var(--primary) 35%, var(--border));border-radius:var(--radius-md);padding:.6rem .85rem}.htw-bulk-count{font-size:.8rem;font-weight:700;color:var(--text-primary)}.htw-bulk-actions{display:flex;flex-wrap:wrap;gap:.5rem}@media(max-width:640px){.htw-bulk-bar{flex-direction:column;align-items:stretch}.htw-bulk-actions{width:100%}.htw-bulk-actions .htw-btn{flex:1 1 auto}}.htw-form-section-label{font-size:.68rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--text-tertiary);grid-column:1/-1;margin:.2rem 0 -.35rem}.htw-od-badge{display:inline-flex;align-items:center;gap:.25rem;font-size:.66rem;font-weight:700;border-radius:999px;padding:.15rem .55rem;border:1px solid var(--border)}.htw-od-badge[data-tone="success"]{color:var(--success);background:color-mix(in srgb, var(--success) 14%, var(--surface));border-color:color-mix(in srgb, var(--success) 35%, var(--border))}.htw-od-badge[data-tone="warning"]{color:#e2b93b;background:color-mix(in srgb, #e2b93b 14%, var(--surface));border-color:color-mix(in srgb, #e2b93b 35%, var(--border))}.htw-od-badge[data-tone="danger"]{color:var(--danger);background:color-mix(in srgb, var(--danger) 14%, var(--surface));border-color:color-mix(in srgb, var(--danger) 35%, var(--border))}.htw-od-badge[data-tone="flat"]{color:var(--text-tertiary);background:var(--surface-muted, var(--surface))}.htw-mileage{display:flex;flex-direction:column;gap:.6rem;background:var(--surface-muted, var(--surface));border:1px dashed var(--border);border-radius:var(--radius-md);padding:.85rem 1rem;margin-top:.15rem}.htw-mileage-list{display:flex;flex-wrap:wrap;gap:.4rem}.htw-mileage-chip{display:inline-flex;align-items:center;gap:.3rem;font-size:.72rem;font-weight:600;color:var(--text-primary);background:var(--surface);border:1px solid var(--border);border-radius:999px;padding:.25rem .6rem}.htw-mileage-note{cursor:help;color:var(--text-tertiary)}.htw-mileage-remove{border:none;background:transparent;color:var(--danger);cursor:pointer;font-size:.7rem;padding:0;line-height:1}.htw-mileage-form{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}.htw-mileage-form input{font-family:inherit;font-size:.78rem;color:var(--text-primary);background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:.4rem .6rem;flex:1 1 140px;min-width:0}.htw-t3-warn{font-size:.78rem;font-weight:600;color:var(--text-primary);background:color-mix(in srgb, #e2b93b 14%, var(--surface));border:1px dashed color-mix(in srgb, #e2b93b 45%, var(--border));border-radius:var(--radius-md);padding:.6rem .85rem;margin-bottom:.6rem}.htw-sc{display:flex;flex-direction:column;gap:.5rem;background:var(--surface-muted, var(--surface));border:1px dashed var(--border);border-radius:var(--radius-md);padding:.85rem 1rem;margin-top:.15rem}.htw-sc-sub{font-size:.74rem;color:var(--text-tertiary);margin-top:-.25rem}.htw-sc-avg{font-size:.74rem;font-weight:800;color:var(--primary);background:color-mix(in srgb, var(--primary) 14%, var(--surface));border:1px solid color-mix(in srgb, var(--primary) 35%, var(--border));border-radius:999px;padding:.05rem .5rem;margin-left:.3rem}.htw-sc-row{display:flex;align-items:center;justify-content:space-between;gap:.6rem;flex-wrap:wrap}.htw-sc-label{font-size:.8rem;color:var(--text-primary);font-weight:600}.htw-sc-stars{display:flex;gap:.1rem}.htw-sc-star{background:transparent;border:none;cursor:pointer;font-size:1.05rem;line-height:1;padding:.1rem;color:var(--text-tertiary);transition:transform .1s,color .1s}.htw-sc-star:hover{transform:scale(1.15)}.htw-sc-star-filled{color:#e2b93b}'),
        document.head.appendChild(e));
    }
  }
})();
