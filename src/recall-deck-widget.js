/* ==========================================================================
   Recall Deck (src/recall-deck-widget.js)
   --------------------------------------------------------------------------
   The workspace could schedule a "close the book and recall" study block
   (Exam Tracker) and remembered which interview answers were weak (Mock
   Interview Loop), but it had no card bank, no retrieval prompt and no review
   history for either. Spaced repetition existed only for solved DSA questions
   and revision-flagged dev tasks.

   This module is that missing retrieval surface. It owns exactly one store and
   reads a few others without ever writing to them:

     reads (never writes)
       arise-mock-interview-v1     weak answers -> "answer it again" cards
       arise-notes-app-v1          note titles -> prompts you choose to add
       AriseCSEFullSyllabusConfig  syllabus units -> generated prompts
       AriseDayPlan.today()        today's planned minutes (queue cap)

     owns
       arise-recall-deck-v1 (schemaVersion 1)
         cards[]     bounded 2000, SM-2 schedule from window.AriseSRS
         reviews[]   bounded 600 most recent grades
         settings    dailyCap, includeCore, syllabusScope, active tab

   Public API (window.AriseRecallDeck)
   -----------------------------------
     storageKey
     cards() / due({ now, limit }) / dueCount({ now })
     addCard(input, { now }) / addCorePrompts({ now })
     addSyllabusCards({ scope, now }) / importWeakAnswers({ now })
     grade(cardId, grade, { now })
     suspend(cardId) / remove(cardId)
     stats({ now }) / settings() / saveSettings(patch)
     mount() / unmount() / refresh() / open()
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseRecallDeck) return;

  var STORE_KEY = "arise-recall-deck-v1";
  var SCHEMA_VERSION = 1;
  var MAX_CARDS = 2000;
  var MAX_REVIEWS = 600;
  var MAX_PROMPT = 400;
  var MAX_GUIDANCE = 1500;
  var MAX_TOPIC = 60;
  var ROOT_ID = "recall-deck-card";
  var NAV_KEY = "arise-widget-nav-recall";

  var utils = function () {
    return window.__ARISE_WIDGET_UTILS__ || {};
  };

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

  function cleanText(value, max) {
    return String(value == null ? "" : value)
      .trim()
      .slice(0, max);
  }

  function nowIso(now) {
    var date = now instanceof Date ? now : new Date(now == null ? Date.now() : now);
    return isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
  }

  function srs() {
    return window.AriseSRS || null;
  }

  function dayKey(now) {
    var lib = srs();
    if (lib) return lib.dayKey(now);
    var date = now instanceof Date ? now : new Date(now == null ? Date.now() : now);
    function p(v) {
      return (v < 10 ? "0" : "") + v;
    }
    return date.getFullYear() + "-" + p(date.getMonth() + 1) + "-" + p(date.getDate());
  }

  function newId(prefix) {
    return (
      (prefix || "card") +
      "_" +
      Date.now().toString(36) +
      "_" +
      Math.random().toString(36).slice(2, 8)
    );
  }

  function readJson(key) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return null;
      var value = JSON.parse(raw);
      return value && typeof value === "object" ? value : null;
    } catch (error) {
      return null;
    }
  }

  function blankStore() {
    return {
      schemaVersion: SCHEMA_VERSION,
      cards: [],
      reviews: [],
      settings: {
        dailyCap: 20,
        includeCore: true,
        syllabusScope: "critical",
        hintFirst: true
      }
    };
  }

  function normalizeCard(raw) {
    if (!raw || typeof raw !== "object") return null;
    var prompt = cleanText(raw.prompt, MAX_PROMPT);
    if (!prompt) return null;
    var lib = srs();
    var schedule = lib ? lib.normalize(raw) : {};
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id.slice(0, 80) : newId(),
      prompt: prompt,
      guidance: cleanText(raw.guidance, MAX_GUIDANCE),
      answer: cleanText(raw.answer, MAX_GUIDANCE),
      topic: oneLine(raw.topic, MAX_TOPIC) || "General",
      source:
        ["core", "syllabus", "mock", "note", "manual", "design"].indexOf(raw.source) >= 0
          ? raw.source
          : "manual",
      sourceRef: cleanText(raw.sourceRef, 160),
      subjectId: cleanText(raw.subjectId, 40),
      unitId: cleanText(raw.unitId, 60),
      ease: schedule.ease == null ? 2.5 : schedule.ease,
      intervalDays: schedule.intervalDays == null ? 0 : schedule.intervalDays,
      reps: schedule.reps == null ? 0 : schedule.reps,
      lapses: schedule.lapses == null ? 0 : schedule.lapses,
      due: schedule.due || dayKey(new Date()),
      lastGrade: schedule.lastGrade == null ? null : schedule.lastGrade,
      lastReviewedAt: schedule.lastReviewedAt || null,
      suspended: raw.suspended === true,
      createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString()
    };
  }

  function normalizeReview(raw) {
    if (!raw || typeof raw !== "object") return null;
    var cardId = typeof raw.cardId === "string" ? raw.cardId.slice(0, 80) : "";
    if (!cardId) return null;
    var grade = Number(raw.grade);
    return {
      cardId: cardId,
      at: typeof raw.at === "string" ? raw.at : new Date().toISOString(),
      grade: isFinite(grade) ? Math.min(5, Math.max(0, Math.round(grade))) : 0,
      intervalDays: Number(raw.intervalDays) || 0
    };
  }

  function load() {
    var raw = readJson(STORE_KEY);
    var store = blankStore();
    if (!raw) return store;
    store.cards = (Array.isArray(raw.cards) ? raw.cards : []).map(normalizeCard).filter(Boolean);
    if (store.cards.length > MAX_CARDS) store.cards = store.cards.slice(0, MAX_CARDS);
    store.reviews = (Array.isArray(raw.reviews) ? raw.reviews : [])
      .map(normalizeReview)
      .filter(Boolean)
      .slice(-MAX_REVIEWS);
    var settings = raw.settings && typeof raw.settings === "object" ? raw.settings : {};
    store.settings.dailyCap = Math.min(
      80,
      Math.max(1, Math.round(Number(settings.dailyCap) || 20))
    );
    store.settings.includeCore = settings.includeCore !== false;
    store.settings.syllabusScope = settings.syllabusScope === "all" ? "all" : "critical";
    store.settings.hintFirst = settings.hintFirst !== false;
    return store;
  }

  function persist(store) {
    var bounded = {
      schemaVersion: SCHEMA_VERSION,
      cards: store.cards.slice(0, MAX_CARDS),
      reviews: store.reviews.slice(-MAX_REVIEWS),
      settings: store.settings
    };
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(bounded));
    } catch (error) {
      state.message = "Could not save: browser storage is full. Export a backup, then free space.";
      state.tone = "danger";
      return false;
    }
    try {
      window.dispatchEvent(
        new CustomEvent("arise:recall-deck", { detail: { cards: bounded.cards.length } })
      );
    } catch (error) {
      /* CustomEvent is optional in older engines; persistence already happened. */
    }
    return true;
  }

  /* ------------------------------------------------------------ prompt bank */

  // Curated retrieval prompts for the four subjects interviewers actually ask.
  // `guidance` is a checklist of points to hit, not a model answer: the user
  // confirms what they actually said, so the app never grades its own claims.
  var CORE_PROMPTS = [
    {
      topic: "OS",
      prompt:
        "Walk through what happens from a process calling fork() to it being scheduled on a CPU.",
      guidance:
        "PCB created/copied, child in ready queue, scheduler picks it, context switch saves registers, copy-on-write pages."
    },
    {
      topic: "OS",
      prompt: "Compare paging and segmentation, and give one concrete cost of each.",
      guidance:
        "Fixed vs variable units, internal vs external fragmentation, page table vs segment table, TLB behaviour."
    },
    {
      topic: "OS",
      prompt: "Explain a page fault end to end, including what the OS does when no frame is free.",
      guidance:
        "Trap, validate address, find page on disk, choose victim, write back if dirty, update tables, restart instruction."
    },
    {
      topic: "OS",
      prompt: "Why can two mutexes deadlock when one cannot? Name the four Coffman conditions.",
      guidance:
        "Mutual exclusion, hold and wait, no preemption, circular wait; how lock ordering prevents the cycle."
    },
    {
      topic: "OS",
      prompt: "Compare FIFO, LRU and optimal page replacement on the same reference string.",
      guidance:
        "Belady's anomaly under FIFO, LRU approximates locality, optimal is a lower bound you cannot implement."
    },
    {
      topic: "OS",
      prompt: "What is shared between two threads of one process, and what is private to each?",
      guidance:
        "Shared: address space, heap, file descriptors. Private: stack, registers, program counter, thread-local storage."
    },
    {
      topic: "DBMS",
      prompt: "Explain 1NF to 3NF with one table of your choice, saying what each step removes.",
      guidance:
        "1NF atomic values, 2NF no partial dependency on part of a key, 3NF no transitive dependency."
    },
    {
      topic: "DBMS",
      prompt: "When does a B+ tree index beat a hash index, and when is it the other way round?",
      guidance:
        "Range order and prefix search vs equality lookup; write cost of maintaining the tree; covering index discussion."
    },
    {
      topic: "DBMS",
      prompt: "Explain ACID with a bank transfer and say where durability is actually enforced.",
      guidance:
        "Atomic commit, consistency constraints, isolation of concurrent transfers, WAL fsync before acknowledgement."
    },
    {
      topic: "DBMS",
      prompt:
        "Compare optimistic and pessimistic concurrency control, with a workload where each performs badly.",
      guidance:
        "Version checks and retry cost under contention; lock waits and deadlock risk in long transactions."
    },
    {
      topic: "DBMS",
      prompt: "What is a phantom read, and which isolation level removes it?",
      guidance:
        "New rows matching a predicate appear between reads; repeatable read vs serializable; range locks or MVCC snapshots."
    },
    {
      topic: "DBMS",
      prompt: "Explain write-ahead logging and how the database recovers after a crash.",
      guidance: "Log before data page, LSN, analysis/redo/undo phases, idempotent redo, checkpoint."
    },
    {
      topic: "CN",
      prompt:
        "Trace an HTTPS request from typing a URL to the first response byte, naming each layer.",
      guidance:
        "Cache/DNS, TCP handshake, TLS handshake and certificate check, HTTP request, server, response, render."
    },
    {
      topic: "CN",
      prompt: "What happens in the TCP three-way handshake, and why not two packets?",
      guidance:
        "SYN, SYN-ACK, ACK; both directions of sequence numbers confirmed; stale duplicate SYN handling."
    },
    {
      topic: "CN",
      prompt: "Compare TCP and UDP and name one application where each is the correct choice.",
      guidance:
        "Ordering/retransmission vs latency; HTTP/3 over QUIC, DNS over UDP, video calls tolerating loss."
    },
    {
      topic: "CN",
      prompt:
        "Two hosts on different subnets communicate. What does each step resolve, and what is the gateway's role?",
      guidance:
        "Subnet mask decision, ARP for the gateway MAC, routing hop by hop, TTL decrement, return path."
    },
    {
      topic: "CN",
      prompt: "Why does congestion control exist, and what does slow start actually do?",
      guidance:
        "Protect the network rather than the receiver; cwnd doubling per RTT, ssthresh, AIMD, loss signal."
    },
    {
      topic: "CN",
      prompt:
        "What is the difference between a switch and a router, and which broadcast domain does each bound?",
      guidance:
        "L2 MAC learning vs L3 longest-prefix routing; VLANs split broadcast domains; router splits subnets."
    },
    {
      topic: "OOP",
      prompt:
        "Abstract class or interface for a new abstraction? Give a case where the choice changes the design.",
      guidance:
        "Shared state and partial implementation vs capability contract; multiple inheritance limits; default methods."
    },
    {
      topic: "OOP",
      prompt: "Explain virtual functions and the vtable with a short example.",
      guidance:
        "Per-object vptr, per-class table, dynamic dispatch, cost of indirection, destructor virtuality."
    },
    {
      topic: "OOP",
      prompt: "Describe a case where inheritance failed you and composition fixed it.",
      guidance:
        "Fragile base class, diamond problem, behaviour mixins, delegation; name the concrete class you changed."
    },
    {
      topic: "OOP",
      prompt:
        "Apply single responsibility to a class you have written. What moved, and what got harder?",
      guidance:
        "One reason to change, dependency direction, extra indirection, testability before and after."
    },
    {
      topic: "COA",
      prompt:
        "What does the cache hierarchy buy you, and why can a linked list lose to an array at the same complexity?",
      guidance:
        "Latency gaps, locality, cache lines, prefetching, pointer chasing, measured constant factor."
    },
    {
      topic: "COA",
      prompt: "Compare stack and heap allocation and name one real bug each causes.",
      guidance:
        "Lifetime and size limits; stack overflow from deep recursion; heap leak or use-after-free; allocator cost."
    }
  ];

  function promptSignature(prompt) {
    return String(prompt || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function findDuplicate(store, candidate) {
    var signature = promptSignature(candidate.prompt);
    if (!signature) return true;
    for (var i = 0; i < store.cards.length; i++) {
      var card = store.cards[i];
      if (card.sourceRef && candidate.sourceRef && card.sourceRef === candidate.sourceRef)
        return true;
      if (
        (card.subjectId || card.unitId) &&
        card.subjectId === candidate.subjectId &&
        card.unitId === candidate.unitId
      )
        return true;
      if (promptSignature(card.prompt) === signature) return true;
    }
    return false;
  }

  function buildCard(input, now) {
    var lib = srs();
    var schedule = lib
      ? lib.newState(now)
      : { due: dayKey(now), ease: 2.5, intervalDays: 0, reps: 0, lapses: 0 };
    var card = normalizeCard({
      prompt: input.prompt,
      guidance: input.guidance,
      answer: input.answer,
      topic: input.topic,
      source: input.source,
      sourceRef: input.sourceRef,
      subjectId: input.subjectId,
      unitId: input.unitId,
      createdAt: nowIso(now || new Date()),
      due: schedule.due,
      ease: schedule.ease,
      intervalDays: schedule.intervalDays,
      reps: schedule.reps,
      lapses: schedule.lapses
    });
    return card;
  }

  /* ---------------------------------------------------------------- actions */

  var state = { message: "", tone: "muted", revealed: "", mountedHint: false };

  function setMessage(message, tone) {
    state.message = String(message || "");
    state.tone = tone || "muted";
  }

  function addCard(input, options) {
    var store = load();
    var candidate = buildCard(input || {}, (options && options.now) || new Date());
    if (!candidate) return { ok: false, reason: "empty" };
    if (findDuplicate(store, candidate)) return { ok: false, reason: "duplicate" };
    store.cards.unshift(candidate);
    if (!persist(store)) return { ok: false, reason: "storage" };
    return { ok: true, card: candidate, count: store.cards.length };
  }

  function addCorePrompts(options) {
    var opts = options || {};
    var now = opts.now == null ? new Date() : opts.now;
    var store = load();
    var added = 0;
    CORE_PROMPTS.forEach(function (entry) {
      var candidate = buildCard(
        {
          prompt: entry.prompt,
          guidance: entry.guidance,
          topic: entry.topic,
          source: "core",
          sourceRef: "core:" + promptSignature(entry.prompt).slice(0, 60)
        },
        now
      );
      if (candidate && !findDuplicate(store, candidate)) {
        store.cards.push(candidate);
        added += 1;
      }
    });
    store.settings.includeCore = true;
    persist(store);
    return added;
  }

  function syllabusSubjects() {
    var config = window.AriseCSEFullSyllabusConfig;
    if (!config || !Array.isArray(config.SUBJECTS)) return [];
    return config.SUBJECTS.filter(function (subject) {
      return subject && subject.id && Array.isArray(subject.units) && subject.units.length;
    });
  }

  function criticalSubjectIds() {
    var config = window.AriseCSEPlacementCriticalConfig;
    if (config && config.SUBJECT_IDS) return config.SUBJECT_IDS;
    return null;
  }

  function addSyllabusCards(options) {
    var opts = options || {};
    var now = opts.now == null ? new Date() : opts.now;
    var scope = opts.scope === "all" ? "all" : "critical";
    var subjects = syllabusSubjects();
    if (!subjects.length) return { added: 0, subjects: 0, reason: "no-syllabus" };
    var critical = criticalSubjectIds();
    var selected = subjects.filter(function (subject) {
      if (scope === "all" || !critical) return true;
      return critical[subject.id] === true;
    });
    var store = load();
    var added = 0;
    selected.forEach(function (subject) {
      subject.units.forEach(function (unit) {
        var candidate = buildCard(
          {
            prompt:
              "Explain " +
              unit.name +
              " (" +
              subject.name +
              "). Give the definition, one worked example and one exam trap.",
            guidance:
              "Unit weightage: " +
              (Number(unit.weightagePct) || 0) +
              "%. Say the definition in one sentence, then the example, then the mistake you would avoid.",
            topic: subject.name.slice(0, MAX_TOPIC),
            source: "syllabus",
            subjectId: subject.id,
            unitId: unit.id,
            sourceRef: "syllabus:" + subject.id + ":" + unit.id
          },
          now
        );
        if (candidate && !findDuplicate(store, candidate)) {
          store.cards.push(candidate);
          added += 1;
        }
      });
    });
    store.settings.syllabusScope = scope;
    persist(store);
    return { added: added, subjects: selected.length, scope: scope };
  }

  function weakAnswers() {
    var store = readJson("arise-mock-interview-v1");
    var weak = store && Array.isArray(store.weak) ? store.weak : [];
    return weak.filter(function (entry) {
      return entry && typeof entry.prompt === "string" && entry.prompt.trim();
    });
  }

  function importWeakAnswers(options) {
    var opts = options || {};
    var now = opts.now == null ? new Date() : opts.now;
    var store = load();
    var added = 0;
    weakAnswers().forEach(function (entry) {
      var candidate = buildCard(
        {
          prompt: "Answer again, out loud: " + entry.prompt,
          guidance: entry.guidance || "Rebuild the answer from the rubric points you missed.",
          topic: entry.topic || entry.type || "Interview",
          source: "mock",
          sourceRef: "mock:" + (entry.id || promptSignature(entry.prompt).slice(0, 50))
        },
        now
      );
      if (candidate && !findDuplicate(store, candidate)) {
        store.cards.push(candidate);
        added += 1;
      }
    });
    persist(store);
    return added;
  }

  function notes() {
    var store = readJson("arise-notes-app-v1");
    if (!store || !Array.isArray(store.notes)) return [];
    return store.notes
      .filter(function (note) {
        return note && !note.deletedAt && typeof note.title === "string" && note.title.trim();
      })
      .slice(0, 50);
  }

  function grade(cardId, quality, options) {
    var opts = options || {};
    var now = opts.now || new Date();
    var store = load();
    var card = null;
    for (var i = 0; i < store.cards.length; i++) {
      if (store.cards[i].id === cardId) {
        card = store.cards[i];
        break;
      }
    }
    if (!card) return { ok: false, reason: "missing" };
    var lib = srs();
    if (!lib) return { ok: false, reason: "scheduler" };
    var next = lib.review(card, quality, now);
    card.ease = next.ease;
    card.intervalDays = next.intervalDays;
    card.reps = next.reps;
    card.lapses = next.lapses;
    card.due = next.due;
    card.lastGrade = next.lastGrade;
    card.lastReviewedAt = next.lastReviewedAt;
    store.reviews.push({
      cardId: card.id,
      at: nowIso(now),
      grade: next.lastGrade,
      intervalDays: next.intervalDays
    });
    if (!persist(store)) return { ok: false, reason: "storage" };
    state.revealed = "";
    return { ok: true, card: card, next: next };
  }

  function suspend(cardId) {
    var store = load();
    for (var i = 0; i < store.cards.length; i++) {
      if (store.cards[i].id === cardId) {
        store.cards[i].suspended = !store.cards[i].suspended;
        persist(store);
        return store.cards[i].suspended;
      }
    }
    return null;
  }

  function remove(cardId) {
    var store = load();
    var before = store.cards.length;
    store.cards = store.cards.filter(function (card) {
      return card.id !== cardId;
    });
    if (store.cards.length === before) return false;
    persist(store);
    return true;
  }

  function due(options) {
    var opts = options || {};
    var store = load();
    var lib = srs();
    var list = lib
      ? lib.queue(
          store.cards,
          opts.now || new Date(),
          opts.limit == null ? store.settings.dailyCap : opts.limit
        )
      : [];
    return list;
  }

  function dueCount(options) {
    var opts = options || {};
    var store = load();
    var now = opts.now || new Date();
    var lib = srs();
    if (!lib) return 0;
    return store.cards.filter(function (card) {
      return lib.isDue(card, now);
    }).length;
  }

  function stats(options) {
    var opts = options || {};
    var now = opts.now || new Date();
    var store = load();
    var bySource = {};
    store.cards.forEach(function (card) {
      bySource[card.source] = (bySource[card.source] || 0) + 1;
    });
    var cutoff = new Date(now.getTime() - 30 * 86400000).toISOString();
    var recent = store.reviews.filter(function (entry) {
      return entry.at >= cutoff;
    });
    var passed = recent.filter(function (entry) {
      return entry.grade >= 3;
    }).length;
    var days = {};
    recent.forEach(function (entry) {
      var key = entry.at.slice(0, 10);
      days[key] = (days[key] || 0) + 1;
    });
    return {
      cards: store.cards.length,
      suspended: store.cards.filter(function (card) {
        return card.suspended;
      }).length,
      due: dueCount({ now: now }),
      bySource: bySource,
      reviewed30: recent.length,
      retention30: recent.length ? Math.round((passed / recent.length) * 100) : null,
      activeDays30: Object.keys(days).length,
      reviewsPerDay: days
    };
  }

  function settings() {
    return load().settings;
  }

  function saveSettings(patch) {
    var store = load();
    var source = patch && typeof patch === "object" ? patch : {};
    if (source.dailyCap != null)
      store.settings.dailyCap = Math.min(
        80,
        Math.max(1, Math.round(Number(source.dailyCap) || 20))
      );
    if (source.includeCore != null) store.settings.includeCore = source.includeCore !== false;
    if (source.syllabusScope === "all" || source.syllabusScope === "critical")
      store.settings.syllabusScope = source.syllabusScope;
    if (source.hintFirst != null) store.settings.hintFirst = source.hintFirst !== false;
    persist(store);
    return store.settings;
  }

  /* --------------------------------------------------------------------- UI */

  var mounted = null;
  var lastSignature = "";

  function routeWantsCard() {
    var main = document.getElementById("arise-main");
    var heading = main && main.querySelector("header h1");
    if (!heading) return false;
    return /learning|dsa tracker|exam tracker|revision/i.test(heading.textContent || "");
  }

  function stack() {
    var main = document.getElementById("arise-main");
    if (!main) return null;
    return (
      main.querySelector(".space-y-6") ||
      main.querySelector(".space-y-5") ||
      (function () {
        var routeState = main.querySelector(":scope > div.flex-1 > .arise-route-state");
        return routeState ? routeState.firstElementChild : null;
      })()
    );
  }

  function runMuted(fn) {
    var bus = window.__ARISE_MUTATION_BUS__;
    if (bus && typeof bus.mute === "function") return bus.mute(fn);
    return fn();
  }

  function nav() {
    if (!navInstance && window.AriseWidgetNav) {
      navInstance = window.AriseWidgetNav.create({
        storageKey: NAV_KEY,
        label: "Recall Deck sections",
        sections: [
          { id: "due", label: "Due", icon: "◆" },
          { id: "decks", label: "Decks", icon: "▤" },
          { id: "add", label: "Add", icon: "+" },
          { id: "stats", label: "Stats", icon: "∿" }
        ]
      });
    }
    return navInstance;
  }
  var navInstance = null;

  function intervalLabel(days) {
    var n = Number(days) || 0;
    if (n <= 1) return "<1d";
    if (n < 30) return n + "d";
    return Math.round(n / 30) + "mo";
  }

  function duePanel() {
    var now = new Date();
    var queue = due({ now: now });
    var cap = settings().dailyCap;
    var total = dueCount({ now: now });
    var hintFirst = settings().hintFirst;
    var current = queue[0];
    var header =
      '<div class="rd-summary"><div><strong>' +
      total +
      "</strong> card" +
      (total === 1 ? "" : "s") +
      " due" +
      (total > queue.length
        ? " · showing the first " + queue.length + " of a " + cap + "-card cap"
        : "") +
      '</div><div class="rd-muted">Grading updates the SM-2 schedule on this device and in your account sync.</div></div>';
    if (!current) {
      return (
        header +
        '<div class="rd-empty"><div class="rd-empty-title">Nothing due right now.</div>' +
        "<p>Add prompts from the Decks tab, or grade a card <em>Again</em> to bring it back tomorrow. " +
        "Cards you have never reviewed are due the day they are created.</p>" +
        '<button type="button" class="rd-btn rd-btn-primary" data-rd-action="go-decks">Open decks</button></div>'
      );
    }
    var lib = srs();
    var preview = lib ? lib.preview(current, now) : { again: 1, hard: 1, good: 1, easy: 1 };
    var revealed = state.revealed === current.id;
    var meta =
      '<div class="rd-meta"><span class="rd-chip">' +
      escapeHtml(current.topic) +
      '</span><span class="rd-chip rd-chip-quiet">' +
      escapeHtml(current.source) +
      '</span><span class="rd-muted">reps ' +
      current.reps +
      " · lapses " +
      current.lapses +
      " · ease " +
      current.ease.toFixed(2) +
      "</span></div>";
    var guidance = current.guidance || current.answer;
    return (
      header +
      '<div class="rd-question">' +
      meta +
      '<p class="rd-prompt">' +
      escapeHtml(current.prompt) +
      "</p>" +
      (guidance
        ? '<button type="button" class="rd-btn rd-btn-quiet" data-rd-action="reveal" aria-expanded="' +
          revealed +
          '">' +
          (revealed
            ? "Hide key points"
            : hintFirst
              ? "Show key points (retrieval first)"
              : "Show key points") +
          "</button>" +
          '<div class="rd-guidance"' +
          (revealed ? "" : " hidden") +
          ">" +
          escapeHtml(guidance) +
          "</div>"
        : "") +
      '<div class="rd-actions" role="group" aria-label="Grade this recall attempt">' +
      '<button type="button" class="rd-btn rd-btn-again" data-rd-action="grade" data-grade="1">Again <span>' +
      intervalLabel(preview.again) +
      "</span></button>" +
      '<button type="button" class="rd-btn" data-rd-action="grade" data-grade="3">Hard <span>' +
      intervalLabel(preview.hard) +
      "</span></button>" +
      '<button type="button" class="rd-btn" data-rd-action="grade" data-grade="4">Good <span>' +
      intervalLabel(preview.good) +
      "</span></button>" +
      '<button type="button" class="rd-btn rd-btn-easy" data-rd-action="grade" data-grade="5">Easy <span>' +
      intervalLabel(preview.easy) +
      "</span></button>" +
      "</div>" +
      '<p class="rd-muted rd-small">Grade what you actually produced out loud or on paper. Again = could not recall, Hard = recalled with effort, Good = correct with the key points, Easy = immediate and complete.</p>' +
      "</div>"
    );
  }

  function decksPanel() {
    var store = load();
    var list = store.cards.slice().sort(function (a, b) {
      return String(a.due).localeCompare(String(b.due));
    });
    var rows = list
      .slice(0, 60)
      .map(function (card) {
        return (
          '<li class="rd-card-row">' +
          '<div class="rd-card-main"><div class="rd-card-prompt">' +
          escapeHtml(card.prompt) +
          '</div><div class="rd-muted rd-small">' +
          escapeHtml(card.topic) +
          " · " +
          escapeHtml(card.source) +
          " · due " +
          escapeHtml(card.due) +
          (card.suspended ? " · suspended" : "") +
          "</div></div>" +
          '<div class="rd-card-actions">' +
          '<button type="button" class="rd-btn rd-btn-quiet" data-rd-action="suspend" data-card="' +
          escapeHtml(card.id) +
          '">' +
          (card.suspended ? "Unsuspend" : "Suspend") +
          "</button>" +
          '<button type="button" class="rd-btn rd-btn-danger" data-rd-action="delete" data-card="' +
          escapeHtml(card.id) +
          '">Delete</button>' +
          "</div></li>"
        );
      })
      .join("");
    var weak = weakAnswers().length;
    var subjects = syllabusSubjects().length;
    return (
      '<div class="rd-stack">' +
      '<div class="rd-deck-tools">' +
      '<div><div class="rd-tool-title">Core CS prompts</div><div class="rd-muted rd-small">' +
      CORE_PROMPTS.length +
      " prompts for OS, DBMS, CN, OOP and COA with a points-to-hit checklist.</div>" +
      '<button type="button" class="rd-btn rd-btn-primary" data-rd-action="seed-core">Add core prompts</button></div>' +
      '<div><div class="rd-tool-title">From your syllabus</div><div class="rd-muted rd-small">' +
      (subjects
        ? subjects +
          " subjects with units available. Generated prompts quote the unit and its weightage."
        : "Syllabus data is not loaded in this session.") +
      "</div>" +
      '<label class="rd-label">Scope<select data-rd-scope aria-label="Syllabus scope">' +
      '<option value="critical"' +
      (store.settings.syllabusScope === "critical" ? " selected" : "") +
      ">Interview-critical subjects only</option>" +
      '<option value="all"' +
      (store.settings.syllabusScope === "all" ? " selected" : "") +
      ">Every subject</option></select></label>" +
      '<button type="button" class="rd-btn" data-rd-action="seed-syllabus"' +
      (subjects ? "" : " disabled") +
      ">Add syllabus prompts</button></div>" +
      '<div><div class="rd-tool-title">Weak interview answers</div><div class="rd-muted rd-small">' +
      (weak
        ? weak +
          " saved weak answer(s) in Mock Interview Loop. Your notes stay where they are; only a prompt is copied."
        : "No weak answers saved yet.") +
      "</div>" +
      '<button type="button" class="rd-btn" data-rd-action="seed-weak"' +
      (weak ? "" : " disabled") +
      ">Import as cards</button></div>" +
      "</div>" +
      '<label class="rd-label">Daily cap<input data-rd-cap type="number" min="1" max="80" value="' +
      store.settings.dailyCap +
      '" aria-label="Daily card cap"></label>' +
      (list.length
        ? '<ul class="rd-card-list">' +
          rows +
          "</ul>" +
          (list.length > 60
            ? '<p class="rd-muted rd-small">Showing 60 of ' + list.length + " cards.</p>"
            : "")
        : '<div class="rd-empty"><div class="rd-empty-title">No cards yet.</div><p>Start with the core CS prompts — they are the fastest way to check whether you can actually explain a subject.</p></div>') +
      "</div>"
    );
  }

  function addPanel() {
    var noteList = notes();
    return (
      '<form class="rd-form" data-rd-form>' +
      '<label class="rd-label">Prompt<textarea data-rd-prompt rows="3" maxlength="400" required placeholder="e.g. Explain why a B+ tree is preferred for range queries."></textarea></label>' +
      '<label class="rd-label">Points to hit (optional)<textarea data-rd-guidance rows="3" maxlength="1500" placeholder="The checklist you will grade yourself against."></textarea></label>' +
      '<label class="rd-label">Topic<input data-rd-topic type="text" maxlength="60" placeholder="DBMS"></label>' +
      (noteList.length
        ? '<label class="rd-label">Start from a note (optional)<select data-rd-note><option value="">Choose a note…</option>' +
          noteList
            .map(function (note) {
              return (
                '<option value="' +
                escapeHtml(note.id) +
                '">' +
                escapeHtml(oneLine(note.title, 80)) +
                "</option>"
              );
            })
            .join("") +
          "</select></label>"
        : "") +
      '<div class="rd-actions"><button type="submit" class="rd-btn rd-btn-primary">Add card</button>' +
      '<span class="rd-muted rd-small">Duplicate prompts are ignored, so importing twice is safe.</span></div>' +
      "</form>"
    );
  }

  function statsPanel() {
    var info = stats({ now: new Date() });
    var sources = Object.keys(info.bySource)
      .map(function (key) {
        return (
          "<li><span>" + escapeHtml(key) + "</span><strong>" + info.bySource[key] + "</strong></li>"
        );
      })
      .join("");
    var last14 = [];
    for (var i = 13; i >= 0; i--) {
      var day = new Date(Date.now() - i * 86400000);
      var key = dayKey(day);
      last14.push({ key: key, count: info.reviewsPerDay[key] || 0 });
    }
    var max = Math.max.apply(
      Math,
      last14
        .map(function (entry) {
          return entry.count;
        })
        .concat([1])
    );
    return (
      '<div class="rd-stats">' +
      '<div class="rd-stat"><div class="rd-stat-value">' +
      info.cards +
      '</div><div class="rd-muted rd-small">cards</div></div>' +
      '<div class="rd-stat"><div class="rd-stat-value">' +
      info.due +
      '</div><div class="rd-muted rd-small">due now</div></div>' +
      '<div class="rd-stat"><div class="rd-stat-value">' +
      (info.retention30 == null ? "—" : info.retention30 + "%") +
      '</div><div class="rd-muted rd-small">30-day recall (grades ≥ Hard)</div></div>' +
      '<div class="rd-stat"><div class="rd-stat-value">' +
      info.activeDays30 +
      '</div><div class="rd-muted rd-small">active days in 30</div></div>' +
      "</div>" +
      '<div class="rd-two-col"><div><h3 class="rd-h3">Cards by source</h3><ul class="rd-source-list">' +
      (sources || "<li><span>No cards yet</span><strong>0</strong></li>") +
      '</ul></div><div><h3 class="rd-h3">Reviews, last 14 days</h3><div class="rd-spark" role="img" aria-label="Reviews per day over the last 14 days">' +
      last14
        .map(function (entry) {
          var height = entry.count ? Math.max(8, Math.round((entry.count / max) * 100)) : 3;
          return (
            '<span class="rd-spark-bar' +
            (entry.count ? "" : " rd-spark-empty") +
            '" style="--rd-h:' +
            height +
            '%" title="' +
            entry.key +
            ": " +
            entry.count +
            '"></span>'
          );
        })
        .join("") +
      '</div><p class="rd-muted rd-small">' +
      info.reviewed30 +
      " graded reviews in the last 30 days. A review is only recorded when you grade a card.</p></div></div>"
    );
  }

  function shellHtml() {
    var navBar = nav();
    var tabs = navBar ? navBar.navHtml() : "";
    var panels = navBar
      ? navBar.panelWrap("due", duePanel) +
        navBar.panelWrap("decks", decksPanel) +
        navBar.panelWrap("add", addPanel) +
        navBar.panelWrap("stats", statsPanel)
      : duePanel();
    return (
      '<header class="rd-head"><div><h2 class="rd-title" id="rd-title">Recall Deck</h2>' +
      '<p class="rd-sub">Retrieval practice for theory subjects, syllabus units and the interview answers you got wrong. ' +
      "Nothing here is auto-graded: you rate what you actually recalled.</p></div>" +
      '<div class="rd-due-badge" aria-live="polite">' +
      dueCount({ now: new Date() }) +
      " due</div></header>" +
      (state.message
        ? '<p class="rd-notice" data-tone="' +
          escapeHtml(state.tone) +
          '" role="status" aria-live="polite">' +
          escapeHtml(state.message) +
          "</p>"
        : "") +
      tabs +
      panels
    );
  }

  function signatureForRender() {
    var store = load();
    return (
      store.cards.length +
      "|" +
      store.reviews.length +
      "|" +
      store.settings.dailyCap +
      "|" +
      store.settings.syllabusScope +
      "|" +
      state.revealed +
      "|" +
      state.message +
      "|" +
      (nav() ? nav().getActive() : "due")
    );
  }

  function render() {
    if (!mounted) return;
    var signature = signatureForRender();
    var body = mounted.querySelector(".rd-shell");
    if (!body) return;
    if (signature === lastSignature && body.childElementCount) {
      var notice = body.querySelector(".rd-notice");
      if (notice) notice.textContent = state.message;
      return;
    }
    lastSignature = signature;
    var html = shellHtml();
    runMuted(function () {
      body.innerHTML = html;
    });
    var bar = nav();
    if (bar && body) bar.wire(body);
  }

  function refresh() {
    lastSignature = "";
    render();
  }

  function applyMessage(result, okMessage) {
    if (result && result.ok) setMessage(okMessage, "success");
    else if (result && result.reason === "duplicate")
      setMessage("That prompt is already in the deck.", "muted");
    else if (result && result.reason === "storage")
      setMessage(
        "Could not save: browser storage is full. Export a backup, then free space.",
        "danger"
      );
    else setMessage("Nothing was added.", "muted");
  }

  function onClick(event) {
    var control =
      event.target && event.target.closest ? event.target.closest("[data-rd-action]") : null;
    if (!control || !mounted || !mounted.contains(control)) return;
    var action = control.getAttribute("data-rd-action");
    if (action === "reveal") {
      state.revealed = state.revealed ? "" : control.getAttribute("data-card") || currentCardId();
      refresh();
      return;
    }
    if (action === "grade") {
      var gradeValue = Number(control.getAttribute("data-grade"));
      var cardId = currentCardId();
      if (!cardId) return;
      var result = grade(cardId, gradeValue, { now: new Date() });
      if (result && result.ok) {
        setMessage(
          "Graded. Next review in " +
            result.next.intervalDays +
            " day" +
            (result.next.intervalDays === 1 ? "" : "s") +
            ".",
          "success"
        );
      } else {
        setMessage("Could not grade that card. Nothing was changed.", "danger");
      }
      refresh();
      return;
    }
    if (action === "go-decks") {
      if (nav()) nav().setActive("decks", mounted);
      return;
    }
    if (action === "seed-core") {
      var coreAdded = addCorePrompts();
      setMessage(
        coreAdded
          ? "Added " + coreAdded + " core CS prompts."
          : "All core prompts are already in your deck.",
        coreAdded ? "success" : "muted"
      );
      refresh();
      return;
    }
    if (action === "seed-syllabus") {
      var scopeSelect = mounted.querySelector("[data-rd-scope]");
      var scope = scopeSelect ? scopeSelect.value : settings().syllabusScope;
      var addedSyllabus = addSyllabusCards({ scope: scope });
      setMessage(
        addedSyllabus.reason === "no-syllabus"
          ? "Syllabus data is not loaded in this session, so nothing was added."
          : addedSyllabus.added
            ? "Added " +
              addedSyllabus.added +
              " prompts from " +
              addedSyllabus.subjects +
              " subjects."
            : "Those syllabus prompts are already in your deck.",
        addedSyllabus.added ? "success" : "muted"
      );
      refresh();
      return;
    }
    if (action === "seed-weak") {
      var weakAdded = importWeakAnswers();
      setMessage(
        weakAdded
          ? "Imported " + weakAdded + " weak answer(s) as cards."
          : "Those weak answers are already cards.",
        weakAdded ? "success" : "muted"
      );
      refresh();
      return;
    }
    if (action === "suspend") {
      suspend(control.getAttribute("data-card"));
      setMessage(
        "Card schedule toggled. Suspended cards never appear in the due queue.",
        "success"
      );
      refresh();
      return;
    }
    if (action === "delete") {
      if (remove(control.getAttribute("data-card"))) {
        setMessage("Card removed.", "success");
        refresh();
      }
    }
  }

  function currentCardId() {
    var queue = due({ now: new Date() });
    if (queue.length) return queue[0].id;
    return "";
  }

  function onChange(event) {
    var target = event.target;
    if (!target || !target.getAttribute) return;
    if (target.hasAttribute("data-rd-cap")) {
      saveSettings({ dailyCap: target.value });
      setMessage("Daily cap saved.", "success");
      refresh();
      return;
    }
    if (target.hasAttribute("data-rd-scope")) {
      saveSettings({ syllabusScope: target.value });
      setMessage("Syllabus scope saved. Use Add syllabus prompts to import.", "muted");
    }
  }

  function onSubmit(event) {
    var form = event.target && event.target.closest ? event.target.closest("[data-rd-form]") : null;
    if (!form) return;
    event.preventDefault();
    var promptEl = form.querySelector("[data-rd-prompt]");
    var guidanceEl = form.querySelector("[data-rd-guidance]");
    var topicEl = form.querySelector("[data-rd-topic]");
    var noteEl = form.querySelector("[data-rd-note]");
    var prompt = promptEl ? promptEl.value : "";
    var guidance = guidanceEl ? guidanceEl.value : "";
    var topic = topicEl ? topicEl.value : "";
    var source = "manual";
    var sourceRef = "";
    if (noteEl && noteEl.value) {
      var note = notes().filter(function (entry) {
        return entry.id === noteEl.value;
      })[0];
      if (note) {
        if (!prompt) prompt = "Explain: " + note.title;
        if (!guidance)
          guidance = "From your note “" + note.title + "”. Write the points you would say.";
        if (!topic) topic = "Notes";
        source = "note";
        sourceRef = "note:" + note.id;
      }
    }
    var result = addCard({
      prompt: prompt,
      guidance: guidance,
      topic: topic,
      source: source,
      sourceRef: sourceRef
    });
    applyMessage(
      result,
      result && result.ok
        ? "Card added. It is due today, because you have not reviewed it yet."
        : "Nothing was added."
    );
    if (result && result.ok && promptEl) promptEl.value = "";
    if (result && result.ok && guidanceEl) guidanceEl.value = "";
    refresh();
  }

  function mount() {
    if (!routeWantsCard()) return false;
    var host = stack();
    if (!host) return false;
    if (!mounted || !mounted.isConnected) {
      mounted = document.createElement("section");
      mounted.id = ROOT_ID;
      mounted.className = "glass-card rounded-2xl p-5 rd-card";
      mounted.setAttribute("aria-labelledby", "rd-title");
      mounted.setAttribute("data-arise-bus-idle", "1");
      mounted.innerHTML = '<div class="rd-shell"></div>';
      mounted.addEventListener("click", onClick);
      mounted.addEventListener("change", onChange);
      mounted.addEventListener("submit", onSubmit);
      lastSignature = "";
    }
    if (mounted.parentElement !== host) {
      runMuted(function () {
        host.appendChild(mounted);
      });
    }
    render();
    return true;
  }

  function unmount() {
    if (mounted && mounted.parentNode) {
      runMuted(function () {
        if (mounted && mounted.parentNode) mounted.parentNode.removeChild(mounted);
      });
    }
    mounted = null;
    lastSignature = "";
  }

  function reduceMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (error) {
      return false;
    }
  }

  function open() {
    state.mountedHint = true;
    var host = stack();
    if (host && (!mounted || !mounted.isConnected)) mount();
    if (mounted && mounted.scrollIntoView) {
      try {
        mounted.scrollIntoView({
          block: "center",
          behavior: reduceMotion() ? "auto" : "smooth"
        });
      } catch (error) {
        mounted.scrollIntoView();
      }
    }
    return !!mounted;
  }

  /* ------------------------------------------------------------------- boot */

  var pending = null;

  function tick() {
    try {
      if (routeWantsCard()) mount();
      else if (mounted && mounted.isConnected) unmount();
    } catch (error) {
      if (window.__ariseReportWidgetError) window.__ariseReportWidgetError("recall-deck", error);
    }
  }

  function schedule() {
    if (pending) return;
    pending = setTimeout(function () {
      pending = null;
      tick();
    }, 240);
  }

  function start() {
    tick();
    if (typeof MutationObserver === "function" && document.body) {
      new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    }
  }

  window.AriseRecallDeck = {
    storageKey: STORE_KEY,
    apiVersion: 1,
    CORE_PROMPTS: CORE_PROMPTS.slice(),
    cards: function () {
      return load().cards;
    },
    due: due,
    dueCount: dueCount,
    addCard: addCard,
    addCorePrompts: addCorePrompts,
    addSyllabusCards: addSyllabusCards,
    importWeakAnswers: importWeakAnswers,
    grade: grade,
    suspend: suspend,
    remove: remove,
    stats: stats,
    settings: settings,
    saveSettings: saveSettings,
    mount: mount,
    unmount: unmount,
    refresh: refresh,
    open: open
  };

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
