import { LogOut, X } from "lucide-react";
import { getAvatarTone, getInitials } from "../utils/helpers.js";
import RoomSelector from "./Chat/RoomSelector.jsx";
import UserList from "./Chat/UserList.jsx";

function BrandMark() {
  return (
    <div className="brand">
      <div className="brand__mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
          <circle cx="6.5" cy="12" r="2.75" fill="#fff" />
          <circle cx="17.5" cy="7" r="2.5" fill="#fff" fillOpacity="0.9" />
          <circle cx="17.5" cy="17" r="2.5" fill="#fff" fillOpacity="0.9" />
          <path
            d="M9 10.9L15.1 8.1M9 13.1L15.1 15.9"
            stroke="#fff"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <span className="brand__name">
        Connect<span>Hub</span>
      </span>
    </div>
  );
}

export default function Sidebar({
  rooms,
  activeRoom,
  onlineUsers,
  username,
  connectionState,
  hasJoined,
  isJoining,
  mobileOpen,
  onCloseMobile,
  onSelectRoom,
  onLeave,
}) {
  const dotClass =
    connectionState === "connected"
      ? "dot--online"
      : connectionState === "connecting" || connectionState === "reconnecting"
        ? "dot--warn"
        : connectionState === "disconnected" || connectionState === "error"
          ? "dot--offline"
          : "dot--idle";

  const panel = (
    <aside className="sidebar">
      <div className="sidebar__header">
        <BrandMark />
        <button
          type="button"
          className="icon-btn icon-btn--ghost mobile-only"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
        >
          <X size={16} />
        </button>
      </div>

      <div className="sidebar__body">
        <RoomSelector
          rooms={rooms}
          activeRoom={activeRoom}
          disabled={!hasJoined || isJoining || connectionState !== "connected"}
          onSelectRoom={(room) => {
            onSelectRoom(room);
            onCloseMobile();
          }}
        />
        <div className="sidebar__divider" />
        <UserList
          users={onlineUsers}
          currentUsername={username}
          roomName={activeRoom}
        />
      </div>

      <div className="sidebar__footer">
        {username ? (
          <div className="profile-card">
            <div className="user-row__left">
              <div className="avatar-wrap">
                <div className={`avatar avatar--md ${getAvatarTone(username)}`}>
                  {getInitials(username)}
                </div>
                <span className={`dot ${dotClass}`} />
              </div>
              <div className="profile-card__info">
                <p className="profile-card__name">{username}</p>
                <p className="profile-card__meta">In #{activeRoom}</p>
              </div>
            </div>
            <button
              type="button"
              className="icon-btn icon-btn--ghost icon-btn--danger"
              title="Leave workspace"
              aria-label="Leave workspace"
              onClick={() => {
                onCloseMobile();
                onLeave();
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <p className="user-empty">Session standby</p>
        )}
      </div>
    </aside>
  );

  return (
    <>
      <div className="sidebar-desktop">{panel}</div>
      {mobileOpen && (
        <div className="sidebar-overlay" role="dialog" aria-modal="true">
          <div
            className="sidebar-overlay__backdrop"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="sidebar-overlay__panel">{panel}</div>
        </div>
      )}
    </>
  );
}
