import { ArrowRight, Hash, Loader2 } from "lucide-react";
import { useState } from "react";
import { DEFAULT_ROOM, LIMITS, validateUsername } from "../utils/helpers.js";

export default function UsernameModal({
  rooms,
  isJoining,
  serverError,
  onClearServerError,
  onJoin,
}) {
  const [username, setUsername] = useState("");
  const [selectedRoom, setSelectedRoom] = useState(DEFAULT_ROOM);
  const [validationError, setValidationError] = useState(null);

  const normalizedLength = username.replace(/\s+/g, " ").trim().length;
  const activeError = validationError || serverError?.message || null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const err = validateUsername(username);
    if (err) {
      setValidationError(err);
      return;
    }
    setValidationError(null);
    onJoin(username, selectedRoom);
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="connecthub-join-title"
    >
      <div className="modal-card">
        <div className="modal-card__head">
          <div className="brand__mark brand__mark--lg" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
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
          <h1 id="connecthub-join-title">Join ConnectHub</h1>
          <p>Choose a display name and enter a real-time room.</p>
        </div>

        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          <div>
            <div className="field__head">
              <label htmlFor="connecthub-username">Username</label>
              <span>
                {normalizedLength} / {LIMITS.USERNAME_MAX}
              </span>
            </div>
            <input
              id="connecthub-username"
              type="text"
              autoFocus
              disabled={isJoining}
              className="field__input"
              placeholder="e.g. Samfraj"
              value={username}
              maxLength={LIMITS.USERNAME_MAX + 8}
              onChange={(e) => {
                setUsername(e.target.value);
                if (validationError) setValidationError(null);
                if (serverError) onClearServerError();
              }}
            />
            {activeError ? (
              <p className="field__error" role="alert">
                {activeError}
              </p>
            ) : (
              <p className="field__help">
                {LIMITS.USERNAME_MIN}–{LIMITS.USERNAME_MAX} characters. Outer
                spaces are trimmed automatically.
              </p>
            )}
          </div>

          <div>
            <div className="field__head">
              <span>Starting Room</span>
            </div>
            <div className="room-grid">
              {rooms.map((room) => {
                const selected = room.name === selectedRoom;
                return (
                  <button
                    key={room.name}
                    type="button"
                    disabled={isJoining}
                    aria-pressed={selected}
                    className={`room-option ${
                      selected ? "room-option--selected" : ""
                    }`}
                    onClick={() => setSelectedRoom(room.name)}
                  >
                    <span className="room-option__title">
                      <Hash size={14} />
                      <span>{room.name}</span>
                    </span>
                    <span className="room-option__count">
                      {room.onlineCount} online
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button type="submit" className="primary-btn" disabled={isJoining}>
            {isJoining ? (
              <>
                <Loader2 size={16} className="spin" />
                <span>Connecting...</span>
              </>
            ) : (
              <>
                <span>Join Workspace</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <p className="modal-card__note">
          Temporary session identity · No account or password required
        </p>
      </div>
    </div>
  );
}
