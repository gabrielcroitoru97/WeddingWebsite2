/* Service Worker for Sasha & Gabriel Wedding Weekend (/weekend)
 * Designed for spotty signal inside Cartagena's Walled City walls:
 * - Precaches the core app shell, /weekend route, manifest, and icons
 * - Caches built Vite CSS/JS bundles and Leaflet assets on first load
 * - Serves offline cached shell on navigation requests when network drops
 */

const CACHE_NAME = 'sg-cartagena-weekend-v11';
const TILE_CACHE_NAME = 'sg-cartagena-tiles-v2';

const PRECACHE_URLS = [
  '/',
  '/weekend',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        return Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => null)
          )
        );
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME && key !== TILE_CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Skip Supabase API requests so RSVP/Admin always reflect live DB when online
  if (url.hostname.includes('supabase.co')) {
    return;
  }

  // Navigation requests (e.g., /weekend, /): Network first with fast fallback to cached shell
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(new Request(request.url, { cache: 'no-cache' }))
        .then((response) => {
          if (response && response.ok) {
            const copyForIndex = response.clone();
            const copyForUrl = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put('/index.html', copyForIndex);
              cache.put(request, copyForUrl);
            });
          }
          return response;
        })
        .catch(async () => {
          const cachedExact = await caches.match(request);
          if (cachedExact) return cachedExact;
          const cachedWeekend = await caches.match('/weekend');
          if (cachedWeekend) return cachedWeekend;
          const cachedIndex = await caches.match('/index.html');
          if (cachedIndex) return cachedIndex;
          return caches.match('/');
        })
    );
    return;
  }

  // Map tiles (OpenStreetMap): Cache-first to save data & work offline inside Walled City
  if (url.hostname.includes('tile.openstreetmap.org')) {
    event.respondWith(
      caches.open(TILE_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            cache.put(request, response.clone());
          }
          return response;
        } catch {
          return new Response('', { status: 408, statusText: 'Offline tile unavailable' });
        }
      })
    );
    return;
  }

  // Same-origin static assets (JS, CSS, fonts, images) & Google Fonts
  if (
    url.origin === self.location.origin ||
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com')
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        const fetchPromise = fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.ok) {
              cache.put(request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => null);

        // Serve cached immediately if available, update in background (stale-while-revalidate)
        if (cached) {
          event.waitUntil(fetchPromise);
          return cached;
        }

        const networkResponse = await fetchPromise;
        if (networkResponse) return networkResponse;

        return new Response('Offline', { status: 503, statusText: 'Offline' });
      })
    );
  }
});

