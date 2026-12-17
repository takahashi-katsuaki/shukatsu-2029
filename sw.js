const CACHE_NAME = 'careerpath29-__BUILD_VERSION__';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './pet.js',
  './sync.js',
  './excel.js',
  './scout.js',
  './app.js',
  './manifest.webmanifest',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/chara/lv1.png',
  './icons/chara/lv2.png',
  './icons/chara/lv3.png',
  './icons/chara/lv4.png',
  './icons/chara/lv5.png',
  './icons/chara/lv6.png',
  './icons/chara/lv7.png',
  './icons/chara/lv8.png',
  './icons/chara/lv9.png',
  './icons/chara/lv10.png',
  './icons/chara/lv1_face.png',
  './icons/chara/lv2_face.png',
  './icons/chara/lv3_face.png',
  './icons/chara/lv4_face.png',
  './icons/chara/lv5_face.png',
  './icons/chara/lv6_face.png',
  './icons/chara/lv7_face.png',
  './icons/chara/lv8_face.png',
  './icons/chara/lv9_face.png',
  './icons/chara/lv10_face.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  // Activate immediately so GitHub updates apply to iPhone right away
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Network-First strategy: always pulls fresh GitHub Pages deploy when online,
// falls back to cache instantly when offline (e.g., on the subway)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // Never serve version.json from cache so OTA update check is always accurate
  if (url.pathname.endsWith('/version.json') || url.pathname.endsWith('version.json')) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }).catch(() => caches.match(event.request)));
    return;
  }

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

// Web Push Notification handler (iOS 16.4+ Home Screen PWA & Desktop)
self.addEventListener('push', (event) => {
  const fallback = {
    title: '【キャリパス29】締切リマインド',
    body: '志望企業の締切が近づいています。スワイプで提出確認しましょう！',
    url: './#swipe'
  };
  let data = fallback;
  if (event.data) {
    try {
      data = { ...fallback, ...event.data.json() };
    } catch {
      data.body = event.data.text() || fallback.body;
    }
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: './icons/icon-192.png',
      badge: './icons/icon-192.png',
      tag: data.tag || 'careerpath29-reminder',
      renotify: true,
      data: { url: data.url }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
