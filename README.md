# SA Notification

Cross-browser Web Push notification demo — works on Safari (macOS + iOS PWA), Chrome, Firefox, and Edge.

## Features

- **Web Push (VAPID)** — universal, works on all modern browsers
- **FCM** — optional additional channel for Chrome/Firefox/Edge
- **PWA** — installable on iOS for Safari push support
- **In-app toast** — shows notifications on the page when open

## Quick Start

```bash
npm install
cp .env.example .env  # fill in your VAPID keys
npm run build
npm start             # serves frontend + API on :3100
```

Generate VAPID keys:
```bash
npx web-push generate-vapid-keys
```

## Deployment (Sevalla / Render / Railway)

**Build Command:** `npm install && npm run build`
**Start Command:** `npm start`
**Port:** The app reads from `PORT` env var (defaults to 3100)

### Required env vars

- `VITE_VAPID_PUBLIC_KEY` — public VAPID key (exposed to client)
- `VAPID_PUBLIC_KEY` — same as above, for server
- `VAPID_PRIVATE_KEY` — private VAPID key (keep secret)
- `VAPID_SUBJECT` — `mailto:you@example.com`

### Optional (for FCM channel)

- `VITE_FIREBASE_*` — Firebase web config
- `VITE_FCM_VAPID_KEY` — Firebase Cloud Messaging VAPID key
- `FIREBASE_SERVICE_ACCOUNT` — path to service account JSON

## Browser Support

| Platform | Support |
|---|---|
| Chrome / Firefox / Edge (desktop, Android) | ✅ direct |
| macOS Safari 13+ | ✅ direct |
| iOS Safari 16.4+ | ✅ requires "Add to Home Screen" first |
| iOS Chrome / Firefox | ❌ not supported |
