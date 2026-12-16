const ROOMS = Object.freeze([
  {
    name: "General",
    slug: "general",
    description: "Open team conversation, updates, and live collaboration.",
  },
  {
    name: "Tech Support",
    slug: "tech-support",
    description: "Engineering questions, troubleshooting, and backend help.",
  },
]);

const ALLOWED_ROOM_NAMES = Object.freeze(ROOMS.map((room) => room.name));
const DEFAULT_ROOM = ROOMS[0].name;

const LIMITS = Object.freeze({
  USERNAME_MIN: 2,
  USERNAME_MAX: 20,
  MESSAGE_MIN: 1,
  MESSAGE_MAX: 1000,
  ROOM_HISTORY_MAX: 100,
  TYPING_TIMEOUT_MS: 4000,
});

const SOCKET_EVENTS = Object.freeze({
  // Client -> Server
  JOIN_ROOM: "join_room",
  SEND_MESSAGE: "send_message",
  TYPING: "typing",
  STOP_TYPING: "stop_typing",

  // Server -> Client
  JOINED_ROOM: "joined_room",
  RECEIVE_MESSAGE: "receive_message",
  USER_JOINED: "user_joined",
  USER_LEFT: "user_left",
  USER_TYPING: "user_typing",
  USER_STOP_TYPING: "user_stop_typing",
  ONLINE_USERS: "online_users",
  SERVER_ERROR: "server_error",
});

module.exports = {
  ROOMS,
  ALLOWED_ROOM_NAMES,
  DEFAULT_ROOM,
  LIMITS,
  SOCKET_EVENTS,
};
