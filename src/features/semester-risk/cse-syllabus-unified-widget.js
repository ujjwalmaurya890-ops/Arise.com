(function () {
  if (window.__ARISE_CSE_SYLLABUS_UNIFIED__) return;
  window.__ARISE_CSE_SYLLABUS_UNIFIED__ = !0;
  var ie = "cse-syllabus-progress-v1",
    q = "cse-syllabus-revision-v1",
    O = "cse-syllabus-custom-v1",
    oe = "cse-syllabus-difficulty-v1",
    J = "cse-syllabus-exam-dates-v1",
    be = "cse-syllabus-completion-timestamps-v1",
    ce = "cse-syllabus-internal-marks-v1",
    Ie = "cse-syllabus-topic-progress-v1",
    Pe = "focusSessionsV2",
    V = "cse-syllabus-gate-mode-v1",
    kt = "cse-syllabus-score-mode-v1",
    Ve = "arise-cgpa-tracker-v1",
    Re = "arise-attendance-tracker-v1",
    ee = "csu-unified-tab-v1",
    le = "cse-syllabus-ia-tracker-v1",
    _e = "cse-syllabus-ia-settings-v1",
    Xe = "csu-unified-root",
    $e = "csu-unified-style";
  function D(e, t) {
    try {
      var a = localStorage.getItem(e);
      return a ? JSON.parse(a) : t;
    } catch {
      return t;
    }
  }
  function M(e, t) {
    try {
      localStorage.setItem(e, JSON.stringify(t));
    } catch {}
  }
  function h(e) {
    return String(e ?? "").replace(/[&<>"']/g, function (t) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[t];
    });
  }
  function G() {
    return window.AriseCSEFullSyllabusConfig || null;
  }
  function ue() {
    var e = G();
    if (!e) return [];
    var t = D(O, { added: [], order: {}, removed: [], edits: {} }),
      a = {};
    (t.removed || []).forEach(function (c) {
      a[c] = !0;
    });
    var r = (e.SUBJECTS || [])
        .filter(function (c) {
          return !a[c.id];
        })
        .map(function (c) {
          var d = (t.edits || {})[c.id];
          return d ? Object.assign({}, c, d, { custom: !1 }) : Object.assign({}, c, { custom: !1 });
        }),
      s = (t.added || []).map(function (c) {
        return Object.assign({}, c, { custom: !0 });
      }),
      n = r.concat(s),
      i = {};
    return (
      n.forEach(function (c) {
        (i[c.sem] = i[c.sem] || []).push(c);
      }),
      Object.keys(i).forEach(function (c) {
        var d = (t.order || {})[c];
        d &&
          d.length &&
          i[c].sort(function (m, v) {
            var p = d.indexOf(m.id);
            p === -1 && (p = 999);
            var o = d.indexOf(v.id);
            return (o === -1 && (o = 999), p - o);
          });
      }),
      Object.keys(i)
        .sort(function (c, d) {
          return Number(c) - Number(d);
        })
        .reduce(function (c, d) {
          return c.concat(i[d]);
        }, [])
    );
  }
  function F(e) {
    var t = G();
    if (!t) return "Sem " + e;
    var a = (t.SEMESTERS || []).find(function (r) {
      return String(r.sem) === String(e);
    });
    return a ? a.label : "Sem " + e;
  }
  function ze(e) {
    var t = G();
    if (!t) return "var(--info)";
    var a = (t.SEMESTERS || []).find(function (r) {
      return String(r.sem) === String(e);
    });
    return a ? a.color : "var(--info)";
  }
  function Y() {
    return D(ie, {});
  }
  function U() {
    return D(oe, {});
  }
  function re() {
    return D(be, {});
  }
  function Ne() {
    return D(Ie, {});
  }
  function ye() {
    var e = D(Pe, []);
    return Array.isArray(e) ? e : [];
  }
  function K() {
    return D(ce, {});
  }
  function he() {
    return D(le, {});
  }
  function xe() {
    var e = { iaMax: 20, assignMax: 10, iaWeightPct: 80 };
    return Object.assign(e, D(_e, {}));
  }
  function X(e, t) {
    var a = String(e.name || "")
        .trim()
        .toLowerCase(),
      r = 0;
    return (
      t.forEach(function (s) {
        if (s) {
          var n = Number(s.minutes) || 0;
          if (!(n <= 0)) {
            if (s.subjectId === e.id) {
              r += n;
              return;
            }
            !s.subjectId &&
              String(s.task || "")
                .trim()
                .toLowerCase() === a &&
              (r += n);
          }
        }
      }),
      r
    );
  }
  function te(e) {
    return ((e = Math.round(e)), e < 60 ? e + "m" : Math.floor(e / 60) + "h " + (e % 60) + "m");
  }
  function ae(e, t) {
    if (t[e.id]) return 100;
    if (!e.units || !e.units.length) return null;
    var a = Ne()[e.id] || {},
      r = e.units.reduce(function (n, i) {
        return n + (Number(i.weightagePct) || 0);
      }, 0);
    r <= 0 && (r = e.units.length);
    var s = e.units.reduce(function (n, i) {
      var c = Number(i.weightagePct);
      return ((!isFinite(c) || c <= 0) && (c = r / e.units.length), n + (a[i.id] ? c : 0));
    }, 0);
    return Math.round((s / r) * 100);
  }
  function Ze() {
    var e = ue(),
      t = Y(),
      a = ye(),
      r = 0,
      s = 0,
      n = 0,
      i = 0,
      c = {},
      d = {};
    e.forEach(function (p) {
      var o = !!t[p.id],
        g = Number(p.credits) || 0;
      (o && r++,
        (s += g),
        o && (n += g),
        (i += X(p, a)),
        (c[p.sem] = c[p.sem] || { total: 0, done: 0 }),
        c[p.sem].total++,
        o && c[p.sem].done++,
        (d[p.type] = d[p.type] || { total: 0, done: 0 }),
        d[p.type].total++,
        o && d[p.type].done++);
    });
    var m = e.length ? Math.round((r / e.length) * 100) : 0,
      v = s ? Math.round((n / s) * 100) : 0;
    return {
      total: e.length,
      done: r,
      simplePct: m,
      creditPct: v,
      totalCr: s,
      doneCr: n,
      totalMin: i,
      bySem: c,
      byType: d
    };
  }
  function we(e, t) {
    e = e || {};
    var a = [e.ia1, e.ia2, e.ia3]
        .filter(function (i) {
          return i != null;
        })
        .map(function (i) {
          return (i / t.iaMax) * 100;
        }),
      r = null;
    a.length === 1
      ? (r = a[0])
      : a.length >= 2 &&
        (a.sort(function (i, c) {
          return c - i;
        }),
        (r = (a[0] + a[1]) / 2));
    var s = e.assignment != null ? (e.assignment / t.assignMax) * 100 : null,
      n = null;
    return (
      r != null && s != null
        ? (n = r * (t.iaWeightPct / 100) + s * (1 - t.iaWeightPct / 100))
        : r != null
          ? (n = r)
          : s != null && (n = s),
      { iaPct: r, asPct: s, combined: n, tests: a.length }
    );
  }
  var er = {
      "s2-3": [
        {
          label: "GATE DSA PYQs – GFG",
          url: "https://www.geeksforgeeks.org/data-structures-gq/",
          type: "gate"
        },
        {
          label: "Striver DSA Sheet",
          url: "https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/",
          type: "placement"
        }
      ],
      "s3-5": [
        {
          label: "GATE OS PYQs – GFG",
          url: "https://www.geeksforgeeks.org/operating-systems-gq/",
          type: "gate"
        },
        {
          label: "OS Interview Qs – InterviewBit",
          url: "https://www.interviewbit.com/operating-system-interview-questions/",
          type: "placement"
        }
      ],
      "s3-6": [
        {
          label: "GATE DBMS PYQs – GFG",
          url: "https://www.geeksforgeeks.org/dbms-gq/",
          type: "gate"
        },
        {
          label: "SQL Interview Qs – InterviewBit",
          url: "https://www.interviewbit.com/sql-interview-questions/",
          type: "placement"
        }
      ],
      "s4-1": [
        {
          label: "GATE TOC PYQs – GFG",
          url: "https://www.geeksforgeeks.org/theory-of-computation-automata-gq/",
          type: "gate"
        }
      ],
      "s4-2": [
        {
          label: "GATE CN PYQs – GFG",
          url: "https://www.geeksforgeeks.org/computer-network-gq/",
          type: "gate"
        },
        {
          label: "CN Interview Qs",
          url: "https://www.interviewbit.com/networking-interview-questions/",
          type: "placement"
        }
      ],
      "s4-4": [
        {
          label: "GATE DAA PYQs – GFG",
          url: "https://www.geeksforgeeks.org/algorithms-gq/",
          type: "gate"
        },
        {
          label: "Algorithm Interview Qs",
          url: "https://www.interviewbit.com/algorithm-interview-questions/",
          type: "placement"
        }
      ],
      "s6-1": [
        {
          label: "ML Interview Qs – GFG",
          url: "https://www.geeksforgeeks.org/machine-learning-interview-questions/",
          type: "placement"
        }
      ]
    },
    rr = [
      "subjects",
      "priority",
      "ia-tracker",
      "revision",
      "overview",
      "analytics",
      "resources",
      "college-sync",
      "data"
    ],
    hr = {
      subjects: "📋 Subjects",
      priority: "🎯 Priority",
      "ia-tracker": "📝 IA Tracker",
      revision: "🔄 Revision",
      overview: "📊 Overview",
      analytics: "📈 Analytics",
      resources: "🔗 Resources",
      "college-sync": "🏫 College Sync",
      data: "⚙️ Data"
    },
    u = {
      tab: D(ee, "subjects"),
      search: "",
      sem: "All",
      type: "All",
      status: "All",
      addOpen: !1,
      editId: null,
      openId: null,
      sort: "default",
      focusSearch: null,
      filteredIds: []
    };
  rr.indexOf(u.tab) === -1 && (u.tab = "subjects");
  function xr() {
    if (!document.getElementById($e)) {
      var e = document.createElement("style");
      ((e.id = $e),
        (e.textContent = `
      #csu-unified-root {
        background: var(--surface);
        border: 1px solid color-mix(in srgb, var(--text-primary) 8%, transparent);
        border-radius: 1rem;
        margin: 0 0 1.25rem 0;
        overflow: hidden;
        box-shadow: var(--shadow-sm, 0 1px 4px rgba(0,0,0,.2));
      }
      .csu-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 1rem;
        padding: 1.1rem 1.4rem .9rem;
        background: linear-gradient(135deg, color-mix(in srgb, var(--primary) 7%, var(--surface)) 0%, var(--surface) 100%);
        border-bottom: 1px solid color-mix(in srgb, var(--text-primary) 7%, transparent);
      }
      .csu-header-meta { flex: 1; min-width: 0; }
      #csu-unified-root :is(button, a, input, select, summary):focus-visible {
        outline: 2px solid var(--text-primary); outline-offset: 3px;
      }
      @media (max-width: 560px) {
        #csu-unified-root .csu-rs-info { min-width: 0; }
        #csu-unified-root .csu-rs-focus { white-space: normal; }
      }
      .csu-header-title {
        font-family: var(--font-display, inherit);
        font-size: 1rem;
        font-weight: 700;
        color: var(--text-primary);
        display: flex;
        align-items: center;
        gap: .4rem;
        flex-wrap: wrap;
      }
      .csu-header-badge {
        font-size: .62rem;
        font-weight: 700;
        padding: .15rem .55rem;
        border-radius: 999px;
        background: color-mix(in srgb, var(--primary) 14%, transparent);
        color: var(--primary);
        border: 1px solid color-mix(in srgb, var(--primary) 30%, transparent);
      }
      .csu-header-sub {
        font-size: .68rem;
        color: var(--text-tertiary);
        margin-top: .2rem;
        line-height: 1.5;
      }
      .csu-kpi-row {
        display: flex;
        flex-wrap: wrap;
        gap: .5rem;
        margin-top: .6rem;
      }
      .csu-kpi {
        background: color-mix(in srgb, var(--text-primary) 4%, transparent);
        border: 1px solid color-mix(in srgb, var(--text-primary) 7%, transparent);
        border-radius: .55rem;
        padding: .35rem .6rem;
        text-align: center;
        min-width: 72px;
      }
      .csu-kpi-val {
        font-family: 'JetBrains Mono', monospace;
        font-size: .95rem;
        font-weight: 700;
        color: var(--text-primary);
        line-height: 1;
      }
      .csu-kpi-lbl {
        font-size: .58rem;
        color: var(--text-tertiary);
        margin-top: .15rem;
        white-space: nowrap;
      }
      /* Tab nav */
      .csu-tabs {
        display: flex;
        gap: 0;
        overflow-x: auto;
        scrollbar-width: none;
        border-bottom: 1px solid color-mix(in srgb, var(--text-primary) 7%, transparent);
        background: color-mix(in srgb, var(--surface-muted, var(--surface)) 70%, transparent);
      }
      .csu-tabs::-webkit-scrollbar { display: none; }
      .csu-tab-btn {
        padding: .55rem 1rem;
        font-size: .75rem;
        font-weight: 600;
        background: none;
        border: none;
        border-bottom: 2.5px solid transparent;
        color: var(--text-tertiary);
        cursor: pointer;
        white-space: nowrap;
        transition: color .13s, border-color .13s;
      }
      .csu-tab-btn:hover { color: var(--text-primary); }
      .csu-tab-btn[data-active="1"] {
        color: var(--primary);
        border-bottom-color: var(--primary);
        background: color-mix(in srgb, var(--primary) 5%, transparent);
      }
      /* Tab body */
      .csu-tab-body { padding: 1rem 1.25rem 1.4rem; }

      /* shared helpers */
      .csu-section-title {
        font-size: .78rem;
        font-weight: 700;
        color: var(--text-primary);
        margin: 0 0 .65rem;
        display: flex;
        align-items: center;
        gap: .4rem;
      }
      .csu-card {
        background: color-mix(in srgb, var(--text-primary) 3%, transparent);
        border: 1px solid color-mix(in srgb, var(--text-primary) 7%, transparent);
        border-radius: .7rem;
        padding: .75rem 1rem;
        margin-bottom: .75rem;
      }
      .csu-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: .6rem; }
      @media (max-width:540px) { .csu-grid2 { grid-template-columns: 1fr; } }
      .csu-grid4 { display: grid; grid-template-columns: repeat(4,1fr); gap: .5rem; }
      @media (max-width:540px) { .csu-grid4 { grid-template-columns: repeat(2,1fr); } }

      /* Overview tab */
      .csu-progress-bars { display: flex; flex-direction: column; gap: .3rem; }
      .csu-bar-row { display: flex; align-items: center; gap: .5rem; font-size: .7rem; color: var(--text-secondary); }
      .csu-bar-label { width: 72px; flex-shrink: 0; }
      .csu-bar-track { flex: 1; height: 7px; border-radius: 999px; background: color-mix(in srgb, var(--text-primary) 8%, transparent); overflow: hidden; }
      .csu-bar-fill { height: 100%; border-radius: 999px; transition: width .5s ease; }
      .csu-bar-pct { width: 38px; text-align: right; font-family: 'JetBrains Mono', monospace; font-size: .67rem; color: var(--text-tertiary); }

      /* Subject list tab */
      .csu-toolbar { display: flex; flex-wrap: wrap; gap: .45rem; margin-bottom: .7rem; align-items: center; }
      .csu-input, .csu-select {
        background: var(--surface);
        border: 1px solid color-mix(in srgb, var(--text-primary) 10%, transparent);
        color: var(--text-primary);
        border-radius: .45rem;
        padding: .38rem .55rem;
        font-size: .73rem;
        outline: none;
      }
      .csu-input { flex: 1; min-width: 150px; }
      .csu-btn {
        background: color-mix(in srgb, var(--primary) 12%, transparent);
        color: var(--primary);
        border: 1px solid color-mix(in srgb, var(--primary) 25%, transparent);
        border-radius: .45rem;
        padding: .38rem .65rem;
        font-size: .71rem;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
      }
      .csu-btn:hover { background: color-mix(in srgb, var(--primary) 20%, transparent); }
      .csu-btn-ghost { background: none; border: 1px solid color-mix(in srgb, var(--text-primary) 12%, transparent); color: var(--text-secondary); }
      .csu-subj-list { display: flex; flex-direction: column; gap: .28rem; max-height: 520px; overflow-y: auto; padding-right: .15rem; }
      .csu-subj-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: .5rem;
        padding: .42rem .55rem;
        border-radius: .5rem;
        background: color-mix(in srgb, var(--text-primary) 3%, transparent);
        font-size: .74rem;
        cursor: pointer;
        transition: background .1s;
      }
      .csu-subj-row:hover { background: color-mix(in srgb, var(--primary) 7%, transparent); }
      .csu-subj-check {
        width: 16px; height: 16px;
        border-radius: 4px;
        border: 1px solid color-mix(in srgb, var(--text-primary) 25%, transparent);
        flex-shrink: 0;
        display: flex; align-items: center; justify-content: center;
        font-size: 10px; color: var(--surface);
      }
      .csu-subj-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-secondary); }
      .csu-subj-name[data-done="1"] { text-decoration: line-through; color: var(--text-tertiary); }
      .csu-subj-meta { font-size: .62rem; color: var(--text-tertiary); flex-shrink: 0; }
      .csu-tag {
        font-size: .58rem; font-weight: 700; text-transform: uppercase;
        padding: .08rem .42rem; border-radius: 999px; flex-shrink: 0;
      }
      .csu-chip {
        font-size: .6rem; font-weight: 700;
        padding: .08rem .42rem; border-radius: 999px; flex-shrink: 0;
      }
      .csu-chip-rev { color: var(--secondary); background: color-mix(in srgb, var(--secondary) 14%, transparent); }
      .csu-chip-due { color: var(--danger); background: color-mix(in srgb, var(--danger) 13%, transparent); }
      .csu-chip-pc  { color: var(--warning); background: color-mix(in srgb, var(--warning) 13%, transparent); border: 1px solid color-mix(in srgb, var(--warning) 25%, transparent); }
      .csu-chip-gate { color: var(--info); background: var(--info, #3b82f6)1a; }
      .csu-units-bar { display: inline-block; width: 44px; height: 5px; border-radius: 999px; background: color-mix(in srgb, var(--text-primary) 10%, transparent); overflow: hidden; vertical-align: middle; margin-left: .3rem; }
      .csu-units-fill { display: block; height: 100%; border-radius: 999px; }
      .csu-empty { font-size: .75rem; color: var(--text-tertiary); text-align: center; padding: 1.2rem 0; }

      /* Priority tab */
      .csu-prio-row {
        display: flex;
        align-items: flex-start;
        gap: .65rem;
        padding: .45rem .55rem;
        border-radius: .5rem;
        background: color-mix(in srgb, var(--text-primary) 3%, transparent);
        margin-bottom: .3rem;
        font-size: .74rem;
      }
      .csu-prio-rank { font-family: 'JetBrains Mono', monospace; font-weight: 700; color: var(--primary); width: 22px; flex-shrink: 0; }
      .csu-prio-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: .2rem; }
      .csu-prio-name { color: var(--text-secondary); font-weight: 600; }
      .csu-prio-meta { font-size: .62rem; color: var(--text-tertiary); }
      .csu-prio-why { font-size: .64rem; color: var(--text-tertiary); line-height: 1.45; font-style: italic; }
      .csu-prio-score { font-family: 'JetBrains Mono', monospace; font-size: .68rem; color: var(--text-tertiary); flex-shrink: 0; }

      /* Analytics tab */
      .csu-ana-stat { text-align: center; }
      .csu-ana-val { font-family: 'JetBrains Mono', monospace; font-size: 1rem; font-weight: 700; color: var(--text-primary); }
      .csu-ana-lbl { font-size: .6rem; color: var(--text-tertiary); margin-top: .1rem; }
      .csu-corr-tone-up { color: var(--success); }
      .csu-corr-tone-down { color: var(--danger); }
      .csu-corr-tone-flat { color: var(--text-tertiary); }

      /* IA Tracker */
      .csu-ia-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: .5rem;
        padding: .45rem .55rem;
        border-radius: .5rem;
        background: color-mix(in srgb, var(--text-primary) 3%, transparent);
        margin-bottom: .28rem;
        font-size: .73rem;
      }
      .csu-ia-name { flex: 1; min-width: 140px; color: var(--text-secondary); font-weight: 600; }
      .csu-ia-num { width: 64px; }
      .csu-ia-badge {
        font-size: .6rem; font-weight: 700; padding: .1rem .45rem; border-radius: 999px;
        flex-shrink: 0;
      }
      .csu-ia-badge-ok { color: var(--success); background: color-mix(in srgb, var(--success) 12%, transparent); }
      .csu-ia-badge-warn { color: var(--warning); background: color-mix(in srgb, var(--warning) 13%, transparent); }
      .csu-ia-badge-danger { color: var(--danger); background: color-mix(in srgb, var(--danger) 12%, transparent); }
      .csu-ia-badge-none { color: var(--text-tertiary); background: color-mix(in srgb, var(--text-primary) 6%, transparent); }
      input.csu-ia-num {
        background: var(--surface);
        border: 1px solid color-mix(in srgb, var(--text-primary) 12%, transparent);
        color: var(--text-primary);
        border-radius: .4rem;
        padding: .3rem .4rem;
        font-size: .7rem;
        outline: none;
      }

      /* Resources */
      .csu-res-subj { margin-bottom: .6rem; }
      .csu-res-subj-name { font-size: .75rem; font-weight: 700; color: var(--text-primary); margin-bottom: .3rem; }
      .csu-res-links { display: flex; flex-wrap: wrap; gap: .35rem; }
      .csu-res-link {
        font-size: .68rem;
        color: var(--info);
        border: 1px solid color-mix(in srgb, var(--info) 25%, transparent);
        border-radius: .4rem;
        padding: .25rem .55rem;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: .3rem;
      }
      .csu-res-link:hover { background: color-mix(in srgb, var(--info) 8%, transparent); }
      .csu-res-tag-gate { color: var(--warning); border-color: color-mix(in srgb, var(--warning) 25%, transparent); }
      .csu-res-tag-placement { color: var(--success); border-color: color-mix(in srgb, var(--success) 30%, transparent); }

      /* College sync */
      .csu-cs-row {
        display: flex; align-items: center; gap: .5rem;
        font-size: .72rem; padding: .38rem .5rem; border-radius: .45rem;
        background: color-mix(in srgb, var(--text-primary) 3%, transparent);
        margin-bottom: .25rem; cursor: pointer;
      }
      .csu-cs-row-hidden { opacity: .45; }
      .csu-cs-row-hidden .csu-cs-name { text-decoration: line-through; }
      .csu-cs-name { flex: 1; color: var(--text-secondary); }
      .csu-cs-type { font-size: .58rem; color: var(--text-tertiary); background: color-mix(in srgb, var(--text-primary) 8%, transparent); padding: .05rem .4rem; border-radius: 999px; }
      .csu-cs-custom { color: var(--primary); background: color-mix(in srgb, var(--primary) 12%, transparent); }
      .csu-note { font-size: .64rem; color: var(--text-tertiary); line-height: 1.55; margin-top: .5rem; }

      /* Data tab */
      .csu-data-btn-row { display: flex; flex-wrap: wrap; gap: .45rem; margin-top: .6rem; }

      /* v202 additions: detail drawer, revision, add-subject, bulk */
      .csu-chev { background: none; border: none; color: var(--text-tertiary); cursor: pointer; font-size: .72rem; padding: .1rem .35rem; border-radius: .3rem; flex-shrink: 0; }
      .csu-chev:hover { color: var(--text-primary); background: color-mix(in srgb, var(--text-primary) 8%, transparent); }
      .csu-chip-diff { color: var(--warning); background: color-mix(in srgb, var(--warning) 9%, transparent); }
      .csu-drawer { display: flex; flex-direction: column; gap: .55rem; background: color-mix(in srgb, var(--info) 5%, transparent); border: 1px solid color-mix(in srgb, var(--info) 16%, transparent); border-radius: .6rem; padding: .6rem .7rem; margin: 0 0 .3rem .4rem; }
      .csu-drawer-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: .55rem; }
      .csu-drawer-cell { display: flex; flex-direction: column; gap: .3rem; font-size: .68rem; color: var(--text-secondary); }
      .csu-drawer-lbl { font-size: .6rem; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: var(--text-tertiary); }
      .csu-dots { display: inline-flex; gap: 2px; }
      .csu-dot { width: 18px; height: 18px; padding: 0; border: none; background: none; cursor: pointer; font-size: 13px; line-height: 18px; color: color-mix(in srgb, var(--text-primary) 18%, transparent); }
      .csu-dot[data-filled="1"] { color: var(--warning); }
      .csu-unit-row { display: flex; align-items: center; gap: .45rem; font-size: .7rem; color: var(--text-secondary); padding: .12rem 0; cursor: pointer; }
      .csu-unit-row span.csu-unit-name { flex: 1; min-width: 0; }
      .csu-unit-row span.csu-unit-name[data-done="1"] { text-decoration: line-through; color: var(--text-tertiary); }
      .csu-unit-w { font-family: 'JetBrains Mono', monospace; font-size: .62rem; color: var(--text-tertiary); }
      .csu-inline { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem; }
      .csu-form { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr auto; gap: .45rem; align-items: center; background: color-mix(in srgb, var(--text-primary) 3%, transparent); border-radius: .6rem; padding: .55rem; margin-bottom: .6rem; }
      @media (max-width: 640px) { .csu-form { grid-template-columns: 1fr 1fr; } }
      .csu-bulk { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem; margin-bottom: .55rem; font-size: .66rem; color: var(--text-tertiary); }
      .csu-kpi-due .csu-kpi-val { color: var(--danger); }
      .csu-rev-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; font-size: .76rem; padding: .45rem .55rem; border-radius: .55rem; background: color-mix(in srgb, var(--text-primary) 3%, transparent); margin-bottom: .28rem; }
      .csu-rev-name { flex: 1; min-width: 120px; color: var(--text-secondary); }
      .csu-rev-boxes { font-size: .6rem; letter-spacing: 1px; color: var(--secondary); }
      .csu-stat-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(100px, 1fr)); gap: .45rem; margin-bottom: .6rem; }
      .csu-stat { background: color-mix(in srgb, var(--text-primary) 4%, transparent); border: 1px solid color-mix(in srgb, var(--text-primary) 6%, transparent); border-radius: .6rem; padding: .45rem .55rem; text-align: center; }
      .csu-stat-val { font-family: 'JetBrains Mono', monospace; font-size: 1rem; font-weight: 700; color: var(--text-primary); }
      .csu-stat-lbl { font-size: .6rem; color: var(--text-tertiary); margin-top: .1rem; }

      /* v203 additions */
      .csu-prio-row { cursor: pointer; }
      .csu-chip-risk { color: var(--danger); background: color-mix(in srgb, var(--danger) 13%, transparent); border: 1px solid color-mix(in srgb, var(--danger) 25%, transparent); }
      .csu-banner { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; padding: .55rem .8rem; margin: 0 0 .7rem; border-radius: .7rem; font-size: .74rem; line-height: 1.45; color: var(--text-primary); }
      .csu-banner-warn { background: color-mix(in srgb, var(--warning) 12%, transparent); border: 1px dashed color-mix(in srgb, var(--warning) 45%, transparent); }
      .csu-banner-ok { background: color-mix(in srgb, var(--success) 10%, transparent); border: 1px dashed color-mix(in srgb, var(--success) 40%, transparent); }
      .csu-banner span { flex: 1; min-width: 180px; }
      .csu-sempace-row { display: flex; align-items: center; gap: .6rem; font-size: .72rem; padding: .3rem .5rem; border-radius: .4rem; background: color-mix(in srgb, var(--text-primary) 3%, transparent); margin-top: .25rem; }
      .csu-sempace-sem { width: 52px; flex-shrink: 0; font-weight: 600; color: var(--text-secondary); }
      .csu-sempace-cnt { width: 44px; flex-shrink: 0; font-family: 'JetBrains Mono', monospace; color: var(--text-tertiary); }
      .csu-sempace-fin { flex: 1; font-family: 'JetBrains Mono', monospace; color: var(--text-tertiary); }
    `),
        document.head.appendChild(e));
    }
  }
  var de = [1, 3, 7, 14, 30],
    tr = "cse-syllabus-xp-awarded-v1",
    wr = "arise_exam_tracker_v1";
  function H(e) {
    return e
      ? e === !0
        ? { flagged: !0, box: 1, lastReviewedAt: null, nextDueAt: Date.now() }
        : typeof e == "object"
          ? e
          : null
      : null;
  }
  function $(e) {
    return !!(e && e.flagged && (e.nextDueAt == null || e.nextDueAt <= Date.now()));
  }
  function Oe(e) {
    if (!e || e.nextDueAt == null) return "Due now";
    var t = Math.ceil((e.nextDueAt - Date.now()) / 864e5);
    return t <= 0 ? (t === 0 ? "Due today" : "Overdue " + Math.abs(t) + "d") : "in " + t + "d";
  }
  function ar(e) {
    var t = D(q, {});
    return e.filter(function (a) {
      return $(H(t[a.id]));
    }).length;
  }
  function ke(e, t) {
    var a = D(q, {});
    if (t) {
      var r = H(a[e]);
      a[e] = {
        flagged: !0,
        box: r && r.box ? r.box : 1,
        lastReviewedAt: r ? r.lastReviewedAt : null,
        nextDueAt: r && r.nextDueAt != null ? r.nextDueAt : Date.now()
      };
    } else delete a[e];
    M(q, a);
  }
  function kr(e) {
    var t = D(q, {}),
      a = H(t[e]) || { flagged: !0, box: 0 },
      r = Math.min((a.box || 0) + 1, de.length);
    ((t[e] = {
      flagged: !0,
      box: r,
      lastReviewedAt: Date.now(),
      nextDueAt: Date.now() + de[r - 1] * 864e5
    }),
      M(q, t));
  }
  function Sr() {
    try {
      var e = localStorage.getItem(wr);
      if (!e) return {};
      var t = JSON.parse(e);
      if (!t || !Array.isArray(t.exams)) return {};
      var a = new Date();
      a.setHours(0, 0, 0, 0);
      var r = {};
      return (
        t.exams.forEach(function (s) {
          if (!(!s || s.completed || !s.subjectName || !s.examDate)) {
            var n = String(s.subjectName).trim().toLowerCase();
            if (n) {
              var i = r[n];
              if (!i) {
                r[n] = s.examDate;
                return;
              }
              var c = new Date(s.examDate + "T00:00:00"),
                d = new Date(i + "T00:00:00"),
                m = c >= a,
                v = d >= a;
              ((m && !v) || (m && v && c < d) || (!m && !v && c > d)) && (r[n] = s.examDate);
            }
          }
        }),
        r
      );
    } catch {
      return {};
    }
  }
  function pe(e) {
    var t = D(J, {}),
      a = Sr(),
      r = {};
    return (
      e.forEach(function (s) {
        var n = String(s.name || "")
          .trim()
          .toLowerCase();
        t[s.id] ? (r[s.id] = t[s.id]) : a[n] && (r[s.id] = a[n]);
      }),
      Object.keys(t).forEach(function (s) {
        r[s] || (r[s] = t[s]);
      }),
      r
    );
  }
  function Se(e) {
    if (!e) return null;
    var t = new Date(e + "T00:00:00");
    if (isNaN(t.getTime())) return null;
    var a = new Date();
    a.setHours(0, 0, 0, 0);
    var r = Math.round((t - a) / 864e5);
    return {
      days: r,
      label: r < 0 ? "passed " + Math.abs(r) + "d ago" : r === 0 ? "today" : "in " + r + "d"
    };
  }
  function Er(e) {
    if (!(!e || !window.__XP_ENGINE__ || typeof window.__XP_ENGINE__.syllabusXP != "function")) {
      var t = D(tr, []);
      if ((Array.isArray(t) || (t = []), t.indexOf(e.id) === -1)) {
        try {
          window.__XP_ENGINE__.syllabusXP(e, 0);
        } catch {}
        (t.push(e.id), M(tr, t));
      }
    }
  }
  function Be(e, t) {
    var a = Y(),
      r = re(),
      s = new Date().toISOString(),
      n = {};
    (ue().forEach(function (i) {
      n[i.id] = i;
    }),
      e.forEach(function (i) {
        t ? ((a[i] = !0), r[i] || (r[i] = s), Er(n[i])) : (delete a[i], delete r[i]);
      }),
      M(ie, a),
      M(be, r),
      C());
  }
  function jr(e, t) {
    var a = U();
    (!t || a[e] === t ? delete a[e] : (a[e] = Math.max(1, Math.min(5, t))), M(oe, a));
  }
  function Ar(e, t) {
    var a = D(J, {});
    (t ? (a[e] = t) : delete a[e], M(J, a));
  }
  function Mr(e, t, a) {
    var r = Ne(),
      s = r[e] || {};
    (a ? (s[t] = !0) : delete s[t], (r[e] = s), M(Ie, r));
  }
  function Cr(e, t) {
    if (((t = Math.round(Number(t))), !t || t <= 0)) return !1;
    var a = ye();
    return (
      a.push({
        id: "cse-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        task: e.name,
        subjectId: e.id,
        category: "College",
        minutes: t,
        date: new Date().toISOString().split("T")[0],
        startedAt: null,
        endedAt: Date.now(),
        completedNote: "",
        rating: null,
        distractions: 0
      }),
      a.length > 2e3 && (a = a.slice(a.length - 2e3)),
      M(Pe, a),
      !0
    );
  }
  function me() {
    var e = D(O, null);
    return (
      (!e || typeof e != "object") && (e = {}),
      Array.isArray(e.added) || (e.added = []),
      (!e.edits || typeof e.edits != "object") && (e.edits = {}),
      (!e.order || typeof e.order != "object") && (e.order = {}),
      Array.isArray(e.removed) || (e.removed = []),
      e
    );
  }
  function Tr(e, t) {
    var a = me();
    (e.custom
      ? (a.added = a.added.map(function (r) {
          return r.id === e.id ? Object.assign({}, r, { pc: !!t }) : r;
        }))
      : (a.edits[e.id] = Object.assign({}, a.edits[e.id], { pc: !!t })),
      M(O, a));
  }
  function Dr(e, t, a) {
    var r = u.sort;
    if (r === "default") return e;
    var s = e.slice();
    return (
      s.sort(function (n, i) {
        if (r === "name") return String(n.name).localeCompare(String(i.name));
        if (r === "credits") return (Number(i.credits) || 0) - (Number(n.credits) || 0);
        if (r === "difficulty") return (t[i.id] || 0) - (t[n.id] || 0);
        if (r === "exam") {
          var c = a[n.id],
            d = a[i.id];
          return !c && !d ? 0 : c ? (d ? (c < d ? -1 : c > d ? 1 : 0) : -1) : 1;
        }
        return 0;
      }),
      s
    );
  }
  function Lr(e, t, a, r) {
    var s = "";
    t[e.id] &&
      (s +=
        '<span class="csu-chip csu-chip-diff" title="Self-rated difficulty">★ ' +
        t[e.id] +
        "/5</span>");
    var n = Se(a[e.id]);
    if (n && n.days >= 0) {
      var i = n.days <= 3 ? "var(--danger)" : n.days <= 14 ? "var(--warning)" : "var(--info)";
      s +=
        '<span class="csu-chip" style="color:' +
        i +
        ";background:color-mix(in srgb," +
        i +
        ' 14%,transparent)" title="Exam date ' +
        h(a[e.id]) +
        '">📅 ' +
        n.label +
        "</span>";
    }
    if (r) {
      var c = se(e, r.marks, r.att);
      c.atRisk &&
        (s +=
          '<span class="csu-chip csu-chip-risk" title="Backlog risk — ' +
          h(c.reasons.join("; ")) +
          '">⚠️ Backlog Risk</span>');
    }
    return s;
  }
  function Ir(e) {
    var t = ar(e);
    return t
      ? '<div class="csu-kpi csu-kpi-due"><div class="csu-kpi-val">' +
          t +
          '</div><div class="csu-kpi-lbl">Revise</div></div>'
      : "";
  }
  function Pr(e, t, a, r, s, n) {
    for (var i = h(e.id), c = !!t[e.id], d = a[e.id] || 0, m = "", v = 1; v <= 5; v++)
      m +=
        '<button class="csu-dot" data-diff-set="' +
        i +
        ":" +
        v +
        '" data-filled="' +
        (v <= d ? "1" : "0") +
        '" title="Rate difficulty ' +
        v +
        '/5">●</button>';
    var p = D(J, {}),
      o = r[e.id] || "",
      g = p[e.id] ? "your override" : o ? "auto from Exam Tracker" : "",
      l = Se(o),
      w =
        '<div class="csu-inline"><input type="date" class="csu-input" style="flex:0 0 auto;min-width:130px" data-exam-input="' +
        i +
        '" value="' +
        h(o) +
        '" />' +
        (l
          ? '<span style="font-size:.64rem;color:' +
            (l.days < 0
              ? "var(--text-tertiary)"
              : l.days <= 7
                ? "var(--danger)"
                : "var(--text-secondary)") +
            '">' +
            h(l.label) +
            "</span>"
          : "") +
        "</div>" +
        (g
          ? '<span class="csu-note" style="margin:0">' +
            h(g) +
            (p[e.id]
              ? " — clear the date to use the Exam Tracker's"
              : " — set a date to override") +
            "</span>"
          : ""),
      L = H(s[e.id]),
      f;
    if (L && L.flagged) {
      for (var k = "", b = 1; b <= de.length; b++) k += b <= (L.box || 0) ? "●" : "○";
      f =
        '<div class="csu-inline"><span class="csu-chip ' +
        ($(L) ? "csu-chip-due" : "csu-chip-rev") +
        '">🔄 ' +
        h(Oe(L)) +
        '</span><span class="csu-rev-boxes" title="Spaced-repetition box (review gaps grow: 3d, 7d, 14d, 30d)">' +
        k +
        '</span><button class="csu-btn" data-rev-review="' +
        i +
        '">✓ Reviewed</button><button class="csu-btn csu-btn-ghost" data-rev-off="' +
        i +
        '">✕ Remove</button></div>';
    } else
      f =
        '<div class="csu-inline"><button class="csu-btn csu-btn-ghost" data-rev-on="' +
        i +
        '">🔄 Flag for revision</button></div>';
    var S = X(e, n),
      x =
        '<div class="csu-inline"><input type="number" min="1" max="600" class="csu-input" style="flex:0 0 auto;min-width:0;width:84px" placeholder="Minutes" data-log-input="' +
        i +
        '" /><button class="csu-btn" data-log-save="' +
        i +
        '">⏱ Log</button><span style="font-size:.64rem;color:var(--text-tertiary)">' +
        (S ? te(S) + " logged" : "none yet") +
        "</span></div>",
      j = K()[e.id],
      T = se(e, K(), Ee()),
      P =
        '<div class="csu-inline"><input type="number" min="0" max="100" class="csu-input" style="flex:0 0 auto;min-width:0;width:84px" placeholder="0-100" data-marks-input="' +
        i +
        '" value="' +
        (j != null ? h(j) : "") +
        '" />' +
        (T.atRisk
          ? '<span class="csu-chip csu-chip-risk">⚠️ ' + h(T.reasons.join("; ")) + "</span>"
          : '<span style="font-size:.64rem;color:var(--text-tertiary)">' +
            (j != null ? "above " + qe : "optional — feeds Backlog Risk") +
            "</span>") +
        "</div>",
      N = !!(
        window.AriseCSEPlacementCriticalConfig &&
        window.AriseCSEPlacementCriticalConfig.SUBJECT_IDS &&
        window.AriseCSEPlacementCriticalConfig.SUBJECT_IDS[e.id]
      ),
      R =
        '<label class="csu-inline" style="cursor:' +
        (N ? "default" : "pointer") +
        '"><input type="checkbox" data-pc-set="' +
        i +
        '"' +
        (N || e.pc === !0 ? " checked" : "") +
        (N ? " disabled" : "") +
        " /> 🎯 Placement-critical" +
        (N ? ' <span class="csu-note" style="margin:0">(core, fixed)</span>' : "") +
        "</label>",
      E = "";
    if (e.units && e.units.length) {
      var _ = Ne()[e.id] || {},
        A = ae(e, t);
      E =
        '<div class="csu-drawer-cell"><span class="csu-drawer-lbl">Syllabus units — ' +
        A +
        "% weighted coverage</span>" +
        e.units
          .map(function (I) {
            var B = c || !!_[I.id];
            return (
              '<label class="csu-unit-row"><input type="checkbox" data-unit="' +
              i +
              ":" +
              h(I.id) +
              '"' +
              (B ? " checked" : "") +
              (c ? " disabled" : "") +
              ' /><span class="csu-unit-name" data-done="' +
              (B ? "1" : "0") +
              '">' +
              h(I.name) +
              "</span>" +
              (I.weightagePct != null
                ? '<span class="csu-unit-w">' + h(I.weightagePct) + "%</span>"
                : "") +
              "</label>"
            );
          })
          .join("") +
        (c
          ? '<span class="csu-note" style="margin:0">Subject is marked done, so units are locked as covered.</span>'
          : "") +
        "</div>";
    }
    return (
      '<div class="csu-drawer"><div class="csu-drawer-grid"><div class="csu-drawer-cell"><span class="csu-drawer-lbl">Difficulty</span><span class="csu-dots">' +
      m +
      '</span></div><div class="csu-drawer-cell"><span class="csu-drawer-lbl">Exam date</span>' +
      w +
      '</div><div class="csu-drawer-cell"><span class="csu-drawer-lbl">Revision</span>' +
      f +
      '</div><div class="csu-drawer-cell"><span class="csu-drawer-lbl">Study time</span>' +
      x +
      '</div><div class="csu-drawer-cell"><span class="csu-drawer-lbl">Internal marks</span>' +
      P +
      "</div></div>" +
      R +
      E +
      '<div class="csu-inline"><button class="csu-btn csu-btn-ghost" data-edit-open="' +
      i +
      '">✎ Edit</button><button class="csu-btn csu-btn-ghost" data-move="' +
      i +
      ':up" title="Move up within ' +
      h(F(e.sem)) +
      '">▲</button><button class="csu-btn csu-btn-ghost" data-move="' +
      i +
      ':down" title="Move down within ' +
      h(F(e.sem)) +
      '">▼</button>' +
      (e.custom
        ? '<button class="csu-btn csu-btn-ghost" data-del-custom="' +
          i +
          '" style="color:var(--danger)">🗑 Delete custom subject</button>'
        : "") +
      "</div>" +
      (u.editId === e.id ? Gr(e) : "") +
      "</div>"
    );
  }
  function Rr() {
    var e = G(),
      t = ((e && e.SEMESTERS) || [])
        .map(function (a) {
          return '<option value="' + h(a.sem) + '">Sem ' + h(a.sem) + "</option>";
        })
        .join("");
    return (
      '<div class="csu-form"><input class="csu-input" id="csu-add-name" placeholder="New subject name" /><input class="csu-input" id="csu-add-credits" type="number" min="1" max="12" value="3" placeholder="Credits" /><select class="csu-select" id="csu-add-type"><option>Core</option><option>Lab</option><option>Elective</option><option>Project</option></select><select class="csu-select" id="csu-add-sem">' +
      t +
      '</select><div class="csu-inline"><button class="csu-btn" id="csu-add-save">Add</button><button class="csu-btn csu-btn-ghost" id="csu-add-cancel">Cancel</button></div><label class="csu-inline" style="grid-column:1/-1;font-size:.68rem;color:var(--text-secondary);cursor:pointer"><input type="checkbox" id="csu-add-pc" /> 🎯 Placement-critical</label></div>'
    );
  }
  function _r(e, t) {
    var a = D(q, {}),
      r = e
        .map(function (o) {
          return { s: o, r: H(a[o.id]) };
        })
        .filter(function (o) {
          return o.r && o.r.flagged;
        });
    r.sort(function (o, g) {
      return (
        (o.r.nextDueAt == null ? 0 : o.r.nextDueAt) - (g.r.nextDueAt == null ? 0 : g.r.nextDueAt)
      );
    });
    var s = r.filter(function (o) {
        return $(o.r);
      }).length,
      n = r.filter(function (o) {
        return !$(o.r);
      })[0],
      i =
        '<div class="csu-stat-row"><div class="csu-stat"><div class="csu-stat-val"' +
        (s ? ' style="color:var(--danger)"' : "") +
        ">" +
        s +
        '</div><div class="csu-stat-lbl">Due now</div></div><div class="csu-stat"><div class="csu-stat-val">' +
        (r.length - s) +
        '</div><div class="csu-stat-lbl">Scheduled</div></div><div class="csu-stat"><div class="csu-stat-val">' +
        r.length +
        '</div><div class="csu-stat-lbl">Flagged</div></div><div class="csu-stat"><div class="csu-stat-val" style="font-size:.8rem">' +
        (n ? h(Oe(n.r)) : "—") +
        '</div><div class="csu-stat-lbl">Next up</div></div></div>',
      c = {};
    r.forEach(function (o) {
      c[o.s.id] = 1;
    });
    var d = e
        .filter(function (o) {
          return !c[o.id];
        })
        .sort(function (o, g) {
          return (t[g.id] ? 1 : 0) - (t[o.id] ? 1 : 0);
        }),
      m = d.filter(function (o) {
        return !!t[o.id];
      }).length,
      v =
        '<div class="csu-toolbar"><select class="csu-select" id="csu-rev-pick" style="flex:1;min-width:160px"><option value="">Flag a subject for revision…</option>' +
        d
          .map(function (o) {
            return (
              '<option value="' +
              h(o.id) +
              '">' +
              (t[o.id] ? "✓ " : "") +
              h(o.name) +
              " (" +
              h(F(o.sem)) +
              ")</option>"
            );
          })
          .join("") +
        '</select><button class="csu-btn" id="csu-rev-add">+ Flag</button>' +
        (m
          ? '<button class="csu-btn csu-btn-ghost" id="csu-rev-flag-done">🔄 Flag all ' +
            m +
            " completed</button>"
          : "") +
        "</div>",
      p = r
        .map(function (o) {
          for (var g = "", l = 1; l <= de.length; l++) g += l <= (o.r.box || 0) ? "●" : "○";
          var w = $(o.r);
          return (
            '<div class="csu-rev-row" style="border-left:2.5px solid ' +
            ze(o.s.sem) +
            '"><span class="csu-rev-name">' +
            h(o.s.name) +
            ' <span style="font-size:.62rem;color:var(--text-tertiary)">' +
            h(F(o.s.sem)) +
            '</span></span><span class="csu-rev-boxes" title="Box ' +
            (o.r.box || 0) +
            " of " +
            de.length +
            '">' +
            g +
            '</span><span class="csu-chip ' +
            (w ? "csu-chip-due" : "csu-chip-rev") +
            '">' +
            h(Oe(o.r)) +
            '</span><button class="csu-btn' +
            (w ? "" : " csu-btn-ghost") +
            '" data-rev-review="' +
            h(o.s.id) +
            '">✓ Reviewed</button><button class="csu-btn csu-btn-ghost" data-rev-off="' +
            h(o.s.id) +
            '" title="Remove from revision">✕</button></div>'
          );
        })
        .join("");
    return (
      i +
      v +
      (p ||
        `<div class="csu-empty">Nothing flagged yet. Flag a subject above, or use 🔄 on any subject's detail drawer.</div>`) +
      '<p class="csu-note">Each ✓ Reviewed moves a subject up one box, and the gap to its next review grows 3 → 7 → 14 → 30 days. Shares its data with the Syllabus+ panel, so flags set in either place show in both.</p>'
    );
  }
  function zr(e, t) {
    var a = {};
    e.forEach(function (f) {
      a[f.id] = f;
    });
    function r(f, k) {
      y.querySelectorAll(f).forEach(k);
    }
    (r("[data-open-id]", function (f) {
      f.addEventListener("click", function (k) {
        k.stopPropagation();
        var b = f.getAttribute("data-open-id");
        ((u.openId = u.openId === b ? null : b), C());
      });
    }),
      r("[data-diff-set]", function (f) {
        f.addEventListener("click", function () {
          var k = f.getAttribute("data-diff-set").split(":");
          (jr(k[0], parseInt(k[1], 10)), C());
        });
      }),
      r("[data-exam-input]", function (f) {
        f.addEventListener("change", function () {
          (Ar(f.getAttribute("data-exam-input"), f.value), C());
        });
      }),
      r("[data-rev-on]", function (f) {
        f.addEventListener("click", function () {
          (ke(f.getAttribute("data-rev-on"), !0), C());
        });
      }),
      r("[data-rev-off]", function (f) {
        f.addEventListener("click", function () {
          (ke(f.getAttribute("data-rev-off"), !1), C());
        });
      }),
      r("[data-rev-review]", function (f) {
        f.addEventListener("click", function () {
          (kr(f.getAttribute("data-rev-review")), C());
        });
      }),
      r("[data-unit]", function (f) {
        f.addEventListener("change", function () {
          var k = f.getAttribute("data-unit").split(":");
          (Mr(k[0], k[1], f.checked), C());
        });
      }),
      r("[data-log-save]", function (f) {
        f.addEventListener("click", function () {
          var k = f.getAttribute("data-log-save"),
            b = y.querySelector('[data-log-input="' + k + '"]');
          a[k] && b && Cr(a[k], b.value) && C();
        });
      }),
      r("[data-pc-set]", function (f) {
        f.addEventListener("change", function () {
          var k = a[f.getAttribute("data-pc-set")];
          k && (Tr(k, f.checked), C());
        });
      }),
      r("[data-del-custom]", function (f) {
        f.addEventListener("click", function () {
          var k = f.getAttribute("data-del-custom");
          if (
            window.confirm(
              "Delete this custom subject? Its saved progress will no longer be shown."
            )
          ) {
            var b = me();
            ((b.added = b.added.filter(function (S) {
              return S.id !== k;
            })),
              M(O, b),
              u.openId === k && (u.openId = null),
              C());
          }
        });
      }));
    var s = y.querySelector("#csu-sort");
    s &&
      s.addEventListener("change", function () {
        ((u.sort = s.value), C());
      });
    var n = y.querySelector("#csu-add-toggle");
    n &&
      n.addEventListener("click", function () {
        ((u.addOpen = !u.addOpen), C());
      });
    var i = y.querySelector("#csu-add-cancel");
    i &&
      i.addEventListener("click", function () {
        ((u.addOpen = !1), C());
      });
    var c = y.querySelector("#csu-add-save");
    c &&
      c.addEventListener("click", function () {
        var f = (y.querySelector("#csu-add-name").value || "").trim();
        if (f) {
          var k = Math.max(
              1,
              Math.min(12, parseInt(y.querySelector("#csu-add-credits").value, 10) || 3)
            ),
            b = y.querySelector("#csu-add-pc"),
            S = me();
          (S.added.push({
            id: "custom-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            name: f,
            credits: k,
            type: y.querySelector("#csu-add-type").value,
            sem: y.querySelector("#csu-add-sem").value,
            pc: !!(b && b.checked)
          }),
            M(O, S),
            (u.addOpen = !1),
            C());
        }
      });
    var d = y.querySelector("#csu-bulk-done"),
      m = y.querySelector("#csu-bulk-pending");
    (d &&
      d.addEventListener("click", function () {
        var f = u.filteredIds.slice();
        f.length &&
          window.confirm("Mark " + f.length + " filtered subject(s) as Done?") &&
          Be(f, !0);
      }),
      m &&
        m.addEventListener("click", function () {
          var f = u.filteredIds.slice();
          f.length &&
            window.confirm("Mark " + f.length + " filtered subject(s) as Pending?") &&
            Be(f, !1);
        }));
    var v = y.querySelector("#csu-rev-add"),
      p = y.querySelector("#csu-rev-pick");
    v &&
      p &&
      v.addEventListener("click", function () {
        p.value && (ke(p.value, !0), C());
      });
    var o = y.querySelector("#csu-rev-flag-done");
    (o &&
      o.addEventListener("click", function () {
        var f = D(q, {}),
          k = 0;
        (e.forEach(function (b) {
          t[b.id] && !H(f[b.id]) && (ke(b.id, !0), k++);
        }),
          k && C());
      }),
      r("[data-prio-jump]", function (f) {
        f.addEventListener("click", function (k) {
          k.stopPropagation();
          var b = f.getAttribute("data-prio-jump");
          ((u.tab = "subjects"),
            M(ee, u.tab),
            (u.search = ""),
            (u.sem = "All"),
            (u.type = "All"),
            (u.status = "All"),
            (u.openId = b),
            C());
          var S = y.querySelector('[data-toggle-id="' + b + '"]');
          if (S && S.scrollIntoView)
            try {
              S.scrollIntoView({ block: "center" });
            } catch {}
        });
      }),
      r("[data-edit-open]", function (f) {
        f.addEventListener("click", function () {
          var k = f.getAttribute("data-edit-open");
          ((u.editId = u.editId === k ? null : k), C());
        });
      }));
    var g = y.querySelector("#csu-edit-cancel");
    g &&
      g.addEventListener("click", function () {
        ((u.editId = null), C());
      });
    var l = y.querySelector("[data-edit-save]");
    (l &&
      l.addEventListener("click", function () {
        var f = l.getAttribute("data-edit-save"),
          k = a[f];
        if (k) {
          var b = (y.querySelector("#csu-edit-name").value || "").trim() || k.name,
            S = Math.max(
              1,
              Math.min(
                12,
                parseInt(y.querySelector("#csu-edit-credits").value, 10) || Number(k.credits) || 3
              )
            ),
            x = y.querySelector("#csu-edit-type").value,
            j = me();
          if (k.custom) {
            var T = y.querySelector("#csu-edit-sem").value;
            j.added = j.added.map(function (P) {
              return P.id === f
                ? Object.assign({}, P, { name: b, credits: S, type: x, sem: T })
                : P;
            });
          } else j.edits[f] = Object.assign({}, j.edits[f], { name: b, credits: S, type: x });
          (M(O, j), (u.editId = null), C());
        }
      }),
      r("[data-move]", function (f) {
        f.addEventListener("click", function () {
          var k = f.getAttribute("data-move").split(":"),
            b = a[k[0]];
          if (b) {
            var S = me(),
              x = String(b.sem),
              j = e
                .filter(function (A) {
                  return String(A.sem) === x;
                })
                .map(function (A) {
                  return A.id;
                }),
              T = S.order[x] && S.order[x].length ? S.order[x].slice() : j.slice();
            j.forEach(function (A) {
              T.indexOf(A) === -1 && T.push(A);
            });
            var P = T.filter(function (A) {
                return j.indexOf(A) !== -1;
              }),
              N = T.filter(function (A) {
                return j.indexOf(A) === -1;
              }),
              R = P.indexOf(k[0]),
              E = k[1] === "up" ? R - 1 : R + 1;
            if (!(R === -1 || E < 0 || E >= P.length)) {
              var _ = P[R];
              ((P[R] = P[E]), (P[E] = _), (S.order[x] = P.concat(N)), M(O, S), C());
            }
          }
        });
      }),
      r("[data-marks-input]", function (f) {
        f.addEventListener("change", function () {
          var k = f.getAttribute("data-marks-input"),
            b = parseInt(f.value, 10),
            S = K();
          (f.value === "" || isNaN(b) ? delete S[k] : (S[k] = Math.max(0, Math.min(100, b))),
            M(ce, S),
            C());
        });
      }));
    var w = y.querySelector("#csu-copy-summary");
    w &&
      w.addEventListener("click", function () {
        or(ir()).then(function (f) {
          ((w.textContent = f ? "✓ Copied" : "Copy blocked — use Download"),
            setTimeout(function () {
              w.isConnected && (w.textContent = "📋 Copy Summary");
            }, 1600));
        });
      });
    var L = y.querySelector("#csu-dl-summary");
    L &&
      L.addEventListener("click", function () {
        Fr("cse-syllabus-summary-" + new Date().toISOString().slice(0, 10) + ".txt", ir());
      });
  }
  var qe = 40;
  function sr(e) {
    return String(e ?? "")
      .trim()
      .toLowerCase();
  }
  function Ee() {
    var e = D(Re, null);
    return e && typeof e == "object" && Array.isArray(e.subjects) ? e : null;
  }
  function Nr(e, t) {
    if (!t) return null;
    var a = sr(e.name);
    if (!a) return null;
    var r = t.subjects.filter(function (c) {
      return c && sr(c.name) === a;
    })[0];
    if (!r) return null;
    var s = Number(r.total) || 0;
    if (s <= 0) return null;
    var n = ((Number(r.attended) || 0) / s) * 100,
      i =
        typeof r.threshold == "number" && isFinite(r.threshold) && r.threshold > 0
          ? r.threshold
          : Number(t.threshold) || 75;
    return { pct: n, threshold: i };
  }
  function se(e, t, a) {
    var r = [],
      s = t[e.id];
    s != null && s < qe && r.push("internal marks " + s + "/100 (below " + qe + ")");
    var n = Nr(e, a);
    return (
      n &&
        n.pct < n.threshold &&
        r.push("attendance " + n.pct.toFixed(1) + "% (below " + n.threshold + "%)"),
      { atRisk: r.length > 0, reasons: r }
    );
  }
  function nr(e) {
    var t = K(),
      a = Ee();
    return e.filter(function (r) {
      return se(r, t, a).atRisk;
    }).length;
  }
  function Or(e) {
    var t = nr(e);
    return t
      ? '<div class="csu-kpi csu-kpi-due"><div class="csu-kpi-val">' +
          t +
          '</div><div class="csu-kpi-lbl">At risk</div></div>'
      : "";
  }
  function Br(e, t) {
    var a = pe(e),
      r = e
        .filter(function (m) {
          return !t[m.id] && a[m.id];
        })
        .map(function (m) {
          return { s: m, ei: Se(a[m.id]) };
        })
        .filter(function (m) {
          return m.ei && m.ei.days >= 0 && m.ei.days <= 14;
        })
        .sort(function (m, v) {
          return m.ei.days - v.ei.days;
        });
    if (!r.length) return "";
    var s = r[0],
      n = ae(s.s, t),
      i = 100 - (n ?? 0),
      c =
        s.ei.days === 0
          ? "Exam today"
          : s.ei.days + (s.ei.days === 1 ? " day" : " days") + " to exam",
      d = i > 20;
    return (
      '<div class="csu-banner ' +
      (d ? "csu-banner-warn" : "csu-banner-ok") +
      '" data-exam-banner="1"><span>' +
      (d ? "⚠️ " : "✅ ") +
      c +
      ": <strong>" +
      h(s.s.name) +
      "</strong> — " +
      (n == null ? "not marked done yet" : i + "% of its units still pending") +
      (r.length > 1 ? " · +" + (r.length - 1) + " more within 14 days" : "") +
      '</span><button class="csu-btn csu-btn-ghost" data-prio-jump="' +
      h(s.s.id) +
      '">Open</button></div>'
    );
  }
  function qr(e, t, a) {
    var r = re(),
      s = U(),
      n = {};
    e.forEach(function (g) {
      n[g.id] = g;
    });
    var i = new Date(),
      c = new Date(i.getFullYear(), i.getMonth(), i.getDate()).getTime(),
      d = c - 13 * 864e5,
      m = 0,
      v = 0;
    Object.keys(r).forEach(function (g) {
      if (!(!n[g] || !t[g])) {
        var l = new Date(r[g]);
        if (!isNaN(l.getTime())) {
          var w = new Date(l.getFullYear(), l.getMonth(), l.getDate()).getTime();
          w >= d && w <= c && (m++, (v += s[g] || 3));
        }
      }
    });
    var p = m >= 3 ? v / 14 : null,
      o = Object.keys(a.bySem)
        .map(Number)
        .sort(function (g, l) {
          return g - l;
        })
        .map(function (g) {
          var l = a.bySem[g],
            w = l.total - l.done,
            L = 0;
          e.forEach(function (k) {
            Number(k.sem) === g && !t[k.id] && (L += s[k.id] || 3);
          });
          var f =
            w <= 0
              ? '<span style="color:var(--success);font-weight:600">✓ Complete</span>'
              : p
                ? "~" +
                  new Date(c + Math.ceil(L / p) * 864e5).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                  })
                : "—";
          return (
            '<div class="csu-sempace-row"><span class="csu-sempace-sem">Sem ' +
            g +
            '</span><span class="csu-sempace-cnt">' +
            l.done +
            "/" +
            l.total +
            '</span><span class="csu-sempace-fin">' +
            f +
            "</span></div>"
          );
        })
        .join("");
    return (
      '<div class="csu-card" data-sem-pace="1"><p class="csu-section-title">🗓️ Semester Pace Projection</p>' +
      (p
        ? '<p style="font-size:.72rem;color:var(--text-secondary)">At ~<strong>' +
          p.toFixed(2) +
          " difficulty-units/day</strong> over the last 14 days (unrated subjects count as 3/5), each semester is projected to finish on the dates below — assuming you keep the same pace.</p>"
        : '<p class="csu-note">Mark at least 3 subjects done within 14 days to unlock per-semester finish dates.</p>') +
      o +
      "</div>"
    );
  }
  function ir() {
    var e = ue(),
      t = Y(),
      a = Ze(),
      r = [];
    (r.push(
      "CSE Syllabus+ progress — " +
        new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    ),
      r.push(
        "Overall: " +
          a.done +
          "/" +
          a.total +
          " subjects · " +
          a.doneCr +
          "/" +
          a.totalCr +
          " credits"
      ),
      r.push(""),
      Object.keys(a.bySem)
        .map(Number)
        .sort(function (o, g) {
          return o - g;
        })
        .forEach(function (o) {
          r.push(F(o) + ": " + a.bySem[o].done + "/" + a.bySem[o].total + " done");
        }));
    var s = pe(e),
      n = e
        .filter(function (o) {
          return !t[o.id] && s[o.id];
        })
        .map(function (o) {
          return { s: o, ei: Se(s[o.id]) };
        })
        .filter(function (o) {
          return o.ei && o.ei.days >= 0 && o.ei.days <= 30;
        })
        .sort(function (o, g) {
          return o.ei.days - g.ei.days;
        });
    n.length &&
      (r.push(""),
      r.push("Upcoming exams (30 days):"),
      n.forEach(function (o) {
        var g = ae(o.s, t);
        r.push(
          "- " +
            o.s.name +
            " — " +
            s[o.s.id] +
            " (" +
            o.ei.label +
            ")" +
            (g == null ? "" : ", " + g + "% units covered")
        );
      }));
    var i = D(q, {}),
      c = e.filter(function (o) {
        return $(H(i[o.id]));
      });
    c.length &&
      (r.push(""),
      r.push(
        "Revision due: " +
          c
            .map(function (o) {
              return o.name;
            })
            .join(", ")
      ));
    var d = K(),
      m = Ee(),
      v = e.filter(function (o) {
        return se(o, d, m).atRisk;
      });
    v.length &&
      (r.push(""),
      r.push("Backlog risk:"),
      v.forEach(function (o) {
        r.push("- " + o.name + ": " + se(o, d, m).reasons.join("; "));
      }));
    var p = Fe(e, t, U(), D(V, !1)).slice(0, 5);
    return (
      p.length &&
        (r.push(""),
        r.push("Study next:"),
        p.forEach(function (o, g) {
          r.push(
            g +
              1 +
              ". " +
              o.s.name +
              " (" +
              F(o.s.sem) +
              ", " +
              o.s.credits +
              " cr, difficulty " +
              o.diff +
              "/5)"
          );
        })),
      r.join(`
`)
    );
  }
  function Fr(e, t) {
    try {
      var a = new Blob([t], { type: "text/plain" }),
        r = URL.createObjectURL(a),
        s = document.createElement("a");
      return (
        (s.href = r),
        (s.download = e),
        document.body.appendChild(s),
        s.click(),
        document.body.removeChild(s),
        setTimeout(function () {
          try {
            URL.revokeObjectURL(r);
          } catch {}
        }, 1e3),
        !0
      );
    } catch {
      return !1;
    }
  }
  function or(e) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText)
        return navigator.clipboard.writeText(e).then(
          function () {
            return !0;
          },
          function () {
            return !1;
          }
        );
    } catch {}
    return Promise.resolve(!1);
  }
  function Gr(e) {
    var t = G(),
      a = ((t && t.SEMESTERS) || [])
        .map(function (s) {
          return (
            '<option value="' +
            h(s.sem) +
            '"' +
            (String(s.sem) === String(e.sem) ? " selected" : "") +
            ">Sem " +
            h(s.sem) +
            "</option>"
          );
        })
        .join(""),
      r = ["Core", "Lab", "Elective", "Project"]
        .map(function (s) {
          return "<option" + (s === e.type ? " selected" : "") + ">" + s + "</option>";
        })
        .join("");
    return (
      '<div class="csu-form"><input class="csu-input" id="csu-edit-name" value="' +
      h(e.name) +
      '" placeholder="Subject name" /><input class="csu-input" id="csu-edit-credits" type="number" min="1" max="12" value="' +
      h(e.credits) +
      '" /><select class="csu-select" id="csu-edit-type">' +
      r +
      '</select><select class="csu-select" id="csu-edit-sem"' +
      (e.custom ? "" : ' disabled title="Base-syllabus subjects keep their original semester"') +
      ">" +
      a +
      '</select><div class="csu-inline"><button class="csu-btn" data-edit-save="' +
      h(e.id) +
      '">Save</button><button class="csu-btn csu-btn-ghost" id="csu-edit-cancel">Cancel</button></div></div>'
    );
  }
  var Ur = { "s4-4": 1, "s4-1": 1, "s4-2": 1, "s3-6": 1, "s3-5": 1, "s3-4": 1 },
    cr = Ur,
    Hr = 1.6,
    Jr = 1.5;
  function je(e) {
    var t = window.AriseCSEPlacementCriticalConfig;
    return !!(t && t.SUBJECT_IDS && t.SUBJECT_IDS[e.id]) || e.pc === !0;
  }
  function Yr(e, t, a, r, s) {
    var n = Number(e.credits) || 1,
      i = t[e.id] || 3,
      c = je(e) ? Hr : 1,
      d = r && cr[e.id] ? Jr : 1,
      m = s ? ae(e, s) : null,
      v = m == null ? 1 : Math.max(0.05, 1 - m / 100),
      p = 1;
    if (a && a[e.id]) {
      var o = Math.round((new Date(a[e.id] + "T00:00:00") - new Date()) / 864e5);
      o >= 0 && o <= 3 ? (p = 3) : o <= 7 ? (p = 2.5) : o <= 14 ? (p = 2) : o <= 30 && (p = 1.5);
    }
    return n * i * c * d * p * v;
  }
  function Fe(e, t, a, r) {
    var s = e.filter(function (i) {
        return !t[i.id];
      }),
      n = pe(e);
    return s
      .map(function (i) {
        return { s: i, score: Yr(i, a, n, r, t), diff: a[i.id] || 3, pc: je(i), gate: !!cr[i.id] };
      })
      .sort(function (i, c) {
        return c.score - i.score;
      })
      .slice(0, 10);
  }
  function Kr(e, t) {
    if (e.length < 3) return null;
    for (
      var a = e.length,
        r =
          e.reduce(function (m, v) {
            return m + v;
          }, 0) / a,
        s =
          t.reduce(function (m, v) {
            return m + v;
          }, 0) / a,
        n = 0,
        i = 0,
        c = 0,
        d = 0;
      d < a;
      d++
    )
      ((n += (e[d] - r) * (t[d] - s)), (i += Math.pow(e[d] - r, 2)), (c += Math.pow(t[d] - s, 2)));
    return i === 0 || c === 0 ? null : n / Math.sqrt(i * c);
  }
  function lr(e, t) {
    var a = re(),
      r = Date.now(),
      s = r - 14 * 864e5,
      n = Object.keys(a).filter(function (v) {
        var p = new Date(a[v]).getTime();
        return p >= s && p <= r;
      });
    if (n.length < 3) return null;
    var i = n.length / 14,
      c = e.filter(function (v) {
        return !t[v.id];
      }).length;
    if (!c) return { done: !0 };
    var d = Math.ceil(c / i),
      m = new Date(r + d * 864e5);
    return {
      rate: i.toFixed(2),
      days: d,
      finishDate: m.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    };
  }
  function Wr(e, t, a) {
    var r = D(V, !1),
      s = {
        Core: "var(--info)",
        Lab: "var(--warning)",
        Elective: "var(--secondary)",
        Project: "var(--success)"
      },
      n = ["Core", "Lab", "Elective", "Project"]
        .map(function (l) {
          var w = e.byType[l] || { total: 0, done: 0 },
            L = w.total ? Math.round((w.done / w.total) * 100) : 0;
          return (
            '<div class="csu-bar-row"><span class="csu-bar-label">' +
            l +
            '</span><span class="csu-bar-track"><span class="csu-bar-fill" style="width:' +
            L +
            "%;background:" +
            s[l] +
            '"></span></span><span class="csu-bar-pct">' +
            L +
            "%</span></div>"
          );
        })
        .join(""),
      i = Object.keys(e.bySem)
        .map(Number)
        .sort(function (l, w) {
          return l - w;
        }),
      c = i
        .map(function (l) {
          var w = e.bySem[l],
            L = w.total ? Math.round((w.done / w.total) * 100) : 0;
          return (
            '<div class="csu-bar-row"><span class="csu-bar-label">' +
            h(F(l)) +
            '</span><span class="csu-bar-track"><span class="csu-bar-fill" style="width:' +
            L +
            "%;background:" +
            ze(l) +
            '"></span></span><span class="csu-bar-pct">' +
            w.done +
            "/" +
            w.total +
            "</span></div>"
          );
        })
        .join(""),
      d = lr(t, a),
      m = "";
    d && d.done
      ? (m =
          '<div class="csu-card" style="color:var(--success);font-size:.75rem;font-weight:600">🎉 All subjects completed! Great work.</div>')
      : d
        ? (m =
            '<div class="csu-card"><p class="csu-section-title">🚀 Pace Projection</p><p style="font-size:.74rem;color:var(--text-secondary)">At ~<strong>' +
            d.rate +
            " subjects/day</strong> (last 14 days), you'll finish the remaining " +
            (e.total - e.done) +
            " subjects by <strong>" +
            d.finishDate +
            "</strong>.</p></div>")
        : (m =
            '<div class="csu-card"><p class="csu-section-title">🚀 Pace Projection</p><p class="csu-note">Mark at least 3 subjects done within 14 days to unlock pace projection.</p></div>');
    var v = pe(t),
      p = new Date();
    p.setHours(0, 0, 0, 0);
    var o = t
        .map(function (l) {
          var w = v[l.id];
          if (!w) return null;
          var L = new Date(w + "T00:00:00");
          if (isNaN(L.getTime())) return null;
          var f = Math.round((L - p) / 864e5);
          return f >= 0 && f <= 30 ? { s: l, days: f } : null;
        })
        .filter(Boolean)
        .sort(function (l, w) {
          return l.days - w.days;
        })
        .slice(0, 5),
      g = "";
    return (
      o.length &&
        (g =
          '<div class="csu-card"><p class="csu-section-title">📅 Upcoming Exams</p>' +
          o
            .map(function (l) {
              var w = l.days === 0 ? "Today" : l.days === 1 ? "Tomorrow" : "in " + l.days + "d";
              return (
                '<div class="csu-bar-row"><span class="csu-bar-label" style="width:auto;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
                h(l.s.name) +
                '</span><span style="font-size:.62rem;color:var(--text-tertiary);flex-shrink:0">' +
                w +
                "</span></div>"
              );
            })
            .join("") +
          "</div>"),
      '<div class="csu-grid2"><div class="csu-card"><p class="csu-section-title">Subjects</p><div style="font-size:.78rem;font-weight:700;color:var(--text-primary)">' +
        e.done +
        "/" +
        e.total +
        ' subjects done</div><div style="font-size:.66rem;color:var(--text-tertiary);margin-top:.15rem">' +
        e.doneCr +
        "/" +
        e.totalCr +
        ' credits complete</div></div><div class="csu-card"><p class="csu-section-title">By Subject Type</p><div class="csu-progress-bars">' +
        n +
        '</div></div></div><div class="csu-card"><p class="csu-section-title">By Semester</p><div class="csu-progress-bars">' +
        c +
        "</div></div>" +
        m +
        qr(t, a, e) +
        g
    );
  }
  function Qr(e, t) {
    var a = U(),
      r = ye(),
      s = D(q, {}),
      n = G(),
      i = pe(e),
      c = { marks: K(), att: Ee() },
      d = e.filter(function (l) {
        var w = u.search.trim().toLowerCase();
        return !(
          (w && l.name.toLowerCase().indexOf(w) === -1) ||
          (u.sem !== "All" && String(l.sem) !== String(u.sem)) ||
          (u.type !== "All" && l.type !== u.type) ||
          (u.status === "Done" && !t[l.id]) ||
          (u.status === "Pending" && t[l.id]) ||
          (u.status === "Revision" && !s[l.id]) ||
          (u.status === "Due" && !$(H(s[l.id]))) ||
          (u.status === "BacklogRisk" && !se(l, c.marks, c.att).atRisk)
        );
      });
    ((d = Dr(d, a, i)),
      (u.filteredIds = d.map(function (l) {
        return l.id;
      })));
    var m =
        '<option value="All">All Sems</option>' +
        (n && n.SEMESTERS
          ? n.SEMESTERS.map(function (l) {
              return (
                '<option value="' +
                l.sem +
                '"' +
                (String(u.sem) === String(l.sem) ? " selected" : "") +
                ">Sem " +
                l.sem +
                "</option>"
              );
            }).join("")
          : ""),
      v = ["All", "Core", "Lab", "Elective", "Project"]
        .map(function (l) {
          return "<option" + (u.type === l ? " selected" : "") + ">" + l + "</option>";
        })
        .join(""),
      p = ["All", "Done", "Pending", "Revision", "Due", "BacklogRisk"]
        .map(function (l) {
          return (
            '<option value="' +
            l +
            '"' +
            (u.status === l ? " selected" : "") +
            ">" +
            (l === "BacklogRisk" ? "⚠️ Backlog Risk" : l) +
            "</option>"
          );
        })
        .join(""),
      o = {
        Core: "var(--info)",
        Lab: "var(--warning)",
        Elective: "var(--secondary)",
        Project: "var(--success)"
      },
      g = d
        .map(function (l) {
          var w = !!t[l.id],
            L = ze(l.sem),
            f = ae(l, t),
            k = H(s[l.id]),
            b = k && k.flagged && (k.nextDueAt == null || k.nextDueAt <= Date.now()),
            S = X(l, r),
            x = o[l.type] || "var(--text-tertiary)",
            j = "";
          return (
            je(l) && (j += '<span class="csu-chip csu-chip-pc">🎯 PC</span>'),
            k &&
              k.flagged &&
              (j +=
                '<span class="csu-chip ' +
                (b ? "csu-chip-due" : "csu-chip-rev") +
                '">🔄' +
                (b ? " Due" : "") +
                "</span>"),
            f !== null &&
              !w &&
              (j +=
                '<span class="csu-bar-track csu-units-bar"><span class="csu-units-fill" style="width:' +
                f +
                "%;background:" +
                (f >= 80 ? "var(--success)" : f >= 50 ? "var(--info)" : "var(--warning)") +
                '"></span></span>'),
            '<div class="csu-subj-row" data-toggle-id="' +
              h(l.id) +
              '" style="border-left:2.5px solid ' +
              L +
              '"><span class="csu-subj-check" style="' +
              (w ? "background:" + L + ";border-color:" + L : "") +
              '">' +
              (w ? "✓" : "") +
              '</span><span class="csu-subj-name" data-done="' +
              (w ? "1" : "0") +
              '">' +
              h(l.name) +
              "</span>" +
              j +
              Lr(l, a, i, c) +
              '<span class="csu-tag" style="color:' +
              x +
              ";background:" +
              x +
              '20">' +
              h(l.type) +
              '</span><span class="csu-subj-meta">' +
              h(F(l.sem)) +
              " · " +
              l.credits +
              "cr" +
              (S > 0 ? " · ⏱" + te(S) : "") +
              "</span>" +
              (l.custom
                ? '<span class="csu-chip" style="color:var(--primary);background:color-mix(in srgb,var(--primary) 12%,transparent)">custom</span>'
                : "") +
              '<button class="csu-chev" data-open-id="' +
              h(l.id) +
              '" title="Details: difficulty, exam date, revision, units, study time" aria-expanded="' +
              (u.openId === l.id ? "true" : "false") +
              '">' +
              (u.openId === l.id ? "▾" : "▸") +
              "</button></div>" +
              (u.openId === l.id ? Pr(l, t, a, i, s, r) : "")
          );
        })
        .join("");
    return (
      '<div class="csu-toolbar"><input class="csu-input" id="csu-search" placeholder="Search subjects…" value="' +
      h(u.search) +
      '" /><select class="csu-select" id="csu-sem-filter" aria-label="Filter by semester">' +
      m +
      '</select><select class="csu-select" id="csu-type-filter" aria-label="Filter by subject type">' +
      v +
      '</select><select class="csu-select" id="csu-status-filter" aria-label="Filter by status">' +
      p +
      '</select><select class="csu-select" id="csu-sort" title="Sort subjects" aria-label="Sort subjects">' +
      [
        ["default", "Sort: Default"],
        ["name", "Name A–Z"],
        ["credits", "Credits ↓"],
        ["difficulty", "Difficulty ↓"],
        ["exam", "Exam date ↑"]
      ]
        .map(function (l) {
          return (
            '<option value="' +
            l[0] +
            '"' +
            (u.sort === l[0] ? " selected" : "") +
            ">" +
            l[1] +
            "</option>"
          );
        })
        .join("") +
      '</select><button class="csu-btn" id="csu-add-toggle">' +
      (u.addOpen ? "✕ Close" : "+ Add Subject") +
      '</button><span style="font-size:.68rem;color:var(--text-tertiary)">' +
      d.length +
      " subjects</span></div>" +
      (u.addOpen ? Rr() : "") +
      '<div class="csu-bulk"><span>Bulk (' +
      d.length +
      ' filtered):</span><button class="csu-btn csu-btn-ghost" id="csu-bulk-done">✓ Mark Done</button><button class="csu-btn csu-btn-ghost" id="csu-bulk-pending">↺ Mark Pending</button></div><div class="csu-subj-list">' +
      (g || '<div class="csu-empty">No subjects match your filters.</div>') +
      '</div><p class="csu-note" style="margin-top:.6rem">Click a subject to toggle done/pending; tap ▸ for difficulty, exam date, revision, units and study-time logging. Progress syncs with the accordion below.</p>'
    );
  }
  function Vr(e, t) {
    var a = U(),
      r = D(V, !1),
      s = Fe(e, t, a, r);
    if (!s.length) return '<div class="csu-empty">🎉 All subjects are marked done!</div>';
    var n = s
      .map(function (i, c) {
        var d = i.s,
          m = [];
        return (
          i.pc && m.push("placement-critical"),
          i.gate && m.push("GATE-heavy"),
          m.push("difficulty " + i.diff + "/5"),
          m.push(d.credits + " cr"),
          '<div class="csu-prio-row" data-prio-jump="' +
            h(d.id) +
            '" title="Open in Subjects"><span class="csu-prio-rank">#' +
            (c + 1) +
            '</span><div class="csu-prio-body"><span class="csu-prio-name">' +
            h(d.name) +
            '</span><span class="csu-prio-meta">' +
            h(F(d.sem)) +
            " · " +
            d.credits +
            "cr · diff " +
            i.diff +
            "/5" +
            (i.pc ? ' · <span style="color:var(--warning)">🎯 PC</span>' : "") +
            "</span>" +
            (c === 0
              ? '<span class="csu-prio-why">Study first — highest weighted score: ' +
                m.join(", ") +
                ".</span>"
              : "") +
            '</div><span class="csu-prio-score">' +
            i.score.toFixed(1) +
            "</span></div>"
        );
      })
      .join("");
    return (
      '<div class="csu-card" style="margin-bottom:.6rem"><label style="font-size:.72rem;color:var(--text-secondary);display:flex;align-items:center;gap:.4rem;cursor:pointer"><input type="checkbox" id="csu-gate-toggle"' +
      (r ? " checked" : "") +
      " /> 🎓 GATE mode — re-weight toward DAA/TOC/CN/DBMS/OS</label></div>" +
      n +
      '<p class="csu-note">Score = credits × difficulty × exam urgency × 1.6 if placement-critical × 1.5 if GATE-heavy × unit-coverage-remaining (subjects you have mostly covered unit-by-unit rank lower). Rate difficulty and set exam dates from the ▸ drawer on any subject in the Subjects tab; exam dates also come from the Exam Tracker automatically.</p>'
    );
  }
  function Xr(e, t) {
    var a = U(),
      r = ye(),
      s = e.filter(function (g) {
        return a[g.id] && X(g, r) > 0;
      }),
      n =
        s.length >= 3
          ? Kr(
              s.map(function (g) {
                return a[g.id];
              }),
              s.map(function (g) {
                return X(g, r);
              })
            )
          : null,
      i = n == null ? "flat" : n >= 0.4 || n >= 0.15 ? "up" : n > -0.15 ? "flat" : "down",
      c =
        n == null
          ? "Not enough data yet"
          : n >= 0.4
            ? "Harder subjects are getting more study time ✓"
            : n >= 0.15
              ? "Slight lean toward studying harder subjects more"
              : n > -0.15
                ? "No clear link between difficulty and time spent"
                : "Easier subjects are getting more time — flip the balance",
      d = e.reduce(function (g, l) {
        return g + X(l, r);
      }, 0),
      m = e
        .filter(function (g) {
          return t[g.id];
        })
        .reduce(function (g, l) {
          return g + X(l, r);
        }, 0),
      v = d - m,
      p = lr(e, t),
      o = "";
    return (
      p && p.done
        ? (o =
            '<div class="csu-card" style="color:var(--success);font-size:.76rem;font-weight:600">🎉 Everything completed!</div>')
        : p
          ? (o =
              '<div class="csu-card"><p class="csu-section-title">🚀 Completion Pace</p><p style="font-size:.74rem;color:var(--text-secondary)">~<strong>' +
              p.rate +
              " subjects/day</strong> over the last 14 days — remaining " +
              (e.length -
                Object.keys(t).filter(function (g) {
                  return t[g];
                }).length) +
              " subjects → estimated finish <strong>" +
              p.finishDate +
              "</strong>.</p></div>")
          : (o =
              '<div class="csu-card"><p class="csu-section-title">🚀 Completion Pace</p><p class="csu-note">Mark 3+ subjects done in the last 14 days to see a projection.</p></div>'),
      '<div class="csu-grid2"><div class="csu-card"><p class="csu-section-title">Study Time ↔ Difficulty</p><p class="' +
        (i === "up"
          ? "csu-corr-tone-up"
          : i === "down"
            ? "csu-corr-tone-down"
            : "csu-corr-tone-flat") +
        '" style="font-size:.74rem;margin:0 0 .4rem">' +
        c +
        '</p><div class="csu-grid4" style="grid-template-columns:1fr 1fr"><div class="csu-ana-stat"><div class="csu-ana-val">' +
        (n != null ? n.toFixed(2) : "—") +
        '</div><div class="csu-ana-lbl">Correlation (r)</div></div><div class="csu-ana-stat"><div class="csu-ana-val">' +
        s.length +
        '</div><div class="csu-ana-lbl">Rated & logged</div></div></div><p class="csu-note">r ∈ [−1, 1]. Needs 3+ subjects both rated and with logged time.</p></div><div class="csu-card"><p class="csu-section-title">Study Time</p><div class="csu-grid4" style="grid-template-columns:repeat(3,1fr)"><div class="csu-ana-stat"><div class="csu-ana-val">' +
        (d ? te(d) : "0m") +
        '</div><div class="csu-ana-lbl">Total logged</div></div><div class="csu-ana-stat"><div class="csu-ana-val">' +
        (m ? te(m) : "0m") +
        '</div><div class="csu-ana-lbl">On done subjs</div></div><div class="csu-ana-stat"><div class="csu-ana-val">' +
        (v ? te(v) : "0m") +
        '</div><div class="csu-ana-lbl">On pending</div></div></div></div></div>' +
        o
    );
  }
  function $r(e) {
    var t = he(),
      a = xe(),
      r = 40,
      s = u.sem === "All" ? null : u.sem,
      n = s
        ? e.filter(function (v) {
            return String(v.sem) === String(s);
          })
        : e,
      i =
        '<option value="All">All Sems</option>' +
        (G() && G().SEMESTERS
          ? G()
              .SEMESTERS.map(function (v) {
                return (
                  '<option value="' +
                  v.sem +
                  '"' +
                  (u.sem === String(v.sem) ? " selected" : "") +
                  ">Sem " +
                  v.sem +
                  "</option>"
                );
              })
              .join("")
          : ""),
      c = n.filter(function (v) {
        return we(t[v.id], a).combined != null && we(t[v.id], a).combined < r;
      }).length,
      d =
        '<div class="csu-toolbar" style="margin-bottom:.75rem"><select class="csu-select" id="csu-ia-sem">' +
        i +
        '</select><span style="font-size:.68rem;color:var(--text-tertiary)">' +
        n.length +
        " subjects</span>" +
        (c ? '<span class="csu-chip csu-chip-due">⚠️ ' + c + " below " + r + "%</span>" : "") +
        '<span class="csu-note" style="margin:0">&nbsp;IA Max: <input class="csu-ia-num" id="csu-ia-max" type="number" min="1" max="100" value="' +
        a.iaMax +
        '" style="width:44px"> &nbsp;Assign Max: <input class="csu-ia-num" id="csu-assign-max" type="number" min="1" max="100" value="' +
        a.assignMax +
        '" style="width:44px"></span></div>',
      m = n
        .map(function (v) {
          var p = t[v.id] || {},
            o = we(p, a),
            g =
              o.combined == null
                ? "none"
                : o.combined < r
                  ? "danger"
                  : o.combined < 60
                    ? "warn"
                    : "ok",
            l = "csu-ia-badge csu-ia-badge-" + g,
            w =
              o.combined == null
                ? "No data"
                : Math.round(o.combined) +
                  "%" +
                  (o.combined < r ? " ⚠️" : o.combined >= 75 ? " ✓" : "");
          return (
            '<div class="csu-ia-row"><span class="csu-ia-name">' +
            h(v.name) +
            '</span><input class="csu-ia-num csu-input" type="number" min="0" max="' +
            a.iaMax +
            '" step="0.5" placeholder="IA1" value="' +
            (p.ia1 != null ? p.ia1 : "") +
            '" data-ia-field="' +
            h(v.id) +
            ":ia1:" +
            a.iaMax +
            '" style="width:52px" /><input class="csu-ia-num csu-input" type="number" min="0" max="' +
            a.iaMax +
            '" step="0.5" placeholder="IA2" value="' +
            (p.ia2 != null ? p.ia2 : "") +
            '" data-ia-field="' +
            h(v.id) +
            ":ia2:" +
            a.iaMax +
            '" style="width:52px" /><input class="csu-ia-num csu-input" type="number" min="0" max="' +
            a.assignMax +
            '" step="0.5" placeholder="Asgn" value="' +
            (p.assignment != null ? p.assignment : "") +
            '" data-ia-field="' +
            h(v.id) +
            ":assignment:" +
            a.assignMax +
            '" style="width:52px" /><span class="' +
            l +
            '">' +
            w +
            "</span></div>"
          );
        })
        .join("");
    return (
      d +
      '<div style="font-size:.65rem;color:var(--text-tertiary);margin-bottom:.45rem">IA1 &nbsp;·&nbsp; IA2 &nbsp;·&nbsp; Assignment &nbsp;→&nbsp; Combined score. Best 2 IAs averaged, then blended with assignment at ' +
      a.iaWeightPct +
      "% IA / " +
      (100 - a.iaWeightPct) +
      "% assignment.</div>" +
      (m || '<div class="csu-empty">No subjects in this semester.</div>') +
      '<p class="csu-note" style="margin-top:.6rem">Scores are saved as you type. Below ' +
      r +
      "% combined = arrear risk flag. Adjust IA/Assignment max above to match your college's scheme.</p>"
    );
  }
  function Zr(e) {
    var t = e.filter(function (a) {
      return !!er[a.id];
    });
    return t.length
      ? t
          .map(function (a) {
            var r = er[a.id]
              .map(function (s) {
                return (
                  '<a class="csu-res-link csu-res-tag-' +
                  s.type +
                  '" href="' +
                  s.url +
                  '" target="_blank" rel="noopener">' +
                  (s.type === "gate" ? "🎓" : "💼") +
                  " " +
                  h(s.label) +
                  "</a>"
                );
              })
              .join("");
            return (
              '<div class="csu-res-subj"><div class="csu-res-subj-name">' +
              h(a.name) +
              '</div><div class="csu-res-links">' +
              r +
              "</div></div>"
            );
          })
          .join("") +
          '<p class="csu-note" style="margin-top:.6rem">🎓 = GATE PYQs &nbsp;·&nbsp; 💼 = Placement / interview resources. Add your own in the Subjects tab via notes or bookmarks.</p>'
      : '<div class="csu-empty">No curated resources yet for your filtered subjects.</div>';
  }
  function et(e) {
    var t = D(O, { added: [], removed: [], edits: {}, order: {} }),
      a = {};
    (t.removed || []).forEach(function (p) {
      a[p] = !0;
    });
    var r = G();
    if (!r) return '<div class="csu-empty">Syllabus config not loaded.</div>';
    var s = u.sem === "All" ? "1" : u.sem,
      n =
        '<option value="All">All Sems</option>' +
        r.SEMESTERS.map(function (p) {
          return (
            '<option value="' +
            p.sem +
            '"' +
            (u.sem === String(p.sem) ? " selected" : "") +
            ">Sem " +
            p.sem +
            "</option>"
          );
        }).join(""),
      i = r.SUBJECTS.filter(function (p) {
        return u.sem === "All" || String(p.sem) === String(u.sem);
      }),
      c = (t.added || []).filter(function (p) {
        return u.sem === "All" || String(p.sem) === String(u.sem);
      }),
      d = i.filter(function (p) {
        return a[p.id];
      }).length,
      m = i
        .map(function (p) {
          var o = !!a[p.id];
          return (
            '<label class="csu-cs-row ' +
            (o ? "csu-cs-row-hidden" : "") +
            '"><input type="checkbox" data-cs-toggle="' +
            h(p.id) +
            '"' +
            (o ? "" : " checked") +
            ' /><span class="csu-cs-name">' +
            h(p.name) +
            '</span><span class="csu-cs-type">' +
            h(p.type) +
            "</span></label>"
          );
        })
        .join(""),
      v = c
        .map(function (p) {
          return (
            '<div class="csu-cs-row"><span class="csu-cs-name">' +
            h(p.name) +
            '</span><span class="csu-cs-type csu-cs-custom">custom</span><span class="csu-cs-type">' +
            p.credits +
            "cr</span></div>"
          );
        })
        .join("");
    return (
      '<div class="csu-toolbar" style="margin-bottom:.7rem"><select class="csu-select" id="csu-cs-sem">' +
      n +
      '</select><span style="font-size:.68rem;color:var(--text-tertiary)">' +
      (i.length - d) +
      " active · " +
      d +
      " hidden · " +
      c.length +
      " custom</span>" +
      (d
        ? '<button class="csu-btn csu-btn-ghost" id="csu-cs-restore" data-sem="' +
          h(u.sem) +
          '">↺ Restore all hidden</button>'
        : "") +
      '</div><div style="max-height:420px;overflow-y:auto;padding-right:.15rem">' +
      m +
      v +
      `</div><div style="margin-top:.8rem"><p class="csu-section-title">Paste your college's subjects</p><textarea class="csu-input" id="csu-cs-bulk-text" rows="3" style="width:100%;font-family:monospace;font-size:.7rem;resize:vertical" placeholder="Subject Name | Credits | Type&#10;Advanced DSA | 4 | Core&#10;IoT Lab | 1 | Lab"></textarea><button class="csu-btn" id="csu-cs-bulk-add" data-sem="` +
      h(u.sem === "All" ? "1" : u.sem) +
      `" style="margin-top:.35rem">+ Add Pasted Subjects</button></div><p class="csu-note" style="margin-top:.6rem">Uncheck base subjects your college doesn't teach — they're hidden from totals but never deleted. Paste bulk subjects in "Name | Credits | Type" format, one per line.</p>`
    );
  }
  function rt() {
    return '<div class="csu-card"><p class="csu-section-title">Export & Import</p><p style="font-size:.73rem;color:var(--text-secondary);margin-bottom:.5rem">Back up or restore your full Syllabus+ data (progress, custom subjects, difficulty, exam dates, IA scores, revision flags, completion timestamps). The Exam Bundle also includes CGPA Tracker and Attendance Tracker.</p><div class="csu-data-btn-row"><button class="csu-btn" id="csu-export-full">⬇️ Export Backup</button><button class="csu-btn csu-btn-ghost" id="csu-import-full">⬆️ Import Backup</button><input type="file" id="csu-import-file" accept="application/json" style="display:none" /><button class="csu-btn csu-btn-ghost" id="csu-export-bundle">📦 Export Exam Bundle</button><button class="csu-btn csu-btn-ghost" id="csu-import-bundle">📦 Import Exam Bundle</button><input type="file" id="csu-import-bundle-file" accept="application/json" style="display:none" /></div></div><div class="csu-card" style="margin-top:.6rem"><p class="csu-section-title">Progress Summary</p><p style="font-size:.73rem;color:var(--text-secondary);margin-bottom:.5rem">A plain-text snapshot — overall progress, per-semester progress, upcoming exams, revisions due, backlog risks and what to study next. Handy for sharing with a mentor or study group.</p><div class="csu-data-btn-row"><button class="csu-btn" id="csu-copy-summary">📋 Copy Summary</button><button class="csu-btn csu-btn-ghost" id="csu-dl-summary">⬇️ Download (.txt)</button></div></div>';
  }
  var y = null,
    ur = "csu-rs-mode-v2",
    Ge = "csu-rs-open-v2",
    dr = "csu-rs-history-v3",
    Ae = "csu-rs-level-seen-v3",
    ve = "csu-rs-goal-v1",
    pr = "csu-rs-style",
    Me = 2 * Math.PI * 80,
    z = [
      {
        key: "beginner",
        label: "Beginner",
        icon: "🌱",
        min: 0,
        max: 19,
        color: "var(--text-tertiary, #7c8aa8)"
      },
      {
        key: "intermediate",
        label: "Intermediate",
        icon: "⚡",
        min: 20,
        max: 39,
        color: "var(--info)"
      },
      {
        key: "advanced",
        label: "Advanced",
        icon: "🔥",
        min: 40,
        max: 59,
        color: "var(--secondary)"
      },
      { key: "expert", label: "Expert", icon: "💎", min: 60, max: 79, color: "var(--warning)" },
      {
        key: "jobready",
        label: "Job Ready",
        icon: "🚀",
        min: 80,
        max: 100,
        color: "var(--success)"
      }
    ],
    ne = [
      {
        key: "weighted",
        label: "Weighted",
        tip: "Credits × your self-rated difficulty (unrated = 3/5), with partial credit for covered units"
      },
      {
        key: "credit",
        label: "Credits",
        tip: "Credit-weighted, with partial credit for covered units"
      },
      {
        key: "simple",
        label: "Simple",
        tip: "Plain subject completion — every subject counts equally"
      }
    ],
    tt = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    at = ["Core", "Lab", "Elective", "Project"],
    Ue = { pct: 0 },
    Ce = "";
  function fe(e, t, a) {
    return ((e = Number(e)), isFinite(e) || (e = 0), Math.min(a, Math.max(t, e)));
  }
  function st() {
    var e = D(ur, "weighted");
    return ne.some(function (t) {
      return t.key === e;
    })
      ? e
      : "weighted";
  }
  function He(e) {
    return (
      ne.filter(function (t) {
        return t.key === e;
      })[0] || ne[0]
    ).label;
  }
  function Je(e) {
    e = fe(Math.round(e), 0, 100);
    for (var t = 0; t < z.length; t++) if (e <= z[t].max) return { index: t, info: z[t] };
    return { index: z.length - 1, info: z[z.length - 1] };
  }
  function Te(e, t, a) {
    var r = Math.max(1, Number(e.credits) || 1);
    return a === "simple" ? 1 : a === "credit" ? r : r * fe(t[e.id] || 3, 1, 5);
  }
  function Ye(e, t, a) {
    if (t[e.id]) return 1;
    if (a === "simple") return 0;
    var r = ae(e, t);
    return r == null ? 0 : Math.min(0.95, fe(r, 0, 100) / 100);
  }
  function W(e) {
    var t = e.getMonth() + 1,
      a = e.getDate();
    return e.getFullYear() + "-" + (t < 10 ? "0" : "") + t + "-" + (a < 10 ? "0" : "") + a;
  }
  function nt(e) {
    return (
      tt[e.getMonth()] +
      " " +
      e.getDate() +
      (e.getFullYear() !== new Date().getFullYear() ? ", " + e.getFullYear() : "")
    );
  }
  function mr(e, t, a, r) {
    var s = 0,
      n = 0;
    return (
      e.forEach(function (i) {
        var c = Te(i, a, r);
        ((s += c), (n += c * Ye(i, t, r)));
      }),
      s > 0 ? Math.round((n / s) * 100) : null
    );
  }
  function it(e, t, a, r, s) {
    var n = re(),
      i = Date.now(),
      c = 14 * 864e5,
      d = 0,
      m = 0,
      v = 0,
      p = {};
    e.forEach(function (l) {
      if (!(!t[l.id] || !n[l.id])) {
        var w = new Date(n[l.id]).getTime();
        !isFinite(w) ||
          w > i + 864e5 ||
          ((p[W(new Date(w))] = 1),
          i - w <= c && ((d += (Te(l, a, r) / s) * 100), m++),
          i - w <= 7 * 864e5 && v++);
      }
    });
    var o = 0,
      g = new Date();
    for (
      g.setHours(12, 0, 0, 0), p[W(g)] || (g = new Date(g.getTime() - 864e5));
      p[W(g)] && o < 3650;
    )
      (o++, (g = new Date(g.getTime() - 864e5)));
    return { rate: m >= 2 ? d / 14 : null, n: m, n7: v, streak: o };
  }
  function De(e, t) {
    if (e <= 0) return { done: !0 };
    if (!t || t <= 0) return null;
    var a = Math.ceil(e / t);
    return a > 730 ? { far: !0 } : { days: a, date: new Date(Date.now() + a * 864e5) };
  }
  function Ke(e) {
    return e
      ? e.done
        ? "✓ reached"
        : e.far
          ? "2+ years at this pace"
          : "≈ " + nt(e.date) + " (" + e.days + "d)"
      : "—";
  }
  function ge() {
    var e = D(ve, null);
    if (!e || typeof e != "object") return null;
    var t = Number(e.level);
    return t >= 1 && t <= 4
      ? {
          level: Math.floor(t),
          date: /^\d{4}-\d{2}-\d{2}$/.test(String(e.date || "")) ? String(e.date) : ""
        }
      : null;
  }
  function We() {
    var e = ue(),
      t = Y(),
      a = U(),
      r = st(),
      s = D(q, {}),
      n = {};
    ne.forEach(function (A) {
      var I = 0,
        B = 0;
      (e.forEach(function (Q) {
        var Z = Te(Q, a, A.key);
        ((I += Z), (B += Z * Ye(Q, t, A.key)));
      }),
        (n[A.key] = I > 0 ? (B / I) * 100 : 0));
    });
    var i = 0,
      c = 0,
      d = 0,
      m = 0,
      v = 0,
      p = 0,
      o = 0,
      g = {},
      l = [];
    e.forEach(function (A) {
      var I = Te(A, a, r),
        B = Ye(A, t, r),
        Q = !!t[A.id],
        Z = Number(A.credits) || 0;
      ((i += I), (c += I * B), (v += Z), Q ? (d++, (p += Z)) : B > 0 && m++);
      var yr = H(s[A.id]);
      yr && yr.flagged && o++;
      var Le = g[A.sem] || (g[A.sem] = { sem: A.sem, total: 0, done: 0, w: 0, got: 0 });
      (Le.total++,
        Q && Le.done++,
        (Le.w += I),
        (Le.got += I * B),
        Q || l.push({ s: A, rw: I * (1 - B) }));
    });
    var w = n[r],
      L = fe(Math.round(w), 0, 100),
      f = Je(L),
      k = Object.keys(g)
        .map(Number)
        .sort(function (A, I) {
          return A - I;
        })
        .map(function (A) {
          var I = g[A];
          return (
            (I.pct = I.w > 0 ? Math.round((I.got / I.w) * 100) : 0),
            (I.remW = I.w - I.got),
            I
          );
        }),
      b = null;
    k.forEach(function (A) {
      A.total > 0 &&
        A.pct < 100 &&
        (!b || A.pct < b.pct || (A.pct === b.pct && A.remW > b.remW)) &&
        (b = A);
    });
    var S = null;
    if (f.index < z.length - 1 && i > 0) {
      var x = z[f.index + 1],
        j = ((x.min - 0.5) / 100) * i - c,
        T = 0,
        P = 0;
      (l
        .slice()
        .sort(function (A, I) {
          return I.rw - A.rw;
        })
        .forEach(function (A) {
          P >= j || ((P += A.rw), T++);
        }),
        (S = { next: x, pts: Math.max(1, x.min - L), subjects: Math.max(1, T) }));
    }
    var N = e.filter(je),
      R = N.filter(function (A) {
        return t[A.id];
      }).length,
      E = at
        .map(function (A) {
          var I = e.filter(function (B) {
            return B.type === A;
          });
          return {
            type: A,
            total: I.length,
            done: I.filter(function (B) {
              return t[B.id];
            }).length,
            pct: mr(I, t, a, r)
          };
        })
        .filter(function (A) {
          return A.total > 0;
        }),
      _ = l.length && i > 0 ? (100 - w) / l.length : 0;
    return {
      subs: e,
      prog: t,
      mode: r,
      total: e.length,
      done: d,
      remaining: e.length - d,
      partial: m,
      totalCr: v,
      doneCr: p,
      flagged: o,
      due: ar(e),
      risk: nr(e),
      simplePct: e.length ? Math.round((d / e.length) * 100) : 0,
      raw: w,
      raws: n,
      pcts: {
        weighted: Math.round(n.weighted),
        credit: Math.round(n.credit),
        simple: Math.round(n.simple)
      },
      pct: L,
      level: f,
      semRows: k,
      weakest: b,
      gap: S,
      totalW: i,
      gotW: c,
      pcTotal: N.length,
      pcDone: R,
      pcPct: N.length ? mr(N, t, a, r) : null,
      byType: E,
      pendingCount: l.length,
      avgPending: _,
      pace: i > 0 ? it(e, t, a, r, i) : { rate: null, n: 0, n7: 0, streak: 0 }
    };
  }
  function vr() {
    var e = D(dr, {});
    return e && typeof e == "object" && !Array.isArray(e) ? e : {};
  }
  function ot(e) {
    if (!e.total) return vr();
    var t = vr(),
      a = W(new Date()),
      r = t[a] && typeof t[a] == "object" ? t[a] : {};
    if (
      r.weighted !== e.pcts.weighted ||
      r.credit !== e.pcts.credit ||
      r.simple !== e.pcts.simple
    ) {
      t[a] = { weighted: e.pcts.weighted, credit: e.pcts.credit, simple: e.pcts.simple };
      for (var s = Object.keys(t).sort(); s.length > 60;) delete t[s.shift()];
      M(dr, t);
    }
    return t;
  }
  function ct(e, t) {
    function a(v) {
      var p = e[v];
      return p && typeof p == "object" && isFinite(Number(p[t])) ? Number(p[t]) : null;
    }
    var r = Object.keys(e)
        .sort()
        .filter(function (v) {
          return a(v) != null;
        }),
      s = r.slice(-30).map(function (v) {
        return { k: v, v: a(v) };
      }),
      n = W(new Date()),
      i = W(new Date(Date.now() - 7 * 864e5)),
      c = null;
    (r.forEach(function (v) {
      v <= i && (c = a(v));
    }),
      c == null && r.length && r[0] < n && (c = a(r[0])));
    var d = r.length ? a(r[r.length - 1]) : null,
      m = r.reduce(function (v, p) {
        return Math.max(v, a(p));
      }, 0);
    return { pts: s, delta: c != null && d != null ? d - c : null, best: m, n: r.length };
  }
  function lt(e) {
    if (e.total) {
      var t = D(Ae, {});
      (!t || typeof t != "object" || Array.isArray(t)) && (t = {});
      var a = t[e.mode];
      if (a == null) {
        ((t[e.mode] = e.level.index), M(Ae, t));
        return;
      }
      ((a = Number(a)),
        e.level.index > a
          ? ((u.rsBanner = e.level.index), (t[e.mode] = e.level.index), M(Ae, t))
          : e.level.index < a && ((t[e.mode] = e.level.index), M(Ae, t)));
    }
  }
  function fr(e, t) {
    return Math.round(fe((t - z[e].min) / 20, 0, 1) * 100);
  }
  function ut(e, t) {
    for (var a = "", r = 0; r < 44; r++) {
      var s = (r / 44) * 2 * Math.PI - Math.PI / 2,
        n = r % 4 === 0,
        i = 72 - (n ? 6 : 3);
      a +=
        '<line x1="' +
        (92 + Math.cos(s) * i).toFixed(2) +
        '" y1="' +
        (92 + Math.sin(s) * i).toFixed(2) +
        '" x2="' +
        (92 + 72 * Math.cos(s)).toFixed(2) +
        '" y2="' +
        (92 + 72 * Math.sin(s)).toFixed(2) +
        '" stroke="var(--text-primary)" stroke-opacity="' +
        (n ? 0.22 : 0.1) +
        '" stroke-width="' +
        (n ? 1.4 : 1) +
        '"/>';
    }
    return (
      '<svg class="csu-rs-ring" width="184" height="184" viewBox="0 0 184 184" role="img" aria-label="Readiness ' +
      t +
      ' percent"><defs><linearGradient id="csuRsGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="var(--secondary)"/><stop offset="55%" stop-color="var(--info)"/><stop offset="100%" stop-color="var(--success)"/></linearGradient></defs><g transform="rotate(-90 92 92)"><circle cx="92" cy="92" r="80" stroke="var(--text-primary)" stroke-opacity="0.08" stroke-width="12" fill="none"/><circle data-rs-progress data-rs-from="' +
      e +
      '" data-rs-to="' +
      t +
      '" cx="92" cy="92" r="80" stroke="url(#csuRsGrad)" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="' +
      Me.toFixed(3) +
      '" stroke-dashoffset="' +
      (Me * (1 - e / 100)).toFixed(3) +
      '"/></g>' +
      a +
      "</svg>"
    );
  }
  function dt(e) {
    if (e.length < 2)
      return '<span class="csu-rs-spark-empty">Trend appears after 2 days of activity</span>';
    var t = 132,
      a = 34,
      r = 3,
      s = Math.min.apply(
        null,
        e.map(function (v) {
          return v.v;
        })
      ),
      n = Math.max.apply(
        null,
        e.map(function (v) {
          return v.v;
        })
      );
    n === s && ((n += 1), (s = Math.max(0, s - 1)));
    var i = e.map(function (v, p) {
        return [
          r + (p * (t - 2 * r)) / (e.length - 1),
          a - r - ((v.v - s) / (n - s)) * (a - 2 * r)
        ];
      }),
      c = i
        .map(function (v) {
          return v[0].toFixed(1) + "," + v[1].toFixed(1);
        })
        .join(" "),
      d = r + "," + (a - r) + " " + c + " " + (t - r) + "," + (a - r),
      m = i[i.length - 1];
    return (
      '<svg class="csu-rs-spark" viewBox="0 0 ' +
      t +
      " " +
      a +
      '" width="' +
      t +
      '" height="' +
      a +
      '" role="img" aria-label="Readiness trend, last ' +
      e.length +
      ' days"><polygon class="csu-rs-spark-area" points="' +
      d +
      '"/><polyline class="csu-rs-spark-line" points="' +
      c +
      '"/><circle class="csu-rs-spark-dot" cx="' +
      m[0].toFixed(1) +
      '" cy="' +
      m[1].toFixed(1) +
      '" r="2.6"/></svg>'
    );
  }
  function gr(e) {
    return Fe(e.subs, e.prog, U(), !!D(V, !1))[0] || null;
  }
  function pt(e) {
    var t = gr(e),
      a = ge(),
      r = [
        "CSE Syllabus Readiness: " + e.pct + "% · " + e.level.info.label,
        "Mode: " + He(e.mode),
        "Completed " +
          e.done +
          "/" +
          e.total +
          " subjects (" +
          e.doneCr +
          "/" +
          e.totalCr +
          " credits)"
      ];
    return (
      e.gap &&
        r.push(
          "Next level: " +
            e.gap.next.label +
            " in +" +
            e.gap.pts +
            "% (~" +
            e.gap.subjects +
            " subject" +
            (e.gap.subjects === 1 ? "" : "s") +
            ")"
        ),
      e.pace.rate &&
        r.push(
          "Pace: ~" +
            (e.pace.rate * 7).toFixed(1) +
            " pts/week · " +
            e.pace.n7 +
            " subject" +
            (e.pace.n7 === 1 ? "" : "s") +
            " this week" +
            (e.pace.streak ? " · " + e.pace.streak + "-day streak" : "")
        ),
      a && r.push("Goal: " + z[a.level].label + (a.date ? " by " + a.date : "")),
      e.weakest && r.push("Weakest: " + F(e.weakest.sem) + " (" + e.weakest.pct + "%)"),
      e.due && r.push("Revisions due: " + e.due),
      e.pcTotal &&
        r.push(
          "Placement-critical done: " +
            e.pcDone +
            "/" +
            e.pcTotal +
            (e.pcPct != null ? " (" + e.pcPct + "%)" : "")
        ),
      t && r.push("Next best move: " + t.s.name + " (" + F(t.s.sem) + ")"),
      r.join(`
`)
    );
  }
  function mt(e) {
    var t = ge(),
      a = e.pace,
      r = Math.max(0, 100 - e.raw),
      s = e.gap ? De(Math.max(0, e.gap.next.min - e.raw), a.rate) : { done: !0 },
      n = De(Math.max(0, z[4].min - e.raw), a.rate),
      i = a.rate
        ? "~" +
          (a.rate * 7).toFixed(1) +
          " pts/week · " +
          a.n +
          " subject" +
          (a.n === 1 ? "" : "s") +
          " in the last 14 days"
        : "Mark 2+ subjects done within 14 days to unlock pace &amp; ETAs",
      c = '<div class="csu-rs-kv"><span>Your pace</span><strong>' + i + "</strong></div>";
    (e.gap &&
      (c +=
        '<div class="csu-rs-kv"><span>' +
        e.gap.next.icon +
        " " +
        h(e.gap.next.label) +
        "</span><strong>" +
        h(Ke(s)) +
        "</strong></div>"),
      e.level.index < 4 &&
        !(e.gap && e.gap.next.key === "jobready") &&
        (c +=
          '<div class="csu-rs-kv"><span>🚀 Job Ready</span><strong>' +
          h(Ke(n)) +
          "</strong></div>"));
    var d = z
        .slice(1)
        .map(function (x, j) {
          return (
            '<option value="' +
            (j + 1) +
            '"' +
            (t && t.level === j + 1 ? " selected" : "") +
            ">" +
            x.icon +
            " " +
            x.label +
            " (" +
            x.min +
            "%+)</option>"
          );
        })
        .join(""),
      m = W(new Date()),
      v =
        '<div class="csu-rs-goalform"><label class="csu-rs-lbl">Goal <select class="csu-rs-input" id="csu-rs-goal-level" aria-label="Target level"><option value="">None</option>' +
        d +
        '</select></label><label class="csu-rs-lbl">By <input type="date" class="csu-rs-input" id="csu-rs-goal-date" min="' +
        m +
        '" value="' +
        h(t ? t.date : "") +
        '" aria-label="Target date"' +
        (t ? "" : " disabled") +
        "></label>" +
        (t
          ? '<button type="button" class="csu-rs-act csu-rs-act-sm" data-rs-goal-clear>Clear</button>'
          : "") +
        "</div>",
      p = "";
    if (t) {
      var o = z[t.level],
        g = Math.max(0, o.min - e.raw),
        l = "flat",
        w;
      if (e.pct >= o.min) ((l = "up"), (w = "✅ Goal reached — " + o.icon + " " + o.label));
      else if (t.date) {
        var L = new Date(t.date + "T23:59:59").getTime() - Date.now(),
          f = Math.ceil(L / 864e5);
        if (!isFinite(f) || f <= 0)
          ((l = "down"),
            (w = "⏰ Target date passed — " + Math.ceil(g) + "% still to go. Pick a new date."));
        else {
          var k = g / (f / 7),
            b = e.avgPending > 0 ? Math.max(1, Math.ceil(k / e.avgPending)) : null,
            S =
              k.toFixed(1) +
              " pts/week" +
              (b ? " (≈" + b + " subject" + (b === 1 ? "" : "s") + "/week)" : "");
          a.rate == null
            ? (w =
                "Need " +
                S +
                " to hit " +
                o.label +
                " in " +
                f +
                "d. Log completions to see if you are on track.")
            : a.rate * 7 >= k
              ? ((l = "up"),
                (w = "🟢 On track — need " + S + "; you are at " + (a.rate * 7).toFixed(1) + "."))
              : ((l = "down"),
                (w = "🔴 Behind — need " + S + "; you are at " + (a.rate * 7).toFixed(1) + "."));
        }
      } else w = "At your pace: " + Ke(De(g, a.rate)) + ". Add a date to get a weekly target.";
      p = '<div class="csu-rs-goalstatus" data-tone="' + l + '" role="status">' + w + "</div>";
    } else
      r > 0 &&
        (p =
          '<div class="csu-rs-goalstatus" data-tone="flat">Pick a target level and date to get a weekly target.</div>');
    return (
      '<div class="csu-rs-block csu-rs-goal"><div class="csu-rs-blockhead"><span>Goal &amp; pace</span><span class="csu-rs-hint">from your completion dates</span></div>' +
      c +
      v +
      p +
      "</div>"
    );
  }
  function vt(e) {
    function t(s, n, i, c, d, m) {
      return (
        '<div class="csu-rs-bar" title="' +
        h(m) +
        '"><span class="csu-rs-barlbl">' +
        s +
        '</span><span class="csu-rs-bartrack"><span class="csu-rs-barfill" style="width:' +
        (n ?? 0) +
        "%;background:" +
        d +
        '"></span></span><span class="csu-rs-barval">' +
        (n == null ? "—" : n + "%") +
        "<small>" +
        i +
        "/" +
        c +
        "</small></span></div>"
      );
    }
    var a = {
        Core: "var(--info)",
        Lab: "var(--warning)",
        Elective: "var(--secondary)",
        Project: "var(--success)"
      },
      r = e.byType
        .map(function (s) {
          return t(
            s.type,
            s.pct,
            s.done,
            s.total,
            a[s.type] || "var(--primary)",
            s.type + " subjects · " + s.done + "/" + s.total + " done"
          );
        })
        .join("");
    return (
      e.pcTotal &&
        (r += t(
          "🎯 Placement-critical",
          e.pcPct,
          e.pcDone,
          e.pcTotal,
          "var(--danger)",
          "DSA / OS / DBMS / CN / OOP / DAA — the subjects interviewers ask about"
        )),
      '<div class="csu-rs-block"><div class="csu-rs-blockhead"><span>Breakdown by type</span><span class="csu-rs-hint">' +
        h(He(e.mode)) +
        ' scoring</span></div><div class="csu-rs-bars">' +
        r +
        "</div></div>"
    );
  }
  function ft(e) {
    var t =
        e.mode === "weighted"
          ? "Each subject’s weight = credits × your difficulty rating (1–5, unrated = 3)."
          : e.mode === "credit"
            ? "Each subject’s weight = its credits."
            : "Every subject has weight 1.",
      a =
        e.mode === "simple"
          ? e.done + " of " + e.total + " subjects"
          : Math.round(e.gotW * 10) / 10 +
            " of " +
            Math.round(e.totalW * 10) / 10 +
            " weight points";
    return (
      '<div class="csu-rs-how" role="note"><strong>How this score works</strong><ul><li>' +
      t +
      "</li><li>A subject ticked done earns its full weight" +
      (e.mode === "simple"
        ? "."
        : "; a pending one earns partial credit for the units you have covered (never a full 100% until you tick it).") +
      "</li><li>You have <strong>" +
      a +
      "</strong> → <strong>" +
      e.pct +
      "%</strong>.</li><li>Levels: Beginner 0–19 · Intermediate 20–39 · Advanced 40–59 · Expert 60–79 · Job Ready 80+.</li><li>Pace uses the dates you ticked subjects done in the last 14 days. Switch mode above to compare; each mode keeps its own trend.</li></ul></div>"
    );
  }
  function gt() {
    var e = We();
    if (!e.total) return "";
    lt(e);
    var t = ot(e),
      a = ct(t, e.mode),
      r = Ue.pct,
      s = e.pct,
      n = e.level.info,
      i = D(Ge, !0) !== !1,
      c = "";
    if (u.rsBanner != null && z[u.rsBanner]) {
      var d = z[u.rsBanner];
      c =
        '<div class="csu-rs-banner" role="status" style="--csu-rs-c:' +
        d.color +
        '"><span>🎉 Level up! You reached <strong>' +
        d.icon +
        " " +
        h(d.label) +
        '</strong></span><button type="button" class="csu-rs-x" data-rs-dismiss aria-label="Dismiss">✕</button></div>';
    }
    var m = ne
        .map(function (E) {
          return (
            '<button type="button" class="csu-rs-mode" data-rs-mode="' +
            E.key +
            '" data-active="' +
            (e.mode === E.key ? "1" : "0") +
            '" title="' +
            h(E.tip) +
            '" aria-pressed="' +
            (e.mode === E.key ? "true" : "false") +
            '">' +
            E.label +
            "</button>"
          );
        })
        .join(""),
      v =
        e.mode === "weighted"
          ? "Difficulty-weighted progress across your CSE syllabus — every subject counts by credits × your self-rated difficulty, with partial credit for units already covered."
          : e.mode === "credit"
            ? "Credit-weighted progress across your CSE syllabus — heavier-credit subjects count more, with partial credit for units already covered."
            : "Plain completion across your CSE syllabus — every subject counts equally toward your score.",
      p = z
        .map(function (E, _) {
          var A = _ === e.level.index ? "current" : _ < e.level.index ? "passed" : "locked";
          return (
            '<button type="button" class="csu-rs-pill" data-rs-pill="' +
            _ +
            '" data-state="' +
            A +
            '" aria-pressed="' +
            (u.rsPill === _ ? "true" : "false") +
            '" style="--csu-rs-c:' +
            E.color +
            '"><span aria-hidden="true">' +
            (A === "passed" ? "✓" : E.icon) +
            "</span><span>" +
            E.label +
            "</span></button>" +
            (_ < z.length - 1 ? '<span class="csu-rs-arrow" aria-hidden="true">›</span>' : "")
          );
        })
        .join(""),
      o = "";
    if (u.rsPill != null && z[u.rsPill]) {
      var g = z[u.rsPill],
        l = u.rsPill,
        w;
      (l < e.level.index
        ? (w = "✓ Passed — you cleared the " + g.min + "–" + g.max + "% band.")
        : l === e.level.index
          ? (w =
              "You are here: " +
              e.pct +
              "% (band " +
              g.min +
              "–" +
              g.max +
              "%)." +
              (e.gap
                ? " " + e.gap.pts + "% more to " + e.gap.next.label + "."
                : " Top level reached."))
          : (w = "Unlocks at " + g.min + "% — you are " + Math.max(1, g.min - e.pct) + "% away."),
        (o =
          '<div class="csu-rs-pilldetail" role="status">' +
          g.icon +
          " <strong>" +
          h(g.label) +
          "</strong> · " +
          h(w) +
          "</div>"));
    }
    var L = z
        .map(function (E, _) {
          return (
            '<div class="csu-rs-seg" title="' +
            h(E.label + " · " + E.min + "–" + E.max + "%") +
            '"><div class="csu-rs-segfill" data-rs-seg="' +
            _ +
            '" data-rs-w="' +
            fr(_, s) +
            '" style="background:' +
            E.color +
            ";color:" +
            E.color +
            ";width:" +
            fr(_, r) +
            '%"></div></div>'
          );
        })
        .join(""),
      f = z
        .map(function (E) {
          return "<span>" + E.label + "</span>";
        })
        .join(""),
      k = e.gap
        ? "+" +
          e.gap.pts +
          "% to " +
          e.gap.next.icon +
          " " +
          h(e.gap.next.label) +
          " · ≈" +
          e.gap.subjects +
          " subject" +
          (e.gap.subjects === 1 ? "" : "s")
        : "🏆 Top level reached",
      b = e.weakest
        ? '<button type="button" class="csu-rs-focus" data-rs-sem="' +
          h(e.weakest.sem) +
          '" title="Open the weakest semester in the Subjects tab">🎯 Focus: ' +
          h(F(e.weakest.sem)) +
          " · " +
          e.weakest.pct +
          "%</button>"
        : "",
      S = [
        {
          v: e.done,
          l: "Completed",
          c: "var(--secondary)",
          go: "Done",
          sub: e.pace.n7 ? "+" + e.pace.n7 + " this week" : ""
        },
        {
          v: e.remaining,
          l: "Remaining",
          c: "var(--warning)",
          go: "Pending",
          sub: e.partial ? e.partial + " in progress" : ""
        },
        {
          v: e.flagged,
          l: "Revision",
          c: "var(--info)",
          go: "Revision",
          sub: e.due ? e.due + " due now" : ""
        },
        {
          v: e.simplePct + "%",
          l: "Completion",
          c: "var(--success)",
          go: "overview",
          sub: e.doneCr + "/" + e.totalCr + " credits"
        }
      ]
        .map(function (E) {
          return (
            '<button type="button" class="csu-rs-stat" data-rs-go="' +
            E.go +
            '" style="--csu-rs-sc:' +
            E.c +
            '"><span class="csu-rs-statv">' +
            E.v +
            '</span><span class="csu-rs-statl">' +
            E.l +
            "</span>" +
            (E.sub ? '<span class="csu-rs-stats-sub">' + h(E.sub) + "</span>" : "") +
            "</button>"
          );
        })
        .join(""),
      x = "";
    if (i) {
      var j = gr(e),
        T = e.semRows
          .map(function (E) {
            var _ = Je(E.pct).info;
            return (
              '<button type="button" class="csu-rs-semchip" data-rs-sem="' +
              h(E.sem) +
              '" style="--csu-rs-c:' +
              _.color +
              '" title="' +
              h(F(E.sem) + " · " + E.done + "/" + E.total + " subjects · " + E.pct + "%") +
              '"><span class="csu-rs-semtop"><span>Sem ' +
              h(E.sem) +
              '</span><span class="csu-rs-sempct">' +
              E.pct +
              '%</span></span><span class="csu-rs-semname">' +
              h(String(F(E.sem)).replace(/^Semester\s*\d+\s*[—–-]\s*/i, "")) +
              '</span><span class="csu-rs-semtrack"><span class="csu-rs-semfill" style="width:' +
              E.pct +
              '%"></span></span></button>'
            );
          })
          .join(""),
        P =
          a.delta == null
            ? "Not enough history yet"
            : (a.delta > 0
                ? "▲ +" + a.delta + " pts"
                : a.delta < 0
                  ? "▼ " + a.delta + " pts"
                  : "● no change") + " vs 7 days ago",
        N = a.delta == null ? "flat" : a.delta > 0 ? "up" : a.delta < 0 ? "down" : "flat",
        R = [];
      (e.pace.streak &&
        R.push(
          '<span class="csu-rs-chip" data-tone="warn" title="Consecutive days with at least one subject marked done">🔥 ' +
            e.pace.streak +
            "-day streak</span>"
        ),
        e.due &&
          R.push(
            '<button type="button" class="csu-rs-chip" data-tone="warn" data-rs-go="revision-tab">🔄 ' +
              e.due +
              " revision" +
              (e.due === 1 ? "" : "s") +
              " due</button>"
          ),
        e.risk &&
          R.push(
            '<button type="button" class="csu-rs-chip" data-tone="danger" data-rs-go="BacklogRisk">⚠️ ' +
              e.risk +
              " backlog risk</button>"
          ),
        e.pcTotal &&
          R.push(
            '<span class="csu-rs-chip" data-tone="info" title="Placement-critical subjects (DSA / OS / DBMS / CN / OOP / DAA)">🎯 ' +
              e.pcDone +
              "/" +
              e.pcTotal +
              " placement-critical done</span>"
          ),
        e.partial &&
          R.push(
            '<span class="csu-rs-chip" data-tone="ok" title="Not ticked done, but some units covered — counted as partial credit">📚 ' +
              e.partial +
              " in progress</span>"
          ),
        (x =
          '<div class="csu-rs-details"><div class="csu-rs-block"><div class="csu-rs-blockhead"><span>Readiness by semester</span><span class="csu-rs-hint">weakest highlighted · click to open</span></div><div class="csu-rs-semgrid">' +
          T +
          '</div></div><div class="csu-rs-row2"><div class="csu-rs-block csu-rs-trend"><div class="csu-rs-blockhead"><span>30-day trend</span><span class="csu-rs-hint">' +
          h(He(e.mode)) +
          " · best " +
          a.best +
          '%</span></div><div class="csu-rs-trendbody">' +
          dt(a.pts) +
          (a.pts.length < 2
            ? ""
            : '<span class="csu-rs-delta" data-tone="' + N + '">' + P + "</span>") +
          '</div></div><div class="csu-rs-block csu-rs-next"><div class="csu-rs-blockhead"><span>Next best move</span><span class="csu-rs-hint">from Priority queue</span></div>' +
          (j
            ? '<button type="button" class="csu-rs-move" data-rs-move="' +
              h(j.s.id) +
              '"><span class="csu-rs-movename">' +
              h(j.s.name) +
              '</span><span class="csu-rs-movemeta">' +
              h(F(j.s.sem)) +
              " · " +
              h(j.s.credits) +
              "cr · difficulty " +
              j.diff +
              "/5" +
              (j.pc ? " · 🎯 placement-critical" : "") +
              "</span></button>"
            : '<span class="csu-rs-spark-empty">Every subject is done — nothing pending 🎉</span>') +
          '</div></div><div class="csu-rs-row2">' +
          mt(e) +
          vt(e) +
          "</div>" +
          (R.length ? '<div class="csu-rs-chips">' + R.join("") + "</div>" : "") +
          (u.rsHow ? ft(e) : "") +
          "</div>"));
    }
    return (
      '<section class="csu-rs" aria-label="Readiness score"><div class="csu-rs-glow-a" aria-hidden="true"></div><div class="csu-rs-glow-b" aria-hidden="true"></div>' +
      c +
      '<div class="csu-rs-eyebrow"><span class="csu-rs-dot"></span>Readiness Score</div><div class="csu-rs-top"><div class="csu-rs-ringwrap">' +
      ut(r, s) +
      '<div class="csu-rs-center"><div><span class="csu-rs-pct" data-rs-count data-rs-from="' +
      r +
      '" data-rs-to="' +
      s +
      '">' +
      r +
      '</span><span class="csu-rs-pctsign">%</span></div><span class="csu-rs-chipl" style="--csu-rs-c:' +
      n.color +
      '"><span aria-hidden="true">' +
      n.icon +
      "</span>" +
      h(n.label) +
      '</span><div class="csu-rs-nextline">' +
      k +
      '</div></div></div><div class="csu-rs-info"><div class="csu-rs-titlerow"><h3 class="csu-rs-title">CSE Syllabus Mastery</h3>' +
      b +
      '<div class="csu-rs-modes" role="group" aria-label="Score mode">' +
      m +
      '</div></div><p class="csu-rs-sub">' +
      v +
      '</p><div class="csu-rs-levels">' +
      p +
      "</div>" +
      o +
      '<div class="csu-rs-miles"><div class="csu-rs-track">' +
      L +
      '</div><div class="csu-rs-labels">' +
      f +
      '</div></div></div></div><div class="csu-rs-stats">' +
      S +
      '</div><div class="csu-rs-actions"><button type="button" class="csu-rs-act" data-rs-toggle aria-expanded="' +
      (i ? "true" : "false") +
      '">' +
      (i ? "▾ Hide details" : "▸ Show details") +
      "</button>" +
      (i
        ? '<button type="button" class="csu-rs-act" data-rs-how aria-pressed="' +
          (u.rsHow ? "true" : "false") +
          '">ⓘ How it’s scored</button>'
        : "") +
      '<button type="button" class="csu-rs-act" data-rs-copy title="Copy a plain-text readiness summary">📋 Copy summary</button><button type="button" class="csu-rs-act" data-rs-go="priority-tab">🎯 Priority queue →</button></div>' +
      x +
      "</section>"
    );
  }
  function bt() {
    if (!y) return;
    var e = y.querySelector("[data-rs-progress]"),
      t = y.querySelector("[data-rs-count]");
    if (!e || !t) return;
    var a = Number(e.getAttribute("data-rs-from")) || 0,
      r = Number(e.getAttribute("data-rs-to")) || 0,
      s = !1;
    try {
      s = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch {}
    var n =
      typeof window.requestAnimationFrame == "function"
        ? window.requestAnimationFrame.bind(window)
        : function (m) {
            return setTimeout(m, 16);
          };
    function i() {
      (e.setAttribute("stroke-dashoffset", (Me * (1 - r / 100)).toFixed(3)),
        (t.textContent = String(r)),
        y.querySelectorAll("[data-rs-seg]").forEach(function (m) {
          m.style.width = m.getAttribute("data-rs-w") + "%";
        }),
        (Ue.pct = r));
    }
    if (s || a === r) {
      i();
      return;
    }
    n(function () {
      (e.setAttribute("stroke-dashoffset", (Me * (1 - r / 100)).toFixed(3)),
        y.querySelectorAll("[data-rs-seg]").forEach(function (m) {
          m.style.width = m.getAttribute("data-rs-w") + "%";
        }));
    });
    var c = Date.now(),
      d = 700;
    ((function m() {
      if (document.body.contains(t)) {
        var v = Math.min(1, (Date.now() - c) / d),
          p = 1 - Math.pow(1 - v, 3);
        ((t.textContent = String(Math.round(a + (r - a) * p))),
          v < 1 ? n(m) : (t.textContent = String(r)));
      }
    })(),
      (Ue.pct = r));
  }
  function yt(e) {
    (e === "revision-tab" || e === "priority-tab" || e === "overview"
      ? (u.tab = e === "revision-tab" ? "revision" : e === "priority-tab" ? "priority" : "overview")
      : ((u.tab = "subjects"), (u.status = e), (u.sem = "All"), (u.type = "All"), (u.search = "")),
      M(ee, u.tab),
      C());
    var t = y && y.querySelector(".csu-tabs");
    if (t && t.scrollIntoView)
      try {
        t.scrollIntoView({
          block: "nearest",
          behavior:
            window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "auto"
              : "smooth"
        });
      } catch {}
  }
  function ht() {
    if (!y) return;
    function e(r, s) {
      y.querySelectorAll(".csu-rs " + r).forEach(s);
    }
    (e("[data-rs-mode]", function (r) {
      r.addEventListener("click", function () {
        (M(ur, r.getAttribute("data-rs-mode")), C());
      });
    }),
      e("[data-rs-pill]", function (r) {
        r.addEventListener("click", function () {
          var s = Number(r.getAttribute("data-rs-pill"));
          ((u.rsPill = u.rsPill === s ? null : s), C());
        });
      }),
      e("[data-rs-toggle]", function (r) {
        r.addEventListener("click", function () {
          (M(Ge, D(Ge, !0) === !1), C());
        });
      }),
      e("[data-rs-how]", function (r) {
        r.addEventListener("click", function () {
          ((u.rsHow = !u.rsHow), C());
        });
      }),
      e("[data-rs-sem]", function (r) {
        r.addEventListener("click", function () {
          ((u.tab = "subjects"),
            M(ee, u.tab),
            (u.sem = r.getAttribute("data-rs-sem")),
            (u.status = "All"),
            (u.type = "All"),
            (u.search = ""),
            C());
          var s = y.querySelector(".csu-tabs");
          if (s && s.scrollIntoView)
            try {
              s.scrollIntoView({
                block: "nearest",
                behavior:
                  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
                    ? "auto"
                    : "smooth"
              });
            } catch {}
        });
      }),
      e("[data-rs-move]", function (r) {
        r.addEventListener("click", function () {
          var s = r.getAttribute("data-rs-move");
          ((u.tab = "subjects"),
            M(ee, u.tab),
            (u.search = ""),
            (u.sem = "All"),
            (u.type = "All"),
            (u.status = "All"),
            (u.openId = s),
            C());
          var n = y.querySelector('[data-toggle-id="' + s + '"]');
          if (n && n.scrollIntoView)
            try {
              n.scrollIntoView({
                block: "center",
                behavior:
                  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
                    ? "auto"
                    : "smooth"
              });
            } catch {}
        });
      }),
      e("[data-rs-go]", function (r) {
        r.addEventListener("click", function () {
          yt(r.getAttribute("data-rs-go"));
        });
      }),
      e("[data-rs-dismiss]", function (r) {
        r.addEventListener("click", function () {
          (clearTimeout(u.rsBannerT), (u.rsBanner = null));
          var s = r.closest(".csu-rs-banner");
          (s && s.parentNode && s.parentNode.removeChild(s), (Ce = ""));
        });
      }),
      e("[data-rs-copy]", function (r) {
        r.addEventListener("click", function () {
          var s = pt(We()),
            n = r.textContent;
          or(s).then(function (i) {
            ((r.textContent = i ? "✅ Copied!" : "⚠️ Copy blocked"),
              setTimeout(function () {
                document.body.contains(r) && (r.textContent = n);
              }, 1400));
          });
        });
      }));
    var t = y.querySelector("#csu-rs-goal-level"),
      a = y.querySelector("#csu-rs-goal-date");
    (t &&
      t.addEventListener("change", function () {
        var r = Number(t.value);
        if (r >= 1 && r <= 4) {
          var s = ge();
          M(ve, { level: r, date: s ? s.date : "" });
        } else
          try {
            localStorage.removeItem(ve);
          } catch {}
        C();
      }),
      a &&
        a.addEventListener("change", function () {
          var r = ge();
          if (r) {
            var s = a.value,
              n = W(new Date());
            (M(ve, { level: r.level, date: /^\d{4}-\d{2}-\d{2}$/.test(s) && s >= n ? s : "" }),
              C());
          }
        }),
      e("[data-rs-goal-clear]", function (r) {
        r.addEventListener("click", function () {
          try {
            localStorage.removeItem(ve);
          } catch {}
          C();
        });
      }),
      y.querySelector(".csu-rs-banner") &&
        (clearTimeout(u.rsBannerT),
        (u.rsBannerT = setTimeout(function () {
          ((u.rsBanner = null), (Ce = ""));
          var r = y && y.querySelector(".csu-rs-banner");
          r && r.parentNode && r.parentNode.removeChild(r);
        }, 9e3))));
  }
  function xt() {
    if (!document.getElementById(pr)) {
      var e = document.createElement("style");
      ((e.id = pr),
        (e.textContent = `
      .csu-rs { position: relative; overflow: hidden; padding: 1.25rem 1.4rem 1.1rem;
        background: linear-gradient(135deg, color-mix(in srgb, var(--primary) 6%, var(--surface)) 0%, var(--surface) 70%);
        border-bottom: 1px solid color-mix(in srgb, var(--text-primary) 8%, transparent); }
      .csu-rs > * { position: relative; z-index: 1; }
      .csu-rs > .csu-rs-glow-a, .csu-rs > .csu-rs-glow-b { position: absolute; z-index: 0; border-radius: 50%; pointer-events: none; }
      .csu-rs-glow-a { top: -70px; left: -50px; width: 240px; height: 240px;
        background: radial-gradient(circle, color-mix(in srgb, var(--secondary) 16%, transparent) 0%, transparent 70%); animation: csu-rs-pulse 6s ease-in-out infinite; }
      .csu-rs-glow-b { bottom: -80px; right: -60px; width: 280px; height: 280px;
        background: radial-gradient(circle, color-mix(in srgb, var(--info) 13%, transparent) 0%, transparent 70%); animation: csu-rs-pulse 7s ease-in-out infinite reverse; }
      @keyframes csu-rs-pulse { 0%,100% { opacity: .55 } 50% { opacity: 1 } }
      @keyframes csu-rs-blink { 0%,100% { opacity: 1 } 50% { opacity: .3 } }
      @keyframes csu-rs-pop { from { transform: translateY(-6px) scale(.98); opacity: 0 } to { transform: none; opacity: 1 } }

      .csu-rs-banner { display: flex; align-items: center; justify-content: space-between; gap: .75rem; margin-bottom: .9rem;
        padding: .55rem .8rem; border-radius: .75rem; font-size: .8rem; color: var(--text-primary);
        background: color-mix(in srgb, var(--csu-rs-c, var(--success)) 16%, var(--surface));
        border: 1px solid color-mix(in srgb, var(--csu-rs-c, var(--success)) 45%, transparent); animation: csu-rs-pop .35s ease; }
      .csu-rs-x { background: none; border: 0; color: var(--text-secondary); cursor: pointer; font-size: .85rem; padding: .1rem .3rem; border-radius: .4rem; }
      .csu-rs-x:hover { color: var(--text-primary); background: color-mix(in srgb, var(--text-primary) 10%, transparent); }

      .csu-rs-eyebrow { display: flex; align-items: center; gap: .5rem; font-size: .68rem; font-weight: 700; letter-spacing: .14em;
        text-transform: uppercase; color: var(--accent, var(--secondary)); margin-bottom: 1rem; }
      .csu-rs-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--success); box-shadow: 0 0 8px var(--success); animation: csu-rs-blink 2.2s ease-in-out infinite; }

      .csu-rs-top { display: flex; flex-wrap: wrap; align-items: center; gap: 1.75rem; }
      .csu-rs-ringwrap { position: relative; width: 184px; height: 184px; flex-shrink: 0; margin: 0 auto; }
      .csu-rs-ring { display: block; filter: drop-shadow(0 0 10px color-mix(in srgb, var(--secondary) 25%, transparent)); }
      .csu-rs-ring circle[data-rs-progress] { transition: stroke-dashoffset 1.4s cubic-bezier(.34,1.56,.64,1); }
      .csu-rs-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 2px; }
      .csu-rs-pct { font-family: var(--font-display, inherit); font-weight: 800; font-size: 2.1rem; line-height: 1; color: var(--text-primary);
        text-shadow: 0 0 18px color-mix(in srgb, var(--secondary) 30%, transparent); font-variant-numeric: tabular-nums; }
      .csu-rs-pctsign { font-size: 1.1rem; opacity: .55; font-weight: 700; color: var(--text-primary); }
      .csu-rs-chipl { display: inline-flex; align-items: center; gap: .3rem; font-size: .66rem; font-weight: 700; letter-spacing: .06em; text-transform: uppercase;
        padding: .2rem .55rem; border-radius: 999px; margin-top: .35rem; color: var(--text-primary);
        background: color-mix(in srgb, var(--csu-rs-c) 18%, var(--surface));
        border: 1px solid color-mix(in srgb, var(--csu-rs-c) 45%, transparent); }
      .csu-rs-nextline { font-size: .6rem; color: var(--text-secondary); margin-top: .3rem; max-width: 118px; line-height: 1.3;
        font-family: 'JetBrains Mono', ui-monospace, monospace; }

      .csu-rs-info { flex: 1; min-width: 230px; display: flex; flex-direction: column; gap: .9rem; }
      .csu-rs-titlerow { display: flex; flex-wrap: wrap; align-items: center; gap: .55rem; }
      .csu-rs-title { font-family: var(--font-display, inherit); font-weight: 800; font-size: 1.3rem; color: var(--text-primary); margin: 0; }
      .csu-rs-focus { font-size: .64rem; font-weight: 700; padding: .22rem .6rem; border-radius: 999px; cursor: pointer; white-space: nowrap;
        background: color-mix(in srgb, var(--danger) 14%, transparent); color: var(--danger);
        border: 1px solid color-mix(in srgb, var(--danger) 35%, transparent); transition: transform .2s ease; }
      .csu-rs-focus:hover { transform: translateY(-1px); }
      .csu-rs-modes { display: inline-flex; margin-left: auto; padding: 2px; border-radius: 999px;
        background: color-mix(in srgb, var(--text-primary) 6%, transparent); border: 1px solid color-mix(in srgb, var(--text-primary) 10%, transparent); }
      .csu-rs-mode { border: 0; background: transparent; cursor: pointer; font-size: .64rem; font-weight: 700; letter-spacing: .03em;
        padding: .25rem .65rem; border-radius: 999px; color: var(--text-secondary); transition: background .2s, color .2s; }
      .csu-rs-mode:hover { color: var(--text-primary); }
      .csu-rs-mode[data-active="1"] { background: var(--primary); color: var(--primary-contrast, #fff); }
      .csu-rs-sub { font-size: .78rem; color: var(--text-secondary); line-height: 1.5; margin: 0; }

      .csu-rs-levels { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem; }
      .csu-rs-arrow { font-size: .8rem; color: var(--text-tertiary); }
      .csu-rs-pill { display: inline-flex; align-items: center; gap: .3rem; padding: .32rem .65rem; border-radius: 999px; cursor: pointer; white-space: nowrap;
        font-size: .66rem; font-weight: 700; color: var(--text-secondary);
        background: color-mix(in srgb, var(--text-primary) 4%, transparent);
        border: 1px solid color-mix(in srgb, var(--text-primary) 12%, transparent); transition: all .3s ease; }
      .csu-rs-pill:hover { transform: translateY(-1px); border-color: color-mix(in srgb, var(--csu-rs-c) 60%, transparent); }
      .csu-rs-pill[data-state="passed"] { color: var(--text-primary); border-color: color-mix(in srgb, var(--csu-rs-c) 45%, transparent); }
      .csu-rs-pill[data-state="current"] { color: var(--text-primary);
        background: color-mix(in srgb, var(--csu-rs-c) 24%, var(--surface));
        border-color: color-mix(in srgb, var(--csu-rs-c) 70%, transparent);
        box-shadow: 0 2px 12px color-mix(in srgb, var(--csu-rs-c) 30%, transparent); }
      .csu-rs-pill[aria-pressed="true"] { outline: 2px solid color-mix(in srgb, var(--csu-rs-c) 60%, transparent); outline-offset: 1px; }
      .csu-rs-pilldetail { font-size: .72rem; color: var(--text-secondary); padding: .45rem .7rem; border-radius: .7rem; animation: csu-rs-pop .25s ease;
        background: color-mix(in srgb, var(--text-primary) 5%, transparent); border: 1px dashed color-mix(in srgb, var(--text-primary) 16%, transparent); }
      .csu-rs-pilldetail strong { color: var(--text-primary); }

      .csu-rs-track, .csu-rs-labels { display: flex; gap: 5px; }
      .csu-rs-seg { position: relative; flex: 1; height: 9px; border-radius: 999px; overflow: hidden;
        background: color-mix(in srgb, var(--text-primary) 8%, transparent); }
      .csu-rs-segfill { position: absolute; inset: 0 auto 0 0; border-radius: 999px; transition: width 1.2s cubic-bezier(.34,1.56,.64,1);
        box-shadow: 0 0 10px color-mix(in srgb, currentColor 55%, transparent); }
      .csu-rs-labels { margin-top: .35rem; }
      .csu-rs-labels span { flex: 1; text-align: center; font-size: .6rem; letter-spacing: .02em; color: var(--text-tertiary);
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

      .csu-rs-stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .7rem; margin-top: 1.1rem; }
      @media (min-width: 640px) { .csu-rs-stats { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
      .csu-rs-stat { position: relative; text-align: left; cursor: pointer; padding: .85rem .9rem; border-radius: 1rem; overflow: hidden;
        display: flex; flex-direction: column; gap: .1rem; font: inherit; color: inherit;
        background: color-mix(in srgb, var(--text-primary) 4%, var(--surface));
        border: 1px solid color-mix(in srgb, var(--text-primary) 9%, transparent);
        transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease; }
      .csu-rs-stat::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px; opacity: .9;
        background: linear-gradient(90deg, transparent, var(--csu-rs-sc, var(--secondary)), transparent); }
      .csu-rs-stat:hover { transform: translateY(-3px); border-color: color-mix(in srgb, var(--csu-rs-sc) 50%, transparent);
        box-shadow: 0 6px 18px color-mix(in srgb, var(--csu-rs-sc) 16%, transparent); }
      .csu-rs-statv { font-family: 'JetBrains Mono', ui-monospace, monospace; font-weight: 700; font-size: 1.35rem; color: var(--text-primary); }
      .csu-rs-statl { font-size: .66rem; color: var(--text-secondary); text-transform: uppercase; letter-spacing: .06em; }
      .csu-rs-stats-sub { font-size: .6rem; color: var(--text-tertiary); margin-top: .1rem; }

      .csu-rs-actions { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .9rem; }
      .csu-rs-act { font-size: .68rem; font-weight: 700; padding: .35rem .8rem; border-radius: 999px; cursor: pointer; color: var(--text-secondary);
        background: transparent; border: 1px solid color-mix(in srgb, var(--text-primary) 14%, transparent); transition: all .2s ease; }
      .csu-rs-act:hover { color: var(--text-primary); border-color: color-mix(in srgb, var(--primary) 55%, transparent); background: color-mix(in srgb, var(--primary) 8%, transparent); }

      .csu-rs-details { margin-top: 1rem; padding-top: 1rem; display: flex; flex-direction: column; gap: .9rem;
        border-top: 1px solid color-mix(in srgb, var(--text-primary) 8%, transparent); animation: csu-rs-pop .3s ease; }
      .csu-rs-block { min-width: 0; }
      .csu-rs-blockhead { display: flex; justify-content: space-between; align-items: baseline; gap: .5rem; flex-wrap: wrap; margin-bottom: .5rem;
        font-size: .72rem; font-weight: 800; color: var(--text-primary); letter-spacing: .02em; }
      .csu-rs-hint { font-size: .6rem; font-weight: 600; color: var(--text-tertiary); }
      .csu-rs-semgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: .5rem; }
      .csu-rs-semchip { text-align: left; cursor: pointer; padding: .5rem .6rem; border-radius: .8rem; font: inherit; color: inherit;
        background: color-mix(in srgb, var(--text-primary) 4%, var(--surface));
        border: 1px solid color-mix(in srgb, var(--text-primary) 9%, transparent); transition: transform .2s ease, border-color .2s ease; }
      .csu-rs-semchip:hover { transform: translateY(-2px); border-color: color-mix(in srgb, var(--csu-rs-c) 60%, transparent); }
      .csu-rs-semtop { display: flex; justify-content: space-between; gap: .4rem; font-size: .66rem; font-weight: 700; color: var(--text-secondary); }
      .csu-rs-sempct { font-family: 'JetBrains Mono', ui-monospace, monospace; color: var(--text-primary); }
      .csu-rs-semname { display: block; margin-top: .1rem; font-size: .58rem; color: var(--text-tertiary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .csu-rs-semtrack { display: block; height: 5px; margin-top: .4rem; border-radius: 999px; overflow: hidden; background: color-mix(in srgb, var(--text-primary) 9%, transparent); }
      .csu-rs-semfill { display: block; height: 100%; border-radius: 999px; background: var(--csu-rs-c); transition: width .8s ease; }

      .csu-rs-row2 { display: grid; grid-template-columns: 1fr; gap: .9rem; }
      @media (min-width: 720px) { .csu-rs-row2 { grid-template-columns: 1fr 1fr; } }
      .csu-rs-row2 > .csu-rs-block { padding: .75rem .85rem; border-radius: .9rem;
        background: color-mix(in srgb, var(--text-primary) 4%, var(--surface)); border: 1px solid color-mix(in srgb, var(--text-primary) 8%, transparent); }
      .csu-rs-trendbody { display: flex; align-items: center; flex-wrap: wrap; gap: .7rem; }
      .csu-rs-spark { max-width: 100%; overflow: visible; }
      .csu-rs-spark-line { fill: none; stroke: var(--primary); stroke-width: 1.8; stroke-linejoin: round; stroke-linecap: round; }
      .csu-rs-spark-area { fill: color-mix(in srgb, var(--primary) 14%, transparent); stroke: none; }
      .csu-rs-spark-dot { fill: var(--primary); }
      .csu-rs-spark-empty { font-size: .68rem; color: var(--text-tertiary); }
      .csu-rs-delta { font-size: .7rem; font-weight: 700; color: var(--text-secondary); }
      .csu-rs-delta[data-tone="up"] { color: var(--success); }
      .csu-rs-delta[data-tone="down"] { color: var(--danger); }
      .csu-rs-move { display: flex; flex-direction: column; gap: .15rem; width: 100%; text-align: left; cursor: pointer; padding: .55rem .7rem; border-radius: .7rem; font: inherit; color: inherit;
        background: color-mix(in srgb, var(--primary) 8%, transparent); border: 1px solid color-mix(in srgb, var(--primary) 28%, transparent); transition: transform .2s ease, border-color .2s ease; }
      .csu-rs-move:hover { transform: translateY(-1px); border-color: color-mix(in srgb, var(--primary) 60%, transparent); }
      .csu-rs-movename { font-size: .8rem; font-weight: 700; color: var(--text-primary); }
      .csu-rs-movemeta { font-size: .64rem; color: var(--text-secondary); }

      .csu-rs-chips { display: flex; flex-wrap: wrap; gap: .45rem; }
      .csu-rs-chip { font: inherit; font-size: .66rem; font-weight: 700; padding: .28rem .65rem; border-radius: 999px; color: var(--text-primary);
        background: color-mix(in srgb, var(--csu-rs-ct, var(--info)) 12%, transparent); border: 1px solid color-mix(in srgb, var(--csu-rs-ct, var(--info)) 38%, transparent); }
      button.csu-rs-chip { cursor: pointer; }
      .csu-rs-chip[data-tone="warn"]   { --csu-rs-ct: var(--warning); }
      .csu-rs-chip[data-tone="danger"] { --csu-rs-ct: var(--danger); }
      .csu-rs-chip[data-tone="info"]   { --csu-rs-ct: var(--info); }
      .csu-rs-chip[data-tone="ok"]     { --csu-rs-ct: var(--success); }

      .csu-rs-kv { display: flex; justify-content: space-between; align-items: baseline; gap: .6rem; padding: .28rem 0; font-size: .7rem; color: var(--text-secondary);
        border-bottom: 1px dashed color-mix(in srgb, var(--text-primary) 10%, transparent); }
      .csu-rs-kv strong { color: var(--text-primary); font-weight: 700; text-align: right; font-size: .7rem; }
      .csu-rs-goalform { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; margin-top: .6rem; }
      .csu-rs-lbl { display: inline-flex; align-items: center; gap: .35rem; font-size: .66rem; font-weight: 700; color: var(--text-secondary); }
      .csu-rs-input { font: inherit; font-size: .7rem; padding: .25rem .45rem; border-radius: .55rem; color: var(--text-primary); color-scheme: inherit;
        background: color-mix(in srgb, var(--text-primary) 5%, var(--surface)); border: 1px solid color-mix(in srgb, var(--text-primary) 16%, transparent); }
      .csu-rs-input:disabled { opacity: .5; cursor: not-allowed; }
      .csu-rs-act-sm { padding: .22rem .6rem; font-size: .64rem; }
      .csu-rs-goalstatus { margin-top: .6rem; font-size: .72rem; line-height: 1.45; padding: .45rem .65rem; border-radius: .65rem; color: var(--text-primary);
        background: color-mix(in srgb, var(--text-primary) 5%, transparent); border: 1px solid color-mix(in srgb, var(--text-primary) 12%, transparent); }
      .csu-rs-goalstatus[data-tone="up"] { background: color-mix(in srgb, var(--success) 12%, transparent); border-color: color-mix(in srgb, var(--success) 40%, transparent); }
      .csu-rs-goalstatus[data-tone="down"] { background: color-mix(in srgb, var(--danger) 12%, transparent); border-color: color-mix(in srgb, var(--danger) 40%, transparent); }
      .csu-rs-bars { display: flex; flex-direction: column; gap: .5rem; }
      .csu-rs-bar { display: grid; grid-template-columns: minmax(70px, 118px) 1fr auto; align-items: center; gap: .55rem; font-size: .68rem; color: var(--text-secondary); }
      .csu-rs-barlbl { font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .csu-rs-bartrack { height: 6px; border-radius: 999px; overflow: hidden; background: color-mix(in srgb, var(--text-primary) 9%, transparent); }
      .csu-rs-barfill { display: block; height: 100%; border-radius: 999px; transition: width .8s ease; }
      .csu-rs-barval { font-family: 'JetBrains Mono', ui-monospace, monospace; color: var(--text-primary); font-weight: 700; display: inline-flex; gap: .35rem; align-items: baseline; }
      .csu-rs-barval small { font-size: .58rem; font-weight: 600; color: var(--text-tertiary); }
      .csu-rs-how { font-size: .72rem; line-height: 1.5; color: var(--text-secondary); padding: .7rem .9rem; border-radius: .8rem; animation: csu-rs-pop .25s ease;
        background: color-mix(in srgb, var(--info) 8%, transparent); border: 1px solid color-mix(in srgb, var(--info) 30%, transparent); }
      .csu-rs-how strong { color: var(--text-primary); }
      .csu-rs-how ul { margin: .35rem 0 0; padding-left: 1.1rem; display: flex; flex-direction: column; gap: .2rem; }
      .csu-rs-act[aria-pressed="true"] { color: var(--text-primary); border-color: color-mix(in srgb, var(--primary) 60%, transparent); background: color-mix(in srgb, var(--primary) 12%, transparent); }
      .csu-rs button:focus-visible { outline: 2px solid var(--accent, var(--primary)); outline-offset: 2px; }
      @media (max-width: 520px) {
        .csu-rs { padding: 1rem; }
        .csu-rs-ringwrap { width: 156px; height: 156px; } .csu-rs-ring { width: 156px; height: 156px; }
        .csu-rs-pct { font-size: 1.8rem; } .csu-rs-nextline { max-width: 100px; font-size: .56rem; }
        .csu-rs-modes { margin-left: 0; }
        .csu-rs-labels span { font-size: .52rem; letter-spacing: 0; text-overflow: clip; }
      }
      @media (prefers-reduced-motion: reduce) {
        .csu-rs *, .csu-rs *::before { animation: none !important; transition: none !important; }
      }
      @media (forced-colors: active) {
        .csu-rs-pill, .csu-rs-stat, .csu-rs-semchip, .csu-rs-act, .csu-rs-chip { border-color: CanvasText; }
        .csu-rs-pill[data-state="current"], .csu-rs-mode[data-active="1"] { forced-color-adjust: none; background: Highlight; color: HighlightText; }
      }
    `),
        document.head.appendChild(e));
    }
  }
  window.__ARISE_CSE_READINESS_API__ = {
    compute: We,
    getLevel: Je,
    LEVELS: z,
    MODES: ne,
    getGoal: ge,
    eta: De
  };
  function C() {
    if (!(!y || !document.body.contains(y))) {
      var e = ue(),
        t = Y(),
        a = Ze(),
        r =
          '<div class="csu-header"><div class="csu-header-meta"><div class="csu-header-title">🧩 CSE Syllabus+ <span class="csu-header-badge">All-in-One</span></div><div class="csu-header-sub">' +
          a.done +
          "/" +
          a.total +
          " subjects done · " +
          a.doneCr +
          "/" +
          a.totalCr +
          " credits · " +
          (a.totalMin ? te(a.totalMin) : "0m") +
          ' studied</div><div class="csu-kpi-row">' +
          ["Core", "Lab", "Elective", "Project"]
            .map(function (l) {
              var w = a.byType[l] || { total: 0, done: 0 };
              return (
                '<div class="csu-kpi"><div class="csu-kpi-val">' +
                w.done +
                "/" +
                w.total +
                '</div><div class="csu-kpi-lbl">' +
                l +
                "</div></div>"
              );
            })
            .join("") +
          Ir(e) +
          Or(e) +
          "</div></div></div>",
        s =
          '<div class="csu-tabs" data-wnav-adopt="true">' +
          rr
            .map(function (l) {
              return (
                '<button class="csu-tab-btn" data-tab="' +
                l +
                '" data-active="' +
                (u.tab === l ? "1" : "0") +
                '">' +
                hr[l] +
                "</button>"
              );
            })
            .join("") +
          "</div>",
        n = "";
      u.tab === "overview"
        ? (n = Wr(a, e, t))
        : u.tab === "subjects"
          ? (n = Qr(e, t))
          : u.tab === "priority"
            ? (n = Vr(e, t))
            : u.tab === "analytics"
              ? (n = Xr(e, t))
              : u.tab === "ia-tracker"
                ? (n = $r(e))
                : u.tab === "revision"
                  ? (n = _r(e, t))
                  : u.tab === "resources"
                    ? (n = Zr(e))
                    : u.tab === "college-sync"
                      ? (n = et(e))
                      : u.tab === "data" && (n = rt());
      var i = y.querySelector(".csu-subj-list"),
        c = i ? i.scrollTop : 0,
        d = y.querySelector(".csu-rs"),
        m = gt(),
        v = !!(d && m && m === Ce);
      if (
        ((Ce = m),
        (y.innerHTML = r + m + Br(e, t) + s + '<div class="csu-tab-body">' + n + "</div>"),
        wt(e, t),
        zr(e, t),
        v)
      ) {
        var p = y.querySelector(".csu-rs");
        p && p.parentNode && p.parentNode.replaceChild(d, p);
      } else (ht(), bt());
      var o = y.querySelector(".csu-subj-list");
      if ((o && c && (o.scrollTop = c), u.focusSearch != null)) {
        var g = y.querySelector("#csu-search");
        if (g) {
          g.focus();
          try {
            g.setSelectionRange(u.focusSearch, u.focusSearch);
          } catch {}
        }
        u.focusSearch = null;
      }
    }
  }
  function wt(e, t) {
    (y.querySelectorAll("[data-tab]").forEach(function (b) {
      b.addEventListener("click", function () {
        ((u.tab = b.getAttribute("data-tab")), M(ee, u.tab), C());
      });
    }),
      y.querySelectorAll("[data-toggle-id]").forEach(function (b) {
        b.addEventListener("click", function (S) {
          if (!(
            S.target.tagName === "INPUT" ||
            S.target.tagName === "BUTTON" ||
            S.target.tagName === "A"
          )) {
            var x = b.getAttribute("data-toggle-id");
            Be([x], !Y()[x]);
          }
        });
      }));
    var a = y.querySelector("#csu-search");
    a &&
      a.addEventListener("input", function () {
        ((u.search = a.value), (u.focusSearch = a.selectionStart), C());
      });
    var r = y.querySelector("#csu-sem-filter");
    r &&
      r.addEventListener("change", function () {
        ((u.sem = r.value), C());
      });
    var s = y.querySelector("#csu-type-filter");
    s &&
      s.addEventListener("change", function () {
        ((u.type = s.value), C());
      });
    var n = y.querySelector("#csu-status-filter");
    n &&
      n.addEventListener("change", function () {
        ((u.status = n.value), C());
      });
    var i = y.querySelector("#csu-gate-toggle");
    (i &&
      i.addEventListener("change", function () {
        (M(V, i.checked), C());
      }),
      y.querySelectorAll("[data-ia-field]").forEach(function (b) {
        b.addEventListener("change", function () {
          var S = b.getAttribute("data-ia-field").split(":"),
            x = S[0],
            j = S[1],
            T = parseFloat(S[2]),
            P = b.value === "" ? null : Math.max(0, Math.min(T, parseFloat(b.value))),
            N = he();
          ((N[x] = Object.assign({ ia1: null, ia2: null, ia3: null, assignment: null }, N[x])),
            (N[x][j] = P),
            M(le, N));
          var R = xe(),
            E = we(N[x], R),
            _ =
              E.combined == null
                ? "none"
                : E.combined < 40
                  ? "danger"
                  : E.combined < 60
                    ? "warn"
                    : "ok",
            A = b.closest(".csu-ia-row") && b.closest(".csu-ia-row").querySelector(".csu-ia-badge");
          A &&
            ((A.className = "csu-ia-badge csu-ia-badge-" + _),
            (A.textContent =
              E.combined == null
                ? "No data"
                : Math.round(E.combined) +
                  "%" +
                  (E.combined < 40 ? " ⚠️" : E.combined >= 75 ? " ✓" : "")));
        });
      }));
    var c = y.querySelector("#csu-ia-max");
    c &&
      c.addEventListener("change", function () {
        var b = xe();
        ((b.iaMax = Math.max(1, parseInt(c.value) || 20)), M(_e, b), C());
      });
    var d = y.querySelector("#csu-assign-max");
    d &&
      d.addEventListener("change", function () {
        var b = xe();
        ((b.assignMax = Math.max(1, parseInt(d.value) || 10)), M(_e, b), C());
      });
    var m = y.querySelector("#csu-ia-sem");
    (m &&
      m.addEventListener("change", function () {
        ((u.sem = m.value), C());
      }),
      y.querySelectorAll("[data-cs-toggle]").forEach(function (b) {
        b.addEventListener("change", function () {
          var S = b.getAttribute("data-cs-toggle"),
            x = D(O, { added: [], removed: [], edits: {}, order: {} }),
            j = x.removed || [],
            T = j.indexOf(S);
          (b.checked ? T !== -1 && j.splice(T, 1) : T === -1 && j.push(S),
            (x.removed = j),
            M(O, x),
            C());
        });
      }));
    var v = y.querySelector("#csu-cs-restore");
    v &&
      v.addEventListener("click", function () {
        var b = v.getAttribute("data-sem"),
          S = G();
        if (S) {
          var x = {};
          (S.SUBJECTS || [])
            .filter(function (T) {
              return b === "All" || String(T.sem) === String(b);
            })
            .forEach(function (T) {
              x[T.id] = !0;
            });
          var j = D(O, { added: [], removed: [], edits: {}, order: {} });
          ((j.removed = (j.removed || []).filter(function (T) {
            return !x[T];
          })),
            M(O, j),
            C());
        }
      });
    var p = y.querySelector("#csu-cs-sem");
    p &&
      p.addEventListener("change", function () {
        ((u.sem = p.value), C());
      });
    var o = y.querySelector("#csu-cs-bulk-add");
    o &&
      o.addEventListener("click", function () {
        var b = o.getAttribute("data-sem"),
          S = y.querySelector("#csu-cs-bulk-text"),
          x = S ? S.value : "",
          j = G();
        if (j) {
          var T = {};
          (j.SUBJECTS || [])
            .filter(function (E) {
              return String(E.sem) === String(b);
            })
            .forEach(function (E) {
              T[E.name.trim().toLowerCase()] = !0;
            });
          var P = D(O, { added: [], removed: [], edits: {}, order: {} });
          (P.added || [])
            .filter(function (E) {
              return String(E.sem) === String(b);
            })
            .forEach(function (E) {
              T[E.name.trim().toLowerCase()] = !0;
            });
          var N = { core: "Core", lab: "Lab", elective: "Elective", project: "Project" },
            R = 0;
          (x
            .split(
              `
`
            )
            .map(function (E) {
              return E.trim();
            })
            .filter(Boolean)
            .forEach(function (E) {
              var _ = E.split("|").map(function (Z) {
                  return Z.trim();
                }),
                A = _[0];
              if (A && !T[A.toLowerCase()]) {
                var I = Math.max(1, Math.min(12, parseInt(_[1]) || 3)),
                  B = N[(_[2] || "core").toLowerCase()] || "Core",
                  Q =
                    "custom-" +
                    Date.now().toString(36) +
                    Math.random().toString(36).slice(2, 6) +
                    R;
                (P.added.push({ id: Q, name: A, credits: I, type: B, sem: b, pc: !1 }),
                  (T[A.toLowerCase()] = !0),
                  R++);
              }
            }),
            M(O, P),
            R === 0
              ? window.alert(
                  "Nothing new to add — all pasted subjects are already in this semester."
                )
              : C());
        }
      });
    var g = y.querySelector("#csu-export-full");
    g &&
      g.addEventListener("click", function () {
        var b = {
            exportedAt: new Date().toISOString(),
            progress: Y(),
            custom: D(O, {}),
            difficulty: U(),
            examDates: D(J, {}),
            revision: D(q, {}),
            completionTimestamps: re(),
            internalMarks: K(),
            iaData: he()
          },
          S = new Blob([JSON.stringify(b, null, 2)], { type: "application/json" }),
          x = URL.createObjectURL(S),
          j = document.createElement("a");
        ((j.href = x),
          (j.download = "cse-syllabus-backup-" + new Date().toISOString().slice(0, 10) + ".json"),
          document.body.appendChild(j),
          j.click(),
          document.body.removeChild(j),
          setTimeout(function () {
            URL.revokeObjectURL(x);
          }, 1e3));
      });
    var l = y.querySelector("#csu-import-full"),
      w = y.querySelector("#csu-import-file");
    l &&
      w &&
      (l.addEventListener("click", function () {
        w.click();
      }),
      w.addEventListener("change", function () {
        var b = w.files && w.files[0];
        if (b) {
          var S = new FileReader();
          ((S.onload = function () {
            try {
              var x = JSON.parse(S.result);
              if (!x || typeof x != "object") {
                window.alert("Invalid backup file.");
                return;
              }
              if (!window.confirm("Replace current Syllabus+ data with this backup?")) return;
              (x.progress && M(ie, x.progress),
                x.custom && M(O, x.custom),
                x.difficulty && M(oe, x.difficulty),
                x.examDates && M(J, x.examDates),
                x.revision && M(q, x.revision),
                x.completionTimestamps && M(be, x.completionTimestamps),
                x.internalMarks && M(ce, x.internalMarks),
                x.iaData && M(le, x.iaData),
                C(),
                window.alert("Import complete."));
            } catch {
              window.alert("Could not parse backup file.");
            }
          }),
            S.readAsText(b),
            (w.value = ""));
        }
      }));
    var L = y.querySelector("#csu-export-bundle");
    L &&
      L.addEventListener("click", function () {
        var b = {
            kind: "arise-exam-bundle-v1",
            exportedAt: new Date().toISOString(),
            syllabus: {
              progress: Y(),
              custom: D(O, {}),
              difficulty: U(),
              examDates: D(J, {}),
              revision: D(q, {}),
              completionTimestamps: re(),
              internalMarks: K(),
              iaData: he(),
              gateMode: D(V, !1)
            },
            cgpa: D(Ve, null),
            attendance: D(Re, null)
          },
          S = new Blob([JSON.stringify(b, null, 2)], { type: "application/json" }),
          x = URL.createObjectURL(S),
          j = document.createElement("a");
        ((j.href = x),
          (j.download = "exam-prep-backup-" + new Date().toISOString().slice(0, 10) + ".json"),
          document.body.appendChild(j),
          j.click(),
          document.body.removeChild(j),
          setTimeout(function () {
            URL.revokeObjectURL(x);
          }, 1e3));
      });
    var f = y.querySelector("#csu-import-bundle"),
      k = y.querySelector("#csu-import-bundle-file");
    f &&
      k &&
      (f.addEventListener("click", function () {
        k.click();
      }),
      k.addEventListener("change", function () {
        var b = k.files && k.files[0];
        if (b) {
          var S = new FileReader();
          ((S.onload = function () {
            try {
              var x = JSON.parse(S.result);
              if (!x || typeof x != "object" || !x.syllabus) {
                window.alert("Invalid Exam Bundle file.");
                return;
              }
              var j = [
                "Syllabus+ progress, custom subjects, difficulty, exam dates, revision & IA marks"
              ];
              if (
                (x.cgpa && j.push("CGPA Tracker semesters & grades"),
                x.attendance && j.push("Attendance Tracker records"),
                !window.confirm("This will REPLACE: " + j.join("; ") + ". Continue?"))
              )
                return;
              var T = x.syllabus;
              (T.progress && M(ie, T.progress),
                T.custom && M(O, T.custom),
                T.difficulty && M(oe, T.difficulty),
                T.examDates && M(J, T.examDates),
                T.revision && M(q, T.revision),
                T.completionTimestamps && M(be, T.completionTimestamps),
                T.internalMarks && M(ce, T.internalMarks),
                T.iaData && M(le, T.iaData),
                typeof T.gateMode == "boolean" && M(V, T.gateMode),
                x.cgpa && typeof x.cgpa == "object" && M(Ve, x.cgpa),
                x.attendance && typeof x.attendance == "object" && M(Re, x.attendance),
                C(),
                window.alert(
                  "Exam bundle import complete. Re-open the CGPA Tracker and Attendance Tracker tabs to see their restored data."
                ));
            } catch {
              window.alert("Could not parse Exam Bundle file.");
            }
          }),
            S.readAsText(b),
            (k.value = ""));
        }
      }));
  }
  function Qe() {
    if (
      (y && !y.isConnected && ((y.innerHTML = ""), (y = null)), !document.getElementById(Xe) && G())
    ) {
      var e = document.getElementById("sem-1");
      e &&
        (xr(),
        xt(),
        (y = document.createElement("div")),
        (y.id = Xe),
        e.parentNode.insertBefore(y, e),
        C());
    }
  }
  function br() {
    if ((Qe(), window.__ARISE_MUTATION_BUS__)) window.__ARISE_MUTATION_BUS__.subscribe(Qe);
    else {
      var e = new MutationObserver(Qe);
      e.observe(document.body, { childList: !0, subtree: !0 });
    }
    (window.__ARISE_STORAGE_WATCH_BUS__ &&
      [ie, q, O, oe, J, ce, Pe, Ie, le].forEach(function (t) {
        window.__ARISE_STORAGE_WATCH_BUS__.watch(t, function () {
          y && document.body.contains(y) && C();
        });
      }),
      window.addEventListener("storage", function () {
        y && document.body.contains(y) && C();
      }));
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", br) : br();
})();
