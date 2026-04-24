import express from 'express';
import cors from 'cors';
import webpush from 'web-push';
import admin from 'firebase-admin';
import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { config } from 'dotenv';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load .env from project root
config({ path: resolve(__dirname, '../.env') });

const app = express();
app.use(cors());
app.use(express.json());

// --- In-memory stores (replace with DB in production) ---
const fcmTokens = new Set();
const webPushSubscriptions = new Map(); // endpoint -> { endpoint, keys }

// --- VAPID setup for Web Push (Safari) ---
const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY || process.env.VITE_FIREBASE_VAPID_KEY;
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY;
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:support@searcharray.com';

if (VAPID_PUBLIC && VAPID_PRIVATE) {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);
  console.log('[Server] VAPID configured for Web Push (Safari)');
} else {
  console.warn('[Server] VAPID keys missing — Web Push (Safari) will not work');
}

// --- Firebase Admin SDK setup (for FCM to Chrome/Firefox/Edge) ---
let firebaseInitialized = false;
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT;

if (serviceAccountPath) {
  const absPath = resolve(__dirname, '..', serviceAccountPath);
  // Also try the path as-is (absolute)
  const tryPaths = [absPath, serviceAccountPath];

  for (const p of tryPaths) {
    if (existsSync(p)) {
      try {
        const serviceAccount = JSON.parse(readFileSync(p, 'utf-8'));
        admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
        firebaseInitialized = true;
        console.log('[Server] Firebase Admin SDK initialized');
        break;
      } catch (e) {
        console.error('[Server] Firebase Admin init failed:', e.message);
      }
    }
  }

  if (!firebaseInitialized) {
    console.warn('[Server] Firebase service account file not found at:', serviceAccountPath);
  }
} else {
  console.warn('[Server] FIREBASE_SERVICE_ACCOUNT not set — FCM sending disabled');
}

// ===================== API Routes =====================

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    fcm_enabled: firebaseInitialized,
    webpush_enabled: !!(VAPID_PUBLIC && VAPID_PRIVATE),
    subscribers: { fcm: fcmTokens.size, webpush: webPushSubscriptions.size },
  });
});

// Save FCM token (Chrome/Firefox/Edge)
app.post('/api/subscribe/fcm', (req, res) => {
  const { fcm_token } = req.body;
  if (!fcm_token) {
    return res.status(400).json({ success: false, error: 'fcm_token required' });
  }
  fcmTokens.add(fcm_token);
  console.log(`[FCM] Token saved (${fcmTokens.size} total)`);
  res.json({ success: true });
});

// Save Web Push subscription (Safari)
app.post('/api/subscribe/webpush', (req, res) => {
  const { subscription } = req.body;
  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
    return res.status(400).json({ success: false, error: 'Invalid subscription object' });
  }
  webPushSubscriptions.set(subscription.endpoint, subscription);
  console.log(`[WebPush] Subscription saved (${webPushSubscriptions.size} total)`);
  res.json({ success: true });
});

// Send notification to all subscribers
app.post('/api/send', async (req, res) => {
  const { title, body } = req.body;
  if (!title) {
    return res.status(400).json({ success: false, error: 'title required' });
  }

  let fcmSent = 0;
  let webpushSent = 0;
  const errors = [];

  // Send via FCM (Chrome/Firefox/Edge)
  if (firebaseInitialized && fcmTokens.size > 0) {
    const tokens = [...fcmTokens];
    for (const token of tokens) {
      try {
        await admin.messaging().send({
          token,
          data: { title, body: body || '' },
        });
        fcmSent++;
      } catch (e) {
        console.error('[FCM] Send error:', e.message);
        // Remove invalid tokens
        if (e.code === 'messaging/registration-token-not-registered') {
          fcmTokens.delete(token);
        }
        errors.push({ type: 'fcm', error: e.message });
      }
    }
  }

  // Send via Web Push (Safari)
  if (VAPID_PUBLIC && VAPID_PRIVATE && webPushSubscriptions.size > 0) {
    const payload = JSON.stringify({ title, body: body || '' });
    const subs = [...webPushSubscriptions.values()];

    for (const sub of subs) {
      try {
        await webpush.sendNotification(sub, payload);
        webpushSent++;
      } catch (e) {
        console.error('[WebPush] Send error:', e.message);
        // Remove expired/invalid subscriptions
        if (e.statusCode === 404 || e.statusCode === 410) {
          webPushSubscriptions.delete(sub.endpoint);
        }
        errors.push({ type: 'webpush', error: e.message });
      }
    }
  }

  console.log(`[Send] FCM: ${fcmSent}, WebPush: ${webpushSent}, Errors: ${errors.length}`);

  res.json({
    success: true,
    fcm_sent: fcmSent,
    webpush_sent: webpushSent,
    errors: errors.length > 0 ? errors : undefined,
  });
});

// List subscribers (for debugging)
app.get('/api/subscribers', (req, res) => {
  res.json({
    fcm: [...fcmTokens].map((t) => t.slice(0, 20) + '...'),
    webpush: [...webPushSubscriptions.keys()].map((e) => e.slice(0, 60) + '...'),
  });
});

// --- Serve built frontend in production ---
const distPath = resolve(__dirname, '../dist');
if (existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(resolve(distPath, 'index.html'));
  });
  console.log('[Server] Serving frontend from dist/');
}

// --- Start server ---
const PORT = process.env.PORT || process.env.API_PORT || 3100;
app.listen(PORT, () => {
  console.log(`[Server] Running on http://localhost:${PORT}`);
  console.log(`[Server] FCM: ${firebaseInitialized ? 'enabled' : 'disabled'}`);
  console.log(`[Server] Web Push (Safari): ${VAPID_PUBLIC && VAPID_PRIVATE ? 'enabled' : 'disabled'}`);
});
