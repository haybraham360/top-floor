// The network first, so a new version shows at once; the copy when there is no signal.
const CACHE = "top-floor";
const FILES = ["./", "styles.css", "app.js", "questions.js", "progress.js", "answers.js", "answers-1.js", "answers-2.js", "answers-interview.js", "rewards.js", "decor.js", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png",
  "fonts/barlow-400.woff2", "fonts/barlow-600.woff2", "fonts/barlow-condensed-700.woff2", "fonts/barlow-condensed-800.woff2"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((response) => {
    if (response.ok) {
      const copy = response.clone();
      e.waitUntil(caches.open(CACHE).then((cache) => cache.put(e.request, copy)));
    }
    return response;
  }).catch(async () => (await caches.match(e.request)) ?? Response.error()));
});
