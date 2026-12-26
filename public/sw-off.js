// The way out: the server sends this instead of sw.js while the service worker is switched off
// (docs/server.md). It removes itself and everything it stored; the next start comes from the server.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) await caches.delete(name)
      await self.registration.unregister()
    })(),
  )
})
