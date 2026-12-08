// A versão do cache deve mudar a cada publicação de uma nova versão do aplicativo.
const CACHE_NAME = 'meu-treino-v64'; // Candidata 1.1.53, publicação ainda não autorizada
const FILES_TO_CACHE = ['./', './index.html', './manifest.json', './icons/icon-512.svg', './icons/icon-192-v2.png'];
self.addEventListener('install', event => {
  // Não chamar skipWaiting durante a instalação. A versão anterior continua ativa.
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(FILES_TO_CACHE)));
});
self.addEventListener('message', event => {
  if (event.data?.type !== 'MEU_TREINO_ACTIVATE' || !event.source) return;
  event.waitUntil((async () => {
    const scope = self.registration.scope;
    const clients = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => c.url.startsWith(scope));
    if (clients.some(c => c.id !== event.source.id)) {
      event.source.postMessage({type:'MEU_TREINO_ACTIVATION_DENIED'});
      return;
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Não remover caches de outros aplicativos do mesmo domínio.
    const scope = self.registration.scope;
    for (const name of await caches.keys()) {
      if (name === CACHE_NAME || !/^meu-treino-(?:v\d+|cache-v\d+|pwa-v\d+)$/.test(name)) continue;
      const old = await caches.open(name);
      const keys = await old.keys();
      const owned = keys.filter(request => request.url.startsWith(scope));
      if (!owned.length) continue;
      if (owned.length === keys.length) await caches.delete(name);
      else await Promise.all(owned.map(request => old.delete(request)));
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  const scope = new URL(self.registration.scope);
  const path = url.pathname;
  const isApp = path === scope.pathname || path === scope.pathname + 'index.html';
  const staticApp = FILES_TO_CACHE.some(file => new URL(file, scope).pathname === path);
  if (!isApp && !staticApp) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    // A página pertence à versão ativa, inclusive durante uma atualização pendente.
    const key = isApp ? new URL('./index.html', scope).href : new URL(path, scope.origin).href;
    const saved = await cache.match(key);
    if (saved) return saved;
    const response = await fetch(event.request);
    if (response.ok) await cache.put(key, response.clone());
    return response;
  })());
});
