// Gestion Conciergerie – service worker minimal : permet l'installation et garde l'interface disponible hors ligne.
// Les données (API Supabase) ne sont jamais mises en cache.
const CACHE = 'llcf-conc-v3';
const SHELL = ['/conciergerie/', '/conciergerie/app.css?v=3', '/conciergerie/app.js?v=3', '/conciergerie/langues.js?v=1', '/conciergerie/mission', '/conciergerie/mission.js?v=3', '/conciergerie/icon-192.png', '/favicon.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !(u.pathname.startsWith('/conciergerie/') || u.pathname === '/favicon.svg')) return;
  // Réseau d'abord (toujours la dernière version), cache en secours
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
