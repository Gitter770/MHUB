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
  /* OFFALL: the 3D model's own script, from the kept copy only when the network fails */
  if (!KILL && r.method === 'GET' && /\/n3d\/[\w.]+\.js$/.test(new URL(r.url).pathname) && new URL(r.url).origin === self.location.origin){
    e.respondWith(fetch(r).catch(async err => { const hit = await (await caches.open(CACHE)).match(pageKey(r.url)); if (hit) return hit; throw err; })); return; }
  if (KILL || r.method !== 'GET' || r.mode !== 'navigate' || new URL(r.url).origin !== self.location.origin) return;
  /* COACHFAST (2026-12-14, the student: the widget's taps open Coach in Safari and it is slow): the Coach page opens from its kept copy at once and the network
     copy replaces it for the next open (a new build then shows on the open after; the page's own build check offers the reload sooner). The hub page stays network first. */
  if (/\/coach\/(index\.html)?$/.test(new URL(r.url).pathname) && !new URL(r.url).searchParams.has('b')){   // ?b=<build> is the page's own reload to a newer build: always the network
    e.respondWith((async () => { const key = pageKey(r.url), c = await caches.open(CACHE), hit = await c.match(key);
      const net = fetch(r).then(async res => { if (res && res.ok && res.type === 'basic'){ try { await c.put(key, res.clone()); } catch (e) {} } return res; });   /* a failed cache write (quota) never loses a good answer */
      if (hit){ e.waitUntil(net.catch(() => {})); return hit; } return net; })()); return; }
  e.respondWith((async () => { const key = pageKey(r.url);
    let res; try { res = await fetch(r); } catch (err) { const c = await caches.open(CACHE); const hit = await c.match(key); if (hit) return hit; throw err; }
    if (res && res.ok && res.type === 'basic'){ try { const c = await caches.open(CACHE); await c.put(key, res.clone()); } catch (e) {} }   /* SWPUT (ChatGPT review, 2026-12-15): a failed cache write no longer throws away the network answer */
    return res; })()); });
