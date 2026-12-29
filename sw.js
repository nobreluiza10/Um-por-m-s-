/* Guarda o app no aparelho para funcionar sem internet.
   A cada versão nova publicada, mude o número abaixo. */
const VERSAO = 'um-por-mes-1';
const ARQUIVOS = ['./', 'estilo.css', 'logica.js', 'app.js', 'marcellus.woff2',
  'manifest.webmanifest', 'icones/icone-180.png', 'icones/icone-192.png', 'icones/icone-512.png'];

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(VERSAO)
    .then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', ev => {
  ev.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('um-por-mes-') && k !== VERSAO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', ev => {
  const r = ev.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  ev.respondWith(caches.open(VERSAO).then(c =>
    c.match(r.mode === 'navigate' ? './' : r, { ignoreSearch: true }).then(achou => achou || fetch(r))));
});
