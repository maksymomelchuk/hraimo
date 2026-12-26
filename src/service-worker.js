// The build fills in the two values and writes the result to dist/sw.js (vite.config.ts).
const FILES = __FILES__ // [address, checksum]
const CACHE = 'app-__VERSION__'

// A new version is stored next to the old one and takes over as soon as it is complete. That
// disturbs nobody: file names contain a hash, so a page that is still open keeps finding its own
// files, and only the next start gets the new page.
self.addEventListener('install', (event) => event.waitUntil(download().then(() => self.skipWaiting())))
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

async function download() {
  const cache = await caches.open(CACHE)
  try {
    await Promise.all(
      FILES.map(async ([address, integrity]) => {
        const known = address !== '/' && (await caches.match(address, { ignoreVary: true }))
        // The checksum refuses a page that belongs to another version, or that something on the way has changed.
        const file = known || (await fetch(address, { integrity, priority: 'low', cache: address === '/' ? 'no-store' : 'default' }))
        if (!file.ok) throw new Error(`${address}: ${file.status}`)
        await cache.put(address, file)
      }),
    )
  } catch (error) {
    await caches.delete(CACHE)
    throw error
  }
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

// A page tells that it has started and which script it runs. Old versions go when no page can need them.
self.addEventListener('message', (event) => event.waitUntil(tidy(event.data)))

async function tidy(script) {
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  if (pages.length > 1 || !(await (await caches.open(CACHE)).match(script))) return
  for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name)
}
