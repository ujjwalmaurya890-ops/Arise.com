/* ==========================================================================
   First-Run Setup & Data Import (src/first-run-setup.js)
   --------------------------------------------------------------------------
   A guided first-run path for a new workspace, and a safe way for an existing
   student to bring data with them.

   The setup form is only a draft until the user explicitly applies it. Apply
   writes through the existing owners:

     subjects + semester  -> attendance subjects and the matching CGPA semester
     target CGPA          -> CGPA target
     DSA daily target     -> dsaDailyGoal
     target role / hours  -> job-description gap analyzer settings
     placement date       -> arise-la-config-v1 (shared readiness countdown)
     availability         -> Smart Weekly Planner settings

   CSV imports support subjects, DSA problems and projects. They parse quoted
   CSV, validate and preview rows, skip duplicates, and never clear existing
   records. No source tracker is replaced.

   Owned store: arise-first-run-setup-v1 (schemaVersion 1)
     status: new | skipped | complete
     profile: semester, subjects, goals, placement date, availability
     imports: bounded import summaries

   Public API (window.AriseSetup)
   -------------------------------
     state() / saveProfile(patch) / apply(patch, { now })
     shouldAutoOpen() / hasExistingData() / markSkipped() / reset()
     parseCSV(text) / previewCSV(type, text)
     importCSV(type, text, { now })
     template(type) / importHistory()
     open(tab) / close() / mount() / unmount() / refresh()
     storageKey
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseSetup) return;

  var STORE_KEY = "arise-first-run-setup-v1";
  var SCHEMA_VERSION = 1;
  var ROOT_ID = "frs-root";
  var MAX_IMPORTS = 12;
  var MAX_SUBJECTS = 60;
  var MAX_CSV_CHARS = 600000;
  var MAX_CSV_ROWS = 1500;
  var MAX_CSV_COLUMNS = 30;
  var DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var IMPORT_TYPES = {
    subjects: {
      label: "Subjects & attendance",
      description: "Adds new subjects to Attendance and the matching CGPA semester.",
      required: ["name"],
      columns: ["name", "code", "credits", "semester", "attended", "total", "grade", "threshold"]
    },
    dsa: {
      label: "DSA problem bank",
      description: "Appends new problems to the existing DSA tracker. Duplicates are skipped.",
      required: ["title"],
      columns: ["title", "topic", "difficulty", "link", "solved", "dateSolved", "platform", "notes"]
    },
    projects: {
      label: "Projects",
      description: "Appends new projects without replacing the project board.",
      required: ["title"],
      columns: [
        "title",
        "description",
        "techStack",
        "category",
        "progress",
        "githubLink",
        "demoLink",
        "deadline"
      ]
    }
  };

  function list(value) {
    return Array.isArray(value) ? value : [];
  }

  function object(value) {
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  }

  function clean(value, limit) {
    var text = String(value == null ? "" : value)
      .replace(/\u0000/g, "")
      .trim();
    return limit && text.length > limit ? text.slice(0, limit) : text;
  }

  function oneLine(value, limit) {
    return clean(String(value == null ? "" : value).replace(/\s+/g, " "), limit);
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function clamp(value, min, max, fallback) {
    var number = Number(value);
    if (!isFinite(number)) return fallback;
    return Math.max(min, Math.min(max, Math.round(number)));
  }

  function hash(value) {
    var text = String(value || "");
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h.toString(36);
  }

  function safeRead(key) {
    try {
      var raw = localStorage.getItem(key);
      if (raw == null) return { ok: true, exists: false, value: null };
      return { ok: true, exists: true, value: JSON.parse(raw) };
    } catch {
      return { ok: false, exists: true, value: null };
    }
  }

  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function safeRemove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }

  function clone(value) {
    try {
      return JSON.parse(JSON.stringify(value));
    } catch {
      return null;
    }
  }

  function notifyStore(key, value) {
    try {
      var event = new Event("storage");
      Object.defineProperties(event, {
        key: { value: key },
        newValue: { value: value == null ? null : JSON.stringify(value) },
        __ariseRemote: { value: true }
      });
      window.dispatchEvent(event);
    } catch {}
  }

  function safeGet(key, fallback) {
    var result = safeRead(key);
    return result.ok && result.exists ? result.value : fallback;
  }

  function asDate(value) {
    if (value instanceof Date && !isNaN(value.getTime())) return new Date(value.getTime());
    var date = new Date(value == null ? Date.now() : value);
    return isNaN(date.getTime()) ? new Date() : date;
  }

  function dayKey(date) {
    var d = asDate(date);
    return (
      d.getFullYear() +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(d.getDate()).padStart(2, "0")
    );
  }

  function fromKey(value) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
    if (!match) return null;
    var date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    if (
      isNaN(date.getTime()) ||
      date.getFullYear() !== Number(match[1]) ||
      date.getMonth() !== Number(match[2]) - 1 ||
      date.getDate() !== Number(match[3])
    ) {
      return null;
    }
    return date;
  }

  function normalizeDate(value) {
    var text = clean(value, 40);
    if (!text) return "";
    if (fromKey(text)) return text;
    var match = /^(\d{4})-(\d{2})-(\d{2})T/.exec(text);
    if (match && fromKey(match[1] + "-" + match[2] + "-" + match[3])) {
      return match[1] + "-" + match[2] + "-" + match[3];
    }
    var slash = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(text);
    if (slash) {
      var key =
        slash[3] +
        "-" +
        String(Number(slash[1])).padStart(2, "0") +
        "-" +
        String(Number(slash[2])).padStart(2, "0");
      if (fromKey(key)) return key;
    }
    return "";
  }

  function isTime(value) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value || ""));
  }

  function safeUrl(value) {
    var text = clean(value, 600);
    if (!text) return "";
    try {
      var url = new URL(text);
      if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) {
        return "";
      }
      return url.href.slice(0, 600);
    } catch {
      return "";
    }
  }

  function unique(values) {
    var seen = Object.create(null);
    var out = [];
    list(values).forEach(function (value) {
      var text = oneLine(value, 120);
      var key = text.toLowerCase();
      if (!text || seen[key]) return;
      seen[key] = true;
      out.push(text);
    });
    return out;
  }

  /* -------------------------------------------------------------- profile -- */

  function defaultProfile() {
    var availability = {};
    for (var day = 0; day < 7; day++) availability[day] = 60;
    return {
      semester: 1,
      program: "B.Tech CSE",
      subjects: [],
      targetCgpa: 8.5,
      dsaDailyTarget: 2,
      weeklyHours: 6,
      targetRole: "",
      placementDate: "",
      availability: availability,
      sessionMinutes: 45,
      startTime: "17:00"
    };
  }

  function normalizeSubject(raw) {
    var source = object(raw);
    var name = oneLine(source.name, 120);
    if (!name) return null;
    return {
      name: name,
      code: oneLine(source.code, 40),
      credits: clamp(source.credits, 0, 30, 0),
      semester: clamp(source.semester, 1, 12, 1),
      grade: oneLine(source.grade, 10)
    };
  }

  function normalizeProfile(raw) {
    var base = defaultProfile();
    var source = object(raw);
    var availability = {};
    for (var day = 0; day < 7; day++) {
      var minutes =
        source.availability && source.availability[day] != null
          ? Number(source.availability[day])
          : base.availability[day];
      availability[day] = isFinite(minutes)
        ? Math.max(0, Math.min(480, Math.round(minutes / 5) * 5))
        : base.availability[day];
    }
    var session = Number(source.sessionMinutes);
    if ([25, 45, 60, 90].indexOf(session) === -1) session = base.sessionMinutes;
    return {
      semester: clamp(source.semester, 1, 12, base.semester),
      program: oneLine(source.program, 120) || base.program,
      subjects: list(source.subjects).map(normalizeSubject).filter(Boolean).slice(0, MAX_SUBJECTS),
      targetCgpa:
        source.targetCgpa === "" ||
        source.targetCgpa == null ||
        !isFinite(Number(source.targetCgpa))
          ? base.targetCgpa
          : Math.max(0, Math.min(10, Math.round(Number(source.targetCgpa) * 10) / 10)),
      dsaDailyTarget: clamp(source.dsaDailyTarget, 1, 10, base.dsaDailyTarget),
      weeklyHours: clamp(source.weeklyHours, 1, 40, base.weeklyHours),
      targetRole: oneLine(source.targetRole, 120),
      placementDate: normalizeDate(source.placementDate),
      availability: availability,
      sessionMinutes: session,
      startTime: isTime(source.startTime) ? source.startTime : base.startTime
    };
  }

  function normalizeImportSummary(raw) {
    var source = object(raw);
    var type = clean(source.type, 30);
    if (!IMPORT_TYPES[type]) return null;
    return {
      id: clean(source.id, 100) || "imp_" + hash(type + "|" + source.at),
      type: type,
      at: clean(source.at, 40),
      added: clamp(source.added, 0, 100000, 0),
      skipped: clamp(source.skipped, 0, 100000, 0),
      errors: clamp(source.errors, 0, 100000, 0)
    };
  }

  function freshStore() {
    return {
      status: "new",
      completedAt: "",
      skippedAt: "",
      profile: defaultProfile(),
      imports: []
    };
  }

  function inferProfile() {
    var base = defaultProfile();
    var subjects = [];
    var seen = Object.create(null);
    function addSubject(subject) {
      var normalized = normalizeSubject(subject);
      if (!normalized) return;
      var key = normalized.name.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      subjects.push(normalized);
    }
    var attendance = object(safeGet("arise-attendance-tracker-v1", null));
    var defaultAttendance = {
      "Subject 1": [18, 20],
      "Subject 2": [12, 18]
    };
    list(attendance.subjects).forEach(function (subject) {
      if (!subject || typeof subject !== "object") return;
      var name = oneLine(subject.name, 120);
      var defaults = defaultAttendance[name];
      if (
        defaults &&
        Number(subject.attended) === defaults[0] &&
        Number(subject.total) === defaults[1]
      ) {
        return;
      }
      addSubject({ name: name, semester: base.semester });
    });
    var cgpa = object(safeGet("arise-cgpa-tracker-v1", null));
    var inferredSemester = base.semester;
    list(cgpa.semesters).forEach(function (semester, index) {
      if (!semester || typeof semester !== "object") return;
      var match = String(semester.name || "").match(/(\d+)/);
      var number = match ? Number(match[1]) : index + 1;
      if (number >= 1 && number <= 12) inferredSemester = number;
      list(semester.subjects).forEach(function (subject) {
        if (!subject || typeof subject !== "object") return;
        var name = oneLine(subject.name, 120);
        var isDefault =
          /^semester 1$/i.test(String(semester.name || "")) &&
          ((name === "Mathematics" && Number(subject.credits) === 4) ||
            (name === "Programming" && Number(subject.credits) === 4));
        if (isDefault) return;
        addSubject({
          name: name,
          credits: subject.credits,
          grade: subject.grade,
          semester: number
        });
      });
    });
    var targetCgpa = base.targetCgpa;
    if (cgpa.target && isFinite(Number(cgpa.target.cgpa))) {
      targetCgpa = Number(cgpa.target.cgpa);
    }
    var goal = object(safeGet("dsaDailyGoal", null));
    var la = object(safeGet("arise-la-config-v1", null));
    var job = object(safeGet("arise-jd-gap-analyzer-v1", null));
    var jobSettings = object(job.settings);
    var planner = object(safeGet("arise-smart-planner-v1", null));
    var plannerSettings = object(planner.settings);
    return normalizeProfile({
      semester: inferredSemester,
      program: base.program,
      subjects: subjects.slice(0, MAX_SUBJECTS),
      targetCgpa: targetCgpa,
      dsaDailyTarget: goal.target,
      weeklyHours: jobSettings.weeklyHours,
      targetRole: jobSettings.targetRole,
      placementDate: la.placementDate,
      availability: plannerSettings.availability || base.availability,
      sessionMinutes: plannerSettings.sessionMinutes || base.sessionMinutes,
      startTime: plannerSettings.startTime || base.startTime
    });
  }

  function readStore() {
    var source = object(safeGet(STORE_KEY, null));
    var status =
      source.status === "complete" || source.status === "skipped" ? source.status : "new";
    var hasSavedProfile =
      source.profile &&
      typeof source.profile === "object" &&
      Object.keys(source.profile).length > 0;
    return {
      status: status,
      completedAt: clean(source.completedAt, 40),
      skippedAt: clean(source.skippedAt, 40),
      profile: hasSavedProfile ? normalizeProfile(source.profile) : inferProfile(),
      imports: list(source.imports)
        .map(normalizeImportSummary)
        .filter(Boolean)
        .slice(0, MAX_IMPORTS)
    };
  }

  function writeStore(store) {
    return safeWrite(STORE_KEY, {
      __schemaVersion: SCHEMA_VERSION,
      status: store.status,
      completedAt: store.completedAt || "",
      skippedAt: store.skippedAt || "",
      profile: normalizeProfile(store.profile),
      imports: list(store.imports).slice(0, MAX_IMPORTS),
      updatedAt: new Date().toISOString()
    });
  }

  function state() {
    return readStore();
  }

  function importHistory() {
    return readStore().imports;
  }

  function saveProfile(patch) {
    var store = readStore();
    var source = object(patch);
    store.profile = normalizeProfile({
      semester: source.semester == null ? store.profile.semester : source.semester,
      program: source.program == null ? store.profile.program : source.program,
      subjects: source.subjects == null ? store.profile.subjects : source.subjects,
      targetCgpa: source.targetCgpa == null ? store.profile.targetCgpa : source.targetCgpa,
      dsaDailyTarget:
        source.dsaDailyTarget == null ? store.profile.dsaDailyTarget : source.dsaDailyTarget,
      weeklyHours: source.weeklyHours == null ? store.profile.weeklyHours : source.weeklyHours,
      targetRole: source.targetRole == null ? store.profile.targetRole : source.targetRole,
      placementDate:
        source.placementDate == null ? store.profile.placementDate : source.placementDate,
      availability:
        source.availability && typeof source.availability === "object"
          ? source.availability
          : store.profile.availability,
      sessionMinutes:
        source.sessionMinutes == null ? store.profile.sessionMinutes : source.sessionMinutes,
      startTime: source.startTime == null ? store.profile.startTime : source.startTime
    });
    if (!writeStore(store)) {
      return { ok: false, error: "Could not save setup in this browser." };
    }
    return { ok: true, profile: store.profile, state: store };
  }

  function markSkipped() {
    var store = readStore();
    if (store.status === "complete") return { ok: true, state: store };
    store.status = "skipped";
    store.skippedAt = new Date().toISOString();
    return writeStore(store)
      ? { ok: true, state: store }
      : { ok: false, error: "Could not save setup." };
  }

  function reset() {
    return writeStore(freshStore()) ? { ok: true } : { ok: false, error: "Could not reset setup." };
  }

  function hasExistingData() {
    var directLists = ["projects", "dsaQuestions", "devTasks", "notes", "tasks", "focusSessionsV2"];
    for (var i = 0; i < directLists.length; i++) {
      if (list(safeGet(directLists[i], [])).length) return true;
    }
    var calendar = object(safeGet("arise-academic-calendar-v1", null));
    if (list(calendar.events).length) return true;
    var placement = object(safeGet("arise_placement_tracker_v1", null));
    if (
      list(placement.applications).length ||
      list(placement.offers).length ||
      list(placement.internships).length
    ) {
      return true;
    }
    var la = object(safeGet("arise-la-config-v1", null));
    if (normalizeDate(la.placementDate)) return true;
    var planner = object(safeGet("arise-smart-planner-v1", null));
    if (Object.keys(object(planner.plans)).length || planner.settings) return true;
    var attendance = object(safeGet("arise-attendance-tracker-v1", null));
    var defaultAttendance = {
      "Subject 1": [18, 20],
      "Subject 2": [12, 18]
    };
    var customAttendance = list(attendance.subjects).some(function (subject) {
      if (!subject || typeof subject !== "object") return false;
      var name = oneLine(subject.name, 120);
      var defaults = defaultAttendance[name];
      if (!defaults) return true;
      return Number(subject.attended) !== defaults[0] || Number(subject.total) !== defaults[1];
    });
    if (customAttendance) return true;
    var cgpa = object(safeGet("arise-cgpa-tracker-v1", null));
    var customCgpa = list(cgpa.semesters).some(function (semester) {
      if (!semester || typeof semester !== "object") return false;
      if (oneLine(semester.name, 120) && !/^semester 1$/i.test(semester.name)) return true;
      return list(semester.subjects).some(function (subject) {
        var name = oneLine(subject && subject.name, 120);
        return name && name !== "Mathematics" && name !== "Programming";
      });
    });
    return customCgpa;
  }

  function shouldAutoOpen() {
    var store = readStore();
    return store.status === "new" && !hasExistingData();
  }

  /* --------------------------------------------------------------- CSV ---- */

  function parseCSV(text) {
    var input = String(text == null ? "" : text).replace(/^\ufeff/, "");
    if (!input.trim()) return { ok: false, error: "Paste or choose a CSV file first." };
    if (input.length > MAX_CSV_CHARS) {
      return { ok: false, error: "That CSV is too large. Split it into files under 600 KB." };
    }
    var rows = [];
    var row = [];
    var field = "";
    var quoted = false;
    for (var i = 0; i < input.length; i++) {
      var ch = input[i];
      if (quoted) {
        if (ch === '"') {
          if (input[i + 1] === '"') {
            field += '"';
            i += 1;
          } else {
            quoted = false;
          }
        } else {
          field += ch;
        }
        continue;
      }
      if (ch === '"' && field === "") {
        quoted = true;
      } else if (ch === ",") {
        row.push(field);
        field = "";
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && input[i + 1] === "\n") i += 1;
        row.push(field);
        field = "";
        if (
          row.some(function (cell) {
            return cell.trim() !== "";
          })
        )
          rows.push(row);
        row = [];
        if (rows.length > MAX_CSV_ROWS + 1) {
          return { ok: false, error: "That CSV has too many rows (maximum 1,500)." };
        }
      } else {
        field += ch;
      }
    }
    if (quoted) return { ok: false, error: "The CSV has an unclosed quoted field." };
    if (field !== "" || row.length) {
      row.push(field);
      if (
        row.some(function (cell) {
          return cell.trim() !== "";
        })
      )
        rows.push(row);
    }
    if (!rows.length) return { ok: false, error: "The CSV is empty." };
    if (rows[0].length > MAX_CSV_COLUMNS) {
      return { ok: false, error: "The CSV has too many columns (maximum 30)." };
    }
    var headers = rows[0].map(function (header) {
      return oneLine(header, 80);
    });
    if (!headers.some(Boolean)) return { ok: false, error: "The CSV needs a header row." };
    return {
      ok: true,
      headers: headers,
      rows: rows.slice(1).map(function (cells) {
        var record = {};
        headers.forEach(function (header, index) {
          if (!header) return;
          record[header] = cells[index] == null ? "" : String(cells[index]).trim();
        });
        return record;
      })
    };
  }

  function headerKey(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "");
  }

  function pick(raw, aliases) {
    var map = Object.create(null);
    Object.keys(raw).forEach(function (key) {
      map[headerKey(key)] = raw[key];
    });
    for (var i = 0; i < aliases.length; i++) {
      var value = map[headerKey(aliases[i])];
      if (value != null && String(value).trim() !== "") return String(value).trim();
    }
    return "";
  }

  function numberValue(value, min, max, fallback) {
    if (value === "" || value == null) return { ok: true, value: fallback };
    var number = Number(String(value).replace(/%$/, "").trim());
    if (!isFinite(number) || number < min || number > max) return { ok: false, value: fallback };
    return { ok: true, value: Math.round(number * 10) / 10 };
  }

  function boolValue(value) {
    var text = String(value || "")
      .trim()
      .toLowerCase();
    if (!text) return false;
    return /^(true|yes|y|1|solved|completed|complete|done)$/.test(text);
  }

  function normalizeDsaDifficulty(value) {
    var text = oneLine(value, 20).toLowerCase();
    if (!text) return "Medium";
    if (text === "easy") return "Easy";
    if (text === "medium" || text === "med") return "Medium";
    if (text === "hard") return "Hard";
    return "";
  }

  function rowDedupeKeys(row) {
    var keys = list(row && row.dedupeKeys).filter(Boolean);
    if (!keys.length && row && row.key) keys = [row.key];
    return keys;
  }

  function hasAnyKey(keys, row) {
    return rowDedupeKeys(row).some(function (key) {
      return !!keys[key];
    });
  }

  function rememberKeys(keys, row) {
    rowDedupeKeys(row).forEach(function (key) {
      keys[key] = true;
    });
  }

  function existingPreviewKeys(kind) {
    var keys = Object.create(null);
    if (kind === "dsa") {
      var dsaRead = safeRead("dsaQuestions");
      if (dsaRead.ok && (!dsaRead.exists || Array.isArray(dsaRead.value))) {
        return existingDsaKeys(list(dsaRead.value));
      }
      return keys;
    }
    if (kind === "projects") {
      var projectRead = safeRead("projects");
      if (projectRead.ok && (!projectRead.exists || Array.isArray(projectRead.value))) {
        return existingProjectKeys(list(projectRead.value));
      }
      return keys;
    }
    var attendanceRead = safeRead("arise-attendance-tracker-v1");
    var cgpaRead = safeRead("arise-cgpa-tracker-v1");
    if (
      !attendanceRead.ok ||
      !cgpaRead.ok ||
      (attendanceRead.exists &&
        !Array.isArray(attendanceRead.value && attendanceRead.value.subjects)) ||
      (cgpaRead.exists && !Array.isArray(cgpaRead.value && cgpaRead.value.semesters))
    ) {
      return keys;
    }
    var attendanceNames = Object.create(null);
    list(attendanceRead.value && attendanceRead.value.subjects).forEach(function (subject) {
      if (subject && subject.name) attendanceNames[String(subject.name).toLowerCase()] = true;
    });
    list(cgpaRead.value && cgpaRead.value.semesters).forEach(function (semester, index) {
      if (!semester || typeof semester !== "object") return;
      var match = String(semester.name || "").match(/(\d+)/);
      var number = match ? Number(match[1]) : index + 1;
      list(semester.subjects).forEach(function (subject) {
        if (!subject || !subject.name) return;
        var name = String(subject.name).toLowerCase();
        if (attendanceNames[name]) keys["subject-covered:" + name + "|" + number] = true;
      });
    });
    return keys;
  }

  function subjectFromRow(raw, profile) {
    var name = oneLine(pick(raw, ["name", "subject", "subject name", "course", "title"]), 120);
    if (!name) return { ok: false, error: "Subject name is required." };
    var credits = numberValue(pick(raw, ["credits", "credit", "units", "credit hours"]), 0, 30, 0);
    if (!credits.ok) return { ok: false, error: "Credits must be a number from 0 to 30." };
    var attended = numberValue(
      pick(raw, ["attended", "classes attended", "present", "attended classes"]),
      0,
      10000,
      0
    );
    if (!attended.ok)
      return { ok: false, error: "Attended classes must be a non-negative number." };
    var total = numberValue(
      pick(raw, ["total", "classes", "total classes", "conducted", "total conducted"]),
      0,
      10000,
      0
    );
    if (!total.ok) return { ok: false, error: "Total classes must be a non-negative number." };
    if (attended.value > total.value) {
      return { ok: false, error: "Attended classes cannot exceed total classes." };
    }
    var thresholdText = pick(raw, [
      "threshold",
      "target",
      "attendance target",
      "target percentage"
    ]);
    var threshold = null;
    if (thresholdText) {
      var parsedThreshold = numberValue(thresholdText, 1, 100, null);
      if (!parsedThreshold.ok) return { ok: false, error: "Threshold must be from 1 to 100." };
      threshold = parsedThreshold.value;
    }
    var semesterText = pick(raw, ["semester", "sem", "term"]);
    var semester = profile.semester;
    if (semesterText) {
      var match = String(semesterText).match(/\d+/);
      semester = match ? clamp(Number(match[0]), 1, 12, profile.semester) : profile.semester;
    }
    var nameKey = name.toLowerCase();
    return {
      ok: true,
      row: {
        key: "subject:" + nameKey,
        dedupeKeys: ["subject:" + nameKey, "subject-covered:" + nameKey + "|" + semester],
        name: name,
        code: oneLine(pick(raw, ["code", "subject code", "course code"]), 40),
        credits: credits.value,
        semester: semester,
        attended: Math.round(attended.value),
        total: Math.round(total.value),
        grade: oneLine(pick(raw, ["grade", "grade letter", "letter grade"]), 10),
        threshold: threshold
      }
    };
  }

  function dsaFromRow(raw) {
    var title = oneLine(pick(raw, ["title", "problem", "problem name", "question", "name"]), 200);
    if (!title) return { ok: false, error: "Problem title is required." };
    var difficultyText = pick(raw, ["difficulty", "level"]);
    var difficulty = normalizeDsaDifficulty(difficultyText);
    if (!difficulty) {
      return { ok: false, error: "Difficulty must be Easy, Medium or Hard." };
    }
    var linkText = pick(raw, ["link", "url", "problem url", "problem link", "leetcode"]);
    var link = "";
    if (linkText) {
      link = safeUrl(linkText);
      if (!link) return { ok: false, error: "Problem link must be a valid http(s) URL." };
    }
    var dateText = pick(raw, ["dateSolved", "date solved", "solved on", "solved date", "date"]);
    var dateSolved = "";
    if (dateText) {
      dateSolved = normalizeDate(dateText);
      if (!dateSolved) return { ok: false, error: "Solved date must be YYYY-MM-DD." };
    }
    var solved = boolValue(pick(raw, ["solved", "completed", "complete", "status", "done"]));
    var topic = oneLine(pick(raw, ["topic", "category", "pattern", "tags"]), 80);
    var titleKey = title.toLowerCase();
    var topicKey = topic.toLowerCase();
    var dedupeKeys = ["dsa-title-only:" + titleKey, "dsa-title:" + titleKey + "|" + topicKey];
    if (link) dedupeKeys.push("dsa-url:" + link.toLowerCase());
    return {
      ok: true,
      row: {
        key: link ? "dsa-url:" + link.toLowerCase() : "dsa-title:" + titleKey + "|" + topicKey,
        dedupeKeys: dedupeKeys,
        title: title,
        topic: topic,
        difficulty: difficulty,
        link: link,
        solved: solved || !!dateSolved,
        dateSolved: dateSolved,
        platform: oneLine(pick(raw, ["platform", "site", "judge"]), 60) || "Imported",
        notes: clean(pick(raw, ["notes", "note", "takeaway", "remarks"]), 1200)
      }
    };
  }

  function projectFromRow(raw) {
    var title = oneLine(pick(raw, ["title", "name", "project", "project name"]), 160);
    if (!title) return { ok: false, error: "Project title is required." };
    var progress = numberValue(
      pick(raw, ["progress", "completion", "percent", "percentage"]),
      0,
      100,
      0
    );
    if (!progress.ok) return { ok: false, error: "Progress must be a number from 0 to 100." };
    var githubText = pick(raw, ["githubLink", "github", "repo", "repository", "github url"]);
    var githubLink = "";
    if (githubText) {
      githubLink = safeUrl(githubText);
      if (!githubLink) return { ok: false, error: "GitHub link must be a valid http(s) URL." };
    }
    var demoText = pick(raw, ["demoLink", "demo", "live", "live demo", "website", "url"]);
    var demoLink = "";
    if (demoText) {
      demoLink = safeUrl(demoText);
      if (!demoLink) return { ok: false, error: "Demo link must be a valid http(s) URL." };
    }
    var deadlineText = pick(raw, ["deadline", "due", "due date", "target date"]);
    var deadline = "";
    if (deadlineText) {
      deadline = normalizeDate(deadlineText);
      if (!deadline) return { ok: false, error: "Deadline must be YYYY-MM-DD." };
    }
    var techStack = unique(
      String(pick(raw, ["techStack", "tech stack", "stack", "technologies", "technology"]))
        .split(/[|;]/)
        .map(function (item) {
          return oneLine(item, 60);
        })
        .filter(Boolean)
    ).slice(0, 20);
    var titleKey = title.toLowerCase();
    var dedupeKeys = ["project-title:" + titleKey];
    if (githubLink) dedupeKeys.push("project-url:" + githubLink.toLowerCase());
    return {
      ok: true,
      row: {
        key: githubLink ? "project-url:" + githubLink.toLowerCase() : "project-title:" + titleKey,
        dedupeKeys: dedupeKeys,
        title: title,
        description: clean(pick(raw, ["description", "summary", "about"]), 600),
        category: oneLine(pick(raw, ["category", "type", "domain"]), 80) || "Other",
        progress: Math.round(progress.value),
        githubLink: githubLink,
        demoLink: demoLink,
        deadline: deadline,
        techStack: techStack
      }
    };
  }

  function previewCSV(type, text) {
    var kind = clean(type, 30).toLowerCase();
    if (!IMPORT_TYPES[kind]) return { ok: false, error: "Choose a valid import type." };
    var parsed = parseCSV(text);
    if (!parsed.ok) return parsed;
    var required = IMPORT_TYPES[kind].required;
    var missing = required.filter(function (column) {
      var aliases = {
        name: ["name", "subject", "subject name", "course", "title", "course name"],
        title:
          kind === "dsa"
            ? ["title", "problem", "problem name", "question", "question name", "name"]
            : ["title", "name", "project", "project name"]
      }[column].map(headerKey);
      return !parsed.headers.some(function (header) {
        return aliases.indexOf(headerKey(header)) !== -1;
      });
    });
    if (missing.length) {
      return {
        ok: false,
        error:
          "Missing required column" +
          (missing.length === 1 ? "" : "s") +
          ": " +
          missing.join(", ") +
          "."
      };
    }
    if (!parsed.rows.length) return { ok: false, error: "The CSV has headers but no data rows." };
    var profile = readStore().profile;
    var existingKeys = existingPreviewKeys(kind);
    var valid = [];
    var errors = [];
    var seen = Object.create(null);
    var duplicates = 0;
    parsed.rows.forEach(function (raw, index) {
      var normalized =
        kind === "subjects"
          ? subjectFromRow(raw, profile)
          : kind === "dsa"
            ? dsaFromRow(raw)
            : projectFromRow(raw);
      if (!normalized.ok) {
        errors.push({ row: index + 2, message: normalized.error });
        return;
      }
      if (hasAnyKey(seen, normalized.row) || hasAnyKey(existingKeys, normalized.row)) {
        duplicates += 1;
        return;
      }
      rememberKeys(seen, normalized.row);
      valid.push(normalized.row);
    });
    return {
      ok: valid.length > 0 || duplicates > 0,
      error:
        valid.length || duplicates
          ? ""
          : errors.length
            ? "No valid rows were found."
            : "No importable rows were found.",
      type: kind,
      headers: parsed.headers,
      rows: valid,
      totalRows: parsed.rows.length,
      validCount: valid.length,
      duplicates: duplicates,
      errors: errors
    };
  }

  function template(type) {
    var kind = clean(type, 30).toLowerCase();
    if (kind === "dsa") {
      return [
        "title,topic,difficulty,link,solved,dateSolved,platform,notes",
        '"Two Sum","Arrays","Easy","https://leetcode.com/problems/two-sum/",yes,2026-11-01,"LeetCode","Use a hash map"',
        '"Number of Islands","Graphs","Medium","",no,,"LeetCode",""'
      ].join("\n");
    }
    if (kind === "projects") {
      return [
        "title,description,techStack,category,progress,githubLink,demoLink,deadline",
        '"Arise","Local-first student workspace","React;Node.js;CSS","Web",80,"https://github.com/you/arise","",""'
      ].join("\n");
    }
    if (kind === "subjects") {
      return [
        "name,code,credits,semester,attended,total,grade,threshold",
        '"Data Structures","CS201",4,3,20,24,,75',
        '"Database Systems","CS301",4,4,18,20,"A",75'
      ].join("\n");
    }
    return "";
  }

  /* ------------------------------------------------------- source merges --- */

  function semesterName(value) {
    return "Semester " + clamp(value, 1, 12, 1);
  }

  function mergeSubjects(rows, now) {
    var attendanceRead = safeRead("arise-attendance-tracker-v1");
    var cgpaRead = safeRead("arise-cgpa-tracker-v1");
    if (!attendanceRead.ok || !cgpaRead.ok) {
      return {
        ok: false,
        error:
          "An existing attendance or CGPA store is unreadable. Repair or export it before importing."
      };
    }
    if (
      (attendanceRead.exists &&
        (!attendanceRead.value ||
          typeof attendanceRead.value !== "object" ||
          !Array.isArray(attendanceRead.value.subjects))) ||
      (cgpaRead.exists &&
        (!cgpaRead.value ||
          typeof cgpaRead.value !== "object" ||
          !Array.isArray(cgpaRead.value.semesters)))
    ) {
      return {
        ok: false,
        error:
          "An existing attendance or CGPA store has an unexpected shape. Export or repair it before importing."
      };
    }
    var originalAttendance = attendanceRead.value;
    var attendance =
      attendanceRead.exists && attendanceRead.value
        ? clone(attendanceRead.value)
        : { version: 1, threshold: 75, subjects: [] };
    var cgpa =
      cgpaRead.exists && cgpaRead.value
        ? clone(cgpaRead.value)
        : {
            version: 2,
            semesters: [],
            target: { cgpa: 8, remainingSemesters: 4, creditsPerSemester: 20 }
          };
    if (!Array.isArray(attendance.subjects)) attendance.subjects = [];
    if (typeof attendance.threshold !== "number") attendance.threshold = 75;
    if (!Array.isArray(cgpa.semesters)) cgpa.semesters = [];
    if (!cgpa.target || typeof cgpa.target !== "object") {
      cgpa.target = { cgpa: 8, remainingSemesters: 4, creditsPerSemester: 20 };
    }
    var existingNames = Object.create(null);
    attendance.subjects.forEach(function (subject) {
      if (subject && subject.name) existingNames[String(subject.name).toLowerCase()] = true;
    });
    var added = 0;
    var skipped = 0;
    var attendanceChanged = false;
    var cgpaChanged = false;
    rows.forEach(function (row) {
      if (!row || !oneLine(row.name, 120)) {
        skipped += 1;
        return;
      }
      var applied = false;
      var nameKey = row.name.toLowerCase();
      if (!existingNames[nameKey]) {
        attendance.subjects.push({
          id: "frs_sub_" + hash(nameKey),
          name: row.name,
          attended: row.attended || 0,
          total: row.total || 0,
          threshold: row.threshold == null ? null : row.threshold
        });
        existingNames[nameKey] = true;
        attendanceChanged = true;
        applied = true;
      }
      var semesterLabel = semesterName(row.semester);
      var semester = cgpa.semesters.find(function (item) {
        return (
          item &&
          (String(item.name || "").toLowerCase() === semesterLabel.toLowerCase() ||
            String(item.name || "").toLowerCase() === "sem " + row.semester)
        );
      });
      if (!semester) {
        semester = {
          id: "frs_sem_" + row.semester,
          name: semesterLabel,
          collapsed: false,
          subjects: []
        };
        cgpa.semesters.push(semester);
        cgpaChanged = true;
        applied = true;
      }
      if (!Array.isArray(semester.subjects)) semester.subjects = [];
      var cgpaDuplicate = semester.subjects.some(function (subject) {
        return (
          subject &&
          (String(subject.name || "").toLowerCase() === nameKey ||
            (row.code && String(subject.code || "").toLowerCase() === row.code.toLowerCase()))
        );
      });
      if (!cgpaDuplicate) {
        semester.subjects.push({
          id: "frs_csub_" + hash(semesterLabel + "|" + nameKey),
          name: row.name,
          credits: row.credits || 0,
          grade: row.grade || "",
          status: "passed"
        });
        cgpaChanged = true;
        applied = true;
      }
      if (applied) added += 1;
      else skipped += 1;
    });
    var attendanceWritten = false;
    if (attendanceChanged) {
      if (!safeWrite("arise-attendance-tracker-v1", attendance)) {
        return { ok: false, error: "Could not save the attendance subjects in this browser." };
      }
      attendanceWritten = true;
    }
    if (cgpaChanged && !safeWrite("arise-cgpa-tracker-v1", cgpa)) {
      if (attendanceWritten) {
        if (attendanceRead.exists) safeWrite("arise-attendance-tracker-v1", originalAttendance);
        else safeRemove("arise-attendance-tracker-v1");
      }
      return { ok: false, error: "Could not save the CGPA subjects in this browser." };
    }
    if (attendanceWritten) notifyStore("arise-attendance-tracker-v1", attendance);
    if (cgpaChanged) notifyStore("arise-cgpa-tracker-v1", cgpa);
    return {
      ok: true,
      added: added,
      skipped: skipped,
      attendanceChanged: attendanceChanged,
      cgpaChanged: cgpaChanged
    };
  }

  function existingDsaKeys(items) {
    var keys = Object.create(null);
    items.forEach(function (item) {
      if (!item || typeof item !== "object") return;
      var title = String(item.title || "").toLowerCase();
      var topic = String(item.topic || "").toLowerCase();
      if (item.link) {
        var rawLink = String(item.link).toLowerCase();
        keys["dsa-url:" + rawLink] = true;
        var normalizedLink = safeUrl(item.link);
        if (normalizedLink) keys["dsa-url:" + normalizedLink.toLowerCase()] = true;
      }
      if (title) {
        keys["dsa-title-only:" + title] = true;
        keys["dsa-title:" + title + "|" + topic] = true;
      }
    });
    return keys;
  }

  function mergeDsa(rows, now) {
    var read = safeRead("dsaQuestions");
    if (!read.ok) {
      return {
        ok: false,
        error: "The existing DSA store is unreadable. Repair or export it first."
      };
    }
    if (read.exists && !Array.isArray(read.value)) {
      return { ok: false, error: "The existing DSA store is not a list, so import was stopped." };
    }
    var existing = list(read.value);
    var keys = existingDsaKeys(existing);
    var added = [];
    var skipped = 0;
    rows.forEach(function (row) {
      if (hasAnyKey(keys, row)) {
        skipped += 1;
        return;
      }
      rememberKeys(keys, row);
      var id = "frs_dsa_" + hash(row.key);
      var suffix = 1;
      while (
        existing.some(function (item) {
          return item && item.id === id;
        })
      ) {
        id = "frs_dsa_" + hash(row.key) + "_" + suffix;
        suffix += 1;
      }
      added.push({
        id: id,
        title: row.title,
        topic: row.topic,
        difficulty: row.difficulty,
        platform: row.platform,
        link: row.link,
        solved: row.solved,
        revision: false,
        notes: row.notes,
        status: row.solved ? "solved" : "pending",
        dateSolved: row.solved ? row.dateSolved || null : null,
        companyTags: [],
        pattern: "",
        attempts: row.solved ? 1 : 0,
        timeTakenMin: null,
        confidence: null,
        pinned: false,
        relatedIds: [],
        addedAt: asDate(now).getTime()
      });
    });
    if (added.length) {
      var nextQuestions = existing.concat(added);
      if (!safeWrite("dsaQuestions", nextQuestions)) {
        return { ok: false, error: "Could not save imported DSA problems in this browser." };
      }
      notifyStore("dsaQuestions", nextQuestions);
    }
    return { ok: true, added: added.length, skipped: skipped };
  }

  function existingProjectKeys(items) {
    var keys = Object.create(null);
    items.forEach(function (item) {
      if (!item || typeof item !== "object") return;
      if (item.githubLink) {
        var rawLink = String(item.githubLink).toLowerCase();
        keys["project-url:" + rawLink] = true;
        var normalizedLink = safeUrl(item.githubLink);
        if (normalizedLink) keys["project-url:" + normalizedLink.toLowerCase()] = true;
      }
      if (item.title) keys["project-title:" + String(item.title).toLowerCase()] = true;
    });
    return keys;
  }

  function mergeProjects(rows, now) {
    var read = safeRead("projects");
    if (!read.ok) {
      return {
        ok: false,
        error: "The existing projects store is unreadable. Repair or export it first."
      };
    }
    if (read.exists && !Array.isArray(read.value)) {
      return {
        ok: false,
        error: "The existing projects store is not a list, so import was stopped."
      };
    }
    var existing = list(read.value);
    var keys = existingProjectKeys(existing);
    var added = [];
    var skipped = 0;
    var stamp = asDate(now).toISOString();
    rows.forEach(function (row) {
      if (hasAnyKey(keys, row)) {
        skipped += 1;
        return;
      }
      rememberKeys(keys, row);
      var id = "frs_project_" + hash(row.key);
      var suffix = 1;
      while (
        existing.some(function (item) {
          return item && item.id === id;
        })
      ) {
        id = "frs_project_" + hash(row.key) + "_" + suffix;
        suffix += 1;
      }
      added.push({
        id: id,
        title: row.title,
        description: row.description,
        category: row.category,
        progress: row.progress,
        githubLink: row.githubLink,
        demoLink: row.demoLink,
        deadline: row.deadline,
        notes: "",
        archived: false,
        techStack: row.techStack,
        features: [],
        bugs: [],
        timeInvested: 0,
        resumeBulletText: "",
        interviewAnswers: { q1: "", q2: "", q3: "", q4: "" },
        interviewConfidence: "none",
        collegeSubmission: { report: false, ppt: false, vivaDone: false, vivaDate: "" },
        isTeamProject: false,
        myContribution: "",
        isPrimaryPitch: false,
        createdAt: stamp,
        updatedAt: stamp
      });
    });
    if (added.length) {
      var nextProjects = existing.concat(added);
      if (!safeWrite("projects", nextProjects)) {
        return { ok: false, error: "Could not save imported projects in this browser." };
      }
      notifyStore("projects", nextProjects);
    }
    return { ok: true, added: added.length, skipped: skipped };
  }

  function importCSV(type, text, options) {
    var now = asDate(object(options).now);
    var preview = previewCSV(type, text);
    if (!preview.ok) {
      return {
        ok: false,
        error: preview.error || "No valid rows were found.",
        errors: preview.errors || [],
        type: preview.type || type
      };
    }
    var result =
      preview.type === "subjects"
        ? mergeSubjects(preview.rows, now)
        : preview.type === "dsa"
          ? mergeDsa(preview.rows, now)
          : mergeProjects(preview.rows, now);
    if (!result.ok) return result;
    var summary = {
      id: "imp_" + now.getTime().toString(36) + "_" + hash(preview.type + "|" + preview.validCount),
      type: preview.type,
      at: now.toISOString(),
      added: result.added,
      skipped: result.skipped + preview.duplicates,
      errors: preview.errors.length
    };
    var store = readStore();
    store.imports = [summary]
      .concat(
        store.imports.filter(function (item) {
          return item.id !== summary.id;
        })
      )
      .slice(0, MAX_IMPORTS);
    if (!writeStore(store)) {
      return { ok: false, error: "The data was imported, but its summary could not be saved." };
    }
    return {
      ok: true,
      type: preview.type,
      added: result.added,
      skipped: result.skipped + preview.duplicates,
      duplicates: preview.duplicates,
      errors: preview.errors,
      invalidRows: preview.errors.length,
      totalRows: preview.totalRows,
      summary: summary
    };
  }

  /* -------------------------------------------------------------- apply ---- */

  function profileSubjectRows(profile) {
    var rows = [];
    var seen = Object.create(null);
    profile.subjects.forEach(function (subject) {
      var key = subject.name.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      rows.push({
        key: "subject:" + key,
        dedupeKeys: ["subject:" + key],
        name: subject.name,
        code: subject.code,
        credits: subject.credits,
        semester: subject.semester || profile.semester,
        attended: 0,
        total: 0,
        grade: subject.grade || "",
        threshold: null
      });
    });
    return rows;
  }

  function applyProfile(profile, now) {
    var errors = [];
    var applied = {
      subjects: 0,
      cgpa: false,
      dsaDailyTarget: false,
      placementDate: false,
      availability: false
    };
    var subjectRows = profileSubjectRows(profile);
    if (subjectRows.length) {
      var subjects = mergeSubjects(subjectRows, now);
      if (!subjects.ok) errors.push(subjects.error);
      else {
        applied.subjects = subjects.added;
        applied.cgpa = subjects.cgpaChanged;
      }
    }

    // Add the current semester shell even when the user has not listed subjects.
    var cgpaRead = safeRead("arise-cgpa-tracker-v1");
    if (!cgpaRead.ok) {
      errors.push("The CGPA store is unreadable, so the semester and target were not applied.");
    } else {
      if (
        cgpaRead.exists &&
        (!cgpaRead.value ||
          typeof cgpaRead.value !== "object" ||
          !Array.isArray(cgpaRead.value.semesters))
      ) {
        errors.push("The CGPA store has an unexpected shape, so it was not changed.");
        var invalidCgpa = true;
      }
      var cgpa =
        !invalidCgpa && cgpaRead.exists && cgpaRead.value
          ? clone(cgpaRead.value)
          : { version: 2, semesters: [], target: {} };
      if (!Array.isArray(cgpa.semesters)) cgpa.semesters = [];
      if (!invalidCgpa) {
        var label = semesterName(profile.semester);
        var semester = cgpa.semesters.find(function (item) {
          return item && String(item.name || "").toLowerCase() === label.toLowerCase();
        });
        if (!semester) {
          cgpa.semesters.push({
            id: "frs_sem_" + profile.semester,
            name: label,
            collapsed: false,
            subjects: []
          });
        }
        if (!cgpa.target || typeof cgpa.target !== "object") cgpa.target = {};
        cgpa.target.cgpa = profile.targetCgpa;
        if (cgpa.target.remainingSemesters == null) cgpa.target.remainingSemesters = 4;
        if (cgpa.target.creditsPerSemester == null) cgpa.target.creditsPerSemester = 20;
        if (!safeWrite("arise-cgpa-tracker-v1", cgpa)) {
          errors.push("Could not save the CGPA semester and target.");
        } else {
          applied.cgpa = true;
          notifyStore("arise-cgpa-tracker-v1", cgpa);
        }
      }
    }

    var goalRead = safeRead("dsaDailyGoal");
    if (!goalRead.ok) {
      errors.push("The DSA daily goal store is unreadable.");
    } else {
      var goal =
        goalRead.exists && goalRead.value && typeof goalRead.value === "object"
          ? goalRead.value
          : {};
      goal.target = profile.dsaDailyTarget;
      if (!safeWrite("dsaDailyGoal", goal)) errors.push("Could not save the DSA daily target.");
      else {
        applied.dsaDailyTarget = true;
        notifyStore("dsaDailyGoal", goal);
      }
    }

    var laRead = safeRead("arise-la-config-v1");
    if (!laRead.ok) {
      errors.push("The placement countdown settings are unreadable.");
    } else {
      var la =
        laRead.exists && laRead.value && typeof laRead.value === "object" ? laRead.value : {};
      if (profile.placementDate) la.placementDate = profile.placementDate;
      else if (la.placementDate && !normalizeDate(la.placementDate)) delete la.placementDate;
      if (la.schemaVersion == null) la.schemaVersion = 1;
      if (!safeWrite("arise-la-config-v1", la)) {
        errors.push("Could not save the placement date.");
      } else {
        applied.placementDate = true;
        notifyStore("arise-la-config-v1", la);
      }
    }

    var jobRead = safeRead("arise-jd-gap-analyzer-v1");
    if (!jobRead.ok) {
      errors.push("The job-gap settings are unreadable, so the target role was not saved there.");
    } else {
      var job =
        jobRead.exists && jobRead.value && typeof jobRead.value === "object" ? jobRead.value : {};
      job.settings = job.settings && typeof job.settings === "object" ? job.settings : {};
      if (profile.targetRole || !oneLine(job.settings.targetRole, 120)) {
        job.settings.targetRole = profile.targetRole;
      }
      job.settings.weeklyHours = profile.weeklyHours;
      if (job.__schemaVersion == null) job.__schemaVersion = 1;
      if (!safeWrite("arise-jd-gap-analyzer-v1", job)) {
        errors.push("Could not save the target role.");
      } else {
        notifyStore("arise-jd-gap-analyzer-v1", job);
      }
    }

    var planner = window.ArisePlanner;
    if (planner && typeof planner.saveSettings === "function") {
      var plannerResult = planner.saveSettings({
        availability: profile.availability,
        sessionMinutes: profile.sessionMinutes,
        startTime: profile.startTime
      });
      if (!plannerResult || !plannerResult.ok) errors.push("Could not save planner availability.");
      else applied.availability = true;
    } else {
      var plannerRead = safeRead("arise-smart-planner-v1");
      if (!plannerRead.ok) {
        errors.push("The planner store is unreadable, so availability was not saved.");
      } else {
        var plannerStore =
          plannerRead.exists && plannerRead.value && typeof plannerRead.value === "object"
            ? plannerRead.value
            : { settings: null, plans: {} };
        var current =
          plannerStore.settings && typeof plannerStore.settings === "object"
            ? plannerStore.settings
            : {};
        plannerStore.settings = {
          availability: profile.availability,
          sessionMinutes: profile.sessionMinutes,
          startTime: profile.startTime,
          days: current.days || 7
        };
        if (!safeWrite("arise-smart-planner-v1", plannerStore)) {
          errors.push("Could not save planner availability.");
        } else {
          applied.availability = true;
          notifyStore("arise-smart-planner-v1", plannerStore);
        }
      }
    }

    return { ok: errors.length === 0, errors: errors, applied: applied };
  }

  function apply(patch, options) {
    var now = asDate(object(options).now);
    var saved = saveProfile(patch || {});
    if (!saved.ok) return saved;
    var store = readStore();
    var result = applyProfile(store.profile, now);
    if (!result.ok) {
      return {
        ok: false,
        error: result.errors.join(" "),
        errors: result.errors,
        applied: result.applied
      };
    }
    store = readStore();
    store.status = "complete";
    store.completedAt = now.toISOString();
    if (!writeStore(store)) {
      return {
        ok: false,
        error: "Setup was applied, but its completion state could not be saved."
      };
    }
    return {
      ok: true,
      state: readStore(),
      profile: store.profile,
      applied: result.applied
    };
  }

  /* ------------------------------------------------------------------ UI -- */

  var host = null;
  var launcher = null;
  var launcherCache = "";
  var overlay = null;
  var lastFocused = null;
  var scrollLock = null;
  var activeTab = "academics";
  var statusMessage = "";
  var preview = null;
  var importType = "subjects";
  var importText = "";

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

  function formatPlacement(value) {
    var date = fromKey(value);
    if (!date) return "No placement date";
    var today = fromKey(dayKey(new Date()));
    var days = Math.round((date.getTime() - today.getTime()) / 86400000);
    if (days < 0) return "Placement date passed";
    if (days === 0) return "Placement is today";
    return days + " day" + (days === 1 ? "" : "s") + " to placement";
  }

  function launcherHtml() {
    var store = readStore();
    var complete = store.status === "complete";
    return (
      '<div class="frs-launcher-head"><div>' +
      '<p class="frs-kicker">First-Run Setup & Data Import</p>' +
      '<h2 class="frs-launcher-title" id="frs-launcher-title">' +
      (complete ? "Your workspace is set up." : "Bring your semester into Arise.") +
      "</h2>" +
      '<p class="frs-launcher-sub">' +
      (complete
        ? esc(store.profile.program) +
          " · Semester " +
          store.profile.semester +
          " · " +
          esc(formatPlacement(store.profile.placementDate))
        : "Add your subjects, goals, placement date and weekly availability, or import existing CSV data.") +
      "</p></div>" +
      '<span class="frs-badge" data-tone="' +
      (complete ? "success" : "muted") +
      '">' +
      (complete ? "Complete" : store.status === "skipped" ? "Paused" : "New") +
      "</span></div>" +
      '<div class="frs-launcher-stats"><span>' +
      store.profile.subjects.length +
      " setup subject" +
      (store.profile.subjects.length === 1 ? "" : "s") +
      " · " +
      store.imports.length +
      " import" +
      (store.imports.length === 1 ? "" : "s") +
      "</span></div>" +
      '<div class="frs-launcher-actions">' +
      '<button type="button" class="frs-btn frs-btn-primary" data-frs-open>' +
      (complete ? "Review setup" : "Start setup") +
      "</button>" +
      '<button type="button" class="frs-btn" data-frs-open-tab="import">Import CSV</button>' +
      "</div>" +
      '<p class="frs-status" role="status" aria-live="polite">' +
      esc(statusMessage) +
      "</p>"
    );
  }

  function renderLauncher() {
    if (!launcher || !launcher.isConnected) return;
    var html = launcherHtml();
    if (html === launcherCache && launcher.firstChild) return;
    launcherCache = html;
    runMuted(function () {
      launcher.innerHTML = html;
    });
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
      launcher.id = "frs-launcher";
      launcher.className = "glass-card rounded-2xl p-5 frs-launcher";
      launcher.setAttribute("aria-labelledby", "frs-launcher-title");
      launcher.addEventListener("click", onLauncherClick);
      launcherCache = "";
    }
    if (launcher.parentElement !== stack) {
      runMuted(function () {
        stack.appendChild(launcher);
      });
    }
    renderLauncher();
    return launcher;
  }

  function removeLauncher() {
    if (launcher) {
      launcher.removeEventListener("click", onLauncherClick);
      if (launcher.parentNode) launcher.parentNode.removeChild(launcher);
    }
    launcher = null;
    launcherCache = "";
  }

  function onLauncherClick(event) {
    var target = event.target;
    var opener = target.closest ? target.closest("[data-frs-open], [data-frs-open-tab]") : null;
    if (!opener) return;
    openBuilder(opener.getAttribute("data-frs-open-tab") || "academics");
  }

  function lockScroll() {
    if (scrollLock) return;
    scrollLock = {
      body: document.body.style.overflow,
      root: document.documentElement.style.overflow
    };
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
  }

  function unlockScroll() {
    if (!scrollLock) return;
    document.body.style.overflow = scrollLock.body;
    document.documentElement.style.overflow = scrollLock.root;
    scrollLock = null;
  }

  function stepButton(id, number, label) {
    return (
      '<button type="button" class="frs-step" role="tab" aria-selected="' +
      (activeTab === id) +
      '" data-frs-tab="' +
      id +
      '"><span>' +
      number +
      "</span>" +
      esc(label) +
      "</button>"
    );
  }

  function subjectsText(profile) {
    return profile.subjects
      .map(function (subject) {
        return [subject.name, subject.code, subject.credits || "", subject.semester || ""].join(
          " | "
        );
      })
      .join("\n");
  }

  function academicPanel(profile) {
    return (
      '<section class="frs-panel" data-frs-panel="academics"' +
      (activeTab === "academics" ? "" : " hidden") +
      "><div><h3>Academic baseline</h3>" +
      "<p>These details seed your attendance and CGPA workspaces. Existing subjects are never replaced.</p></div>" +
      '<div class="frs-form-grid"><label>Current semester<input type="number" name="semester" min="1" max="12" value="' +
      esc(profile.semester) +
      '"></label><label>Program / branch<input type="text" name="program" maxlength="120" value="' +
      esc(profile.program) +
      '"></label></div>' +
      '<label class="frs-field">Subjects <span>One per line: name | code | credits | semester</span>' +
      '<textarea name="subjects" rows="7" maxlength="7000" placeholder="DBMS | CS301 | 4 | 4&#10;Operating Systems | CS302 | 4 | 4">' +
      esc(subjectsText(profile)) +
      "</textarea></label>" +
      '<div class="frs-panel-actions"><button type="button" class="frs-btn frs-btn-primary" data-frs-next="goals">Continue to goals</button></div></section>'
    );
  }

  function goalsPanel(profile) {
    return (
      '<section class="frs-panel" data-frs-panel="goals"' +
      (activeTab === "goals" ? "" : " hidden") +
      "><div><h3>Goals and placement date</h3>" +
      "<p>Targets feed the existing CGPA, DSA, readiness and job-gap tools.</p></div>" +
      '<div class="frs-form-grid"><label>Target CGPA<input type="number" name="targetCgpa" min="0" max="10" step="0.1" value="' +
      esc(profile.targetCgpa) +
      '"></label><label>DSA problems / day<input type="number" name="dsaDailyTarget" min="1" max="10" value="' +
      esc(profile.dsaDailyTarget) +
      '"></label><label>Target role<input type="text" name="targetRole" maxlength="120" placeholder="Software Engineer Intern" value="' +
      esc(profile.targetRole) +
      '"></label><label>Focused hours / week<input type="number" name="weeklyHours" min="1" max="40" value="' +
      esc(profile.weeklyHours) +
      '"></label><label>Placement / interview date<input type="date" name="placementDate" value="' +
      esc(profile.placementDate) +
      '"></label></div>' +
      '<div class="frs-panel-actions"><button type="button" class="frs-btn" data-frs-prev="academics">Back</button>' +
      '<button type="button" class="frs-btn frs-btn-primary" data-frs-next="availability">Continue to availability</button></div></section>'
    );
  }

  function availabilityPanel(profile) {
    return (
      '<section class="frs-panel" data-frs-panel="availability"' +
      (activeTab === "availability" ? "" : " hidden") +
      "><div><h3>Weekly availability</h3>" +
      "<p>The Smart Weekly Planner uses these minutes as capacity. It never overbooks timed calendar events.</p></div>" +
      '<div class="frs-form-grid"><label>Session length<select name="sessionMinutes">' +
      [25, 45, 60, 90]
        .map(function (minutes) {
          return (
            '<option value="' +
            minutes +
            '"' +
            (profile.sessionMinutes === minutes ? " selected" : "") +
            ">" +
            minutes +
            " minutes</option>"
          );
        })
        .join("") +
      '</select></label><label>Preferred start<input type="time" name="startTime" value="' +
      esc(profile.startTime) +
      '"></label></div>' +
      '<div class="frs-availability">' +
      DAY_NAMES.map(function (day, index) {
        return (
          "<label><span>" +
          esc(DAY_SHORT[index]) +
          '</span><input type="number" name="day-' +
          index +
          '" min="0" max="480" step="5" value="' +
          esc(profile.availability[index]) +
          '" aria-label="' +
          esc(day) +
          ' available minutes"></label>'
        );
      }).join("") +
      '</div><div class="frs-panel-actions"><button type="button" class="frs-btn" data-frs-prev="goals">Back</button>' +
      '<button type="button" class="frs-btn" data-frs-copy-monday>Copy Monday to all</button>' +
      '<button type="button" class="frs-btn frs-btn-primary" data-frs-next="import">Continue to import</button></div></section>'
    );
  }

  function previewTable(rows) {
    var columns =
      importType === "subjects"
        ? [
            {
              label: "Subject",
              value: function (row) {
                return row.name;
              }
            },
            {
              label: "Code",
              value: function (row) {
                return row.code || "—";
              }
            },
            {
              label: "Credits",
              value: function (row) {
                return row.credits || "—";
              }
            },
            {
              label: "Semester",
              value: function (row) {
                return row.semester;
              }
            }
          ]
        : importType === "dsa"
          ? [
              {
                label: "Problem",
                value: function (row) {
                  return row.title;
                }
              },
              {
                label: "Topic",
                value: function (row) {
                  return row.topic || "—";
                }
              },
              {
                label: "Difficulty",
                value: function (row) {
                  return row.difficulty;
                }
              },
              {
                label: "Status",
                value: function (row) {
                  return row.solved ? "Solved" : "Pending";
                }
              }
            ]
          : [
              {
                label: "Project",
                value: function (row) {
                  return row.title;
                }
              },
              {
                label: "Category",
                value: function (row) {
                  return row.category;
                }
              },
              {
                label: "Progress",
                value: function (row) {
                  return row.progress + "%";
                }
              },
              {
                label: "Stack",
                value: function (row) {
                  return row.techStack.join(", ") || "—";
                }
              }
            ];
    return (
      '<div class="frs-preview-table"><table><thead><tr>' +
      columns
        .map(function (column) {
          return "<th>" + esc(column.label) + "</th>";
        })
        .join("") +
      "</tr></thead><tbody>" +
      rows
        .slice(0, 5)
        .map(function (row) {
          return (
            "<tr>" +
            columns
              .map(function (column) {
                return "<td>" + esc(column.value(row)) + "</td>";
              })
              .join("") +
            "</tr>"
          );
        })
        .join("") +
      "</tbody></table></div>"
    );
  }

  function importPanel(store) {
    var current = preview && preview.type === importType ? preview : null;
    return (
      '<section class="frs-panel" data-frs-panel="import"' +
      (activeTab === "import" ? "" : " hidden") +
      "><div><h3>Import existing data</h3>" +
      "<p>Preview first. Imports merge with existing records, skip duplicates, and never clear a tracker.</p></div>" +
      '<div class="frs-import-types" data-wnav-optout="true" role="tablist" aria-label="CSV import type">' +
      Object.keys(IMPORT_TYPES)
        .map(function (key) {
          return (
            '<button type="button" class="frs-import-type" role="tab" aria-selected="' +
            (importType === key) +
            '" data-frs-import-type="' +
            key +
            '">' +
            esc(IMPORT_TYPES[key].label) +
            "</button>"
          );
        })
        .join("") +
      "</div>" +
      '<p class="frs-import-description">' +
      esc(IMPORT_TYPES[importType].description) +
      " Columns: " +
      esc(IMPORT_TYPES[importType].columns.join(", ")) +
      ".</p>" +
      '<label class="frs-field">CSV file<input type="file" accept=".csv,text/csv" data-frs-file></label>' +
      '<label class="frs-field">Or paste CSV<textarea data-frs-csv rows="7" maxlength="' +
      MAX_CSV_CHARS +
      '" placeholder="' +
      esc(IMPORT_TYPES[importType].columns.join(",")) +
      '">' +
      esc(importText) +
      "</textarea></label>" +
      '<div class="frs-import-actions"><button type="button" class="frs-btn" data-frs-preview>Preview rows</button>' +
      '<button type="button" class="frs-btn frs-btn-primary" data-frs-import' +
      (current && current.ok ? "" : " disabled") +
      ">Import valid rows</button>" +
      '<button type="button" class="frs-btn frs-btn-ghost" data-frs-template>Download template</button></div>' +
      (current
        ? '<div class="frs-preview" data-tone="' +
          (current.ok ? "success" : "danger") +
          '"><strong>' +
          (current.ok
            ? current.validCount +
              " valid row" +
              (current.validCount === 1 ? "" : "s") +
              (current.errors.length ? ", " + current.errors.length + " invalid" : "") +
              (current.duplicates
                ? ", " + current.duplicates + " duplicate" + (current.duplicates === 1 ? "" : "s")
                : "")
            : esc(current.error)) +
          "</strong>" +
          (current.rows && current.rows.length ? previewTable(current.rows) : "") +
          (current.errors && current.errors.length
            ? '<ul class="frs-errors">' +
              current.errors
                .slice(0, 5)
                .map(function (error) {
                  return "<li>Row " + error.row + ": " + esc(error.message) + "</li>";
                })
                .join("") +
              "</ul>"
            : "") +
          "</div>"
        : "") +
      '<div class="frs-import-history"><h4>Recent imports</h4>' +
      (store.imports.length
        ? store.imports
            .map(function (item) {
              return (
                "<div><span>" +
                esc(IMPORT_TYPES[item.type].label) +
                "</span><strong>" +
                item.added +
                " added · " +
                item.skipped +
                " skipped" +
                (item.errors ? " · " + item.errors + " invalid" : "") +
                "</strong></div>"
              );
            })
            .join("")
        : '<p class="frs-muted">No imports yet.</p>') +
      "</div></section>"
    );
  }

  function panelHtml() {
    var store = readStore();
    var profile = store.profile;
    return (
      '<div class="frs-shell"><div class="frs-intro"><div><p class="frs-kicker">' +
      (store.status === "complete" ? "Setup complete" : "A focused start") +
      '</p><h2 class="frs-title">Make Arise yours.</h2>' +
      '<p class="frs-sub">Set up your academic baseline, goals and availability, or import existing data. Nothing is written to other trackers until you apply setup or confirm an import.</p></div>' +
      (store.status === "complete"
        ? '<span class="frs-badge" data-tone="success">Saved</span>'
        : "") +
      '</div><div class="frs-steps" data-wnav-optout="true" role="tablist" aria-label="Setup steps">' +
      stepButton("academics", 1, "Academics") +
      stepButton("goals", 2, "Goals") +
      stepButton("availability", 3, "Availability") +
      stepButton("import", 4, "Import") +
      '</div><form id="frs-setup-form">' +
      academicPanel(profile) +
      goalsPanel(profile) +
      availabilityPanel(profile) +
      importPanel(store) +
      '<p class="frs-status" role="status" aria-live="polite">' +
      esc(statusMessage) +
      "</p>" +
      '<div class="frs-footer"><p>Applying setup merges subjects and updates preferences. It never deletes existing records.</p>' +
      '<div><button type="button" class="frs-btn" data-frs-skip>' +
      (store.status === "complete" ? "Close" : "Maybe later") +
      '</button><button type="submit" class="frs-btn frs-btn-primary">' +
      (store.status === "complete" ? "Save & apply again" : "Save setup & apply") +
      "</button></div></div></form></div>"
    );
  }

  function render() {
    var root = document.getElementById(ROOT_ID);
    if (!root) return;
    host = root;
    root.innerHTML = panelHtml();
  }

  function openBuilder(tab) {
    activeTab = tab || "academics";
    if (overlay && overlay.isConnected) {
      render();
      var existingClose = overlay.querySelector("[data-frs-close]");
      if (existingClose) existingClose.focus();
      return true;
    }
    lastFocused = document.activeElement;
    overlay = document.createElement("div");
    overlay.className = "frs-overlay";
    overlay.setAttribute("data-frs-overlay", "");
    overlay.innerHTML =
      '<div class="frs-dialog" role="dialog" aria-modal="true" aria-labelledby="frs-dialog-title">' +
      '<div class="frs-dialog-bar"><div><p class="frs-kicker">First-Run Setup</p>' +
      '<h2 id="frs-dialog-title">Bring your existing work with you</h2></div>' +
      '<button type="button" class="frs-btn" data-frs-close>Close</button></div>' +
      '<div id="' +
      ROOT_ID +
      '"></div></div>';
    overlay.addEventListener("click", onOverlayClick);
    overlay.addEventListener("keydown", onOverlayKeydown);
    document.addEventListener("keydown", onDocumentKeydown);
    document.body.appendChild(overlay);
    lockScroll();
    ensureHost();
    render();
    var close = overlay.querySelector("[data-frs-close]");
    if (close) close.focus();
    return true;
  }

  function closeBuilder() {
    if (!overlay) return false;
    var store = readStore();
    if (store.status === "new") markSkipped();
    detachHost();
    overlay.removeEventListener("click", onOverlayClick);
    overlay.removeEventListener("keydown", onOverlayKeydown);
    document.removeEventListener("keydown", onDocumentKeydown);
    if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null;
    unlockScroll();
    if (lastFocused && typeof lastFocused.focus === "function") {
      try {
        lastFocused.focus();
      } catch {}
    }
    lastFocused = null;
    renderLauncher();
    return true;
  }

  function ensureHost() {
    var root = document.getElementById(ROOT_ID);
    if (!root) return null;
    if (host !== root) {
      host = root;
      host.addEventListener("click", onClick);
      host.addEventListener("submit", onSubmit);
      host.addEventListener("change", onChange);
    }
    return host;
  }

  function detachHost() {
    if (host) {
      host.removeEventListener("click", onClick);
      host.removeEventListener("submit", onSubmit);
      host.removeEventListener("change", onChange);
    }
    host = null;
  }

  function onOverlayClick(event) {
    var target = event.target;
    if (target === overlay || (target.closest && target.closest("[data-frs-close]"))) {
      closeBuilder();
    }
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
    var focusable = Array.prototype.slice
      .call(
        dialog.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      )
      .filter(function (node) {
        return node.offsetParent !== null;
      });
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

  function parseSubjectLines(text) {
    return String(text || "")
      .split(/\r?\n/)
      .map(function (line) {
        var parts = line.indexOf("|") !== -1 ? line.split("|") : line.split(",");
        return {
          name: oneLine(parts[0], 120),
          code: oneLine(parts[1], 40),
          credits: clamp(parts[2], 0, 30, 0),
          semester: clamp(parts[3], 1, 12, 1),
          grade: ""
        };
      })
      .filter(function (subject) {
        return subject.name;
      })
      .slice(0, MAX_SUBJECTS);
  }

  function captureForm() {
    var form = host && host.querySelector("#frs-setup-form");
    if (!form) return null;
    var data = new FormData(form);
    var availability = {};
    for (var day = 0; day < 7; day++) availability[day] = Number(data.get("day-" + day));
    var profile = saveProfile({
      semester: Number(data.get("semester")),
      program: data.get("program"),
      subjects: parseSubjectLines(data.get("subjects")),
      targetCgpa: data.get("targetCgpa"),
      dsaDailyTarget: Number(data.get("dsaDailyTarget")),
      weeklyHours: Number(data.get("weeklyHours")),
      targetRole: data.get("targetRole"),
      placementDate: data.get("placementDate"),
      availability: availability,
      sessionMinutes: Number(data.get("sessionMinutes")),
      startTime: data.get("startTime")
    });
    return profile;
  }

  function downloadTemplate() {
    var csv = template(importType);
    try {
      var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = "arise-" + importType + "-template.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
      return true;
    } catch {
      return false;
    }
  }

  function onSubmit(event) {
    if (!event.target || event.target.id !== "frs-setup-form") return;
    event.preventDefault();
    var captured = captureForm();
    if (!captured || !captured.ok) {
      statusMessage = (captured && captured.error) || "Could not save setup.";
      render();
      return;
    }
    var result = apply({}, {});
    if (!result.ok) {
      statusMessage = result.error || "Could not apply setup.";
      render();
      return;
    }
    statusMessage =
      "Setup applied: " +
      result.applied.subjects +
      " subject" +
      (result.applied.subjects === 1 ? "" : "s") +
      " added. Your existing records were preserved.";
    preview = null;
    render();
    renderLauncher();
  }

  function onClick(event) {
    var target = event.target;
    var tab = target.closest ? target.closest("[data-frs-tab]") : null;
    if (tab) {
      captureForm();
      activeTab = tab.getAttribute("data-frs-tab") || "academics";
      statusMessage = "";
      render();
      return;
    }
    var importTab = target.closest ? target.closest("[data-frs-import-type]") : null;
    if (importTab) {
      importType = importTab.getAttribute("data-frs-import-type") || "subjects";
      preview = null;
      importText = "";
      render();
      return;
    }
    var next = target.closest ? target.closest("[data-frs-next]") : null;
    if (next) {
      captureForm();
      activeTab = next.getAttribute("data-frs-next") || "academics";
      statusMessage = "";
      render();
      return;
    }
    var prev = target.closest ? target.closest("[data-frs-prev]") : null;
    if (prev) {
      captureForm();
      activeTab = prev.getAttribute("data-frs-prev") || "academics";
      statusMessage = "";
      render();
      return;
    }
    if (target.closest && target.closest("[data-frs-copy-monday]")) {
      var monday = host.querySelector('[name="day-1"]');
      if (monday) {
        for (var day = 0; day < 7; day++) {
          var input = host.querySelector('[name="day-' + day + '"]');
          if (input) input.value = monday.value;
        }
      }
      return;
    }
    if (target.closest && target.closest("[data-frs-skip]")) {
      closeBuilder();
      return;
    }
    if (target.closest && target.closest("[data-frs-template]")) {
      statusMessage = downloadTemplate()
        ? "Template downloaded."
        : "Could not create a template download in this browser.";
      render();
      return;
    }
    if (target.closest && target.closest("[data-frs-preview]")) {
      var typeButton = host.querySelector("[data-frs-import-type][aria-selected='true']");
      if (typeButton) importType = typeButton.getAttribute("data-frs-import-type");
      var textarea = host.querySelector("[data-frs-csv]");
      importText = textarea ? textarea.value : "";
      preview = previewCSV(importType, importText);
      statusMessage = preview.ok
        ? "Preview ready. Review the valid rows before importing."
        : preview.error || "No valid rows were found.";
      render();
      return;
    }
    if (target.closest && target.closest("[data-frs-import]")) {
      var result = importCSV(importType, importText, { now: new Date() });
      if (!result.ok) {
        statusMessage = result.error || "Could not import that CSV.";
        render();
        return;
      }
      preview = null;
      importText = "";
      statusMessage =
        "Imported " +
        result.added +
        " row" +
        (result.added === 1 ? "" : "s") +
        ". " +
        result.skipped +
        " duplicate" +
        (result.skipped === 1 ? "" : "s") +
        " skipped" +
        (result.invalidRows ? ", " + result.invalidRows + " invalid row(s) reported." : ".");
      render();
      renderLauncher();
    }
  }

  function onChange(event) {
    var target = event.target;
    if (!target || !target.matches || !target.matches("[data-frs-file]")) return;
    var file = target.files && target.files[0];
    if (!file) return;
    if (file.size > MAX_CSV_CHARS) {
      statusMessage = "That CSV is too large. Split it into files under 600 KB.";
      render();
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      importText = String(reader.result || "");
      preview = null;
      statusMessage = file.name + " loaded. Preview it before importing.";
      render();
    };
    reader.onerror = function () {
      statusMessage = "Could not read that file.";
      render();
    };
    reader.readAsText(file);
  }

  function mount() {
    return !!ensureLauncher();
  }

  function unmount() {
    closeBuilder();
    removeLauncher();
    detachHost();
  }

  function refresh() {
    renderLauncher();
    if (overlay && overlay.isConnected) render();
    return state();
  }

  var started = false;
  var scheduled = null;

  function tickSchedule() {
    try {
      if (routeIsDashboard()) ensureLauncher();
      else removeLauncher();
    } catch {}
  }

  function schedule() {
    if (scheduled) return;
    scheduled = setTimeout(function () {
      scheduled = null;
      tickSchedule();
    }, 320);
  }

  function start() {
    if (started) return;
    started = true;
    tickSchedule();
    var bus = window.__ARISE_MUTATION_BUS__;
    if (bus && typeof bus.subscribe === "function") {
      bus.subscribe(function (records) {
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
      });
    } else if (typeof MutationObserver === "function" && document.body) {
      new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    }
    var watch = window.__ARISE_STORAGE_WATCH_BUS__;
    if (watch && typeof watch.watch === "function") {
      [
        STORE_KEY,
        "projects",
        "dsaQuestions",
        "arise-attendance-tracker-v1",
        "arise-cgpa-tracker-v1"
      ].forEach(function (key) {
        try {
          watch.watch(key, schedule);
        } catch {}
      });
    }
    window.addEventListener("storage", function (event) {
      if (
        !event.key ||
        event.key === STORE_KEY ||
        event.key === "projects" ||
        event.key === "dsaQuestions" ||
        event.key === "arise-attendance-tracker-v1" ||
        event.key === "arise-cgpa-tracker-v1"
      ) {
        schedule();
      }
    });
  }

  window.AriseSetup = {
    storageKey: STORE_KEY,
    state: state,
    saveProfile: saveProfile,
    apply: apply,
    hasExistingData: hasExistingData,
    shouldAutoOpen: shouldAutoOpen,
    markSkipped: markSkipped,
    reset: reset,
    parseCSV: parseCSV,
    previewCSV: previewCSV,
    importCSV: importCSV,
    template: template,
    importHistory: importHistory,
    open: openBuilder,
    close: closeBuilder,
    mount: mount,
    unmount: unmount,
    refresh: refresh
  };
  window.AriseFirstRun = window.AriseSetup;

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
