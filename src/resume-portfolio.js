/* ==========================================================================
   Resume & Portfolio Generator (src/resume-portfolio.js)
   --------------------------------------------------------------------------
   A one-page resume and an optional read-only portfolio composed from the
   records the student already keeps in Arise. Nothing is invented: a project
   bullet comes from the saved project fields, CGPA comes from the CGPA store,
   experience comes from internships, and certificates come from the
   certificate store.

   Owned store (the only store this module writes):

     arise-resume-portfolio-v1 (schemaVersion 1)
       settings: identity/contact/education overrides, section visibility,
                 optional portfolio switch and a custom summary

   Public API (window.AriseResumePortfolio)
   -----------------------------------------
     settings() / saveSettings(patch)
     snapshot({ now })             -> composed real-data model
     resumeText({ now })           -> plain-text resume
     resumeDocument({ now })       -> standalone one-page resume HTML
     portfolioHtml({ now })        -> read-only portfolio HTML ("" when off)
     portfolioDocument({ now })    -> standalone portfolio HTML ("" when off)
     printResume({ now })          -> print/save-PDF via a hidden document frame
     downloadPortfolio({ now })    -> { ok, filename } | { ok: false, error }
     share({ now })                -> Promise<{ ok, method?, error? }>
     open() / close()             -> focused builder dialog
     mount() / unmount() / refresh()
     storageKey

   Honest sharing: browser notifications and a public URL are not fabricated.
   "Share" uses the native share sheet when available, otherwise copies the
   resume text. A public portfolio link is included only if the user supplied
   one. "Download portfolio" creates a self-contained, read-only HTML file the
   user can host or send themselves. Print uses the browser dialog, where the
   user can choose "Save as PDF".
   ========================================================================== */
(function () {
  "use strict";
  if (window.AriseResumePortfolio) return;

  var STORE_KEY = "arise-resume-portfolio-v1";
  var SCHEMA_VERSION = 1;
  var ROOT_ID = "arise-resume-root";
  var MAX_RESUME_PROJECTS = 3;
  var MAX_PORTFOLIO_PROJECTS = 6;
  var MAX_RESUME_SKILLS = 12;
  var MAX_PORTFOLIO_SKILLS = 24;
  var MAX_RESUME_EXPERIENCE = 2;
  var MAX_PORTFOLIO_EXPERIENCE = 4;
  var MAX_RESUME_CERTIFICATES = 3;
  var MAX_PORTFOLIO_CERTIFICATES = 6;

  var TEXT_LIMITS = {
    name: 80,
    headline: 110,
    email: 120,
    phone: 40,
    location: 90,
    website: 240,
    institution: 130,
    degree: 130,
    graduationYear: 24,
    summary: 520
  };

  var DEFAULT_SETTINGS = {
    name: "",
    headline: "",
    email: "",
    phone: "",
    location: "",
    website: "",
    institution: "",
    degree: "",
    graduationYear: "",
    summary: "",
    includePortfolio: false,
    showEmail: true,
    showPhone: true,
    showLocation: true,
    showLinks: true,
    includeEducation: true,
    includeExperience: true,
    includeCertifications: true
  };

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

  function readStore() {
    var raw = safeGet(STORE_KEY, null);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { settings: null };
    return { settings: raw.settings && typeof raw.settings === "object" ? raw.settings : null };
  }

  function normalizeSettings(raw) {
    var source = object(raw);
    var next = {};
    Object.keys(TEXT_LIMITS).forEach(function (key) {
      next[key] = clean(source[key], TEXT_LIMITS[key]);
    });
    [
      "includePortfolio",
      "showEmail",
      "showPhone",
      "showLocation",
      "showLinks",
      "includeEducation",
      "includeExperience",
      "includeCertifications"
    ].forEach(function (key) {
      next[key] = source[key] == null ? DEFAULT_SETTINGS[key] : source[key] === true;
    });
    return next;
  }

  function settings() {
    return normalizeSettings(readStore().settings || DEFAULT_SETTINGS);
  }

  function saveSettings(patch) {
    var current = settings();
    var source = object(patch);
    var merged = {};
    Object.keys(DEFAULT_SETTINGS).forEach(function (key) {
      merged[key] = source[key] == null ? current[key] : source[key];
    });
    var next = normalizeSettings(merged);
    try {
      localStorage.setItem(
        STORE_KEY,
        JSON.stringify({
          __schemaVersion: SCHEMA_VERSION,
          settings: next,
          updatedAt: new Date().toISOString()
        })
      );
      return { ok: true, settings: next };
    } catch {
      return { ok: false, error: "Could not save resume details in this browser." };
    }
  }

  function asDate(value) {
    if (value instanceof Date && !isNaN(value.getTime())) return new Date(value.getTime());
    var date = new Date(value == null ? Date.now() : value);
    return isNaN(date.getTime()) ? new Date() : date;
  }

  function parseDate(value) {
    var text = clean(value, 40);
    if (!text) return null;
    var dateOnly = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
    if (dateOnly) {
      var local = new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
      return isNaN(local.getTime()) ? null : local;
    }
    var parsed = new Date(text);
    return isNaN(parsed.getTime()) ? null : parsed;
  }

  function yearOf(value) {
    var date = parseDate(value);
    return date ? String(date.getFullYear()) : "";
  }

  function monthYear(value) {
    var date = parseDate(value);
    if (!date) return "";
    return (
      ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][
        date.getMonth()
      ] +
      " " +
      date.getFullYear()
    );
  }

  function dateRange(start, end, current) {
    var from = monthYear(start);
    var to = current ? "Present" : monthYear(end);
    if (from && to) return from + " – " + to;
    return from || to || "";
  }

  function safeUrl(value) {
    var text = clean(value, 500);
    if (!text) return "";
    try {
      var url = new URL(text);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch {
      return "";
    }
  }

  function displayUrl(value) {
    return String(value || "")
      .replace(/^https?:\/\//i, "")
      .replace(/\/$/, "");
  }

  function unique(values) {
    var seen = Object.create(null);
    var output = [];
    list(values).forEach(function (value) {
      var text = oneLine(value, 120);
      var key = text.toLowerCase();
      if (!text || seen[key]) return;
      seen[key] = true;
      output.push(text);
    });
    return output;
  }

  function joinNatural(values) {
    var items = list(values).filter(Boolean);
    if (items.length < 2) return items.join("");
    if (items.length === 2) return items[0] + " and " + items[1];
    return items.slice(0, -1).join(", ") + ", and " + items[items.length - 1];
  }

  function clampText(value, limit) {
    var text = oneLine(value, limit + 1);
    if (!limit || text.length <= limit) return text;
    return text.slice(0, Math.max(0, limit - 1)).replace(/\s+\S*$/, "") + "…";
  }

  /* ---------------------------------------------------------- source data -- */

  function readSkillsAndProjects() {
    var projects = list(safeGet("projects", []))
      .filter(function (project) {
        return (
          project && typeof project === "object" && oneLine(project.title, 120) && !project.archived
        );
      })
      .map(function (project) {
        var tech = unique(project.techStack).slice(0, 8);
        var github = safeUrl(project.githubLink);
        var demo = safeUrl(project.demoLink);
        var features = list(project.features).filter(function (feature) {
          return feature && oneLine(feature.text, 120);
        });
        var done = features.filter(function (feature) {
          return feature.done === true;
        }).length;
        var progress = Math.max(0, Math.min(100, Number(project.progress) || 0));
        var score =
          (project.isPrimaryPitch ? 40 : 0) +
          (oneLine(project.resumeBulletText, 400) ? 24 : 0) +
          Math.min(18, tech.length * 3) +
          (github ? 8 : 0) +
          (demo ? 8 : 0) +
          progress / 10 +
          (features.length ? (done / features.length) * 10 : 0) +
          Math.min(5, Math.log10(1 + (Number(project.timeInvested) || 0)));
        return {
          id: clean(project.id, 120) || oneLine(project.title, 120),
          title: oneLine(project.title, 120),
          description: oneLine(project.description, 420),
          category: oneLine(project.category, 80),
          tech: tech,
          github: github,
          demo: demo,
          progress: progress,
          isPrimaryPitch: project.isPrimaryPitch === true,
          featuresTotal: features.length,
          featuresDone: done,
          bullet: projectBullet(project, tech, github, demo, progress, features.length, done),
          score: score,
          createdAt: clean(project.createdAt, 40),
          updatedAt: clean(project.updatedAt, 40)
        };
      })
      .sort(function (a, b) {
        return b.score - a.score || a.title.localeCompare(b.title);
      });

    var skillStore = object(safeGet("arise-skills-timeline-v1", null));
    var proficiencyWeight = { beginner: 1, intermediate: 2, advanced: 3 };
    var statusWeight = { completed: 3, current: 2, goal: 1 };
    var skillEntries = list(skillStore.skills)
      .filter(function (skill) {
        return skill && oneLine(skill.name, 120) && skill.status !== "goal";
      })
      .map(function (skill) {
        return {
          name: oneLine(skill.name, 120),
          status: skill.status === "completed" ? "completed" : "current",
          proficiency: clean(skill.proficiency, 30) || "beginner",
          category: clean(skill.category, 40) || "other",
          year: Number(skill.year) || 0,
          source: "Skills Timeline"
        };
      })
      .sort(function (a, b) {
        return (
          statusWeight[b.status] - statusWeight[a.status] ||
          (proficiencyWeight[b.proficiency] || 0) - (proficiencyWeight[a.proficiency] || 0) ||
          b.year - a.year ||
          a.name.localeCompare(b.name)
        );
      });

    var seenSkills = Object.create(null);
    var skills = [];
    skillEntries.forEach(function (skill) {
      var key = skill.name.toLowerCase();
      if (seenSkills[key]) return;
      seenSkills[key] = true;
      skills.push(skill);
    });
    projects.forEach(function (project) {
      project.tech.forEach(function (tech) {
        var key = tech.toLowerCase();
        if (seenSkills[key]) return;
        seenSkills[key] = true;
        skills.push({
          name: tech,
          status: "project",
          proficiency: "",
          category: "project",
          year: 0,
          source: project.title
        });
      });
    });

    var learningGoals = unique(
      list(skillStore.skills)
        .filter(function (skill) {
          return skill && skill.status === "goal" && oneLine(skill.name, 120);
        })
        .map(function (skill) {
          return oneLine(skill.name, 120);
        })
    ).slice(0, 12);

    return { projects: projects, skills: skills, learningGoals: learningGoals };
  }

  function projectBullet(project, tech, github, demo, progress, featuresTotal, featuresDone) {
    var saved = oneLine(project.resumeBulletText, 400);
    if (saved) return clampText(saved, 360);
    var title = oneLine(project.title, 120) || "Untitled project";
    var description = oneLine(project.description, 240).replace(/\.+$/, "");
    var text = (progress >= 100 ? "Built " : "Developing ") + title;
    if (description) text += ", " + description.charAt(0).toLowerCase() + description.slice(1);
    if (tech.length) text += " using " + joinNatural(tech.slice(0, 5));
    if (featuresTotal) {
      text +=
        "; completed " +
        featuresDone +
        " of " +
        featuresTotal +
        " planned feature" +
        (featuresTotal === 1 ? "" : "s");
    }
    if (project.isTeamProject && oneLine(project.myContribution, 180)) {
      text +=
        "; individually contributed " + oneLine(project.myContribution, 180).replace(/\.+$/, "");
    }
    if (demo) text += "; deployed live";
    else if (github) text += "; source available on GitHub";
    return clampText(text + ".", 380);
  }

  function readExperience() {
    var store = object(safeGet("arise_placement_tracker_v1", null));
    return list(store.internships)
      .filter(function (item) {
        return item && (oneLine(item.company, 120) || oneLine(item.role, 120));
      })
      .map(function (item) {
        var current =
          item.status === "Current" ||
          (!item.endDate && !!item.startDate && item.status !== "Completed");
        var responsibilities = String(item.responsibilities || "")
          .split(/\r?\n/)
          .map(function (line) {
            return oneLine(line.replace(/^[-•*]\s*/, ""), 220);
          })
          .filter(Boolean)
          .slice(0, 3);
        return {
          company: oneLine(item.company, 120),
          role: oneLine(item.role, 120),
          location: oneLine(item.location, 100),
          workMode: oneLine(item.workMode, 40),
          status: oneLine(item.status, 40),
          current: current,
          startDate: clean(item.startDate, 40),
          endDate: clean(item.endDate, 40),
          dateLabel: dateRange(item.startDate, item.endDate, current),
          responsibilities: responsibilities,
          skills: unique(
            String(item.skills || "")
              .split(/[,;]/)
              .map(function (skill) {
                return oneLine(skill, 60);
              })
              .filter(Boolean)
          ).slice(0, 8)
        };
      })
      .sort(function (a, b) {
        return (
          Number(b.current) - Number(a.current) ||
          (parseDate(b.startDate) || new Date(0)) - (parseDate(a.startDate) || new Date(0))
        );
      });
  }

  function readCertificates(now) {
    var store = object(safeGet("arise_certificates_v1", null));
    var certificates = Array.isArray(store.certificates)
      ? store.certificates
      : list(store.entities);
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return certificates
      .filter(function (certificate) {
        if (!certificate || !oneLine(certificate.title, 160)) return false;
        if (certificate.includeInPortfolio === false) return false;
        if (certificate.verificationStatus === "invalid") return false;
        var expiry = parseDate(certificate.expiryDate);
        return !expiry || expiry.getTime() >= today;
      })
      .map(function (certificate) {
        return {
          title: oneLine(certificate.title, 160),
          issuer: oneLine(certificate.issuer, 120),
          issueDate: clean(certificate.issueDate, 40),
          issueLabel: monthYear(certificate.issueDate),
          credentialUrl: safeUrl(certificate.credentialUrl),
          pinned: certificate.pinned === true,
          verified: certificate.verificationStatus === "verified",
          tags: unique(certificate.tags).slice(0, 6)
        };
      })
      .sort(function (a, b) {
        return (
          Number(b.pinned) - Number(a.pinned) ||
          Number(b.verified) - Number(a.verified) ||
          (parseDate(b.issueDate) || new Date(0)) - (parseDate(a.issueDate) || new Date(0))
        );
      });
  }

  function readEducation() {
    var store = object(safeGet("arise-cgpa-tracker-v1", null));
    var gradePoints = Object.create(null);
    var lowestPassing = null;
    list(store.gradeScale).forEach(function (grade) {
      var name = oneLine(grade && grade.name, 20);
      var point = Number(grade && grade.point);
      if (!name || !isFinite(point)) return;
      gradePoints[name] = point;
      if (point > 0 && (lowestPassing === null || point < lowestPassing)) lowestPassing = point;
    });
    var usePassGrade = !!(store.backlogPassGrade && store.backlogPassGrade.enabled);
    var credits = 0;
    var weighted = 0;
    var semesters = 0;
    list(store.semesters).forEach(function (semester) {
      var semesterCredits = 0;
      list(semester && semester.subjects).forEach(function (subject) {
        if (!subject || subject.status === "not_counted") return;
        var subjectCredits = Number(subject.credits);
        var grade = oneLine(subject.grade, 20);
        if (!isFinite(subjectCredits) || subjectCredits <= 0) return;
        if (!Object.prototype.hasOwnProperty.call(gradePoints, grade)) return;
        var point = gradePoints[grade];
        if (usePassGrade && subject.status === "cleared" && lowestPassing !== null) {
          point = lowestPassing;
        }
        credits += subjectCredits;
        semesterCredits += subjectCredits;
        weighted += subjectCredits * point;
      });
      if (semesterCredits > 0) semesters += 1;
    });
    return {
      credits: Math.round(credits * 100) / 100,
      semesters: semesters,
      cgpa: credits > 0 ? Math.round((weighted / credits) * 100) / 100 : null,
      scale: 10
    };
  }

  function readEvidence() {
    var solved = list(safeGet("dsaQuestions", [])).filter(function (question) {
      return question && question.solved === true;
    });
    var topicCounts = Object.create(null);
    var medium = 0;
    var hard = 0;
    solved.forEach(function (question) {
      var topic = oneLine(question.topic, 80);
      if (topic) topicCounts[topic] = (topicCounts[topic] || 0) + 1;
      if (question.difficulty === "Medium") medium += 1;
      if (question.difficulty === "Hard") hard += 1;
    });
    var topics = Object.keys(topicCounts)
      .sort(function (a, b) {
        return topicCounts[b] - topicCounts[a] || a.localeCompare(b);
      })
      .slice(0, 4);
    var devCompleted = list(safeGet("devTasks", [])).filter(function (task) {
      return task && task.completed === true;
    });
    return {
      dsaSolved: solved.length,
      dsaMedium: medium,
      dsaHard: hard,
      dsaTopics: topics,
      devCompleted: devCompleted.length
    };
  }

  function socialLink(key, value) {
    var text = clean(value, 160);
    if (!text) return "";
    var builders = {
      github: function (name) {
        return "https://github.com/" + encodeURIComponent(name.replace(/^@/, ""));
      },
      linkedin: function (name) {
        return "https://www.linkedin.com/in/" + encodeURIComponent(name.replace(/^@/, ""));
      },
      leetcode: function (name) {
        return "https://leetcode.com/" + encodeURIComponent(name.replace(/^@/, ""));
      },
      codeforces: function (name) {
        return "https://codeforces.com/profile/" + encodeURIComponent(name.replace(/^@/, ""));
      },
      codechef: function (name) {
        return "https://www.codechef.com/users/" + encodeURIComponent(name.replace(/^@/, ""));
      },
      gfg: function (name) {
        return "https://www.geeksforgeeks.org/user/" + encodeURIComponent(name.replace(/^@/, ""));
      },
      hackerrank: function (name) {
        return "https://www.hackerrank.com/profile/" + encodeURIComponent(name.replace(/^@/, ""));
      }
    };
    if (key === "portfolio") return safeUrl(text);
    return builders[key] ? safeUrl(builders[key](text)) : "";
  }

  function readLinks(config) {
    var output = [];
    var website = safeUrl(config.website);
    if (website) output.push({ label: "Portfolio", url: website });
    var store = object(safeGet("arise-social-media-v1", null));
    var values = object(store.values);
    [
      ["github", "GitHub"],
      ["linkedin", "LinkedIn"],
      ["portfolio", "Portfolio"],
      ["leetcode", "LeetCode"],
      ["codeforces", "Codeforces"],
      ["codechef", "CodeChef"],
      ["gfg", "GeeksforGeeks"],
      ["hackerrank", "HackerRank"]
    ].forEach(function (entry) {
      var url = socialLink(entry[0], values[entry[0]]);
      if (!url) return;
      if (
        output.some(function (link) {
          return link.url === url;
        })
      ) {
        return;
      }
      output.push({ label: entry[1], url: url });
    });
    list(store.custom).forEach(function (custom) {
      var url = safeUrl(custom && custom.url);
      if (!url) return;
      if (
        output.some(function (link) {
          return link.url === url;
        })
      ) {
        return;
      }
      output.push({ label: oneLine(custom.name, 40) || "Link", url: url });
    });
    return output.slice(0, 8);
  }

  function buildSummary(config, data) {
    var custom = clean(config.summary, TEXT_LIMITS.summary);
    if (custom) return custom;
    var evidence = [];
    if (data.projects.length) {
      evidence.push(
        data.projects.length + " documented project" + (data.projects.length === 1 ? "" : "s")
      );
    }
    if (data.evidence.dsaSolved) {
      evidence.push(
        data.evidence.dsaSolved + " solved DSA problem" + (data.evidence.dsaSolved === 1 ? "" : "s")
      );
    }
    if (data.experience.length) {
      evidence.push(
        data.experience.length + " internship" + (data.experience.length === 1 ? "" : "s")
      );
    }
    if (data.evidence.devCompleted) {
      evidence.push(
        data.evidence.devCompleted +
          " completed development exercise" +
          (data.evidence.devCompleted === 1 ? "" : "s")
      );
    }
    if (!evidence.length && !data.skills.length) return "";
    var summary = evidence.length
      ? "Hands-on experience across " + joinNatural(evidence) + "."
      : "Hands-on learning documented in Arise.";
    var topSkills = data.skills.slice(0, 4).map(function (skill) {
      return skill.name;
    });
    if (topSkills.length) summary += " Core skills: " + joinNatural(topSkills) + ".";
    return clampText(summary, TEXT_LIMITS.summary);
  }

  function snapshot(options) {
    var opts = object(options);
    var now = asDate(opts.now);
    var config = settings();
    var appSettings = object(safeGet("appSettings", null));
    var combined = readSkillsAndProjects();
    var experience = readExperience();
    var certificates = readCertificates(now);
    var education = readEducation();
    var evidence = readEvidence();
    var data = {
      projects: combined.projects,
      skills: combined.skills,
      learningGoals: combined.learningGoals,
      experience: experience,
      certificates: certificates,
      education: education,
      evidence: evidence
    };
    var name = config.name || oneLine(appSettings.userName, TEXT_LIMITS.name) || "Your Name";
    var summary = buildSummary(config, data);
    var links = readLinks(config);
    var hasData = !!(
      summary ||
      combined.skills.length ||
      combined.projects.length ||
      experience.length ||
      certificates.length ||
      (config.includeEducation &&
        (config.institution ||
          config.degree ||
          config.graduationYear ||
          education.cgpa !== null)) ||
      links.length
    );
    return {
      generatedAt: now.toISOString(),
      settings: config,
      profile: {
        name: name,
        headline: config.headline,
        email: config.email,
        phone: config.phone,
        location: config.location,
        website: safeUrl(config.website),
        institution: config.institution,
        degree: config.degree,
        graduationYear: config.graduationYear
      },
      summary: summary,
      links: links,
      skills: combined.skills,
      learningGoals: combined.learningGoals,
      projects: combined.projects,
      experience: experience,
      certificates: certificates,
      education: education,
      evidence: evidence,
      hasData: hasData
    };
  }

  /* ---------------------------------------------------------- documents -- */

  var DOC_CSS = [
    "*{box-sizing:border-box}",
    "body{margin:0;background:#eef1f5;color:#18212f;font-family:Arial,Helvetica,sans-serif}",
    ".rpg-doc{margin:0 auto;background:#fff;color:#18212f}",
    ".rpg-doc a{color:#174a8b;text-decoration:none}",
    ".rpg-doc-resume{width:210mm;max-width:100%;min-height:297mm;padding:14mm 15mm;font-size:10.5pt;line-height:1.38}",
    ".rpg-doc-resume h1{margin:0;font-size:24pt;line-height:1.1;letter-spacing:-.02em}",
    ".rpg-doc-headline{margin:4px 0 0;font-size:11.5pt;color:#3c4858}",
    ".rpg-doc-contact{display:flex;flex-wrap:wrap;gap:2px 12px;margin-top:7px;font-size:9.2pt;color:#3c4858}",
    ".rpg-doc-section{margin-top:12px;break-inside:avoid}",
    ".rpg-doc-section h2{margin:0 0 5px;padding-bottom:2px;border-bottom:1px solid #b9c2cf;font-size:10.5pt;line-height:1.2;text-transform:uppercase;letter-spacing:.07em}",
    ".rpg-doc-section p{margin:3px 0}",
    ".rpg-doc-skills{display:flex;flex-wrap:wrap;gap:2px 13px;margin:0;padding:0;list-style:none}",
    ".rpg-doc-skills li:before{content:'•';margin-right:4px;color:#174a8b}",
    ".rpg-doc-item{margin:0 0 8px;break-inside:avoid}",
    ".rpg-doc-item-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}",
    ".rpg-doc-item h3{margin:0;font-size:11pt;line-height:1.25}",
    ".rpg-doc-links{flex-shrink:0;font-size:8.8pt;white-space:nowrap}",
    ".rpg-doc-links a+ a:before{content:' · ';color:#6a7482}",
    ".rpg-doc-meta{font-size:9.2pt;color:#4c5868;white-space:nowrap}",
    ".rpg-doc-tech{margin-top:2px;font-size:9pt;color:#4c5868}",
    ".rpg-doc-item p{margin:2px 0}",
    ".rpg-doc-list{margin:3px 0 0;padding-left:17px}",
    ".rpg-doc-list li{margin:1px 0}",
    ".rpg-doc-portfolio{width:min(1040px,100%);padding:38px 42px;font-size:14px;line-height:1.55}",
    ".rpg-doc-portfolio h1{margin:0;font-size:34px;line-height:1.15}",
    ".rpg-doc-portfolio h2{margin:28px 0 10px;padding-bottom:5px;border-bottom:2px solid #dbe2ec;font-size:19px}",
    ".rpg-doc-portfolio h3{margin:0;font-size:17px}",
    ".rpg-doc-portfolio .rpg-doc-headline{font-size:17px}",
    ".rpg-doc-portfolio .rpg-doc-contact{font-size:13px}",
    ".rpg-doc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}",
    ".rpg-doc-card{border:1px solid #d7dee8;border-radius:12px;padding:15px;break-inside:avoid}",
    ".rpg-doc-card p{margin:6px 0}",
    ".rpg-doc-tags{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}",
    ".rpg-doc-tag{border:1px solid #d7dee8;border-radius:999px;padding:2px 8px;font-size:12px;color:#3c4858}",
    ".rpg-doc-footer{margin-top:28px;padding-top:10px;border-top:1px solid #dbe2ec;font-size:12px;color:#5b6675}",
    "@media(max-width:700px){.rpg-doc-resume{min-height:0;padding:22px 19px}.rpg-doc-portfolio{padding:24px 19px}.rpg-doc-grid{grid-template-columns:1fr}.rpg-doc-item-head{display:block}.rpg-doc-links{display:block;margin-top:2px;white-space:normal}.rpg-doc-meta{display:block;white-space:normal}}",
    "@media print{@page{size:A4;margin:0}body{background:#fff}.rpg-doc-resume{width:210mm;min-height:297mm;margin:0;padding:14mm 15mm;box-shadow:none}.rpg-doc-portfolio{width:auto;max-width:none;padding:15mm}.rpg-doc-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}"
  ].join("");

  function contactHtml(model) {
    var settings = model.settings;
    var items = [];
    if (settings.showEmail && model.profile.email) {
      items.push("<span>" + esc(model.profile.email) + "</span>");
    }
    if (settings.showPhone && model.profile.phone) {
      items.push("<span>" + esc(model.profile.phone) + "</span>");
    }
    if (settings.showLocation && model.profile.location) {
      items.push("<span>" + esc(model.profile.location) + "</span>");
    }
    if (settings.showLinks) {
      if (model.profile.website) {
        items.push(
          '<a href="' +
            esc(model.profile.website) +
            '" target="_blank" rel="noopener noreferrer">' +
            esc(displayUrl(model.profile.website)) +
            "</a>"
        );
      }
      model.links.forEach(function (link) {
        if (link.url === model.profile.website) return;
        items.push(
          '<a href="' +
            esc(link.url) +
            '" target="_blank" rel="noopener noreferrer">' +
            esc(link.label) +
            "</a>"
        );
      });
    }
    return items.slice(0, 7).join("");
  }

  function projectLinksHtml(project) {
    var links = [];
    if (project.github) {
      links.push(
        '<a href="' + esc(project.github) + '" target="_blank" rel="noopener noreferrer">GitHub</a>'
      );
    }
    if (project.demo) {
      links.push(
        '<a href="' +
          esc(project.demo) +
          '" target="_blank" rel="noopener noreferrer">Live demo</a>'
      );
    }
    return links.join("");
  }

  function resumeBody(model) {
    var html = '<article class="rpg-doc rpg-doc-resume" aria-label="Resume">';
    html +=
      "<header><h1>" +
      esc(model.profile.name) +
      "</h1>" +
      (model.profile.headline
        ? '<p class="rpg-doc-headline">' + esc(model.profile.headline) + "</p>"
        : "") +
      '<div class="rpg-doc-contact">' +
      contactHtml(model) +
      "</div></header>";
    if (model.summary) {
      html +=
        '<section class="rpg-doc-section"><h2>Profile</h2><p>' +
        esc(model.summary) +
        "</p></section>";
    }
    if (model.skills.length) {
      html +=
        '<section class="rpg-doc-section"><h2>Skills</h2><ul class="rpg-doc-skills">' +
        model.skills
          .slice(0, MAX_RESUME_SKILLS)
          .map(function (skill) {
            return "<li>" + esc(skill.name) + "</li>";
          })
          .join("") +
        "</ul></section>";
    }
    if (model.projects.length) {
      html += '<section class="rpg-doc-section"><h2>Projects</h2>';
      model.projects.slice(0, MAX_RESUME_PROJECTS).forEach(function (project) {
        html +=
          '<div class="rpg-doc-item"><div class="rpg-doc-item-head"><h3>' +
          esc(project.title) +
          '</h3><span class="rpg-doc-links">' +
          projectLinksHtml(project) +
          "</span></div><p>" +
          esc(project.bullet) +
          "</p>" +
          (project.tech.length
            ? '<div class="rpg-doc-tech">' + esc(project.tech.join(" · ")) + "</div>"
            : "") +
          "</div>";
      });
      html += "</section>";
    }
    if (model.settings.includeExperience && model.experience.length) {
      html += '<section class="rpg-doc-section"><h2>Experience</h2>';
      model.experience.slice(0, MAX_RESUME_EXPERIENCE).forEach(function (role) {
        html +=
          '<div class="rpg-doc-item"><div class="rpg-doc-item-head"><h3>' +
          esc(role.role || "Intern") +
          (role.company ? " · " + esc(role.company) : "") +
          '</h3><span class="rpg-doc-meta">' +
          esc(role.dateLabel) +
          "</span></div>" +
          (role.location || role.workMode
            ? '<div class="rpg-doc-tech">' +
              esc([role.location, role.workMode].filter(Boolean).join(" · ")) +
              "</div>"
            : "") +
          (role.responsibilities.length
            ? '<ul class="rpg-doc-list">' +
              role.responsibilities
                .map(function (line) {
                  return "<li>" + esc(line) + "</li>";
                })
                .join("") +
              "</ul>"
            : "") +
          "</div>";
      });
      html += "</section>";
    }
    if (model.settings.includeEducation) {
      var education = model.education;
      var educationLines = [];
      if (model.profile.degree || model.profile.institution) {
        educationLines.push(
          [model.profile.degree, model.profile.institution].filter(Boolean).join(" · ")
        );
      }
      if (model.profile.graduationYear) {
        educationLines.push("Graduation: " + model.profile.graduationYear);
      }
      if (education.cgpa !== null) {
        educationLines.push(
          "CGPA: " +
            education.cgpa.toFixed(2).replace(/\.00$/, "") +
            " / " +
            education.scale +
            (education.semesters
              ? " across " +
                education.semesters +
                " semester" +
                (education.semesters === 1 ? "" : "s")
              : "")
        );
      }
      if (educationLines.length) {
        html +=
          '<section class="rpg-doc-section"><h2>Education</h2>' +
          educationLines
            .map(function (line) {
              return "<p>" + esc(line) + "</p>";
            })
            .join("") +
          "</section>";
      }
    }
    if (model.settings.includeCertifications && model.certificates.length) {
      html += '<section class="rpg-doc-section"><h2>Certifications</h2>';
      model.certificates.slice(0, MAX_RESUME_CERTIFICATES).forEach(function (certificate) {
        html +=
          '<div class="rpg-doc-item"><div class="rpg-doc-item-head"><h3>' +
          esc(certificate.title) +
          '</h3><span class="rpg-doc-meta">' +
          esc(certificate.issueLabel) +
          "</span></div>" +
          (certificate.issuer || certificate.credentialUrl
            ? "<p>" +
              esc(certificate.issuer) +
              (certificate.credentialUrl
                ? (certificate.issuer ? " · " : "") +
                  '<a href="' +
                  esc(certificate.credentialUrl) +
                  '" target="_blank" rel="noopener noreferrer">Credential</a>'
                : "") +
              "</p>"
            : "") +
          "</div>";
      });
      html += "</section>";
    }
    if (model.evidence.dsaSolved || model.evidence.devCompleted) {
      var highlights = [];
      if (model.evidence.dsaSolved) {
        var dsa = model.evidence.dsaSolved + " DSA problems solved";
        var levels = [];
        if (model.evidence.dsaMedium) levels.push(model.evidence.dsaMedium + " medium");
        if (model.evidence.dsaHard) levels.push(model.evidence.dsaHard + " hard");
        if (levels.length) dsa += " (" + levels.join(", ") + ")";
        if (model.evidence.dsaTopics.length) {
          dsa += "; strongest coverage in " + joinNatural(model.evidence.dsaTopics.slice(0, 3));
        }
        highlights.push(dsa);
      }
      if (model.evidence.devCompleted) {
        highlights.push(
          model.evidence.devCompleted +
            " development exercise" +
            (model.evidence.devCompleted === 1 ? "" : "s") +
            " completed"
        );
      }
      html +=
        '<section class="rpg-doc-section"><h2>Additional</h2><ul class="rpg-doc-list">' +
        highlights
          .map(function (line) {
            return "<li>" + esc(line) + "</li>";
          })
          .join("") +
        "</ul></section>";
    }
    return html + "</article>";
  }

  function portfolioBody(model) {
    if (!model.settings.includePortfolio) return "";
    var html = '<article class="rpg-doc rpg-doc-portfolio" aria-label="Read-only portfolio">';
    html +=
      "<header><h1>" +
      esc(model.profile.name) +
      "</h1>" +
      (model.profile.headline
        ? '<p class="rpg-doc-headline">' + esc(model.profile.headline) + "</p>"
        : "") +
      '<div class="rpg-doc-contact">' +
      contactHtml(model) +
      "</div></header>";
    if (model.summary) html += "<h2>About</h2><p>" + esc(model.summary) + "</p>";
    if (model.skills.length) {
      html +=
        '<h2>Skills</h2><div class="rpg-doc-tags">' +
        model.skills
          .slice(0, MAX_PORTFOLIO_SKILLS)
          .map(function (skill) {
            return '<span class="rpg-doc-tag">' + esc(skill.name) + "</span>";
          })
          .join("") +
        "</div>";
    }
    if (model.projects.length) {
      html +=
        '<h2>Projects</h2><div class="rpg-doc-grid">' +
        model.projects
          .slice(0, MAX_PORTFOLIO_PROJECTS)
          .map(function (project) {
            return (
              '<section class="rpg-doc-card"><div class="rpg-doc-item-head"><h3>' +
              esc(project.title) +
              '</h3><span class="rpg-doc-links">' +
              projectLinksHtml(project) +
              "</span></div>" +
              (project.description ? "<p>" + esc(project.description) + "</p>" : "") +
              "<p>" +
              esc(project.bullet) +
              "</p>" +
              (project.tech.length
                ? '<div class="rpg-doc-tags">' +
                  project.tech
                    .map(function (tech) {
                      return '<span class="rpg-doc-tag">' + esc(tech) + "</span>";
                    })
                    .join("") +
                  "</div>"
                : "") +
              "</section>"
            );
          })
          .join("") +
        "</div>";
    }
    if (model.settings.includeExperience && model.experience.length) {
      html += "<h2>Experience</h2>";
      model.experience.slice(0, MAX_PORTFOLIO_EXPERIENCE).forEach(function (role) {
        html +=
          '<section class="rpg-doc-card"><div class="rpg-doc-item-head"><h3>' +
          esc(role.role || "Intern") +
          (role.company ? " · " + esc(role.company) : "") +
          '</h3><span class="rpg-doc-meta">' +
          esc(role.dateLabel) +
          "</span></div>" +
          (role.responsibilities.length
            ? '<ul class="rpg-doc-list">' +
              role.responsibilities
                .map(function (line) {
                  return "<li>" + esc(line) + "</li>";
                })
                .join("") +
              "</ul>"
            : "") +
          "</section>";
      });
    }
    if (model.settings.includeCertifications && model.certificates.length) {
      html +=
        '<h2>Certifications</h2><div class="rpg-doc-grid">' +
        model.certificates
          .slice(0, MAX_PORTFOLIO_CERTIFICATES)
          .map(function (certificate) {
            return (
              '<section class="rpg-doc-card"><h3>' +
              esc(certificate.title) +
              "</h3><p>" +
              esc([certificate.issuer, certificate.issueLabel].filter(Boolean).join(" · ")) +
              "</p>" +
              (certificate.credentialUrl
                ? '<a href="' +
                  esc(certificate.credentialUrl) +
                  '" target="_blank" rel="noopener noreferrer">View credential</a>'
                : "") +
              "</section>"
            );
          })
          .join("") +
        "</div>";
    }
    if (model.settings.includeEducation) {
      var education = model.education;
      var educationLines = [];
      if (model.profile.degree || model.profile.institution) {
        educationLines.push(
          [model.profile.degree, model.profile.institution].filter(Boolean).join(" · ")
        );
      }
      if (model.profile.graduationYear) {
        educationLines.push("Graduation: " + model.profile.graduationYear);
      }
      if (education.cgpa !== null) {
        educationLines.push(
          "CGPA: " + education.cgpa.toFixed(2).replace(/\.00$/, "") + " / " + education.scale
        );
      }
      if (educationLines.length) {
        html +=
          "<h2>Education</h2>" +
          educationLines
            .map(function (line) {
              return "<p>" + esc(line) + "</p>";
            })
            .join("");
      }
    }
    if (model.learningGoals.length) {
      html +=
        '<h2>Currently exploring</h2><div class="rpg-doc-tags">' +
        model.learningGoals
          .map(function (goal) {
            return '<span class="rpg-doc-tag">' + esc(goal) + "</span>";
          })
          .join("") +
        "</div>";
    }
    html +=
      '<footer class="rpg-doc-footer">Read-only portfolio generated from Arise on ' +
      esc(new Date(model.generatedAt).toLocaleDateString()) +
      ". No private notes, expenses or application records are included.</footer></article>";
    return html;
  }

  function standaloneDocument(title, body, portfolio) {
    return (
      '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      (portfolio
        ? "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; script-src 'none'; base-uri 'none'; form-action 'none'\">"
        : "") +
      "<title>" +
      esc(title) +
      "</title><style>" +
      DOC_CSS +
      "</style></head><body>" +
      body +
      "</body></html>"
    );
  }

  function resumeDocument(options) {
    var model = options && options.profile ? options : snapshot(options);
    return standaloneDocument(model.profile.name + " — Resume", resumeBody(model), false);
  }

  function portfolioHtml(options) {
    var model = options && options.profile ? options : snapshot(options);
    return portfolioBody(model);
  }

  function portfolioDocument(options) {
    var model = options && options.profile ? options : snapshot(options);
    var body = portfolioBody(model);
    if (!body) return "";
    return standaloneDocument(model.profile.name + " — Portfolio", body, true);
  }

  function resumeText(options) {
    var model = options && options.profile ? options : snapshot(options);
    var lines = [model.profile.name];
    if (model.profile.headline) lines.push(model.profile.headline);
    var contact = [];
    if (model.settings.showEmail && model.profile.email) contact.push(model.profile.email);
    if (model.settings.showPhone && model.profile.phone) contact.push(model.profile.phone);
    if (model.settings.showLocation && model.profile.location) contact.push(model.profile.location);
    if (model.settings.showLinks) {
      if (model.profile.website) contact.push(model.profile.website);
      model.links.forEach(function (link) {
        if (link.url !== model.profile.website) contact.push(link.label + ": " + link.url);
      });
    }
    if (contact.length) lines.push(contact.join(" | "));
    if (model.summary) lines.push("", "PROFILE", model.summary);
    if (model.skills.length) {
      lines.push(
        "",
        "SKILLS",
        model.skills
          .slice(0, MAX_RESUME_SKILLS)
          .map(function (skill) {
            return skill.name;
          })
          .join(", ")
      );
    }
    if (model.projects.length) {
      lines.push("", "PROJECTS");
      model.projects.slice(0, MAX_RESUME_PROJECTS).forEach(function (project) {
        lines.push(
          "- " +
            project.title +
            ": " +
            project.bullet +
            (project.tech.length ? " [" + project.tech.join(", ") + "]" : "")
        );
      });
    }
    if (model.settings.includeExperience && model.experience.length) {
      lines.push("", "EXPERIENCE");
      model.experience.slice(0, MAX_RESUME_EXPERIENCE).forEach(function (role) {
        lines.push(
          "- " +
            [role.role, role.company].filter(Boolean).join(" · ") +
            (role.dateLabel ? " (" + role.dateLabel + ")" : "")
        );
        role.responsibilities.forEach(function (line) {
          lines.push("  • " + line);
        });
      });
    }
    if (model.settings.includeEducation) {
      var education = [];
      if (model.profile.degree || model.profile.institution) {
        education.push(
          [model.profile.degree, model.profile.institution].filter(Boolean).join(" · ")
        );
      }
      if (model.profile.graduationYear) {
        education.push("Graduation: " + model.profile.graduationYear);
      }
      if (model.education.cgpa !== null) {
        education.push(
          "CGPA: " +
            model.education.cgpa.toFixed(2).replace(/\.00$/, "") +
            " / " +
            model.education.scale
        );
      }
      if (education.length) lines.push("", "EDUCATION", education.join("\n"));
    }
    if (model.settings.includeCertifications && model.certificates.length) {
      lines.push("", "CERTIFICATIONS");
      model.certificates.slice(0, MAX_RESUME_CERTIFICATES).forEach(function (certificate) {
        lines.push(
          "- " +
            [certificate.title, certificate.issuer, certificate.issueLabel]
              .filter(Boolean)
              .join(" · ")
        );
      });
    }
    return lines.join("\n");
  }

  /* ------------------------------------------------------- export/share -- */

  function slug(value) {
    return (
      oneLine(value, 60)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "arise-student"
    );
  }

  function downloadText(filename, text, type) {
    if (typeof Blob === "undefined" || !window.URL || !window.URL.createObjectURL) {
      return { ok: false, error: "This browser cannot create a downloadable file." };
    }
    var url;
    try {
      var blob = new Blob([text], { type: type || "text/plain;charset=utf-8" });
      url = window.URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(function () {
        try {
          window.URL.revokeObjectURL(url);
        } catch {}
      }, 1000);
      return { ok: true, filename: filename };
    } catch {
      if (url) {
        try {
          window.URL.revokeObjectURL(url);
        } catch {}
      }
      return { ok: false, error: "Could not create the download." };
    }
  }

  function downloadPortfolio(options) {
    var model = options && options.profile ? options : snapshot(options);
    if (!model.settings.includePortfolio) {
      return {
        ok: false,
        error: "Turn on the read-only portfolio before downloading it."
      };
    }
    var html = portfolioDocument(model);
    if (!html) return { ok: false, error: "The portfolio is not available." };
    var result = downloadText(
      slug(model.profile.name) + "-portfolio.html",
      html,
      "text/html;charset=utf-8"
    );
    if (result.ok) result.bytes = html.length;
    return result;
  }

  function printResume(options) {
    var model = options && options.profile ? options : snapshot(options);
    if (!model.hasData) {
      return { ok: false, error: "Add a project, skill or education detail before printing." };
    }
    if (!document.body) return { ok: false, error: "The page is not ready to print." };
    var frame;
    try {
      frame = document.createElement("iframe");
      frame.setAttribute("aria-hidden", "true");
      frame.setAttribute("title", "Printable resume");
      frame.style.cssText =
        "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
      var printed = false;
      var removed = false;
      function cleanup() {
        if (removed) return;
        removed = true;
        if (frame && frame.parentNode) frame.parentNode.removeChild(frame);
      }
      function printFrame() {
        if (printed) return;
        printed = true;
        try {
          frame.contentWindow.focus();
          frame.contentWindow.print();
        } catch {}
      }
      frame.addEventListener("load", function () {
        setTimeout(printFrame, 40);
      });
      frame.srcdoc = resumeDocument(model);
      document.body.appendChild(frame);
      setTimeout(printFrame, 1200);
      setTimeout(cleanup, 60000);
      return { ok: true };
    } catch {
      if (frame && frame.parentNode) frame.parentNode.removeChild(frame);
      return { ok: false, error: "Could not prepare the print view." };
    }
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return Promise.resolve()
        .then(function () {
          return navigator.clipboard.writeText(text);
        })
        .then(function () {
          return true;
        })
        .catch(function () {
          return false;
        });
    }
    return Promise.resolve(false);
  }

  function fallbackCopy(text) {
    try {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.cssText = "position:fixed;left:-9999px;top:0";
      document.body.appendChild(area);
      area.select();
      var copied = typeof document.execCommand === "function" && document.execCommand("copy");
      document.body.removeChild(area);
      return !!copied;
    } catch {
      return false;
    }
  }

  function share(options) {
    var model = options && options.profile ? options : snapshot(options);
    if (!model.hasData) {
      return Promise.resolve({
        ok: false,
        error: "Add a project, skill or education detail before sharing."
      });
    }
    var text = resumeText(model);
    var publicUrl = safeUrl(model.settings.website);
    var shareData = {
      title: model.profile.name + " — Resume",
      text: text
    };
    if (publicUrl) shareData.url = publicUrl;
    if (navigator.share) {
      return Promise.resolve()
        .then(function () {
          return navigator.share(shareData);
        })
        .then(function () {
          return { ok: true, method: "share" };
        })
        .catch(function (error) {
          if (error && error.name === "AbortError") {
            return { ok: false, error: "Share cancelled.", cancelled: true };
          }
          return copyText(text).then(function (copied) {
            if (copied) return { ok: true, method: "clipboard" };
            return fallbackCopy(text)
              ? { ok: true, method: "clipboard" }
              : { ok: false, error: "Could not open sharing or copy the resume." };
          });
        });
    }
    return copyText(text).then(function (copied) {
      if (copied) return { ok: true, method: "clipboard" };
      return fallbackCopy(text)
        ? { ok: true, method: "clipboard" }
        : { ok: false, error: "Could not copy the resume for sharing." };
    });
  }

  /* ------------------------------------------------------------- UI -- */

  var host = null;
  var view = "resume";
  var statusMessage = "";

  function sourceCounts(model) {
    return [
      ["Projects", model.projects.length],
      ["Skills", model.skills.length],
      ["Internships", model.experience.length],
      ["Certificates", model.certificates.length],
      [
        "Education",
        model.education.cgpa !== null || model.profile.institution || model.profile.degree
          ? "included"
          : "not set"
      ]
    ];
  }

  function settingsForm(model) {
    var s = model.settings;
    function field(label, name, value, type, max) {
      return (
        "<label>" +
        esc(label) +
        '<input type="' +
        (type || "text") +
        '" name="' +
        name +
        '" value="' +
        esc(value) +
        '" maxlength="' +
        max +
        '">' +
        "</label>"
      );
    }
    function check(label, name, checked) {
      return (
        '<label class="rpg-check"><input type="checkbox" name="' +
        name +
        '"' +
        (checked ? " checked" : "") +
        "> " +
        esc(label) +
        "</label>"
      );
    }
    return (
      '<form id="rpg-settings" class="rpg-form">' +
      '<div class="rpg-form-grid">' +
      field("Display name", "name", s.name, "text", TEXT_LIMITS.name) +
      field("Headline", "headline", s.headline, "text", TEXT_LIMITS.headline) +
      field("Email", "email", s.email, "email", TEXT_LIMITS.email) +
      field("Phone", "phone", s.phone, "tel", TEXT_LIMITS.phone) +
      field("Location", "location", s.location, "text", TEXT_LIMITS.location) +
      field("Public website / portfolio link", "website", s.website, "url", TEXT_LIMITS.website) +
      field("Institution", "institution", s.institution, "text", TEXT_LIMITS.institution) +
      field("Degree / program", "degree", s.degree, "text", TEXT_LIMITS.degree) +
      field(
        "Graduation year",
        "graduationYear",
        s.graduationYear,
        "text",
        TEXT_LIMITS.graduationYear
      ) +
      "</div>" +
      '<label class="rpg-summary-label">Professional summary<textarea name="summary" rows="4" maxlength="' +
      TEXT_LIMITS.summary +
      '" placeholder="Leave blank to generate a summary from your real Arise data">' +
      esc(s.summary) +
      '</textarea><span class="rpg-field-hint">Leave blank to use the generated summary. Nothing is invented when your workspace has no data.</span></label>' +
      '<fieldset class="rpg-fieldset"><legend>Included sections</legend>' +
      check("Education", "includeEducation", s.includeEducation) +
      check("Experience", "includeExperience", s.includeExperience) +
      check("Certifications", "includeCertifications", s.includeCertifications) +
      check("Read-only portfolio", "includePortfolio", s.includePortfolio) +
      "</fieldset>" +
      '<fieldset class="rpg-fieldset"><legend>Contact visibility</legend>' +
      check("Email", "showEmail", s.showEmail) +
      check("Phone", "showPhone", s.showPhone) +
      check("Location", "showLocation", s.showLocation) +
      check("Links", "showLinks", s.showLinks) +
      "</fieldset>" +
      '<div class="rpg-form-actions"><button type="submit" class="rpg-btn rpg-btn-primary">Save details</button>' +
      '<button type="button" class="rpg-btn" data-rpg-action="reset-summary">Reset summary to generated</button></div>' +
      '<p class="rpg-field-hint">Saved in your private Arise store. Resume and portfolio exports are generated on demand; no public link is created.</p>' +
      "</form>"
    );
  }

  function emptyState() {
    return (
      '<div class="rpg-empty"><h2>Your resume needs real evidence first</h2>' +
      "<p>Add a project, completed or current skill, education detail, internship or certificate in Arise. The generator will compose them here without inventing anything.</p>" +
      '<div class="rpg-empty-actions">' +
      '<button type="button" class="rpg-btn rpg-btn-primary" data-rpg-route="Projects">Open Projects</button>' +
      '<button type="button" class="rpg-btn" data-rpg-route="Attendance &amp; Skills">Open Skills</button>' +
      '<button type="button" class="rpg-btn" data-rpg-route="Certificates">Open Certificates</button>' +
      "</div></div>"
    );
  }

  function panelHtml(model) {
    var portfolioOn = model.settings.includePortfolio;
    if (view === "portfolio" && !portfolioOn) view = "resume";
    var tabs =
      '<div class="rpg-tabs" role="tablist" aria-label="Document preview">' +
      '<button type="button" role="tab" id="rpg-tab-resume" aria-controls="rpg-preview-panel" aria-selected="' +
      (view === "resume") +
      '" tabindex="' +
      (view === "resume" ? "0" : "-1") +
      '" data-rpg-view="resume">One-page resume</button>' +
      '<button type="button" role="tab" id="rpg-tab-portfolio" aria-controls="rpg-preview-panel" aria-selected="' +
      (view === "portfolio") +
      '" tabindex="' +
      (view === "portfolio" ? "0" : "-1") +
      '" data-rpg-view="portfolio"' +
      (portfolioOn ? "" : ' disabled title="Turn on Read-only portfolio in Included sections"') +
      ">Read-only portfolio" +
      (portfolioOn ? "" : ' <span class="rpg-tab-note">off</span>') +
      "</button></div>";
    var actions =
      '<div class="rpg-actions">' +
      '<button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="print"' +
      (model.hasData ? "" : " disabled") +
      ">Print / Save PDF</button>" +
      '<button type="button" class="rpg-btn" data-rpg-action="copy"' +
      (model.hasData ? "" : " disabled") +
      ">Copy resume text</button>" +
      '<button type="button" class="rpg-btn" data-rpg-action="download"' +
      (portfolioOn && model.hasData ? "" : " disabled") +
      ">Download portfolio</button>" +
      '<button type="button" class="rpg-btn" data-rpg-action="share"' +
      (model.hasData ? "" : " disabled") +
      ">Share</button></div>";
    var preview = view === "portfolio" && portfolioOn ? portfolioBody(model) : resumeBody(model);
    return (
      '<div class="rpg-shell">' +
      '<div class="rpg-intro"><div><p class="rpg-kicker">Built from your Arise records</p>' +
      '<h2 class="rpg-title">A resume that can prove every line.</h2>' +
      '<p class="rpg-sub">Projects, skills, education, internships and certificates are read from their existing trackers. Edit the source tracker to change the evidence; edit the details here to change how it is presented.</p></div>' +
      '<span class="rpg-evidence-badge">' +
      (model.hasData ? "Real data only" : "Waiting for data") +
      "</span></div>" +
      '<div class="rpg-toolbar">' +
      tabs +
      actions +
      "</div>" +
      '<div class="rpg-layout">' +
      '<section class="rpg-preview" id="rpg-preview-panel" role="tabpanel" aria-labelledby="rpg-tab-' +
      view +
      '" tabindex="0">' +
      (model.hasData ? preview : emptyState()) +
      "</section>" +
      '<aside class="rpg-side" aria-label="Resume customization">' +
      '<section class="rpg-card"><div class="rpg-card-head"><h3>Your details</h3>' +
      '<button type="button" class="rpg-btn rpg-btn-small" data-rpg-action="refresh">Refresh data</button></div>' +
      settingsForm(model) +
      "</section>" +
      '<section class="rpg-card"><h3>Data sources</h3><dl class="rpg-sources">' +
      sourceCounts(model)
        .map(function (entry) {
          return "<div><dt>" + esc(entry[0]) + "</dt><dd>" + esc(entry[1]) + "</dd></div>";
        })
        .join("") +
      "</dl>" +
      '<p class="rpg-field-hint">Resume: up to ' +
      MAX_RESUME_PROJECTS +
      " strongest projects, " +
      MAX_RESUME_SKILLS +
      " skills, " +
      MAX_RESUME_EXPERIENCE +
      " roles and " +
      MAX_RESUME_CERTIFICATES +
      " certificates. Portfolio: up to " +
      MAX_PORTFOLIO_PROJECTS +
      " projects and " +
      MAX_PORTFOLIO_SKILLS +
      " skills. Private notes, expenses, job applications and contact details are never added automatically.</p>" +
      "</section></aside></div>" +
      '<p class="rpg-status" role="status" aria-live="polite">' +
      esc(statusMessage) +
      "</p></div>"
    );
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
      host.addEventListener("submit", onSubmit);
      host.addEventListener("keydown", onKeydown);
    }
    return host;
  }

  function render() {
    var target = ensureHost();
    if (!target) return null;
    var model = snapshot();
    target.innerHTML = panelHtml(model);
    return model;
  }

  function updatePreview(model) {
    if (!host) return;
    var current = model || snapshot();
    var panel = host.querySelector("#rpg-preview-panel");
    if (panel) {
      panel.setAttribute("aria-labelledby", "rpg-tab-" + view);
      panel.innerHTML = !current.hasData
        ? emptyState()
        : view === "portfolio" && current.settings.includePortfolio
          ? portfolioBody(current)
          : resumeBody(current);
    }
    ["resume", "portfolio"].forEach(function (name) {
      var tab = host.querySelector('[data-rpg-view="' + name + '"]');
      if (!tab) return;
      var selected = view === name;
      tab.setAttribute("aria-selected", String(selected));
      tab.setAttribute("tabindex", selected ? "0" : "-1");
    });
  }

  function setStatus(message) {
    statusMessage = message || "";
    if (!host) return;
    var status = host.querySelector(".rpg-status");
    if (status) status.textContent = statusMessage;
  }

  var launcher = null;
  var launcherHtmlCache = "";
  var launcherStatus = "";
  var overlay = null;
  var lastFocused = null;
  var scrollLock = null;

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

  function sourceSummary(model) {
    var parts = [];
    if (model.projects.length) {
      parts.push(model.projects.length + " project" + (model.projects.length === 1 ? "" : "s"));
    }
    if (model.skills.length) {
      parts.push(model.skills.length + " skill" + (model.skills.length === 1 ? "" : "s"));
    }
    if (model.experience.length) {
      parts.push(
        model.experience.length + " internship" + (model.experience.length === 1 ? "" : "s")
      );
    }
    if (model.certificates.length) {
      parts.push(
        model.certificates.length + " certificate" + (model.certificates.length === 1 ? "" : "s")
      );
    }
    if (model.education.cgpa !== null) {
      parts.push("CGPA " + model.education.cgpa.toFixed(2).replace(/\.00$/, ""));
    }
    return parts.length ? parts.join(" · ") : "Add a project, skill or education detail to begin";
  }

  function launcherHtml(model) {
    return (
      '<div class="rpg-launcher-head"><div>' +
      '<p class="rpg-kicker">Resume &amp; Portfolio</p>' +
      '<h2 class="rpg-launcher-title" id="rpg-launcher-title">A resume that can prove every line.</h2>' +
      '<p class="rpg-launcher-sub">Built from your saved projects, skills, education, internships, certificates and links. Print or save a one-page PDF, then share it or export a read-only portfolio.</p>' +
      "</div>" +
      '<span class="rpg-evidence-badge">' +
      (model.hasData ? "Real data only" : "Waiting for data") +
      "</span></div>" +
      '<div class="rpg-launcher-stats"><span>' +
      esc(sourceSummary(model)) +
      "</span></div>" +
      '<div class="rpg-launcher-actions">' +
      '<button type="button" class="rpg-btn rpg-btn-primary" data-rpg-open>Open resume builder</button>' +
      '<button type="button" class="rpg-btn" data-rpg-quick-print' +
      (model.hasData ? "" : " disabled") +
      ">Print / Save PDF</button>" +
      '<button type="button" class="rpg-btn" data-rpg-quick-share' +
      (model.hasData ? "" : " disabled") +
      ">Share</button>" +
      "</div>" +
      '<p class="rpg-status" role="status" aria-live="polite">' +
      esc(launcherStatus) +
      "</p>"
    );
  }

  function renderLauncher() {
    if (!launcher || !launcher.isConnected) return;
    var html = launcherHtml(snapshot());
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
      launcher.id = "rpg-launcher";
      launcher.className = "glass-card rounded-2xl p-5 rpg-launcher-card";
      launcher.setAttribute("aria-labelledby", "rpg-launcher-title");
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

  function setLauncherStatus(message) {
    launcherStatus = message || "";
    if (!launcher) return;
    var status = launcher.querySelector(".rpg-status");
    if (status) status.textContent = launcherStatus;
  }

  function onLauncherClick(event) {
    var target = event.target;
    if (target.closest && target.closest("[data-rpg-open]")) {
      openBuilder();
      return;
    }
    if (target.closest && target.closest("[data-rpg-quick-print]")) {
      var printed = printResume();
      setLauncherStatus(
        printed.ok
          ? "Print view opened. Choose Save as PDF in the browser dialog to keep a PDF."
          : printed.error
      );
      return;
    }
    if (target.closest && target.closest("[data-rpg-quick-share]")) {
      setLauncherStatus("Opening sharing options…");
      share().then(function (result) {
        setLauncherStatus(
          result.ok
            ? result.method === "share"
              ? "Shared with the selected app."
              : "Resume text copied. Paste it anywhere to share."
            : result.error
        );
      });
    }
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

  function openBuilder() {
    if (overlay && overlay.isConnected) {
      var existingClose = overlay.querySelector("[data-rpg-close]");
      if (existingClose) existingClose.focus();
      return true;
    }
    lastFocused = document.activeElement;
    overlay = document.createElement("div");
    overlay.className = "rpg-overlay";
    overlay.setAttribute("data-rpg-overlay", "");
    overlay.innerHTML =
      '<div class="rpg-dialog" role="dialog" aria-modal="true" aria-labelledby="rpg-dialog-title">' +
      '<div class="rpg-dialog-bar"><div><p class="rpg-kicker">Resume &amp; Portfolio</p>' +
      '<h2 id="rpg-dialog-title">Build from your Arise evidence</h2></div>' +
      '<button type="button" class="rpg-btn" data-rpg-close>Close</button></div>' +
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
    var close = overlay.querySelector("[data-rpg-close]");
    if (close) close.focus();
    return true;
  }

  function closeBuilder() {
    if (!overlay) return false;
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
    return true;
  }

  function onOverlayClick(event) {
    var target = event.target;
    if (target === overlay) {
      closeBuilder();
      return;
    }
    if (target.closest && target.closest("[data-rpg-close]")) closeBuilder();
  }

  function onDocumentKeydown(event) {
    if (!overlay || !overlay.isConnected) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeBuilder();
    }
  }

  function onOverlayKeydown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeBuilder();
      return;
    }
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

  function goToRoute(label) {
    closeBuilder();
    var buttons = Array.prototype.slice.call(document.querySelectorAll("aside button"));
    var button = buttons.find(function (candidate) {
      return candidate.textContent.trim() === label;
    });
    if (button) button.click();
  }

  function onClick(event) {
    var target = event.target;
    var viewButton = target.closest ? target.closest("[data-rpg-view]") : null;
    if (viewButton && !viewButton.disabled) {
      view = viewButton.getAttribute("data-rpg-view") === "portfolio" ? "portfolio" : "resume";
      updatePreview();
      return;
    }
    var route = target.closest ? target.closest("[data-rpg-route]") : null;
    if (route) {
      goToRoute(route.getAttribute("data-rpg-route"));
      return;
    }
    var control = target.closest ? target.closest("[data-rpg-action]") : null;
    if (!control) return;
    var action = control.getAttribute("data-rpg-action");
    if (action === "refresh") {
      render();
      setStatus("Refreshed from your Arise records.");
      return;
    }
    if (action === "reset-summary") {
      var reset = saveSettings({ summary: "" });
      statusMessage = reset.ok ? "Generated summary restored." : reset.error;
      render();
      return;
    }
    if (action === "print") {
      var printed = printResume();
      setStatus(
        printed.ok
          ? "Print view opened. Choose Save as PDF in the browser dialog to keep a PDF."
          : printed.error
      );
      return;
    }
    if (action === "copy") {
      copyText(resumeText()).then(function (copied) {
        if (copied) {
          setStatus("Resume text copied.");
          return;
        }
        setStatus(
          fallbackCopy(resumeText()) ? "Resume text copied." : "Could not copy the resume text."
        );
      });
      return;
    }
    if (action === "download") {
      var downloaded = downloadPortfolio();
      setStatus(
        downloaded.ok
          ? "Downloaded " +
              downloaded.filename +
              ". Send that read-only file or host it anywhere you like."
          : downloaded.error
      );
      return;
    }
    if (action === "share") {
      setStatus("Opening sharing options…");
      share().then(function (result) {
        setStatus(
          result.ok
            ? result.method === "share"
              ? "Shared with the selected app."
              : "Resume text copied. Paste it anywhere to share."
            : result.error
        );
      });
    }
  }

  function onSubmit(event) {
    if (!event.target || event.target.id !== "rpg-settings") return;
    event.preventDefault();
    var data = new FormData(event.target);
    var patch = {};
    Object.keys(TEXT_LIMITS).forEach(function (key) {
      patch[key] = data.get(key);
    });
    [
      "includePortfolio",
      "showEmail",
      "showPhone",
      "showLocation",
      "showLinks",
      "includeEducation",
      "includeExperience",
      "includeCertifications"
    ].forEach(function (key) {
      patch[key] = data.get(key) === "on";
    });
    var saved = saveSettings(patch);
    if (!saved.ok) {
      setStatus(saved.error);
      return;
    }
    if (!saved.settings.includePortfolio && view === "portfolio") view = "resume";
    statusMessage = "Resume details saved.";
    render();
  }

  function onKeydown(event) {
    var tab = event.target.closest ? event.target.closest('[role="tab"]') : null;
    if (!tab || !host) return;
    var key = event.key;
    if (["ArrowLeft", "ArrowRight", "Home", "End"].indexOf(key) === -1) return;
    event.preventDefault();
    var tabs = Array.prototype.slice
      .call(host.querySelectorAll('[role="tab"]'))
      .filter(function (item) {
        return !item.disabled;
      });
    var index = tabs.indexOf(tab);
    if (index < 0) return;
    var next =
      key === "Home"
        ? 0
        : key === "End"
          ? tabs.length - 1
          : key === "ArrowRight"
            ? (index + 1) % tabs.length
            : (index - 1 + tabs.length) % tabs.length;
    tabs[next].focus();
    view = tabs[next].getAttribute("data-rpg-view") === "portfolio" ? "portfolio" : "resume";
    updatePreview();
  }

  function detachHost() {
    if (host) {
      host.removeEventListener("click", onClick);
      host.removeEventListener("submit", onSubmit);
      host.removeEventListener("keydown", onKeydown);
    }
    host = null;
  }

  function mount() {
    var target = document.getElementById(ROOT_ID);
    if (target) {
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
    var model = null;
    if (document.getElementById(ROOT_ID)) model = render();
    if (launcher && launcher.isConnected) {
      renderLauncher();
      if (!model) model = snapshot();
    }
    return model;
  }

  var started = false;
  var scheduled = null;

  function tick() {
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
      tick();
      if (!overlay || !overlay.isConnected || !host) return;
      var active = document.activeElement;
      if (
        active &&
        host.contains(active) &&
        (active.tagName === "INPUT" || active.tagName === "TEXTAREA")
      ) {
        return;
      }
      render();
    }, 240);
  }

  function start() {
    if (started) return;
    started = true;
    tick();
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
      [
        STORE_KEY,
        "projects",
        "appSettings",
        "arise-skills-timeline-v1",
        "arise_placement_tracker_v1",
        "arise_certificates_v1",
        "arise-cgpa-tracker-v1",
        "arise-social-media-v1",
        "dsaQuestions",
        "devTasks"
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
        event.key === "appSettings"
      ) {
        schedule();
      }
    });
  }

  window.AriseResumePortfolio = {
    storageKey: STORE_KEY,
    settings: settings,
    saveSettings: saveSettings,
    snapshot: snapshot,
    resumeText: resumeText,
    resumeDocument: resumeDocument,
    portfolioHtml: portfolioHtml,
    portfolioDocument: portfolioDocument,
    printResume: printResume,
    downloadPortfolio: downloadPortfolio,
    copyText: copyText,
    share: share,
    open: openBuilder,
    close: closeBuilder,
    mount: mount,
    unmount: unmount,
    refresh: refresh
  };

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
