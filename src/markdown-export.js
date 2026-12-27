/* ==========================================================================
   Markdown Vault Export (src/markdown-export.js)
   --------------------------------------------------------------------------
   Everything a student writes in Arise — notes, wiki pages, the DSA problem
   log, the mistake journal, weak interview answers, design attempts and recall
   cards — could only be read inside Arise. The only export was a whole-account
   JSON/ZIP backup, which is a restore format, not something you can read in
   Obsidian, Notion or a Git repo over four years.

   This module is one-way and user-initiated. It reads an explicit allowlist of
   stores and writes nothing at all:

     notes         -> notes/<folder>/<title>.md      (front matter + body)
     wiki          -> wiki/<category>/<title>.md
     problems      -> dsa/problem-log.md
     mistakes      -> dsa/mistake-journal.md
     weak answers  -> interview/weak-answers.md
     design        -> design/attempts.md
     recall        -> recall/deck.md
     manifest      -> index.md

   Deliberate limits: 2000 files, 4 MiB per file and 25 MiB in total; anything
   beyond that is truncated and reported in the index instead of failing
   silently. Credential-shaped keys and anything outside the allowlist are never
   read. The archive is built with the existing fflate dependency through
   window.AriseBackupCodec.zipFiles when that module is loaded; without it the
   export falls back to one readable .md file.

   Public API (window.AriseMarkdownExport)
   ---------------------------------------
     sourceKeys                       the allowlist, for tests and docs
     buildVault(snapshot)             -> { files, index, stats, warnings }
     download(options)                -> { message, files, bytes, zipped }
     snapshot()                       -> the allowlisted raw store values
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseMarkdownExport) return;

  var MAX_FILES = 2000;
  var MAX_FILE_BYTES = 4 * 1024 * 1024;
  var MAX_TOTAL_BYTES = 25 * 1024 * 1024;
  var MAX_ITEMS_PER_SOURCE = 400;

  var SOURCES = [
    { key: "arise-notes-app-v1", label: "Notes", kind: "notes" },
    { key: "arise-personal-wiki-v1", label: "Wiki", kind: "wiki" },
    { key: "dsaQuestions", label: "DSA problem log", kind: "problems" },
    { key: "dsaMistakeJournal-v1", label: "Mistake journal", kind: "mistakes" },
    { key: "arise-mock-interview-v1", label: "Weak interview answers", kind: "mock" },
    { key: "arise-design-drill-v1", label: "Design attempts", kind: "design" },
    { key: "arise-recall-deck-v1", label: "Recall deck", kind: "recall" }
  ];
  var SOURCE_KEYS = SOURCES.map(function (source) {
    return source.key;
  });

  var SECRET_KEY =
    /(token|password|passwd|secret|credential|api[-_.]?key|sync[-_.]?code|private[-_.]?key)/i;

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function oneLine(value, max) {
    return String(value == null ? "" : value)
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max);
  }

  function parseValue(raw) {
    if (raw == null) return null;
    if (typeof raw !== "string") return raw;
    var text = raw.trim();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch (error) {
      return { __text: raw };
    }
  }

  function asString(value, max) {
    return String(value == null ? "" : value).slice(0, max == null ? 100000 : max);
  }

  function pad2(value) {
    return (value < 10 ? "0" : "") + value;
  }

  function isoDate(value) {
    if (!value) return "";
    var date = new Date(value);
    if (isNaN(date.getTime())) return "";
    return date.toISOString().slice(0, 10);
  }

  function slug(value, fallback) {
    var text = value == null ? "" : String(value);
    try {
      text = text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
    } catch (error) {
      /* Older engines may lack String#normalize; the ascii pass below still works. */
    }
    var out = text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
    if (!out) out = fallback || "untitled";
    return out;
  }

  function yamlValue(value) {
    return JSON.stringify(String(value == null ? "" : value));
  }

  function frontMatter(fields) {
    var lines = ["---"];
    Object.keys(fields).forEach(function (key) {
      var value = fields[key];
      if (value == null || value === "" || (Array.isArray(value) && !value.length)) return;
      if (Array.isArray(value)) {
        lines.push(key + ": [" + value.map(yamlValue).join(", ") + "]");
      } else {
        lines.push(key + ": " + yamlValue(value));
      }
    });
    lines.push("---", "");
    return lines.join("\n");
  }

  function uniquePath(used, path) {
    if (!used[path]) {
      used[path] = 1;
      return path;
    }
    var dot = path.lastIndexOf(".");
    var base = dot > 0 ? path.slice(0, dot) : path;
    var ext = dot > 0 ? path.slice(dot) : "";
    var index = used[path] + 1;
    var candidate = base + "-" + index + ext;
    while (used[candidate]) {
      index += 1;
      candidate = base + "-" + index + ext;
    }
    used[path] = index;
    used[candidate] = 1;
    return candidate;
  }

  function buildVault(snapshot) {
    var raw = snapshot && typeof snapshot === "object" ? snapshot : {};
    var files = [];
    var used = {};
    var warnings = [];
    var counts = {};
    var totalBytes = 0;
    var truncated = false;

    function addFile(path, content) {
      if (files.length >= MAX_FILES) {
        truncated = true;
        return false;
      }
      var text = asString(content, MAX_FILE_BYTES + 1);
      var bytes = text.length;
      if (bytes > MAX_FILE_BYTES) {
        text = text.slice(0, MAX_FILE_BYTES) + "\n\n…truncated by Arise at the per-file limit.\n";
        bytes = text.length;
        warnings.push("One " + path + " file was truncated at the per-file limit.");
      }
      if (totalBytes + bytes > MAX_TOTAL_BYTES) {
        truncated = true;
        warnings.push("The vault hit its total size limit; later entries were skipped.");
        return false;
      }
      totalBytes += bytes;
      files.push({ path: uniquePath(used, path), content: text });
      return true;
    }

    function store(kind) {
      for (var i = 0; i < SOURCES.length; i += 1) {
        if (SOURCES[i].kind === kind) return parseValue(raw[SOURCES[i].key]);
      }
      return null;
    }

    /* ------------------------------------------------------------- notes */
    var notesStore = store("notes");
    var notes = notesStore && Array.isArray(notesStore.notes) ? notesStore.notes : [];
    var folders = notesStore && Array.isArray(notesStore.folders) ? notesStore.folders : [];
    var folderNames = {};
    folders.forEach(function (folder) {
      if (folder && folder.id) folderNames[folder.id] = folder.name || "Folder";
    });
    var noteCount = 0;
    notes.slice(0, MAX_ITEMS_PER_SOURCE).forEach(function (note) {
      if (!note || typeof note !== "object" || note.deletedAt) return;
      var title = oneLine(note.title, 120) || "Untitled note";
      var folder = folderNames[note.folderId] || "Notes";
      var body =
        frontMatter({
          title: title,
          folder: folder,
          tags: Array.isArray(note.tags)
            ? note.tags
                .map(function (tag) {
                  return oneLine(tag, 40);
                })
                .filter(Boolean)
            : [],
          created: note.createdAt || "",
          updated: note.updatedAt || "",
          linked_to: note.linkType && note.linkType !== "none" ? oneLine(note.linkedLabel, 80) : ""
        }) +
        asString(note.content, MAX_FILE_BYTES) +
        "\n";
      if (addFile("notes/" + slug(folder, "notes") + "/" + slug(title) + ".md", body))
        noteCount += 1;
    });
    counts.notes = noteCount;

    /* -------------------------------------------------------------- wiki */
    var wikiStore = store("wiki");
    var pages = wikiStore && Array.isArray(wikiStore.pages) ? wikiStore.pages : [];
    var categories = wikiStore && Array.isArray(wikiStore.categories) ? wikiStore.categories : [];
    var categoryNames = {};
    categories.forEach(function (category) {
      if (category && category.id) categoryNames[category.id] = category.name || "Pages";
    });
    var wikiCount = 0;
    pages.slice(0, MAX_ITEMS_PER_SOURCE).forEach(function (page) {
      if (!page || typeof page !== "object") return;
      var title = oneLine(page.title, 120) || "Untitled page";
      var body =
        frontMatter({
          title: title,
          category: categoryNames[page.categoryId] || "Pages",
          created: page.createdAt || "",
          updated: page.updatedAt || "",
          pinned: page.pinned === true ? "yes" : ""
        }) +
        asString(page.content, MAX_FILE_BYTES) +
        "\n";
      if (
        addFile(
          "wiki/" + slug(categoryNames[page.categoryId] || "pages") + "/" + slug(title) + ".md",
          body
        )
      )
        wikiCount += 1;
    });
    counts.wiki = wikiCount;

    /* ---------------------------------------------------------- problems */
    var questions = store("problems");
    var problemList = Array.isArray(questions)
      ? questions
      : questions && Array.isArray(questions.questions)
        ? questions.questions
        : [];
    if (problemList.length) {
      var rows = problemList
        .slice(0, MAX_ITEMS_PER_SOURCE)
        .map(function (item) {
          if (!item || typeof item !== "object") return null;
          return (
            "| " +
            (oneLine(item.title || item.name, 100) || "Untitled").replace(/\|/g, "\\|") +
            " | " +
            (oneLine(item.topic, 60) || "—") +
            " | " +
            (oneLine(item.difficulty, 20) || "—") +
            " | " +
            (item.solved ? "solved" : "open") +
            " | " +
            (isoDate(item.dateSolved) || "—") +
            " |"
          );
        })
        .filter(Boolean);
      addFile(
        "dsa/problem-log.md",
        frontMatter({
          title: "DSA problem log",
          source: "Arise",
          exported: new Date().toISOString()
        }) +
          "| Problem | Topic | Difficulty | Status | Solved on |\n| --- | --- | --- | --- | --- |\n" +
          rows.join("\n") +
          "\n"
      );
      counts.problems = rows.length;
      if (problemList.length > rows.length)
        warnings.push("Only the first " + MAX_ITEMS_PER_SOURCE + " problems were exported.");
    } else {
      counts.problems = 0;
    }

    /* ---------------------------------------------------------- mistakes */
    var mistakeStore = store("mistakes");
    var entries = mistakeStore && Array.isArray(mistakeStore.entries) ? mistakeStore.entries : [];
    if (entries.length) {
      var sections = entries.slice(0, MAX_ITEMS_PER_SOURCE).map(function (entry) {
        if (!entry || typeof entry !== "object") return "";
        return (
          "## " +
          (oneLine(entry.questionTitle, 100) || "Mistake") +
          "\n\n- Date: " +
          (isoDate(entry.occurredOn || entry.createdAt) || "unknown") +
          "\n- Category: " +
          (oneLine(entry.category, 40) || "—") +
          "\n- Resolved: " +
          (entry.resolved ? "yes" : "no") +
          "\n\n" +
          (entry.whatHappened
            ? "**What happened.** " + asString(entry.whatHappened, 4000) + "\n\n"
            : "") +
          (entry.takeaway ? "**Takeaway.** " + asString(entry.takeaway, 4000) + "\n" : "")
        );
      });
      addFile(
        "dsa/mistake-journal.md",
        frontMatter({
          title: "Mistake journal",
          source: "Arise",
          exported: new Date().toISOString()
        }) + sections.filter(Boolean).join("\n")
      );
      counts.mistakes = entries.length;
    } else {
      counts.mistakes = 0;
    }

    /* ------------------------------------------------------ weak answers */
    var mock = store("mock");
    var weak = mock && Array.isArray(mock.weak) ? mock.weak : [];
    if (weak.length) {
      var weakSections = weak.slice(0, MAX_ITEMS_PER_SOURCE).map(function (item) {
        if (!item || typeof item !== "object") return "";
        var rubric =
          item.rubricScores && typeof item.rubricScores === "object"
            ? Object.keys(item.rubricScores)
                .map(function (key) {
                  return "- " + oneLine(key, 40) + ": " + Number(item.rubricScores[key]) + "/2";
                })
                .join("\n")
            : "";
        return (
          "## " +
          (oneLine(item.prompt, 200) || "Question") +
          "\n\n- Topic: " +
          (oneLine(item.topic, 60) || "—") +
          "\n- Best score: " +
          (item.bestScore == null ? "—" : item.bestScore + "/100") +
          "\n- Attempts: " +
          (item.attempts == null ? "—" : item.attempts) +
          (rubric ? "\n\n**Rubric**\n\n" + rubric : "") +
          (item.guidance ? "\n\n**Guidance.** " + asString(item.guidance, 2000) : "") +
          (item.answer ? "\n\n**Your last answer.**\n\n" + asString(item.answer, 8000) : "") +
          "\n"
        );
      });
      addFile(
        "interview/weak-answers.md",
        frontMatter({
          title: "Weak interview answers",
          source: "Arise",
          exported: new Date().toISOString()
        }) + weakSections.filter(Boolean).join("\n")
      );
      counts.weakAnswers = weak.length;
    } else {
      counts.weakAnswers = 0;
    }

    /* ----------------------------------------------------- design attempts */
    var design = store("design");
    var attempts = design && Array.isArray(design.attempts) ? design.attempts : [];
    var doneAttempts = attempts.filter(function (attempt) {
      return attempt && attempt.status === "done";
    });
    if (doneAttempts.length) {
      var attemptSections = doneAttempts.slice(0, MAX_ITEMS_PER_SOURCE).map(function (attempt) {
        return (
          "## " +
          (oneLine(attempt.caseTitle, 120) || "Design attempt") +
          "\n\n- Track: " +
          (attempt.track === "lld" ? "low-level" : "high-level") +
          "\n- Score: " +
          (attempt.percent == null ? "—" : attempt.percent + "%") +
          "\n- Minutes: " +
          (attempt.minutes == null ? "—" : attempt.minutes) +
          (attempt.missed && attempt.missed.length
            ? "\n- Missed concepts: " +
              attempt.missed
                .map(function (item) {
                  return oneLine(item, 60);
                })
                .join(", ")
            : "") +
          (attempt.notes ? "\n\n### Notes\n\n" + asString(attempt.notes, 20000) : "") +
          "\n"
        );
      });
      addFile(
        "design/attempts.md",
        frontMatter({
          title: "Design drill attempts",
          source: "Arise",
          exported: new Date().toISOString()
        }) + attemptSections.join("\n")
      );
      counts.designAttempts = doneAttempts.length;
    } else {
      counts.designAttempts = 0;
    }

    /* --------------------------------------------------------- recall deck */
    var recall = store("recall");
    var cards = recall && Array.isArray(recall.cards) ? recall.cards : [];
    if (cards.length) {
      var cardRows = cards.slice(0, MAX_ITEMS_PER_SOURCE).map(function (card) {
        return (
          "| " +
          oneLine(card.prompt, 160).replace(/\|/g, "\\|") +
          " | " +
          (oneLine(card.topic, 50) || "—") +
          " | " +
          (oneLine(card.source, 20) || "—") +
          " | " +
          (card.due || "—") +
          " | " +
          (card.reps == null ? 0 : card.reps) +
          "/" +
          (card.lapses == null ? 0 : card.lapses) +
          " |"
        );
      });
      var guidance = cards
        .slice(0, MAX_ITEMS_PER_SOURCE)
        .filter(function (card) {
          return card.guidance || card.answer;
        })
        .map(function (card) {
          return (
            "### " +
            oneLine(card.prompt, 200) +
            "\n\n" +
            asString(card.guidance || card.answer, 4000) +
            "\n"
          );
        });
      addFile(
        "recall/deck.md",
        frontMatter({ title: "Recall deck", source: "Arise", exported: new Date().toISOString() }) +
          "| Prompt | Topic | Source | Due | Reps/Lapses |\n| --- | --- | --- | --- | --- |\n" +
          cardRows.join("\n") +
          "\n\n## Key points\n\n" +
          (guidance.length ? guidance.join("\n") : "No guidance was recorded on these cards.\n")
      );
      counts.recallCards = cards.length;
    } else {
      counts.recallCards = 0;
    }

    /* --------------------------------------------------------- unknown keys */
    var unknown = Object.keys(raw).filter(function (key) {
      if (SOURCE_KEYS.indexOf(key) >= 0) return false;
      if (SECRET_KEY.test(key)) return false;
      return true;
    });
    if (unknown.length) {
      warnings.push(
        unknown.length +
          " other store(s) are not part of the Markdown export allowlist and were not read."
      );
    }
    var secrets = Object.keys(raw).filter(function (key) {
      return SECRET_KEY.test(key);
    });
    if (secrets.length) warnings.push("Credential-shaped store names were skipped entirely.");

    var exportedTotal = Object.keys(counts).reduce(function (sum, key) {
      return sum + (counts[key] || 0);
    }, 0);
    var index =
      frontMatter({
        title: "Arise vault",
        source: "Arise CSE workspace",
        exported: new Date().toISOString(),
        format: "markdown"
      }) +
      "# Arise vault\n\n" +
      (exportedTotal
        ? "This archive was exported from Arise. Every file is plain Markdown with YAML front matter, so it opens in Obsidian, Notion, VS Code or a Git repository.\n"
        : "Nothing has been logged in the exported areas yet, so this vault contains only this index.\n") +
      "\n## Contents\n\n" +
      "- Notes: " +
      (counts.notes || 0) +
      "\n- Wiki pages: " +
      (counts.wiki || 0) +
      "\n- Problems: " +
      (counts.problems || 0) +
      "\n- Mistakes: " +
      (counts.mistakes || 0) +
      "\n- Weak interview answers: " +
      (counts.weakAnswers || 0) +
      "\n- Design attempts: " +
      (counts.designAttempts || 0) +
      "\n- Recall cards: " +
      (counts.recallCards || 0) +
      "\n\n## Files\n\n" +
      files
        .map(function (file) {
          return "- `" + file.path + "`";
        })
        .join("\n") +
      "\n\n## Notes\n\n" +
      "- This is a one-way export. Importing it back into Arise is not supported; use the account backup for restore.\n" +
      "- Wiki `[[links]]` are preserved as written.\n" +
      (truncated
        ? "- Some entries were skipped because the vault hit its size or file limit.\n"
        : "") +
      (warnings.length
        ? "\n### Warnings\n\n" +
          warnings
            .map(function (warning) {
              return "- " + warning;
            })
            .join("\n") +
          "\n"
        : "");
    var indexPath = "index.md";
    files.unshift({ path: indexPath, content: index });

    return {
      files: files,
      index: indexPath,
      stats: {
        files: files.length,
        bytes: totalBytes,
        counts: counts
      },
      warnings: warnings,
      truncated: truncated
    };
  }

  function snapshot() {
    var out = {};
    var source = null;
    try {
      if (window.AriseStorage && typeof window.AriseStorage.localSnapshot === "function")
        source = window.AriseStorage.localSnapshot();
    } catch (error) {
      source = null;
    }
    SOURCE_KEYS.forEach(function (key) {
      try {
        var value =
          source && Object.prototype.hasOwnProperty.call(source, key)
            ? source[key]
            : localStorage.getItem(key);
        if (value != null) out[key] = value;
      } catch (error) {
        /* A blocked storage read means that area is simply not exported. */
      }
    });
    return out;
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 5000);
  }

  function download(options) {
    var opts = options || {};
    var vault = buildVault(opts.snapshot || snapshot());
    var stamp = new Date().toISOString().slice(0, 10);
    var codec = window.AriseBackupCodec;
    var zipped = false;
    var payload;
    if (codec && typeof codec.zipFiles === "function") {
      var entries = {};
      vault.files.forEach(function (file) {
        entries[file.path] = file.content;
      });
      payload = codec.zipFiles(entries);
      zipped = true;
    } else {
      payload = Promise.resolve(null);
    }
    return Promise.resolve(payload).then(function (bytes) {
      if (zipped && bytes) {
        downloadBlob(
          new Blob([bytes], { type: "application/zip" }),
          "arise-vault-" + stamp + ".zip"
        );
        return {
          message:
            "Markdown vault exported as a ZIP (" +
            vault.files.length +
            " file" +
            (vault.files.length === 1 ? "" : "s") +
            "). Open it in Obsidian, Notion or your editor.",
          files: vault.files.length,
          bytes: vault.stats.bytes,
          zipped: true,
          warnings: vault.warnings
        };
      }
      var single = vault.files
        .map(function (file) {
          return "\n\n<!-- ===== " + file.path + " ===== -->\n\n" + file.content;
        })
        .join("\n");
      downloadBlob(new Blob([single], { type: "text/markdown" }), "arise-vault-" + stamp + ".md");
      return {
        message:
          "ZIP support is not loaded in this session, so the vault was exported as one Markdown file (" +
          vault.files.length +
          " sections).",
        files: vault.files.length,
        bytes: vault.stats.bytes,
        zipped: false,
        warnings: vault.warnings
      };
    });
  }

  window.AriseMarkdownExport = {
    apiVersion: 1,
    sourceKeys: SOURCE_KEYS.slice(),
    buildVault: buildVault,
    snapshot: snapshot,
    download: download
  };
})();
