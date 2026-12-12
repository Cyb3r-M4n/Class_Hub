self.addEventListener("push", (event) => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch (error) {
    console.error("Ignored an invalid push payload.", error);
    return;
  }

  const url = typeof payload.href === "string" && payload.href.startsWith("/") && !payload.href.startsWith("//")
    ? payload.href
    : "/notifications";

  event.waitUntil(self.registration.showNotification(payload.title || "ClassHub", {
    body: payload.body || "Vous avez une nouvelle notification.",
    icon: "/icons/classhub-icon-192.png",
    badge: "/icons/classhub-icon-192.png",
    data: { url },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const requestedUrl = event.notification.data && typeof event.notification.data.url === "string"
    ? event.notification.data.url
    : "/notifications";
  const destination = new URL(requestedUrl, self.location.origin);
  const safeUrl = destination.origin === self.location.origin ? destination.href : new URL("/notifications", self.location.origin).href;

  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
    for (const client of clients) {
      if ("focus" in client && "navigate" in client) {
        return client.navigate(safeUrl).then((windowClient) => windowClient ? windowClient.focus() : undefined);
      }
    }
    return self.clients.openWindow(safeUrl);
  }));
});
