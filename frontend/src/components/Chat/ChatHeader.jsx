import { Hash, Menu, Users } from "lucide-react";
import ConnectionStatus from "./ConnectionStatus.jsx";

export default function ChatHeader({
  roomName,
  roomDescription,
  onlineCount,
  connectionState,
  transport,
  onOpenMobileMenu,
}) {
  return (
    <header className="chat-header">
      <div className="chat-header__left">
        <button
          type="button"
          className="icon-btn mobile-only"
          onClick={onOpenMobileMenu}
          aria-label="Open sidebar"
        >
          <Menu size={16} />
        </button>
        <div className="chat-header__icon">
          <Hash size={16} aria-hidden="true" />
        </div>
        <div style={{ minWidth: 0 }}>
          <h1 className="chat-header__title">{roomName}</h1>
          <p className="chat-header__desc">{roomDescription}</p>
        </div>
      </div>

      <div className="chat-header__right">
        <div className="member-pill" title={`${onlineCount} online`}>
          <Users size={14} aria-hidden="true" />
          <span>{onlineCount}</span>
        </div>
        <ConnectionStatus state={connectionState} transport={transport} />
      </div>
    </header>
  );
}
