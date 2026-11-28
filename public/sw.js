/*
 * St. Thomas Church, Mangalassery — offline shell.
 *
 * The app's own build files are served cache-first — their names change with
 * every build, so a cached copy is never out of date. Photographs are shown
 * from the cache and refreshed behind it, because the parish replaces them
 * under the same names. Pages are network-first so parish notices are never
 * stale. Nothing under /api or /admin is ever cached.
 *
 * A file whose name carries no build hash (the development server's) is never
 * cached at all: that is what once kept an old dashboard in a browser for days.
 */
const VERSION = 'stc-v3'
const ASSETS = `${VERSION}-assets`
const PAGES = `${VERSION}-pages`
const OFFLINE_URL = '/'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(ASSETS)
      .then((cache) => cache.addAll(['/icon.svg', '/icon-192.png', '/manifest.webmanifest']))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  )
})

function cacheable(url) {
  return (
    url.origin === self.location.origin &&
    !url.pathname.startsWith('/api') &&
    !url.pathname.startsWith('/admin')
  )
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (!cacheable(url) && url.origin === self.location.origin) return

  // Built files carry a content hash in their name; without one it may change.
  const isBuild = url.pathname.startsWith('/_next/static/')
  const hashed = /[.-][0-9a-f]{8,}\.(js|css|woff2?)$/.test(url.pathname) || url.pathname.includes('/media/')
  if (isBuild && !hashed) return

  if (isBuild) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone()
              caches.open(ASSETS).then((cache) => cache.put(request, copy))
            }
            return response
          }),
      ),
    )
    return
  }

  const isMedia =
    url.pathname.startsWith('/images/') ||
    url.pathname.startsWith('/uploads/') ||
    /\.(svg|png|jpe?g|webp|avif|ico|woff2?)$/.test(url.pathname)

  if (isMedia) {
    // the cached copy at once, a fresh one fetched behind it for next time
    event.respondWith(
      caches.open(ASSETS).then((cache) =>
        cache.match(request).then((hit) => {
          const fresh = fetch(request)
            .then((response) => {
              if (response.ok) cache.put(request, response.clone())
              return response
            })
            .catch(() => hit)
          return hit || fresh
        }),
      ),
    )
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches.open(PAGES).then((cache) => cache.put(request, copy))
          return response
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match(OFFLINE_URL))),
    )
  }
})
