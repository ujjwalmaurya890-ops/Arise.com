const CACHE_NAME = "arise-developer-system-v248-secure-cloud-loading-system",
  CORE_SHELL = [
    "./styles/cloud-auth.css",
    "./src/cloud/storage-schema.js",
    "./src/cloud/storage-bridge.js",
    "./src/boot/promote-stylesheets.js",
    "./src/boot/runtime-errors.js",
    "./src/boot/mount-stubs.js",
    "./src/boot/perf-lite.js",
    "./src/boot/theme-bootstrap.js",
    "./assets/cloud-auth.js",
    "./",
    "./index.html",
    "./manifest.webmanifest",
    "./assets/app-bundle.js",
    "./assets/fonts/inter-latin-wght-normal.woff2",
    "./assets/app-styles.css",
    "./styles/theme.css",
    "./styles/shell-overrides.css",
    "./assets/responsive-patch.css",
    "./styles/saas-upgrade.css",
    "./src/saas-widget-enhancer.js",
    "./styles/animation-upgrade.css",
    "./src/app-icons.js",
    "./src/animation-upgrade.js",
    "./styles/loading-system.css",
    "./src/loading-system.js",
    "./styles/typography-upgrade.css",
    "./styles/design-system.css",
    "./src/readiness-scoring-config.js",
    "./src/readiness-engine.js",
    "./src/placement-engine.js",
    "./src/xp-engine.js",
    "./src/learning-heatmap-widget.js",
    "./styles/features/exam-tracker/exam-tracker.css",
    "./styles/features/exam-tracker/exam-tracker-analytics.css",
    "./styles/features/exam-tracker/exam-tracker-dday.css",
    "./assets/arise-logo.svg",
    "./assets/arise-logo-32.png",
    "./assets/arise-logo-192.webp",
    "./assets/arise-logo-512.webp",
    "./assets/arise-logo-192.png",
    "./assets/arise-logo-512.png"
  ],
  EXTENDED_SHELL=["./assets/chunks/w01.25c4911d.js","./assets/chunks/w02.d6886d1d.js","./assets/chunks/w03.713d6427.js","./assets/chunks/w04.b779dba6.js","./assets/chunks/w05.fbc56e91.js","./assets/chunks/w06.a022a6a6.js","./assets/chunks/w07.925196af.js","./assets/chunks/w08.1d19e10a.js","./assets/chunks/w09.6312d727.js","./assets/chunks/w10.d0b15663.js","./assets/chunks/w11.d72fa5a9.js","./assets/chunks/w12.ce81fe23.js","./assets/app-analytics.js","./assets/fonts/inter-latin-wght-normal.woff2","./assets/fonts/jetbrains-mono-latin-wght-normal.woff2","./assets/arise-logo-192.webp","./assets/arise-logo-512.webp","./styles/widget-nav.css","./styles/theme-quick-toggle.css","./styles/premium-productivity-features.css","./assets/interview_sheets_data.json","./styles/features/placement-tracker/placement-tracker.css","./styles/features/certificates/certificates.css","./styles/dashboard-personalization.css","./styles/progress-overview.css","./styles/a11y-audit.css","./styles/pwa-status.css","./styles/backup-integrity.css","./styles/study-horizon.css","./styles/academic-calendar.css","./styles/smart-weekly-planner.css","./styles/calendar-sync-reminders.css","./styles/reminder-center.css","./styles/resume-portfolio.css","./styles/job-description-gap-analyzer.css","./styles/github-project-verification.css","./styles/mock-interview-loop.css","./styles/first-run-setup.css","./styles/ai-learning-coach.css","./styles/command-center.css","./styles/focus-session-audit.css","./styles/day-plan.css","./styles/analytics-integrity.css","./styles/knowledge-assistant.css","./styles/notification-center.css","./assets/sounds/rain.mp3","./assets/sounds/moody.mp3","./assets/sounds/relaxing.mp3","./assets/sounds/calming.mp3","./assets/sounds/forest.mp3","./assets/sounds/wind.mp3","./assets/sounds/night.mp3","./styles/recall-deck.css","./styles/speak-drill.css","./styles/design-drill.css","./styles/study-pod.css","./assets/design-cases.json"];
// scripts/build.mjs appends a deterministic public-content digest to CACHE_NAME.
// Keep the existing core, ordered widget sources, sounds and CP sync contracts.
const CACHE_PREFIX = "arise-developer-system-";
const NETWORK_DEADLINE_MS = 3000;
let extendedFill = null;

self.addEventListener("install", event => {
  // addAll is atomic. Never replace a working installation with a partial shell.
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_SHELL.map(url => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      const legacyUpgrade = names.some(
        name => name.startsWith(CACHE_PREFIX) && !name.includes("secure-cloud")
      );
      await Promise.all(
        names
          .filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map(name => caches.delete(name))
      );
      await self.clients.claim();
      // Retain the previous security upgrade's forced reload of pre-auth shells.
      if (legacyUpgrade) {
        const windows = await self.clients.matchAll({ type: "window" });
        await Promise.all(windows.map(client => client.navigate(client.url).catch(() => null)));
      }
    })()
  );
});

function cacheable(request, response) {
  if (!response || !response.ok) return false;
  const pathname = new URL(request.url || request, self.registration.scope).pathname;
  const type = response.headers.get("content-type") || "";
  // A host's SPA fallback is not a script, stylesheet or dataset. Never retain
  // a 200 HTML error page under an asset URL (old hosting configs can do this).
  return !(type.includes("text/html") && /\.(?:js|css|json|webmanifest)$/.test(pathname));
}

// --- Cache strategy for static assets -------------------------------------
//
// The extended cache below holds several MB of JS/CSS after install, and the
// worker used to answer EVERY script and stylesheet with networkFirst(): a real
// network round trip in front of bytes the browser already held locally. That
// is correct for URLs whose contents can change under a fixed name, and wrong
// for the ones the server itself declares immutable.
//
//   cacheFirst: /assets/chunks/wNN.<hash>.js, /assets/css/app.<hash>.css,
//               /assets/fonts/*, /assets/sounds/*
//     These are exactly the paths server/http-policy.cjs, netlify.toml and
//     vercel.json serve as `public, max-age=31536000, immutable`. Hashed names
//     change whenever their bytes change and the vendored font/sound files are
//     pinned by that same header, so a cached copy cannot be out of date — a
//     repeat visit must not pay a round trip for it.
//
//   networkFirst (unchanged): documents/navigations, /assets/cloud-auth.js,
//               /src/cloud/* (auth code is security-sensitive), and every
//               fixed-name script or stylesheet (app-bundle.js, app-styles.css,
//               app-analytics.js, /src/*, /styles/*). Those names can be
//               replaced by a deploy, and
//               tests/cloud/service-worker-lifecycle.test.cjs pins the rule that
//               code with a stable name is never served from a stale copy.
function assetIsImmutable(pathname) {
  return (
    /^\/assets\/chunks\/w\d+\.[a-f0-9]+\.js$/.test(pathname) ||
    /^\/assets\/css\/app\.[a-f0-9]+\.css$/.test(pathname) ||
    pathname.startsWith("/assets/fonts/") ||
    pathname.startsWith("/assets/sounds/")
  );
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (cacheable(request, response)) await cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (_) {
    return Response.error();
  }
}

async function fillExtendedCache() {
  const cache = await caches.open(CACHE_NAME);
  let failures = 0,
    chunksOk = true;
  // Parallel batches (was: strictly serial with a 250ms delay per file,
  // ~150 files = 37s+). Order does not matter for cache filling.
  const queue = EXTENDED_SHELL.slice();
  async function worker() {
    while (queue.length) {
      const url = queue.shift();
      const isChunk = url.startsWith("./assets/chunks/");
      // Individual widget sources are redundant: every one of them is embedded
      // verbatim inside the generated chunks, which are cached first in this
      // list. The old guard only skipped them AFTER the first chunk landed, so
      // a first install downloaded ~3.4 MB of duplicate JavaScript. The
      // `?chunks=0` source-file path still works, it just isn't pre-warmed;
      // it falls back to the network-or-cache branch of the fetch handler.
      if (url.startsWith("./src/") && url.endsWith(".js") && chunksOk) continue;
      if (await cache.match(url)) continue;
      try {
        const request = new Request(url, { cache: "no-cache" });
        const response = await fetch(request);
        if (!cacheable(request, response)) throw new Error("Static asset unavailable");
        await cache.put(url, response);
        failures = 0;
      } catch (_) {
        if (isChunk) chunksOk = false;
        if (++failures >= 5) return;
      }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
}

self.addEventListener("message", event => {
  if (event.data && event.data.type === "arise-fill-cache") {
    if (!extendedFill)
      extendedFill = fillExtendedCache().finally(() => {
        extendedFill = null;
      });
    event.waitUntil(extendedFill);
  }
});

self.addEventListener("periodicsync", event => {
  if (event.tag === "cp-sync")
    event.waitUntil(
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(windows => {
        windows.forEach(client => client.postMessage({ type: "arise-cp-periodic-sync" }));
      })
    );
});

async function networkFirst(event, documentRequest, secureScript) {
  const request = event.request,
    cache = await caches.open(CACHE_NAME);
  const cached = documentRequest
    ? (await cache.match("./index.html")) || (await cache.match("./"))
    : await cache.match(request);
  const network = fetch(new Request(request, { cache: secureScript ? "no-store" : "no-cache" }))
    .then(async response => {
      if (cacheable(request, response)) {
        // Normalize navigations to one public shell; never create an unbounded
        // cache of query strings and private-looking route URLs.
        await cache
          .put(documentRequest ? "./index.html" : request, response.clone())
          .catch(() => {});
      }
      return response.ok ? response : cached || response;
    })
    .catch(() => cached || Response.error());
  // A slow/offline connection must not leave an installed shell hanging. The
  // network may finish later and update the next navigation's cache safely.
  event.waitUntil(network.then(() => {}));
  let timer;
  try {
    return await Promise.race([
      network,
      new Promise(resolve => {
        timer = setTimeout(() => resolve(cached || Response.error()), NETWORK_DEADLINE_MS);
      })
    ]);
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener("fetch", event => {
  const request = event.request,
    url = new URL(request.url);
  if (
    url.origin !== self.location.origin ||
    request.method !== "GET" ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/.netlify/functions/") ||
    request.headers.has("range") ||
    request.headers.has("authorization")
  )
    return;
  const documentRequest = request.mode === "navigate" || request.destination === "document";
  // Auth code must never be served from a stale copy, whatever its name.
  if (url.pathname === "/assets/cloud-auth.js" || url.pathname.startsWith("/src/cloud/")) {
    event.respondWith(networkFirst(event, documentRequest, true));
    return;
  }
  if (documentRequest) {
    event.respondWith(networkFirst(event, true, false));
    return;
  }
  // Immutable assets (see assetIsImmutable): the browser's HTTP cache would
  // answer these anyway, but the worker must not put a network round trip in
  // front of bytes it already holds.
  if (assetIsImmutable(url.pathname)) {
    event.respondWith(cacheFirst(request));
    return;
  }
  const mutableAsset =
    /\.(?:js|css|json|webmanifest)$/.test(url.pathname) ||
    request.destination === "script" ||
    request.destination === "style";
  if (mutableAsset) {
    event.respondWith(networkFirst(event, false, false));
    return;
  }
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME),
        cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (cacheable(request, response))
          await cache.put(request, response.clone()).catch(() => {});
        return response;
      } catch (_) {
        return Response.error();
      }
    })()
  );
});
