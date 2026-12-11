/*
 * Buccanet's service worker. It only answers the notifications the open page shows: a tap opens the room, and a
 * reply typed in the notification goes back to the page, which holds the device and sends it.
 */

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

const pageOf = async () => (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))[0];

self.addEventListener('notificationclick', (event) => {
  const roomId = event.notification.data?.roomId;
  event.notification.close();
  event.waitUntil((async () => {
    const page = await pageOf();
    if (event.action === 'reply' && event.reply) {
      page?.postMessage({ type: 'notification-reply', roomId, text: event.reply });
      return;
    }
    if (page) {
      await page.focus();
      page.postMessage({ type: 'notification-open', roomId });
    } else if (roomId) {
      await self.clients.openWindow(`/chat/${roomId}`);
    }
  })());
});
