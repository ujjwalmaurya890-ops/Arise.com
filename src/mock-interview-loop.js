/* ==========================================================================
   Mock Interview Loop (src/mock-interview-loop.js)
   --------------------------------------------------------------------------
   Timed technical, HR and project-defense interviews built from the evidence
   Arise already owns. Answers are scored with an explicit rubric, weak answers
   are saved for another attempt, and each weak answer generates a revision
   task.

   There is no AI grader here. The app measures time and structure; the user
   scores each answer against anchored rubric criteria after the interview.

   Owned store (the only store this module writes):

     arise-mock-interview-v1 (schemaVersion 1)
       settings: last interview type, question count and seconds per answer
       current:  the in-progress or most recently completed session
       history:  bounded session summaries
       weak:     bounded saved weak answers with attempt history
       tasks:    bounded generated revision tasks

   Public API (window.AriseMockInterview)
   ---------------------------------------
     settings() / saveSettings(patch)
     buildQuestions({ type, count, projectId, now })
     startSession({ type, count, seconds, projectId, now })
     current() / saveDraft(text) / submitAnswer({ now, answer })
     tick({ now })
     scoreAnswer(questionIndex, scores, { now })
     abandonSession()
     history() / weakAnswers() / revisionTasks()
     startFromWeak(id, { now }) / startFromTask(id, { now })
     toggleTask(id, { now }) / deleteTask(id) / deleteWeak(id)
     clear()
     open() / close() / mount() / unmount() / refresh()
     storageKey
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseMockInterview) return;

  var STORE_KEY = "arise-mock-interview-v1";
  var SCHEMA_VERSION = 1;
  var ROOT_ID = "mi-root";
  var MAX_ANSWER = 6000;
  var MAX_HISTORY = 12;
  var MAX_WEAK = 40;
  var MAX_TASKS = 40;
  var WEAK_THRESHOLD = 60;

  var DEFAULT_SETTINGS = { type: "technical", count: 4, seconds: 180 };
  var TYPE_LABELS = {
    technical: "Technical",
    hr: "HR / Behavioral",
    project: "Project defense"
  };

  var RUBRICS = {
    technical: [
      {
        key: "correctness",
        label: "Correctness",
        hint: "0 = wrong or missing, 1 = partly correct, 2 = correct and precise"
      },
      {
        key: "reasoning",
        label: "Reasoning & complexity",
        hint: "0 = no approach, 1 = steps without tradeoffs, 2 = clear approach and complexity"
      },
      {
        key: "evidence",
        label: "Concrete evidence",
        hint: "0 = none, 1 = generic example, 2 = specific code or project example"
      },
      {
        key: "communication",
        label: "Clarity",
        hint: "0 = hard to follow, 1 = understandable, 2 = structured and concise"
      }
    ],
    hr: [
      {
        key: "structure",
        label: "STAR structure",
        hint: "0 = no example, 1 = partial situation/action, 2 = situation, task, action and result"
      },
      {
        key: "ownership",
        label: "Specificity & ownership",
        hint: "0 = generic, 1 = some detail, 2 = a real example with your own contribution"
      },
      {
        key: "impact",
        label: "Result & reflection",
        hint: "0 = no outcome, 1 = outcome only, 2 = measurable result plus what you learned"
      },
      {
        key: "clarity",
        label: "Clarity & professionalism",
        hint: "0 = rambling or inappropriate, 1 = understandable, 2 = concise and professional"
      }
    ],
    project: [
      {
        key: "problem",
        label: "Problem & your role",
        hint: "0 = vague, 1 = problem or role only, 2 = clear problem, users and your contribution"
      },
      {
        key: "depth",
        label: "Technical depth",
        hint: "0 = buzzwords, 1 = stack named, 2 = architecture and decisions explained"
      },
      {
        key: "evidence",
        label: "Evidence & impact",
        hint: "0 = claims only, 1 = features listed, 2 = concrete features, tests or measurable outcomes"
      },
      {
        key: "tradeoffs",
        label: "Tradeoffs & next steps",
        hint: "0 = none, 1 = generic future work, 2 = honest tradeoffs and a prioritized next step"
      }
    ]
  };

  var TECH_BANK = [
    {
      key: "arrays-two-sum",
      topic: "Arrays",
      prompt:
        "Given an unsorted array, how would you find two values that add to a target? Explain your approach and complexity.",
      guidance:
        "Compare brute force with hashing or two pointers. State time and space complexity, and explain how duplicates are handled."
    },
    {
      key: "strings-window",
      topic: "Strings",
      prompt: "How would you find the longest substring without repeating characters?",
      guidance:
        "Use a sliding window with a last-seen index map. Explain how the window moves and why the approach is O(n)."
    },
    {
      key: "linked-list-cycle",
      topic: "Linked Lists",
      prompt:
        "How do you detect a cycle in a linked list, and can you find where the cycle starts?",
      guidance:
        "Describe Floyd's slow/fast pointers, the meeting point, and why the extra space is O(1)."
    },
    {
      key: "stack-brackets",
      topic: "Stacks",
      prompt: "How would you validate balanced brackets in a string containing (), {}, and []?",
      guidance:
        "Use a stack, match closing brackets to the most recent opener, and cover empty/invalid edge cases in O(n)."
    },
    {
      key: "tree-bfs-dfs",
      topic: "Trees",
      prompt:
        "When would you use breadth-first search versus depth-first search on a tree or graph?",
      guidance:
        "Contrast level-order with depth exploration, queue versus stack/recursion, memory tradeoffs and concrete use cases."
    },
    {
      key: "graph-shortest-path",
      topic: "Graphs",
      prompt: "How would you find the shortest path between two nodes in an unweighted graph?",
      guidance:
        "Use BFS from the source, track visited nodes and parents, reconstruct the path, and state the complexity."
    },
    {
      key: "dp-memoization",
      topic: "Dynamic Programming",
      prompt:
        "Explain overlapping subproblems and memoization using a dynamic-programming problem you have solved.",
      guidance:
        "Define the state, recurrence and base case. Compare memoization with tabulation and give the resulting complexity."
    },
    {
      key: "binary-search-rotated",
      topic: "Binary Search",
      prompt: "How do you adapt binary search when the sorted array has been rotated?",
      guidance:
        "Identify the sorted half on each iteration, update boundaries correctly, and discuss duplicates and O(log n)."
    },
    {
      key: "heap-stream",
      topic: "Heaps",
      prompt: "How would you maintain the k largest elements in a stream of numbers?",
      guidance:
        "Use a min-heap of size k, explain insertion/removal, O(n log k) total behavior and why it works for streams."
    },
    {
      key: "hashing-first-unique",
      topic: "Hashing",
      prompt: "How would you find the first non-repeating character in a string?",
      guidance:
        "Count frequencies with a hash map, then scan in order. Explain the O(n) time, O(k) space and Unicode/edge cases."
    },
    {
      key: "recursion-subsets",
      topic: "Recursion",
      prompt: "How would you generate all subsets of a set using recursion or backtracking?",
      guidance:
        "Draw the include/exclude decision tree, define the base case, explain copying results and the O(2^n) output size."
    },
    {
      key: "greedy-intervals",
      topic: "Greedy",
      prompt:
        "When does a greedy algorithm work, and when can it fail? Use an interval or coin example.",
      guidance:
        "Explain the greedy choice and optimal substructure, give a counterexample, and contrast it with dynamic programming."
    },
    {
      key: "sorting-merge-intervals",
      topic: "Sorting",
      prompt: "How would you merge all overlapping intervals in a list?",
      guidance:
        "Sort by start, merge while the next start is within the current end, and explain the O(n log n) complexity."
    },
    {
      key: "system-design-url",
      topic: "System Design",
      prompt:
        "Design a URL shortener at a high level. What are the core APIs, data model and scaling concerns?",
      guidance:
        "Clarify requirements, define create/redirect APIs, ID generation, storage, caching, redirects, collisions and scale."
    },
    {
      key: "database-choice",
      topic: "Databases",
      prompt:
        "When would you choose a relational database over a document database for one of your projects?",
      guidance:
        "Discuss data shape, relationships, transactions, consistency, query patterns and scaling with a concrete project example."
    },
    {
      key: "testing-login",
      topic: "Testing",
      prompt: "What would you test in a login API, and how would you structure those tests?",
      guidance:
        "Cover success, validation, wrong credentials, locked/expired accounts, security, integration tests and CI."
    },
    {
      key: "git-merge-rebase",
      topic: "Git",
      prompt: "Explain merge versus rebase. When would you avoid rebasing a branch?",
      guidance:
        "Contrast history shape, conflict handling and shared-branch safety. Give a practical team workflow."
    },
    {
      key: "javascript-event-loop",
      topic: "JavaScript",
      prompt: "Explain the JavaScript event loop and how promises differ from plain callbacks.",
      guidance:
        "Cover the call stack, microtasks and macrotasks, error handling, and a small ordering example."
    }
  ];

  var HR_BANK = [
    {
      key: "intro",
      topic: "Introduction",
      prompt: "Tell me about yourself.",
      guidance:
        "Use a 60–90 second present–past–proof–fit structure: who you are, relevant experience, one strong project and why this role."
    },
    {
      key: "hire-me",
      topic: "Value proposition",
      prompt: "Why should we hire you?",
      guidance:
        "Connect two or three role-relevant strengths to concrete evidence. Avoid generic claims that could apply to anyone."
    },
    {
      key: "failure",
      topic: "Failure",
      prompt: "Tell me about a time you failed or missed an expectation.",
      guidance:
        "Pick a real example, own your part, explain the corrective action and show what changed afterward."
    },
    {
      key: "conflict",
      topic: "Teamwork",
      prompt: "Describe a disagreement you had during a team project. How did you handle it?",
      guidance:
        "Use STAR: the specific disagreement, your respectful action, how the team decided and the outcome."
    },
    {
      key: "weakness",
      topic: "Self-awareness",
      prompt: "What is a real weakness you are working on?",
      guidance:
        "Choose a genuine but non-fatal weakness, describe concrete improvement steps and evidence of progress."
    },
    {
      key: "leadership",
      topic: "Leadership",
      prompt: "Tell me about a time you took initiative without being asked.",
      guidance:
        "Focus on the situation, the action you personally drove, how you coordinated others and the measurable result."
    },
    {
      key: "motivation",
      topic: "Motivation",
      prompt: "Why do you want this role and this company?",
      guidance:
        "Give specific role and company reasons connected to your skills and goals. Avoid flattery and generic prestige."
    },
    {
      key: "deadline",
      topic: "Prioritization",
      prompt: "How do you handle a tight deadline when several tasks compete for your time?",
      guidance:
        "Explain prioritization, task breakdown, communication and a real example with an outcome."
    },
    {
      key: "three-years",
      topic: "Career goals",
      prompt: "Where do you want to be in three years?",
      guidance:
        "Show realistic growth, the skills you want to build and how you will contribute while learning."
    },
    {
      key: "questions",
      topic: "Closing",
      prompt: "What questions would you ask the interviewer at the end of an interview?",
      guidance:
        "Ask about team expectations, feedback, mentorship and the first 90 days. Avoid leading with compensation."
    }
  ];

  var PROJECT_TEMPLATES = [
    {
      suffix: "pitch",
      prepKey: "q1",
      topic: "Pitch",
      prompt: "Give a 60-second pitch for {title}: what problem does it solve and for whom?",
      guidance:
        "Cover the problem, users, your solution, one measurable result and your specific role."
    },
    {
      suffix: "stack",
      prepKey: "q2",
      topic: "Stack choice",
      prompt: "Why did you choose {stack} for {title}?",
      guidance:
        "Connect requirements to the stack, name alternatives and explain tradeoffs rather than popularity."
    },
    {
      suffix: "challenge",
      prepKey: "q3",
      topic: "Challenge",
      prompt: "What was the hardest technical challenge in {title}, and how did you solve it?",
      guidance:
        "Describe a specific bug or constraint, options tried, the root cause and the verified result."
    },
    {
      suffix: "architecture",
      prepKey: "",
      topic: "Architecture",
      prompt: "Walk me through the architecture and data flow of {title}.",
      guidance:
        "Explain components, data model, APIs, state, authentication and deployment in a clear order."
    },
    {
      suffix: "testing",
      prepKey: "",
      topic: "Testing",
      prompt: "How did you test {title}, and what would you test next?",
      guidance:
        "Discuss unit, integration and end-to-end coverage, important edge cases, CI and honest gaps."
    },
    {
      suffix: "contribution",
      prepKey: "",
      topic: "Contribution",
      prompt: "What was your specific contribution to {title}?",
      guidance:
        "Name your features, decisions and commits. Separate team work from your own and point to evidence."
    },
    {
      suffix: "improvement",
      prepKey: "q4",
      topic: "Next steps",
      prompt: "What would you improve or scale next in {title}?",
      guidance:
        "Identify a real bottleneck or gap, prioritize the next step and explain the tradeoff behind it."
    },
    {
      suffix: "demo-failure",
      prepKey: "",
      topic: "Demo recovery",
      prompt:
        "If the live demo of {title} failed during an interview, how would you still explain the project?",
      guidance:
        "Fall back to screenshots, architecture, tests and local evidence. Explain the project without depending on the demo."
    }
  ];

  function clean(value, limit) {
    var text = String(value == null ? "" : value)
      .replace(/\u0000/g, "")
      .trim();
    return limit && text.length > limit ? text.slice(0, limit) : text;
  }

  function oneLine(value, limit) {
    return clean(String(value == null ? "" : value).replace(/\s+/g, " "), limit);
  }

  function list(value) {
    return Array.isArray(value) ? value : [];
  }

  function object(value) {
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function safeGet(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function asDate(value) {
    if (value instanceof Date && !isNaN(value.getTime())) return new Date(value.getTime());
    var date = new Date(value == null ? Date.now() : value);
    return isNaN(date.getTime()) ? new Date() : date;
  }

  function clamp(value, min, max) {
    var number = Number(value);
    if (!isFinite(number)) return min;
    return Math.max(min, Math.min(max, Math.round(number)));
  }

  function unique(values) {
    var seen = Object.create(null);
    var out = [];
    list(values).forEach(function (value) {
      var text = oneLine(value, 160);
      var key = text.toLowerCase();
      if (!text || seen[key]) return;
      seen[key] = true;
      out.push(text);
    });
    return out;
  }

  function hash(value) {
    var text = String(value || "");
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function slug(value) {
    return oneLine(value, 80)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
  }

  function localDay(date) {
    var d = asDate(date);
    return (
      d.getFullYear() +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(d.getDate()).padStart(2, "0")
    );
  }

  function addDays(date, days) {
    var d = asDate(date);
    d.setDate(d.getDate() + days);
    return localDay(d);
  }

  function normalizeType(value) {
    return value === "hr" || value === "project" || value === "technical" ? value : "technical";
  }

  function normalizeSettings(raw) {
    var source = object(raw);
    return {
      type: normalizeType(source.type),
      count: clamp(source.count == null ? DEFAULT_SETTINGS.count : source.count, 1, 10),
      seconds: clamp(source.seconds == null ? DEFAULT_SETTINGS.seconds : source.seconds, 30, 600)
    };
  }

  function normalizeQuestion(raw, index) {
    var source = object(raw);
    var prompt = clean(source.prompt, 1200);
    if (!prompt) return null;
    var scores = object(source.rubricScores);
    var rubricScores = {};
    Object.keys(scores).forEach(function (key) {
      rubricScores[oneLine(key, 40)] = clamp(scores[key], 0, 2);
    });
    return {
      id: clean(source.id, 100) || "q_" + index,
      key: clean(source.key, 180) || "question-" + index,
      type: normalizeType(source.type),
      prompt: prompt,
      guidance: clean(source.guidance, 1200),
      topic: oneLine(source.topic, 100),
      projectId: clean(source.projectId, 120),
      projectTitle: oneLine(source.projectTitle, 160),
      prepKey: oneLine(source.prepKey, 10),
      answer: clean(source.answer, MAX_ANSWER),
      timeUsed: clamp(source.timeUsed, 0, 3600),
      timedOut: source.timedOut === true,
      scored: source.scored === true,
      score: source.score == null ? null : clamp(source.score, 0, 100),
      rubricScores: rubricScores,
      feedback: unique(source.feedback).slice(0, 6),
      weak: source.weak === true
    };
  }

  function normalizeSummary(raw) {
    var source = object(raw);
    return {
      score: clamp(source.score, 0, 100),
      weakCount: clamp(source.weakCount, 0, 20),
      timedOutCount: clamp(source.timedOutCount, 0, 20),
      answeredCount: clamp(source.answeredCount, 0, 20),
      totalSeconds: clamp(source.totalSeconds, 0, 100000)
    };
  }

  function normalizeSession(raw) {
    var source = object(raw);
    var id = clean(source.id, 100);
    var questions = list(source.questions).map(normalizeQuestion).filter(Boolean).slice(0, 10);
    if (!id || !questions.length) return null;
    return {
      id: id,
      type: normalizeType(source.type),
      createdAt: clean(source.createdAt, 40),
      completedAt: clean(source.completedAt, 40),
      phase:
        source.phase === "answering" || source.phase === "review" || source.phase === "summary"
          ? source.phase
          : "answering",
      index: clamp(source.index, 0, questions.length - 1),
      secondsPerQuestion: clamp(source.secondsPerQuestion, 30, 600),
      deadline: clean(source.deadline, 40),
      questions: questions,
      summary: source.summary ? normalizeSummary(source.summary) : null
    };
  }

  function normalizeWeak(raw) {
    var source = object(raw);
    var id = clean(source.id, 100);
    var questionKey = clean(source.questionKey, 180);
    var prompt = clean(source.prompt, 1200);
    if (!id || !questionKey || !prompt) return null;
    var scores = object(source.rubricScores);
    var rubricScores = {};
    Object.keys(scores).forEach(function (key) {
      rubricScores[oneLine(key, 40)] = clamp(scores[key], 0, 2);
    });
    return {
      id: id,
      questionKey: questionKey,
      type: normalizeType(source.type),
      prompt: prompt,
      guidance: clean(source.guidance, 1200),
      topic: oneLine(source.topic, 100),
      projectId: clean(source.projectId, 120),
      projectTitle: oneLine(source.projectTitle, 160),
      answer: clean(source.answer, MAX_ANSWER),
      score: clamp(source.score, 0, 100),
      bestScore: clamp(source.bestScore == null ? source.score : source.bestScore, 0, 100),
      rubricScores: rubricScores,
      feedback: unique(source.feedback).slice(0, 6),
      attempts: clamp(source.attempts == null ? 1 : source.attempts, 1, 1000),
      status:
        source.status === "mastered" || source.status === "improving" || source.status === "weak"
          ? source.status
          : "weak",
      firstSavedAt: clean(source.firstSavedAt, 40),
      updatedAt: clean(source.updatedAt, 40)
    };
  }

  function normalizeTask(raw) {
    var source = object(raw);
    var id = clean(source.id, 100);
    var title = oneLine(source.title, 220);
    if (!id || !title) return null;
    return {
      id: id,
      weakAnswerId: clean(source.weakAnswerId, 100),
      questionKey: clean(source.questionKey, 180),
      title: title,
      detail: clean(source.detail, 1200),
      dueDate: clean(source.dueDate, 20),
      createdAt: clean(source.createdAt, 40),
      completedAt: clean(source.completedAt, 40),
      status: source.status === "done" ? "done" : "open"
    };
  }

  function normalizeHistory(raw) {
    var source = object(raw);
    var id = clean(source.id, 100);
    if (!id) return null;
    return {
      id: id,
      type: normalizeType(source.type),
      completedAt: clean(source.completedAt, 40),
      score: clamp(source.score, 0, 100),
      questionCount: clamp(source.questionCount, 0, 10),
      weakCount: clamp(source.weakCount, 0, 10),
      timedOutCount: clamp(source.timedOutCount, 0, 10)
    };
  }

  function readStore() {
    var source = object(safeGet(STORE_KEY, null));
    return {
      settings: normalizeSettings(source.settings),
      current: normalizeSession(source.current),
      history: list(source.history).map(normalizeHistory).filter(Boolean).slice(0, MAX_HISTORY),
      weak: list(source.weak).map(normalizeWeak).filter(Boolean).slice(0, MAX_WEAK),
      tasks: list(source.tasks).map(normalizeTask).filter(Boolean).slice(0, MAX_TASKS)
    };
  }

  function writeStore(store) {
    try {
      localStorage.setItem(
        STORE_KEY,
        JSON.stringify({
          __schemaVersion: SCHEMA_VERSION,
          settings: normalizeSettings(store.settings),
          current: store.current || null,
          history: list(store.history).slice(0, MAX_HISTORY),
          weak: list(store.weak).slice(0, MAX_WEAK),
          tasks: list(store.tasks).slice(0, MAX_TASKS),
          updatedAt: new Date().toISOString()
        })
      );
      return { ok: true };
    } catch {
      return { ok: false, error: "Could not save the mock interview in this browser." };
    }
  }

  function settings() {
    return readStore().settings;
  }

  function saveSettings(patch) {
    var store = readStore();
    var source = object(patch);
    store.settings = normalizeSettings({
      type: source.type == null ? store.settings.type : source.type,
      count: source.count == null ? store.settings.count : source.count,
      seconds: source.seconds == null ? store.settings.seconds : source.seconds
    });
    var saved = writeStore(store);
    return saved.ok ? { ok: true, settings: store.settings } : saved;
  }

  function current() {
    return readStore().current;
  }

  function history() {
    return readStore().history;
  }

  function weakAnswers() {
    return readStore().weak;
  }

  function revisionTasks() {
    return readStore().tasks;
  }

  function activeProjects() {
    return list(safeGet("projects", []))
      .filter(function (project) {
        return project && typeof project === "object" && project.id != null && !project.archived;
      })
      .map(function (project) {
        return {
          id: String(project.id),
          title: oneLine(project.title, 160) || "Untitled project",
          description: oneLine(project.description, 300),
          techStack: unique(project.techStack).slice(0, 12),
          progress: Math.max(0, Math.min(100, Number(project.progress) || 0)),
          isPrimaryPitch: project.isPrimaryPitch === true,
          isTeamProject: project.isTeamProject === true,
          updatedAt: clean(project.updatedAt || project.createdAt, 40),
          interviewAnswers: object(project.interviewAnswers)
        };
      });
  }

  function selectProject(projectId) {
    var projects = activeProjects();
    if (!projects.length) return null;
    if (projectId) {
      var requested = projects.find(function (project) {
        return project.id === String(projectId);
      });
      if (requested) return requested;
    }
    return (
      projects.find(function (project) {
        return project.isPrimaryPitch;
      }) ||
      projects.slice().sort(function (a, b) {
        return b.progress - a.progress || String(b.updatedAt).localeCompare(String(a.updatedAt));
      })[0]
    );
  }

  function canonicalTopic(value) {
    var text = oneLine(value, 100).toLowerCase();
    if (!text) return "";
    if (/dynamic|\bdp\b/.test(text)) return "Dynamic Programming";
    if (/binary search/.test(text)) return "Binary Search";
    if (/linked/.test(text)) return "Linked Lists";
    if (/stack|queue|bracket/.test(text)) return "Stacks";
    if (/tree|bst|binary tree/.test(text)) return "Trees";
    if (/graph|bfs|dfs/.test(text)) return "Graphs";
    if (/heap|priority/.test(text)) return "Heaps";
    if (/string|substring/.test(text)) return "Strings";
    if (/array|two sum|prefix/.test(text)) return "Arrays";
    if (/sort/.test(text)) return "Sorting";
    if (/hash|map|set/.test(text)) return "Hashing";
    if (/recurs|backtrack/.test(text)) return "Recursion";
    if (/greedy/.test(text)) return "Greedy";
    if (/javascript|js\b/.test(text)) return "JavaScript";
    if (/database|sql|postgres|mongo/.test(text)) return "Databases";
    if (/test/.test(text)) return "Testing";
    if (/system design/.test(text)) return "System Design";
    if (/git/.test(text)) return "Git";
    return "";
  }

  function technicalWeakTopics() {
    var map = Object.create(null);
    list(safeGet("dsaQuestions", [])).forEach(function (question) {
      if (!question || typeof question !== "object") return;
      var topic = canonicalTopic(question.topic || question.category || "");
      if (!topic) return;
      var entry = map[topic] || { topic: topic, total: 0, solved: 0 };
      entry.total += 1;
      if (question.solved === true) entry.solved += 1;
      map[topic] = entry;
    });
    return Object.keys(map)
      .map(function (key) {
        return map[key];
      })
      .sort(function (a, b) {
        return a.solved / a.total - b.solved / b.total || b.total - a.total;
      })
      .map(function (entry) {
        return entry.topic;
      })
      .slice(0, 6);
  }

  function seedFor(type, now, projectId) {
    return type + "|" + localDay(now) + "|" + (projectId || "");
  }

  function seededCompare(seed) {
    return function (a, b) {
      return hash(seed + "|" + a.key) - hash(seed + "|" + b.key);
    };
  }

  function buildQuestions(options) {
    var opts = object(options);
    var type = normalizeType(opts.type);
    var count = clamp(opts.count == null ? DEFAULT_SETTINGS.count : opts.count, 1, 10);
    var now = asDate(opts.now);
    var items = [];
    var projectId = "";
    var projectTitle = "";
    if (type === "project") {
      var project = selectProject(opts.projectId);
      if (!project) return [];
      projectId = project.id;
      projectTitle = project.title;
      var stack = project.techStack.length ? project.techStack.join(", ") : "the chosen stack";
      items = PROJECT_TEMPLATES.map(function (template) {
        return {
          key: "project:" + project.id + ":" + template.suffix,
          type: type,
          topic: template.topic,
          prompt: template.prompt.replace(/\{title\}/g, project.title).replace(/\{stack\}/g, stack),
          guidance: template.guidance,
          projectId: project.id,
          projectTitle: project.title,
          prepKey: template.prepKey
        };
      });
      items.sort(seededCompare(seedFor(type, now, project.id)));
    } else if (type === "hr") {
      items = HR_BANK.map(function (question) {
        return Object.assign({}, question, {
          type: type,
          projectId: "",
          projectTitle: "",
          prepKey: ""
        });
      });
      items.sort(seededCompare(seedFor(type, now, "")));
    } else {
      var weakTopics = technicalWeakTopics();
      items = TECH_BANK.map(function (question) {
        return Object.assign({}, question, {
          type: type,
          projectId: "",
          projectTitle: "",
          prepKey: ""
        });
      });
      var seed = seedFor(type, now, "");
      items.sort(function (a, b) {
        var aIndex = weakTopics.indexOf(a.topic);
        var bIndex = weakTopics.indexOf(b.topic);
        var aRank = aIndex === -1 ? 99 : aIndex;
        var bRank = bIndex === -1 ? 99 : bIndex;
        if (aRank !== bRank) return aRank - bRank;
        return seededCompare(seed)(a, b);
      });
    }
    return items.slice(0, Math.min(count, items.length)).map(function (item, index) {
      return {
        id: "q_" + hash(type + "|" + item.key + "|" + index + "|" + localDay(now)),
        key: item.key,
        type: type,
        prompt: item.prompt,
        guidance: item.guidance,
        topic: item.topic || "",
        projectId: item.projectId || projectId,
        projectTitle: item.projectTitle || projectTitle,
        prepKey: item.prepKey || "",
        answer: "",
        timeUsed: 0,
        timedOut: false,
        scored: false,
        score: null,
        rubricScores: {},
        feedback: [],
        weak: false
      };
    });
  }

  function startSession(options) {
    var opts = object(options);
    var now = asDate(opts.now);
    var store = readStore();
    var nextSettings = normalizeSettings({
      type: opts.type == null ? store.settings.type : opts.type,
      count: opts.count == null ? store.settings.count : opts.count,
      seconds: opts.seconds == null ? store.settings.seconds : opts.seconds
    });
    var questions = buildQuestions({
      type: nextSettings.type,
      count: nextSettings.count,
      projectId: opts.projectId,
      now: now
    });
    if (!questions.length) {
      return {
        ok: false,
        error:
          nextSettings.type === "project"
            ? "Add an active project before starting a project-defense interview."
            : "No questions are available for this interview type."
      };
    }
    var session = {
      id: "mi_" + now.getTime().toString(36) + "_" + hash(nextSettings.type + "|" + now.getTime()),
      type: nextSettings.type,
      createdAt: now.toISOString(),
      completedAt: "",
      phase: "answering",
      index: 0,
      secondsPerQuestion: nextSettings.seconds,
      deadline: new Date(now.getTime() + nextSettings.seconds * 1000).toISOString(),
      questions: questions,
      summary: null
    };
    store.settings = nextSettings;
    store.current = session;
    var saved = writeStore(store);
    return saved.ok ? { ok: true, session: session } : saved;
  }

  function saveDraft(text) {
    var store = readStore();
    var session = store.current;
    if (!session || session.phase !== "answering") {
      return { ok: false, error: "There is no active answer to save." };
    }
    var question = session.questions[session.index];
    question.answer = clean(text, MAX_ANSWER);
    var saved = writeStore(store);
    return saved.ok ? { ok: true, session: session } : saved;
  }

  function advance(session, now) {
    if (session.index >= session.questions.length - 1) {
      session.phase = "review";
      session.deadline = "";
      return;
    }
    session.index += 1;
    session.deadline = new Date(
      asDate(now).getTime() + session.secondsPerQuestion * 1000
    ).toISOString();
  }

  function submitAnswer(options) {
    var opts = object(options);
    var now = asDate(opts.now);
    var store = readStore();
    var session = store.current;
    if (!session || session.phase !== "answering") {
      return { ok: false, error: "There is no active question to submit." };
    }
    var question = session.questions[session.index];
    if (opts.answer != null) question.answer = clean(opts.answer, MAX_ANSWER);
    var remaining = Date.parse(session.deadline) - now.getTime();
    if (!isFinite(remaining) || remaining <= 0) {
      question.timeUsed = session.secondsPerQuestion;
      question.timedOut = true;
    } else {
      question.timeUsed = Math.max(0, session.secondsPerQuestion - Math.ceil(remaining / 1000));
      question.timedOut = false;
    }
    advance(session, now);
    var saved = writeStore(store);
    return saved.ok ? { ok: true, session: session } : saved;
  }

  function tick(options) {
    var opts = object(options);
    var now = asDate(opts.now);
    var store = readStore();
    var session = store.current;
    if (!session || session.phase !== "answering") {
      return { ok: true, expired: false, session: session };
    }
    var remaining = Date.parse(session.deadline) - now.getTime();
    if (isFinite(remaining) && remaining > 0) {
      return { ok: true, expired: false, remainingMs: remaining, session: session };
    }
    var question = session.questions[session.index];
    question.timeUsed = session.secondsPerQuestion;
    question.timedOut = true;
    advance(session, now);
    var saved = writeStore(store);
    return saved.ok
      ? { ok: true, expired: true, session: session }
      : { ok: false, expired: true, error: saved.error, session: session };
  }

  function rubricFor(type) {
    return RUBRICS[normalizeType(type)] || RUBRICS.technical;
  }

  function summaryFor(session) {
    var questions = list(session.questions);
    var scored = questions.filter(function (question) {
      return question.scored;
    });
    return {
      score: scored.length
        ? Math.round(
            scored.reduce(function (sum, question) {
              return sum + (question.score || 0);
            }, 0) / scored.length
          )
        : 0,
      weakCount: questions.filter(function (question) {
        return question.weak;
      }).length,
      timedOutCount: questions.filter(function (question) {
        return question.timedOut;
      }).length,
      answeredCount: questions.filter(function (question) {
        return question.answer.trim().length > 0;
      }).length,
      totalSeconds: questions.reduce(function (sum, question) {
        return sum + (question.timeUsed || 0);
      }, 0)
    };
  }

  function ensureTask(store, weak, question, now) {
    var taskId = "rev_" + hash(question.key);
    var existing = store.tasks.find(function (task) {
      return task.id === taskId;
    });
    var title =
      question.type === "project"
        ? "Strengthen " + (question.projectTitle || "project") + " answer: " + question.topic
        : question.type === "hr"
          ? "Rewrite your " + (question.topic || "behavioral") + " answer"
          : "Revise " + (question.topic || "technical") + ": " + oneLine(question.prompt, 100);
    var minutes = Math.max(1, Math.round(store.settings.seconds / 60));
    var detail =
      "Practice this answer under a " +
      minutes +
      "-minute limit. " +
      question.guidance +
      " Re-run the question after revising.";
    if (existing) {
      if (existing.status === "done") {
        existing.status = "open";
        existing.completedAt = "";
        existing.dueDate = addDays(now, 2);
        existing.title = oneLine(title, 220);
        existing.detail = clean(detail, 1200);
        existing.weakAnswerId = weak.id;
      }
      return existing;
    }
    if (store.tasks.length >= MAX_TASKS) {
      var completedIndex = store.tasks.findIndex(function (task) {
        return task.status === "done";
      });
      store.tasks.splice(completedIndex === -1 ? 0 : completedIndex, 1);
    }
    var task = {
      id: taskId,
      weakAnswerId: weak.id,
      questionKey: question.key,
      title: oneLine(title, 220),
      detail: clean(detail, 1200),
      dueDate: addDays(now, 2),
      createdAt: asDate(now).toISOString(),
      completedAt: "",
      status: "open"
    };
    store.tasks.unshift(task);
    return task;
  }

  function completeTaskFor(store, questionKey, now) {
    store.tasks.forEach(function (task) {
      if (task.questionKey === questionKey && task.status === "open") {
        task.status = "done";
        task.completedAt = asDate(now).toISOString();
      }
    });
  }

  function recordWeakAnswer(store, question, now) {
    var id = "weak_" + hash(question.key);
    var existing = store.weak.find(function (weak) {
      return weak.id === id;
    });
    if (question.weak) {
      if (existing) {
        existing.answer = question.answer;
        existing.score = question.score;
        existing.bestScore = Math.max(existing.bestScore || 0, question.score || 0);
        existing.rubricScores = question.rubricScores;
        existing.feedback = question.feedback;
        existing.attempts += 1;
        existing.status = "weak";
        existing.updatedAt = asDate(now).toISOString();
      } else {
        if (store.weak.length >= MAX_WEAK) {
          store.weak.sort(function (a, b) {
            return String(a.updatedAt).localeCompare(String(b.updatedAt));
          });
          store.weak.shift();
        }
        existing = {
          id: id,
          questionKey: question.key,
          type: question.type,
          prompt: question.prompt,
          guidance: question.guidance,
          topic: question.topic,
          projectId: question.projectId,
          projectTitle: question.projectTitle,
          answer: question.answer,
          score: question.score,
          bestScore: question.score,
          rubricScores: question.rubricScores,
          feedback: question.feedback,
          attempts: 1,
          status: "weak",
          firstSavedAt: asDate(now).toISOString(),
          updatedAt: asDate(now).toISOString()
        };
        store.weak.unshift(existing);
      }
      ensureTask(store, existing, question, now);
      return;
    }
    if (existing) {
      existing.attempts += 1;
      existing.bestScore = Math.max(existing.bestScore || 0, question.score || 0);
      existing.status = question.score >= 85 ? "mastered" : "improving";
      existing.updatedAt = asDate(now).toISOString();
      if (question.score >= 75) completeTaskFor(store, question.key, now);
    }
  }

  function scoreAnswer(questionIndex, scores, options) {
    var opts = object(options);
    var now = asDate(opts.now);
    var store = readStore();
    var session = store.current;
    if (!session || session.phase !== "review") {
      return { ok: false, error: "Finish the timed answers before scoring." };
    }
    var index = clamp(questionIndex, 0, session.questions.length - 1);
    var question = session.questions[index];
    var rubric = rubricFor(session.type);
    var input = object(scores);
    var rubricScores = {};
    var total = 0;
    for (var i = 0; i < rubric.length; i++) {
      var criterion = rubric[i];
      var value;
      if (Object.prototype.hasOwnProperty.call(input, criterion.key)) {
        value = clamp(input[criterion.key], 0, 2);
      } else if (Object.prototype.hasOwnProperty.call(question.rubricScores, criterion.key)) {
        value = clamp(question.rubricScores[criterion.key], 0, 2);
      } else {
        return { ok: false, error: "Score every rubric criterion before saving." };
      }
      rubricScores[criterion.key] = value;
      total += value;
    }
    var pct = Math.round((total / (rubric.length * 2)) * 100);
    question.rubricScores = rubricScores;
    question.score = pct;
    question.scored = true;
    question.weak = pct < WEAK_THRESHOLD || question.timedOut;
    question.feedback = rubric
      .filter(function (criterion) {
        return rubricScores[criterion.key] < 2;
      })
      .map(function (criterion) {
        return criterion.label;
      });
    recordWeakAnswer(store, question, now);
    var allScored = session.questions.every(function (item) {
      return item.scored;
    });
    if (allScored) {
      session.phase = "summary";
      session.completedAt = now.toISOString();
      session.summary = summaryFor(session);
      var summary = {
        id: session.id,
        type: session.type,
        completedAt: session.completedAt,
        score: session.summary.score,
        questionCount: session.questions.length,
        weakCount: session.summary.weakCount,
        timedOutCount: session.summary.timedOutCount
      };
      store.history = [summary]
        .concat(
          store.history.filter(function (item) {
            return item.id !== session.id;
          })
        )
        .slice(0, MAX_HISTORY);
    }
    var saved = writeStore(store);
    if (!saved.ok) return saved;
    return { ok: true, session: session, score: pct, weak: question.weak };
  }

  function abandonSession() {
    var store = readStore();
    store.current = null;
    var saved = writeStore(store);
    return saved.ok ? { ok: true } : saved;
  }

  function toggleTask(taskId, options) {
    var now = asDate(object(options).now);
    var store = readStore();
    var task = store.tasks.find(function (item) {
      return item.id === taskId;
    });
    if (!task) return { ok: false, error: "That revision task is no longer available." };
    task.status = task.status === "done" ? "open" : "done";
    task.completedAt = task.status === "done" ? now.toISOString() : "";
    var saved = writeStore(store);
    return saved.ok ? { ok: true, task: task } : saved;
  }

  function deleteTask(taskId) {
    var store = readStore();
    store.tasks = store.tasks.filter(function (task) {
      return task.id !== taskId;
    });
    return writeStore(store);
  }

  function deleteWeak(weakId) {
    var store = readStore();
    var weak = store.weak.find(function (item) {
      return item.id === weakId;
    });
    store.weak = store.weak.filter(function (item) {
      return item.id !== weakId;
    });
    if (weak) {
      store.tasks = store.tasks.filter(function (task) {
        return task.questionKey !== weak.questionKey;
      });
    }
    return writeStore(store);
  }

  function startFromWeak(weakId, options) {
    var opts = object(options);
    var now = asDate(opts.now);
    var store = readStore();
    var weak = store.weak.find(function (item) {
      return item.id === weakId;
    });
    if (!weak) return { ok: false, error: "That saved answer is no longer available." };
    var question = {
      id: "q_" + hash(weak.questionKey + "|" + now.getTime()),
      key: weak.questionKey,
      type: weak.type,
      prompt: weak.prompt,
      guidance: weak.guidance,
      topic: weak.topic,
      projectId: weak.projectId,
      projectTitle: weak.projectTitle,
      prepKey: "",
      answer: "",
      timeUsed: 0,
      timedOut: false,
      scored: false,
      score: null,
      rubricScores: {},
      feedback: [],
      weak: false
    };
    store.current = {
      id: "mi_" + now.getTime().toString(36) + "_" + hash(weak.questionKey + "|" + now.getTime()),
      type: weak.type,
      createdAt: now.toISOString(),
      completedAt: "",
      phase: "answering",
      index: 0,
      secondsPerQuestion: store.settings.seconds,
      deadline: new Date(now.getTime() + store.settings.seconds * 1000).toISOString(),
      questions: [question],
      summary: null
    };
    var saved = writeStore(store);
    return saved.ok ? { ok: true, session: store.current } : saved;
  }

  function startFromTask(taskId, options) {
    var store = readStore();
    var task = store.tasks.find(function (item) {
      return item.id === taskId;
    });
    if (!task) return { ok: false, error: "That revision task is no longer available." };
    return startFromWeak(task.weakAnswerId, options);
  }

  function clear() {
    return writeStore({
      settings: DEFAULT_SETTINGS,
      current: null,
      history: [],
      weak: [],
      tasks: []
    });
  }

  /* ------------------------------------------------------------------ UI -- */

  var host = null;
  var launcher = null;
  var launcherHtmlCache = "";
  var launcherStatus = "";
  var overlay = null;
  var lastFocused = null;
  var scrollLock = null;
  var activeTab = "practice";
  var statusMessage = "";
  var reviewDraft = Object.create(null);
  var draftTimer = null;

  function routeIsDashboard() {
    var main = document.getElementById("arise-main");
    var heading = main && main.querySelector("header h1");
    return !!heading && /dashboard/i.test(heading.textContent || "");
  }

  function dashboardStack() {
    var main = document.getElementById("arise-main");
    if (!main) return null;
    var found = main.querySelector(".space-y-6");
    if (found) return found;
    var routeState = main.querySelector(":scope > div.flex-1 > .arise-route-state");
    return routeState ? routeState.firstElementChild : null;
  }

  function runMuted(fn) {
    var bus = window.__ARISE_MUTATION_BUS__;
    if (bus && typeof bus.mute === "function") return bus.mute(fn);
    return fn();
  }

  function formatTime(seconds) {
    var total = Math.max(0, Math.ceil(Number(seconds) || 0));
    var minutes = Math.floor(total / 60);
    return minutes + ":" + String(total % 60).padStart(2, "0");
  }

  function formatDuration(seconds) {
    var total = Math.max(0, Math.round(Number(seconds) || 0));
    var minutes = Math.floor(total / 60);
    var rest = total % 60;
    if (!minutes) return rest + "s";
    return minutes + "m " + String(rest).padStart(2, "0") + "s";
  }

  function formatDate(value) {
    var timestamp = Date.parse(value || "");
    if (!isFinite(timestamp)) return "unknown";
    try {
      return new Date(timestamp).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric"
      });
    } catch {
      return new Date(timestamp).toISOString().slice(0, 10);
    }
  }

  function launcherHtml() {
    var store = readStore();
    var activeWeak = store.weak.filter(function (weak) {
      return weak.status !== "mastered";
    }).length;
    var openTasks = store.tasks.filter(function (task) {
      return task.status === "open";
    }).length;
    var session = store.current;
    var action =
      session && session.phase === "answering"
        ? "Resume interview"
        : session && session.phase === "review"
          ? "Score your answers"
          : session && session.phase === "summary"
            ? "View last summary"
            : "Start mock interview";
    return (
      '<div class="mi-launcher-head"><div>' +
      '<p class="mi-kicker">Mock Interview Loop</p>' +
      '<h2 class="mi-launcher-title" id="mi-launcher-title">Practice under time. Fix weak answers.</h2>' +
      '<p class="mi-launcher-sub">Timed technical, HR and project-defense interviews with honest rubric scoring. Weak answers become saved practice and revision tasks.</p>' +
      "</div>" +
      '<span class="mi-badge" data-tone="' +
      (openTasks ? "warning" : store.history.length ? "success" : "muted") +
      '">' +
      openTasks +
      " revision" +
      (openTasks === 1 ? "" : "s") +
      "</span></div>" +
      '<div class="mi-launcher-stats"><span>' +
      store.history.length +
      " session" +
      (store.history.length === 1 ? "" : "s") +
      " · " +
      activeWeak +
      " weak answer" +
      (activeWeak === 1 ? "" : "s") +
      " · " +
      openTasks +
      " open task" +
      (openTasks === 1 ? "" : "s") +
      "</span></div>" +
      '<div class="mi-launcher-actions">' +
      '<button type="button" class="mi-btn mi-btn-primary" data-mi-open>' +
      esc(action) +
      "</button>" +
      (store.weak.length
        ? '<button type="button" class="mi-btn" data-mi-open-tab="weak">Review weak answers</button>'
        : "") +
      "</div>" +
      '<p class="mi-status" role="status" aria-live="polite">' +
      esc(launcherStatus) +
      "</p>"
    );
  }

  function renderLauncher() {
    if (!launcher || !launcher.isConnected) return;
    var html = launcherHtml();
    if (html === launcherHtmlCache && launcher.firstChild) return;
    launcherHtmlCache = html;
    runMuted(function () {
      launcher.innerHTML = html;
    });
  }

  function removeLauncher() {
    if (launcher) {
      launcher.removeEventListener("click", onLauncherClick);
      if (launcher.parentNode) launcher.parentNode.removeChild(launcher);
    }
    launcher = null;
    launcherHtmlCache = "";
  }

  function ensureLauncher() {
    if (!routeIsDashboard()) {
      removeLauncher();
      return null;
    }
    var stack = dashboardStack();
    if (!stack) return null;
    if (!launcher || !launcher.isConnected) {
      launcher = document.createElement("section");
      launcher.id = "mi-launcher";
      launcher.className = "glass-card rounded-2xl p-5 mi-launcher-card";
      launcher.setAttribute("aria-labelledby", "mi-launcher-title");
      launcher.addEventListener("click", onLauncherClick);
      launcherHtmlCache = "";
    }
    if (launcher.parentElement !== stack) {
      runMuted(function () {
        stack.appendChild(launcher);
      });
    }
    renderLauncher();
    return launcher;
  }

  function onLauncherClick(event) {
    var target = event.target;
    var opener = target.closest ? target.closest("[data-mi-open], [data-mi-open-tab]") : null;
    if (!opener) return;
    var tab = opener.getAttribute("data-mi-open-tab") || "practice";
    openBuilder(tab);
  }

  function lockPageScroll() {
    if (scrollLock) return;
    scrollLock = {
      body: document.body.style.overflow,
      root: document.documentElement.style.overflow
    };
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
  }

  function unlockPageScroll() {
    if (!scrollLock) return;
    document.body.style.overflow = scrollLock.body;
    document.documentElement.style.overflow = scrollLock.root;
    scrollLock = null;
  }

  function openBuilder(tab) {
    activeTab = tab || "practice";
    if (overlay && overlay.isConnected) {
      var existing = overlay.querySelector("[data-mi-close]");
      if (existing) existing.focus();
      render();
      return true;
    }
    lastFocused = document.activeElement;
    overlay = document.createElement("div");
    overlay.className = "mi-overlay";
    overlay.setAttribute("data-mi-overlay", "");
    overlay.innerHTML =
      '<div class="mi-dialog" role="dialog" aria-modal="true" aria-labelledby="mi-dialog-title">' +
      '<div class="mi-dialog-bar"><div><p class="mi-kicker">Mock Interview Loop</p>' +
      '<h2 id="mi-dialog-title">Practice, score, revise, repeat</h2></div>' +
      '<button type="button" class="mi-btn" data-mi-close>Close</button></div>' +
      '<div id="' +
      ROOT_ID +
      '"></div></div>';
    overlay.addEventListener("click", onOverlayClick);
    overlay.addEventListener("keydown", onOverlayKeydown);
    document.addEventListener("keydown", onDocumentKeydown);
    document.body.appendChild(overlay);
    lockPageScroll();
    ensureHost();
    render();
    var close = overlay.querySelector("[data-mi-close]");
    if (close) close.focus();
    return true;
  }

  function closeBuilder() {
    if (!overlay) return false;
    if (host) {
      var textarea = host.querySelector("[data-mi-answer]");
      if (textarea) saveDraft(textarea.value);
    }
    detachHost();
    overlay.removeEventListener("click", onOverlayClick);
    overlay.removeEventListener("keydown", onOverlayKeydown);
    document.removeEventListener("keydown", onDocumentKeydown);
    if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null;
    unlockPageScroll();
    if (lastFocused && typeof lastFocused.focus === "function") {
      try {
        lastFocused.focus();
      } catch {}
    }
    lastFocused = null;
    renderLauncher();
    return true;
  }

  function onOverlayClick(event) {
    var target = event.target;
    if (target === overlay) {
      closeBuilder();
      return;
    }
    if (target.closest && target.closest("[data-mi-close]")) closeBuilder();
  }

  function onDocumentKeydown(event) {
    if (!overlay || !overlay.isConnected) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeBuilder();
    }
  }

  function onOverlayKeydown(event) {
    if (event.key !== "Tab" || !overlay) return;
    var dialog = overlay.querySelector('[role="dialog"]');
    if (!dialog) return;
    var focusable = Array.prototype.slice.call(
      dialog.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function ensureHost() {
    var root = document.getElementById(ROOT_ID);
    if (!root) {
      host = null;
      return null;
    }
    if (host !== root) {
      host = root;
      host.addEventListener("click", onClick);
      host.addEventListener("input", onInput);
      host.addEventListener("change", onChange);
      host.addEventListener("submit", onSubmit);
    }
    return host;
  }

  function detachHost() {
    if (host) {
      host.removeEventListener("click", onClick);
      host.removeEventListener("input", onInput);
      host.removeEventListener("change", onChange);
      host.removeEventListener("submit", onSubmit);
    }
    host = null;
  }

  function tabButton(id, label, count) {
    return (
      '<button type="button" class="mi-tab" role="tab" aria-selected="' +
      (activeTab === id) +
      '" data-mi-tab="' +
      id +
      '">' +
      esc(label) +
      (count != null ? ' <span class="mi-tab-count">' + count + "</span>" : "") +
      "</button>"
    );
  }

  function setupHtml(store) {
    var projects = activeProjects();
    var currentSettings = store.settings;
    return (
      '<div class="mi-setup">' +
      '<div class="mi-setup-intro"><h3>Start a timed mock interview</h3>' +
      "<p>Questions are drawn from your DSA/weak-topic history, behavioral prompts, and your real projects. After the timed answers, you score each answer against a rubric.</p></div>" +
      '<form id="mi-setup-form" class="mi-form">' +
      '<label>Interview type<select name="type">' +
      '<option value="technical"' +
      (currentSettings.type === "technical" ? " selected" : "") +
      ">Technical</option>" +
      '<option value="hr"' +
      (currentSettings.type === "hr" ? " selected" : "") +
      ">HR / Behavioral</option>" +
      '<option value="project"' +
      (currentSettings.type === "project" ? " selected" : "") +
      ">Project defense</option>" +
      "</select></label>" +
      '<label>Questions<select name="count">' +
      [3, 4, 5, 7]
        .map(function (count) {
          return (
            '<option value="' +
            count +
            '"' +
            (currentSettings.count === count ? " selected" : "") +
            ">" +
            count +
            " questions</option>"
          );
        })
        .join("") +
      "</select></label>" +
      '<label>Time per answer<select name="seconds">' +
      [
        [60, "1 minute"],
        [120, "2 minutes"],
        [180, "3 minutes"],
        [240, "4 minutes"],
        [300, "5 minutes"]
      ]
        .map(function (entry) {
          return (
            '<option value="' +
            entry[0] +
            '"' +
            (currentSettings.seconds === entry[0] ? " selected" : "") +
            ">" +
            entry[1] +
            "</option>"
          );
        })
        .join("") +
      "</select></label>" +
      '<label>Project (for defense)<select name="projectId">' +
      '<option value="">Primary pitch / strongest project</option>' +
      projects
        .map(function (project) {
          return '<option value="' + esc(project.id) + '">' + esc(project.title) + "</option>";
        })
        .join("") +
      "</select></label>" +
      '<div class="mi-form-actions"><button type="submit" class="mi-btn mi-btn-primary">Start interview</button></div>' +
      "</form>" +
      '<div class="mi-setup-notes"><span>✓ Timed per question</span><span>✓ Rubric self-scoring, not AI</span><span>✓ Weak answers saved</span><span>✓ Revision tasks generated</span></div>' +
      "</div>"
    );
  }

  function answeringHtml(session) {
    var question = session.questions[session.index];
    var remaining = Math.max(0, Math.ceil((Date.parse(session.deadline) - Date.now()) / 1000));
    var pct = session.secondsPerQuestion
      ? Math.max(0, Math.min(100, (remaining / session.secondsPerQuestion) * 100))
      : 0;
    return (
      '<div class="mi-session">' +
      '<div class="mi-session-top"><div><span class="mi-chip">' +
      esc(TYPE_LABELS[session.type]) +
      "</span><span>Question " +
      (session.index + 1) +
      " of " +
      session.questions.length +
      "</span></div>" +
      '<div class="mi-timer" data-mi-timer>' +
      formatTime(remaining) +
      "</div></div>" +
      '<div class="mi-timer-track"><span data-mi-timer-bar style="width:' +
      pct +
      '%"></span></div>' +
      '<div class="mi-question">' +
      '<p class="mi-question-meta">' +
      esc(question.topic || TYPE_LABELS[session.type]) +
      (question.projectTitle ? " · " + esc(question.projectTitle) : "") +
      "</p>" +
      "<h3>" +
      esc(question.prompt) +
      "</h3>" +
      "</div>" +
      '<label class="mi-answer-label">Your answer<textarea data-mi-answer maxlength="' +
      MAX_ANSWER +
      '" rows="8" placeholder="Answer as you would in the interview. The guidance and rubric appear after the timed round.">' +
      esc(question.answer) +
      "</textarea></label>" +
      '<div class="mi-session-actions"><button type="button" class="mi-btn mi-btn-primary" data-mi-submit>' +
      (session.index === session.questions.length - 1 ? "Finish answers" : "Save & next") +
      '</button><button type="button" class="mi-btn mi-btn-ghost" data-mi-end>End session</button></div>' +
      '<p class="mi-hint">The answer is saved as you type. If time expires, it is saved automatically and the interview moves on.</p>' +
      "</div>"
    );
  }

  function reviewHtml(session) {
    return (
      '<div class="mi-review">' +
      '<div class="mi-review-intro"><h3>Score each answer honestly</h3>' +
      "<p>0 = missing, 1 = partial, 2 = strong. The app does not grade you with AI. Use the guidance and your saved prep notes to calibrate the score.</p></div>" +
      session.questions
        .map(function (question, index) {
          var draft = reviewDraft[question.id] || (question.scored ? question.rubricScores : {});
          var project = question.projectId
            ? activeProjects().find(function (item) {
                return item.id === question.projectId;
              })
            : null;
          var prepNote =
            project && question.prepKey && project.interviewAnswers
              ? oneLine(project.interviewAnswers[question.prepKey], 1200)
              : "";
          return (
            '<article class="mi-review-card">' +
            '<div class="mi-review-head"><div><span class="mi-chip">' +
            esc(TYPE_LABELS[question.type]) +
            "</span><span>Question " +
            (index + 1) +
            "</span></div>" +
            '<span class="mi-time-used' +
            (question.timedOut ? " mi-time-out" : "") +
            '">' +
            (question.timedOut ? "Timed out · " : "") +
            formatDuration(question.timeUsed) +
            "</span></div>" +
            "<h4>" +
            esc(question.prompt) +
            "</h4>" +
            '<div class="mi-answer-preview">' +
            (question.answer ? esc(question.answer) : "<em>No answer was recorded.</em>") +
            "</div>" +
            '<div class="mi-rubric">' +
            rubricFor(question.type)
              .map(function (criterion) {
                return (
                  '<div class="mi-rubric-row"><div class="mi-rubric-label"><strong>' +
                  esc(criterion.label) +
                  "</strong><span>" +
                  esc(criterion.hint) +
                  '</span></div><div class="mi-rubric-options" role="group" aria-label="' +
                  esc(criterion.label) +
                  '">' +
                  [0, 1, 2]
                    .map(function (value) {
                      var selected = draft[criterion.key] === value;
                      return (
                        '<button type="button" data-mi-rubric="' +
                        esc(criterion.key) +
                        '" data-mi-question="' +
                        esc(question.id) +
                        '" data-mi-value="' +
                        value +
                        '" aria-pressed="' +
                        selected +
                        '">' +
                        value +
                        "</button>"
                      );
                    })
                    .join("") +
                  "</div></div>"
                );
              })
              .join("") +
            "</div>" +
            '<details class="mi-guidance"><summary>Guidance for this question</summary><p>' +
            esc(question.guidance) +
            "</p></details>" +
            (prepNote
              ? '<div class="mi-prep-note"><strong>Your saved prep note</strong><p>' +
                esc(prepNote) +
                "</p></div>"
              : "") +
            "</article>"
          );
        })
        .join("") +
      '<div class="mi-review-actions"><button type="button" class="mi-btn mi-btn-primary" data-mi-save-scores>Save scores & finish</button></div>' +
      "</div>"
    );
  }

  function summaryHtml(session) {
    var summary = session.summary || summaryFor(session);
    return (
      '<div class="mi-summary">' +
      '<div class="mi-summary-score" data-tone="' +
      (summary.score >= 75 ? "success" : summary.score >= 60 ? "warning" : "danger") +
      '"><strong>' +
      summary.score +
      "%</strong><span>Average rubric score</span></div>" +
      '<div class="mi-summary-stats"><span>' +
      summary.answeredCount +
      "/" +
      session.questions.length +
      " answered</span><span>" +
      summary.weakCount +
      " weak</span><span>" +
      summary.timedOutCount +
      " timed out</span><span>" +
      formatDuration(summary.totalSeconds) +
      " total</span></div>" +
      '<div class="mi-summary-list">' +
      session.questions
        .map(function (question, index) {
          return (
            '<div class="mi-summary-item" data-weak="' +
            question.weak +
            '"><span>Q' +
            (index + 1) +
            " · " +
            esc(question.topic || TYPE_LABELS[question.type]) +
            "</span><strong>" +
            (question.score == null ? "—" : question.score + "%") +
            "</strong></div>"
          );
        })
        .join("") +
      "</div>" +
      (summary.weakCount
        ? '<p class="mi-summary-note">Weak answers were saved and turned into revision tasks. Find them in the tabs above.</p>'
        : '<p class="mi-summary-note">No weak answers this round. Keep the streak going with another timed session.</p>') +
      '<div class="mi-summary-actions"><button type="button" class="mi-btn mi-btn-primary" data-mi-new>Start another interview</button>' +
      (summary.weakCount
        ? '<button type="button" class="mi-btn" data-mi-tab="weak">Review weak answers</button>'
        : "") +
      "</div></div>"
    );
  }

  function weakHtml(store) {
    if (!store.weak.length) {
      return '<div class="mi-empty"><h3>No weak answers saved</h3><p>After a scored interview, answers below 60% or answers that timed out appear here for another attempt.</p></div>';
    }
    return (
      '<div class="mi-weak-list">' +
      store.weak
        .slice()
        .sort(function (a, b) {
          return String(b.updatedAt).localeCompare(String(a.updatedAt));
        })
        .map(function (weak) {
          return (
            '<article class="mi-weak-card" data-status="' +
            esc(weak.status) +
            '"><div class="mi-weak-head"><div><span class="mi-chip">' +
            esc(TYPE_LABELS[weak.type]) +
            "</span><span>" +
            esc(weak.topic || "Saved answer") +
            "</span></div><strong>" +
            weak.score +
            "%</strong></div>" +
            "<h4>" +
            esc(weak.prompt) +
            '</h4><p class="mi-weak-answer">' +
            esc(weak.answer || "No answer recorded.") +
            "</p>" +
            (weak.feedback.length
              ? '<p class="mi-weak-feedback">Focus: ' + esc(weak.feedback.join(", ")) + "</p>"
              : "") +
            '<div class="mi-weak-meta"><span>' +
            weak.attempts +
            " attempt" +
            (weak.attempts === 1 ? "" : "s") +
            " · best " +
            weak.bestScore +
            "% · " +
            esc(weak.status) +
            "</span></div>" +
            '<div class="mi-card-actions"><button type="button" class="mi-btn mi-btn-primary" data-mi-practice-weak="' +
            esc(weak.id) +
            '">Practice again</button><button type="button" class="mi-btn mi-btn-ghost" data-mi-delete-weak="' +
            esc(weak.id) +
            '">Delete</button></div></article>'
          );
        })
        .join("") +
      "</div>"
    );
  }

  function tasksHtml(store) {
    if (!store.tasks.length) {
      return '<div class="mi-empty"><h3>No revision tasks yet</h3><p>Weak answers automatically generate a focused revision task with a due date.</p></div>';
    }
    var sorted = store.tasks.slice().sort(function (a, b) {
      if (a.status !== b.status) return a.status === "open" ? -1 : 1;
      return String(a.dueDate).localeCompare(String(b.dueDate));
    });
    return (
      '<div class="mi-task-list">' +
      sorted
        .map(function (task) {
          return (
            '<article class="mi-task-card" data-status="' +
            esc(task.status) +
            '"><label class="mi-task-check"><input type="checkbox" data-mi-task="' +
            esc(task.id) +
            '"' +
            (task.status === "done" ? " checked" : "") +
            "><span>" +
            esc(task.title) +
            "</span></label>" +
            '<p class="mi-task-detail">' +
            esc(task.detail) +
            '</p><div class="mi-task-meta"><span>Due ' +
            esc(task.dueDate || "soon") +
            "</span>" +
            (task.status === "open"
              ? '<button type="button" class="mi-btn mi-btn-small" data-mi-practice-task="' +
                esc(task.id) +
                '">Practice</button>'
              : "") +
            '<button type="button" class="mi-btn mi-btn-small mi-btn-ghost" data-mi-delete-task="' +
            esc(task.id) +
            '">Delete</button></div></article>'
          );
        })
        .join("") +
      "</div>"
    );
  }

  function panelHtml() {
    var store = readStore();
    var session = store.current;
    var body = "";
    if (activeTab === "weak") {
      body = weakHtml(store);
    } else if (activeTab === "tasks") {
      body = tasksHtml(store);
    } else if (!session) {
      body = setupHtml(store);
    } else if (session.phase === "answering") {
      body = answeringHtml(session);
    } else if (session.phase === "review") {
      body = reviewHtml(session);
    } else {
      body = summaryHtml(session);
    }
    return (
      '<div class="mi-shell">' +
      '<div class="mi-intro"><div><p class="mi-kicker">Deliberate practice</p>' +
      '<h2 class="mi-title">Turn interview pressure into a revision loop.</h2>' +
      '<p class="mi-sub">Answer under time, score with a rubric, save weak answers, and generate focused revision tasks. No AI grading and no invented feedback.</p></div></div>' +
      '<div class="mi-tabs" role="tablist" aria-label="Mock interview sections">' +
      tabButton("practice", "Practice", null) +
      tabButton("weak", "Weak answers", store.weak.length) +
      tabButton("tasks", "Revision tasks", store.tasks.length) +
      "</div>" +
      '<div class="mi-tab-panel" role="tabpanel">' +
      body +
      "</div>" +
      '<p class="mi-status" role="status" aria-live="polite">' +
      esc(statusMessage) +
      "</p></div>"
    );
  }

  function render() {
    var target = ensureHost();
    if (!target) return null;
    target.innerHTML = panelHtml();
    return current();
  }

  function setStatus(message) {
    statusMessage = message || "";
    if (!host) return;
    var status = host.querySelector(".mi-status");
    if (status) status.textContent = statusMessage;
  }

  function onSubmit(event) {
    if (!event.target || event.target.id !== "mi-setup-form") return;
    event.preventDefault();
    var data = new FormData(event.target);
    var result = startSession({
      type: data.get("type"),
      count: Number(data.get("count")),
      seconds: Number(data.get("seconds")),
      projectId: data.get("projectId")
    });
    if (!result.ok) {
      setStatus(result.error);
      return;
    }
    activeTab = "practice";
    reviewDraft = Object.create(null);
    statusMessage = "Interview started. Answer before the timer runs out.";
    render();
    renderLauncher();
  }

  function onInput(event) {
    var target = event.target;
    if (!target || !target.matches || !target.matches("[data-mi-answer]")) return;
    var value = target.value;
    if (draftTimer) clearTimeout(draftTimer);
    draftTimer = setTimeout(function () {
      draftTimer = null;
      saveDraft(value);
    }, 200);
  }

  function onChange(event) {
    var target = event.target;
    var taskId = target && target.getAttribute ? target.getAttribute("data-mi-task") : "";
    if (!taskId) return;
    var result = toggleTask(taskId);
    if (!result.ok) {
      setStatus(result.error);
      return;
    }
    statusMessage =
      result.task.status === "done" ? "Revision task completed." : "Revision task reopened.";
    render();
    renderLauncher();
  }

  function onClick(event) {
    var target = event.target;
    var tab = target.closest ? target.closest("[data-mi-tab]") : null;
    if (tab) {
      activeTab = tab.getAttribute("data-mi-tab") || "practice";
      statusMessage = "";
      render();
      return;
    }
    var rubricButton = target.closest ? target.closest("[data-mi-rubric]") : null;
    if (rubricButton) {
      var questionId = rubricButton.getAttribute("data-mi-question") || "";
      var key = rubricButton.getAttribute("data-mi-rubric") || "";
      var value = Number(rubricButton.getAttribute("data-mi-value"));
      reviewDraft[questionId] = reviewDraft[questionId] || {};
      reviewDraft[questionId][key] = value;
      var group = rubricButton.parentElement;
      if (group) {
        Array.prototype.forEach.call(group.querySelectorAll("[data-mi-rubric]"), function (button) {
          button.setAttribute("aria-pressed", button === rubricButton ? "true" : "false");
        });
      }
      return;
    }
    if (target.closest && target.closest("[data-mi-submit]")) {
      var textarea = host ? host.querySelector("[data-mi-answer]") : null;
      var result = submitAnswer({ answer: textarea ? textarea.value : undefined });
      if (!result.ok) {
        setStatus(result.error);
        return;
      }
      reviewDraft = Object.create(null);
      statusMessage =
        result.session.phase === "review"
          ? "Timed answers saved. Score each answer against the rubric."
          : "Answer saved. Next question.";
      render();
      return;
    }
    if (target.closest && target.closest("[data-mi-end]")) {
      if (typeof window.confirm !== "function" || window.confirm("End this interview session?")) {
        abandonSession();
        reviewDraft = Object.create(null);
        statusMessage = "Session ended. Your saved weak answers and revision tasks remain.";
        render();
        renderLauncher();
      }
      return;
    }
    if (target.closest && target.closest("[data-mi-new]")) {
      abandonSession();
      reviewDraft = Object.create(null);
      statusMessage = "";
      render();
      return;
    }
    if (target.closest && target.closest("[data-mi-save-scores]")) {
      var session = current();
      if (!session) return;
      var missing = false;
      var drafts = session.questions.map(function (question) {
        return reviewDraft[question.id] || (question.scored ? question.rubricScores : {});
      });
      session.questions.forEach(function (question, index) {
        var draft = drafts[index];
        rubricFor(question.type).forEach(function (criterion) {
          if (typeof draft[criterion.key] !== "number") missing = true;
        });
      });
      if (missing) {
        setStatus("Score every criterion for every answer before finishing.");
        return;
      }
      var outcome = null;
      for (var i = 0; i < session.questions.length; i++) {
        outcome = scoreAnswer(i, drafts[i]);
        if (!outcome.ok) {
          setStatus(outcome.error);
          return;
        }
      }
      reviewDraft = Object.create(null);
      activeTab = "practice";
      statusMessage = "Scores saved. Weak answers and revision tasks are ready.";
      render();
      renderLauncher();
      return;
    }
    var practiceWeak = target.closest ? target.closest("[data-mi-practice-weak]") : null;
    if (practiceWeak) {
      var weakResult = startFromWeak(practiceWeak.getAttribute("data-mi-practice-weak"));
      if (!weakResult.ok) {
        setStatus(weakResult.error);
        return;
      }
      activeTab = "practice";
      reviewDraft = Object.create(null);
      statusMessage = "Practice started from a saved weak answer.";
      render();
      return;
    }
    var practiceTask = target.closest ? target.closest("[data-mi-practice-task]") : null;
    if (practiceTask) {
      var taskResult = startFromTask(practiceTask.getAttribute("data-mi-practice-task"));
      if (!taskResult.ok) {
        setStatus(taskResult.error);
        return;
      }
      activeTab = "practice";
      reviewDraft = Object.create(null);
      statusMessage = "Practice started from a revision task.";
      render();
      return;
    }
    var deleteWeakButton = target.closest ? target.closest("[data-mi-delete-weak]") : null;
    if (deleteWeakButton) {
      deleteWeak(deleteWeakButton.getAttribute("data-mi-delete-weak"));
      statusMessage = "Saved weak answer deleted.";
      render();
      renderLauncher();
      return;
    }
    var deleteTaskButton = target.closest ? target.closest("[data-mi-delete-task]") : null;
    if (deleteTaskButton) {
      deleteTask(deleteTaskButton.getAttribute("data-mi-delete-task"));
      statusMessage = "Revision task deleted.";
      render();
      renderLauncher();
    }
  }

  function tickUi() {
    var session = current();
    if (!session || session.phase !== "answering") return;
    var remaining = Date.parse(session.deadline) - Date.now();
    if (!isFinite(remaining) || remaining <= 0) {
      if (host) {
        var textarea = host.querySelector("[data-mi-answer]");
        if (textarea) saveDraft(textarea.value);
      }
      var expired = tick();
      if (expired.expired) {
        if (host) {
          reviewDraft = Object.create(null);
          statusMessage = "Time expired. The answer was saved automatically.";
          render();
        }
        renderLauncher();
      }
      return;
    }
    if (!host || !overlay || !overlay.isConnected) return;
    var timer = host.querySelector("[data-mi-timer]");
    if (timer) timer.textContent = formatTime(remaining / 1000);
    var bar = host.querySelector("[data-mi-timer-bar]");
    if (bar && session.secondsPerQuestion) {
      bar.style.width =
        Math.max(0, Math.min(100, (remaining / (session.secondsPerQuestion * 1000)) * 100)) + "%";
    }
  }

  function mount() {
    if (document.getElementById(ROOT_ID)) {
      ensureHost();
      render();
      return true;
    }
    return !!ensureLauncher();
  }

  function unmount() {
    closeBuilder();
    removeLauncher();
    detachHost();
  }

  function refresh() {
    var session = null;
    if (document.getElementById(ROOT_ID)) session = render();
    if (launcher && launcher.isConnected) {
      renderLauncher();
      if (!session) session = current();
    }
    return session;
  }

  var started = false;
  var scheduled = null;

  function tickSchedule() {
    try {
      var root = document.getElementById(ROOT_ID);
      if (root) {
        if (host !== root) {
          ensureHost();
          render();
        }
      } else if (host && (!overlay || !overlay.isConnected)) {
        detachHost();
      }
      if (routeIsDashboard()) ensureLauncher();
      else removeLauncher();
    } catch {}
  }

  function schedule() {
    if (scheduled) return;
    scheduled = setTimeout(function () {
      scheduled = null;
      tickSchedule();
      if (!overlay || !overlay.isConnected || !host) return;
      var active = document.activeElement;
      if (
        active &&
        host.contains(active) &&
        (active.tagName === "TEXTAREA" || active.tagName === "INPUT" || active.tagName === "SELECT")
      ) {
        return;
      }
      render();
    }, 240);
  }

  function start() {
    if (started) return;
    started = true;
    tickSchedule();
    function onMutations(records) {
      if (
        Array.isArray(records) &&
        records.length &&
        records.every(function (record) {
          return (
            (launcher && launcher.contains(record.target)) ||
            (overlay && overlay.contains(record.target))
          );
        })
      ) {
        return;
      }
      schedule();
    }
    var bus = window.__ARISE_MUTATION_BUS__;
    if (bus && typeof bus.subscribe === "function") {
      bus.subscribe(onMutations);
    } else if (typeof MutationObserver === "function" && document.body) {
      new MutationObserver(onMutations).observe(document.body, { childList: true, subtree: true });
    }
    var watch = window.__ARISE_STORAGE_WATCH_BUS__;
    if (watch && typeof watch.watch === "function") {
      [STORE_KEY, "projects", "dsaQuestions", "devTasks", "arise-skills-timeline-v1"].forEach(
        function (key) {
          try {
            watch.watch(key, schedule);
          } catch {}
        }
      );
    }
    window.addEventListener("storage", function (event) {
      if (
        !event.key ||
        event.key === STORE_KEY ||
        event.key === "projects" ||
        event.key === "dsaQuestions" ||
        event.key === "devTasks" ||
        event.key === "arise-skills-timeline-v1"
      ) {
        schedule();
      }
    });
    setInterval(tickUi, 500);
  }

  window.AriseMockInterview = {
    storageKey: STORE_KEY,
    settings: settings,
    saveSettings: saveSettings,
    buildQuestions: buildQuestions,
    startSession: startSession,
    current: current,
    saveDraft: saveDraft,
    submitAnswer: submitAnswer,
    tick: tick,
    scoreAnswer: scoreAnswer,
    abandonSession: abandonSession,
    history: history,
    weakAnswers: weakAnswers,
    revisionTasks: revisionTasks,
    startFromWeak: startFromWeak,
    startFromTask: startFromTask,
    toggleTask: toggleTask,
    deleteTask: deleteTask,
    deleteWeak: deleteWeak,
    clear: clear,
    open: openBuilder,
    close: closeBuilder,
    mount: mount,
    unmount: unmount,
    refresh: refresh
  };
  window.AriseMockInterviewLoop = window.AriseMockInterview;

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
