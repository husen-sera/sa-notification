import { useState } from 'react';

export default function SubscribeButton({ status, onSubscribe }) {
  const [loading, setLoading] = useState(false);

  if (status !== 'ready') return null;

  const handleClick = async () => {
    setLoading(true);
    try {
      await onSubscribe();
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className="w-full rounded-lg bg-[#E03C00] text-white font-bold py-3 px-6 hover:bg-[#c53400] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {loading ? 'Processing...' : 'Enable Push Notifications'}
    </button>
  );
}
