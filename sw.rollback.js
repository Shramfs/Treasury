// AKIBA service worker OFF SWITCH. Only use this to undo the installable-app feature:
// upload this file to GitHub renamed to sw.js. Every phone/laptop that had AKIBA's service worker will remove its
// saved app copy and switch the service worker off the next time AKIBA opens. Saved payments (IndexedDB) are NOT touched.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('akiba-')).map(k => caches.delete(k)));
    await self.registration.unregister();
    const tabs = await self.clients.matchAll({ type: 'window' });
    tabs.forEach(t => t.navigate(t.url));
  })());
});
