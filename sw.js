/* M1 Hub service worker (PLAN stage 6, "alone first"): it keeps only the pages themselves (the start page and the Coach page), so the app opens with no
   connection. Network first, always: a page is served from here only when the network fails, and every good answer replaces the kept copy. Nothing
   else is touched (hub files, packs, build.txt, GitHub: the browser's own handling, and the hub files already have their own store). Off switch: the page
   unregisters it when localStorage m1.sw = '0'; a later sw.js can also turn itself off (KILL). */
const KILL = false, CACHE = 'm1page1';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil((async () => {
  if (KILL){ await caches.delete(CACHE); await self.registration.unregister(); return; }
  for (const k of await caches.keys()) if (/^m1page/.test(k) && k !== CACHE) await caches.delete(k);
  await self.clients.claim(); })()); });
const pageKey = u => { const x = new URL(u); x.search = ''; x.hash = ''; if (x.pathname.endsWith('/')) x.pathname += 'index.html'; return x.href; };
self.addEventListener('fetch', e => { const r = e.request;
  if (KILL || r.method !== 'GET' || r.mode !== 'navigate' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith((async () => { const key = pageKey(r.url);
    try { const res = await fetch(r); if (res && res.ok && res.type === 'basic'){ const c = await caches.open(CACHE); await c.put(key, res.clone()); } return res; }
    catch (err) { const c = await caches.open(CACHE); const hit = await c.match(key); if (hit) return hit; throw err; } })()); });
