import { useState, useEffect } from 'react';
import { useNotification } from './hooks/useNotification';
import NotificationStatus from './components/NotificationStatus';
import SubscribeButton from './components/SubscribeButton';
import SendTestNotification from './components/SendTestNotification';
import MessageLog from './components/MessageLog';
import DebugInfo from './components/DebugInfo';
import Toast from './components/Toast';

export default function App() {
  const { status, browserInfo, error, lastMessage, requestSubscription } = useNotification();
  const [toast, setToast] = useState(null);

  // Show toast when a foreground message arrives
  useEffect(() => {
    if (lastMessage) {
      setToast({ title: lastMessage.title, body: lastMessage.body });
    }
  }, [lastMessage]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Toast notification={toast} onDismiss={() => setToast(null)} />
      <div className="mx-auto max-w-lg px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">SA Notification</h1>
          <p className="text-xs text-gray-400 mt-0.5">v{APP_VERSION}</p>
          <p className="text-sm text-gray-500 mt-1">
            Web Push Notification Test — Safari / Chrome / Firefox
          </p>
        </div>

        <div className="space-y-6">
          {/* Status */}
          <NotificationStatus status={status} browserInfo={browserInfo} error={error} />

          {/* Subscribe */}
          <SubscribeButton status={status} onSubscribe={requestSubscription} />

          {/* Last received message */}
          <MessageLog lastMessage={lastMessage} />

          {/* Send test */}
          <SendTestNotification status={status} />

          {/* Safari-specific instructions */}
          {browserInfo?.safari && status === 'ready' && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800">
              <p className="font-semibold mb-1">Notes for Safari:</p>
              <ul className="list-disc list-inside space-y-1 text-xs">
                <li>Requires macOS Ventura (13+) / iOS 16.4+</li>
                <li>Requires HTTPS (except localhost)</li>
                <li>Also works with "Add to Home Screen" web apps</li>
              </ul>
            </div>
          )}

          {/* Debug */}
          <DebugInfo />
        </div>
      </div>
    </div>
  );
}
