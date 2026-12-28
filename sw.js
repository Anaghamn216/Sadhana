/* Cache first: after one visit the whole app opens with no internet.
   Change CACHE whenever any file changes, so installed copies update. */
const CACHE = 'sadhana-v2.0.0';
const FILES = ['./', 'index.html', 'manifest.json', 'css/styles.css',
  ...['util', 'i18n', 'i18n-kn', 'store', 'ui', 'security', 'backup', 'brain', 'coach', 'app'].map(n => `js/${n}.js`),
  ...['home', 'myday', 'tasks', 'brain', 'mind', 'habits', 'goals', 'journal', 'focus', 'coach', 'insights', 'more', 'settings', 'history', 'data'].map(n => `js/pages/${n}.js`),
  'icons/icon-32.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE)
  .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
  .then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith('sadhana-') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(e.request, { ignoreSearch: true })
      || (e.request.mode === 'navigate' ? await cache.match('index.html') : null);
    return hit || fetch(e.request);
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then(w => w[0] ? w[0].focus() : clients.openWindow('./index.html')));
});
