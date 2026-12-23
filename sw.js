/* Service worker — Cotizador ING. Página: primero la red (así llegan las versiones nuevas) y, sin conexión, la copia guardada.
   Datos (Supabase, UF): siempre por la red, nunca en caché. */
const CACHE = 'cotizador-20261223-1300';
const CORE = ['./', './index.html', './manifest.webmanifest', './logo-ing.png', './isotipo-ing.png', './cot-192.png', './cot-512.png'];
// Librerías del PDF (pedido 2026-11-30: «no se pudo cargar html2pdf.bundle.min.js»). Se guardan al instalar y se sirven primero
// desde la copia guardada, así Ver PDF / Guardar PDF funcionan aunque la red falle en ese momento. Cambian solo con un nuevo CACHE.
const LIBS = ['./html2pdf.bundle.min.js', './pdfjs.min.js', './pdfjs.worker.min.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.concat(LIBS)))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cotizador-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;   // API y servicios externos: directo a la red
  if (LIBS.some(l => u.pathname.endsWith(l.slice(1)))) {
    e.respondWith(caches.match(r, {ignoreSearch: true}).then(m => m || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })));
    return;
  }
  e.respondWith(fetch(r, {cache: 'no-store'}).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r).then(m => m || (r.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));   // la página de respaldo solo para navegar, no en lugar de un script
});
