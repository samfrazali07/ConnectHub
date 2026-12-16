import { formatTime, getAvatarTone, getInitials } from "../../utils/helpers.js";

export default function ChatMessage({ item, currentUsername }) {
  if (item.type === "system") {
    return (
      <div className="system-notice">
        <div className="system-notice__pill">
          <span
            className={`dot ${
              item.event === "user_joined" ? "dot--online" : "dot--idle"
            }`}
          />
          <span>{item.text}</span>
          <span className="msg-meta__time">{formatTime(item.timestamp)}</span>
        </div>
      </div>
    );
  }

  const isOwn =
    currentUsername &&
    item.username.toLowerCase() === currentUsername.toLowerCase();

  return (
    <article className={`msg-row ${isOwn ? "msg-row--own" : ""}`}>
      {!isOwn && (
        <div className={`avatar avatar--md ${getAvatarTone(item.username)}`}>
          {getInitials(item.username)}
        </div>
      )}
      <div className="msg-col">
        <div className="msg-meta">
          <span className="msg-meta__user">
            {item.username}
            {isOwn ? " (you)" : ""}
          </span>
          <time className="msg-meta__time" dateTime={item.timestamp}>
            {formatTime(item.timestamp)}
          </time>
        </div>
        <div className="msg-bubble">{item.message}</div>
      </div>
    </article>
  );
}
