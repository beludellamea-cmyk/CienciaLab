// Service worker: guarda todo el sitio la primera vez para que funcione sin Internet.
const CACHE = 'cienciolab3d-1796159690269';
const FILES = ["./","./app.js","./assets/fotos/README.md","./assets/fotos/fotos.js","./fonts/dela-gothic-one-latin-400-normal.woff2","./fonts/m-plus-rounded-1c-latin-400-normal.woff2","./fonts/m-plus-rounded-1c-latin-700-normal.woff2","./fonts/m-plus-rounded-1c-latin-800-normal.woff2","./icon.svg","./index.html","./manifest.webmanifest","./style.css"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then((r) => r || fetch(e.request).catch(() => caches.match('./'))));
});
