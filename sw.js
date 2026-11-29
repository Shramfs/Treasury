// AKIBA service worker (G6). It keeps a copy of the app's own code and icons so AKIBA can open without signal.
// It NEVER stores student, money or account data: database, sign-in and every other request go straight to
// the network and are not cached. Payments waiting to sync live in the app's own storage (IndexedDB), which
// this file never touches, so they survive app updates.
const VERSION = 'akiba-shell-v2';
const PREFIX = 'akiba-';
const SHELL = ['./', './index.html', './public.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
// Public library code only (Firebase SDK files and Google Fonts) — the same for everyone, no data inside.
const LIBS = /^https:\/\/(www\.gstatic\.com\/firebasejs\/|fonts\.googleapis\.com\/|fonts\.gstatic\.com\/)/;

self.addEventListener('install', e => {
  // updates install quietly: pages always come fresh from the network anyway, so there is nothing to ask about.
  // The page that is open keeps working; nothing reloads by itself.
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skip-waiting') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === self.location.origin) {
    if (r.mode === 'navigate') {
      // pages: always try the network first (so updates show at once); the saved copy is only used offline
      const key = u.pathname.endsWith('/public.html') ? './public.html' : './index.html';
      e.respondWith(fetch(r).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(key, copy)); }
        return res;
      }).catch(() => caches.match(key)));
      return;
    }
    if (SHELL.some(p => u.pathname.endsWith(p.slice(1)) && p !== './')) {
      e.respondWith(caches.match(r).then(hit => hit || fetch(r)));
    }
    return;
  }
  if (LIBS.test(r.url)) {
    // library files: use the saved copy, refresh it in the background
    e.respondWith(caches.open(VERSION).then(c => c.match(r).then(hit => {
      const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })));
  }
  // everything else (the database, sign-in, Google APIs, the public page's data) is never touched or cached
});
