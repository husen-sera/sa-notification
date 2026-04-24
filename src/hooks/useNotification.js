import { useState, useEffect, useCallback } from 'react';
import { isCompatibleBrowser, isSafariBrowser, isIOS, getMessaging, onMessage } from '../lib/firebase';
import { registerServiceWorker, subscribe, getSubscriptionStatus } from '../lib/push';

export function useNotification() {
  const [status, setStatus] = useState('loading'); // loading | unsupported | ios-needs-install | ready | subscribed | denied | error
  const [browserInfo, setBrowserInfo] = useState(null);
  const [error, setError] = useState(null);
  const [lastMessage, setLastMessage] = useState(null);

  // Check browser + subscription status on mount
  useEffect(() => {
    async function init() {
      const compat = isCompatibleBrowser();
      if (compat === 'ios-needs-install') {
        setStatus('ios-needs-install');
        setBrowserInfo({ type: 'safari', safari: true, ios: true });
        return;
      }
      if (!compat) {
        setStatus('unsupported');
        setBrowserInfo({ type: 'unsupported' });
        return;
      }

      const safari = isSafariBrowser();
      const ios = isIOS();
      setBrowserInfo({ type: safari ? 'safari' : 'other', safari, ios });

      try {
        await registerServiceWorker();

        const subStatus = await getSubscriptionStatus();
        if (subStatus.subscribed) {
          setStatus('subscribed');
        } else if (subStatus.reason === 'denied') {
          setStatus('denied');
        } else {
          setStatus('ready');
        }
      } catch (e) {
        console.error('[useNotification] Init error:', e);
        setStatus('error');
        setError(e.message);
      }

      // Listen for foreground FCM messages (optional, Chrome/Firefox only)
      const messaging = getMessaging();
      if (messaging) {
        onMessage(messaging, (payload) => {
          console.log('[Foreground] FCM message:', payload);
          setLastMessage({
            title: payload.data?.title || payload.notification?.title || 'Notification',
            body: payload.data?.body || payload.notification?.body || '',
            receivedAt: new Date().toISOString(),
          });
        });
      }

      // Listen for messages forwarded from service worker (Web Push — all browsers)
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data?.type === 'push-received') {
          console.log('[Foreground] Web Push message:', event.data);
          setLastMessage({
            title: event.data.title || 'Notification',
            body: event.data.body || '',
            receivedAt: new Date().toISOString(),
          });
        }
      });
    }

    init();
  }, []);

  const requestSubscription = useCallback(async () => {
    try {
      setError(null);

      // Request permission
      const permission = await Notification.requestPermission();
      if (permission === 'denied') {
        setStatus('denied');
        return false;
      }
      if (permission !== 'granted') {
        return false;
      }

      // Subscribe
      const result = await subscribe();
      console.log('[useNotification] Subscribed:', result);
      setStatus('subscribed');
      return true;
    } catch (e) {
      console.error('[useNotification] Subscribe error:', e);
      setError(e.message);
      setStatus('error');
      return false;
    }
  }, []);

  return {
    status,
    browserInfo,
    error,
    lastMessage,
    requestSubscription,
  };
}
