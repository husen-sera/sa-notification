import { useState } from 'react';
import Toast from './Toast';

export default function SendTestNotification({ status }) {
  const [title, setTitle] = useState('Test Notification');
  const [body, setBody] = useState('This is a test notification. It also works on Safari!');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);
  const [toast, setToast] = useState(null);

  if (status !== 'subscribed') return null;

  const handleSend = async () => {
    setSending(true);
    setResult(null);

    // Show in-app toast immediately
    setToast({ title, body });

    try {
      const response = await fetch('/api/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, body }),
      });
      const data = await response.json();
      setResult(data);
    } catch (e) {
      setResult({ success: false, error: e.message });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <Toast notification={toast} onDismiss={() => setToast(null)} />
      <h3 className="font-semibold text-gray-800">Send Test Notification</h3>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#E03C00] focus:outline-none focus:ring-1 focus:ring-[#E03C00]"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Body</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#E03C00] focus:outline-none focus:ring-1 focus:ring-[#E03C00]"
        />
      </div>

      <button
        onClick={handleSend}
        disabled={sending || !title}
        className="w-full rounded-lg bg-gray-800 text-white font-bold py-2.5 px-6 hover:bg-gray-700 transition-colors disabled:opacity-50"
      >
        {sending ? 'Sending...' : 'Send'}
      </button>

      {result && (
        <div className={`rounded-lg p-3 text-sm ${result.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          {result.success ? (
            <p>Sent — FCM: {result.fcm_sent ?? 0}, Web Push: {result.webpush_sent ?? 0}</p>
          ) : (
            <p>Failed to send: {result.error}</p>
          )}
        </div>
      )}
    </div>
  );
}
