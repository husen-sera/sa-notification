import { initializeApp } from 'firebase/app';
import {
  getMessaging as getFirebaseMessaging,
  getToken as getFirebaseToken,
  onMessage as onFirebaseMessage,
  isSupported as isFirebaseSupported,
} from 'firebase/messaging';

let app = null;
let messaging = null;

// Detect true Safari (not Chrome/Firefox/Edge on iOS/Mac)
export function isSafariBrowser() {
  const ua = navigator.userAgent || '';
  return /^((?!chrome|android|CriOS|FxiOS|EdgA|EdgiOS).)*safari/i.test(ua);
}

// Detect in-app browsers that don't support push
function isInAppBrowser() {
  const ua = navigator.userAgent || '';
  return /Instagram|FBAN|FBAV|Line|WhatsApp|WeChat|MicroMessenger|GSA|DuckDuckGo/i.test(ua);
}

export function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    navigator.standalone === true;
}

export function isCompatibleBrowser() {
  if (isInAppBrowser()) return false;
  if (!('serviceWorker' in navigator)) return false;

  // iOS: only Safari can install as PWA and do push
  if (isIOS()) {
    if (!isSafariBrowser()) return false; // Chrome/Firefox on iOS can't do push
    if (!isStandalone()) return 'ios-needs-install'; // Safari but not installed yet
  }

  return 'Notification' in window;
}

function initializeFirebaseApp() {
  if (app) return app;
  if (isSafariBrowser()) return null; // Safari uses W3C Push, not FCM

  try {
    const config = {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    };

    if (!config.apiKey || !config.projectId) {
      console.warn('[Firebase] Config incomplete');
      return null;
    }

    app = initializeApp(config);
    return app;
  } catch (e) {
    console.error('[Firebase] Init failed:', e);
    return null;
  }
}

export function getMessaging() {
  if (messaging) return messaging;
  if (isSafariBrowser()) return null;

  const firebaseApp = initializeFirebaseApp();
  if (!firebaseApp) return null;

  try {
    messaging = getFirebaseMessaging(firebaseApp);
    return messaging;
  } catch (e) {
    console.error('[Firebase] Messaging init failed:', e);
    return null;
  }
}

export async function getToken(messagingInstance, options) {
  try {
    return await getFirebaseToken(messagingInstance, options);
  } catch (e) {
    console.error('[Firebase] getToken failed:', e);
    return null;
  }
}

export function onMessage(messagingInstance, callback) {
  try {
    return onFirebaseMessage(messagingInstance, callback);
  } catch (e) {
    console.error('[Firebase] onMessage failed:', e);
    return () => {};
  }
}

export async function isSupported() {
  try {
    return await isFirebaseSupported();
  } catch {
    return false;
  }
}
