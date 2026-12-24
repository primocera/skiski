// The app: fresh from the network when online, from the cache when not. Large rep-check files: from the cache first.
const CACHE = 'lacne-1798154310', COACH = 'lacne-coach-1';   // COACH is filled by js/app.js, which shows the progress
const FILES = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'icon-192.png', 'LICENSES.txt', 'img/lake.webp', 'img/lake-m.webp',
  ...['app', 'anatomy', 'ascent', 'climb', 'body', 'card', 'charts', 'core', 'data', 'demo', 'engine', 'gpx', 'gym', 'metrics', 'offer', 'pages', 'qrcode', 'sheets', 'theme'].map(f => `js/${f}.js`),
  ...['geist-latin', 'geist-latin-ext', 'geist-mono-latin', 'geist-mono-latin-ext', 'barlow-latin-600-normal', 'barlow-latin-ext-600-normal', 'barlow-condensed-latin-700-normal', 'barlow-condensed-latin-ext-700-normal', 'marcellus-latin', 'marcellus-latin-ext'].map(f => `fonts/${f}.woff2`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('lacne-') && k !== CACHE && k !== COACH).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const big = e.request.url.includes('/vendor/'), stored = () => caches.match(e.request, { ignoreSearch: true });
  const net = () => fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok && r.status === 200) { const copy = r.clone(); e.waitUntil(caches.open(big ? COACH : CACHE).then(c => c.put(e.request, copy))); } return r; });
  e.respondWith(big ? stored().then(r => r || net()) : net().catch(() => stored().then(r => r || Response.error())));
});
