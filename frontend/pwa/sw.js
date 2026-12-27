// Only the public offline notice is stored. Never intercept APIs or media.
const cacheName = "skillpulse-offline-REVISION";
const offline = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const response = await fetch(offline, { cache: "reload", credentials: "omit" });
    if (!response.ok || !(await response.clone().text()).includes("Offline · SkillPulse"))
      throw new Error("Missing offline notice");
    await (await caches.open(cacheName)).put(offline, response);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith("skillpulse-offline-") && key !== cacheName)
        await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.mode !== "navigate" || request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || /^\/(api|uploads)(\/|$)/.test(url.pathname)) return;
  event.respondWith(fetch(request).catch(async () =>
    (await caches.match(offline, { cacheName })) || Response.error()
  ));
});
