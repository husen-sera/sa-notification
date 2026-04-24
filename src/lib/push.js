import { getMessaging, getToken } from './firebase';

// Convert VAPID base64url key to Uint8Array for PushManager.subscribe()
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

// Register the service worker
export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    throw new Error('Service workers not supported');
  }

  const registration = await navigator.serviceWorker.register('/sw.js');

  // Handle updates
  registration.addEventListener('updatefound', () => {
    const newWorker = registration.installing;
    newWorker?.addEventListener('statechange', () => {
      if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
        newWorker.postMessage({ action: 'skipWaiting' });
      }
    });
  });

  return registration;
}

// Subscribe using W3C Push API + VAPID (works on ALL browsers)
async function subscribeWebPush() {
  const registration = await navigator.serviceWorker.ready;
  const vapidKey = import.meta.env.VITE_VAPID_PUBLIC_KEY || import.meta.env.VITE_FIREBASE_VAPID_KEY;

  if (!vapidKey) {
    throw new Error('VAPID key not configured');
  }

  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapidKey),
  });

  const response = await fetch('/api/subscribe/webpush', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscription: subscription.toJSON() }),
  });

  if (!response.ok) {
    throw new Error(`Failed to save subscription: ${response.status}`);
  }

  return { type: 'webpush', subscription };
}

// Subscribe using FCM (Chrome/Firefox/Edge only, requires Firebase service account on server)
async function subscribeFCM() {
  const messaging = getMessaging();
  if (!messaging) return null;

  const fcmVapidKey = import.meta.env.VITE_FCM_VAPID_KEY;
  if (!fcmVapidKey) return null;

  const token = await getToken(messaging, { vapidKey: fcmVapidKey });
  if (!token) return null;

  const response = await fetch('/api/subscribe/fcm', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fcm_token: token }),
  });

  if (!response.ok) return null;

  return { type: 'fcm', token };
}

// Main subscribe — tries FCM first (optional), always falls back to Web Push (universal)
export async function subscribe() {
  // Try FCM for Chrome/Firefox/Edge (non-blocking — if it fails, Web Push handles it)
  try {
    const fcmResult = await subscribeFCM();
    if (fcmResult) {
      // Also subscribe Web Push so server can reach this client via either channel
      try { await subscribeWebPush(); } catch { /* ok, FCM is enough */ }
      return fcmResult;
    }
  } catch {
    // FCM not available, fall through to Web Push
  }

  // Web Push (VAPID) — works on all browsers including Safari
  return subscribeWebPush();
}

// Check current subscription status
export async function getSubscriptionStatus() {
  if (!('serviceWorker' in navigator)) return { subscribed: false, reason: 'no-sw' };
  if (!('Notification' in window)) return { subscribed: false, reason: 'no-notification-api' };

  const permission = Notification.permission;
  if (permission === 'denied') return { subscribed: false, reason: 'denied' };
  if (permission === 'default') return { subscribed: false, reason: 'not-asked' };

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      return { subscribed: true, type: 'webpush' };
    }
  } catch {
    // Fall through
  }

  return { subscribed: false, reason: 'no-subscription' };
}
