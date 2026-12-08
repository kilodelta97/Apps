// Service worker del cerebro: la app se instala en el teléfono y abre sin conexión.
// Estrategia: red primero y, si no hay red, la copia guardada. Así una versión nueva se ve en cuanto hay conexión, y sin ella sigue funcionando.
// El nombre de la caché lleva la versión de la app (se sustituye al construir): al subir de versión se descarta la anterior.
const CACHE = 'cerebro-app-0.5.1'
const BASICOS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png']

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE)
    await Promise.all(BASICOS.map((u) => c.add(u).catch(() => {}))) // un archivo que falte no impide instalar
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('cerebro-app-') && k !== CACHE) await caches.delete(k)
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (e) => {
  const q = e.request
  if (q.method !== 'GET') return
  const u = new URL(q.url)
  if (u.origin !== self.location.origin) return // nunca se guardan ni se sirven respuestas de otros orígenes
  e.respondWith((async () => {
    try {
      const r = await fetch(q)
      if (r && r.ok) { const c = await caches.open(CACHE); await c.put(q, r.clone()) }
      return r
    } catch (err) {
      const c = await caches.open(CACHE)
      return (await c.match(q, { ignoreSearch: true })) || (q.mode === 'navigate' ? await c.match('./index.html') : undefined) || Response.error()
    }
  })())
})
