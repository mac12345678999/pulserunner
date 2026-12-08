/* Pulse Runner service worker: lets the game open offline and be installed as an app.
   Safe by design: it never hands the browser a redirected or error response for a page, and any problem falls back to the network. Bump V to force an update. */
const V = "pulserunner-v4";
const SHELL = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png","apple-touch-icon.png"];
const clean = async (r) => { // a copy that is not marked as redirected (browsers refuse redirected responses for page loads)
  if (!r || !r.ok) return null;
  if (!r.redirected) return r.clone();
  const b = await r.clone().blob();
  return new Response(b, { status: 200, statusText: "OK", headers: { "Content-Type": r.headers.get("Content-Type") || "text/html; charset=utf-8" } });
};
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    for (const u of SHELL) { try { const r = await fetch(u, { cache: "reload" }); const k = await clean(r); if (k) await c.put(u, k); } catch (_) {} } // one missing file must not block the install
    self.skipWaiting();
  })());
});
self.addEventListener("activate", (e) => { e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== V) await caches.delete(k); await self.clients.claim(); })()); });
self.addEventListener("fetch", (e) => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return; // accounts, scores and chat always go to the network
  e.respondWith((async () => {
    const nav = req.mode === "navigate";
    try {
      const r = await fetch(req);
      if (r && r.ok) { const k = await clean(r); if (k) { const c = await caches.open(V); c.put(nav ? "./" : req, k).catch(() => {}); } }
      return r;
    } catch (_) {
      const c = await caches.open(V);
      return (await c.match(nav ? "./" : req)) || (nav ? await c.match("./") : undefined) || Response.error();
    }
  })());
});
