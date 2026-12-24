// Fresh from the network when online, from the cache when not.
const CACHE = 'rudolf-1798139904';
const FILES = [
 "./",
 "fonts.css",
 "fonts/fredoka-latin.woff2",
 "fonts/fredoka-latin-ext.woff2",
 "fonts/nunito-latin.woff2",
 "fonts/nunito-latin-ext.woff2",
 "icon.png",
 "index.html",
 "manifest.webmanifest",
 "src/audio.js",
 "src/chars.js",
 "src/fx.js",
 "src/game.js",
 "src/globe.js",
 "src/hub.js",
 "src/kit.js",
 "src/main.js",
 "src/post.js",
 "src/rig.js",
 "src/shared.js",
 "src/sky.js",
 "src/ui.css",
 "src/ui.js",
 "vendor/jsm/postprocessing/EffectComposer.js",
 "vendor/jsm/postprocessing/MaskPass.js",
 "vendor/jsm/postprocessing/OutputPass.js",
 "vendor/jsm/postprocessing/Pass.js",
 "vendor/jsm/postprocessing/RenderPass.js",
 "vendor/jsm/postprocessing/ShaderPass.js",
 "vendor/jsm/postprocessing/UnrealBloomPass.js",
 "vendor/jsm/shaders/CopyShader.js",
 "vendor/jsm/shaders/LuminosityHighPassShader.js",
 "vendor/jsm/shaders/OutputShader.js",
 "vendor/jsm/utils/BufferGeometryUtils.js",
 "vendor/three.module.min.js"
];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('rudolf-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && e.request.url.startsWith(self.registration.scope)) e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error()))); });
