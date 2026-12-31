// Keeps a copy of the game on the device so it opens offline. Change V when files change.
const V = 'ss-6';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icons/fort-180.png', 'apple-touch-icon.png', 'icons/fort-192.png', 'icons/fort-512.png', 'library/index.json', 'vendor/three.module.min.js', 'vendor/three.core.min.js', ...['main', 'util', 'data', 'world', 'models', 'fx', 'build', 'ballistics', 'sensors', 'units', 'air', 'systems', 'defense', 'saves', 'craft', 'village', 'scene', 'extras', 'net', 'nav', 'hud', 'under', 'more', 'graph', 'library', 'game', 'control', 'ui', 'features'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// Fresh copy first, stored copy when there is no network.
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(V).then(s => s.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); });
