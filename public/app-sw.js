// Offline shell for the production build only (registered from main.jsx when import.meta.env.PROD).
// Never used by the Vite dev server, so source modules are never cached.
// Rules:
//  - pages: network first, the cached shell when offline;
//  - hashed build files (/assets/*): cache first, they never change;
//  - art, icons, manifest: cached copy at once, refreshed in the background;
//  - piano samples (/audio/*): served from the sample cache the audio engine already fills
//    ('ear-training-audio-v1'); this worker never deletes or rewrites that cache.
const SHELL = 'ear-training-shell-v2';
const AUDIO = 'ear-training-audio-v1';

self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL).then(cache => cache.addAll(['/', '/manifest.webmanifest', '/icons/icon-192.png', '/favicon.ico'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('ear-training-shell-') && name !== SHELL).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  const cache = await caches.open(SHELL);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put('/', response.clone());
    return response;
  } catch {
    return (await cache.match('/')) || Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(SHELL);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(SHELL);
  const hit = await cache.match(request);
  const refresh = fetch(request).then(response => { if (response.ok) cache.put(request, response.clone()); return response; }).catch(() => null);
  return hit || (await refresh) || Response.error();
}

async function audio(request) {
  const hit = await (await caches.open(AUDIO)).match(request.url) || await (await caches.open(AUDIO)).match(request);
  return hit || fetch(request);
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  // V6 music (/music/) is never cached by this worker: release-gated files go to the network.
  if (url.pathname.startsWith('/music/')) return;
  if (request.mode === 'navigate') event.respondWith(networkFirst(request));
  else if (url.pathname.startsWith('/assets/')) event.respondWith(cacheFirst(request));
  else if (url.pathname.startsWith('/audio/')) event.respondWith(audio(request));
  else if (/^\/(art|icons)\/|^\/manifest\.webmanifest$|^\/audio-credits\.html$/.test(url.pathname)) event.respondWith(staleWhileRevalidate(request));
});
