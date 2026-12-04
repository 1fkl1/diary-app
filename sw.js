/* 我们 · 离线缓存
   只缓存页面本身，不碰 api.github.com
   v8：更新时绕过 HTTP 缓存，避免改了看不到 */
const CACHE = "wm-v8";
const FILES = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(FILES).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;  /* GitHub API 直连，不走缓存 */

  e.respondWith(
    (async () => {
      try {
        const opts = req.mode === "navigate" ? { cache: "no-store" } : { cache: "no-cache" };
        const res = await fetch(req, opts);
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      } catch (err) {
        const hit = await caches.match(req);
        if (hit) return hit;
        const shell = await caches.match("./index.html");
        return shell || Response.error();
      }
    })()
  );
});
