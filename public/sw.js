const version = new URL(self.location.href).searchParams.get('v')
const prefix = 'abyss-static-'
const cacheName = prefix + version
self.addEventListener('activate', event => event.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key))))
))
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => new Response(
      '<!doctype html><html lang="tr"><meta name="viewport" content="width=device-width"><title>Abyss</title><h1>Çevrimdışı</h1><p>Oyunu açmak için bağlantını yeniden kur.</p></html>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })))
  } else if (/^\/assets\/[\w-]+-[\w-]{8,}\.(js|css)$/.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName)
      const stored = await cache.match(event.request)
      if (stored) return stored
      const response = await fetch(event.request)
      if (response.ok) await cache.put(event.request, response.clone())
      return response
    })())
  }
})
