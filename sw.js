const CACHE_NAME = 'elegant-pos-v1';
const URLS_TO_CACHE = [
  '/',
  '/index.html',
  // We can add specific build assets here if known, 
  // but the runtime caching below handles dynamic Vite chunks better.
];

// Install Event: Cache Core Assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('Opened cache');
      return cache.addAll(URLS_TO_CACHE);
    })
  );
});

// Activate Event: Cleanup Old Caches
self.addEventListener('activate', (event) => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Fetch Event: Stale-While-Revalidate Strategy
self.addEventListener('fetch', (event) => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') return;

  // For external images (Product images), try cache first, then network, then cache the result
  // For app assets, use Stale-While-Revalidate
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.match(event.request).then((response) => {
        const fetchPromise = fetch(event.request).then((networkResponse) => {
          // Check if valid response
          if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic' && networkResponse.type !== 'cors') {
            return networkResponse;
          }

          // Cache the new response
          cache.put(event.request, networkResponse.clone());
          return networkResponse;
        }).catch(() => {
            // Network failed, if we have no cache, we might want to return a fallback here
            // But since we returned cache.match first, specific fallback logic goes if both fail
        });

        // Return cached response immediately if available, otherwise wait for network
        return response || fetchPromise;
      });
    })
  );
});