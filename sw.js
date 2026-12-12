/* ============================================================
   Paper Trace — Service Worker (v2)
   Strategy:
     • App shell (Lock HTML, encrypted vault, icons, manifest) → Cache First
     • CDN scripts (React, PDF.js, Babel, Marked, Supabase, Fonts) → Network First w/ cache fallback
     • API calls (AI, Search, Sync, Google) → Network Only (never cache)
   ============================================================ */

const CACHE_NAME    = 'paper-trace-v2';
const RUNTIME_CACHE = 'paper-trace-runtime-v2';

/* Files that form the app shell — cached on install */
const APP_SHELL = [
  './',
  './index.html',
  './paper_tracker.html',
  './vault.enc.json',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
];

/* CDN scripts — network first, fallback to cache */
const CDN_ORIGINS = [
  'cdnjs.cloudflare.com',
  'cdn.jsdelivr.net',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
];

/* API origins — never cache */
const NETWORK_ONLY_ORIGINS = [
  'api.x.ai',
  'api.groq.com',
  'generativelanguage.googleapis.com',
  'openrouter.ai',
  'supabase.co',
  'image.pollinations.ai',
  'text.pollinations.ai',
  'www.googleapis.com',
  'accounts.google.com',
  'api.openalex.org',
  'api.crossref.org',
  'www.ebi.ac.uk',
  'api.semanticscholar.org',
  'export.arxiv.org',
  'paperswithcode.com',
  'jsonblob.com',
  'dpaste.com',
];

/* ---- Install: pre-cache app shell ---- */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

/* ---- Activate: clean up old caches ---- */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k !== CACHE_NAME && k !== RUNTIME_CACHE)
          .map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

/* ---- Fetch: routing strategy ---- */
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  /* 1. Network-only for API calls — never cache auth/AI/sync responses */
  if (NETWORK_ONLY_ORIGINS.some(o => url.hostname.includes(o))) {
    event.respondWith(fetch(event.request));
    return;
  }

  /* 2. Cache-first for app shell (same origin files) */
  if (url.origin === self.location.origin || url.hostname === '') {
    event.respondWith(
      caches.match(event.request).then(cached => {
        if (cached) return cached;
        return fetch(event.request).then(response => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(c => c.put(event.request, clone));
          }
          return response;
        }).catch(() => caches.match('./paper_tracker.html'));
      })
    );
    return;
  }

  /* 3. Network-first with runtime cache for CDN scripts / fonts */
  if (CDN_ORIGINS.some(o => url.hostname.includes(o))) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(RUNTIME_CACHE).then(c => c.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  /* 4. Default: network with cache fallback */
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

/* ---- Push Notifications ---- */
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || '📚 Paper Trace', {
      body: data.body || 'Time to read your research paper!',
      icon: './icon-192.png',
      badge: './icon-192.png',
      tag: data.tag || 'paper-trace',
      requireInteraction: false,
    })
  );
});

/* ---- Notification click: open/focus the app ---- */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      const existing = list.find(c => c.url.includes('paper_tracker'));
      if (existing) return existing.focus();
      return clients.openWindow('./paper_tracker.html');
    })
  );
});
