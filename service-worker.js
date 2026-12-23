const CACHE_NAME = 'act-clinical-v9';
const ASSETS = [
    './',
    './index.html',
    './styles/main.css',
    './app.js',
    './manifest.json',
    './vendor/anime.min.js',
    './vendor/lucide.min.js',
    './core/state.js',
    './core/sessionio.js',
    './core/arroyo.js',
    './core/back.js',
    './core/audio.js',
    './core/animations.js',
    './core/security.js',
    './data/config.js',
    './ui/arte.js',
    './ui/utils.js',
    './ui/shell.js',
    './modules/hexaflex.js',
    './modules/abrirse.js',
    './modules/presente.js',
    './modules/importa.js',
    './modules/analisis.js',
    './modules/resumen.js',
    './modules/sos.js',
    './modules/estres.js',
    './assets/orilla.svg',
    './fonts/outfit-latin-400-normal.woff2',
    './fonts/outfit-latin-600-normal.woff2',
    './fonts/outfit-latin-700-normal.woff2',
    './fonts/outfit-latin-800-normal.woff2',
    './icons/icon-192.png',
    './icons/icon-512.png'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(ASSETS))
            // No skipWaiting here: the page asks first (banner "Nueva versión"),
            // so an update never reloads the app in the middle of a session.
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys.filter(key => key !== CACHE_NAME && key !== 'google-fonts')
                    .map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);

    // Cache Google Fonts
    if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
        event.respondWith(
            caches.open('google-fonts').then(cache => {
                return cache.match(event.request).then(response => {
                    return response || fetch(event.request).then(networkResponse => {
                        if (networkResponse.ok) cache.put(event.request, networkResponse.clone());
                        return networkResponse;
                    });
                });
            })
        );
        return;
    }

    event.respondWith(
        caches.match(event.request).then(cachedResponse => {
            const fetchPromise = fetch(event.request).then(networkResponse => {
                // Check if we received a valid response
                if (networkResponse && networkResponse.ok && url.origin === self.location.origin) {
                    // Clone before handing the response over: once the page reads the
                    // body it can no longer be cloned and the update was lost.
                    const copy = networkResponse.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
                }
                return networkResponse;
            }).catch(() => (event.request.mode === 'navigate'
                ? caches.match('./index.html')
                : Response.error()));
            
            // Return cached response immediately if available, while fetching in background
            return cachedResponse || fetchPromise;
        })
    );
});

self.addEventListener('message', event => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});
