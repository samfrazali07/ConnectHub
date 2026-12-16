import { Hash, Loader2, ShieldCheck } from "lucide-react";
import { useEffect, useRef } from "react";
import ChatMessage from "./ChatMessage.jsx";

export default function MessageList({
  timeline,
  currentUsername,
  roomName,
  roomDescription,
  isLoading,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [timeline, roomName]);

  return (
    <div className="messages-wrap">
      <div className="messages-scroll">
        <div className="messages-inner">
          {isLoading ? (
            <div className="empty-state">
              <Loader2 size={24} className="spin" style={{ color: "#4F46E5" }} />
              <p>Joining #{roomName}...</p>
            </div>
          ) : timeline.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">
                <Hash size={30} />
              </div>
              <h2>Welcome to #{roomName}</h2>
              <p>{roomDescription}</p>
              <p style={{ fontSize: 12, marginTop: 12 }}>
                No messages yet. Start the conversation below to chat in real time.
              </p>
              <div className="empty-state__pill">
                <ShieldCheck size={14} style={{ color: "#16A34A" }} />
                <span>Room-isolated via Socket.io</span>
              </div>
            </div>
          ) : (
            timeline.map((item) => (
              <ChatMessage
                key={item.id}
                item={item}
                currentUsername={currentUsername}
              />
            ))
          )}
          <div ref={bottomRef} />
        </div>
      </div>
    </div>
  );
}
