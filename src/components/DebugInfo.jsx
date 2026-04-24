import { useState, useEffect } from 'react';

export default function DebugInfo() {
  const [info, setInfo] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    async function gather() {
      const ua = navigator.userAgent;
      const sw = 'serviceWorker' in navigator;
      const notifApi = 'Notification' in window;
      const permission = notifApi ? Notification.permission : 'N/A';
      const pushManager = sw
        ? await navigator.serviceWorker.ready.then((r) => !!r.pushManager).catch(() => false)
        : false;

      // Safari detection
      const isSafari = /^((?!chrome|android|CriOS|FxiOS|EdgA|EdgiOS).)*safari/i.test(ua);

      setInfo({
        userAgent: ua,
        serviceWorker: sw,
        notificationApi: notifApi,
        permission,
        pushManager,
        isSafari,
        protocol: location.protocol,
        host: location.host,
      });
    }
    gather();
  }, []);

  if (!info) return null;

  return (
    <div className="border border-gray-200 rounded-lg">
      <button
        onClick={() => setOpen(!open)}
        className="w-full px-4 py-2 text-left text-sm font-medium text-gray-600 hover:bg-gray-50 flex justify-between items-center"
      >
        <span>Debug Info</span>
        <span>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="px-4 pb-3 text-xs text-gray-500 space-y-1 font-mono">
          <p>Safari: {info.isSafari ? 'Yes' : 'No'}</p>
          <p>Service Worker: {info.serviceWorker ? 'Yes' : 'No'}</p>
          <p>Notification API: {info.notificationApi ? 'Yes' : 'No'}</p>
          <p>Permission: {info.permission}</p>
          <p>PushManager: {info.pushManager ? 'Yes' : 'No'}</p>
          <p>Protocol: {info.protocol}</p>
          <p>Host: {info.host}</p>
          <p className="break-all">UA: {info.userAgent}</p>
        </div>
      )}
    </div>
  );
}
