(function () {
  if (!window.__ARISE_NOTES_APP__) {
    window.__ARISE_NOTES_APP__ = !0;
    var ee = "arise-notes-app-v1",
      H = [
        { id: "none", label: "No link" },
        { id: "dsa", label: "DSA Problem" },
        { id: "project", label: "Project" },
        { id: "study-log", label: "Study Log" },
        { id: "exam", label: "Exam / Subject" },
        { id: "interview", label: "Interview Prep" },
        { id: "other", label: "Other" }
      ],
      b = null,
      h = {
        js: {
          kw: /\b(function|return|const|let|var|if|else|for|while|switch|case|break|continue|new|class|extends|import|export|default|from|async|await|try|catch|finally|throw|typeof|instanceof|this|super|null|undefined|true|false|of|in|yield|static|get|set)\b/g,
          str: /(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g,
          com: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g,
          num: /\b(\d+(?:\.\d+)?)\b(?!\u0002)/g,
          fn: /\b([a-zA-Z_$][\w$]*)(?=\s*\()/g
        },
        py: {
          kw: /\b(def|return|import|from|as|if|elif|else|for|while|break|continue|class|try|except|finally|raise|with|lambda|None|True|False|and|or|not|in|is|yield|pass|global|nonlocal|async|await)\b/g,
          str: /("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g,
          com: /(#[^\n]*)/g,
          num: /\b(\d+(?:\.\d+)?)\b(?!\u0002)/g,
          fn: /\b([a-zA-Z_][\w]*)(?=\s*\()/g
        },
        html: {
          kw: /(&lt;\/?[a-zA-Z][\w-]*|\/?&gt;)/g,
          str: /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g,
          com: /(&lt;!--[\s\S]*?--&gt;)/g,
          num: /\b(\d+)\b(?!\u0002)/g,
          fn: /(?!)/g
        },
        css: {
          kw: /([.#]?[a-zA-Z-]+)(?=\s*\{|\s*:)/g,
          str: /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g,
          com: /(\/\*[\s\S]*?\*\/)/g,
          num: /\b(\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw)?)\b(?!\u0002)/g,
          fn: /(?!)/g
        },
        json: {
          kw: /\b(true|false|null)\b/g,
          str: /("(?:\\.|[^"\\])*")/g,
          com: /(?!)/g,
          num: /\b(-?\d+(?:\.\d+)?)\b(?!\u0002)/g,
          fn: /(?!)/g
        },
        bash: {
          kw: /\b(cd|ls|mkdir|rm|cp|mv|echo|export|sudo|npm|git|node|python|pip|cat|grep|chmod|curl)\b/g,
          str: /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g,
          com: /(#[^\n]*)/g,
          num: /\b(\d+)\b(?!\u0002)/g,
          fn: /(?!)/g
        }
      };
    ((h.javascript = h.js),
      (h.jsx = h.js),
      (h.ts = h.js),
      (h.tsx = h.js),
      (h.python = h.py),
      (h.sh = h.bash),
      (h.shell = h.bash));
    var F = null,
      o = null,
      _ = null,
      L = null,
      k = null,
      B = !1,
      M = null,
      Q = !1,
      T = !1,
      W = null,
      G = {};
    ((window.__mountNotesApp = function (e) {
      e &&
        ((function () {
          if (!document.getElementById("na-styles")) {
            var t = document.createElement("style");
            ((t.id = "na-styles"),
              (t.textContent =
                ".na-wrap{display:grid;grid-template-columns:270px 1fr;gap:1.25rem;min-height:640px}@media(max-width:860px){.na-wrap{grid-template-columns:1fr}.na-wrap[data-sidebar='closed'] .na-sidebar{display:none}}.na-sidebar{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg);box-shadow:var(--shadow-sm);display:flex;flex-direction:column;overflow:hidden;max-height:820px}.na-sidebar-head{padding:1rem 1rem .75rem;border-bottom:1px solid var(--border)}.na-title{font-family:var(--font-display);font-weight:800;font-size:1.2rem;color:var(--text-primary);display:flex;align-items:center;gap:.5rem;margin-bottom:.15rem}.na-subtitle{font-size:.76rem;color:var(--text-tertiary)}.na-search{margin-top:.75rem;position:relative}.na-search input{width:100%;padding:.55rem .7rem;border-radius:10px;border:1px solid var(--border);background:var(--surface-muted);color:var(--text-primary);font-size:.82rem}.na-search input:focus{outline:none;border-color:var(--primary)}.na-folders{padding:.6rem .6rem 0;border-bottom:1px solid var(--border)}.na-folders-label{display:flex;align-items:center;justify-content:space-between;padding:.2rem .4rem;font-size:.66rem;text-transform:uppercase;letter-spacing:.06em;color:var(--text-tertiary);font-weight:700}.na-icon-btn{background:transparent;border:none;color:var(--text-tertiary);cursor:pointer;font-size:.95rem;padding:.2rem .4rem;border-radius:8px;line-height:1}.na-icon-btn:hover{background:var(--surface-hover);color:var(--text-primary)}.na-folder-list{list-style:none;margin:0;padding:.25rem 0 .6rem;max-height:170px;overflow-y:auto}.na-folder-item{display:flex;align-items:center;justify-content:space-between;gap:.4rem;padding:.45rem .6rem;border-radius:10px;cursor:pointer;font-size:.82rem;color:var(--text-secondary)}.na-folder-item:hover{background:var(--surface-hover)}.na-folder-item[data-active='true']{background:var(--surface-active);color:var(--text-primary);font-weight:700}.na-folder-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}.na-folder-count{font-size:.68rem;color:var(--text-tertiary);background:var(--surface-muted);border-radius:999px;padding:.1rem .45rem;flex-shrink:0}.na-folder-actions{display:none;gap:.15rem;flex-shrink:0}.na-folder-item:hover .na-folder-actions{display:flex}.na-notes-head{display:flex;align-items:center;justify-content:space-between;padding:.7rem .8rem .3rem}.na-notes-label{font-size:.66rem;text-transform:uppercase;letter-spacing:.06em;color:var(--text-tertiary);font-weight:700}.na-new-btn{font-size:.74rem;font-weight:700;padding:.4rem .7rem;border-radius:999px;border:1px solid var(--primary);background:var(--primary);color:var(--primary-contrast);cursor:pointer;display:inline-flex;align-items:center;gap:.3rem}.na-new-btn:hover{opacity:.9}.na-note-list{list-style:none;margin:0;padding:.2rem .5rem .8rem;overflow-y:auto;flex:1}.na-note-item{padding:.6rem .65rem;border-radius:12px;cursor:pointer;margin-bottom:.35rem;border:1px solid transparent;transition:background .15s,border-color .15s}.na-note-item:hover{background:var(--surface-hover)}.na-note-item[data-active='true']{background:var(--surface-active);border-color:var(--border)}.na-note-item-top{display:flex;align-items:center;gap:.35rem}.na-note-item-title{font-weight:700;font-size:.85rem;color:var(--text-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}.na-note-item-snippet{font-size:.74rem;color:var(--text-tertiary);margin-top:.2rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.na-note-item-meta{font-size:.68rem;color:var(--text-tertiary);margin-top:.3rem;display:flex;align-items:center;gap:.3rem}.na-pin-dot{color:var(--warning);font-size:.7rem;flex-shrink:0}.na-empty-list{padding:1.5rem 1rem;text-align:center;color:var(--text-tertiary);font-size:.82rem}.na-main{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg);box-shadow:var(--shadow-sm);display:flex;flex-direction:column;overflow:hidden;min-height:640px}.na-toolbar{display:flex;align-items:center;gap:.5rem;padding:.75rem .9rem;border-bottom:1px solid var(--border);flex-wrap:wrap}.na-title-input{flex:1;min-width:160px;font-family:var(--font-display);font-weight:800;font-size:1.05rem;border:1px solid transparent;background:transparent;color:var(--text-primary);padding:.35rem .5rem;border-radius:10px}.na-title-input:hover,.na-title-input:focus{border-color:var(--border);background:var(--surface-muted);outline:none}.na-view-toggle{display:flex;background:var(--surface-muted);border-radius:999px;padding:.2rem;gap:.15rem}.na-view-btn{font-size:.72rem;font-weight:700;padding:.35rem .7rem;border-radius:999px;border:none;background:transparent;color:var(--text-tertiary);cursor:pointer}.na-view-btn[data-active='true']{background:var(--surface);color:var(--text-primary);box-shadow:var(--shadow-sm)}.na-toolbar-btn{font-size:.74rem;font-weight:600;padding:.4rem .7rem;border-radius:999px;border:1px solid var(--border);background:var(--surface);color:var(--text-primary);cursor:pointer;white-space:nowrap}.na-toolbar-btn:hover{background:var(--surface-hover)}.na-toolbar-btn.na-danger:hover{color:var(--danger);border-color:var(--danger)}.na-export-wrap{position:relative}.na-export-menu{position:absolute;top:calc(100% + 6px);right:0;background:var(--surface);border:1px solid var(--border);border-radius:12px;box-shadow:var(--shadow-md);min-width:180px;z-index:20;overflow:hidden;display:none}.na-export-menu[data-open='true']{display:block;transform-origin:top right;animation:uxa-menu-in var(--motion-micro,150ms) var(--ease-out-quart,cubic-bezier(0.22,1,0.36,1)) both}.na-export-item{display:block;width:100%;text-align:left;padding:.55rem .8rem;font-size:.78rem;background:transparent;border:none;color:var(--text-primary);cursor:pointer}.na-export-item:hover{background:var(--surface-hover)}.na-status-row{display:flex;align-items:center;justify-content:space-between;padding:.4rem .9rem;font-size:.68rem;color:var(--text-tertiary);border-bottom:1px solid var(--border);background:var(--surface-muted)}.na-status-dot{width:6px;height:6px;border-radius:999px;background:var(--success);display:inline-block;margin-right:.35rem}.na-folder-select{font-size:.72rem;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text-primary);padding:.25rem .4rem}.na-body{flex:1;display:grid;overflow:hidden}.na-body[data-mode='edit']{grid-template-columns:1fr}.na-body[data-mode='preview']{grid-template-columns:1fr}.na-body[data-mode='split']{grid-template-columns:1fr 1fr}@media(max-width:700px){.na-body[data-mode='split']{grid-template-columns:1fr;grid-template-rows:1fr 1fr}}.na-editor-pane,.na-preview-pane{overflow-y:auto;height:100%}.na-editor-pane{border-right:1px solid var(--border)}.na-body[data-mode='preview'] .na-editor-pane,.na-body[data-mode='edit'] .na-preview-pane{display:none}.na-editor{width:100%;height:100%;min-height:480px;border:none;resize:none;padding:1.1rem 1.2rem;font-family:'JetBrains Mono',monospace;font-size:.86rem;line-height:1.65;color:var(--text-primary);background:transparent}.na-editor:focus{outline:none}.na-preview{padding:1.1rem 1.3rem;color:var(--text-primary);font-size:.92rem;line-height:1.7}.na-h{font-family:var(--font-display);font-weight:800;margin:1.1em 0 .5em;color:var(--text-primary)}.na-h1{font-size:1.6rem}.na-h2{font-size:1.35rem}.na-h3{font-size:1.15rem}.na-h4{font-size:1.02rem}.na-h5{font-size:.94rem}.na-h6{font-size:.88rem;color:var(--text-tertiary)}.na-p{margin:0 0 .9em}.na-list{margin:0 0 .9em;padding-left:1.4rem}.na-task-list{list-style:none;padding-left:.2rem}.na-task-item{display:flex;align-items:flex-start;gap:.45rem;margin-bottom:.3rem}.na-task-checkbox{margin-top:.3rem}.na-task-done{text-decoration:line-through;color:var(--text-tertiary)}.na-blockquote{margin:0 0 .9em;padding:.5rem .9rem;border-left:3px solid var(--primary);background:var(--surface-muted);color:var(--text-secondary);border-radius:0 10px 10px 0}.na-hr{border:none;border-top:1px solid var(--border);margin:1.3em 0}.na-inline-code{background:var(--surface-muted);border:1px solid var(--border);border-radius:6px;padding:.1rem .35rem;font-family:'JetBrains Mono',monospace;font-size:.85em}.na-code-block{background:var(--surface-muted);border:1px solid var(--border);border-radius:12px;padding:1rem 1.1rem;overflow-x:auto;margin:0 0 1em}.na-code{font-family:'JetBrains Mono',monospace;font-size:.82rem;line-height:1.6;color:var(--text-primary);white-space:pre}.na-tok-kw{color:var(--danger)}.na-tok-str{color:var(--success)}.na-tok-com{color:var(--text-tertiary);font-style:italic}.na-tok-num{color:var(--info)}.na-tok-fn{color:var(--accent)}.na-md-link{color:var(--info);text-decoration:underline}.na-md-image-alt{color:var(--text-tertiary);font-size:.85em;font-style:italic}.na-table{border-collapse:collapse;width:100%;margin:0 0 1em;font-size:.85rem}.na-table th,.na-table td{border:1px solid var(--border);padding:.45rem .6rem;text-align:left}.na-table th{background:var(--surface-muted);font-weight:700}.na-empty-preview{color:var(--text-tertiary);font-style:italic}.na-empty-state{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding:2rem;text-align:center;color:var(--text-tertiary)}.na-empty-state h3{font-family:var(--font-display);color:var(--text-primary);margin-bottom:.4rem}.na-mobile-toggle{display:none}@media(max-width:860px){.na-mobile-toggle{display:inline-flex}}.na-due-banner{margin:.65rem 1rem 0;padding:.5rem .7rem;border-radius:10px;background:color-mix(in srgb, var(--warning) 16%, var(--surface));border:1px solid var(--warning);color:var(--text-primary);font-size:.78rem;font-weight:700;display:flex;align-items:center;gap:.35rem;cursor:pointer}.na-due-banner[data-active='true']{outline:2px solid var(--warning)}.na-due-banner:hover{opacity:.92}.na-due-count{margin-left:auto;background:var(--warning);color:var(--primary-contrast);border-radius:999px;padding:.05rem .5rem;font-size:.7rem}.na-filter-banner{display:flex;align-items:center;justify-content:space-between;gap:.4rem;margin:0 .8rem .4rem;padding:.35rem .6rem;border-radius:8px;background:var(--surface-muted);color:var(--text-secondary);font-size:.72rem;font-weight:600}.na-filter-banner:empty{display:none;margin:0;padding:0}.na-filter-banner .na-icon-btn{padding:.05rem .3rem;font-size:.7rem}.na-tags-section{padding:.4rem .6rem 0;border-bottom:1px solid var(--border)}.na-tags-empty{padding:.2rem .4rem .7rem;font-size:.72rem;color:var(--text-tertiary)}.na-tag-list{list-style:none;margin:0;padding:.25rem 0 .6rem;display:flex;flex-wrap:wrap;gap:.35rem;max-height:110px;overflow-y:auto}.na-tag-chip-item{display:inline-flex;align-items:center;gap:.3rem;padding:.28rem .55rem;border-radius:999px;background:var(--surface-muted);border:1px solid var(--border);color:var(--text-secondary);font-size:.7rem;font-weight:600;cursor:pointer}.na-tag-chip-item:hover{background:var(--surface-hover)}.na-tag-chip-item[data-active='true']{background:var(--primary);border-color:var(--primary);color:var(--primary-contrast)}.na-tag-count{font-size:.64rem;opacity:.75}.na-note-item-top{flex-wrap:wrap;row-gap:.25rem}.na-badge{font-size:.66rem;line-height:1;flex-shrink:0}.na-badge-tag{background:var(--surface-muted);border:1px solid var(--border);color:var(--text-tertiary);border-radius:999px;padding:.1rem .4rem;font-weight:600}.na-note-item-tags{display:flex;flex-wrap:wrap;gap:.3rem;margin-top:.3rem}.na-notes-head-actions{display:flex;align-items:center;gap:.35rem}.na-meta-row{display:flex;flex-wrap:wrap;gap:.9rem;padding:.7rem .9rem;border-bottom:1px solid var(--border);background:var(--surface-muted)}.na-meta-group{display:flex;align-items:center;gap:.4rem;flex-wrap:wrap;min-width:180px}.na-meta-label{font-size:.68rem;font-weight:700;color:var(--text-tertiary);text-transform:uppercase;letter-spacing:.04em;white-space:nowrap}.na-meta-input{font-size:.78rem;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text-primary);padding:.3rem .5rem}.na-tag-input{min-width:120px}.na-tag-chips{display:flex;flex-wrap:wrap;gap:.3rem}.na-meta-tag{display:inline-flex;align-items:center;gap:.25rem;font-size:.72rem;font-weight:600;background:var(--surface);border:1px solid var(--border);color:var(--text-secondary);border-radius:999px;padding:.2rem .3rem .2rem .55rem}.na-tag-remove{background:transparent;border:none;color:var(--text-tertiary);cursor:pointer;font-size:.65rem;padding:0 .15rem;line-height:1}.na-tag-remove:hover{color:var(--danger)}.na-wrap[data-zen='true'] .na-sidebar{display:none}.na-wrap[data-zen='true'] .na-main{position:fixed;inset:0;z-index:1000;border-radius:0;min-height:100vh;max-height:100vh}.na-wrap[data-zen='true'] .na-body{min-height:calc(100vh - 132px)}"),
              document.head.appendChild(t));
          }
        })(),
        (o = e),
        u(),
        Ae(),
        De(),
        o.addEventListener("click", he),
        o.addEventListener("input", be),
        o.addEventListener("keydown", xe),
        Ne(),
        je(),
        Fe());
    }),
      (window.__unmountNotesApp = function (e) {
        e &&
          (F && clearTimeout(F),
          _ && clearTimeout(_),
          L && clearTimeout(L),
          W && clearInterval(W),
          (W = null),
          (T = !1),
          (G = {}),
          e.removeEventListener("click", he),
          e.removeEventListener("input", be),
          e.removeEventListener("keydown", xe),
          o === e && (o = null));
      }),
      (window.__resetNotesApp = function () {
        ((b = null), (k = null), (B = !1), (M = null), (Q = !1));
      }));
  }
  function q() {
    return "id_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }
  function g() {
    return new Date().toISOString();
  }
  function u() {
    return (
      b ||
      ((b = (function () {
        try {
          var a = localStorage.getItem(ee);
          if (!a) return null;
          var n = JSON.parse(a);
          return n && typeof n == "object" ? n : null;
        } catch {
          return null;
        }
      })() || {
        version: 2,
        folders: [
          { id: (e = q()), name: "General" },
          { id: "id_ideas", name: "Ideas" }
        ],
        notes: [
          {
            id: q(),
            folderId: e,
            title: "Welcome to Notes",
            content: `# Welcome to Notes

This is a full **Markdown** notes app, built right into your dashboard.

## Features

- Organize notes into **folders**
- Full-text **search** across titles and content
- **Autosave** as you type
- Live **preview** with headings, lists, links, quotes & tables
- Basic **syntax highlighting** for code blocks
- **Export** as Markdown, plain text, HTML, or a full JSON backup

## Try it

1. Click **New Note** to start writing
2. Use \`# \`, \`## \`, \`**bold**\`, \`_italic_\`, \`> quotes\`, and \`- lists\`
3. Switch to **Preview** or **Split** view any time

\`\`\`js
function greet(name) {
  // a friendly hello
  const message = \`Hello, \${name}!\`;
  return message;
}
\`\`\`

> Everything you write is saved automatically to this browser.
`,
            pinned: !0,
            tags: [],
            linkType: "none",
            linkedLabel: "",
            reviseAt: null,
            deletedAt: null,
            linkedUrl: null,
            createdAt: g(),
            updatedAt: g()
          }
        ],
        ui: {
          activeFolderId: "all",
          activeNoteId: null,
          viewMode: "split",
          search: "",
          sidebarOpen: !0,
          activeTag: null,
          showDueOnly: !1
        }
      }).folders || (b.folders = []),
      b.notes || (b.notes = []),
      b.ui ||
        (b.ui = {
          activeFolderId: "all",
          activeNoteId: null,
          viewMode: "split",
          search: "",
          sidebarOpen: !0,
          activeTag: null,
          showDueOnly: !1
        }),
      ((t = b).notes || []).forEach(function (a) {
        (Array.isArray(a.tags) || (a.tags = []),
          typeof a.linkType != "string" && (a.linkType = "none"),
          typeof a.linkedLabel != "string" && (a.linkedLabel = ""),
          a.reviseAt === void 0 && (a.reviseAt = null),
          a.deletedAt === void 0 && (a.deletedAt = null),
          a.linkedUrl === void 0 && (a.linkedUrl = null));
      }),
      t.ui &&
        (t.ui.activeTag === void 0 && (t.ui.activeTag = null),
        t.ui.showDueOnly === void 0 && (t.ui.showDueOnly = !1)),
      (t.version = 2),
      t.ui &&
        ((t.ui.activeFolderId = "all"),
        (t.ui.viewMode = "split"),
        (t.ui.search = ""),
        (t.ui.sidebarOpen = !0),
        (t.ui.activeTag = null),
        (t.ui.showDueOnly = !1)),
      (b.notes = b.notes.filter(function (a) {
        return !a.deletedAt || Date.now() - new Date(a.deletedAt).getTime() < 2592e6;
      })),
      b.notes.length && !b.ui.activeNoteId && (b.ui.activeNoteId = b.notes[0].id),
      b)
    );
    var e, t;
  }
  function m() {
    (function (e) {
      try {
        localStorage.setItem(ee, JSON.stringify(e));
      } catch {}
    })(u());
  }
  function p(e) {
    return String(e)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function ke(e, t) {
    // Held-token placeholders are "\u0001<index>\u0002"; every later pass must
    // leave them intact. The number passes therefore carry (?!\u0002) — without
    // it, \b\d+\b matches the placeholder's own index digits, the final restore
    // fails, and held code leaks away while stray digits render in the preview.
    var a = p(e),
      n = h[(t || "").toLowerCase()];
    if (!n) return a;
    var r = [];
    function i(d) {
      return (r.push(d), "" + (r.length - 1) + "");
    }
    var l = a.replace(n.str, function (d) {
      return i('<span class="na-tok-str">' + d + "</span>");
    });
    return (l = (l = (l = (l = (l = l.replace(n.com, function (d) {
      return i('<span class="na-tok-com">' + d + "</span>");
    })).replace(n.kw, function (d) {
      return i('<span class="na-tok-kw">' + d + "</span>");
    })).replace(n.fn, function (d) {
      return i('<span class="na-tok-fn">' + d + "</span>");
    })).replace(n.num, function (d) {
      return i('<span class="na-tok-num">' + d + "</span>");
    })).replace(/\u0001(\d+)\u0002/g, function (d, A) {
      return r[+A];
    }));
  }
  function safeNoteURL(value) {
    var utils = window.__ARISE_WIDGET_UTILS__;
    return utils && utils.safeURL ? utils.safeURL(value, { allowMailto: true }) : "";
  }
  function S(value) {
    // Tokenize code/links BEFORE escaping and emphasis; Markdown must never
    // rewrite an already-generated href/src attribute. Tokens are render-only.
    var tokens = [];
    function hold(html, text) {
      tokens.push({ html: html, text: text });
      return "\u0003" + (tokens.length - 1) + "\u0004";
    }
    // Resolve text and markup separately. Never insert HTML tokens into attributes.
    function restoreText(text) {
      return text.replace(/\u0003(\d+)\u0004/g, function (_, index) {
        return tokens[+index] ? tokens[+index].text : "";
      });
    }
    function restoreHTML(text) {
      return text.replace(/\u0003(\d+)\u0004/g, function (_, index) {
        return tokens[+index] ? tokens[+index].html : "";
      });
    }
    function emphasis(text) {
      return text
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/__([^_]+)__/g, "<strong>$1</strong>")
        .replace(/~~([^~]+)~~/g, "<del>$1</del>")
        .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>")
        .replace(/(^|[^_])_([^_\n]+)_/g, "$1<em>$2</em>");
    }
    var text = String(value == null ? "" : value)
      .replace(/[\u0003\u0004]/g, "")
      .replace(/\x60([^\x60]+)\x60/g, function (_, code) {
        return hold('<code class="na-inline-code">' + p(code) + "</code>", code);
      })
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (_, alt) {
        alt = restoreText(alt) || "Image";
        var label = "Image: " + alt;
        return hold('<span class="na-md-image-alt">' + p(label) + "</span>", label);
      })
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, label, address) {
        var url = safeNoteURL(address);
        return hold(
          url
            ? '<a href="' +
                p(url) +
                '" target="_blank" rel="noopener noreferrer" class="na-md-link">' +
                restoreHTML(emphasis(p(label))) +
                "</a>"
            : restoreHTML(p(label)),
          restoreText(label)
        );
      });
    return restoreHTML(emphasis(p(text)));
  }
  function K(e) {
    if (!e)
      return '<p class="na-empty-preview">Nothing to preview yet. Start typing in the editor.</p>';
    var t = e.replace(
        /\r\n/g,
        `
`
      ).split(`
`),
      a = [],
      n = 0,
      r = null;
    function i() {
      r && (a.push(r === "ul" ? "</ul>" : "</ol>"), (r = null));
    }
    for (; n < t.length;) {
      var l = t[n],
        d = l.match(/^```\s*([a-zA-Z0-9]*)\s*$/);
      if (d) {
        i();
        var A = d[1] || "",
          D = [];
        for (n++; n < t.length && !/^```\s*$/.test(t[n]);) (D.push(t[n]), n++);
        (n++,
          a.push(
            '<pre class="na-code-block"><code class="na-code na-lang-' +
              p(A || "text") +
              '">' +
              ke(
                D.join(`
`),
                A
              ) +
              "</code></pre>"
          ));
      } else if (/^\s*([-*_])\s*(\1\s*){2,}$/.test(l)) (i(), a.push("<hr class='na-hr' />"), n++);
      else {
        var I = l.match(/^(#{1,6})\s+(.*)$/);
        if (I) {
          i();
          var j = I[1].length;
          (a.push("<h" + j + ' class="na-h na-h' + j + '">' + S(I[2]) + "</h" + j + ">"), n++);
        } else if (/^\s*>\s?/.test(l)) {
          i();
          for (var C = []; n < t.length && /^\s*>\s?/.test(t[n]);)
            (C.push(t[n].replace(/^\s*>\s?/, "")), n++);
          a.push('<blockquote class="na-blockquote">' + S(C.join(" ")) + "</blockquote>");
        } else {
          var P = l.match(/^\s*[-*]\s+\[( |x|X)\]\s+(.*)$/);
          if (P) {
            r !== "ul" && (i(), a.push('<ul class="na-list na-task-list">'), (r = "ul"));
            var $ = P[1].toLowerCase() === "x";
            (a.push(
              '<li class="na-task-item"><input type="checkbox" disabled ' +
                ($ ? "checked" : "") +
                ' class="na-task-checkbox" /><span' +
                ($ ? ' class="na-task-done"' : "") +
                ">" +
                S(P[2]) +
                "</span></li>"
            ),
              n++);
          } else {
            var R = l.match(/^\s*[-*]\s+(.*)$/);
            if (R)
              (r !== "ul" && (i(), a.push('<ul class="na-list">'), (r = "ul")),
                a.push("<li>" + S(R[1]) + "</li>"),
                n++);
            else {
              var U = l.match(/^\s*\d+[.)]\s+(.*)$/);
              if (U)
                (r !== "ol" && (i(), a.push('<ol class="na-list">'), (r = "ol")),
                  a.push("<li>" + S(U[1]) + "</li>"),
                  n++);
              else if (
                /^\s*\|.*\|\s*$/.test(l) &&
                t[n + 1] &&
                /^\s*\|?[\s:-]+\|[\s:|-]*$/.test(t[n + 1])
              ) {
                i();
                var c = l
                  .trim()
                  .replace(/^\||\|$/g, "")
                  .split("|")
                  .map(function (y) {
                    return y.trim();
                  });
                n += 2;
                for (var s = []; n < t.length && /^\s*\|.*\|\s*$/.test(t[n]);)
                  (s.push(
                    t[n]
                      .trim()
                      .replace(/^\||\|$/g, "")
                      .split("|")
                      .map(function (y) {
                        return y.trim();
                      })
                  ),
                    n++);
                var v = ['<table class="na-table"><thead><tr>'];
                (c.forEach(function (y) {
                  v.push("<th>" + S(y) + "</th>");
                }),
                  v.push("</tr></thead><tbody>"),
                  s.forEach(function (y) {
                    (v.push("<tr>"),
                      y.forEach(function (_e) {
                        v.push("<td>" + S(_e) + "</td>");
                      }),
                      v.push("</tr>"));
                  }),
                  v.push("</tbody></table>"),
                  a.push(v.join("")));
              } else if (/^\s*$/.test(l)) (i(), n++);
              else {
                i();
                var N = [l];
                for (
                  n++;
                  n < t.length &&
                  !/^\s*$/.test(t[n]) &&
                  !/^(#{1,6})\s+/.test(t[n]) &&
                  !/^```/.test(t[n]) &&
                  !/^\s*>\s?/.test(t[n]) &&
                  !/^\s*[-*]\s+/.test(t[n]) &&
                  !/^\s*\d+[.)]\s+/.test(t[n]);
                )
                  (N.push(t[n]), n++);
                a.push("<p class='na-p'>" + S(N.join(" ")) + "</p>");
              }
            }
          }
        }
      }
    }
    return (
      i(),
      a.join(`
`)
    );
  }
  function X() {
    return u().folders;
  }
  function O() {
    return u().notes;
  }
  function w(e) {
    for (var t = O(), a = 0; a < t.length; a++) if (t[a].id === e) return t[a];
    return null;
  }
  function te(e) {
    for (var t = X(), a = 0; a < t.length; a++) if (t[a].id === e) return t[a];
    return null;
  }
  function ne(e) {
    if (!e || !e.reviseAt) return !1;
    var t = new Date(e.reviseAt);
    return (
      !isNaN(t.getTime()) &&
      new Date(t.getFullYear(), t.getMonth(), t.getDate(), 23, 59, 59, 999).getTime() <= Date.now()
    );
  }
  function Y() {
    return O()
      .filter(function (e) {
        return !e.deletedAt && ne(e);
      })
      .sort(function (e, t) {
        return new Date(e.reviseAt) - new Date(t.reviseAt);
      });
  }
  function E() {
    var e,
      t = u(),
      a = (t.ui.search || "").trim().toLowerCase(),
      n;
    return t.ui.activeFolderId === "trash"
      ? ((e = t.notes.filter(function (r) {
          return !!r.deletedAt;
        })),
        a &&
          (e = e.filter(function (r) {
            return (
              (r.title || "").toLowerCase().indexOf(a) !== -1 ||
              (r.content || "").toLowerCase().indexOf(a) !== -1
            );
          })),
        e.sort(function (r, i) {
          return new Date(i.deletedAt) - new Date(r.deletedAt);
        }),
        e)
      : ((n = t.notes.filter(function (r) {
          return !r.deletedAt;
        })),
        (e = t.ui.showDueOnly
          ? Y()
          : t.ui.activeTag
            ? n.filter(function (r) {
                return (r.tags || []).indexOf(t.ui.activeTag) !== -1;
              })
            : t.ui.activeFolderId && t.ui.activeFolderId !== "all"
              ? n.filter(function (r) {
                  return r.folderId === t.ui.activeFolderId;
                })
              : n.slice()),
        a &&
          (e = e.filter(function (r) {
            return (
              (r.title || "").toLowerCase().indexOf(a) !== -1 ||
              (r.content || "").toLowerCase().indexOf(a) !== -1
            );
          })),
        t.ui.showDueOnly ||
          e.sort(function (r, i) {
            return !!i.pinned != !!r.pinned
              ? i.pinned
                ? 1
                : -1
              : new Date(i.updatedAt) - new Date(r.updatedAt);
          }),
        e);
  }
  function J(e) {
    var t = Date.now() - new Date(e).getTime(),
      a = Math.floor(t / 6e4);
    if (a < 1) return "just now";
    if (a < 60) return a + "m ago";
    var n = Math.floor(a / 60);
    if (n < 24) return n + "h ago";
    var r = Math.floor(n / 24);
    return r < 30 ? r + "d ago" : new Date(e).toLocaleDateString();
  }
  function ae(e) {
    var t = (e || "")
      .replace(/```[\s\S]*?```/g, "")
      .replace(/[#>*_`~\-]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    return t.length > 80 ? t.slice(0, 80) + "…" : t || "No content yet";
  }
  function Z(e, t, a) {
    try {
      var n = new Blob([t], { type: a }),
        r = URL.createObjectURL(n),
        i = document.createElement("a");
      ((i.href = r),
        (i.download = e),
        document.body.appendChild(i),
        i.click(),
        document.body.removeChild(i),
        setTimeout(function () {
          URL.revokeObjectURL(r);
        }, 1e3));
    } catch {}
  }
  function re(e, t, a, n) {
    ((e.linkType = t || "none"),
      (e.linkedLabel = (a || "").slice(0, 80)),
      (e.linkedUrl = n || null),
      (e.updatedAt = g()),
      m());
  }
  function Ae() {
    if (!B) {
      B = !0;
      var u = window.__ARISE_WIDGET_UTILS__;
      (u && u.fetchInterviewSheets
        ? u.fetchInterviewSheets()
        : fetch("./assets/interview_sheets_data.json", { cache: "force-cache" }).then(function (e) {
            return e.json();
          })
      )
        .then(function (e) {
          var t = [],
            a = {};
          (Object.keys(e || {}).forEach(function (r) {
            (e[r].questions || []).forEach(function (i) {
              a[i.title] ||
                ((a[i.title] = !0),
                t.push({ title: i.title, link: i.link, difficulty: i.difficulty, topic: i.topic }));
            });
          }),
            (k = t));
          var n = o && o.querySelector("#na-dsa-datalist");
          n &&
            (n.innerHTML = t
              .map(function (r) {
                return '<option value="' + p(r.title) + '"></option>';
              })
              .join(""));
        })
        .catch(function () {
          k = k || [];
        });
    }
  }
  function ie(e) {
    if (!k) return null;
    for (var t = (e || "").trim().toLowerCase(), a = 0; a < k.length; a++)
      if (k[a].title.toLowerCase() === t) return k[a];
    return null;
  }
  function oe(e, t) {
    ((e.reviseAt = t || null), (e.updatedAt = g()), m());
  }
  function Se() {
    var e = u(),
      t =
        e.ui.activeFolderId !== "all" && e.ui.activeFolderId !== "trash"
          ? e.ui.activeFolderId
          : e.folders[0] && e.folders[0].id,
      a = {
        id: q(),
        folderId: t || null,
        title: "Untitled Note",
        content: "",
        pinned: !1,
        tags: [],
        linkType: "none",
        linkedLabel: "",
        reviseAt: null,
        deletedAt: null,
        linkedUrl: null,
        createdAt: g(),
        updatedAt: g()
      };
    (e.notes.unshift(a),
      (e.ui.activeNoteId = a.id),
      e.ui.activeFolderId === "trash" && (e.ui.activeFolderId = "all"),
      m(),
      f(),
      x(),
      setTimeout(function () {
        var n = o && o.querySelector("#na-title-input");
        n && (n.focus(), n.select());
      }, 0));
  }
  function Te() {
    var e = u(),
      t =
        e.ui.activeFolderId !== "all" && e.ui.activeFolderId !== "trash" && te(e.ui.activeFolderId)
          ? e.ui.activeFolderId
          : e.folders[0] && e.folders[0].id,
      a = {
        id: q(),
        folderId: t || null,
        title: "Quick Note - " + new Date().toLocaleString(),
        content: "",
        pinned: !1,
        tags: ["quick-capture"],
        linkType: "none",
        linkedLabel: "",
        reviseAt: null,
        deletedAt: null,
        linkedUrl: null,
        createdAt: g(),
        updatedAt: g()
      };
    (e.notes.unshift(a),
      (e.ui.activeNoteId = a.id),
      (e.ui.activeTag = null),
      (e.ui.showDueOnly = !1),
      (e.ui.viewMode = "edit"),
      e.ui.activeFolderId === "trash" && (e.ui.activeFolderId = "all"),
      m(),
      f(),
      x(),
      setTimeout(function () {
        var n = o && o.querySelector("#na-editor");
        if (n) {
          n.focus();
          var r = n.value.length;
          try {
            n.setSelectionRange(r, r);
          } catch {}
        }
      }, 0));
  }
  function Ie(e) {
    var t;
    ((u().ui.viewMode = e),
      m(),
      (function () {
        var a = o && o.querySelector("#na-main");
        if (a) {
          var n = w(u().ui.activeNoteId);
          if (n) {
            var r = a.querySelector(".na-toolbar"),
              i = a.querySelector(".na-status-row");
            if (r && i) {
              var l = document.createElement("div");
              ((l.innerHTML = me(n)),
                r.replaceWith(l.querySelector(".na-toolbar")),
                i.replaceWith(l.querySelector(".na-status-row")),
                ve(n, !0));
            }
          }
        }
      })(),
      (t = o && o.querySelector("#na-body")) && t.setAttribute("data-mode", u().ui.viewMode));
  }
  function le(e, t, a) {
    ((e.title = t),
      (e.content = a),
      (e.updatedAt = g()),
      se("saving"),
      F && clearTimeout(F),
      (F = setTimeout(function () {
        (m(),
          se("saved"),
          (function (n) {
            var r = u();
            if (r.ui.activeFolderId !== "all" && w(n) && w(n).folderId !== r.ui.activeFolderId)
              return void f();
            f();
          })(e.id));
      }, 500)));
  }
  function se(e) {
    if (o) {
      var t = o.querySelector(".na-status-text");
      t && (t.textContent = e === "saving" ? "Saving…" : "Saved " + J(g()));
    }
  }
  function de() {
    var e = u(),
      t = e.notes.filter(function (r) {
        return !r.deletedAt;
      }).length,
      a =
        '<li class="na-folder-item" data-action="select-folder" data-id="all" data-active="' +
        (e.ui.activeFolderId === "all") +
        '"><span class="na-folder-name">📁 All Notes</span><span class="na-folder-count">' +
        t +
        "</span></li>",
      n = e.notes.filter(function (r) {
        return r.deletedAt;
      }).length;
    return (
      (a += e.folders
        .map(function (r) {
          var i,
            l = e.ui.activeFolderId === r.id;
          return (
            '<li class="na-folder-item" data-action="select-folder" data-id="' +
            r.id +
            '" data-active="' +
            l +
            '"><span class="na-folder-name">📂 ' +
            p(r.name) +
            '</span><span class="na-folder-count">' +
            ((i = r.id),
            O().filter(function (d) {
              return d.folderId === i && !d.deletedAt;
            }).length) +
            '</span><span class="na-folder-actions"><button type="button" class="na-icon-btn" data-action="rename-folder" data-id="' +
            r.id +
            '" title="Rename">✏️</button><button type="button" class="na-icon-btn" data-action="delete-folder" data-id="' +
            r.id +
            '" title="Delete">🗑️</button></span></li>'
          );
        })
        .join("")),
      (a +=
        '<li class="na-folder-item" data-action="select-folder" data-id="trash" data-active="' +
        (e.ui.activeFolderId === "trash") +
        '"><span class="na-folder-name">🗑️ Trash</span><span class="na-folder-count">' +
        n +
        "</span></li>"),
      a
    );
  }
  function V() {
    var e = u(),
      t = E();
    return t.length
      ? t
          .map(function (a) {
            var n = e.ui.activeNoteId === a.id,
              r = "";
            (ne(a) && (r += '<span class="na-badge na-badge-due" title="Revision due">🔔</span>'),
              a.linkType &&
                a.linkType !== "none" &&
                (r +=
                  '<span class="na-badge na-badge-link" title="' +
                  p(
                    (function (l) {
                      for (var d = 0; d < H.length; d++) if (H[d].id === l) return H[d].label;
                      return "No link";
                    })(a.linkType) + (a.linkedLabel ? ": " + a.linkedLabel : "")
                  ) +
                  '">🔗</span>'));
            var i = (a.tags || [])
              .slice(0, 3)
              .map(function (l) {
                return '<span class="na-badge na-badge-tag">#' + p(l) + "</span>";
              })
              .join("");
            return (
              '<li class="na-note-item" data-action="select-note" data-id="' +
              a.id +
              '" data-active="' +
              n +
              '"><div class="na-note-item-top">' +
              (a.pinned ? '<span class="na-pin-dot">★</span>' : "") +
              '<span class="na-note-item-title">' +
              p(a.title || "Untitled Note") +
              "</span>" +
              r +
              '</div><div class="na-note-item-snippet">' +
              p(ae(a.content)) +
              "</div>" +
              (i ? '<div class="na-note-item-tags">' + i + "</div>" : "") +
              '<div class="na-note-item-meta"><span>' +
              J(a.updatedAt) +
              "</span></div></li>"
            );
          })
          .join("")
      : '<li class="na-empty-list">No notes found. Try a new search or create a note.</li>';
  }
  function ce() {
    var e,
      t = u(),
      a =
        ((e = {}),
        O()
          .filter(function (n) {
            return !n.deletedAt;
          })
          .forEach(function (n) {
            (n.tags || []).forEach(function (r) {
              e[r] = (e[r] || 0) + 1;
            });
          }),
        Object.keys(e)
          .sort()
          .map(function (n) {
            return { name: n, count: e[n] };
          }));
    return a.length
      ? '<ul class="na-tag-list" id="na-tag-list">' +
          a
            .map(function (n) {
              var r = t.ui.activeTag === n.name;
              return (
                '<li class="na-tag-chip-item" data-action="select-tag" data-tag="' +
                p(n.name) +
                '" data-active="' +
                r +
                '">#' +
                p(n.name) +
                '<span class="na-tag-count">' +
                n.count +
                "</span></li>"
              );
            })
            .join("") +
          "</ul>"
      : '<div class="na-tags-empty">No tags yet</div>';
  }
  function ue() {
    var e = Y();
    return e.length
      ? '<div class="na-due-banner" data-action="show-due" data-active="' +
          !!u().ui.showDueOnly +
          '">🔔 <span>Revision Due</span><span class="na-due-count">' +
          e.length +
          "</span></div>"
      : "";
  }
  function pe() {
    var e = u();
    return e.ui.showDueOnly
      ? '<div class="na-filter-banner">Showing notes due for revision<button type="button" class="na-icon-btn" data-action="clear-due-filter" title="Clear filter">✕</button></div>'
      : e.ui.activeTag
        ? '<div class="na-filter-banner">Tag: #' +
          p(e.ui.activeTag) +
          '<button type="button" class="na-icon-btn" data-action="clear-tag-filter" title="Clear filter">✕</button></div>'
        : "";
  }
  function me(e) {
    var t,
      a = u().ui.viewMode,
      n;
    function r(i, l) {
      return (
        '<button type="button" class="na-view-btn" data-action="set-view" data-view="' +
        i +
        '" data-active="' +
        (a === i) +
        '">' +
        l +
        "</button>"
      );
    }
    return (
      (n = e.deletedAt
        ? '<button type="button" class="na-toolbar-btn" data-action="restore-note" data-id="' +
          e.id +
          '">♻️ Restore</button><button type="button" class="na-toolbar-btn na-danger" data-action="delete-forever" data-id="' +
          e.id +
          '">🗑️ Delete Forever</button>'
        : '<button type="button" class="na-toolbar-btn" data-action="pin-note" data-id="' +
          e.id +
          '">' +
          (e.pinned ? "★ Pinned" : "☆ Pin") +
          '</button><div class="na-export-wrap"><button type="button" class="na-toolbar-btn" data-action="toggle-export" aria-haspopup="menu" aria-expanded="false">⬇️ Export</button><div class="na-export-menu" id="na-export-menu" role="menu"><button type="button" class="na-export-item" data-action="export" data-format="md">Markdown (.md)</button><button type="button" class="na-export-item" data-action="export" data-format="txt">Plain text (.txt)</button><button type="button" class="na-export-item" data-action="export" data-format="html">HTML (.html)</button><button type="button" class="na-export-item" data-action="export" data-format="json">Full backup (.json)</button></div></div><button type="button" class="na-toolbar-btn na-danger" data-action="delete-note" data-id="' +
          e.id +
          '">🗑️ Delete</button>'),
      '<div class="na-toolbar"><button type="button" class="na-icon-btn na-mobile-toggle" data-action="toggle-sidebar" title="Toggle sidebar">☰</button><input type="text" id="na-title-input" class="na-title-input" value="' +
        p(e.title || "") +
        '" placeholder="Note title" ' +
        (e.deletedAt ? "disabled" : "") +
        ' /><div class="na-view-toggle">' +
        r("edit", "Edit") +
        r("split", "Split") +
        r("preview", "Preview") +
        '</div><button type="button" class="na-toolbar-btn" data-action="toggle-zen" title="Distraction-free full-screen editor (Esc to exit)">' +
        (T ? "⤢ Exit Zen" : "⛶ Zen") +
        '</button><select class="na-folder-select" id="na-move-select" aria-label="Move note to folder" ' +
        (e.deletedAt ? "disabled" : "") +
        ">" +
        ((t = e.folderId),
        X()
          .map(function (i) {
            return (
              '<option value="' +
              i.id +
              '"' +
              (i.id === t ? " selected" : "") +
              ">" +
              p(i.name) +
              "</option>"
            );
          })
          .join("")) +
        "</select>" +
        n +
        '</div><div class="na-status-row"><span><span class="na-status-dot"></span><span class="na-status-text">' +
        (e.deletedAt ? "Deleted " + J(e.deletedAt) : "Saved " + J(e.updatedAt)) +
        "</span></span><span>" +
        ye(e.content) +
        "</span></div>"
    );
  }
  function fe(e) {
    var t = e.deletedAt ? "disabled" : "";
    return (
      '<div class="na-meta-row"><div class="na-meta-group na-meta-tags"><span class="na-meta-label">Tags</span><div class="na-tag-chips" id="na-tag-chips">' +
      (e.tags || [])
        .map(function (a) {
          return (
            '<span class="na-meta-tag">#' +
            p(a) +
            '<button type="button" class="na-tag-remove" data-action="remove-tag" data-tag="' +
            p(a) +
            '" data-id="' +
            e.id +
            '" title="Remove tag">✕</button></span>'
          );
        })
        .join("") +
      '</div><input type="text" id="na-tag-input" class="na-meta-input na-tag-input" placeholder="Add tag + Enter" ' +
      t +
      ' /></div><div class="na-meta-group"><span class="na-meta-label">Linked to</span><select class="na-meta-input" id="na-link-type-select" aria-label="Linked item type" ' +
      t +
      ">" +
      H.map(function (a) {
        return (
          '<option value="' +
          a.id +
          '"' +
          (e.linkType === a.id ? " selected" : "") +
          ">" +
          p(a.label) +
          "</option>"
        );
      }).join("") +
      '</select><input type="text" id="na-link-label-input" class="na-meta-input" aria-label="Linked item name" list="' +
      (e.linkType === "project" ? "na-project-datalist" : "na-dsa-datalist") +
      '" placeholder="e.g. Two Sum, Dashboard v2" value="' +
      p(e.linkedLabel || "") +
      '" ' +
      t +
      ' /><datalist id="na-dsa-datalist">' +
      (k
        ? k
            .map(function (a) {
              return '<option value="' + p(a.title) + '"></option>';
            })
            .join("")
        : "") +
      '</datalist><datalist id="na-project-datalist">' +
      (M
        ? M.map(function (a) {
            return '<option value="' + p(a.title) + '"></option>';
          }).join("")
        : "") +
      "</datalist>" +
      (safeNoteURL(e.linkedUrl)
        ? '<a href="' +
          p(safeNoteURL(e.linkedUrl)) +
          '" target="_blank" rel="noopener noreferrer" class="na-toolbar-btn" style="text-decoration:none;padding:.3rem .6rem;font-size:.72rem">↗ Open</a>'
        : "") +
      '</div><div class="na-meta-group"><span class="na-meta-label">Revise later</span><input type="date" class="na-meta-input" id="na-revise-input" aria-label="Revise later date" value="' +
      (e.reviseAt || "") +
      '" ' +
      t +
      " />" +
      (e.reviseAt && !e.deletedAt
        ? '<button type="button" class="na-icon-btn" data-action="clear-revise" data-id="' +
          e.id +
          '" title="Clear revision date">✕</button>'
        : "") +
      "</div></div>"
    );
  }
  function Ne() {
    var e;
    o &&
      ((o.innerHTML =
        '<div class="na-wrap" data-sidebar="' +
        ((e = u()).ui.sidebarOpen === !1 ? "closed" : "open") +
        '"><aside class="na-sidebar" aria-label="Notes folders and tags"><div class="na-sidebar-head"><div class="na-title">📝 Notes</div><div class="na-subtitle">Markdown notes, organized your way</div><div class="na-search"><input type="text" id="na-search-input" placeholder="Search notes..." value="' +
        p(e.ui.search || "") +
        '" /></div>' +
        ue() +
        '</div><div class="na-folders"><div class="na-folders-label"><span>Folders</span><button type="button" class="na-icon-btn" data-action="new-folder" title="New folder">➕</button></div><ul class="na-folder-list" id="na-folder-list">' +
        de() +
        '</ul></div><div class="na-tags-section"><div class="na-folders-label"><span>Tags</span></div><div id="na-tag-list-wrap">' +
        ce() +
        '</div></div><div class="na-notes-head"><span class="na-notes-label">Notes</span><div class="na-notes-head-actions"><button type="button" class="na-icon-btn" data-action="quick-capture" title="Quick capture a note">⚡</button><div class="na-export-wrap"><button type="button" class="na-icon-btn" data-action="toggle-templates" title="New note from template" aria-label="New note from template" aria-haspopup="menu" aria-expanded="false">🧩</button><div class="na-export-menu" id="na-templates-menu" role="menu"><button type="button" class="na-export-item" data-action="new-from-template" data-template="dsa">🧮 DSA Post-Mortem</button><button type="button" class="na-export-item" data-action="new-from-template" data-template="contest">🏆 Contest Retro</button><button type="button" class="na-export-item" data-action="new-from-template" data-template="interview">🎤 Interview Prep</button></div></div><button type="button" class="na-new-btn" data-action="new-note">➕ New Note</button></div></div><div id="na-filter-banner">' +
        pe() +
        '</div><ul class="na-note-list" id="na-note-list">' +
        V() +
        '</ul></aside><section class="na-main" id="na-main"></section></div>'),
      x());
  }
  function x() {
    var e = o && o.querySelector("#na-main");
    if (e) {
      var t = w(u().ui.activeNoteId);
      if (t) {
        ((e.innerHTML =
          me(t) +
          fe(t) +
          (function (n) {
            return (
              '<div class="na-body" id="na-body" data-mode="' +
              u().ui.viewMode +
              '"><div class="na-editor-pane"><textarea id="na-editor" class="na-editor" placeholder="Start writing in Markdown…" spellcheck="false" ' +
              (n.deletedAt ? "disabled" : "") +
              ">" +
              p(n.content || "") +
              '</textarea></div><div class="na-preview-pane"><div class="na-preview" id="na-preview">' +
              K(n.content) +
              '</div></div></div><div class="na-files-panel" id="na-files-panel" style="padding:.9rem;border-top:1px solid var(--border)"></div>'
            );
          })(t)),
          ve(t),
          ge(t));
        var a = e.querySelector("#na-files-panel");
        a && window.__mountLocalFiles && window.__mountLocalFiles(a, "note", t.id);
      } else
        e.innerHTML =
          '<div class="na-empty-state"><h3>No note selected</h3><p>Create a new note or pick one from the list.</p><button type="button" class="na-new-btn" data-action="new-note" style="margin-top:1rem">➕ New Note</button></div>';
    }
  }
  function f() {
    var e = o && o.querySelector("#na-folder-list"),
      t = o && o.querySelector("#na-note-list"),
      a = o && o.querySelector("#na-tag-list-wrap"),
      n = o && o.querySelector("#na-filter-banner"),
      r = o && o.querySelector(".na-search");
    (e && (e.innerHTML = de()),
      t && (t.innerHTML = V()),
      a && (a.innerHTML = ce()),
      n && (n.innerHTML = pe()));
    var i = o && o.querySelector(".na-due-banner"),
      l = ue();
    i ? (l ? (i.outerHTML = l) : i.remove()) : l && r && r.insertAdjacentHTML("afterend", l);
  }
  function ve(e, t) {
    var a = o.querySelector("#na-title-input"),
      n = o.querySelector("#na-editor"),
      r = o.querySelector("#na-preview"),
      i = o.querySelector("#na-move-select");
    (a &&
      (a.oninput = function () {
        le(e, a.value, n ? n.value : e.content);
        var l,
          d =
            o.querySelector('.na-note-item[data-id="' + e.id + '"] .na-note-item-title') ||
            ((l = o.querySelector('[data-action="select-note"][data-id="' + e.id + '"]'))
              ? l.querySelector(".na-note-item-title")
              : null);
        d && (d.textContent = a.value || "Untitled Note");
      }),
      n &&
        !t &&
        (n.oninput = function () {
          (le(e, a ? a.value : e.title, n.value),
            r &&
              (_ && clearTimeout(_),
              (_ = setTimeout(function () {
                r.innerHTML = K(n.value);
              }, 150))));
          var l = o.querySelector(
            '[data-action="select-note"][data-id="' + e.id + '"] .na-note-item-snippet'
          );
          l && (l.textContent = ae(n.value));
          var d = o.querySelector(".na-status-row > span:last-child");
          d && (d.textContent = ye(n.value));
        }),
      i &&
        (i.onchange = function () {
          (function (l, d) {
            var A = w(l);
            A && ((A.folderId = d || null), m(), f());
          })(e.id, i.value);
        }));
  }
  function ge(e) {
    var t = o.querySelector("#na-tag-input"),
      a = o.querySelector("#na-link-type-select"),
      n = o.querySelector("#na-link-label-input"),
      r = o.querySelector("#na-revise-input");
    (t &&
      (t.onkeydown = function (i) {
        (i.key !== "Enter" && i.key !== ",") ||
          (i.preventDefault(),
          (function (l, d) {
            (d = (d || "").trim().toLowerCase().slice(0, 24)) &&
              (Array.isArray(l.tags) || (l.tags = []),
              l.tags.indexOf(d) === -1 && l.tags.push(d),
              (l.updatedAt = g()),
              m());
          })(e, t.value),
          (t.value = ""),
          z(e),
          f());
      }),
      a &&
        (a.onchange = function () {
          var i = a.value,
            l = n ? n.value : e.linkedLabel,
            d = i === "dsa" ? ie(l) : null;
          (re(e, i, l, d ? d.link : null), z(e), f());
        }),
      n &&
        (n.onchange = function () {
          var i = a ? a.value : e.linkType,
            l = n.value,
            d = i === "dsa" ? ie(l) : null;
          (re(e, i, l, d ? d.link : null), z(e), f());
        }),
      r &&
        (r.onchange = function () {
          (oe(e, r.value), z(e), f());
        }));
  }
  function z(e) {
    var t = o && o.querySelector("#na-main"),
      a = t && t.querySelector(".na-meta-row");
    if (a) {
      var n = document.createElement("div");
      ((n.innerHTML = fe(e)), a.replaceWith(n.querySelector(".na-meta-row")), ge(e));
    }
  }
  function be(e) {
    if (e.target && e.target.id === "na-search-input") {
      var t = e.target.value;
      (L && clearTimeout(L),
        (L = setTimeout(function () {
          ((u().ui.search = t), m());
          var a = o.querySelector("#na-note-list");
          a && (a.innerHTML = V());
        }, 180)));
    }
  }
  function he(e) {
    var t = e.target.closest("[data-action]");
    if (t) {
      var a,
        n = t.getAttribute("data-action"),
        r = t.getAttribute("data-id"),
        i = t.getAttribute("data-tag");
      if (n === "select-folder")
        (function (c) {
          var s = u();
          ((s.ui.activeFolderId = c), (s.ui.activeTag = null), (s.ui.showDueOnly = !1), m(), f());
        })(r);
      else if (n === "new-folder")
        (function () {
          var c = window.prompt("New folder name:");
          if (c && c.trim()) {
            var s = { id: q(), name: c.trim().slice(0, 40) };
            (u().folders.push(s), m(), f());
          }
        })();
      else if (n === "rename-folder")
        (function (c) {
          var s = te(c);
          if (s) {
            var v = window.prompt("Rename folder:", s.name);
            v && v.trim() && ((s.name = v.trim().slice(0, 40)), m(), f());
          }
        })(r);
      else if (n === "delete-folder")
        (function (c) {
          if (window.confirm("Delete this folder? Notes inside will move to General.")) {
            var s = X(),
              v = s.findIndex(function (y) {
                return y.id === c;
              });
            if (v !== -1) {
              var N = s.find(function (y) {
                return y.id !== c;
              });
              (O().forEach(function (y) {
                y.folderId === c && (y.folderId = N ? N.id : null);
              }),
                s.splice(v, 1),
                u().ui.activeFolderId === c && (u().ui.activeFolderId = "all"),
                m(),
                f(),
                x());
            }
          }
        })(r);
      else if (n === "new-note") Se();
      else if (n === "quick-capture") Te();
      else if (n === "select-note")
        (function (c) {
          ((u().ui.activeNoteId = c), m(), f(), x());
        })(r);
      else if (n === "delete-note")
        (function (c) {
          var s = w(c);
          s &&
            ((s.deletedAt = g()),
            (s.updatedAt = g()),
            u().ui.activeNoteId === c && (u().ui.activeNoteId = (E()[0] && E()[0].id) || null),
            m(),
            f(),
            x());
        })(r);
      else if (n === "restore-note")
        (function (c) {
          var s = w(c);
          s && ((s.deletedAt = null), (s.updatedAt = g()), m(), f(), x());
        })(r);
      else if (n === "delete-forever")
        (function (c) {
          if (window.confirm("Permanently delete this note? This cannot be undone.")) {
            var s = u(),
              v = s.notes.findIndex(function (N) {
                return N.id === c;
              });
            v !== -1 &&
              (s.notes.splice(v, 1),
              s.ui.activeNoteId === c &&
                (s.ui.activeNoteId = s.notes.length ? E()[0] && E()[0].id : null),
              m(),
              f(),
              x());
          }
        })(r);
      else if (n === "pin-note")
        (function (c) {
          var s = w(c);
          s && ((s.pinned = !s.pinned), m(), f());
        })(r);
      else if (n === "set-view") Ie(t.getAttribute("data-view"));
      else if (n === "select-tag")
        (function (c) {
          var s = u();
          ((s.ui.activeTag = s.ui.activeTag === c ? null : c),
            (s.ui.showDueOnly = !1),
            (s.ui.activeFolderId = "all"),
            m(),
            f());
        })(i);
      else if (n === "clear-tag-filter") ((u().ui.activeTag = null), m(), f());
      else if (n === "show-due")
        (((a = u()).ui.showDueOnly = !0),
          (a.ui.activeTag = null),
          (a.ui.activeFolderId = "all"),
          m(),
          f());
      else if (n === "clear-due-filter") ((u().ui.showDueOnly = !1), m(), f());
      else if (n === "remove-tag") {
        var l = w(r);
        l &&
          ((function (c, s) {
            Array.isArray(c.tags) &&
              ((c.tags = c.tags.filter(function (v) {
                return v !== s;
              })),
              (c.updatedAt = g()),
              m());
          })(l, i),
          z(l),
          f());
      } else if (n === "clear-revise") {
        var d = w(r);
        d && (oe(d, null), z(d), f());
      } else if (n === "toggle-sidebar") {
        var A = o.querySelector(".na-wrap");
        (function (c) {
          ((u().ui.sidebarOpen = c), m());
          var s = o && o.querySelector(".na-wrap");
          s && s.setAttribute("data-sidebar", c ? "open" : "closed");
        })(!(A && A.getAttribute("data-sidebar") === "open"));
      } else if (n === "toggle-export") {
        var D = o.querySelector("#na-export-menu"),
          De = D && D.getAttribute("data-open") !== "true";
        (D &&
          (D.setAttribute("data-open", De ? "true" : "false"),
          t.setAttribute("aria-expanded", De ? "true" : "false")),
          e.stopPropagation());
      } else if (n === "toggle-templates") {
        var I = o.querySelector("#na-templates-menu"),
          Ie = I && I.getAttribute("data-open") !== "true";
        (I &&
          (I.setAttribute("data-open", Ie ? "true" : "false"),
          t.setAttribute("aria-expanded", Ie ? "true" : "false")),
          e.stopPropagation());
      } else if (n === "new-from-template") {
        ze(t.getAttribute("data-template"));
        var j = o.querySelector("#na-templates-menu");
        j && j.setAttribute("data-open", "false");
        var jb = o.querySelector('[data-action="toggle-templates"]');
        jb && jb.setAttribute("aria-expanded", "false");
      } else if (n === "toggle-zen") {
        T = !T;
        var C = o.querySelector(".na-wrap");
        (C && C.setAttribute("data-zen", T ? "true" : "false"), x());
      } else if (n === "export") {
        var P = t.getAttribute("data-format");
        (function (c, s) {
          if (c) {
            var v =
              (c.title || "untitled")
                .replace(/[^\w\- ]+/g, "")
                .trim()
                .replace(/\s+/g, "-")
                .toLowerCase() || "untitled";
            s === "md"
              ? Z(v + ".md", c.content || "", "text/markdown")
              : s === "txt"
                ? Z(v + ".txt", c.content || "", "text/plain")
                : s === "html"
                  ? Z(
                      v + ".html",
                      "<!doctype html><html><head><meta charset='utf-8'><title>" +
                        p(c.title) +
                        "</title></head><body>" +
                        K(c.content) +
                        "</body></html>",
                      "text/html"
                    )
                  : s === "json" &&
                    Z("arise-notes-backup.json", JSON.stringify(u(), null, 2), "application/json");
          }
        })(w(u().ui.activeNoteId), P);
        var $ = o.querySelector("#na-export-menu");
        $ && $.setAttribute("data-open", "false");
        var $b = o.querySelector('[data-action="toggle-export"]');
        $b && $b.setAttribute("aria-expanded", "false");
      }
    } else {
      var R = o.querySelector("#na-export-menu");
      R && R.setAttribute("data-open", "false");
      var Rb = o.querySelector('[data-action="toggle-export"]');
      Rb && Rb.setAttribute("aria-expanded", "false");
      var U = o.querySelector("#na-templates-menu");
      U && U.setAttribute("data-open", "false");
      var Ub = o.querySelector('[data-action="toggle-templates"]');
      Ub && Ub.setAttribute("aria-expanded", "false");
    }
  }
  function ye(e) {
    var t = (e || "").trim(),
      a = t ? t.split(/\s+/).length : 0,
      n = (e || "").length;
    return a + " word" + (a === 1 ? "" : "s") + " · " + n + " char" + (n === 1 ? "" : "s");
  }
  function qe(e) {
    var t = new Date().toLocaleDateString();
    return e === "dsa"
      ? {
          title: "DSA Post-Mortem - ",
          content: `# DSA Post-Mortem

## Problem


## My Approach


## Time & Space Complexity


## Where I Got Stuck / Mistakes


## Follow-ups / Related Problems

`,
          tags: ["dsa-post-mortem"],
          linkType: "dsa"
        }
      : e === "contest"
        ? {
            title: "Contest Retro - " + t,
            content: `# Contest Retro

## Contest


## Rank / Rating Change


## Problems Solved


## Problems Missed


## What Went Well


## What To Improve


## Action Items

- [ ] 
`,
            tags: ["contest-retro"],
            linkType: "none"
          }
        : e === "interview"
          ? {
              title: "Interview Prep - ",
              content: `# Interview Prep

## Question


## My Answer


## Model Answer


## Follow-up Questions


## Self-Rating (1-5)

`,
              tags: ["interview-prep"],
              linkType: "interview"
            }
          : { title: "Untitled Note", content: "", tags: [], linkType: "none" };
  }
  function ze(e) {
    var t = u(),
      a = qe(e),
      n =
        t.ui.activeFolderId !== "all" && t.ui.activeFolderId !== "trash"
          ? t.ui.activeFolderId
          : t.folders[0] && t.folders[0].id,
      r = {
        id: q(),
        folderId: n || null,
        title: a.title,
        content: a.content,
        pinned: !1,
        tags: a.tags.slice(),
        linkType: a.linkType,
        linkedLabel: "",
        reviseAt: null,
        deletedAt: null,
        linkedUrl: null,
        createdAt: g(),
        updatedAt: g()
      };
    (t.notes.unshift(r),
      (t.ui.activeNoteId = r.id),
      (t.ui.viewMode = "edit"),
      t.ui.activeFolderId === "trash" && (t.ui.activeFolderId = "all"),
      m(),
      f(),
      x(),
      setTimeout(function () {
        var i = o && o.querySelector("#na-title-input");
        i && (i.focus(), i.setSelectionRange(i.value.length, i.value.length));
      }, 0));
  }
  function De() {
    if (!Q) {
      Q = !0;
      var e = [];
      try {
        var t = localStorage.getItem("projects");
        e = t ? JSON.parse(t) : [];
      } catch {
        e = [];
      }
      M = (Array.isArray(e) ? e : [])
        .filter(function (n) {
          return n && n.title;
        })
        .map(function (n) {
          return { title: n.title };
        });
      var a = o && o.querySelector("#na-project-datalist");
      a &&
        (a.innerHTML = M.map(function (n) {
          return '<option value="' + p(n.title) + '"></option>';
        }).join(""));
    }
  }
  function je() {
    try {
      typeof Notification < "u" &&
        Notification.permission === "default" &&
        Notification.requestPermission();
    } catch {}
  }
  function we() {
    try {
      if (typeof Notification > "u" || Notification.permission !== "granted") return;
      Y().forEach(function (e) {
        G[e.id] ||
          ((G[e.id] = !0),
          (function () {
            try {
              new Notification("Revision due: " + (e.title || "Untitled Note"), {
                body: "Tap to review this note.",
                tag: "na-revise-" + e.id
              });
            } catch {}
          })());
      });
    } catch {}
  }
  function Fe() {
    (we(), (W = setInterval(we, 3e5)));
  }
  function xe(e) {
    e.key === "Escape" &&
      T &&
      ((T = !1),
      (function () {
        var t = o && o.querySelector(".na-wrap");
        t && t.setAttribute("data-zen", "false");
      })(),
      x());
  }
})();
