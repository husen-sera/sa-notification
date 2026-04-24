import { useState, useEffect } from 'react';

export default function Toast({ notification, onDismiss }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!notification) return;
    setVisible(true);
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onDismiss, 300);
    }, 5000);
    return () => clearTimeout(timer);
  }, [notification, onDismiss]);

  if (!notification) return null;

  return (
    <div
      className={`fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 transition-all duration-300 ${
        visible ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'
      }`}
    >
      <div className="rounded-lg bg-white border border-gray-200 shadow-lg p-4">
        <div className="flex items-start gap-3">
          <span className="text-xl">🔔</span>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-900 text-sm">{notification.title}</p>
            {notification.body && (
              <p className="text-gray-600 text-sm mt-0.5">{notification.body}</p>
            )}
            <p className="text-gray-400 text-xs mt-1">Just now</p>
          </div>
          <button
            onClick={() => {
              setVisible(false);
              setTimeout(onDismiss, 300);
            }}
            className="text-gray-400 hover:text-gray-600 text-lg leading-none"
          >
            ×
          </button>
        </div>
      </div>
    </div>
  );
}
