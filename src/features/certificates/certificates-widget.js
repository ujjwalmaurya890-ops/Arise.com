(function () {
  "use strict";
  if (window.__ARISE_CERTIFICATES__) return;
  window.__ARISE_CERTIFICATES__ = !0;
  function U(t, e, r) {
    var a = window.__ariseAI;
    return a && a.ask
      ? a.ask(t, e, { maxTokens: r }).then(function (i) {
          return { content: [{ text: i }] };
        })
      : Promise.reject(new Error("AI is unavailable (src/ai-connect-shared.js did not load)."));
  }
  var bt = null;
  function f() {
    return bt || (bt = window.AriseCertificatesStorage);
  }
  var m = null,
    h = { editing: null, form: !1, previewUrl: null, suggested: null, pdfScanStatus: "" },
    S = null,
    A = { active: !1, pct: 0, error: "" },
    w = {},
    I = !1,
    x = {},
    z = { open: !1, groups: [] },
    O = {},
    D = "__custom__",
    g = {
      open: !1,
      file: null,
      title: "",
      category: "Certification",
      customCategory: "",
      issuer: "",
      issueDate: "",
      pdfScanStatus: "",
      lastAdded: null
    },
    C = { active: !1, pct: 0, error: "" },
    ht = "arise-cert-goals-v1";
  function J() {
    var t = H(ht, {});
    return t && typeof t == "object" ? t : {};
  }
  function xt(t) {
    try {
      localStorage.setItem(ht, JSON.stringify(t));
    } catch {}
  }
  var b = { open: !1, text: "", status: "idle", previewing: null, error: "" },
    B = { open: !1 },
    T = !1,
    R = null,
    k = { certId: null, status: "idle", questions: [], error: "" },
    y = { open: !1, ids: [], status: "idle", role: "", result: "", error: "" },
    M = { status: "idle", suggested: null, isNew: !1, reason: "" },
    F = { status: "idle", suggested: null, isNew: !1, reason: "" },
    Z = null;
  function tt() {
    return (
      Z === null &&
        window.AriseWidgetNav &&
        window.AriseWidgetNav.create &&
        (Z = window.AriseWidgetNav.create({
          storageKey: "arise-widget-nav-certificates",
          sections: [
            { id: "certificates", label: "Certificates", icon: "🎓" },
            { id: "insights", label: "Insights", icon: "🧭" },
            { id: "career", label: "Career Tools", icon: "🚀" }
          ]
        })),
      Z
    );
  }
  function re() {
    var t = tt();
    return t ? t.navHtml() : "";
  }
  function et(t, e) {
    var r = tt();
    return r ? r.panelWrap(t, e) : e;
  }
  function ae() {
    var t = tt();
    t && t.wire(m);
  }
  function H(t, e) {
    try {
      var r = localStorage.getItem(t);
      if (r == null) return e;
      var a = JSON.parse(r);
      return a ?? e;
    } catch {
      return e;
    }
  }
  var wt = [
    "Coursera",
    "Udemy",
    "edX",
    "AWS",
    "Amazon",
    "Google",
    "Microsoft",
    "IBM",
    "Meta",
    "NPTEL",
    "HackerRank",
    "LeetCode",
    "Codeforces",
    "CodeChef",
    "freeCodeCamp",
    "Cisco",
    "Oracle",
    "Udacity",
    "LinkedIn",
    "Simplilearn",
    "GeeksforGeeks",
    "Infosys",
    "TCS",
    "Great Learning"
  ];
  function rt(t) {
    return String(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  function kt(t) {
    var e = String(t || "").replace(/\.[a-z0-9]+$/i, ""),
      r = e
        .replace(/[_\-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    if (!r) return null;
    var a = "";
    wt.forEach(function (n) {
      a || (new RegExp("\\b" + rt(n) + "\\b", "i").test(r) && (a = n));
    });
    var i = a
      ? r
          .replace(new RegExp("\\b" + rt(a) + "\\b", "i"), "")
          .replace(/\s+/g, " ")
          .trim()
      : r;
    return (
      (i = (i || r).replace(/\b\w/g, function (n) {
        return n.toUpperCase();
      })),
      { title: i, issuer: a }
    );
  }
  function at() {
    return typeof window.DecompressionStream == "function";
  }
  function St(t) {
    for (var e = 32768, r = "", a = 0; a < t.length; a += e)
      r += String.fromCharCode.apply(null, t.subarray(a, Math.min(a + e, t.length)));
    return r;
  }
  function ie(t) {
    try {
      var e = new Blob([t]).stream().pipeThrough(new DecompressionStream("deflate"));
      return new Response(e)
        .arrayBuffer()
        .then(function (r) {
          var a = new Uint8Array(r);
          return (a.length > 5e5 && (a = a.subarray(0, 5e5)), St(a));
        })
        .catch(function () {
          return "";
        });
    } catch {
      return Promise.resolve("");
    }
  }
  function ne(t) {
    return t.replace(/\\(\d{1,3}|.)/g, function (e, r) {
      return /^\d+$/.test(r)
        ? String.fromCharCode(parseInt(r, 8))
        : r === "n"
          ? `
`
          : r === "r"
            ? "\r"
            : r === "t"
              ? "	"
              : r;
    });
  }
  function oe(t) {
    for (var e = [], r = /\(((?:[^()\\]|\\.)*)\)/g, a, i = 0; (a = r.exec(t)) && i++ < 4e3;) {
      var n = ne(a[1]).trim();
      n && e.push(n);
    }
    return e;
  }
  var Et = {
    jan: 0,
    feb: 1,
    mar: 2,
    apr: 3,
    may: 4,
    jun: 5,
    jul: 6,
    aug: 7,
    sep: 8,
    oct: 9,
    nov: 10,
    dec: 11
  };
  function ce(t) {
    var e = t.match(
      /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})\b/i
    );
    if (e) {
      var r = new Date(
        Date.UTC(parseInt(e[3], 10), Et[e[1].toLowerCase().slice(0, 3)], parseInt(e[2], 10))
      );
      if (!isNaN(r.getTime())) return r.toISOString().slice(0, 10);
    }
    if (
      ((e = t.match(
        /\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s+(\d{4})\b/i
      )),
      e)
    ) {
      var a = new Date(
        Date.UTC(parseInt(e[3], 10), Et[e[2].toLowerCase().slice(0, 3)], parseInt(e[1], 10))
      );
      if (!isNaN(a.getTime())) return a.toISOString().slice(0, 10);
    }
    if (((e = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/)), e)) {
      var i = new Date(Date.UTC(parseInt(e[1], 10), parseInt(e[2], 10) - 1, parseInt(e[3], 10)));
      if (!isNaN(i.getTime())) return i.toISOString().slice(0, 10);
    }
    return "";
  }
  function Ct(t) {
    return !at() || !t || t.type !== "application/pdf" || t.size > 8 * 1024 * 1024
      ? Promise.resolve(null)
      : t
          .arrayBuffer()
          .then(function (e) {
            for (
              var r = new Uint8Array(e),
                a = St(r),
                i = /(<<[^>]*?\/Filter\s*[^>]*?FlateDecode[^>]*?>>)\s*stream\r?\n/g,
                n = [],
                o,
                l = 0;
              (o = i.exec(a)) && l < 6;
            ) {
              var d = o.index + o[0].length,
                c = a.indexOf("endstream", d);
              if (c === -1) break;
              (n.push(r.subarray(d, c)), l++);
            }
            return n.length
              ? Promise.all(n.map(ie)).then(function (p) {
                  var v = oe(p.join(" ")).join(" ").slice(0, 6e3);
                  if (!v) return null;
                  var E = "";
                  wt.forEach(function ($) {
                    !E && new RegExp("\\b" + rt($) + "\\b", "i").test(v) && (E = $);
                  });
                  var q = ce(v);
                  return E || q ? { issuer: E, issueDate: q } : null;
                })
              : null;
          })
          .catch(function () {
            return null;
          });
  }
  function se(t, e, r, a) {
    var i = a.join(", "),
      n = (r || []).filter(Boolean).join(", "),
      o = [
        "You are a certificate categorization assistant for a student career dashboard.",
        "Given a certificate title, issuer, and optional tags, pick the BEST category.",
        "",
        "Known categories: " + i,
        "",
        "Rules:",
        "1. ALWAYS prefer an existing category if it fits even loosely.",
        "2. Only suggest a NEW category if NONE of the existing ones makes sense.",
        "3. A new category must be concise (1-3 words, title-case), not overlap with existing ones.",
        "4. Respond ONLY with a single JSON object, no markdown, no explanation outside JSON.",
        '5. JSON shape: {"category": "<name>", "isNew": <bool>, "reason": "<one sentence>"}'
      ].join(`
`),
      l = [
        "Title: " + (t || "(untitled)"),
        "Issuer: " + (e || "(unknown)"),
        "Tags: " + (n || "(none)")
      ].join(`
`);
    return U(o, l, 200).then(function (d) {
      var c = (d.content && d.content[0] && d.content[0].text) || "",
        p = c.replace(/```[a-z]*\n?/gi, "").trim(),
        v = JSON.parse(p);
      if (!v.category) throw new Error("No category in response");
      return {
        category: String(v.category).trim(),
        isNew: !!v.isNew,
        reason: String(v.reason || "").trim()
      };
    });
  }
  function qt(t) {
    var e = t ? "crt-quickadd-modal" : "crt-form-modal",
      r = document.getElementById(e);
    if (r) {
      var a = r.querySelector('[name="title"]'),
        i = r.querySelector('[name="issuer"]'),
        n = r.querySelector('[name="tags"]'),
        o = a ? a.value.trim() : "",
        l = i ? i.value.trim() : "",
        d = n
          ? n.value
              .split(",")
              .map(function (p) {
                return p.trim();
              })
              .filter(Boolean)
          : [];
      if (!o && !l) {
        _(t, "idle", null, !1, "");
        return;
      }
      var c = f().getAllCategories();
      (_(t, "thinking", null, !1, ""),
        se(o, l, d, c)
          .then(function (p) {
            (_(t, "done", p.category, p.isNew, p.reason), p.isNew || At(t, p.category));
          })
          .catch(function (p) {
            _(t, "error", null, !1, "AI categorization failed — pick manually.");
          }));
    }
  }
  function _(t, e, r, a, i) {
    var n = t ? F : M;
    ((n.status = e), (n.suggested = r), (n.isNew = a), (n.reason = i), le(t));
  }
  function le(t) {
    var e = t ? "crt-qa-ai-cat-banner" : "crt-ai-cat-banner",
      r = document.getElementById(e);
    r && ((r.innerHTML = it(t ? F : M, t)), nt(t));
  }
  function it(t, e) {
    return t.status === "idle"
      ? ""
      : t.status === "thinking"
        ? '<div class="crt-ai-cat-banner crt-ai-cat-thinking" role="status" aria-live="polite"><span class="crt-ai-cat-spinner" aria-hidden="true"></span><span>🤖 AI is categorizing your certificate…</span></div>'
        : t.status === "error"
          ? '<div class="crt-ai-cat-banner crt-ai-cat-error" role="alert"><span>⚠️ ' +
            s(t.reason || "AI categorization failed.") +
            "</span></div>"
          : t.status === "done"
            ? t.isNew
              ? '<div class="crt-ai-cat-banner crt-ai-cat-new"><div class="crt-ai-cat-new-header"><span>🤖 AI suggests a <strong>new category</strong>: <span class="crt-ai-cat-pill">' +
                s(t.suggested) +
                '</span></span></div><div class="crt-ai-cat-reason">' +
                s(t.reason) +
                '</div><div class="crt-ai-cat-actions"><button type="button" class="crt-btn crt-btn-primary crt-ai-cat-accept" data-qa="' +
                e +
                '" data-cat="' +
                s(t.suggested) +
                '">✅ Create & use "' +
                s(t.suggested) +
                '"</button><button type="button" class="crt-btn crt-ai-cat-dismiss" data-qa="' +
                e +
                '">Keep current</button></div></div>'
              : '<div class="crt-ai-cat-banner crt-ai-cat-applied"><span>🤖 AI picked <span class="crt-ai-cat-pill">' +
                s(t.suggested) +
                "</span> — " +
                s(t.reason) +
                '</span><button type="button" class="crt-btn crt-ai-cat-dismiss crt-ai-cat-dismiss-sm" data-qa="' +
                e +
                '">✕</button></div>'
            : "";
  }
  function nt(t) {
    var e = t ? "crt-qa-ai-cat-banner" : "crt-ai-cat-banner",
      r = document.getElementById(e);
    if (r) {
      var a = r.querySelector(".crt-ai-cat-accept");
      a &&
        a.addEventListener("click", function () {
          var n = a.getAttribute("data-cat"),
            o = a.getAttribute("data-qa") === "true";
          (f().addCustomCategory(n),
            At(o, n, !0),
            _(o, "done", n, !1, 'New category "' + n + '" created and applied.'));
        });
      var i = r.querySelector(".crt-ai-cat-dismiss");
      i &&
        i.addEventListener("click", function () {
          var n = i.getAttribute("data-qa") === "true";
          _(n, "idle", null, !1, "");
        });
    }
  }
  function At(t, e, r) {
    var a = t ? "crt-quickadd-modal" : "crt-form-modal",
      i = document.getElementById(a);
    if (i) {
      var n = t ? "quick-category-select" : "category-select",
        o = i.querySelector('[data-role="' + n + '"]');
      if (o) {
        if (r) o.innerHTML = gt(e);
        else {
          var l = !1;
          if (
            (Array.prototype.forEach.call(o.options, function (v) {
              v.value.toLowerCase() === e.toLowerCase() && ((o.value = v.value), (l = !0));
            }),
            !l)
          ) {
            var d = document.createElement("option");
            ((d.value = e), (d.textContent = e));
            var c = o.querySelector('[value="' + D + '"]');
            (c ? o.insertBefore(d, c) : o.appendChild(d), (o.value = e));
          }
        }
        var p = i.querySelector(
          '[data-role="' + (t ? "quick-custom-category-field" : "custom-category-field") + '"]'
        );
        p && (p.style.display = "none");
      }
    }
  }
  function It(t) {
    return (
      '<button type="button" class="crt-btn crt-ai-cat-btn" data-qa="' +
      t +
      '" title="Ask AI to pick the best category for this certificate">🤖 Auto-categorize</button>'
    );
  }
  function s(t) {
    return String(t ?? "").replace(/[&<>"']/g, function (e) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[e];
    });
  }
  function j(t) {
    if (!t) return "";
    try {
      var e = new Date(t);
      return isNaN(e.getTime())
        ? ""
        : e.toLocaleDateString(void 0, { year: "numeric", month: "short", day: "numeric" });
    } catch {
      return "";
    }
  }
  function ot(t) {
    if (!t) return null;
    var e = new Date(t);
    return isNaN(e.getTime()) ? null : Math.ceil((e.getTime() - Date.now()) / 864e5);
  }
  function de() {
    if (
      !document.getElementById("crt-inline-styles") &&
      !document.querySelector('link[href*="certificates.css"]')
    ) {
      var t = document.createElement("link");
      ((t.id = "crt-inline-styles"),
        (t.rel = "stylesheet"),
        (t.href = "./styles/features/certificates/certificates.css"),
        document.head.appendChild(t));
    }
  }
  function ue() {
    if (!document.getElementById("crt-extra-styles")) {
      var t = document.createElement("style");
      ((t.id = "crt-extra-styles"),
        (t.textContent = [
          ".crt-ai-cat-btn{font-size:.72rem;padding:.38rem .65rem;display:flex;align-items:center;gap:.3rem;border-color:color-mix(in srgb,var(--primary) 55%,transparent);color:var(--primary)}",
          ".crt-ai-cat-btn:hover{background:color-mix(in srgb,var(--primary) 12%,transparent)}",
          ".crt-ai-cat-banner{font-size:.75rem;border-radius:10px;padding:.5rem .75rem;margin-top:.5rem;display:flex;align-items:flex-start;gap:.5rem;flex-wrap:wrap}",
          ".crt-ai-cat-thinking{background:color-mix(in srgb,var(--primary) 8%,transparent);border:1px solid color-mix(in srgb,var(--primary) 30%,transparent);color:var(--text-secondary)}",
          ".crt-ai-cat-error{background:color-mix(in srgb,var(--danger,var(--danger)) 10%,transparent);border:1px solid color-mix(in srgb,var(--danger,var(--danger)) 35%,transparent);color:var(--danger,var(--danger))}",
          ".crt-ai-cat-applied{background:color-mix(in srgb,var(--success,var(--success)) 8%,transparent);border:1px solid color-mix(in srgb,var(--success,var(--success)) 30%,transparent);color:var(--text-secondary);align-items:center;justify-content:space-between}",
          ".crt-ai-cat-new{background:color-mix(in srgb,var(--warning,var(--warning)) 8%,transparent);border:1px solid color-mix(in srgb,var(--warning,var(--warning)) 40%,transparent);flex-direction:column;gap:.4rem}",
          ".crt-ai-cat-new-header{display:flex;align-items:center;gap:.4rem;flex-wrap:wrap}",
          ".crt-ai-cat-reason{font-size:.68rem;color:var(--text-tertiary);line-height:1.4}",
          ".crt-ai-cat-actions{display:flex;gap:.4rem;flex-wrap:wrap;margin-top:.1rem}",
          ".crt-ai-cat-pill{background:color-mix(in srgb,var(--primary) 18%,transparent);color:var(--primary);border-radius:999px;padding:.1rem .5rem;font-weight:700}",
          ".crt-ai-cat-dismiss-sm{padding:.28rem .5rem;font-size:.68rem;margin-left:auto}",
          "@keyframes crt-spin{to{transform:rotate(360deg)}}",
          ".crt-ai-cat-spinner,.crt-spinner{display:inline-block;width:12px;height:12px;border:2px solid color-mix(in srgb,var(--primary) 30%,transparent);border-top-color:var(--primary);border-radius:50%;animation:crt-spin .7s linear infinite;flex-shrink:0}",
          ".crt-analyze-btn{font-size:.7rem;padding:.28rem .5rem;border-color:color-mix(in srgb,var(--primary) 50%,transparent);color:var(--primary)}",
          ".crt-analyze-btn:hover{background:color-mix(in srgb,var(--primary) 10%,transparent)}",
          ".crt-analysis-panel{margin-top:.55rem;border:1px solid color-mix(in srgb,var(--primary) 28%,transparent);border-radius:12px;padding:.65rem .75rem;background:color-mix(in srgb,var(--primary) 5%,transparent);font-size:.74rem;display:flex;flex-direction:column;gap:.48rem}",
          ".crt-analysis-score-row{display:flex;align-items:center;gap:.5rem}",
          ".crt-analysis-score-bar{flex:1;height:7px;border-radius:999px;background:var(--surface-muted,rgba(148,163,184,.12));overflow:hidden}",
          ".crt-analysis-score-fill{height:100%;border-radius:999px;transition:width .4s ease}",
          ".crt-analysis-score-num{font-weight:700;font-size:.88rem;min-width:2.4rem;text-align:right}",
          ".crt-analysis-label{font-size:.65rem;text-transform:uppercase;letter-spacing:.05em;color:var(--text-tertiary);font-weight:700;margin-bottom:.15rem}",
          ".crt-analysis-blurb{color:var(--text-secondary);line-height:1.45;font-style:italic}",
          ".crt-analysis-missing{color:var(--warning,var(--warning))}",
          ".crt-analysis-tags{display:flex;flex-wrap:wrap;gap:.25rem;margin-top:.15rem}",
          ".crt-analysis-tag-pill{background:color-mix(in srgb,var(--success,var(--success)) 14%,transparent);color:var(--success,var(--success));border-radius:999px;padding:.1rem .45rem;font-size:.65rem;cursor:pointer;border:none}",
          ".crt-analysis-tag-pill:hover{opacity:.75}",
          ".crt-analysis-advice{color:var(--text-secondary);line-height:1.4}",
          ".crt-analysis-thinking{display:flex;align-items:center;gap:.5rem;color:var(--text-tertiary);font-size:.74rem}",
          ".crt-analysis-error{color:var(--danger,var(--danger));font-size:.72rem}",
          ".crt-bulk-bar{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;background:color-mix(in srgb,var(--primary) 7%,transparent);border:1px solid color-mix(in srgb,var(--primary) 28%,transparent);border-radius:12px;padding:.5rem .75rem;font-size:.78rem;margin-bottom:.5rem}",
          ".crt-bulk-bar strong{color:var(--primary);min-width:5.5rem}",
          ".crt-tile-checkbox{position:absolute;top:.6rem;left:.6rem;width:16px;height:16px;cursor:pointer;accent-color:var(--primary)}",
          '.crt-tile[data-bulk-mode="true"]{padding-left:2.1rem}',
          '.crt-tile[data-selected="true"]{border-color:var(--primary)!important;background:color-mix(in srgb,var(--primary) 7%,transparent)!important}',
          ".crt-pin-btn{background:transparent;border:none;cursor:pointer;font-size:.88rem;padding:.1rem .2rem;line-height:1;color:var(--text-tertiary);transition:transform .15s}",
          ".crt-pin-btn:hover{transform:scale(1.22)}",
          '.crt-pin-btn[data-pinned="true"]{color:var(--warning)}',
          '.crt-tile[data-pinned="true"]{border-color:color-mix(in srgb,var(--warning) 42%,transparent)!important}',
          ".crt-verify-bar{display:flex;align-items:center;gap:.35rem;flex-wrap:wrap;margin:.1rem 0 .05rem}",
          ".crt-verify-badge{font-size:.63rem;border-radius:999px;padding:.1rem .48rem;font-weight:700;white-space:nowrap}",
          ".crt-verify-badge.unverified{background:color-mix(in srgb,var(--text-tertiary) 14%,transparent);color:var(--text-tertiary)}",
          ".crt-verify-badge.pending{background:color-mix(in srgb,var(--warning) 14%,transparent);color:var(--warning)}",
          ".crt-verify-badge.verified{background:color-mix(in srgb,var(--success,var(--success)) 14%,transparent);color:var(--success,var(--success))}",
          ".crt-verify-badge.invalid{background:color-mix(in srgb,var(--danger,var(--danger)) 14%,transparent);color:var(--danger,var(--danger))}",
          ".crt-verify-btn{font-size:.63rem;padding:.14rem .42rem;border-color:color-mix(in srgb,var(--primary) 42%,transparent);color:var(--primary)}",
          ".crt-verify-btn:hover{background:color-mix(in srgb,var(--primary) 9%,transparent)}",
          ".crt-verify-result{font-size:.65rem;color:var(--text-tertiary);line-height:1.3;max-width:220px}",
          ".crt-portfolio-toggle{font-size:.63rem;padding:.14rem .42rem;border-radius:999px;border:1px solid var(--border);cursor:pointer;background:transparent;color:var(--text-tertiary)}",
          '.crt-portfolio-toggle[data-in="true"]{border-color:color-mix(in srgb,var(--primary) 42%,transparent);color:var(--primary);background:color-mix(in srgb,var(--primary) 7%,transparent)}',
          ".crt-dupe-group{border:1px solid color-mix(in srgb,var(--warning,var(--warning)) 38%,transparent);border-radius:12px;padding:.65rem .75rem;margin-bottom:.75rem;background:color-mix(in srgb,var(--warning,var(--warning)) 4%,transparent)}",
          ".crt-dupe-reason{font-size:.63rem;text-transform:uppercase;letter-spacing:.05em;color:var(--warning,var(--warning));font-weight:700;margin-bottom:.48rem}",
          ".crt-dupe-row{display:flex;align-items:center;gap:.45rem;background:var(--surface,rgba(15,23,42,.5));border-radius:9px;padding:.42rem .58rem;font-size:.74rem;margin-bottom:.28rem}",
          ".crt-dupe-row:last-child{margin-bottom:0}",
          ".crt-dupe-title{flex:1;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
          ".crt-dupe-meta{font-size:.67rem;color:var(--text-tertiary);white-space:nowrap}",
          ".crt-goal-list{display:flex;flex-direction:column;gap:.5rem}",
          ".crt-goal-row{display:grid;grid-template-columns:1fr auto auto auto;align-items:center;gap:.5rem;background:var(--surface-muted,rgba(148,163,184,.06));border:1px solid var(--border,rgba(148,163,184,.15));border-radius:10px;padding:.45rem .65rem;font-size:.76rem}",
          ".crt-goal-meta{display:flex;flex-direction:column;gap:.1rem;min-width:0}",
          ".crt-goal-cat{font-weight:700;color:var(--text-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
          ".crt-goal-bar{width:90px;height:7px;border-radius:999px;background:var(--surface-muted,rgba(148,163,184,.12));overflow:hidden}",
          ".crt-goal-fill{height:100%;border-radius:999px;transition:width .4s ease}",
          ".crt-goal-pct{font-size:.72rem;font-weight:700;white-space:nowrap;min-width:3rem;text-align:right}",
          ".crt-goal-set-btn{font-size:.63rem;padding:.14rem .42rem}",
          ".crt-si-row{display:flex;align-items:flex-start;gap:.55rem;padding:.45rem .55rem;border:1px solid var(--border);border-radius:9px;margin-bottom:.35rem;cursor:pointer;font-size:.76rem}",
          ".crt-si-row:hover{background:var(--surface-hover,rgba(148,163,184,.08))}",
          ".crt-si-info{flex:1;min-width:0}",
          ".crt-si-row input[type=checkbox]{accent-color:var(--primary);flex-shrink:0;margin-top:.15rem}",
          ".crt-health-avg-row{display:flex;align-items:center;gap:.5rem;margin-bottom:.4rem}",
          ".crt-notes-section{margin-top:.3rem;border-top:1px solid var(--border,rgba(148,163,184,.1));padding-top:.4rem}",
          ".crt-notes-editor{display:flex;flex-direction:column;gap:.25rem}",
          ".crt-notes-textarea{background:var(--surface);color:var(--text-primary);border:1px solid var(--border);border-radius:9px;padding:.5rem .65rem;font:inherit;font-size:.76rem;min-height:80px;resize:vertical;width:100%;box-sizing:border-box}",
          ".crt-notes-display{font-size:.74rem;line-height:1.5}",
          ".crt-notes-body{color:var(--text-secondary);background:var(--surface-muted,rgba(148,163,184,.06));border-radius:7px;padding:.4rem .55rem;white-space:pre-wrap;word-break:break-word}",
          ".crt-iq-item{border:1px solid var(--border,rgba(148,163,184,.15));border-radius:11px;padding:.65rem .8rem;margin-bottom:.6rem}",
          ".crt-iq-item:last-child{margin-bottom:0}",
          ".crt-iq-q{font-weight:700;font-size:.82rem;margin-bottom:.4rem;display:flex;gap:.5rem;align-items:flex-start}",
          ".crt-iq-num{background:color-mix(in srgb,var(--primary) 18%,transparent);color:var(--primary);border-radius:999px;padding:.08rem .45rem;font-size:.68rem;font-weight:800;flex-shrink:0;margin-top:.05rem}",
          ".crt-iq-a{font-size:.78rem;color:var(--text-secondary);line-height:1.5}",
          ".crt-compare-result{font-size:.8rem;line-height:1.55;color:var(--text-secondary);background:var(--surface-muted,rgba(148,163,184,.06));border-radius:10px;padding:.7rem .85rem;white-space:pre-wrap;word-break:break-word;max-height:340px;overflow-y:auto}"
        ].join("")),
        document.head.appendChild(t));
    }
  }
  function Dr() {
    if (!document.getElementById("crt-ai-cat-styles")) {
      var t = document.createElement("style");
      ((t.id = "crt-ai-cat-styles"),
        (t.textContent = [
          ".crt-ai-cat-row{display:flex;align-items:center;gap:.45rem;margin-top:.3rem;flex-wrap:wrap}",
          ".crt-ai-cat-btn{font-size:.72rem;padding:.38rem .65rem;display:flex;align-items:center;gap:.3rem;border-color:color-mix(in srgb,var(--primary) 55%,transparent);color:var(--primary)}",
          ".crt-ai-cat-btn:hover{background:color-mix(in srgb,var(--primary) 12%,transparent)}",
          ".crt-ai-cat-banner{font-size:.75rem;border-radius:10px;padding:.5rem .75rem;margin-top:.5rem;display:flex;align-items:flex-start;gap:.5rem;flex-wrap:wrap}",
          ".crt-ai-cat-thinking{background:color-mix(in srgb,var(--primary) 8%,transparent);border:1px solid color-mix(in srgb,var(--primary) 30%,transparent);color:var(--text-secondary)}",
          ".crt-ai-cat-error{background:color-mix(in srgb,var(--danger,var(--danger)) 10%,transparent);border:1px solid color-mix(in srgb,var(--danger,var(--danger)) 35%,transparent);color:var(--danger,var(--danger))}",
          ".crt-ai-cat-applied{background:color-mix(in srgb,var(--success,var(--success)) 8%,transparent);border:1px solid color-mix(in srgb,var(--success,var(--success)) 30%,transparent);color:var(--text-secondary);align-items:center;justify-content:space-between}",
          ".crt-ai-cat-new{background:color-mix(in srgb,var(--warning,var(--warning)) 8%,transparent);border:1px solid color-mix(in srgb,var(--warning,var(--warning)) 40%,transparent);flex-direction:column;gap:.4rem}",
          ".crt-ai-cat-new-header{display:flex;align-items:center;gap:.4rem;flex-wrap:wrap}",
          ".crt-ai-cat-reason{font-size:.68rem;color:var(--text-tertiary);line-height:1.4}",
          ".crt-ai-cat-actions{display:flex;gap:.4rem;flex-wrap:wrap;margin-top:.1rem}",
          ".crt-ai-cat-pill{background:color-mix(in srgb,var(--primary) 18%,transparent);color:var(--primary);border-radius:999px;padding:.1rem .5rem;font-weight:700}",
          ".crt-ai-cat-dismiss-sm{padding:.28rem .5rem;font-size:.68rem;margin-left:auto}",
          "@keyframes crt-spin{to{transform:rotate(360deg)}}",
          ".crt-ai-cat-spinner{display:inline-block;width:12px;height:12px;border:2px solid color-mix(in srgb,var(--primary) 30%,transparent);border-top-color:var(--primary);border-radius:50%;animation:crt-spin .7s linear infinite;flex-shrink:0}"
        ].join("")),
        document.head.appendChild(t));
    }
  }
  function pe(t) {
    if (!(w[t] && w[t].status === "thinking")) {
      var e = f().getById(t);
      if (e) {
        ((w[t] = { status: "thinking", result: null, error: null }), ct(t));
        var r = [
          "You are a career coach evaluating a CS student certificate entry.",
          "Respond ONLY with a JSON object (no markdown). Shape:",
          '{"score":<int 0-100>,"missing":[<empty field names that hurt the entry>],"suggestedTags":[<2-5 lowercase skill slugs not already present>],"resumeBlurb":"<1-2 sentence ready-to-paste bullet>","advice":"<one actionable sentence>"}',
          "Score heuristic: +20 issuer present, +15 issueDate, +15 credentialUrl, +15 credentialId, +10 description, +10 tags, +15 verified."
        ].join(`
`);
        U(
          r,
          JSON.stringify({
            title: e.title,
            issuer: e.issuer,
            category: e.category,
            issueDate: e.issueDate,
            expiryDate: e.expiryDate,
            credentialId: e.credentialId,
            credentialUrl: e.credentialUrl,
            description: e.description,
            tags: e.tags,
            verificationStatus: e.verificationStatus,
            renewalEffort: e.renewalEffort
          }),
          500
        )
          .then(function (a) {
            var i = (a.content && a.content[0] && a.content[0].text) || "",
              n = JSON.parse(i.replace(/```[a-z]*\n?/gi, "").trim());
            if (typeof n.score != "number") throw new Error("bad response");
            ((w[t] = { status: "done", result: n, error: null }), ct(t));
          })
          .catch(function (a) {
            ((w[t] = { status: "error", result: null, error: String((a && a.message) || a) }),
              ct(t));
          });
      }
    }
  }
  function ct(t) {
    var e = document.getElementById("crt-analysis-" + t);
    e && ((e.innerHTML = Lt(t)), st(t));
  }
  function Lt(t) {
    var e = w[t];
    if (!e || e.status === "idle") return "";
    if (e.status === "thinking")
      return '<div class="crt-analysis-thinking" role="status" aria-live="polite"><span class="crt-spinner" aria-hidden="true"></span>🤖 Analyzing…</div>';
    if (e.status === "error")
      return '<div class="crt-analysis-error" role="alert">⚠️ Analysis failed — try again.</div>';
    var r = e.result,
      a =
        r.score >= 75
          ? "var(--success,var(--success))"
          : r.score >= 45
            ? "var(--warning)"
            : "var(--danger,var(--danger))";
    return (
      '<div class="crt-analysis-score-row"><span class="crt-analysis-label" style="margin:0">Strength</span><div class="crt-analysis-score-bar"><div class="crt-analysis-score-fill" style="width:' +
      r.score +
      "%;background:" +
      a +
      '"></div></div><span class="crt-analysis-score-num" style="color:' +
      a +
      '">' +
      r.score +
      "</span></div>" +
      (r.missing && r.missing.length
        ? '<div><div class="crt-analysis-label">Missing fields</div><div class="crt-analysis-missing">⚠ ' +
          r.missing.map(s).join(", ") +
          "</div></div>"
        : "") +
      (r.resumeBlurb
        ? '<div><div class="crt-analysis-label">Resume blurb</div><div class="crt-analysis-blurb">' +
          s(r.resumeBlurb) +
          "</div></div>"
        : "") +
      (r.suggestedTags && r.suggestedTags.length
        ? '<div><div class="crt-analysis-label">Suggested tags (tap to add)</div><div class="crt-analysis-tags">' +
          r.suggestedTags
            .map(function (i) {
              return (
                '<button type="button" class="crt-analysis-tag-pill" data-action="add-tag" data-cert="' +
                s(t) +
                '" data-tag="' +
                s(i) +
                '"># ' +
                s(i) +
                "</button>"
              );
            })
            .join("") +
          "</div></div>"
        : "") +
      (r.advice
        ? '<div><div class="crt-analysis-label">💡 Advice</div><div class="crt-analysis-advice">' +
          s(r.advice) +
          "</div></div>"
        : "")
    );
  }
  function st(t) {
    var e = document.getElementById("crt-analysis-" + t);
    e &&
      e.querySelectorAll('[data-action="add-tag"]').forEach(function (r) {
        r.addEventListener("click", function () {
          var a = r.getAttribute("data-cert"),
            i = r.getAttribute("data-tag"),
            n = f().getById(a);
          if (n) {
            var o = (n.tags || []).concat([i]).filter(function (l, d, c) {
              return c.indexOf(l) === d;
            });
            (f().upsert({ id: a, tags: o }),
              (r.textContent = "✓ " + i),
              (r.disabled = !0),
              (r.style.opacity = ".5"));
          }
        });
      });
  }
  function fe() {
    ((z.groups = f().findDuplicates()), (z.open = !0), u());
  }
  function W() {
    ((z.open = !1), u());
  }
  function ge() {
    if (!z.open) return "";
    var t = z.groups,
      e = t.length
        ? t
            .map(function (r, a) {
              return (
                '<div class="crt-dupe-group"><div class="crt-dupe-reason">Matched by: ' +
                s(r.reason) +
                "</div>" +
                r.certificates
                  .map(function (i) {
                    return (
                      '<div class="crt-dupe-row"><span class="crt-dupe-title">' +
                      s(i.title || "Untitled") +
                      '</span><span class="crt-dupe-meta">' +
                      s(i.issuer || "") +
                      (i.issueDate ? " · " + s(j(i.issueDate)) : "") +
                      '</span><button type="button" class="crt-btn crt-verify-btn" data-action="dupe-edit"   data-id="' +
                      s(i.id) +
                      '">Edit</button><button type="button" class="crt-btn" style="color:var(--danger,var(--danger));border-color:var(--danger,var(--danger));font-size:.63rem;padding:.14rem .42rem" data-action="dupe-delete" data-id="' +
                      s(i.id) +
                      '">Delete</button></div>'
                    );
                  })
                  .join("") +
                "</div>"
              );
            })
            .join("")
        : '<div class="crt-empty">🎉 No duplicate certificates found!</div>';
    return (
      '<div class="crt-modal" id="crt-dupe-modal" data-open="true"><div class="crt-dialog" role="dialog" aria-modal="true" style="width:min(540px,100%)"><div class="crt-dialog-head"><h3>🔍 Duplicate Detector</h3><button type="button" class="crt-close" data-action="close-dupe">✕</button></div><div class="crt-dialog-body"><div class="crt-muted" style="margin-bottom:.75rem">Certificates grouped by matching credential ID or identical title + issuer.</div>' +
      e +
      "</div></div></div>"
    );
  }
  function me() {
    var t = document.getElementById("crt-dupe-modal");
    t &&
      (t.querySelector('[data-action="close-dupe"]').addEventListener("click", W),
      t.querySelectorAll('[data-action="dupe-edit"]').forEach(function (e) {
        e.addEventListener("click", function () {
          (W(), V(e.getAttribute("data-id")));
        });
      }),
      t.querySelectorAll('[data-action="dupe-delete"]').forEach(function (e) {
        e.addEventListener("click", function () {
          if (window.confirm("Delete this certificate?")) {
            var r = e.getAttribute("data-id");
            if ((f().remove(r), delete w[r], (z.groups = f().findDuplicates()), !z.groups.length)) {
              W();
              return;
            }
            u();
          }
        });
      }));
  }
  var ve = {
    unverified: "Unverified",
    pending: "⏳ Pending",
    verified: "✓ Verified",
    invalid: "✗ Invalid"
  };
  function zt(t) {
    var e = t.verificationStatus || "unverified",
      r = O[t.id] || { status: "idle" },
      a = r.status === "checking",
      i = r.status === "done" ? r.result : null;
    return (
      '<div class="crt-verify-bar" data-verify-cert="' +
      s(t.id) +
      '"><span class="crt-verify-badge ' +
      e +
      '">' +
      (ve[e] || e) +
      "</span>" +
      (e !== "verified"
        ? '<button type="button" class="crt-btn crt-verify-btn" data-action="verify" data-id="' +
          s(t.id) +
          '"' +
          (a ? ' disabled aria-busy="true"' : "") +
          ">" +
          (a ? '<span class="crt-spinner" aria-hidden="true"></span> Checking…' : "🔍 Verify") +
          "</button>"
        : "") +
      (i ? '<span class="crt-verify-result">' + s(i.reason) + "</span>" : "") +
      "</div>"
    );
  }
  function Dt(t) {
    var e = f().getById(t);
    if (e) {
      var r = f().heuristicVerify(e);
      if (!r.ok) {
        ((O[t] = { status: "done", result: { reachable: !1, reason: r.reason } }), Y(t));
        return;
      }
      ((O[t] = { status: "checking", result: null }),
        Y(t),
        f()
          .attemptLinkCheck(e.credentialUrl)
          .then(function (a) {
            var i = a.reachable ? "verified" : "pending";
            (f().setVerificationStatus(t, i), (O[t] = { status: "done", result: a }), Y(t));
          })
          .catch(function () {
            ((O[t] = { status: "done", result: { reachable: !1, reason: "Check failed." } }), Y(t));
          }));
    }
  }
  function Y(t) {
    var e = m && m.querySelector('[data-verify-cert="' + t + '"]');
    if (e) {
      var r = f().getById(t);
      if (r) {
        e.outerHTML = zt(r);
        var a = m.querySelector('[data-verify-cert="' + t + '"]');
        a && lt(a, t);
      }
    }
  }
  function lt(t, e) {
    var r = t && t.querySelector('[data-action="verify"]');
    r &&
      r.addEventListener("click", function () {
        Dt(e);
      });
  }
  function ye() {
    ((b = { open: !0, text: "", status: "idle", previewing: null, error: "" }), u());
  }
  function dt() {
    ((b = { open: !1, text: "", status: "idle", previewing: null, error: "" }), u());
  }
  function be() {
    var t = b.text.trim();
    if (!t) {
      ((b.error = "Please paste some text first."), u());
      return;
    }
    ((b.status = "thinking"), (b.error = ""), (b.previewing = null), u());
    var e = [
      "You are an assistant that extracts certificate/course/credential entries from unstructured text.",
      "The text may be a resume, LinkedIn profile, email, or a list.",
      "Return ONLY a JSON array of objects. Each object may have:",
      '  title (string, required), issuer (string), category (one of: Course, Competition, Internship, Hackathon, Certification, Achievement, Workshop, Other), issueDate (YYYY-MM-DD or ""), tags (string[]).',
      "Omit fields you cannot infer. Return [] if nothing found. No markdown, no explanation outside JSON."
    ].join(`
`);
    U(e, t, 1e3)
      .then(function (r) {
        var a = (r.content && r.content[0] && r.content[0].text) || "[]",
          i = JSON.parse(a.replace(/```[a-z]*\n?/gi, "").trim());
        if (!Array.isArray(i)) throw new Error("Not an array");
        ((b.status = "done"),
          (b.previewing = i.filter(function (n) {
            return n && n.title;
          })),
          b.previewing.length ||
            ((b.status = "idle"),
            (b.error = "No certificates found in the text. Try adding more detail.")),
          u());
      })
      .catch(function (r) {
        ((b.status = "idle"),
          (b.error = "AI extraction failed — " + String((r && r.message) || r)),
          u());
      });
  }
  function he(t) {
    var e = f(),
      r = (b.previewing || []).filter(function (a, i) {
        return t.indexOf(i) >= 0;
      });
    (r.forEach(function (a) {
      (e.addCustomCategory(a.category || "Certification"),
        e.upsert({
          title: a.title,
          issuer: a.issuer || "",
          category: a.category || "Certification",
          issueDate: a.issueDate || "",
          tags: a.tags || [],
          xpAwarded: !0
        }));
    }),
      dt());
  }
  function xe() {
    if (!b.open) return "";
    var t = "";
    return (
      b.status === "thinking"
        ? (t =
            '<div style="display:flex;align-items:center;gap:.6rem;color:var(--text-tertiary);font-size:.82rem;padding:1rem 0"><span class="crt-ai-cat-spinner"></span>🤖 Extracting certificates from your text…</div>')
        : b.previewing && b.previewing.length
          ? (t =
              '<div class="crt-muted" style="margin-bottom:.7rem">Found ' +
              b.previewing.length +
              " certificate" +
              (b.previewing.length === 1 ? "" : "s") +
              '. Check the ones you want to import:</div><div id="si-list">' +
              b.previewing
                .map(function (e, r) {
                  return (
                    '<label class="crt-si-row"><input type="checkbox" class="crt-si-cb" data-idx="' +
                    r +
                    '" checked /><div class="crt-si-info"><strong>' +
                    s(e.title) +
                    "</strong>" +
                    (e.issuer ? '<span class="crt-muted"> · ' + s(e.issuer) + "</span>" : "") +
                    '<span class="crt-verify-badge ' +
                    (e.category || "Certification").toLowerCase().replace(/\s+/g, "-") +
                    '" style="margin-left:.4rem;font-size:.6rem">' +
                    s(e.category || "Certification") +
                    "</span>" +
                    (e.issueDate
                      ? '<div class="crt-muted" style="font-size:.68rem">' +
                        s(j(e.issueDate)) +
                        "</div>"
                      : "") +
                    (e.tags && e.tags.length
                      ? '<div class="crt-analysis-tags" style="margin-top:.2rem">' +
                        e.tags
                          .map(function (a) {
                            return (
                              '<span class="crt-tag" style="font-size:.63rem">' + s(a) + "</span>"
                            );
                          })
                          .join("") +
                        "</div>"
                      : "") +
                    "</div></label>"
                  );
                })
                .join("") +
              '</div><div style="display:flex;gap:.5rem;margin-top:.9rem;flex-wrap:wrap"><button type="button" class="crt-btn crt-btn-primary" id="si-import-btn">⬇ Import selected</button><button type="button" class="crt-btn" id="si-select-all">Select all</button><button type="button" class="crt-btn" id="si-deselect-all">Deselect all</button></div>')
          : (t =
              '<div class="crt-muted" style="margin-bottom:.6rem">Paste text from a resume, LinkedIn profile, email, or any list of certificates. AI will extract them for you.</div><textarea id="si-textarea" placeholder="e.g. AWS Solutions Architect — Amazon, Jan 2024&#10;Machine Learning Specialization — Coursera, Dec 2023&#10;Google Cloud Professional — Google, 2024" style="width:100%;min-height:140px;background:var(--surface);color:var(--text-primary);border:1px solid var(--border);border-radius:9px;padding:.65rem;font:inherit;font-size:.8rem;resize:vertical;box-sizing:border-box"></textarea>' +
              (b.error
                ? '<div class="crt-error show" style="margin-top:.5rem">' + s(b.error) + "</div>"
                : "") +
              '<div style="display:flex;gap:.5rem;margin-top:.7rem"><button type="button" class="crt-btn crt-btn-primary" id="si-extract-btn">🤖 Extract certificates</button></div>'),
      '<div class="crt-modal" id="crt-smart-import-modal" data-open="true"><div class="crt-dialog" role="dialog" aria-modal="true" style="width:min(580px,100%)"><div class="crt-dialog-head"><h3>🤖 Smart Import from Text</h3><button type="button" class="crt-close" data-action="close-smart-import">✕</button></div><div class="crt-dialog-body">' +
        t +
        "</div></div></div>"
    );
  }
  function we() {
    var t = document.getElementById("crt-smart-import-modal");
    if (t) {
      t.querySelectorAll('[data-action="close-smart-import"]').forEach(function (o) {
        o.addEventListener("click", dt);
      });
      var e = t.querySelector("#si-extract-btn");
      if (e) {
        var r = t.querySelector("#si-textarea");
        (r &&
          r.addEventListener("input", function () {
            b.text = r.value;
          }),
          e.addEventListener("click", function () {
            ((b.text = r ? r.value : b.text), be());
          }));
      }
      var a = t.querySelector("#si-import-btn");
      a &&
        a.addEventListener("click", function () {
          var o = [];
          if (
            (t.querySelectorAll(".crt-si-cb:checked").forEach(function (l) {
              o.push(parseInt(l.getAttribute("data-idx"), 10));
            }),
            !o.length)
          ) {
            alert("Select at least one certificate.");
            return;
          }
          he(o);
        });
      var i = t.querySelector("#si-select-all");
      i &&
        i.addEventListener("click", function () {
          t.querySelectorAll(".crt-si-cb").forEach(function (o) {
            o.checked = !0;
          });
        });
      var n = t.querySelector("#si-deselect-all");
      n &&
        n.addEventListener("click", function () {
          t.querySelectorAll(".crt-si-cb").forEach(function (o) {
            o.checked = !1;
          });
        });
    }
  }
  var jr = !1;
  function ke(t) {
    var e = J(),
      r = {};
    t.forEach(function (n) {
      r[n.category] = (r[n.category] || 0) + 1;
    });
    var a = f().getAllCategories(),
      i = a
        .map(function (n) {
          var o = r[n] || 0,
            l = parseInt(e[n] || 0, 10);
          if (!l && !o) return "";
          var d = l > 0 ? Math.min(100, Math.round((o / l) * 100)) : 0,
            c =
              d >= 100
                ? "var(--success,var(--success))"
                : d >= 60
                  ? "var(--warning)"
                  : "var(--primary)";
          return (
            '<div class="crt-goal-row"><div class="crt-goal-meta"><span class="crt-goal-cat">' +
            s(n) +
            '</span><span class="crt-muted">' +
            o +
            (l ? " / " + l : "") +
            "</span></div>" +
            (l
              ? '<div class="crt-goal-bar"><div class="crt-goal-fill" style="width:' +
                d +
                "%;background:" +
                c +
                '"></div></div><span class="crt-goal-pct" style="color:' +
                c +
                '">' +
                d +
                "%" +
                (d >= 100 ? " ✓" : "") +
                "</span>"
              : "") +
            '<button type="button" class="crt-btn crt-goal-set-btn" data-action="set-goal" data-cat="' +
            s(n) +
            '" data-current="' +
            l +
            '">' +
            (l ? "Edit goal" : "Set goal") +
            "</button></div>"
          );
        })
        .filter(Boolean)
        .join("");
    return (
      '<div class="crt-card"><div class="crt-section-head"><div><h3>🎯 Goal Tracker</h3><div class="crt-muted">Set a target count per category and track progress.</div></div><button type="button" class="crt-btn" data-action="add-goal-category">+ Add category goal</button></div>' +
      (i
        ? '<div class="crt-goal-list">' + i + "</div>"
        : '<div class="crt-empty">No goals set yet. Click "+ Add category goal" to set your first target.</div>') +
      "</div>"
    );
  }
  function Se() {
    if (m) {
      m.querySelectorAll('[data-action="set-goal"]').forEach(function (e) {
        e.addEventListener("click", function () {
          var r = e.getAttribute("data-cat"),
            a = e.getAttribute("data-current") || "0",
            i = window.prompt('Goal for "' + r + '" (number of certificates, 0 to clear):', a);
          if (i !== null) {
            var n = parseInt(i, 10),
              o = J();
            (!isNaN(n) && n > 0 ? (o[r] = n) : delete o[r], xt(o), u());
          }
        });
      });
      var t = m.querySelector('[data-action="add-goal-category"]');
      t &&
        t.addEventListener("click", function () {
          var e = f().getAllCategories(),
            r = J(),
            a = e.filter(function (c) {
              return !r[c];
            });
          if (!a.length) {
            alert("All categories already have goals set.");
            return;
          }
          var i = window.prompt(
            `Which category?

` +
              a.join(`
`)
          );
          if (i) {
            if (
              ((i = i.trim()),
              e
                .map(function (c) {
                  return c.toLowerCase();
                })
                .indexOf(i.toLowerCase()) < 0)
            ) {
              alert('"' + i + '" is not a known category.');
              return;
            }
            var n =
                e.find(function (c) {
                  return c.toLowerCase() === i.toLowerCase();
                }) || i,
              o = window.prompt('Target number of certificates for "' + n + '":', "3");
            if (o) {
              var l = parseInt(o, 10);
              if (isNaN(l) || l < 1) {
                alert("Enter a number >= 1.");
                return;
              }
              var d = J();
              ((d[n] = l), xt(d), u());
            }
          }
        });
    }
  }
  function Ee() {
    return B.open
      ? '<div class="crt-modal" id="crt-data-io-modal" data-open="true"><div class="crt-dialog" role="dialog" aria-modal="true" style="width:min(480px,100%)"><div class="crt-dialog-head"><h3>💾 Backup &amp; Restore</h3><button type="button" class="crt-close" data-action="close-data-io">✕</button></div><div class="crt-dialog-body"><div class="crt-mini-title" style="margin-bottom:.5rem">Export (backup)</div><div style="display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:1.1rem"><button type="button" class="crt-btn crt-btn-primary" data-action="export-json">⬇ Export all as JSON</button><div class="crt-muted" style="font-size:.72rem;align-self:center">Includes all certificate metadata (not attached files).</div></div><div class="crt-mini-title" style="margin-bottom:.5rem">Import (restore)</div><div class="crt-muted" style="margin-bottom:.55rem;font-size:.72rem">Import a previously exported JSON backup. Choose merge (keeps existing + adds new) or replace (wipes current data).</div><div style="display:flex;gap:.5rem;flex-wrap:wrap"><button type="button" class="crt-btn" data-action="import-json-merge">⬆ Import &amp; merge</button><button type="button" class="crt-btn" style="color:var(--danger,var(--danger));border-color:var(--danger,var(--danger))" data-action="import-json-replace">⬆ Import &amp; replace</button></div><div id="crt-data-io-status" style="margin-top:.7rem;font-size:.75rem"></div></div></div></div>'
      : "";
  }
  function Ce() {
    var t = document.getElementById("crt-data-io-modal");
    if (!t) return;
    t.querySelectorAll('[data-action="close-data-io"]').forEach(function (n) {
      n.addEventListener("click", function () {
        ((B.open = !1), u());
      });
    });
    var e = t.querySelector('[data-action="export-json"]');
    e &&
      e.addEventListener("click", function () {
        var n = f().exportData(),
          o = new Blob([JSON.stringify(n, null, 2)], { type: "application/json" }),
          l = URL.createObjectURL(o),
          d = document.createElement("a");
        ((d.href = l),
          (d.download = "certificates-backup-" + new Date().toISOString().slice(0, 10) + ".json"),
          document.body.appendChild(d),
          d.click(),
          document.body.removeChild(d),
          setTimeout(function () {
            URL.revokeObjectURL(l);
          }, 5e3));
        var c = t.querySelector("#crt-data-io-status");
        c &&
          ((c.textContent = "✅ Backup downloaded."),
          setTimeout(function () {
            c.textContent = "";
          }, 3e3));
      });
    function r(n) {
      var o = document.createElement("input");
      ((o.type = "file"),
        (o.accept = ".json,application/json"),
        (o.onchange = function (l) {
          var d = l.target.files && l.target.files[0];
          if (d) {
            var c = new FileReader();
            ((c.onload = function (p) {
              try {
                var v = JSON.parse(p.target.result);
                if (!v || !v.data) throw new Error("Not a valid backup file.");
                if (
                  n === "replace" &&
                  !window.confirm(
                    "Replace ALL current certificates with the backup? This cannot be undone."
                  )
                )
                  return;
                (f().importData(v, n), (B.open = !1), u());
                var E = document.getElementById("crt-data-io-status");
                E && (E.textContent = "✅ Import complete.");
              } catch (q) {
                var E = document.getElementById("crt-data-io-status");
                E && (E.textContent = "❌ Import failed: " + String((q && q.message) || q));
              }
            }),
              c.readAsText(d));
          }
        }),
        document.body.appendChild(o),
        o.click(),
        document.body.removeChild(o));
    }
    var a = t.querySelector('[data-action="import-json-merge"]');
    a &&
      a.addEventListener("click", function () {
        r("merge");
      });
    var i = t.querySelector('[data-action="import-json-replace"]');
    i &&
      i.addEventListener("click", function () {
        r("replace");
      });
  }
  function K(t, e) {
    (f().snoozeReminder(t, e || 7), u());
  }
  function qe(t) {
    var e = t.daysUntilExpiry,
      r =
        e < 0
          ? '<span class="crt-badge danger">Expired</span>'
          : e <= 14
            ? '<span class="crt-badge danger">' + e + "d left</span>"
            : '<span class="crt-badge warn">' + e + "d left</span>";
    return (
      '<div class="crt-renewal-item"><div style="display:flex;align-items:flex-start;gap:.4rem;justify-content:space-between"><div><strong>' +
      s(t.title || "Untitled") +
      "</strong> " +
      r +
      '</div><div style="display:flex;gap:.3rem;flex-shrink:0"><button type="button" class="crt-btn" style="font-size:.62rem;padding:.14rem .4rem" data-action="snooze-7" data-id="' +
      s(t.id) +
      '" title="Snooze 7 days">💤 7d</button><button type="button" class="crt-btn" style="font-size:.62rem;padding:.14rem .4rem" data-action="snooze-30" data-id="' +
      s(t.id) +
      '" title="Snooze 30 days">💤 30d</button>' +
      (t.snoozedUntil
        ? '<button type="button" class="crt-btn" style="font-size:.62rem;padding:.14rem .4rem;color:var(--text-tertiary)" data-action="clear-snooze" data-id="' +
          s(t.id) +
          '" title="Clear snooze">✕ Snooze</button>'
        : "") +
      "</div></div>" +
      (t.renewalEffort
        ? '<div class="crt-muted" style="font-size:.7rem;margin-top:.2rem">🔁 ' +
          s(t.renewalEffort) +
          "</div>"
        : '<div class="crt-muted" style="font-size:.7rem;margin-top:.2rem">No renewal notes. <button type="button" class="crt-btn" style="font-size:.62rem;padding:.1rem .38rem" data-action="edit" data-id="' +
          s(t.id) +
          '">Add notes →</button></div>') +
      "</div>"
    );
  }
  function jt(t) {
    var e = 0,
      r = 0,
      a = {},
      i = 0,
      n = 0;
    return (
      t.forEach(function (o) {
        if (
          ((a[o.category] = !0),
          o.pinned && i++,
          o.verificationStatus === "verified" && n++,
          o.expiryDate)
        ) {
          var l = ot(o.expiryDate);
          l !== null && (l < 0 ? r++ : l <= 60 && e++);
        }
      }),
      {
        total: t.length,
        expiring: e,
        expired: r,
        categories: Object.keys(a).length,
        pinned: i,
        verified: n
      }
    );
  }
  function Nt() {
    var t = H("dsaQuestions", []);
    Array.isArray(t) || (t = []);
    var e = {};
    t.forEach(function (n) {
      if (n) {
        var o = String(n.topic || n.category || "").trim();
        if (o) {
          var l = o.toLowerCase();
          (e[l] || (e[l] = { label: o, solved: 0, total: 0 }),
            e[l].total++,
            n.solved && e[l].solved++);
        }
      }
    });
    var r = H("arise-cp-tracker-v1", null),
      a = {};
    r &&
      Array.isArray(r.problems) &&
      r.problems.forEach(function (n) {
        ((n && n.tags) || []).forEach(function (o) {
          var l = String(o || "")
            .trim()
            .toLowerCase();
          l && (a[l] = (a[l] || 0) + 1);
        });
      });
    var i = f().getTagCloud();
    return i.map(function (n) {
      var o = n.tag.toLowerCase(),
        l = null,
        d = 0;
      return (
        Object.keys(e).forEach(function (c) {
          !l && (c.indexOf(o) >= 0 || o.indexOf(c) >= 0) && (l = e[c]);
        }),
        Object.keys(a).forEach(function (c) {
          (c.indexOf(o) >= 0 || o.indexOf(c) >= 0) && (d += a[c]);
        }),
        { tag: n.tag, certCount: n.count, dsa: l, cp: d }
      );
    });
  }
  function Ae() {
    var t = Nt();
    return t.length
      ? '<div class="crt-skill-grid">' +
          t
            .map(function (e) {
              var r = !!(e.dsa || e.cp);
              return (
                '<div class="crt-skill-row" data-has-signal="' +
                r +
                '"><span class="crt-skill-tag">' +
                s(e.tag) +
                '</span><span class="crt-skill-count">' +
                e.certCount +
                " cert" +
                (e.certCount === 1 ? "" : "s") +
                "</span>" +
                (e.dsa
                  ? '<span class="crt-skill-signal">🧠 ' +
                    e.dsa.solved +
                    "/" +
                    e.dsa.total +
                    " DSA solved</span>"
                  : "") +
                (e.cp
                  ? '<span class="crt-skill-signal">🏆 ' +
                    e.cp +
                    " CP problem" +
                    (e.cp === 1 ? "" : "s") +
                    "</span>"
                  : "") +
                (r
                  ? ""
                  : '<span class="crt-skill-signal crt-muted">No matching DSA/CP activity yet</span>') +
                "</div>"
              );
            })
            .join("") +
          "</div>"
      : '<div class="crt-empty">Add tags to your certificates to see how they line up with your DSA Tracker and CP Tracker activity.</div>';
  }
  var Tt = "arise_certificates_readiness_signal_v1",
    Ie = "arise-certificates-readiness-signal-updated",
    Ot = null;
  function Le(t) {
    var e = Nt(),
      r = {
        updatedAt: new Date().toISOString(),
        totalCertificates: t.length,
        certifiedSkillsWithActivity: e.filter(function (i) {
          return i.dsa || i.cp;
        }).length,
        totalTaggedSkills: e.length,
        verifiedCount: t.filter(function (i) {
          return i.verificationStatus === "verified";
        }).length,
        portfolioCount: t.filter(function (i) {
          return i.includeInPortfolio;
        }).length
      },
      a = JSON.stringify(r);
    if (a !== Ot) {
      Ot = a;
      try {
        (localStorage.setItem(Tt, a), window.dispatchEvent(new CustomEvent(Ie, { detail: r })));
      } catch {}
    }
    return r;
  }
  function ze(t) {
    var e = t
      .filter(function (r) {
        return !!r.issueDate;
      })
      .slice()
      .sort(function (r, a) {
        return new Date(a.issueDate) - new Date(r.issueDate);
      });
    return e.length
      ? '<div class="crt-timeline">' +
          e
            .map(function (r) {
              return (
                '<div class="crt-timeline-item"><div class="crt-timeline-dot"></div><div><div class="crt-timeline-date">' +
                s(j(r.issueDate)) +
                '</div><div class="crt-timeline-title">' +
                s(r.title || "Untitled certificate") +
                '</div><div class="crt-timeline-issuer">' +
                s(r.issuer) +
                (r.category ? " · " + s(r.category) : "") +
                "</div></div></div>"
              );
            })
            .join("") +
          "</div>"
      : '<div class="crt-empty">Add an issue date to see a timeline.</div>';
  }
  function De() {
    var t = f().exportPortfolio(),
      e = t.certificates || [],
      r = (t.portfolio && t.portfolio.name) || "My Certificates",
      a = (t.portfolio && t.portfolio.tagline) || "",
      i = e.length
        ? e
            .map(function (c) {
              return (
                '<div class="pf-card"><h3>' +
                s(c.title || "Untitled certificate") +
                '</h3><div class="pf-issuer">' +
                s(c.issuer || "") +
                (c.category ? " · " + s(c.category) : "") +
                '</div><div class="pf-meta">' +
                (c.issueDate ? "<span>Issued " + s(j(c.issueDate)) + "</span>" : "") +
                (c.expiryDate ? "<span>Expires " + s(j(c.expiryDate)) + "</span>" : "") +
                "</div>" +
                (c.description ? "<p>" + s(c.description) + "</p>" : "") +
                (c.tags && c.tags.length
                  ? '<div class="pf-tags">' +
                    c.tags
                      .map(function (p) {
                        return "<span>" + s(p) + "</span>";
                      })
                      .join("") +
                    "</div>"
                  : "") +
                (c.credentialUrl
                  ? '<a href="' +
                    s(c.credentialUrl) +
                    '" target="_blank" rel="noopener noreferrer">Verify credential ↗</a>'
                  : "") +
                "</div>"
              );
            })
            .join("")
        : '<p class="pf-empty">No certificates marked for portfolio yet.</p>',
      n =
        '<!doctype html><html lang="en"><head><meta charset="utf-8"/><title>' +
        s(r) +
        '</title><style>body{font-family:ui-sans-serif,system-ui,sans-serif;background:#0b0d12;color:#f2f2f5;margin:0;padding:2.5rem 1.5rem}.pf-wrap{max-width:840px;margin:0 auto}.pf-head h1{font-size:2rem;margin:0 0 .3rem}.pf-head p{color:#a1a1aa;margin:0 0 2rem}.pf-grid{display:grid;gap:1rem;grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}.pf-card{background:#15171f;border:1px solid #2a2d38;border-radius:14px;padding:1.1rem}.pf-card h3{margin:0 0 .3rem;font-size:1.05rem}.pf-issuer{color:#a1a1aa;font-size:.82rem;margin-bottom:.5rem}.pf-meta{display:flex;gap:.6rem;flex-wrap:wrap;font-size:.72rem;color:#7d7f89;margin-bottom:.5rem}.pf-card p{font-size:.82rem;color:#d4d4d8;line-height:1.5}.pf-tags{display:flex;gap:.35rem;flex-wrap:wrap;margin:.5rem 0}.pf-tags span{background:#20232e;border-radius:999px;padding:.2rem .55rem;font-size:.68rem;color:#c7c9d1}.pf-card a{display:inline-block;margin-top:.4rem;font-size:.78rem;color:#8fb8ff;text-decoration:none}.pf-card a:hover{text-decoration:underline}.pf-footer{margin-top:2.5rem;font-size:.7rem;color:#5c5e68;text-align:center}</style></head><body><div class="pf-wrap"><div class="pf-head"><h1>' +
        s(r) +
        "</h1>" +
        (a ? "<p>" + s(a) + "</p>" : "") +
        '</div><div class="pf-grid">' +
        i +
        '</div><div class="pf-footer">Generated ' +
        s(j(t.generatedAt)) +
        " · Arise</div></div></body></html>",
      o = new Blob([n], { type: "text/html" }),
      l = URL.createObjectURL(o),
      d = document.createElement("a");
    ((d.href = l),
      (d.download = "certificates-portfolio.html"),
      document.body.appendChild(d),
      d.click(),
      document.body.removeChild(d),
      setTimeout(function () {
        URL.revokeObjectURL(l);
      }, 5e3));
  }
  var Bt = !1;
  function je() {
    Bt ||
      ((Bt = !0),
      document.addEventListener("keydown", function (t) {
        if (m) {
          var e = ((t.target && t.target.tagName) || "").toLowerCase(),
            r = e === "input" || e === "textarea" || e === "select";
          if (t.key === "Escape") {
            if (T) {
              ((T = !1), u());
              return;
            }
            if (h.form) {
              Q();
              return;
            }
            if (g.open) {
              Zt();
              return;
            }
            if (z.open) {
              W();
              return;
            }
            if (b.open) {
              dt();
              return;
            }
            if (B.open) {
              ((B.open = !1), u());
              return;
            }
            if (k.certId) {
              ((k = { certId: null, status: "idle", questions: [], error: "" }), u());
              return;
            }
            if (y.open) {
              ((y = { open: !1, ids: [], status: "idle", role: "", result: "", error: "" }), u());
              return;
            }
            if (P) {
              ((P = !1), u());
              return;
            }
            if (R) {
              ((R = null), u());
              return;
            }
          }
          if (!r) {
            if (t.key === "n" && !t.ctrlKey && !t.metaKey) {
              (t.preventDefault(), V(null));
              return;
            }
            if (t.key === "/") {
              var a = m.querySelector('[data-role="search"]');
              a && (t.preventDefault(), a.focus(), a.select());
              return;
            }
            if (t.key === "?") {
              (t.preventDefault(), (T = !T), u());
              return;
            }
            if (t.key === "q" && !t.ctrlKey && !t.metaKey) {
              (t.preventDefault(), $t());
              return;
            }
            if (t.key === "b" && !t.ctrlKey && !t.metaKey) {
              (t.preventDefault(), (I = !I), I || (x = {}), u());
              return;
            }
          }
        }
      }));
  }
  function Ne() {
    if (!T) return "";
    var t = [
      ["n", "New certificate"],
      ["q", "Quick Add"],
      ["/", "Focus search"],
      ["b", "Toggle bulk mode"],
      ["?", "Toggle this help"],
      ["Esc", "Close any modal"]
    ];
    return (
      '<div class="crt-modal" id="crt-shortcuts-modal" data-open="true"><div class="crt-dialog" role="dialog" aria-modal="true" style="width:min(380px,100%)"><div class="crt-dialog-head"><h3>⌨️ Keyboard Shortcuts</h3><button type="button" class="crt-close" data-action="close-shortcuts">✕</button></div><div class="crt-dialog-body"><table style="width:100%;border-collapse:collapse;font-size:.82rem">' +
      t
        .map(function (e) {
          return (
            '<tr><td style="padding:.35rem .5rem"><kbd style="background:var(--surface-muted,rgba(148,163,184,.12));border:1px solid var(--border);border-radius:5px;padding:.1rem .42rem;font-family:monospace;font-size:.78rem">' +
            s(e[0]) +
            '</kbd></td><td style="padding:.35rem .5rem;color:var(--text-secondary)">' +
            s(e[1]) +
            "</td></tr>"
          );
        })
        .join("") +
      '</table><div class="crt-muted" style="margin-top:.8rem;font-size:.7rem">Shortcuts are disabled while typing in a field.</div></div></div></div>'
    );
  }
  function Te(t) {
    var e = R === t.id,
      r = !!(t.notes && t.notes.trim());
    return e
      ? '<div class="crt-notes-editor"><textarea id="crt-notes-ta-' +
          s(t.id) +
          '" class="crt-notes-textarea" placeholder="Add private notes, links, study resources…">' +
          s(t.notes || "") +
          '</textarea><div style="display:flex;gap:.35rem;margin-top:.3rem"><button type="button" class="crt-btn crt-btn-primary" style="font-size:.66rem;padding:.22rem .5rem" data-action="notes-save" data-id="' +
          s(t.id) +
          '">Save</button><button type="button" class="crt-btn" style="font-size:.66rem;padding:.22rem .5rem" data-action="notes-cancel" data-id="' +
          s(t.id) +
          '">Cancel</button></div></div>'
      : r
        ? '<div class="crt-notes-display"><div class="crt-notes-body">' +
          s(t.notes).replace(/\n/g, "<br>") +
          '</div><button type="button" class="crt-btn" style="font-size:.63rem;padding:.12rem .38rem;margin-top:.25rem" data-action="notes-edit" data-id="' +
          s(t.id) +
          '">✏️ Edit notes</button></div>'
        : '<button type="button" class="crt-btn" style="font-size:.63rem;padding:.12rem .38rem" data-action="notes-edit" data-id="' +
          s(t.id) +
          '">📝 Add notes</button>';
  }
  function Oe() {
    m &&
      (m.querySelectorAll('[data-action="notes-edit"]').forEach(function (t) {
        t.addEventListener("click", function () {
          ((R = t.getAttribute("data-id")), u());
        });
      }),
      m.querySelectorAll('[data-action="notes-cancel"]').forEach(function (t) {
        t.addEventListener("click", function () {
          ((R = null), u());
        });
      }),
      m.querySelectorAll('[data-action="notes-save"]').forEach(function (t) {
        t.addEventListener("click", function () {
          var e = t.getAttribute("data-id"),
            r = document.getElementById("crt-notes-ta-" + e);
          (f().upsert({ id: e, notes: r ? r.value : "" }), (R = null), u());
        });
      }));
  }
  var ut = "crt-interview-modal";
  function Be(t) {
    ((k = { certId: t, status: "thinking", questions: [], error: "" }), u());
    var e = f().getById(t);
    if (e) {
      var r = [
        "You are a technical interview coach preparing a CS student for job interviews.",
        "Given a certificate, generate 5 realistic interview questions an interviewer might ask about the certified skill, plus concise model answers.",
        'Return ONLY a JSON array of objects with shape: {"q":"<question>","a":"<answer (2-4 sentences)>"}.',
        "No markdown fences, no preamble, just the JSON array."
      ].join(`
`);
      U(
        r,
        "Certificate: " +
          e.title +
          `
Issuer: ` +
          (e.issuer || "(unknown)") +
          `
Category: ` +
          e.category +
          `
Tags: ` +
          (e.tags || []).join(", "),
        1200
      )
        .then(function (a) {
          var i = (a.content && a.content[0] && a.content[0].text) || "[]",
            n = JSON.parse(i.replace(/```[a-z]*\n?/gi, "").trim());
          ((k.status = "done"), (k.questions = Array.isArray(n) ? n : []), Rt());
        })
        .catch(function (a) {
          ((k.status = "error"), (k.error = String((a && a.message) || a)), Rt());
        });
    }
  }
  function Re() {
    if (!k.certId) return "";
    var t = f().getById(k.certId),
      e = t ? t.title : "Certificate",
      r = "";
    return (
      k.status === "thinking"
        ? (r =
            '<div style="display:flex;align-items:center;gap:.6rem;color:var(--text-tertiary);font-size:.82rem;padding:1rem 0"><span class="crt-ai-cat-spinner"></span>🤖 Generating interview questions…</div>')
        : k.status === "error"
          ? (r = '<div class="crt-analysis-error">⚠️ ' + s(k.error) + "</div>")
          : (r =
              k.questions
                .map(function (a, i) {
                  return (
                    '<div class="crt-iq-item"><div class="crt-iq-q"><span class="crt-iq-num">Q' +
                    (i + 1) +
                    "</span>" +
                    s(a.q) +
                    '</div><div class="crt-iq-a">' +
                    s(a.a) +
                    "</div></div>"
                  );
                })
                .join("") || '<div class="crt-empty">No questions generated.</div>'),
      '<div class="crt-modal" id="' +
        ut +
        '" data-open="true"><div class="crt-dialog" role="dialog" aria-modal="true" style="width:min(620px,100%)"><div class="crt-dialog-head"><h3>🎤 Interview Prep: ' +
        s(e) +
        '</h3><div style="display:flex;gap:.4rem"><button type="button" class="crt-btn" style="font-size:.7rem;padding:.28rem .55rem" data-action="interview-copy">📋 Copy all</button><button type="button" class="crt-close" data-action="close-interview">✕</button></div></div><div class="crt-dialog-body" id="crt-interview-body">' +
        r +
        "</div></div></div>"
    );
  }
  function Rt() {
    var t = document.getElementById(ut);
    if (!t) {
      u();
      return;
    }
    var e = t.querySelector("#crt-interview-body");
    e &&
      (k.status === "thinking"
        ? (e.innerHTML =
            '<div style="display:flex;align-items:center;gap:.6rem;color:var(--text-tertiary);font-size:.82rem;padding:1rem 0"><span class="crt-ai-cat-spinner"></span>🤖 Generating interview questions…</div>')
        : (e.innerHTML =
            k.questions
              .map(function (r, a) {
                return (
                  '<div class="crt-iq-item"><div class="crt-iq-q"><span class="crt-iq-num">Q' +
                  (a + 1) +
                  "</span>" +
                  s(r.q) +
                  '</div><div class="crt-iq-a">' +
                  s(r.a) +
                  "</div></div>"
                );
              })
              .join("") ||
            (k.status === "error"
              ? '<div class="crt-analysis-error">⚠️ ' + s(k.error) + "</div>"
              : '<div class="crt-empty">No questions generated.</div>')));
  }
  function _e() {
    var t = document.getElementById(ut);
    if (t) {
      t.querySelectorAll('[data-action="close-interview"]').forEach(function (r) {
        r.addEventListener("click", function () {
          ((k = { certId: null, status: "idle", questions: [], error: "" }), u());
        });
      });
      var e = t.querySelector('[data-action="interview-copy"]');
      e &&
        e.addEventListener("click", function () {
          var r = k.questions.map(function (a, i) {
            return (
              "Q" +
              (i + 1) +
              ". " +
              a.q +
              `
A: ` +
              a.a
            );
          }).join(`

`);
          navigator.clipboard &&
            navigator.clipboard.writeText &&
            navigator.clipboard.writeText(r).then(function () {
              ((e.textContent = "✅ Copied"),
                setTimeout(function () {
                  e.textContent = "📋 Copy all";
                }, 1500));
            });
        });
    }
  }
  function Pe(t) {
    ((y = { open: !0, ids: t, status: "idle", role: "", result: "", error: "" }), u());
  }
  function Ue() {
    if (!y.role.trim()) {
      ((y.error = "Please enter a target role."), u());
      return;
    }
    ((y.status = "thinking"), (y.error = ""), u());
    var t = f(),
      e = y.ids
        .map(function (i) {
          return t.getById(i);
        })
        .filter(Boolean),
      r =
        "You are a hiring manager and technical recruiter. Compare the following certificates for relevance to the given job role. For each certificate give: a relevance score (0-10), key strengths, and gaps. Then give a final recommendation of which is most valuable for this role and why. Respond in clear plain text (no markdown tables, no fences), structured with certificate names as headers.",
      a =
        "Target role: " +
        y.role +
        `

Certificates to compare:
` +
        e.map(function (i, n) {
          return (
            n +
            1 +
            ". " +
            i.title +
            " (" +
            i.issuer +
            ", " +
            i.category +
            (i.tags && i.tags.length ? ", " + i.tags.join("/") : "") +
            ")"
          );
        }).join(`
`);
    U(r, a, 900)
      .then(function (i) {
        var n = (i.content && i.content[0] && i.content[0].text) || "";
        ((y.status = "done"), (y.result = n), (y.error = ""), Pt());
      })
      .catch(function (i) {
        ((y.status = "error"), (y.error = String((i && i.message) || i)), Pt());
      });
  }
  function Me() {
    if (!y.open) return "";
    var t = f(),
      e = y.ids
        .map(function (a) {
          return t.getById(a);
        })
        .filter(Boolean),
      r =
        '<div class="crt-muted" style="margin-bottom:.65rem">Comparing ' +
        e.length +
        " certificate" +
        (e.length === 1 ? "" : "s") +
        ':</div><div style="display:flex;flex-wrap:wrap;gap:.35rem;margin-bottom:.8rem">' +
        e
          .map(function (a) {
            return '<span class="crt-tag">' + s(a.title) + "</span>";
          })
          .join("") +
        '</div><label style="display:block;font-size:.78rem;font-weight:600;margin-bottom:.3rem">Target job role</label><div style="display:flex;gap:.4rem;margin-bottom:.7rem"><input id="crt-compare-role" type="text" placeholder="e.g. Backend Engineer at Google, ML Engineer, DevOps" value="' +
        s(y.role) +
        '" style="flex:1;background:var(--surface);color:var(--text-primary);border:1px solid var(--border);border-radius:9px;padding:.5rem .65rem;font:inherit;font-size:.8rem" /><button type="button" class="crt-btn crt-btn-primary" data-action="run-compare">🤖 Compare</button></div>' +
        (y.error
          ? '<div class="crt-analysis-error" style="margin-bottom:.5rem">' + s(y.error) + "</div>"
          : "") +
        '<div id="crt-compare-body">' +
        _t() +
        "</div>";
    return (
      '<div class="crt-modal" id="crt-compare-modal" data-open="true"><div class="crt-dialog" role="dialog" aria-modal="true" style="width:min(640px,100%)"><div class="crt-dialog-head"><h3>⚡ AI Cert Comparison</h3><div style="display:flex;gap:.4rem"><button type="button" class="crt-btn" style="font-size:.7rem;padding:.28rem .55rem" data-action="compare-copy">📋 Copy result</button><button type="button" class="crt-close" data-action="close-compare">✕</button></div></div><div class="crt-dialog-body">' +
      r +
      "</div></div></div>"
    );
  }
  function _t() {
    return y.status === "idle"
      ? ""
      : y.status === "thinking"
        ? '<div style="display:flex;align-items:center;gap:.6rem;color:var(--text-tertiary);font-size:.82rem;padding:.8rem 0"><span class="crt-ai-cat-spinner"></span>🤖 Analyzing for role…</div>'
        : y.status === "error"
          ? '<div class="crt-analysis-error">⚠️ ' + s(y.error) + "</div>"
          : '<div class="crt-compare-result">' + s(y.result).replace(/\n/g, "<br>") + "</div>";
  }
  function Pt() {
    var t = document.getElementById("crt-compare-body");
    if (!t) {
      u();
      return;
    }
    t.innerHTML = _t();
  }
  function Fe() {
    var t = document.getElementById("crt-compare-modal");
    if (t) {
      t.querySelectorAll('[data-action="close-compare"]').forEach(function (i) {
        i.addEventListener("click", function () {
          ((y = { open: !1, ids: [], status: "idle", role: "", result: "", error: "" }), u());
        });
      });
      var e = t.querySelector("#crt-compare-role");
      e &&
        e.addEventListener("input", function () {
          y.role = e.value;
        });
      var r = t.querySelector('[data-action="run-compare"]');
      r &&
        r.addEventListener("click", function () {
          ((y.role = e ? e.value : y.role), Ue());
        });
      var a = t.querySelector('[data-action="compare-copy"]');
      a &&
        a.addEventListener("click", function () {
          y.result &&
            navigator.clipboard &&
            navigator.clipboard.writeText &&
            navigator.clipboard.writeText(y.result).then(function () {
              ((a.textContent = "✅ Copied"),
                setTimeout(function () {
                  a.textContent = "📋 Copy result";
                }, 1500));
            });
        });
    }
  }
  function Ut(t, e) {
    if (!e || !t) return s(t || "");
    var r = s(t),
      a = e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return r.replace(
      new RegExp("(" + a + ")", "gi"),
      '<mark style="background:color-mix(in srgb,var(--primary) 28%,transparent);color:var(--text-primary);border-radius:3px;padding:0 1px">$1</mark>'
    );
  }
  var pt = "";
  function Ge(t) {
    var e = t.filter(function (d) {
      return w[d.id] && w[d.id].status === "done";
    });
    if (!e.length) return null;
    var r = 0;
    e.forEach(function (d) {
      r += w[d.id].result.score;
    });
    var a = Math.round(r / e.length),
      i = e.slice().sort(function (d, c) {
        return w[d.id].result.score - w[c.id].result.score;
      }),
      n = i.slice(0, 3),
      o = {};
    e.forEach(function (d) {
      (w[d.id].result.missing || []).forEach(function (c) {
        o[c] = (o[c] || 0) + 1;
      });
    });
    var l = Object.keys(o)
      .sort(function (d, c) {
        return o[c] - o[d];
      })
      .slice(0, 4);
    return { avg: a, total: e.length, weakest: n, topMissing: l };
  }
  function Je(t) {
    var e = Ge(t),
      r = t.filter(function (o) {
        return !w[o.id] || w[o.id].status === "idle";
      }).length;
    if (!e)
      return (
        '<div class="crt-card" style="margin-top:.7rem"><div class="crt-mini-title" style="margin-bottom:.5rem">🏥 Portfolio Health</div><div class="crt-empty">' +
        (t.length
          ? "Analyze your certificates using the 🤖 Analyze button on each tile to see portfolio health."
          : "Add certificates to see portfolio health.") +
        "</div></div>"
      );
    var a =
        e.avg >= 75
          ? "var(--success,var(--success))"
          : e.avg >= 45
            ? "var(--warning)"
            : "var(--danger,var(--danger))",
      i = e.weakest
        .map(function (o) {
          var l = w[o.id].result.score,
            d =
              l >= 75
                ? "var(--success,var(--success))"
                : l >= 45
                  ? "var(--warning)"
                  : "var(--danger,var(--danger))";
          return (
            '<div style="display:flex;align-items:center;gap:.5rem;padding:.3rem 0;border-bottom:1px solid var(--border,rgba(148,163,184,.1))"><span style="flex:1;font-size:.75rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
            s(o.title || "Untitled") +
            '</span><span style="font-size:.72rem;font-weight:700;color:' +
            d +
            '">' +
            l +
            '</span><button type="button" class="crt-btn" style="font-size:.6rem;padding:.12rem .38rem" data-action="analyze" data-id="' +
            s(o.id) +
            '">Re-analyze</button></div>'
          );
        })
        .join(""),
      n = e.topMissing.length
        ? '<div style="margin-top:.5rem"><div class="crt-analysis-label">Common gaps across portfolio</div><div class="crt-analysis-tags" style="margin-top:.2rem">' +
          e.topMissing
            .map(function (o) {
              return (
                '<span class="crt-tag" style="background:color-mix(in srgb,var(--warning,var(--warning)) 14%,transparent);color:var(--warning);font-size:.65rem">⚠ ' +
                s(o) +
                "</span>"
              );
            })
            .join("") +
          "</div></div>"
        : "";
    return (
      '<div class="crt-card" style="margin-top:.7rem"><div class="crt-mini-title" style="margin-bottom:.6rem">🏥 Portfolio Health</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:.9rem;align-items:start"><div><div class="crt-analysis-label">Average strength (' +
      e.total +
      " analyzed" +
      (r ? ", " + r + " unanalyzed" : "") +
      ')</div><div class="crt-analysis-score-row" style="margin-top:.3rem"><div class="crt-analysis-score-bar"><div class="crt-analysis-score-fill" style="width:' +
      e.avg +
      "%;background:" +
      a +
      '"></div></div><span class="crt-analysis-score-num" style="color:' +
      a +
      '">' +
      e.avg +
      "</span></div>" +
      n +
      '</div><div><div class="crt-analysis-label">Weakest certificates (jump to fix)</div><div style="margin-top:.25rem">' +
      i +
      "</div></div></div></div>"
    );
  }
  function He(t) {
    var e = Le(t),
      r = f().getActiveReminders(),
      a = r.length
        ? '<div class="crt-renewal-list">' + r.slice(0, 6).map(qe).join("") + "</div>"
        : '<div class="crt-empty" style="padding:1.2rem">Nothing expiring soon. 🎉</div>';
    return (
      '<div class="crt-card"><div class="crt-section-head"><div><h3>🚀 Career Export &amp; Signals</h3><div class="crt-muted">Resume/LinkedIn-ready text, a certified-skills signal, and upcoming renewals.</div></div><button type="button" class="crt-btn" data-action="open-resume-export">📋 Export for Resume/LinkedIn</button></div><div class="crt-tools-grid"><div class="crt-tool-card"><div class="crt-mini-title">Certified Skills Signal</div><div class="crt-signal-row"><span class="crt-signal-num">' +
      e.totalCertificates +
      '</span><span>Total certificates</span></div><div class="crt-signal-row"><span class="crt-signal-num">' +
      e.certifiedSkillsWithActivity +
      '</span><span>Skills backed by DSA/CP activity</span></div><div class="crt-signal-row"><span class="crt-signal-num">' +
      e.verifiedCount +
      '</span><span>Verified credentials</span></div><div class="crt-muted" style="margin-top:.4rem">Saved to localStorage (' +
      Tt +
      ') for Company Readiness / 50 LPA widgets.</div></div><div class="crt-tool-card"><div class="crt-mini-title">Renewal Watch</div>' +
      a +
      "</div></div></div>"
    );
  }
  var N = { style: "resume" };
  function We() {
    var t = document.getElementById("crt-export-modal");
    return (
      t ||
      ((t = document.createElement("div")),
      (t.id = "crt-export-modal"),
      (t.className = "crt-modal"),
      t.setAttribute("data-open", "false"),
      (t.innerHTML =
        '<div class="crt-dialog" role="dialog" aria-modal="true"><div class="crt-dialog-head"><h3>Export for Resume / LinkedIn</h3><button type="button" class="crt-close" id="crt-export-close">✕</button></div><div class="crt-dialog-body"><div class="crt-toolbar" style="margin-bottom:.7rem"><button type="button" class="crt-btn" id="crt-export-style-resume">Resume bullets</button><button type="button" class="crt-btn" id="crt-export-style-linkedin">LinkedIn entries</button><button type="button" class="crt-btn crt-btn-primary" id="crt-export-copy">📋 Copy</button><button type="button" class="crt-btn" id="crt-export-download">⬇ Download .txt</button></div><textarea class="crt-copytext" id="crt-export-text" readonly rows="14"></textarea><div class="crt-muted" style="margin-top:.5rem">Only "Include in portfolio" certificates are exported.</div></div></div>'),
      document.body.appendChild(t),
      t.addEventListener("click", function (e) {
        e.target === t && Mt();
      }),
      t.querySelector("#crt-export-close").addEventListener("click", Mt),
      t.querySelector("#crt-export-style-resume").addEventListener("click", function () {
        ((N.style = "resume"), ft());
      }),
      t.querySelector("#crt-export-style-linkedin").addEventListener("click", function () {
        ((N.style = "linkedin"), ft());
      }),
      t.querySelector("#crt-export-copy").addEventListener("click", Ke),
      t.querySelector("#crt-export-download").addEventListener("click", Xe),
      t)
    );
  }
  function ft() {
    var t = document.getElementById("crt-export-modal");
    if (t) {
      var e = f().exportResumeLines(N.style),
        r =
          N.style === "linkedin"
            ? `

`
            : `
`;
      ((t.querySelector("#crt-export-text").value = e.length
        ? e.join(r)
        : 'No certificates marked "Include in portfolio" yet.'),
        t
          .querySelector("#crt-export-style-resume")
          .classList.toggle("crt-btn-primary", N.style === "resume"),
        t
          .querySelector("#crt-export-style-linkedin")
          .classList.toggle("crt-btn-primary", N.style === "linkedin"));
    }
  }
  function Ye() {
    var t = We();
    ((N.style = "resume"), ft(), t.setAttribute("data-open", "true"));
  }
  function Mt() {
    var t = document.getElementById("crt-export-modal");
    t && t.setAttribute("data-open", "false");
  }
  function Ke() {
    var t = document.getElementById("crt-export-text");
    if (t) {
      var e = document.getElementById("crt-export-copy"),
        r = function (a) {
          e &&
            ((e.textContent = a ? "✅ Copied" : "⚠ Copy failed"),
            setTimeout(function () {
              e.textContent = "📋 Copy";
            }, 1500));
        };
      navigator.clipboard && navigator.clipboard.writeText
        ? navigator.clipboard
            .writeText(t.value)
            .then(function () {
              r(!0);
            })
            .catch(function () {
              Ft(t, r);
            })
        : Ft(t, r);
    }
  }
  function Ft(t, e) {
    try {
      (t.focus(), t.select(), e(!!document.execCommand("copy")));
    } catch {
      e(!1);
    }
  }
  function Xe() {
    var t = document.getElementById("crt-export-text");
    if (t) {
      var e = new Blob([t.value], { type: "text/plain" }),
        r = URL.createObjectURL(e),
        a = document.createElement("a");
      ((a.href = r),
        (a.download = "certificates-" + N.style + ".txt"),
        document.body.appendChild(a),
        a.click(),
        document.body.removeChild(a),
        setTimeout(function () {
          URL.revokeObjectURL(r);
        }, 5e3));
    }
  }
  function Ve(t) {
    if (t.expiryDate) {
      var e = ot(t.expiryDate);
      if (e !== null && e < 0) return '<span class="crt-badge danger">Expired</span>';
      if (e !== null && e <= 60) return '<span class="crt-badge warn">Expires in ' + e + "d</span>";
    }
    return '<span class="crt-badge">' + s(t.category) + "</span>";
  }
  function Gt(t) {
    if (!t.fileId)
      return (
        '<button type="button" class="crt-btn" data-action="upload" data-id="' +
        s(t.id) +
        '">📎 Attach certificate file</button>'
      );
    var e = f();
    return (
      '<div class="crt-file-line"><span>' +
      (t.fileType === "application/pdf" ? "📄" : "🖼️") +
      '</span><span class="name" title="' +
      s(t.fileName) +
      '">' +
      s(t.fileName) +
      '</span><span class="crt-muted">' +
      s(e.formatBytes(t.fileSize)) +
      '</span><button type="button" class="crt-icon-btn" data-action="preview"  data-id="' +
      s(t.id) +
      '" title="Preview">👁️</button><button type="button" class="crt-icon-btn" data-action="download" data-id="' +
      s(t.id) +
      '" title="Download">⬇️</button><button type="button" class="crt-icon-btn" data-action="replace"  data-id="' +
      s(t.id) +
      '" title="Replace">🔁</button><button type="button" class="crt-icon-btn danger" data-action="remove-file" data-id="' +
      s(t.id) +
      '" title="Remove file">✕</button></div>'
    );
  }
  function Qe(t) {
    var e = t.expiryDate ? ot(t.expiryDate) : null,
      r = w[t.id],
      a = r && r.status !== "idle";
    return (
      '<div class="crt-tile" data-cert-id="' +
      s(t.id) +
      '" data-expiring="' +
      (e !== null && e >= 0 && e <= 60) +
      '" data-expired="' +
      (e !== null && e < 0) +
      '" data-pinned="' +
      !!t.pinned +
      '" data-selected="' +
      !!(x && x[t.id]) +
      '" data-bulk-mode="' +
      I +
      '">' +
      (I
        ? '<input type="checkbox" class="crt-tile-checkbox" data-action="bulk-toggle" data-id="' +
          s(t.id) +
          '"' +
          (x && x[t.id] ? " checked" : "") +
          " />"
        : "") +
      (r && r.status === "done" && r.result
        ? (function () {
            var i = r.result.score,
              n =
                i >= 75
                  ? "var(--success,var(--success))"
                  : i >= 45
                    ? "var(--warning)"
                    : "var(--danger,var(--danger))";
            return (
              '<div style="display:flex;align-items:center;gap:.35rem;margin-bottom:.3rem"><div class="crt-analysis-score-bar" style="height:4px"><div class="crt-analysis-score-fill" style="width:' +
              i +
              "%;background:" +
              n +
              '"></div></div><span style="font-size:.62rem;color:' +
              n +
              ';font-weight:700">' +
              i +
              "</span></div>"
            );
          })()
        : "") +
      '<div class="crt-tile-top"><div><h4>' +
      Ut(t.title || "Untitled certificate", pt) +
      '</h4><div class="crt-issuer">' +
      Ut(t.issuer, pt) +
      '</div></div><div style="display:flex;gap:.2rem;align-items:flex-start">' +
      Ve(t) +
      '<button type="button" class="crt-pin-btn" data-action="pin" data-id="' +
      s(t.id) +
      '" data-pinned="' +
      !!t.pinned +
      '" title="' +
      (t.pinned ? "Unpin" : "Pin to top") +
      '">' +
      (t.pinned ? "📌" : "📍") +
      "</button></div></div>" +
      zt(t) +
      '<div class="crt-meta">' +
      (t.issueDate ? "<span>Issued " + s(j(t.issueDate)) + "</span>" : "") +
      (t.expiryDate
        ? "<span>Expires " + s(j(t.expiryDate)) + "</span>"
        : "<span>No expiry</span>") +
      (t.credentialId ? "<span>ID: " + s(t.credentialId) + "</span>" : "") +
      "</div>" +
      (t.tags && t.tags.length
        ? '<div class="crt-tags">' +
          t.tags
            .map(function (i) {
              return '<span class="crt-tag">' + s(i) + "</span>";
            })
            .join("") +
          "</div>"
        : "") +
      (t.description ? '<div class="crt-desc">' + s(t.description) + "</div>" : "") +
      (t.renewalEffort
        ? '<div class="crt-renewal-note">🔁 Renewal: ' + s(t.renewalEffort) + "</div>"
        : "") +
      (t.credentialUrl
        ? '<div style="display:flex;align-items:center;gap:.4rem;flex-wrap:wrap;margin-bottom:.1rem"><a class="crt-muted" href="' +
          s(t.credentialUrl) +
          '" target="_blank" rel="noopener noreferrer">🔗 Credential link</a><button type="button" class="crt-btn" style="font-size:.63rem;padding:.14rem .42rem" data-action="open-url" data-id="' +
          s(t.id) +
          '" data-url="' +
          s(t.credentialUrl) +
          '">Open ↗</button></div>'
        : "") +
      Gt(t) +
      '<div class="crt-tile-actions"><button type="button" class="crt-portfolio-toggle" data-action="portfolio-toggle" data-id="' +
      s(t.id) +
      '" data-in="' +
      t.includeInPortfolio +
      '" title="' +
      (t.includeInPortfolio ? "Remove from portfolio" : "Add to portfolio") +
      '">' +
      (t.includeInPortfolio ? "★ Portfolio" : "☆ Portfolio") +
      '</button><button type="button" class="crt-btn crt-analyze-btn" data-action="analyze" data-id="' +
      s(t.id) +
      '" title="AI: score, missing fields, suggested tags, resume blurb">🤖 Analyze</button><button type="button" class="crt-btn crt-analyze-btn" data-action="interview-prep" data-id="' +
      s(t.id) +
      '" title="Generate interview Q&As for this cert" style="border-color:color-mix(in srgb,var(--success,var(--success)) 50%,transparent);color:var(--success,var(--success))">🎤 Prep</button>' +
      (y.open && y.ids.indexOf(t.id) < 0 && y.ids.length < 3
        ? '<button type="button" class="crt-btn" style="font-size:.63rem;padding:.14rem .42rem;border-color:color-mix(in srgb,var(--warning) 50%,transparent);color:var(--warning)" data-action="compare-add" data-id="' +
          s(t.id) +
          '">+ Compare</button>'
        : "") +
      (y.open && y.ids.indexOf(t.id) >= 0
        ? '<span style="font-size:.63rem;color:var(--warning);padding:.14rem .3rem">⚡ In compare</span>'
        : "") +
      '<button type="button" class="crt-icon-btn" data-action="edit"   data-id="' +
      s(t.id) +
      '" title="Edit">✏️ Edit</button><button type="button" class="crt-icon-btn danger" data-action="delete" data-id="' +
      s(t.id) +
      '" title="Delete">🗑️</button></div><div class="crt-notes-section">' +
      Te(t) +
      '</div><div class="crt-analysis-panel" id="crt-analysis-' +
      s(t.id) +
      '"' +
      (a ? "" : ' style="display:none"') +
      ">" +
      (a ? Lt(t.id) : "") +
      "</div></div>"
    );
  }
  function gt(t) {
    var e = f(),
      r = e
        .getAllCategories()
        .map(function (a) {
          return (
            '<option value="' + s(a) + '"' + (a === t ? " selected" : "") + ">" + s(a) + "</option>"
          );
        })
        .join("");
    return (
      (r +=
        '<option value="' +
        D +
        '"' +
        (t === D ? " selected" : "") +
        ">+ Custom category…</option>"),
      r
    );
  }
  function $e(t) {
    var e = f(),
      r = '<option value="all"' + (t === "all" ? " selected" : "") + ">All categories</option>";
    return (
      (r += e
        .getAllCategories()
        .map(function (a) {
          return (
            '<option value="' + s(a) + '"' + (a === t ? " selected" : "") + ">" + s(a) + "</option>"
          );
        })
        .join("")),
      r
    );
  }
  function Jt(t, e) {
    var r = (e.query || "").trim().toLowerCase(),
      a = e.category || "all",
      i = t.filter(function (o) {
        if (a !== "all" && o.category !== a) return !1;
        if (!r) return !0;
        var l = [o.title, o.issuer, o.credentialId, (o.tags || []).join(" ")]
          .join(" ")
          .toLowerCase();
        return l.indexOf(r) >= 0;
      }),
      n = e.sort || "recent";
    return (
      i.sort(function (o, l) {
        if (!!o.pinned != !!l.pinned) return o.pinned ? -1 : 1;
        if (n === "title") return o.title.localeCompare(l.title);
        if (n === "issuer") return o.issuer.localeCompare(l.issuer);
        if (n === "expiry") {
          var d = o.expiryDate ? new Date(o.expiryDate).getTime() : 1 / 0,
            c = l.expiryDate ? new Date(l.expiryDate).getTime() : 1 / 0;
          return d - c;
        }
        return new Date(l.updatedAt) - new Date(o.updatedAt);
      }),
      i
    );
  }
  var Ht = "arise-certificates-collapsed-categories-v1";
  function Wt() {
    var t = H(Ht, []);
    return Array.isArray(t) ? t : [];
  }
  function mt(t) {
    try {
      localStorage.setItem(Ht, JSON.stringify(t));
    } catch {}
  }
  function Ze(t) {
    var e = {},
      r = [];
    return (
      t.forEach(function (a) {
        var i = a.category || "Other";
        (e[i] || ((e[i] = []), r.push(i)), e[i].push(a));
      }),
      r.sort(function (a, i) {
        return a.localeCompare(i);
      }),
      r.map(function (a) {
        return { category: a, items: e[a] };
      })
    );
  }
  function Yt(t, e) {
    if (!t.length)
      return '<div class="crt-empty">No certificates yet. Click "+ Add Certificate" to add your first one.</div>';
    var r = Wt(),
      a = "crt-grid" + (e === "list" ? " crt-list-view" : "");
    return Ze(t)
      .map(function (i) {
        var n = r.indexOf(i.category) >= 0;
        return (
          '<div class="crt-category-section"><div class="crt-category-section-head" data-action="toggle-category" data-category="' +
          s(i.category) +
          '"><span class="crt-category-chevron" data-collapsed="' +
          n +
          '">▸</span><h4>' +
          s(i.category) +
          '</h4><span class="crt-category-count">' +
          i.items.length +
          '</span><button type="button" class="crt-icon-btn crt-category-isolate" data-action="isolate-category" data-category="' +
          s(i.category) +
          '" title="Show only this category">⊙</button></div><div class="' +
          a +
          '"' +
          (n ? ' style="display:none"' : "") +
          ">" +
          i.items.map(Qe).join("") +
          "</div></div>"
        );
      })
      .join("");
  }
  function tr(t) {
    if (!t.length) return '<div class="crt-empty">Add certificates to see a breakdown.</div>';
    var e = {},
      r = t.length;
    t.forEach(function (i) {
      e[i.category] = (e[i.category] || 0) + 1;
    });
    var a = Object.keys(e).sort(function (i, n) {
      return e[n] - e[i] || i.localeCompare(n);
    });
    return (
      '<div class="crt-category-breakdown">' +
      a
        .map(function (i) {
          var n = e[i],
            o = Math.round((n / r) * 100);
          return (
            '<div class="crt-category-breakdown-row"><span class="crt-category-breakdown-label" title="' +
            s(i) +
            '">' +
            s(i) +
            '</span><div class="crt-category-breakdown-bar"><div class="crt-category-breakdown-fill" style="width:' +
            o +
            '%"></div></div><span class="crt-category-breakdown-count">' +
            n +
            " (" +
            o +
            "%)</span></div>"
          );
        })
        .join("") +
      "</div>"
    );
  }
  var P = !1;
  function er(t) {
    var e = f(),
      r = e.load().settings,
      a = {};
    t.forEach(function (o) {
      a[o.category] = (a[o.category] || 0) + 1;
    });
    var i = r.customCategories.slice().sort(function (o, l) {
        return o.localeCompare(l);
      }),
      n = i.length
        ? i
            .map(function (o) {
              var l = a[o] || 0;
              return (
                '<div class="crt-category-manage-row"><span class="crt-category-manage-name">' +
                s(o) +
                '</span><span class="crt-muted">' +
                l +
                " cert" +
                (l === 1 ? "" : "s") +
                '</span><button type="button" class="crt-btn" data-action="rename-category" data-category="' +
                s(o) +
                '">Rename</button><button type="button" class="crt-btn" data-action="delete-category" data-category="' +
                s(o) +
                '">Delete</button></div>'
              );
            })
            .join("")
        : '<div class="crt-empty">No custom categories yet.</div>';
    return (
      '<div class="crt-modal" id="crt-manage-categories-modal" data-open="' +
      (P ? "true" : "false") +
      `"><div class="crt-dialog" role="dialog" aria-modal="true" style="width:min(480px,100%)"><div class="crt-dialog-head"><h3>🏷️ Manage Custom Categories</h3><button type="button" class="crt-close" data-action="close-manage-categories">✕</button></div><div class="crt-dialog-body"><div class="crt-muted" style="margin-bottom:.7rem">Built-in categories can't be renamed or deleted. Deleting a custom category moves its certificates to "Other".</div><div class="crt-category-manage-list">` +
      n +
      "</div></div></div></div>"
    );
  }
  function Nr() {
    ((P = !0), u());
  }
  function rr() {
    ((P = !1), u());
  }
  function ar() {
    var t = document.getElementById("crt-manage-categories-modal");
    t &&
      (t.querySelectorAll('[data-action="close-manage-categories"]').forEach(function (e) {
        e.addEventListener("click", rr);
      }),
      t.querySelectorAll('[data-action="rename-category"]').forEach(function (e) {
        e.addEventListener("click", function () {
          var r = e.getAttribute("data-category"),
            a = window.prompt('Rename "' + r + '" to:', r);
          if (a != null) {
            if (((a = a.trim()), !a)) {
              alert("Category name cannot be empty.");
              return;
            }
            var i = f().renameCategory(r, a);
            if (!i.ok) {
              alert(i.reason || "Could not rename.");
              return;
            }
            u();
          }
        });
      }),
      t.querySelectorAll('[data-action="delete-category"]').forEach(function (e) {
        e.addEventListener("click", function () {
          var r = e.getAttribute("data-category");
          if (window.confirm('Delete category "' + r + '"? Certificates will move to "Other".')) {
            var a = f().deleteCustomCategory(r, "Other");
            if (!a.ok) {
              alert(a.reason || "Could not delete.");
              return;
            }
            u();
          }
        });
      }));
  }
  function ir() {
    if (!I) return "";
    var t = Object.keys(x).filter(function (e) {
      return x[e];
    }).length;
    return (
      '<div class="crt-bulk-bar"><strong>' +
      t +
      ' selected</strong><button type="button" class="crt-btn" data-action="bulk-select-all">Select all</button><button type="button" class="crt-btn" data-action="bulk-deselect-all">Deselect all</button><button type="button" class="crt-btn" data-action="bulk-portfolio-on">★ Add to portfolio</button><button type="button" class="crt-btn" data-action="bulk-portfolio-off">☆ Remove from portfolio</button><button type="button" class="crt-btn" style="color:var(--warning);border-color:color-mix(in srgb,var(--warning) 50%,transparent)" data-action="bulk-compare" title="AI-compare selected for a role">⚡ Compare</button><button type="button" class="crt-btn crt-btn-primary" data-action="bulk-export">⬇ Export selected</button><button type="button" class="crt-btn" data-action="bulk-delete" style="margin-left:auto;color:var(--danger,var(--danger));border-color:var(--danger,var(--danger))">🗑 Delete selected</button><button type="button" class="crt-btn" data-action="bulk-exit">✕ Exit bulk</button></div>'
    );
  }
  function u() {
    if (m) {
      var t = f();
      if (!t) {
        m.innerHTML =
          '<div class="crt-empty">Certificates storage failed to load. Please refresh.</div>';
        return;
      }
      var e = t.load(),
        r = e.certificates,
        a = Jt(r, e.settings),
        i = jt(r);
      ((pt = (e.settings.query || "").trim().toLowerCase()),
        (m.innerHTML =
          '<div class="crt"><div class="crt-card crt-head"><div><h2>🎓 Certificates</h2><div class="crt-muted">Track courses, competitions, and credentials — AI-powered.</div></div><div class="crt-head-actions"><button type="button" class="crt-btn" data-action="open-data-io" title="Backup and restore all certificates">💾 Backup</button><button type="button" class="crt-btn" data-action="open-smart-import" title="Paste text, AI extracts certificates">🤖 Smart Import</button><button type="button" class="crt-btn" data-action="dupe-check" title="Find duplicate certificates">🔍 Dupes</button><button type="button" class="crt-btn" data-action="bulk-enter" title="Select multiple certificates">☑ Bulk</button><button type="button" class="crt-btn" data-action="quick-add" title="Drop a file, confirm the title, done">⚡ Quick Add</button><button type="button" class="crt-btn crt-btn-primary" data-action="add">+ Add</button></div></div><div class="crt-card crt-stats"><div class="crt-stat"><strong>' +
          i.total +
          '</strong><span>Total</span></div><div class="crt-stat"><strong>' +
          i.categories +
          '</strong><span>Categories</span></div><div class="crt-stat"><strong>' +
          i.verified +
          '</strong><span>Verified</span></div><div class="crt-stat"><strong>' +
          i.pinned +
          '</strong><span>Pinned</span></div><div class="crt-stat"><strong>' +
          i.expiring +
          '</strong><span>Expiring soon</span></div><div class="crt-stat"><strong>' +
          i.expired +
          "</strong><span>Expired</span></div></div>" +
          re() +
          et(
            "certificates",
            '<div class="crt-card">' +
              ir() +
              '<div class="crt-toolbar"><input type="search" placeholder="Search certificates…" data-role="search" value="' +
              s(e.settings.query || "") +
              '" /><select data-role="category-filter" aria-label="Filter by category">' +
              $e(e.settings.category) +
              '</select><button type="button" class="crt-btn" data-action="manage-categories" title="Rename or delete custom categories">🏷️ Categories</button><button type="button" class="crt-btn" data-action="collapse-all-categories">▸ Collapse all</button><button type="button" class="crt-btn" data-action="expand-all-categories">▾ Expand all</button><div class="crt-view-toggle" role="group" aria-label="Certificate layout"><button type="button" class="crt-btn' +
              (e.settings.viewMode !== "list" ? " crt-btn-active" : "") +
              '" data-action="view-grid" aria-label="Grid view" aria-pressed="' +
              (e.settings.viewMode !== "list") +
              '">' +
              (window.AriseIcons ? window.AriseIcons.svg("grid") : "▦") +
              '</button><button type="button" class="crt-btn' +
              (e.settings.viewMode === "list" ? " crt-btn-active" : "") +
              '" data-action="view-list" aria-label="List view" aria-pressed="' +
              (e.settings.viewMode === "list") +
              '">' +
              (window.AriseIcons ? window.AriseIcons.svg("rows") : "☰") +
              '</button></div><select data-role="sort" aria-label="Sort certificates"><option value="recent"' +
              (e.settings.sort === "recent" ? " selected" : "") +
              '>Recently updated</option><option value="title"' +
              (e.settings.sort === "title" ? " selected" : "") +
              '>Title A–Z</option><option value="issuer"' +
              (e.settings.sort === "issuer" ? " selected" : "") +
              '>Issuer A–Z</option><option value="expiry"' +
              (e.settings.sort === "expiry" ? " selected" : "") +
              '>Expiry date</option></select></div><div data-role="grid" style="margin-top:.8rem">' +
              Yt(a, e.settings.viewMode) +
              "</div></div>"
          ) +
          et(
            "insights",
            '<div class="crt-card"><div class="crt-section-head"><div><h3>🧭 Insights &amp; Tools</h3><div class="crt-muted">Skill coverage, timeline, and portfolio export.</div></div><button type="button" class="crt-btn" data-action="export-portfolio">⬇ Export Portfolio</button></div><div class="crt-insights-grid"><div><div class="crt-mini-title">Skill Coverage</div>' +
              Ae() +
              '</div><div><div class="crt-mini-title">Timeline</div>' +
              ze(r) +
              '</div><div><div class="crt-mini-title">Category Breakdown</div>' +
              tr(r) +
              "</div></div></div>" +
              Je(r) +
              ke(r)
          ) +
          et("career", He(r)) +
          "</div>" +
          wr() +
          Ir() +
          er(r) +
          ge() +
          xe() +
          Ee() +
          Re() +
          Me() +
          Ne()),
        Kt(),
        lr(),
        or(),
        nr(),
        Er(),
        Lr(),
        ar(),
        me(),
        we(),
        Ce(),
        Se(),
        cr(),
        sr(),
        Oe(),
        _e(),
        Fe(),
        ae(),
        e.certificates.forEach(function (n) {
          w[n.id] && w[n.id].status !== "idle" && st(n.id);
          var o = Array.prototype.find.call(
            m.querySelectorAll("[data-verify-cert]"),
            function (node) {
              return node.getAttribute("data-verify-cert") === String(n.id);
            }
          );
          o && lt(o, n.id);
        }));
    }
  }
  function nr() {
    var t = m.querySelector('[data-action="open-resume-export"]');
    t && t.addEventListener("click", Ye);
  }
  function or() {
    var t = m.querySelector('[data-action="export-portfolio"]');
    t && t.addEventListener("click", De);
  }
  function cr() {
    m &&
      (m.querySelectorAll('[data-action="snooze-7"]').forEach(function (t) {
        t.addEventListener("click", function () {
          K(t.getAttribute("data-id"), 7);
        });
      }),
      m.querySelectorAll('[data-action="snooze-30"]').forEach(function (t) {
        t.addEventListener("click", function () {
          K(t.getAttribute("data-id"), 30);
        });
      }),
      m.querySelectorAll('[data-action="clear-snooze"]').forEach(function (t) {
        t.addEventListener("click", function () {
          (f().clearReminderSnooze(t.getAttribute("data-id")), u());
        });
      }));
  }
  function sr() {
    m &&
      m.querySelectorAll('[data-action="analyze"]').forEach(function (t) {
        t.addEventListener("click", function () {
          Xt(t.getAttribute("data-id"));
        });
      });
  }
  function lr() {
    var t = m.querySelector('[data-role="search"]'),
      e = m.querySelector('[data-role="category-filter"]'),
      r = m.querySelector('[data-role="sort"]'),
      a = f();
    (t &&
      t.addEventListener(
        "input",
        dr(function () {
          a.saveSettings({ query: t.value });
        }, 250)
      ),
      e &&
        e.addEventListener("change", function () {
          a.saveSettings({ category: e.value });
        }),
      r &&
        r.addEventListener("change", function () {
          a.saveSettings({ sort: r.value });
        }));
    function i(c, p) {
      var v = m.querySelector('[data-action="' + c + '"]');
      v && v.addEventListener("click", p);
    }
    (i("add", function () {
      V(null);
    }),
      i("quick-add", $t),
      i("manage-categories", function () {
        ((P = !0), u());
      }),
      i("dupe-check", fe),
      i("open-smart-import", ye),
      i("open-data-io", function () {
        ((B.open = !0), u());
      }),
      i("open-shortcuts", function () {
        ((T = !0), u());
      }),
      i("bulk-compare", function () {
        var c = Object.keys(x).filter(function (p) {
          return x[p];
        });
        if (c.length < 2) {
          alert("Select 2-3 certificates to compare.");
          return;
        }
        if (c.length > 3) {
          alert("Select at most 3 certificates to compare.");
          return;
        }
        Pe(c);
      }),
      i("bulk-enter", function () {
        ((I = !0), (x = {}), u());
      }),
      i("bulk-exit", function () {
        ((I = !1), (x = {}), u());
      }),
      i("bulk-select-all", function () {
        var c = a.load();
        (c.certificates.forEach(function (p) {
          x[p.id] = !0;
        }),
          u());
      }),
      i("bulk-deselect-all", function () {
        ((x = {}), u());
      }),
      i("bulk-portfolio-on", function () {
        (Object.keys(x).forEach(function (c) {
          x[c] && a.upsert({ id: c, includeInPortfolio: !0 });
        }),
          u());
      }),
      i("bulk-portfolio-off", function () {
        (Object.keys(x).forEach(function (c) {
          x[c] && a.upsert({ id: c, includeInPortfolio: !1 });
        }),
          u());
      }),
      i("bulk-export", function () {
        var c = Object.keys(x).filter(function ($) {
          return x[$];
        });
        if (!c.length) {
          alert("Select at least one certificate.");
          return;
        }
        var p = a.exportSelected(c),
          v = new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }),
          E = URL.createObjectURL(v),
          q = document.createElement("a");
        ((q.href = E),
          (q.download = "certificates-export.json"),
          document.body.appendChild(q),
          q.click(),
          document.body.removeChild(q),
          setTimeout(function () {
            URL.revokeObjectURL(E);
          }, 5e3));
      }),
      i("bulk-delete", function () {
        var c = Object.keys(x).filter(function (p) {
          return x[p];
        });
        if (!c.length) {
          alert("Select at least one certificate.");
          return;
        }
        window.confirm(
          "Delete " +
            c.length +
            " certificate" +
            (c.length === 1 ? "" : "s") +
            "? Cannot be undone."
        ) &&
          a.bulkRemove(c).then(function () {
            (c.forEach(function (p) {
              delete w[p];
            }),
              (I = !1),
              (x = {}),
              u());
          });
      }));
    var n = m.querySelector('[data-action="collapse-all-categories"]');
    n &&
      n.addEventListener("click", function () {
        var c = [];
        (m.querySelectorAll('[data-action="toggle-category"]').forEach(function (p) {
          c.push(p.getAttribute("data-category"));
        }),
          mt(c),
          u());
      });
    var o = m.querySelector('[data-action="expand-all-categories"]');
    o &&
      o.addEventListener("click", function () {
        (mt([]), u());
      });
    var l = m.querySelector('[data-action="view-grid"]');
    l &&
      l.addEventListener("click", function () {
        a.saveSettings({ viewMode: "grid" });
      });
    var d = m.querySelector('[data-action="view-list"]');
    d &&
      d.addEventListener("click", function () {
        a.saveSettings({ viewMode: "list" });
      });
  }
  function dr(t, e) {
    var r;
    return function () {
      var a = arguments,
        i = this;
      (clearTimeout(r),
        (r = setTimeout(function () {
          t.apply(i, a);
        }, e)));
    };
  }
  function Kt() {
    var t = m.querySelector('[data-role="grid"]');
    t &&
      (t.addEventListener("change", function (e) {
        var r = e.target.closest('[data-action="bulk-toggle"]');
        if (r) {
          var a = r.getAttribute("data-id");
          x[a] = r.checked;
          var i = t.querySelector('.crt-tile[data-cert-id="' + a + '"]');
          i && i.setAttribute("data-selected", String(r.checked));
          var n = m.querySelector(".crt-bulk-bar strong");
          n &&
            (n.textContent =
              Object.keys(x).filter(function (o) {
                return x[o];
              }).length + " selected");
        }
      }),
      t.addEventListener("click", function (e) {
        var r = e.target.closest('[data-action="isolate-category"]');
        if (r) {
          (e.stopPropagation(), f().saveSettings({ category: r.getAttribute("data-category") }));
          return;
        }
        var a = e.target.closest('[data-action="toggle-category"]');
        if (a) {
          var i = a.getAttribute("data-category"),
            n = Wt(),
            o = n.indexOf(i);
          (o >= 0 ? n.splice(o, 1) : n.push(i), mt(n), u());
          return;
        }
        var l = e.target.closest("[data-action]");
        if (l) {
          var d = l.getAttribute("data-action"),
            c = l.getAttribute("data-id");
          if (d === "edit") V(c);
          else if (d === "delete") ur(c);
          else if (d === "upload" || d === "replace") mr(c);
          else if (d === "remove-file") gr(c);
          else if (d === "preview") yr(c);
          else if (d === "download") br(c);
          else if (d === "pin") pr(c);
          else if (d === "portfolio-toggle") fr(c, l);
          else if (d === "analyze") Xt(c);
          else if (d === "verify") Dt(c);
          else if (d === "open-url") {
            var p = l.getAttribute("data-url");
            p && window.open(p, "_blank", "noopener,noreferrer");
          } else
            d === "snooze-7"
              ? K(c, 7)
              : d === "snooze-30"
                ? K(c, 30)
                : d === "interview-prep"
                  ? Be(c)
                  : d === "compare-add"
                    ? y.ids.indexOf(c) < 0 && y.ids.length < 3 && (y.ids.push(c), u())
                    : d === "close-shortcuts" && ((T = !1), u());
        }
      }));
  }
  function ur(t) {
    window.confirm(
      "Delete this certificate? This also removes its attached file and cannot be undone."
    ) && (f().remove(t), delete w[t], delete O[t], u());
  }
  function pr(t) {
    f().togglePin(t);
    var e = f(),
      r = e.load(),
      a = Jt(r.certificates, r.settings),
      i = m && m.querySelector('[data-role="grid"]');
    i &&
      ((i.innerHTML = Yt(a, r.settings.viewMode)),
      Kt(),
      r.certificates.forEach(function (l) {
        w[l.id] && w[l.id].status !== "idle" && st(l.id);
        var d = Array.prototype.find.call(
          m.querySelectorAll("[data-verify-cert]"),
          function (node) {
            return node.getAttribute("data-verify-cert") === String(l.id);
          }
        );
        d && lt(d, l.id);
      }));
    var n = jt(r.certificates),
      o = m && m.querySelector(".crt-stat:nth-child(4) strong");
    o && (o.textContent = n.pinned);
  }
  function fr(t, e) {
    var r = f().getById(t);
    if (r) {
      var a = !r.includeInPortfolio;
      (f().upsert({ id: t, includeInPortfolio: a }),
        e &&
          (e.setAttribute("data-in", String(a)),
          (e.textContent = a ? "★ Portfolio" : "☆ Portfolio")));
    }
  }
  function Xt(t) {
    var e = document.getElementById("crt-analysis-" + t);
    (e && (e.style.display = ""), pe(t));
  }
  function gr(t) {
    window.confirm("Remove the attached file from this certificate?") &&
      f()
        .detachFile(t)
        .then(u)
        .catch(function (e) {
          alert("Could not remove file: " + (e && e.message ? e.message : e));
        });
  }
  var L = null;
  function mr(t) {
    (L ||
      ((L = document.createElement("input")),
      (L.type = "file"),
      (L.accept = ".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"),
      (L.style.display = "none"),
      document.body.appendChild(L)),
      (L.onchange = function (e) {
        var r = e.target.files && e.target.files[0];
        ((L.value = ""), r && vr(t, r));
      }),
      L.click());
  }
  function vr(t, e) {
    var r = f(),
      a = r.validateFile(e);
    if (!a.ok) {
      alert(a.error);
      return;
    }
    var i = m.querySelector('.crt-tile[data-cert-id="' + t + '"]'),
      n = null;
    (i &&
      ((n = document.createElement("div")),
      (n.className = "crt-progress-track"),
      (n.innerHTML = '<div class="crt-progress-fill" style="width:0%"></div>'),
      i.appendChild(n)),
      r
        .attachFile(t, e, function (o) {
          n && (n.querySelector(".crt-progress-fill").style.width = o + "%");
        })
        .then(function () {
          u();
        })
        .catch(function (o) {
          (alert("Upload failed: " + (o && o.message ? o.message : o)), u());
        }));
  }
  function yr(t) {
    var e = f().getById(t);
    !e ||
      !e.fileId ||
      f()
        .getFileRecord(e.fileId)
        .then(function (r) {
          if (!r) return alert("File not found.");
          xr(e, r.blob);
        });
  }
  function br(t) {
    var e = f().getById(t);
    !e ||
      !e.fileId ||
      f()
        .getFileRecord(e.fileId)
        .then(function (r) {
          if (!r) return alert("File not found.");
          var a = URL.createObjectURL(r.blob),
            i = document.createElement("a");
          ((i.href = a),
            (i.download = r.name),
            document.body.appendChild(i),
            i.click(),
            document.body.removeChild(i),
            setTimeout(function () {
              URL.revokeObjectURL(a);
            }, 5e3));
        });
  }
  var X = null,
    crtLastFocus = null;
  function hr() {
    var t = document.getElementById("crt-preview-modal");
    return (
      t ||
      ((t = document.createElement("div")),
      (t.id = "crt-preview-modal"),
      (t.className = "crt-preview-modal"),
      t.setAttribute("aria-hidden", "true"),
      (t.innerHTML =
        '<div class="crt-preview-box" role="dialog" aria-modal="true" aria-labelledby="crt-preview-title"><div class="crt-preview-head"><span id="crt-preview-title">Preview</span><button type="button" class="crt-close" id="crt-preview-close" aria-label="Close certificate preview">✕</button></div><div class="crt-preview-body" id="crt-preview-body"></div></div>'),
      document.body.appendChild(t),
      t.addEventListener("click", function (e) {
        e.target === t && vt();
      }),
      t.querySelector("#crt-preview-close").addEventListener("click", vt),
      t.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
          event.stopPropagation();
          vt();
        }
      }),
      t)
    );
  }
  function xr(t, e) {
    crtLastFocus = document.activeElement;
    var r = hr(),
      a = r.querySelector("#crt-preview-body");
    r.querySelector("#crt-preview-title").textContent = t.title || t.fileName; // Imported attachment metadata is not proof of a safe document MIME.
    var image = (t.fileType || "").indexOf("image/") === 0;
    var mismatch =
      !image && e.type && !/^(application\/pdf|application\/octet-stream)$/i.test(e.type);
    if (image) {
      a.innerHTML =
        '<p role="status">Image certificates are stored with their original metadata but are not displayed in the app. Use Download to open ' +
        s(t.fileName) +
        " locally.</p>";
    } else {
      var i = URL.createObjectURL(new Blob([e], { type: "application/pdf" }));
      X = i;
      a.innerHTML = mismatch
        ? '<p role="alert">This file is not a PDF. Use Download to inspect it locally.</p>'
        : '<iframe sandbox="allow-scripts" referrerpolicy="no-referrer" src="' +
          i +
          '" title="' +
          s(t.fileName) +
          '"></iframe><p>If your browser cannot display the PDF, use Download to view it locally.</p>';
    }
    r.setAttribute("data-open", "true");
    r.setAttribute("aria-hidden", "false");
    r.querySelector("#crt-preview-close").focus();
  }
  function vt() {
    var t = document.getElementById("crt-preview-modal");
    if (t) {
      t.setAttribute("data-open", "false");
      t.setAttribute("aria-hidden", "true");
      crtLastFocus && crtLastFocus.isConnected && crtLastFocus.focus();
      crtLastFocus = null;
      var e = t.querySelector("#crt-preview-body");
      (e && (e.innerHTML = ""), X && (URL.revokeObjectURL(X), (X = null)));
    }
  }
  function wr() {
    return (
      '<div class="crt-modal" id="crt-form-modal" data-open="' +
      (h.form ? "true" : "false") +
      '"><div class="crt-dialog" role="dialog" aria-modal="true"><div class="crt-dialog-head"><h3>' +
      (h.editing ? "Edit Certificate" : "Add Certificate") +
      '</h3><button type="button" class="crt-close" data-action="close-form">✕</button></div><div class="crt-dialog-body">' +
      kr() +
      "</div></div></div>"
    );
  }
  function kr() {
    var t = f(),
      e = h.editing ? t.getById(h.editing) : null,
      r = e ? null : h.suggested,
      a = e || {
        title: (r && r.title) || "",
        issuer: (r && r.issuer) || "",
        category: "Certification",
        issueDate: "",
        expiryDate: "",
        credentialId: "",
        credentialUrl: "",
        description: "",
        tags: [],
        renewalEffort: ""
      };
    return (
      '<form id="crt-form"><div class="crt-form"><label class="crt-field crt-wide">Title<input type="text" name="title" required value="' +
      s(a.title) +
      '" placeholder="e.g. AWS Certified Cloud Practitioner" /></label><label class="crt-field">Issuer<input type="text" name="issuer" value="' +
      s(a.issuer) +
      '" placeholder="e.g. Amazon Web Services" /></label><div class="crt-field"><span>Category</span><div style="display:flex;gap:.4rem;align-items:center;flex-wrap:wrap"><select name="category" data-role="category-select" style="flex:1;min-width:120px">' +
      gt(a.category) +
      "</select>" +
      It(!1) +
      '</div><label class="crt-field crt-custom-category" data-role="custom-category-field" style="display:none;margin-top:.3rem">Custom category<input type="text" name="customCategory" data-role="custom-category-input" placeholder="e.g. Scholarship" /></label><div id="crt-ai-cat-banner">' +
      it(M, !1) +
      '</div></div><label class="crt-field">Issue date<input type="date" name="issueDate" value="' +
      s(a.issueDate) +
      '" /></label><label class="crt-field">Expiry date<input type="date" name="expiryDate" value="' +
      s(a.expiryDate) +
      '" /></label><label class="crt-field">Credential ID<input type="text" name="credentialId" value="' +
      s(a.credentialId) +
      '" /></label><label class="crt-field">Credential URL<input type="url" name="credentialUrl" value="' +
      s(a.credentialUrl) +
      '" placeholder="https://…" /></label><label class="crt-field crt-wide">Tags <span class="crt-muted">(comma separated)</span><input type="text" name="tags" value="' +
      s((a.tags || []).join(", ")) +
      '" placeholder="cloud, aws, 2026" /></label><label class="crt-field crt-wide">Description<textarea name="description">' +
      s(a.description) +
      '</textarea></label><label class="crt-field crt-wide">Renewal effort <span class="crt-muted">(optional)</span><input type="text" name="renewalEffort" value="' +
      s(a.renewalEffort || "") +
      '" placeholder="e.g. Retake exam (~$100), 3 sample projects" /></label><label class="crt-field crt-wide">Private notes <span class="crt-muted">(links, study resources, reminders — only visible here)</span><textarea name="notes" style="min-height:72px">' +
      s(a.notes || "") +
      '</textarea></label><div class="crt-field crt-wide"><span>Certificate file <span class="crt-muted">(PDF, PNG, JPG — up to 10MB)</span></span>' +
      Sr(e) +
      '</div><div class="crt-form-actions"><button type="button" class="crt-btn" data-action="close-form">Cancel</button><button type="submit" class="crt-btn crt-btn-primary">' +
      (h.editing ? "Save changes" : "Add certificate") +
      "</button></div></div></form>"
    );
  }
  function Sr(t) {
    var e = f(),
      r =
        t && t.fileId
          ? Gt(t)
          : S
            ? '<div class="crt-file-line"><span>' +
              (S.file.type === "application/pdf" ? "📄" : "🖼️") +
              '</span><span class="name">' +
              s(S.file.name) +
              '</span><span class="crt-muted">' +
              s(e.formatBytes(S.file.size)) +
              '</span><button type="button" class="crt-icon-btn danger" data-action="clear-pending" title="Remove">✕</button></div>'
            : "";
    return (
      (r || "") +
      '<div class="crt-dropzone" id="crt-dropzone" tabindex="0"><input type="file" id="crt-file-input" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" style="display:none" /><div class="crt-dropzone-text">Drag &amp; drop a file here, or <button type="button" class="crt-btn" id="crt-browse-btn">Browse</button></div><div class="crt-dropzone-sub">A clear filename auto-fills Title/Issuer · PDFs are scanned for issuer/date · AI can auto-categorize using the 🤖 button above</div></div><div class="crt-scan-hint" id="crt-pdf-scan-hint">' +
      s(Qt()) +
      '</div><div class="crt-progress-track" id="crt-form-progress" style="display:' +
      (A.active ? "block" : "none") +
      '"><div class="crt-progress-fill" style="width:' +
      A.pct +
      '%"></div></div><div class="crt-error' +
      (A.error ? " show" : "") +
      '" id="crt-form-error">' +
      s(A.error) +
      "</div>"
    );
  }
  var crtLastTriggerSel = null;
  function crtSaveTrigger() {
    var a = document.activeElement;
    if (!a || a === document.body) {
      crtLastTriggerSel = null;
      return;
    }
    if (a.id) {
      crtLastTriggerSel = "#" + a.id;
      return;
    }
    var act = a.getAttribute && a.getAttribute("data-action"),
      cid = a.getAttribute && a.getAttribute("data-id");
    crtLastTriggerSel = act
      ? '[data-action="' + act + '"]' + (cid ? '[data-id="' + cid + '"]' : "")
      : null;
  }
  function crtRestoreTrigger() {
    if (!crtLastTriggerSel) return;
    var sel = crtLastTriggerSel;
    crtLastTriggerSel = null;
    var el = (m && m.querySelector(sel)) || document.querySelector(sel);
    el && typeof el.focus == "function" && el.focus();
  }
  function V(t) {
    (crtSaveTrigger(),
      (h.editing = t || null),
      (h.form = !0),
      (h.suggested = null),
      (h.pdfScanStatus = ""),
      (S = null),
      (A = { active: !1, pct: 0, error: "" }),
      (M = { status: "idle", suggested: null, isNew: !1, reason: "" }),
      u());
    var fm = document.querySelector(
      '#crt-form-modal[data-open="true"] input, #crt-form-modal[data-open="true"] button'
    );
    fm && fm.focus();
  }
  function Q() {
    ((h.form = !1),
      (h.editing = null),
      (h.suggested = null),
      (h.pdfScanStatus = ""),
      (S = null),
      (A = { active: !1, pct: 0, error: "" }),
      (M = { status: "idle", suggested: null, isNew: !1, reason: "" }),
      u(),
      crtRestoreTrigger());
  }
  function Er() {
    var t = document.getElementById("crt-form-modal");
    if (t) {
      t.querySelectorAll('[data-action="close-form"]').forEach(function (p) {
        p.addEventListener("click", Q);
      });
      var e = t.querySelector("#crt-dropzone"),
        r = t.querySelector("#crt-file-input"),
        a = t.querySelector("#crt-browse-btn");
      e &&
        r &&
        a &&
        (a.addEventListener("click", function () {
          r.click();
        }),
        e.addEventListener("click", function (p) {
          p.target !== a && r.click();
        }),
        r.addEventListener("change", function () {
          (Vt(r.files && r.files[0]), (r.value = ""));
        }),
        e.addEventListener("dragover", function (p) {
          (p.preventDefault(), e.setAttribute("data-drag", "true"));
        }),
        e.addEventListener("dragleave", function () {
          e.setAttribute("data-drag", "false");
        }),
        e.addEventListener("drop", function (p) {
          (p.preventDefault(),
            e.setAttribute("data-drag", "false"),
            Vt(p.dataTransfer ? p.dataTransfer.files[0] : null));
        }));
      var i = t.querySelector('[data-action="clear-pending"]');
      i &&
        i.addEventListener("click", function () {
          ((S = null), u());
        });
      var n = t.querySelector('[data-role="category-select"]'),
        o = t.querySelector('[data-role="custom-category-field"]'),
        l = t.querySelector('[data-role="custom-category-input"]');
      n &&
        n.addEventListener("change", function () {
          var p = n.value === D;
          (o && (o.style.display = p ? "flex" : "none"), p && l && l.focus());
        });
      var d = t.querySelector(".crt-ai-cat-btn");
      (d &&
        d.addEventListener("click", function () {
          qt(!1);
        }),
        nt(!1));
      var c = t.querySelector("#crt-form");
      c &&
        c.addEventListener("submit", function (p) {
          (p.preventDefault(), Ar(c));
        });
    }
  }
  function Vt(t) {
    if (t) {
      var e = f(),
        r = e.validateFile(t);
      if (!r.ok) {
        ((A.error = r.error), u());
        return;
      }
      ((S = { file: t }), (A = { active: !1, pct: 0, error: "" }), (h.pdfScanStatus = ""));
      var a = kt(t.name);
      (a && (h.suggested = a),
        u(),
        t.type === "application/pdf" &&
          at() &&
          ((h.pdfScanStatus = "scanning"),
          yt(),
          Ct(t).then(function (i) {
            if (!(!S || S.file !== t)) {
              if (!i) {
                ((h.pdfScanStatus = "none"), yt());
                return;
              }
              Cr(i);
            }
          })));
    }
  }
  function Cr(t) {
    var e = document.getElementById("crt-form-modal"),
      r = e && e.querySelector('[name="issuer"]'),
      a = e && e.querySelector('[name="issueDate"]');
    (r && !r.value && t.issuer && (r.value = t.issuer),
      a && !a.value && t.issueDate && (a.value = t.issueDate),
      (h.pdfScanStatus = "found"),
      yt());
  }
  function Qt() {
    return h.pdfScanStatus === "scanning"
      ? "🔎 Scanning certificate text for issuer/date…"
      : h.pdfScanStatus === "found"
        ? "✅ Detected issuer/date from the certificate text — double-check the fields above."
        : "";
  }
  function yt() {
    var t = document.getElementById("crt-pdf-scan-hint");
    t && (t.textContent = Qt());
  }
  function qr(t) {
    var e = new FormData(t),
      r = (e.get("category") || "Certification").toString(),
      a = r === D ? (e.get("customCategory") || "").toString().trim() : r;
    return {
      title: (e.get("title") || "").toString().trim(),
      issuer: (e.get("issuer") || "").toString().trim(),
      category: a,
      issueDate: (e.get("issueDate") || "").toString(),
      expiryDate: (e.get("expiryDate") || "").toString(),
      credentialId: (e.get("credentialId") || "").toString().trim(),
      credentialUrl: (e.get("credentialUrl") || "").toString().trim(),
      description: (e.get("description") || "").toString(),
      tags: (e.get("tags") || "")
        .toString()
        .split(",")
        .map(function (i) {
          return i.trim();
        })
        .filter(Boolean),
      renewalEffort: (e.get("renewalEffort") || "").toString().trim(),
      notes: (e.get("notes") || "").toString()
    };
  }
  function Ar(t) {
    var e = f(),
      r = qr(t);
    if (!r.title) {
      alert("Please enter a title.");
      return;
    }
    if (!r.category) {
      alert("Please enter a custom category name.");
      return;
    }
    e.addCustomCategory(r.category);
    var a = !h.editing,
      i = h.editing ? Object.assign({ id: h.editing }, r) : r;
    a && (i.xpAwarded = !0);
    var n = e.upsert(i);
    if (a && window.__XP_ENGINE__ && typeof window.__XP_ENGINE__.certificateXP == "function")
      try {
        window.__XP_ENGINE__.certificateXP(n, "certificates-widget");
      } catch {}
    S
      ? ((A.active = !0),
        u(),
        e
          .attachFile(n.id, S.file, function (o) {
            A.pct = o;
            var l = document.querySelector("#crt-form-progress .crt-progress-fill");
            l && (l.style.width = o + "%");
          })
          .then(function () {
            ((S = null), Q());
          })
          .catch(function (o) {
            ((A = {
              active: !1,
              pct: 0,
              error: "Upload failed: " + (o && o.message ? o.message : o)
            }),
              u());
          }))
      : Q();
  }
  function Ir() {
    var t = f(),
      e = g.file
        ? '<div class="crt-file-line"><span>' +
          (g.file.type === "application/pdf" ? "📄" : "🖼️") +
          '</span><span class="name">' +
          s(g.file.name) +
          '</span><span class="crt-muted">' +
          s(t ? t.formatBytes(g.file.size) : "") +
          '</span><button type="button" class="crt-icon-btn danger" data-action="quick-clear-file" title="Remove">✕</button></div>'
        : "",
      r =
        g.pdfScanStatus === "scanning"
          ? "🔎 Scanning certificate text…"
          : g.pdfScanStatus === "found"
            ? "✅ Detected details from the certificate."
            : "";
    return (
      '<div class="crt-modal" id="crt-quickadd-modal" data-open="' +
      (g.open ? "true" : "false") +
      '"><div class="crt-dialog" role="dialog" aria-modal="true" style="width:min(460px,100%)"><div class="crt-dialog-head"><h3>⚡ Quick Add</h3><button type="button" class="crt-close" data-action="quick-close">✕</button></div><div class="crt-dialog-body"><form id="crt-quickadd-form"><div class="crt-form" style="grid-template-columns:1fr"><div class="crt-field crt-wide"><span>Certificate file <span class="crt-muted">(PDF, PNG, JPG — up to 10MB)</span></span>' +
      e +
      '<div class="crt-dropzone" id="crt-quickadd-dropzone" tabindex="0"><input type="file" id="crt-quickadd-file-input" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" style="display:none" /><div class="crt-dropzone-text">Drag &amp; drop a file here, or <button type="button" class="crt-btn" id="crt-quickadd-browse-btn">Browse</button></div><div class="crt-dropzone-sub">Title/issuer auto-fill from filename or PDF text.</div></div><div class="crt-scan-hint">' +
      s(r) +
      '</div></div><label class="crt-field crt-wide">Title<input type="text" name="title" required value="' +
      s(g.title) +
      '" placeholder="e.g. AWS Certified Cloud Practitioner" /></label><div class="crt-field"><span>Category</span><div style="display:flex;gap:.4rem;align-items:center;flex-wrap:wrap"><select name="category" data-role="quick-category-select" style="flex:1;min-width:120px">' +
      gt(g.category) +
      "</select>" +
      It(!0) +
      '</div><label class="crt-field crt-custom-category" data-role="quick-custom-category-field" style="display:' +
      (g.category === D ? "flex" : "none") +
      ';margin-top:.3rem">Custom category<input type="text" name="customCategory" data-role="quick-custom-category-input" value="' +
      s(g.customCategory) +
      '" placeholder="e.g. Scholarship" /></label><div id="crt-qa-ai-cat-banner">' +
      it(F, !0) +
      '</div></div><div class="crt-progress-track" id="crt-quickadd-progress" style="display:' +
      (C.active ? "block" : "none") +
      '"><div class="crt-progress-fill" style="width:' +
      C.pct +
      '%"></div></div><div class="crt-error' +
      (C.error ? " show" : "") +
      '">' +
      s(C.error) +
      '</div><div class="crt-quick-added' +
      (g.lastAdded ? " show" : "") +
      '">' +
      (g.lastAdded
        ? '✓ Added "' + s(g.lastAdded) + '". Drop the next file, or close when done.'
        : "") +
      '</div><div class="crt-form-actions"><button type="button" class="crt-btn" data-action="quick-close">Done</button><button type="submit" class="crt-btn crt-btn-primary">Add certificate</button></div></div></form></div></div></div>'
    );
  }
  function $t() {
    (crtSaveTrigger(),
      (g = {
        open: !0,
        file: null,
        title: "",
        category: "Certification",
        customCategory: "",
        issuer: "",
        issueDate: "",
        pdfScanStatus: "",
        lastAdded: null
      }),
      (C = { active: !1, pct: 0, error: "" }),
      (F = { status: "idle", suggested: null, isNew: !1, reason: "" }),
      u());
  }
  function Zt() {
    ((g = {
      open: !1,
      file: null,
      title: "",
      category: "Certification",
      customCategory: "",
      issuer: "",
      issueDate: "",
      pdfScanStatus: "",
      lastAdded: null
    }),
      (C = { active: !1, pct: 0, error: "" }),
      (F = { status: "idle", suggested: null, isNew: !1, reason: "" }),
      u(),
      crtRestoreTrigger());
  }
  function Lr() {
    var t = document.getElementById("crt-quickadd-modal");
    if (t) {
      t.querySelectorAll('[data-action="quick-close"]').forEach(function (v) {
        v.addEventListener("click", Zt);
      });
      var e = t.querySelector("#crt-quickadd-dropzone"),
        r = t.querySelector("#crt-quickadd-file-input"),
        a = t.querySelector("#crt-quickadd-browse-btn");
      e &&
        r &&
        a &&
        (a.addEventListener("click", function () {
          r.click();
        }),
        e.addEventListener("click", function (v) {
          v.target !== a && r.click();
        }),
        r.addEventListener("change", function () {
          (te(r.files && r.files[0]), (r.value = ""));
        }),
        e.addEventListener("dragover", function (v) {
          (v.preventDefault(), e.setAttribute("data-drag", "true"));
        }),
        e.addEventListener("dragleave", function () {
          e.setAttribute("data-drag", "false");
        }),
        e.addEventListener("drop", function (v) {
          (v.preventDefault(),
            e.setAttribute("data-drag", "false"),
            te(v.dataTransfer ? v.dataTransfer.files[0] : null));
        }));
      var i = t.querySelector('[data-action="quick-clear-file"]');
      i &&
        i.addEventListener("click", function () {
          ((g.file = null), u());
        });
      var n = t.querySelector('[name="title"]');
      n &&
        n.addEventListener("input", function () {
          g.title = n.value;
        });
      var o = t.querySelector('[data-role="quick-category-select"]'),
        l = t.querySelector('[data-role="quick-custom-category-field"]'),
        d = t.querySelector('[data-role="quick-custom-category-input"]');
      (o &&
        o.addEventListener("change", function () {
          g.category = o.value;
          var v = g.category === D;
          (l && (l.style.display = v ? "flex" : "none"), v && d && d.focus());
        }),
        d &&
          d.addEventListener("input", function () {
            g.customCategory = d.value;
          }));
      var c = t.querySelector(".crt-ai-cat-btn");
      (c &&
        c.addEventListener("click", function () {
          qt(!0);
        }),
        nt(!0));
      var p = t.querySelector("#crt-quickadd-form");
      p &&
        p.addEventListener("submit", function (v) {
          (v.preventDefault(), zr(p));
        });
    }
  }
  function te(t) {
    if (t) {
      var e = f(),
        r = e.validateFile(t);
      if (!r.ok) {
        ((C = { active: !1, pct: 0, error: r.error }), u());
        return;
      }
      ((g.file = t),
        (g.lastAdded = null),
        (g.pdfScanStatus = ""),
        (C = { active: !1, pct: 0, error: "" }));
      var a = kt(t.name);
      (a &&
        (!g.title && a.title && (g.title = a.title),
        !g.issuer && a.issuer && (g.issuer = a.issuer)),
        u());
      var i = document.getElementById("crt-quickadd-modal"),
        n = i && i.querySelector('[name="title"]');
      if ((n && (n.focus(), n.select()), t.type === "application/pdf" && at())) {
        g.pdfScanStatus = "scanning";
        var o = i && i.querySelector(".crt-scan-hint");
        (o && (o.textContent = "🔎 Scanning certificate text…"),
          Ct(t).then(function (l) {
            if (!(!g.file || g.file !== t)) {
              var d = document.getElementById("crt-quickadd-modal"),
                c = d && d.querySelector(".crt-scan-hint");
              if (!l) {
                ((g.pdfScanStatus = "none"), c && (c.textContent = ""));
                return;
              }
              (!g.issuer && l.issuer && (g.issuer = l.issuer),
                !g.issueDate && l.issueDate && (g.issueDate = l.issueDate),
                (g.pdfScanStatus = "found"),
                c && (c.textContent = "✅ Detected issuer/date from the certificate text."));
            }
          }));
      }
    }
  }
  function zr(t) {
    var e = f(),
      r = new FormData(t),
      a = (r.get("title") || "").toString().trim(),
      i = (r.get("category") || "Certification").toString(),
      n = i === D ? (r.get("customCategory") || "").toString().trim() : i;
    if (!a) {
      alert("Please enter a title.");
      return;
    }
    if (!n) {
      alert("Please enter a custom category name.");
      return;
    }
    e.addCustomCategory(n);
    var o = {
        title: a,
        category: n,
        issuer: g.issuer || "",
        issueDate: g.issueDate || "",
        xpAwarded: !0
      },
      l = e.upsert(o);
    if (window.__XP_ENGINE__ && typeof window.__XP_ENGINE__.certificateXP == "function")
      try {
        window.__XP_ENGINE__.certificateXP(l, "certificates-widget");
      } catch {}
    function d() {
      ((g.file = null),
        (g.title = ""),
        (g.issuer = ""),
        (g.issueDate = ""),
        (g.pdfScanStatus = ""),
        (g.lastAdded = a),
        (C = { active: !1, pct: 0, error: "" }),
        u());
      var p = document.getElementById("crt-quickadd-modal"),
        v = p && p.querySelector('[name="title"]');
      v && v.focus();
    }
    if (g.file) {
      var c = g.file;
      ((C.active = !0),
        u(),
        e
          .attachFile(l.id, c, function (p) {
            C.pct = p;
            var v = document.querySelector("#crt-quickadd-progress .crt-progress-fill");
            v && (v.style.width = p + "%");
          })
          .then(d)
          .catch(function (p) {
            ((C = {
              active: !1,
              pct: 0,
              error: "Upload failed: " + (p && p.message ? p.message : p)
            }),
              u());
          }));
    } else d();
  }
  var G = null,
    ee = !1;
  ((window.__mountCertificates = function (t) {
    if (t) {
      (de(),
        ue(),
        (m = t),
        (h = { editing: null, form: !1, previewUrl: null, suggested: null, pdfScanStatus: "" }),
        (G = function () {
          u();
        }));
      var e = f();
      (e && window.addEventListener(e.EVENT, G),
        !ee &&
          window.__ARISE_STORAGE_WATCH_BUS__ &&
          e &&
          ((ee = !0),
          window.__ARISE_STORAGE_WATCH_BUS__.watch(e.KEY, function () {
            u();
          })),
        je(),
        u());
    }
  }),
    (window.__unmountCertificates = function (t) {
      if (m === t) {
        var e = f();
        (G && e && window.removeEventListener(e.EVENT, G), (G = null), vt(), (m = null));
      }
    }));
})();
