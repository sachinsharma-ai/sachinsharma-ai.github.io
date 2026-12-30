"use strict";
/* Fresh design first: pages/CSS/JS come from network when online; local sweet photos are cached. */
const VERSION = "jmb-20261230-6";
const CORE = ["./", "./index.html", "./menu.html", "./about.html", "./order.html", "./contact.html", "./style.css?v=20261230-6", "./script.js?v=20261230-6"];
const IMAGES = ["motichoor-laddu", "besan-laddu", "kaju-katli", "milk-barfi", "coconut-barfi", "gulab-jamun", "rasgulla", "rasmalai", "jalebi", "imarti", "pista-roll", "anjeer-roll", "ghewar", "balushahi", "sandesh", "kesar-peda", "doda-barfi", "karachi-halwa", "moong-dal-halwa", "gajar-halwa", "til-laddu", "gond-laddu", "kalakand", "milk-cake", "mysore-pak", "rajbhog", "feeni", "kulfi"]
  .map((id) => "./images/" + id + ".svg?v=20261230-6");
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then(async (cache) => {
    await cache.addAll(CORE);
    await Promise.allSettled(IMAGES.map((url) => cache.add(url)));
  }).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isImage = url.pathname.includes("/images/") && url.pathname.endsWith(".svg");
  event.respondWith(caches.open(VERSION).then(async (cache) => {
    const cached = await cache.match(req, { ignoreSearch: req.mode === "navigate" });
    const network = fetch(req).then((res) => {
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    });
    if (isImage && cached) {
      network.catch(() => {});
      return cached;
    }
    try {
      return await network;
    } catch {
      if (cached) return cached;
      throw new Error("Offline and no cached copy is available.");
    }
  }));
});
