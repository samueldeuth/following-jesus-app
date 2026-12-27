// Family Shopper: shows notifications and opens the right screen. It never touches page loading.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.title || 'Family Shopper', {
    body: d.body || '', icon: '/familyshopper-icon-192.png', badge: '/familyshopper-icon-192.png', tag: d.open || undefined, renotify: !!d.open, data: { open: d.open || '' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const open = e.notification.data?.open || '';
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async all => {
    const c = all.find(c => new URL(c.url).pathname.startsWith('/familyshopper'));
    if (c) { c.postMessage({ open }); return c.focus(); }
    return self.clients.openWindow('/familyshopper' + (/^(chat|list|gath)-/.test(open) ? '#open-' + open : ''));
  }));
});
