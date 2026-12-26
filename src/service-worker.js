// The build fills in the two values and writes the result to dist/sw.js (build/service-worker.ts).
const FILES = __FILES__ // [address, checksum]
const CACHE = 'app-__VERSION__'

// A new version is stored next to the old one and takes over as soon as it is complete. That
// disturbs nobody: file names contain a hash, so a page that is still open keeps finding its own
// files, and only the next start gets the new page.
self.addEventListener('install', (event) =>
  event.waitUntil(
    download().then(
      () => self.skipWaiting(),
      async (error) => {
        await caches.delete(CACHE)
        throw error
      },
    ),
  ),
)
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

/** Stores whatever is missing. */
async function download() {
  const cache = await caches.open(CACHE)
  const there = new Set((await cache.keys()).map((request) => new URL(request.url).pathname))
  await Promise.all(
    FILES.map(async ([address, integrity]) => {
      if (there.has(address)) return
      const known = address !== '/' && (await caches.match(address, { ignoreVary: true }))
      // The checksum refuses a page that belongs to another version, or that something on the way has changed.
      const file = known || (await fetch(address, { integrity, priority: 'low', cache: address === '/' ? 'no-store' : 'default' }))
      if (!file.ok) throw new Error(`${address}: ${file.status}`)
      await cache.put(address, file)
    }),
  )
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const { origin, pathname } = new URL(request.url)
  if (request.method !== 'GET' || origin !== location.origin) return
  if (request.mode === 'navigate' ? pathname === '/' : pathname.startsWith('/assets/')) event.respondWith(answer(request))
})

async function answer(request) {
  try {
    const stored = request.mode === 'navigate' ? await (await caches.open(CACHE)).match('/') : await caches.match(request, { ignoreVary: true })
    if (stored) return stored
  } catch {
    // Storage is broken: the network still works.
  }
  return fetch(request)
}

// A page tells that it has started and which script it runs. The phone may have thrown stored files
// away while the worker stayed: nobody else would ever bring them back.
self.addEventListener('message', (event) =>
  event.waitUntil(
    download()
      .then(() => tidy(event.data))
      .catch(() => {}), // The next start tries again.
  ),
)

/** Removes old versions when no page can need them. */
async function tidy(script) {
  const names = await caches.keys()
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  if (pages.length > 1 || !(await (await caches.open(CACHE)).match(script))) return
  // One of the names may be the storage that a newer version is filling. The names were read first,
  // so whoever owns one of them can be seen here by now.
  if (self.registration.installing || self.registration.waiting) return
  for (const name of names) if (name !== CACHE) await caches.delete(name)
}
