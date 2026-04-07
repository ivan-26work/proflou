// ============================================================
// PROFlOU — SERVICE WORKER
// Cache + Notifications
// ============================================================

const CACHE_NAME = 'proflou-v1';
const CACHE_STATIC = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './manifest.json',
  './images/logo.png'
];

// ============================================================
// INSTALL
// ============================================================
self.addEventListener('install', event => {
  console.log('[SW] Installation...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('[SW] Mise en cache des ressources');
        return cache.addAll(CACHE_STATIC);
      })
      .then(() => self.skipWaiting())
  );
});

// ============================================================
// ACTIVATE
// ============================================================
self.addEventListener('activate', event => {
  console.log('[SW] Activation...');
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => {
            console.log('[SW] Suppression ancien cache:', key);
            return caches.delete(key);
          })
      );
    }).then(() => self.clients.claim())
  );
});

// ============================================================
// FETCH
// ============================================================
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  if (event.request.url.includes('googleapis.com')) return;
  if (event.request.url.includes('gstatic.com')) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(cache => {
      return cache.match(event.request).then(cached => {
        const fetchPromise = fetch(event.request)
          .then(response => {
            if (response && response.status === 200 && response.type === 'basic') {
              cache.put(event.request, response.clone());
            }
            return response;
          })
          .catch(err => {
            console.warn('[SW] Erreur fetch:', err);
            return cached || null;
          });

        return cached || fetchPromise;
      });
    })
  );
});

// ============================================================
// NOTIFICATION
// ============================================================
self.addEventListener('message', event => {
  if (!event.data) return;

  if (event.data.type === 'IMAGE_DOWNLOADED') {
    const options = {
      body: 'Votre image floutée a été téléchargée avec succès !',
      icon: './images/logo.png',
      badge: './images/logo.png',
      tag: 'proflou-download',
      renotify: true,
      vibrate: [200, 100, 200],
      data: { url: './index.html' },
      actions: [
        { action: 'open', title: '📂 Ouvrir' },
        { action: 'dismiss', title: '❌ Ignorer' }
      ]
    };

    self.registration.showNotification('✅ Image téléchargée', options);
  }
});

// ============================================================
// NOTIFICATION CLICK
// ============================================================
self.addEventListener('notificationclick', event => {
  const notification = event.notification;
  const action = event.action;
  
  notification.close();

  if (action === 'dismiss') return;

  const targetUrl = notification.data?.url || './index.html';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(clients => {
        const existingClient = clients.find(client => 
          client.url.includes('index.html') || client.url.endsWith('/')
        );

        if (existingClient) {
          existingClient.focus();
        } else {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});

// ============================================================
// PUSH
// ============================================================
self.addEventListener('push', event => {
  if (!event.data) return;

  let data = {};
  try {
    data = event.data.json();
  } catch (e) {
    data = { body: event.data.text() };
  }

  const options = {
    body: data.body || 'Nouvelle image disponible',
    icon: './images/logo.png',
    badge: './images/logo.png',
    tag: 'proflou-push',
    data: { url: data.url || './index.html' },
    vibrate: [200, 100, 200],
    actions: [
      { action: 'open', title: '📂 Ouvrir' },
      { action: 'dismiss', title: '❌ Ignorer' }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'ProFlou', options)
  );
});