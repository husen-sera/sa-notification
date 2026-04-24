export default function MessageLog({ lastMessage }) {
  if (!lastMessage) return null;

  return (
    <div className="rounded-lg border border-green-200 bg-green-50 p-4">
      <h3 className="font-semibold text-green-800 mb-2">Latest Received Message</h3>
      <div className="text-sm text-green-700 space-y-1">
        <p><span className="font-medium">Title:</span> {lastMessage.title}</p>
        <p><span className="font-medium">Body:</span> {lastMessage.body}</p>
        <p className="text-xs text-green-600">{lastMessage.receivedAt}</p>
      </div>
    </div>
  );
}
