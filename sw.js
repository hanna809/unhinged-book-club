/* The Unhinged Book Club service worker.
   - Keeps the club installable as an app. Pages always come fresh from the network.
   - Phone notifications are opt-in from the 🔔 panel. Pushes carry no content: when one
     arrives, this asks the club what's new for this reader and shows that. */
const EXEC = 'https://script.google.com/macros/s/AKfycbxB6QLVm6P1Uo1j4dKIAA9v3HUlLAjQdRqBvOxv6VQUWKkfbRmSi7AUuV8CxYuWkLw/exec';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});

async function token() {
  try { const r = await (await caches.open('bc')).match('./bc-token'); return r ? await r.text() : ''; } catch (e) { return ''; }
}

self.addEventListener('push', e => e.waitUntil((async () => {
  let title = 'The Unhinged Book Club', body = 'Something new in the goss 🔔';
  const tok = await token();
  if (tok) {
    try {
      const r = await fetch(EXEC, { method: 'POST', body: JSON.stringify({ fn: 'pushPeek', args: [tok] }), credentials: 'omit', redirect: 'follow' });
      const j = await r.json();
      if (j.ok && j.r) {
        if (j.r.text) body = j.r.text;
        if (j.r.count > 1) title += ' · ' + j.r.count + ' new';
      }
    } catch (x) {}
  }
  await self.registration.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'bc', renotify: true });
})()));

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const tok = await token();
    const url = self.registration.scope + '?' + (tok ? 'u=' + encodeURIComponent(tok) + '&' : '') + 'bell=1';
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) { if (w.url.startsWith(self.registration.scope) && 'focus' in w) { try { await w.navigate(url); } catch (x) {} return w.focus(); } }
    return self.clients.openWindow(url);
  })());
});
