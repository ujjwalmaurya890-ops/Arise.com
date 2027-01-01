(function () {
  function ariseIcon(name) {
    return window.AriseIcons ? window.AriseIcons.svg(name) : "";
  }
  if (!window.__ARISE_HABIT_HEATMAP__) {
    window.__ARISE_HABIT_HEATMAP__ = !0;
    var S = "studySessions",
      A = 864e5,
      H = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      b = null,
      w = null,
      E = null,
      p = "recent";
    ((window.__mountHabitHeatmap = function (t) {
      if (!t) return;
      b && window.__unmountHabitHeatmap(b);
      ((function () {
        if (!document.getElementById("habit-heatmap-style")) {
          var a = document.createElement("style");
          ((a.id = "habit-heatmap-style"),
            (a.textContent =
              ".hh-wrap{display:flex;flex-direction:column;gap:1rem;font-family:var(--font-body)}.hh-topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem}.hh-stats{display:flex;flex-wrap:wrap;gap:1.5rem}.hh-stat-value{font-family:'JetBrains Mono',monospace;font-size:1.3rem;font-weight:700;color:var(--text-primary)}.hh-stat-unit{font-size:.7rem;font-weight:600;color:var(--text-tertiary);margin-left:.15rem}.hh-stat-label{font-size:.68rem;text-transform:uppercase;letter-spacing:.05em;color:var(--text-tertiary);font-weight:600;margin-top:.15rem}.hh-year-picker{display:flex;flex-direction:column;gap:.25rem}.hh-year-picker label{font-size:.68rem;text-transform:uppercase;letter-spacing:.05em;color:var(--text-tertiary);font-weight:600}.hh-select{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:.4rem .6rem;font-size:.78rem;color:var(--text-primary)}.hh-select:focus{outline:none;border-color:var(--primary);box-shadow:0 0 0 3px color-mix(in srgb, var(--primary) 14%, transparent)}.hh-grid-scroll{overflow-x:auto;padding-bottom:.25rem}.hh-months{display:grid;gap:3px;margin-bottom:4px;min-width:max-content}.hh-month-label{font-size:.625rem;color:var(--text-tertiary);font-weight:600;white-space:nowrap}.hh-grid{display:grid;grid-auto-flow:column;gap:3px;min-width:max-content}.hh-cell{width:11px;height:11px;border-radius:3px;background:var(--surface-muted);display:inline-block;transition:transform var(--motion-micro,110ms) var(--ease-standard,cubic-bezier(0.2,0,0,1))}.hh-cell-pad{background:transparent;opacity:0}.hh-cell:hover{transform:scale(1.18);outline:1.5px solid var(--primary);outline-offset:1px}.hh-cell[data-level='0']{background:var(--surface-muted)}.hh-cell[data-level='1']{background:color-mix(in srgb, var(--chart-1) 25%, var(--surface-muted))}.hh-cell[data-level='2']{background:color-mix(in srgb, var(--chart-1) 50%, var(--surface-muted))}.hh-cell[data-level='3']{background:color-mix(in srgb, var(--chart-1) 75%, var(--surface-muted))}.hh-cell[data-level='4']{background:var(--chart-1)}@keyframes hh-cell-in{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:scale(1)}}.hh-legend{display:flex;align-items:center;gap:.35rem;font-size:.68rem;color:var(--text-tertiary)}.hh-legend-cell{opacity:1;animation:none;transform:none}.hh-empty{text-align:center;padding:1rem;color:var(--text-tertiary);font-size:.8rem;background:var(--surface-muted);border-radius:var(--radius-md);border:1px dashed var(--border)}.hh-monthly{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg);padding:1rem 1.15rem;box-shadow:var(--shadow-sm)}.hh-monthly-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.5rem;margin-bottom:.75rem}.hh-monthly-title{font-weight:700;font-size:.85rem;color:var(--text-primary)}.hh-pct{font-size:.72rem;font-weight:600}.hh-pct-up{color:var(--success)}.hh-pct-down{color:var(--danger)}.hh-pct-neutral{color:var(--text-tertiary)}.hh-monthly-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem}@media(max-width:480px){.hh-monthly-grid{grid-template-columns:1fr}}.hh-monthly-value{font-family:'JetBrains Mono',monospace;font-size:1.2rem;font-weight:700;color:var(--text-primary)}.hh-monthly-unit{font-size:.68rem;font-weight:600;color:var(--text-tertiary);margin-left:.2rem}.hh-monthly-label{font-size:.68rem;color:var(--text-tertiary);margin-top:.15rem}"),
            document.head.appendChild(a));
        }
      })(),
        (b = t),
        (E = N()),
        U(),
        b.addEventListener("change", J),
        window.addEventListener("storage", j),
        window.addEventListener("focus", g),
        document.addEventListener("visibilitychange", F),
        window.addEventListener("studySessions:updated", g),
        w && clearInterval(w),
        (w = null),
        window.__ARISE_STORAGE_WATCH_BUS__ && window.__ARISE_STORAGE_WATCH_BUS__.watch
          ? (t.__hhUnwatch && t.__hhUnwatch(),
            (t.__hhUnwatch = window.__ARISE_STORAGE_WATCH_BUS__.watch(S, g)))
          : (w = setInterval(function () {
              document.hidden || g();
            }, 4e3)));
    }),
      (window.__unmountHabitHeatmap = function (t) {
        t &&
          (t.__hhUnwatch && (t.__hhUnwatch(), delete t.__hhUnwatch),
          t.removeEventListener("change", J),
          window.removeEventListener("storage", j),
          window.removeEventListener("focus", g),
          document.removeEventListener("visibilitychange", F),
          window.removeEventListener("studySessions:updated", g),
          w && (clearInterval(w), (w = null)),
          (t.innerHTML = ""),
          b === t && (b = null));
      }),
      (window.__resetHabitHeatmap = function () {
        ((E = null), (p = "recent"));
      }));
  }
  function L(t) {
    return t.toISOString().split("T")[0];
  }
  function x(t, a) {
    return new Date(t.getTime() + a * A);
  }
  function C() {
    return (
      (t = new Date()),
      new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()))
    );
    var t;
  }
  function M(t) {
    return Math.round(10 * (Number(t) || 0)) / 10;
  }
  function O(t, a, l) {
    var T = a + "-" + String(l + 1).padStart(2, "0") + "-",
      c = 0,
      u = 0;
    return (
      Object.keys(t).forEach(function (m) {
        m.indexOf(T) === 0 && t[m] > 0 && ((c += t[m]), u++);
      }),
      { total: c, activeDays: u }
    );
  }
  function R() {
    return (function () {
      try {
        var t = localStorage.getItem(S);
        if (!t) return [];
        var a = JSON.parse(t);
        return Array.isArray(a) ? a : [];
      } catch {
        return [];
      }
    })();
  }
  function Y(t) {
    var a = "";
    return (
      t.forEach(function (l, T) {
        l.forEach(function (c) {
          var u,
            m,
            _ = c.inRange
              ? (u = c.minutes) <= 0
                ? 0
                : u <= 30
                  ? 1
                  : u <= 60
                    ? 2
                    : u <= 120
                      ? 3
                      : 4
              : -1,
            z = Math.min(10 * T, 480) + 2 * (c.dow || 0);
          if (_ < 0) a += "<span class='hh-cell hh-cell-pad'></span>";
          else {
            var I = c.date + (c.minutes > 0 ? ": " + M(c.minutes) + " min" : ": no study logged");
            a +=
              "<span class='hh-cell' data-level='" +
              _ +
              "' style='animation-delay:" +
              z +
              "ms' title='" +
              ((m = I),
              String(m ?? "").replace(/[&<>"']/g, function (k) {
                return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[k];
              }) + "'></span>");
          }
        });
      }),
      "<div class='hh-grid' style='grid-template-columns:repeat(" +
        t.length +
        ",11px);grid-template-rows:repeat(7,11px)'>" +
        a +
        "</div>"
    );
  }
  function Z(t) {
    return (
      "<div class='hh-monthly'><div class='hh-monthly-head'><span class='hh-monthly-title'>" +
      t.label +
      "</span>" +
      (function (a) {
        if (a === null) return "<span class='hh-pct hh-pct-neutral'>—</span>";
        if (a === "new") return "<span class='hh-pct hh-pct-up'>New this month</span>";
        var l = a >= 0;
        return (
          "<span class='hh-pct " +
          (l ? "hh-pct-up" : "hh-pct-down") +
          "'>" +
          (l ? "▲" : "▼") +
          " " +
          M(Math.abs(a)) +
          "% vs last month</span>"
        );
      })(t.pctChange) +
      "</div><div class='hh-monthly-grid'><div class='hh-monthly-item'><div class='hh-monthly-value'>" +
      Math.round(t.total) +
      "<span class='hh-monthly-unit'>min</span></div><div class='hh-monthly-label'>Total this month</div></div><div class='hh-monthly-item'><div class='hh-monthly-value'>" +
      t.activeDays +
      "</div><div class='hh-monthly-label'>Active days</div></div><div class='hh-monthly-item'><div class='hh-monthly-value'>" +
      M(t.avgPerDay) +
      "<span class='hh-monthly-unit'>min/day</span></div><div class='hh-monthly-label'>Daily average</div></div></div></div>"
    );
  }
  function U() {
    if (b) {
      var t,
        a,
        l = (function (n) {
          var e = {};
          return (
            n.forEach(function (r) {
              if (r && typeof r.date == "string") {
                var i = Number(r.minutes);
                !isFinite(i) || i <= 0 || (e[r.date] = (e[r.date] || 0) + i);
              }
            }),
            e
          );
        })(R()),
        T = Object.keys(l).filter(function (n) {
          return l[n] > 0;
        }).length,
        c = Array.from(
          new Set(
            Object.keys(l).map(function (n) {
              return n.slice(0, 4);
            })
          )
        )
          .map(Number)
          .filter(function (n) {
            return isFinite(n);
          })
          .sort(function (n, e) {
            return e - n;
          });
      if ((p !== "recent" && c.indexOf(Number(p)) === -1 && (p = "recent"), p === "recent"))
        t = x((a = C()), -370);
      else {
        var u = Number(p);
        ((t = new Date(Date.UTC(u, 0, 1))), (a = new Date(Date.UTC(u, 11, 31))));
        var m = C();
        a.getTime() > m.getTime() && (a = m);
      }
      var _ = (function (n) {
          var e = Object.keys(n)
            .filter(function (f) {
              return n[f] > 0;
            })
            .sort();
          if (e.length === 0) return { current: 0, longest: 0 };
          var r = {};
          e.forEach(function (f) {
            r[f] = !0;
          });
          for (var i = 1, s = 1, o = 1; o < e.length; o++) {
            var v = new Date(e[o - 1] + "T00:00:00Z"),
              d = new Date(e[o] + "T00:00:00Z");
            (Math.round((d.getTime() - v.getTime()) / A) === 1 ? s++ : (s = 1), s > i && (i = s));
          }
          var h = C();
          r[L(h)] || (h = x(h, -1));
          for (var D = 0; r[L(h)];) (D++, (h = x(h, -1)));
          return { current: D, longest: i };
        })(l),
        z = M(
          Object.keys(l).reduce(function (n, e) {
            return n + l[e];
          }, 0) / 60
        ),
        I = (function (n) {
          var e = C(),
            r = e.getUTCFullYear(),
            i = e.getUTCMonth(),
            s = e.getUTCDate(),
            o = O(n, r, i),
            v = O(n, i === 0 ? r - 1 : r, i === 0 ? 11 : i - 1),
            d = o.total / Math.max(1, s),
            h = null;
          return (
            // Only compare once the current month has logged minutes; a 0-min
            // month (e.g. day 1) would otherwise badge "▼ 100% vs last month".
            o.total > 0
              ? v.total > 0
                ? (h = ((o.total - v.total) / v.total) * 100)
                : (h = "new")
              : null,
            {
              label: H[i] + " " + r,
              total: o.total,
              activeDays: o.activeDays,
              avgPerDay: d,
              pctChange: h
            }
          );
        })(l),
        k = (function (n, e, r) {
          for (
            var i = x(e, -e.getUTCDay()),
              s = x(r, 6 - r.getUTCDay()),
              o = Math.round((s.getTime() - i.getTime()) / A) + 1,
              v = [],
              d = [],
              h = -1,
              D = [],
              f = 0;
            f < o;
            f++
          ) {
            var y = x(i, f),
              B = y.getTime() >= e.getTime() && y.getTime() <= r.getTime(),
              P = L(y),
              q = (B && n[P]) || 0;
            (d.length === 0 &&
              y.getUTCMonth() !== h &&
              ((h = y.getUTCMonth()), D.push({ weekIndex: v.length, label: H[y.getUTCMonth()] })),
              d.push({ date: P, minutes: q, inRange: B, dow: y.getUTCDay() }),
              d.length === 7 && (v.push(d), (d = [])));
          }
          return (d.length && v.push(d), { weeks: v, monthLabels: D });
        })(l, t, a);
      b.innerHTML =
        "<div class='hh-wrap'>" +
        (function (n, e, r) {
          var i = "";
          if (r.length > 1) {
            var s =
              "<option value='recent'" +
              (p === "recent" ? " selected" : "") +
              ">Last 12 months</option>";
            (r.forEach(function (o) {
              s +=
                "<option value='" +
                o +
                "'" +
                (p === String(o) ? " selected" : "") +
                ">" +
                o +
                "</option>";
            }),
              (i =
                "<div class='hh-year-picker'><label>View</label><select class='hh-select' data-action='select-year'>" +
                s +
                "</select></div>"));
          }
          return (
            "<div class='hh-topbar'><div class='hh-stats'><div class='hh-stat'><div class='hh-stat-value'>" +
            ariseIcon("flame") +
            " " +
            n.current +
            "<span class='hh-stat-unit'>d</span></div><div class='hh-stat-label'>Current streak</div></div><div class='hh-stat'><div class='hh-stat-value'>" +
            n.longest +
            "<span class='hh-stat-unit'>d</span></div><div class='hh-stat-label'>Longest streak</div></div><div class='hh-stat'><div class='hh-stat-value'>" +
            e +
            "<span class='hh-stat-unit'>h</span></div><div class='hh-stat-label'>Total logged</div></div></div>" +
            i +
            "</div>"
          );
        })(_, z, c) +
        "<div class='hh-grid-scroll'>" +
        (function (n, e) {
          var r = "",
            i = {};
          n.forEach(function (o) {
            i[o.weekIndex] = o.label;
          });
          for (var s = 0; s < e; s++)
            r +=
              "<span class='hh-month-label' style='grid-column:" +
              (s + 1) +
              "/" +
              (s + 2) +
              "'>" +
              (i[s] || "") +
              "</span>";
          return (
            "<div class='hh-months' style='grid-template-columns:repeat(" +
            e +
            ",11px)'>" +
            r +
            "</div>"
          );
        })(k.monthLabels, k.weeks.length) +
        Y(k.weeks) +
        "</div>" +
        (function () {
          for (var n = "", e = 0; e <= 4; e++)
            n += "<span class='hh-cell hh-legend-cell' data-level='" + e + "'></span>";
          return "<div class='hh-legend'><span>Less</span>" + n + "<span>More</span></div>";
        })() +
        (T > 0
          ? ""
          : "<div class='hh-empty'>No study sessions logged yet — start a Focus Timer session to begin building your streak.</div>") +
        Z(I) +
        "</div>";
    }
  }
  function N() {
    try {
      return localStorage.getItem(S) || "";
    } catch {
      return "";
    }
  }
  function g() {
    var t = N();
    t !== E && ((E = t), U());
  }
  function j(t) {
    (t && t.key && t.key !== S) || g();
  }
  function F() {
    document.visibilityState === "visible" && g();
  }
  function J(t) {
    var a = t.target;
    a.getAttribute && a.getAttribute("data-action") === "select-year" && ((p = a.value), U());
  }
})();
