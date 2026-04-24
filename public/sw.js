// Service Worker for sa-notification
// Dual approach: Web Push (VAPID) for all browsers + FCM as optional enhancement

let firebaseInitialized = false;

// --- Firebase SDK (optional, for FCM on Chrome/Firefox/Edge) ---
try {
  if (typeof importScripts !== 'undefined') {
    importScripts('https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js');
    importScripts('https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js');
  }
} catch (e) {
  console.warn('[SW] Firebase scripts not loaded:', e.message);
}

// Firebase config — replaced at build time by Vite plugin
const firebaseConfig = {
  apiKey: '__VITE_FIREBASE_API_KEY__',
  authDomain: '__VITE_FIREBASE_AUTH_DOMAIN__',
  projectId: '__VITE_FIREBASE_PROJECT_ID__',
  storageBucket: '__VITE_FIREBASE_STORAGE_BUCKET__',
  messagingSenderId: '__VITE_FIREBASE_MESSAGING_SENDER_ID__',
  appId: '__VITE_FIREBASE_APP_ID__',
};

// Initialize Firebase if SDK loaded and config is present
try {
  if (typeof firebase !== 'undefined' && firebaseConfig.apiKey && firebase.apps.length === 0) {
    firebase.initializeApp(firebaseConfig);
    firebase.messaging();
    firebaseInitialized = true;
    console.log('[SW] Firebase initialized');
  } else if (typeof firebase !== 'undefined' && firebase.apps.length > 0) {
    firebaseInitialized = true;
  }
} catch (e) {
  console.warn('[SW] Firebase init failed (Web Push will handle notifications):', e.message);
}

// --- skipWaiting on message ---
self.addEventListener('message', (event) => {
  if (event.data?.action === 'skipWaiting') {
    self.skipWaiting();
  }
});

// --- FCM background message handler (optional, Chrome/Firefox/Edge) ---
if (firebaseInitialized) {
  try {
    const messaging = firebase.messaging();
    messaging.onBackgroundMessage((payload) => {
      console.log('[SW] FCM background message:', payload);
      const title = payload.data?.title || payload.notification?.title || 'Notification';
      const options = {
        body: payload.data?.body || payload.notification?.body || '',
        icon: '/images/icon-192.png',
        badge: '/images/icon-192.png',
        tag: 'fcm-notification',
        requireInteraction: true,
        data: payload.data || {},
      };
      return self.registration.showNotification(title, options);
    });
  } catch (e) {
    console.error('[SW] FCM background handler error:', e);
  }
}

// --- W3C Push API handler (primary — works on ALL browsers) ---
self.addEventListener('push', (event) => {
  if (!event.data) return;

  try {
    const data = event.data.json();
    const title = data.title || 'Notification';
    const options = {
      body: data.body || '',
      icon: '/images/icon-192.png',
      badge: '/images/icon-192.png',
      tag: 'web-push-notification',
      requireInteraction: true,
      data: data,
    };

    event.waitUntil(
      Promise.all([
        self.registration.showNotification(title, options),
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cls) => {
          for (const client of cls) {
            client.postMessage({ type: 'push-received', title, body: data.body || '' });
          }
        }),
      ])
    );
  } catch (e) {
    console.error('[SW] Push event error:', e);
  }
});

// --- Notification click handler ---
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'close') return;

  const url = event.notification.data?.url || '/';

  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.includes(self.location.origin)) {
            return client.focus();
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(url);
        }
      })
  );
});

// Activate immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});
