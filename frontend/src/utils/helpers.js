export const DEFAULT_ROOMS = [
  {
    name: "General",
    slug: "general",
    description: "Open team conversation, updates, and live collaboration.",
    onlineCount: 0,
  },
  {
    name: "Tech Support",
    slug: "tech-support",
    description: "Engineering questions, troubleshooting, and backend help.",
    onlineCount: 0,
  },
];

export const DEFAULT_ROOM = "General";

export const LIMITS = {
  USERNAME_MIN: 2,
  USERNAME_MAX: 20,
  MESSAGE_MAX: 1000,
};

export const SOCKET_EVENTS = {
  JOIN_ROOM: "join_room",
  SEND_MESSAGE: "send_message",
  TYPING: "typing",
  STOP_TYPING: "stop_typing",
  JOINED_ROOM: "joined_room",
  RECEIVE_MESSAGE: "receive_message",
  USER_JOINED: "user_joined",
  USER_LEFT: "user_left",
  USER_TYPING: "user_typing",
  USER_STOP_TYPING: "user_stop_typing",
  ONLINE_USERS: "online_users",
  SERVER_ERROR: "server_error",
};

const AVATAR_TONES = [
  "avatar--indigo",
  "avatar--violet",
  "avatar--sky",
  "avatar--emerald",
  "avatar--amber",
  "avatar--rose",
];

export function getAvatarTone(username) {
  let hash = 0;
  for (let i = 0; i < username.length; i += 1) {
    hash = (hash * 31 + username.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export function getInitials(username) {
  const cleaned = (username || "").trim();
  if (!cleaned) return "?";
  const parts = cleaned.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function formatTime(isoTimestamp) {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function validateUsername(raw) {
  const normalized = (raw || "").replace(/\s+/g, " ").trim();
  if (!normalized) return "Please enter a username to continue.";
  if (normalized.length < LIMITS.USERNAME_MIN) {
    return `Username must be at least ${LIMITS.USERNAME_MIN} characters.`;
  }
  if (normalized.length > LIMITS.USERNAME_MAX) {
    return `Username cannot exceed ${LIMITS.USERNAME_MAX} characters.`;
  }
  if (!/^[\p{L}\p{N}_\-. ]+$/u.test(normalized)) {
    return "Use letters, numbers, spaces, hyphens, dots, or underscores.";
  }
  return null;
}

export function formatTypingText(users) {
  if (!users || users.length === 0) return "";
  if (users.length === 1) return `${users[0]} is typing...`;
  if (users.length === 2) return `${users[0]} and ${users[1]} are typing...`;
  const rest = users.length - 2;
  return `${users[0]}, ${users[1]}, and ${rest} ${rest === 1 ? "other" : "others"} are typing...`;
}
