// Service worker de Minijuegos: permite instalar la página como app
// y abrir la lista aunque no haya conexión.
// Estrategia "primero la red": siempre muestra la versión más nueva y,
// si no hay internet, usa la última copia guardada.
var CACHE = 'minijuegos-v1';
var ARCHIVOS = [
  './',
  './css/estilos.css',
  './js/app.js',
  './favicon.svg',
  './manifest.webmanifest',
  './img/icono-192.png',
  './img/icono-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARCHIVOS); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (claves) {
      return Promise.all(claves.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  e.respondWith(
    fetch(req).then(function (res) {
      if (res.ok) {
        var copia = res.clone();
        var clave = req.mode === 'navigate' ? './' : req;
        caches.open(CACHE).then(function (c) { c.put(clave, copia); });
      }
      return res;
    }).catch(function () {
      return caches.match(req.mode === 'navigate' ? './' : req, { ignoreSearch: true });
    })
  );
});
