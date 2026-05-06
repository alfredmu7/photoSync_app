// public/sw.js
const CACHE_NAME = 'photosync-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/favico_photosync.png',
  '/manifest.json'
];

// Instalación: Guarda los archivos básicos en caché
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
});

// Estrategia: Primero intenta Red, si falla usa Caché (Network First)
// Esto es ideal para tu app porque queremos la última versión si hay señal
self.addEventListener('fetch', (event) => {
  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match(event.request);
    })
  );
});