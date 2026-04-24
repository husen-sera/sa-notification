export default function NotificationStatus({ status, browserInfo, error }) {
  const statusConfig = {
    loading: { label: 'Loading...', color: 'text-gray-500', bg: 'bg-gray-100' },
    unsupported: { label: 'This browser does not support notifications', color: 'text-red-700', bg: 'bg-red-50' },
    'ios-needs-install': { label: 'Install this app to enable notifications', color: 'text-blue-700', bg: 'bg-blue-50' },
    ready: { label: 'Notifications can be enabled', color: 'text-blue-700', bg: 'bg-blue-50' },
    subscribed: { label: 'Notifications are enabled', color: 'text-green-700', bg: 'bg-green-50' },
    denied: { label: 'Notifications are blocked', color: 'text-orange-700', bg: 'bg-orange-50' },
    error: { label: 'An error occurred', color: 'text-red-700', bg: 'bg-red-50' },
  };

  const config = statusConfig[status] || statusConfig.loading;

  return (
    <div className={`rounded-lg p-4 ${config.bg}`}>
      <div className="flex items-center gap-3">
        <div className={`text-2xl`}>
          {status === 'loading' && '⏳'}
          {status === 'unsupported' && '🚫'}
          {status === 'ios-needs-install' && '📲'}
          {status === 'ready' && '🔔'}
          {status === 'subscribed' && '✅'}
          {status === 'denied' && '⚠️'}
          {status === 'error' && '❌'}
        </div>
        <div>
          <p className={`font-semibold ${config.color}`}>{config.label}</p>
          {browserInfo && browserInfo.type !== 'unsupported' && (
            <p className="text-sm text-gray-600">
              {browserInfo.safari ? 'Safari' : 'Chrome/Firefox/Edge'} — Web Push
              {browserInfo.ios && ' (iOS)'}
            </p>
          )}
          {error && <p className="text-sm text-red-600 mt-1">{error}</p>}
        </div>
      </div>

      {status === 'ios-needs-install' && (
        <div className="mt-3 space-y-2">
          <p className="text-sm text-blue-700 font-medium">How to install:</p>
          <ol className="text-sm text-blue-600 space-y-1.5 list-decimal list-inside">
            <li>Tap the <span className="inline-flex items-center font-semibold">Share <span className="text-base ml-0.5">⬆</span></span> button below</li>
            <li>Scroll down and tap <span className="font-semibold">"Add to Home Screen"</span></li>
            <li>Tap <span className="font-semibold">"Add"</span> in the top right</li>
            <li>Open the app from your Home Screen</li>
          </ol>
        </div>
      )}

      {status === 'denied' && (
        <p className="text-sm text-orange-600 mt-3">
          Please change notification permissions in your browser settings.
          <br />
          Safari: Settings → Websites → Notifications
        </p>
      )}
    </div>
  );
}
