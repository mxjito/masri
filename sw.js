// Offline mode. Pages: network first (updates arrive), cached copy when offline.
// Files under assets/ have hashed names: cache first is safe.
const C = 'masri-v1'
const SHELL = ['./', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png']

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(C)
  await c.addAll(SHELL)
  const html = await (await c.match('./')).text()
  await c.addAll([...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map(m => m[1]))
  await self.skipWaiting()
})()))
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))

const keep = (req, res) => { if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(C).then(c => c.put(req, copy)) } return res }
self.addEventListener('fetch', e => {
  const r = e.request
  if (r.method !== 'GET' || new URL(r.url).pathname.includes('/api/')) return
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => keep('./', res)).catch(() => caches.match('./')))
    return
  }
  // shortcut: old hashed assets stay in the cache after an update (a few hundred KB), clean up if it ever matters
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => keep(r, res))))
})
