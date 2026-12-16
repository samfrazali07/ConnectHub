import { getAvatarTone, getInitials } from "../../utils/helpers.js";

export default function UserList({ users, currentUsername, roomName }) {
  const self = currentUsername?.toLowerCase() || null;

  return (
    <section
      className="sidebar__section sidebar__section--grow"
      aria-label={`Online users in ${roomName}`}
    >
      <div className="sidebar__label-row">
        <h2 className="sidebar__label">Online</h2>
        <span className="sidebar__count">
          <span className="dot dot--online" />
          {users.length}
        </span>
      </div>

      {users.length === 0 ? (
        <p className="user-empty">No active users in #{roomName} yet.</p>
      ) : (
        <ul className="user-list">
          {users.map((user) => {
            const isSelf =
              self !== null && user.username.toLowerCase() === self;
            return (
              <li key={user.username.toLowerCase()} className="user-row">
                <div className="user-row__left">
                  <div className="avatar-wrap">
                    <div className={`avatar ${getAvatarTone(user.username)}`}>
                      {getInitials(user.username)}
                    </div>
                    <span className="dot dot--online" />
                  </div>
                  <span className="user-row__name">{user.username}</span>
                </div>
                {isSelf && <span className="user-row__you">you</span>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
