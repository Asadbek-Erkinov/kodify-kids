// Kodify Kids service worker: the app opens fast and works on weak internet.
const V = "kk-v45";
const SHELL = ["/app.html", "/splash.js", "/i18n.js", "/install.js?v=4", "/kirish.html", "/", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png",
  "/thumbs/shahar.jpg", "/thumbs/duel.jpg", "/thumbs/qala.jpg", "/thumbs/bog.jpg", "/thumbs/obby.jpg", "/thumbs/oyin.png", "/thumbs/poyga.png", "/thumbs/minora.png", "/thumbs/eshiklar.jpg", "/thumbs/sinf.jpg", "/thumbs/maydon.jpg"];
const CDN = ["cdnjs.cloudflare.com", "cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com", "unpkg.com"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // never cache logins or the admin panel
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return;
  // libraries and fonts: cache first (they never change)
  if (CDN.includes(url.hostname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === "opaque") { const cp = res.clone(); caches.open(V).then((c) => c.put(req, cp)); }
      return res;
    })));
    return;
  }
  if (url.origin !== location.origin) return;
  // pages: network first, so the subscription check always runs online; cached copy only when offline
  if (req.mode === "navigate" || req.headers.get("accept")?.includes("text/html")) {
    e.respondWith(fetch(req).then((res) => {
      if (res.ok && !res.redirected) { const cp = res.clone(); caches.open(V).then((c) => c.put(req, cp)); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match("/app.html"))));
    return;
  }
  // code (scripts, styles, data): always try the network first so a new version never mixes with old files
  const code = /\.(js|mjs|css|json|webmanifest)$/.test(url.pathname) && !url.pathname.startsWith("/models/");
  if (code) {
    e.respondWith(fetch(req, { cache: "no-cache" }).then((res) => {
      if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put(req, cp)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || Response.error())));
    return;
  }
  // models and pictures: show the cached copy at once, refresh it in the background
  e.respondWith(caches.match(req).then((hit) => {
    const net = fetch(req).then((res) => {
      if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put(req, cp)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
