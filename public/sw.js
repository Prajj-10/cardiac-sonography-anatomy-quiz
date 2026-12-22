// Service worker: lets the installed app open without a connection.
//
//  - Pages: network first, so a new deploy shows up on the next open. When
//    offline, the last copy of the app is served instead (every route is the
//    same single page).
//  - Built files under /assets/ carry a hash in their name and never change,
//    so they are served from the cache once fetched.
//  - Everything else from this site (the 3D model, icons, scans) is served
//    from the cache and refreshed in the background.
//
// Nothing is downloaded ahead of time: what has been opened once works
// offline. Change VERSION only to throw every cache away.

const VERSION = 'v1';
const PAGES = `pages-${VERSION}`;
const ASSETS = `assets-${VERSION}`;
const FILES = `files-${VERSION}`;
const KEEP = [PAGES, ASSETS, FILES];
const MAX_ASSETS = 150;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (!KEEP.includes(key)) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Always from the network: the update check, the offline file list and
  // the report endpoint.
  if (url.pathname === '/version.json' || url.pathname === '/offline-manifest.json' || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') event.respondWith(page(request));
  else if (url.pathname.startsWith('/assets/')) event.respondWith(asset(request));
  else event.respondWith(file(request, event));
});

async function page(request) {
  const cache = await caches.open(PAGES);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put('/', response.clone());
    return response;
  } catch {
    return (await cache.match('/')) ?? Response.error();
  }
}

async function asset(request) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
    // Old builds' files are never asked for again; drop the oldest.
    const keys = await cache.keys();
    for (const key of keys.slice(0, Math.max(0, keys.length - MAX_ASSETS))) await cache.delete(key);
  }
  return response;
}

async function file(request, event) {
  const cache = await caches.open(FILES);
  const hit = await cache.match(request);
  const fresh = fetch(request)
    .then(async (response) => {
      if (response.ok && response.status === 200) await cache.put(request, response.clone());
      return response;
    })
    .catch(() => undefined);
  if (hit) {
    event.waitUntil(fresh);
    return hit;
  }
  return (await fresh) ?? Response.error();
}
