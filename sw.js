self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', function () {});

self.addEventListener('push', (event) => {
  let raw = {};
  try {
    raw = event.data ? event.data.json() : {};
  } catch (e) {
    raw = { body: event.data ? event.data.text() : '' };
  }
  // FCM bisa membungkus payload di "data" atau "notification"
  const d = Object.assign({}, raw, raw.notification, raw.data);
  const count = parseInt(d.count, 10);

  event.waitUntil((async () => {
    if (!isNaN(count) && self.navigator.setAppBadge) {
      try {
        if (count > 0) await self.navigator.setAppBadge(count);
        else await self.navigator.clearAppBadge();
      } catch (e) {}
    }
    // iOS mewajibkan setiap push menampilkan notifikasi
    await self.registration.showNotification(d.title || 'WUMEI', {
      body: d.body || 'Ada pesan baru',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      data: { url: d.url || '/' }
    });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const url = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin).href;
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if ('focus' in c) return c.focus();
    }
    return clients.openWindow(url);
  })());
});
