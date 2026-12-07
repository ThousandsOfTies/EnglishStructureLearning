'use strict';

const base = new URL(self.registration.scope);
const cacheName = 'kotoba-pwa:' + base.pathname + ':v1';
const page = new URL('index.html', base).href;
const shell = ['index.html', 'app.webmanifest', 'assets/app-icons/icon-192.png',
  'assets/app-icons/icon-512.png', 'assets/app-icons/icon-maskable.png', 'assets/app-icons/apple-touch-icon.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

async function serve(request, key, picture) {
  const cache = await caches.open(cacheName).catch(() => null);
  if (!cache) return fetch(request);
  let response;
  try {
    response = await fetch(request);
  } catch (error) {
    const stored = await cache.match(key);
    if (stored) return stored;
    throw error;
  }
  if (response.status >= 500) return await cache.match(key) || response;
  if (response.ok && !response.redirected && (!picture || response.headers.get('Content-Type')?.startsWith('image/'))) {
    try {
      await cache.put(key, response.clone());
      if (picture) {
        const entries = (await cache.keys()).filter(item => new URL(item.url).pathname.startsWith(base.pathname + 'assets/') &&
          !new URL(item.url).pathname.startsWith(base.pathname + 'assets/app-icons/'));
        await Promise.all(entries.slice(0, Math.max(0, entries.length - 96)).map(item => cache.delete(item)));
      }
    } catch {
      // A storage quota limit must not prevent an online exercise from opening.
    }
  }
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return;
  const path = url.pathname.slice(base.pathname.length);
  if (request.mode === 'navigate' && (path === '' || path === 'index.html')) {
    event.respondWith(serve(request, page, false));
  } else if (shell.includes(path) || /^assets\/.*\.(png|webp|jpe?g|svg)$/i.test(path)) {
    event.respondWith(serve(request, request, !shell.includes(path)));
  }
});
