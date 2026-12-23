const CACHE_NAME = "bus-admin-v15";
const STATIC_ASSETS = [
  "./index.html",
  "./manifest_admin.json",
  "./icon_bus_admin.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  if (event.request.url.includes("firebasedatabase.app")) return;
  if (event.request.url.includes("gstatic.com")) return;
  if (event.request.url.includes("script.google.com")) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

self.addEventListener("push", (event) => {
  let title = "他哈等公車 — 管理後台";
  let body = "收到一則新的用戶回報";
  let target = "";
  if (event.data) {
    try {
      const data = event.data.json();
      target = data?.data?.target || data?.target || "";
      title = data?.notification?.title || data?.data?.title || data?.title || title;
      body = data?.notification?.body || data?.data?.body || data?.body || body;
    } catch {
      body = event.data.text();
    }
  }
  if (target && target !== "admins") return;

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "./icon_bus_admin.png",
      badge: "./icon_bus_admin.png"
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      if (list.length > 0) return list[0].focus();
      return clients.openWindow("./index.html");
    })
  );
});
