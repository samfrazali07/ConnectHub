const STATUS_MAP = {
  idle: { label: "Standby", dot: "dot--idle", pill: "status-pill--idle" },
  connecting: { label: "Connecting", dot: "dot--warn", pill: "status-pill--warn" },
  connected: { label: "Connected", dot: "dot--online", pill: "status-pill--connected" },
  reconnecting: { label: "Reconnecting", dot: "dot--warn", pill: "status-pill--warn" },
  disconnected: { label: "Disconnected", dot: "dot--offline", pill: "status-pill--error" },
  error: { label: "Offline", dot: "dot--offline", pill: "status-pill--error" },
};

export default function ConnectionStatus({ state, transport }) {
  const meta = STATUS_MAP[state] || STATUS_MAP.idle;
  const transportTag =
    state === "connected" && transport
      ? transport === "websocket"
        ? "WS"
        : "HTTP"
      : null;

  return (
    <div className={`status-pill ${meta.pill}`} role="status" aria-live="polite">
      <span className={`dot ${meta.dot}`} />
      <span>{meta.label}</span>
      {transportTag && (
        <span className="status-pill__transport">{transportTag}</span>
      )}
    </div>
  );
}
