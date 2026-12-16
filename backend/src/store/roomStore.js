const { ALLOWED_ROOM_NAMES, LIMITS, ROOMS } = require("../config/constants");

/**
 * In-memory store managing active socket sessions, per-room bounded message history,
 * and room-scoped typing timers. No database is required for Sprint 12.
 */
class RoomStore {
  constructor() {
    this.sessions = new Map();
    this.roomMessages = new Map();
    this.roomTyping = new Map();

    for (const roomName of ALLOWED_ROOM_NAMES) {
      this.roomMessages.set(roomName, []);
      this.roomTyping.set(roomName, new Map());
    }
  }

  hasUsernameInRoom(room, username, excludeSocketId) {
    const target = username.toLowerCase();
    for (const session of this.sessions.values()) {
      if (
        session.room === room &&
        session.socketId !== excludeSocketId &&
        session.username.toLowerCase() === target
      ) {
        return true;
      }
    }
    return false;
  }

  addOrMoveUser(socketId, username, room) {
    const existing = this.sessions.get(socketId);
    const previousRoom = existing ? existing.room : null;
    let wasTypingInPrevRoom = false;

    if (previousRoom && previousRoom !== room) {
      wasTypingInPrevRoom = this.clearTyping(socketId, previousRoom);
    }

    const hadOtherSessionInNewRoom = this.hasUsernameInRoom(
      room,
      username,
      socketId
    );

    const session = {
      socketId,
      username,
      room,
      joinedAt: existing ? existing.joinedAt : new Date().toISOString(),
    };

    this.sessions.set(socketId, session);

    const leftRoomCompletely =
      previousRoom !== null &&
      previousRoom !== room &&
      !this.hasUsernameInRoom(previousRoom, username, socketId);

    const joinedRoomFirstTime =
      previousRoom !== room && !hadOtherSessionInNewRoom;

    return {
      previousRoom,
      leftRoomCompletely,
      joinedRoomFirstTime,
      wasTypingInPrevRoom,
      session,
    };
  }

  removeUser(socketId) {
    const session = this.sessions.get(socketId);
    if (!session) {
      return { session: null, leftRoomCompletely: false, wasTyping: false };
    }

    const wasTyping = this.clearTyping(socketId, session.room);
    this.sessions.delete(socketId);

    const leftRoomCompletely = !this.hasUsernameInRoom(
      session.room,
      session.username,
      socketId
    );

    return { session, leftRoomCompletely, wasTyping };
  }

  getOnlineUsers(room) {
    const deduped = new Map();
    for (const session of this.sessions.values()) {
      if (session.room !== room) continue;
      const key = session.username.toLowerCase();
      if (!deduped.has(key)) {
        deduped.set(key, {
          id: session.socketId,
          username: session.username,
          joinedAt: session.joinedAt,
        });
      }
    }
    return Array.from(deduped.values()).sort((a, b) =>
      a.joinedAt.localeCompare(b.joinedAt)
    );
  }

  getRoomCounts() {
    const counts = {};
    for (const roomName of ALLOWED_ROOM_NAMES) {
      counts[roomName] = this.getOnlineUsers(roomName).length;
    }
    return counts;
  }

  getRoomSummaries() {
    return ROOMS.map((room) => ({
      ...room,
      onlineCount: this.getOnlineUsers(room.name).length,
    }));
  }

  getTotalConnections() {
    return this.sessions.size;
  }

  appendMessage(room, message) {
    const bucket = this.roomMessages.get(room) || [];
    bucket.push(message);
    if (bucket.length > LIMITS.ROOM_HISTORY_MAX) {
      bucket.splice(0, bucket.length - LIMITS.ROOM_HISTORY_MAX);
    }
    this.roomMessages.set(room, bucket);
  }

  getMessages(room) {
    return [...(this.roomMessages.get(room) || [])];
  }

  setTyping(socketId, username, room, onExpire) {
    const roomMap = this.roomTyping.get(room);
    if (!roomMap) return false;

    const existing = roomMap.get(socketId);
    if (existing) {
      clearTimeout(existing.timer);
    }

    const timer = setTimeout(() => {
      const current = this.roomTyping.get(room)?.get(socketId);
      if (current) {
        this.roomTyping.get(room).delete(socketId);
        onExpire();
      }
    }, LIMITS.TYPING_TIMEOUT_MS);

    roomMap.set(socketId, { socketId, username, timer });
    return !existing;
  }

  clearTyping(socketId, room) {
    const roomMap = this.roomTyping.get(room);
    if (!roomMap) return false;

    const existing = roomMap.get(socketId);
    if (!existing) return false;

    clearTimeout(existing.timer);
    roomMap.delete(socketId);
    return true;
  }

  getTypingUsers(room, excludeSocketId) {
    const roomMap = this.roomTyping.get(room);
    if (!roomMap) return [];

    const unique = new Map();
    for (const entry of roomMap.values()) {
      if (excludeSocketId && entry.socketId === excludeSocketId) continue;
      const key = entry.username.toLowerCase();
      if (!unique.has(key)) {
        unique.set(key, entry.username);
      }
    }
    return Array.from(unique.values());
  }
}

module.exports = { RoomStore };
