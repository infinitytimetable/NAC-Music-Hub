/* NAC Music Management App – offline files. The app files are kept on the phone; lessons are kept once opened. */
const CACHE = 'mma-1.10.2-3078ee1409';
const FILES = ["./", "index.html", "app.js", "fb.js", "qr.js", "pdf.js", "config.js", "manifest.webmanifest", "icons/emblem.png", "icons/mma_192.png", "icons/mma_512.png"];
const LIT = ["lit/choirprep.json", "lit/cond.json", "lit/ear.json", "lit/events.json", "lit/g1.json", "lit/g10.json", "lit/g11.json", "lit/g12.json", "lit/g2.json", "lit/g3.json", "lit/g4.json", "lit/g5.json", "lit/g6.json", "lit/g7.json", "lit/g8.json", "lit/g9.json", "lit/hymns.json", "lit/index.json", "lit/kids.json", "lit/piano.json", "lit/rd.json", "lit/rhythm.json", "lit/rt.json", "lit/singing.json", "lit/sol.json", "lit/warmup.json"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mma-') && k !== CACHE && k !== 'mma-lit').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.endsWith('/version.json')) return;            // always ask the network
  if (u.pathname.includes('/lit/')) {                          // lessons and hymns: keep after the first time
    e.respondWith(caches.open('mma-lit').then(async c => { const hit = await c.match(e.request, { ignoreSearch: true }); const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit); return hit || net; }));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(r => { if (r.ok && u.pathname.match(/\.(png|json|js|html|webmanifest)$/)) caches.open(CACHE).then(c => c.put(e.request, r.clone())); return r; }).catch(() => caches.match('index.html'))));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('./'))); });
