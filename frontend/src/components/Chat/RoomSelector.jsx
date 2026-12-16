import { Hash } from "lucide-react";

export default function RoomSelector({
  rooms,
  activeRoom,
  disabled,
  onSelectRoom,
}) {
  return (
    <section className="sidebar__section" aria-label="Chat rooms">
      <div className="sidebar__label-row">
        <h2 className="sidebar__label">Rooms</h2>
        <span className="sidebar__count">{rooms.length}</span>
      </div>
      <ul className="room-list">
        {rooms.map((room) => {
          const isActive = room.name === activeRoom;
          return (
            <li key={room.name}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onSelectRoom(room.name)}
                aria-current={isActive ? "page" : undefined}
                className={`room-btn ${isActive ? "room-btn--active" : ""}`}
              >
                <span className="room-btn__left">
                  <Hash size={16} aria-hidden="true" />
                  <span className="room-btn__name">{room.name}</span>
                </span>
                <span className="room-btn__badge">{room.onlineCount}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
