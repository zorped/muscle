// Offline-first PWA service worker for Muscle (subpath-safe for GitHub Pages).
const SHELL_CACHE = 'muscle-shell-v5';
const MEDIA_CACHE = 'muscle-media-v5';

const SHELL_FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'img/icon.svg',
  'img/icon-180.png',
  'img/icon-192.png',
  'js/app.js',
  'js/atlas3d.js',
  'js/vendor/three-bundle.js',
  'js/body-data.js',
  'js/bodymap.js',
  'js/data.js',
  'js/shared.js',
  'js/store.js',
  'js/templates.js',
  'js/ui.js',
  'js/views/atlas.js',
  'js/views/exercise.js',
  'js/views/explore.js',
  'js/views/routines.js',
  'data/muscles.json',
  'data/exercises.json',
  'data/videos.json',
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const scope = self.registration.scope;
    await Promise.allSettled(SHELL_FILES.map((p) => cache.add(new URL(p, scope).href)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keep = new Set([SHELL_CACHE, MEDIA_CACHE]);
    for (const k of await caches.keys()) if (!keep.has(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Never intercept the routines API or lab prototypes.
  if (url.pathname.includes('/api/')) return;

  // Immutable exercise photos, icons & 3D atlas GLB: cache-first, populate cache as user browses.
  if (/\.(webp|png|jpg|jpeg|svg|ico|woff2?|glb)$/i.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(MEDIA_CACHE);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    })());
    return;
  }

  // App shell & JSON: network-first (fresh deploys immediately) with instant offline cache fallback.
  e.respondWith((async () => {
    const cache = await caches.open(SHELL_CACHE);
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch {
      const hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
      if (hit) return hit;
      if (req.mode === 'navigate') return cache.match(new URL('./', self.registration.scope).href);
      return Response.error();
    }
  })());
});
