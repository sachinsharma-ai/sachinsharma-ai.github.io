"use strict";
/* Fast repeat visits: cache pages/assets/photos, refresh quietly in background. */
const VERSION = "jmb-20261230-2";
const CORE = ["./", "./index.html", "./menu.html", "./about.html", "./order.html", "./contact.html", "./style.css?v=20261230-2", "./script.js?v=20261230-2"];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const cacheable = url.origin === self.location.origin || url.hostname.endsWith("wikimedia.org");
  if (!cacheable) return;
  event.respondWith(caches.open(VERSION).then(async (cache) => {
    const cached = await cache.match(req, { ignoreSearch: url.origin === self.location.origin && req.mode === "navigate" });
    const network = fetch(req).then((res) => {
      if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone());
      return res;
    }).catch(() => cached);
    return cached || network;
  }));
});
