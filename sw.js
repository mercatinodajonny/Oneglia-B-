// Golazo – service worker: apertura istantanea e loghi sempre pronti
// pagina: rete prima (così gli aggiornamenti arrivano subito), copia salvata se la rete è lenta o assente
// loghi, icone e librerie: copia salvata prima, aggiornata in background
const STATIC = "gz-static-v105", PAGE = "gz-page-v97";

self.addEventListener("install", e => { self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keep = [STATIC, PAGE, "gz-data-v1"];
    for (const k of await caches.keys()) if (!keep.includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

function isStatic(url) {
  return /\/assets\//.test(url.pathname) || /\/soc\//.test(url.pathname) || /\/gio\//.test(url.pathname) || /\/video\//.test(url.pathname) || /\/acc\//.test(url.pathname) || /\/ds\//.test(url.pathname) || /\/mis\//.test(url.pathname) || /\/demo\//.test(url.pathname) || /\/gzsel\./.test(url.pathname) || /\.(png|webp|svg|jpg|jpeg|woff2?)$/i.test(url.pathname) ||
    url.hostname === "a.espncdn.com" || url.hostname === "cdn.jsdelivr.net";
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // la pagina dell'app
  if (req.mode === "navigate" && url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(PAGE);
      const rete = fetch(req).then(r => { if (r.ok && (r.headers.get("content-type") || "").includes("text/html")) c.put("./", r.clone()); return r; });
      const vecchia = await c.match("./");
      if (!vecchia) return rete;
      // se la rete risponde entro 2,5 s usa la versione nuova, altrimenti apri subito quella salvata
      return Promise.race([rete.catch(() => vecchia), new Promise(ok => setTimeout(() => ok(vecchia), 2500))]);
    })());
    return;
  }
  if (isStatic(url)) {
    e.respondWith((async () => {
      const c = await caches.open(STATIC);
      const hit = await c.match(req);
      const rete = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || rete;
    })());
  }
});
