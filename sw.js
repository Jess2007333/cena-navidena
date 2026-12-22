/* Para publicar una versión nueva basta con cambiar VERSION.
   Primero intenta internet y, si no hay o tarda, usa la copia guardada:
   así el celular nunca se queda pegado en una versión vieja. */
const VERSION = '1';
const PREFIX = 'cena-navidena-';          // el dominio lo comparten otras apps: solo se tocan estas cachés
const CACHE = PREFIX + VERSION;
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await cache.match('./index.html') : undefined);
    const net = fetch(req.url, { cache: 'no-cache' }).then(r => {
      const copy = r.ok && r.clone();
      return copy ? cache.put(req.url.split(/[?#]/)[0], copy).then(() => r) : r;
    });
    e.waitUntil(net.catch(() => {}));
    if (!saved) return net;
    const slow = new Promise(ok => setTimeout(() => ok(saved), 3500));
    return Promise.race([net.then(r => r.ok ? r : saved).catch(() => saved), slow]);
  })());
});
