/* LifeSync Service Worker — Safe Offline Shell (never caches OAuth, Supabase, or API calls) */
const CACHE_NAME = 'lifesync-shell-v2'
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.png',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
]

self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key => key !== CACHE_NAME)
            .map(key => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

function shouldBypass(request) {
  if (request.method !== 'GET') return true
  const url = new URL(request.url)
  // Never intercept cross-origin requests (Supabase, Google OAuth, Pinterest images, fonts)
  if (url.origin !== self.location.origin) return true
  // Never intercept API, OAuth bridge, or assetlinks verification
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname.startsWith('/.well-known/')
  ) {
    return true
  }
  // Never serve cached HTML over OAuth return parameters
  if (url.searchParams.has('code') || url.searchParams.has('error') || url.searchParams.has('access_token')) {
    return true
  }
  return false
}

self.addEventListener('fetch', event => {
  const { request } = event
  if (shouldBypass(request)) return

  // Network-first for HTML page navigations so updates ship immediately and offline still opens app
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone()
            void caches.open(CACHE_NAME).then(cache => cache.put('/index.html', copy))
          }
          return response
        })
        .catch(() => caches.match('/index.html').then(hit => hit || caches.match('/'))),
    )
    return
  }

  // Stale-while-revalidate for static same-origin assets (JS/CSS/icons/SVG)
  event.respondWith(
    caches.match(request).then(cached => {
      const networkFetch = fetch(request)
        .then(response => {
          if (response.ok && response.type === 'basic') {
            const copy = response.clone()
            void caches.open(CACHE_NAME).then(cache => cache.put(request, copy))
          }
          return response
        })
        .catch(() => cached)
      return cached || networkFetch
    }),
  )
})
