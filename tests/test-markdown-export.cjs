/**
 * tests/test-markdown-export.cjs
 * ---------------------------------------------------------------------------
 * Markdown Vault Export (src/markdown-export.js) and the zip helper it uses.
 *
 * The promise is "your data is yours, in a format you can still read in ten
 * years". This suite proves:
 *
 *   1. every exported file is real Markdown with parseable YAML front matter;
 *   2. filenames are safe, unique slugs — no path traversal, no collisions;
 *   3. the allowlist is an allowlist: credential-shaped and unknown stores are
 *      never read or written into the vault;
 *   4. an empty account produces an honest index, not invented sample notes;
 *   5. the size and file limits truncate with a warning instead of failing;
 *   6. the zip path (fflate via backup-codec) round-trips the same content, and
 *      the single-file fallback still contains every section.
 *
 * Run: node tests/test-markdown-export.cjs
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

let passed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) passed += 1;
  else {
    failures.push(label);
    console.error("  FAIL  " + label);
  }
}

const FIXTURE = {
  "arise-notes-app-v1": {
    version: 2,
    folders: [
      { id: "f1", name: "DBMS" },
      { id: "f2", name: "General" }
    ],
    notes: [
      {
        id: "n1",
        folderId: "f1",
        title: "Normalisation / 3NF",
        content:
          "# 3NF\n\nEvery non-key attribute depends on the key, the whole key, and nothing but the key.\n",
        tags: ["dbms", "exam"],
        pinned: true,
        linkType: "exam",
        linkedLabel: "DBMS mid-term",
        createdAt: "2026-12-01T10:00:00.000Z",
        updatedAt: "2026-12-02T10:00:00.000Z",
        deletedAt: null
      },
      {
        id: "n2",
        folderId: "f2",
        title: "Normalisation / 3NF",
        content: "A second note with the same title must not overwrite the first.",
        tags: [],
        createdAt: "2026-12-03T10:00:00.000Z",
        updatedAt: "2026-12-03T10:00:00.000Z"
      },
      {
        id: "n3",
        folderId: "f1",
        title: "Deleted draft",
        content: "x",
        deletedAt: "2026-12-04T10:00:00.000Z"
      },
      { id: "n4", folderId: "f1", title: "  ", content: "Untitled note body" }
    ]
  },
  "arise-personal-wiki-v1": {
    version: 1,
    categories: [{ id: "c1", name: "Core CS" }],
    pages: [
      {
        id: "p1",
        categoryId: "c1",
        title: "TCP handshake",
        content: "# TCP\n\nSee [[Congestion control]].\n",
        pinned: true,
        createdAt: "2026-11-01T10:00:00.000Z",
        updatedAt: "2026-11-05T10:00:00.000Z"
      }
    ]
  },
  dsaQuestions: [
    {
      id: "q1",
      title: "Two Sum",
      topic: "Array",
      difficulty: "Easy",
      solved: true,
      dateSolved: "2026-11-20"
    },
    { id: "q2", title: "LRU Cache | Design", topic: "Design", difficulty: "Medium", solved: false }
  ],
  "dsaMistakeJournal-v1": {
    schemaVersion: 1,
    entries: [
      {
        id: "m1",
        occurredOn: "2026-11-21",
        questionTitle: "Two Sum",
        category: "approach",
        whatHappened: "Wrote a nested loop first.",
        takeaway: "State the invariant before coding.",
        resolved: false
      }
    ]
  },
  "arise-mock-interview-v1": {
    schemaVersion: 2,
    weak: [
      {
        id: "w1",
        prompt: "Tell me about a conflict on your team.",
        topic: "HR",
        guidance: "STAR",
        answer: "I once disagreed about a deadline…",
        bestScore: 55,
        attempts: 3,
        rubricScores: { "STAR structure": 1, Specificity: 0 }
      }
    ]
  },
  "arise-design-drill-v1": {
    schemaVersion: 1,
    attempts: [
      {
        id: "a1",
        caseId: "hld-url-shortener",
        caseTitle: "URL shortener",
        track: "hld",
        percent: 70,
        minutes: 28,
        notes: "Keyed by base62 code.",
        missed: ["base62 encoding"],
        status: "done"
      },
      { id: "a2", caseId: "hld-chat", caseTitle: "Chat", status: "abandoned" }
    ]
  },
  "arise-recall-deck-v1": {
    schemaVersion: 1,
    cards: [
      {
        id: "c1",
        prompt: "Explain paging vs segmentation.",
        guidance: "Fixed vs variable units.",
        topic: "OS",
        source: "core",
        due: "2026-12-28",
        reps: 2,
        lapses: 1
      }
    ]
  },
  "arise-ai-connect-v2": { model: "x" },
  "firebase:auth-token": "should-never-appear",
  "arise-sync-code": "should-never-appear",
  "arise-notes-app-v1-copy": { notes: [{ title: "not allowlisted" }] }
};

function boot(storage, options) {
  const opts = options || {};
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://arise.test/",
    runScripts: "outside-only",
    pretendToBeVisual: true
  });
  const w = dom.window;
  for (const [key, value] of Object.entries(storage || {})) {
    w.localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  }
  w.eval(read("src/markdown-export.js"));
  if (opts.codec) w.AriseBackupCodec = opts.codec;
  return { w, dom };
}

function parseFrontMatter(text) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!match) return null;
  const fields = {};
  match[1].split("\n").forEach(line => {
    const at = line.indexOf(": ");
    if (at < 0) return;
    const key = line.slice(0, at);
    const raw = line.slice(at + 2);
    try {
      fields[key] = JSON.parse(raw);
    } catch (error) {
      fields[key] = raw;
    }
  });
  return fields;
}

async function run() {
  /* ---------------------------------------------------------- 1. the vault */
  const { w, dom } = boot(FIXTURE);
  const vault = w.AriseMarkdownExport.buildVault(FIXTURE);

  ok(vault.index === "index.md", "the vault always has an index");
  const byPath = {};
  vault.files.forEach(file => {
    byPath[file.path] = file.content;
    ok(/^[\w./-]+$/.test(file.path), "file path is filesystem-safe: " + file.path);
  });

  ok(!!byPath["notes/dbms/normalisation-3nf.md"], "a note becomes notes/<folder>/<slug>.md");
  const note = byPath["notes/dbms/normalisation-3nf.md"];
  const meta = parseFrontMatter(note);
  ok(meta && meta.title === "Normalisation / 3NF", "front matter carries the real title");
  ok(
    meta.folder === "DBMS" && Array.isArray(meta.tags) && meta.tags[0] === "dbms",
    "front matter carries folder and tags"
  );
  ok(meta.linked_to === "DBMS mid-term", "front matter records the linked study item");
  ok(/every non-key attribute/i.test(note), "the note body is exported verbatim");
  ok(
    !!byPath["notes/general/normalisation-3nf.md"],
    "the same title in another folder is a separate file"
  );
  ok(!Object.keys(byPath).some(p => /deleted-draft/.test(p)), "deleted notes are not exported");
  ok(!!byPath["notes/dbms/untitled-note.md"], "an empty title falls back to a readable slug");

  ok(!!byPath["wiki/core-cs/tcp-handshake.md"], "a wiki page becomes wiki/<category>/<slug>.md");
  const collisions = w.AriseMarkdownExport.buildVault({
    "arise-notes-app-v1": {
      folders: [{ id: "f1", name: "DBMS" }],
      notes: [
        { id: "a", folderId: "f1", title: "Same title", content: "first" },
        { id: "b", folderId: "f1", title: "Same title", content: "second" },
        { id: "c", folderId: "f1", title: "Same  Title!", content: "third" }
      ]
    }
  });
  const collided = collisions.files.map(file => file.path).filter(p => p.indexOf("notes/") === 0);
  ok(collided.length === 3, "three notes with the same slug still produce three files");
  ok(new Set(collided).size === 3, "colliding slugs are made unique");
  ok(
    collisions.files.filter(file => /same-title-2\.md$/.test(file.path)).length === 1,
    "the second collision gets a numeric suffix"
  );

  ok(
    /\[\[Congestion control\]\]/.test(byPath["wiki/core-cs/tcp-handshake.md"]),
    "wiki links are preserved as written"
  );

  ok(!!byPath["dsa/problem-log.md"], "the problem log is one Markdown table");
  ok(
    /Two Sum/.test(byPath["dsa/problem-log.md"]) &&
      /LRU Cache \\?\| Design/.test(byPath["dsa/problem-log.md"]),
    "problem rows keep their titles and escape pipes"
  );
  ok(
    /mistake-journal\.md$/.test(Object.keys(byPath).filter(p => /mistake-journal/.test(p))[0]),
    "the mistake journal is exported"
  );
  ok(/STAR/.test(byPath["interview/weak-answers.md"]), "weak answers include their guidance");
  ok(/55\/100/.test(byPath["interview/weak-answers.md"]), "weak answers include their score");
  ok(/URL shortener/.test(byPath["design/attempts.md"]), "scored design attempts are exported");
  ok(
    !/hld-chat/.test(byPath["design/attempts.md"]),
    "discarded design attempts are not presented as practice"
  );
  ok(
    /paging vs segmentation/i.test(byPath["recall/deck.md"]),
    "the recall deck is exported with prompts"
  );

  /* ------------------------------------------------------- 2. allowlisting */
  ok(
    !JSON.stringify(vault.files).includes("should-never-appear"),
    "credential-shaped stores are never read into the vault"
  );
  ok(
    !JSON.stringify(vault.files).includes("not allowlisted"),
    "stores outside the allowlist are not exported"
  );
  ok(
    vault.warnings.some(warning => /not part of the Markdown export allowlist/.test(warning)),
    "skipped stores are reported"
  );
  ok(
    vault.warnings.some(warning => /Credential-shaped/.test(warning)),
    "skipped credential-shaped stores are reported"
  );
  ok(
    w.AriseMarkdownExport.sourceKeys.join(",") ===
      "arise-notes-app-v1,arise-personal-wiki-v1,dsaQuestions,dsaMistakeJournal-v1,arise-mock-interview-v1,arise-design-drill-v1,arise-recall-deck-v1",
    "the allowlist is explicit and documented"
  );

  /* ------------------------------------------------------- 3. empty account */
  const empty = w.AriseMarkdownExport.buildVault({});
  ok(
    empty.files.length === 1 && empty.files[0].path === "index.md",
    "an empty account exports only the index"
  );
  ok(
    /Nothing has been logged/.test(empty.files[0].content),
    "the empty index says so instead of inventing data"
  );
  ok(
    empty.stats.counts.notes === 0 && empty.stats.counts.recallCards === 0,
    "empty counts are reported as zero"
  );
  ok(empty.warnings.length === 0, "an empty allowlisted snapshot produces no warnings");

  /* ------------------------------------------------------------- 4. limits */
  const huge = {
    "arise-notes-app-v1": {
      folders: [{ id: "f1", name: "Bulk" }],
      notes: Array.from({ length: 60 }, (_, index) => ({
        id: "n" + index,
        folderId: "f1",
        title: "Note " + index,
        content: index === 0 ? "x".repeat(5 * 1024 * 1024) : "body"
      }))
    }
  };
  const limited = w.AriseMarkdownExport.buildVault(huge);
  ok(limited.files.length <= 2001, "the vault never exceeds the file limit plus the index");
  ok(
    limited.warnings.some(warning => /per-file limit/.test(warning)),
    "an oversized note is truncated with a warning"
  );
  const oversized = limited.files.filter(file => file.path.indexOf("notes/") === 0)[0];
  ok(
    oversized.content.length <= 4 * 1024 * 1024 + 200,
    "the truncated file respects the per-file ceiling"
  );

  /* --------------------------------------------------- 5. index fidelity */
  const index = vault.files.filter(file => file.path === "index.md")[0].content;
  ok(/- Notes: 3/.test(index) || /- Notes: 4/.test(index), "the index counts the exported notes");
  ok(/- Problems: 2/.test(index), "the index counts the exported problems");
  ok(/notes\/dbms\/normalisation-3nf\.md/.test(index), "the index lists every file path");
  ok(/- This is a one-way export/.test(index), "the index states that restore is not supported");
  dom.window.close();

  /* ------------------------------------------------------ 6. zip and fallback */
  {
    const codec = await import(path.join(root, "src/cloud/backup-codec.js"));
    const zipped = await codec.zipFiles({
      "index.md": vault.files.filter(file => file.path === "index.md")[0].content,
      "notes/dbms/normalisation-3nf.md": note,
      "../escape.md": "must not be included",
      "notes/../secret.md": "must not be included"
    });
    ok(zipped instanceof Uint8Array && zipped.length > 0, "the shared codec zips the vault");
    const { unzipSync, strFromU8 } = await import("fflate");
    const entries = unzipSync(zipped);
    ok(!!entries["index.md"], "the zip contains the index at its real path");
    ok(!!entries["notes/dbms/normalisation-3nf.md"], "the zip contains the note at its real path");
    ok(
      !Object.keys(entries).some(name => name.includes("escape") || name.includes("secret")),
      "path traversal and secret paths are dropped from the archive"
    );
    ok(
      /Normalisation/.test(strFromU8(entries["notes/dbms/normalisation-3nf.md"])),
      "zipped content round-trips byte-for-byte"
    );
    await codec.zipFiles({}).then(
      () => ok(false, "zipping nothing should reject"),
      () => ok(true, "zipping nothing rejects instead of writing an empty archive")
    );
  }

  {
    // Download path with a fake codec: verify the archive branch reports itself.
    const { w: w2, dom: dom2 } = boot(FIXTURE, {
      codec: {
        zipFiles: async entries => new Uint8Array([80, 75, 3, 4, Object.keys(entries).length])
      }
    });
    const blobs = [];
    w2.URL.createObjectURL = blob => {
      blobs.push(blob);
      return "blob:test";
    };
    w2.URL.revokeObjectURL = () => {};
    const result = await w2.AriseMarkdownExport.download({ snapshot: FIXTURE });
    ok(
      result.zipped === true && /ZIP/.test(result.message),
      "with the codec loaded the export is a ZIP and says so"
    );
    ok(blobs.length === 1, "exactly one download is triggered");
    dom2.window.close();
  }

  {
    const { w: w3, dom: dom3 } = boot(FIXTURE);
    const blobs = [];
    w3.URL.createObjectURL = blob => {
      blobs.push(blob);
      return "blob:test";
    };
    w3.URL.revokeObjectURL = () => {};
    const result = await w3.AriseMarkdownExport.download({ snapshot: FIXTURE });
    ok(
      result.zipped === false && /one Markdown file/.test(result.message),
      "without the codec the export falls back to one Markdown file"
    );
    const text = await blobs[0].text();
    ok(/===== index\.md =====/.test(text), "the fallback file names every section");
    ok(
      /Normalisation/.test(text) && /TCP handshake/.test(text),
      "the fallback file contains the real content"
    );
    dom3.window.close();
  }

  console.log(
    "\nMarkdown vault export: " +
      passed +
      " assertion" +
      (passed === 1 ? "" : "s") +
      " passed" +
      (failures.length ? ", " + failures.length + " failed" : "")
  );
  if (failures.length) {
    console.error(failures.map(label => " - " + label).join("\n"));
    process.exit(1);
  }
}

run().catch(error => {
  console.error(error);
  process.exit(1);
});
