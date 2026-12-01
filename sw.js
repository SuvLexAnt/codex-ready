self.addEventListener("push", event => {
  let message = {};
  try { message = event.data?.json() || {}; } catch {}
  event.waitUntil(self.registration.showNotification(message.title || "Codex готов", {
    body: message.body || "Ответ готов",
    icon: new URL("./icon-192.png", self.registration.scope).href,
    tag: message.tag
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil((async () => {
    const home = self.registration.scope;
    const windows = await self.clients.matchAll({type: "window", includeUncontrolled: true});
    const existing = windows.find(client => client.url.startsWith(home));
    return existing ? existing.focus() : self.clients.openWindow(home);
  })());
});
