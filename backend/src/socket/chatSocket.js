const { randomUUID } = require("node:crypto");
const { ALLOWED_ROOM_NAMES, SOCKET_EVENTS } = require("../config/constants");
const {
  isPlainObject,
  validateMessage,
  validateRoomName,
  validateUsername,
} = require("../utils/validators");

function emitServerError(socket, code, message) {
  socket.emit(SOCKET_EVENTS.SERVER_ERROR, {
    code,
    message,
    timestamp: new Date().toISOString(),
  });
}

function broadcastOnlineUsers(io, store, room) {
  const users = store.getOnlineUsers(room);
  io.to(room).emit(SOCKET_EVENTS.ONLINE_USERS, {
    room,
    users,
    count: users.length,
    roomCounts: store.getRoomCounts(),
  });
}

function refreshOtherRoomCounts(io, store, excludeRoom) {
  const roomCounts = store.getRoomCounts();
  for (const roomName of ALLOWED_ROOM_NAMES) {
    if (roomName === excludeRoom) continue;
    const users = store.getOnlineUsers(roomName);
    if (users.length === 0) continue;
    io.to(roomName).emit(SOCKET_EVENTS.ONLINE_USERS, {
      room: roomName,
      users,
      count: users.length,
      roomCounts,
    });
  }
}

/**
 * Attaches all ConnectHub Socket.io lifecycle and real-time room event handlers.
 * All messages and typing events derive sender identity & room strictly from socket.data.
 */
function registerChatSocket(io, store) {
  io.on("connection", (socket) => {
    const transport = socket.conn?.transport?.name || "unknown";
    console.log(
      `[ConnectHub] Client connected | socketId=${socket.id} | transport=${transport} | activeSockets=${io.engine.clientsCount}`
    );

    socket.conn?.on("upgrade", (upgraded) => {
      console.log(
        `[ConnectHub] Transport upgraded | socketId=${socket.id} | transport=${upgraded.name}`
      );
    });

    // Client -> Server: join_room
    socket.on(SOCKET_EVENTS.JOIN_ROOM, (rawPayload) => {
      try {
        if (!isPlainObject(rawPayload)) {
          emitServerError(
            socket,
            "INVALID_PAYLOAD",
            "join_room requires an object containing a room name."
          );
          return;
        }

        // Keep server-stored username when switching rooms to prevent mid-session spoofing.
        const existingUsername = socket.data.username;
        let resolvedUsername;

        if (existingUsername) {
          resolvedUsername = existingUsername;
        } else {
          const usernameCheck = validateUsername(rawPayload.username);
          if (!usernameCheck.ok) {
            emitServerError(socket, usernameCheck.code, usernameCheck.error);
            return;
          }
          resolvedUsername = usernameCheck.value;
        }

        const roomCheck = validateRoomName(rawPayload.room);
        if (!roomCheck.ok) {
          emitServerError(socket, roomCheck.code, roomCheck.error);
          return;
        }
        const targetRoom = roomCheck.value;
        const previousRoom = socket.data.room || null;

        if (
          previousRoom === targetRoom &&
          socket.rooms.has(targetRoom) &&
          existingUsername
        ) {
          socket.emit(SOCKET_EVENTS.JOINED_ROOM, {
            room: targetRoom,
            username: resolvedUsername,
            socketId: socket.id,
            users: store.getOnlineUsers(targetRoom),
            messages: store.getMessages(targetRoom),
            typingUsers: store.getTypingUsers(targetRoom, socket.id),
            availableRooms: store.getRoomSummaries(),
            timestamp: new Date().toISOString(),
          });
          return;
        }

        if (previousRoom && previousRoom !== targetRoom) {
          socket.leave(previousRoom);
        }

        socket.join(targetRoom);

        const {
          leftRoomCompletely,
          joinedRoomFirstTime,
          wasTypingInPrevRoom,
          session,
        } = store.addOrMoveUser(socket.id, resolvedUsername, targetRoom);

        socket.data.username = session.username;
        socket.data.room = session.room;
        socket.data.joinedAt = session.joinedAt;

        const now = new Date().toISOString();

        if (previousRoom && previousRoom !== targetRoom) {
          if (wasTypingInPrevRoom) {
            io.to(previousRoom).emit(SOCKET_EVENTS.USER_STOP_TYPING, {
              username: session.username,
              room: previousRoom,
              typingUsers: store.getTypingUsers(previousRoom),
              timestamp: now,
            });
          }

          if (leftRoomCompletely) {
            io.to(previousRoom).emit(SOCKET_EVENTS.USER_LEFT, {
              id: randomUUID(),
              username: session.username,
              room: previousRoom,
              timestamp: now,
            });
          }

          broadcastOnlineUsers(io, store, previousRoom);
        }

        socket.emit(SOCKET_EVENTS.JOINED_ROOM, {
          room: targetRoom,
          username: session.username,
          socketId: socket.id,
          users: store.getOnlineUsers(targetRoom),
          messages: store.getMessages(targetRoom),
          typingUsers: store.getTypingUsers(targetRoom, socket.id),
          availableRooms: store.getRoomSummaries(),
          timestamp: now,
        });

        if (joinedRoomFirstTime) {
          socket.to(targetRoom).emit(SOCKET_EVENTS.USER_JOINED, {
            id: randomUUID(),
            username: session.username,
            room: targetRoom,
            timestamp: now,
          });
        }

        broadcastOnlineUsers(io, store, targetRoom);
        refreshOtherRoomCounts(io, store, targetRoom);

        console.log(
          `[ConnectHub] Room join | user="${session.username}" | socketId=${socket.id} | from=${previousRoom || "none"} | to="${targetRoom}"`
        );
      } catch (err) {
        console.error("[ConnectHub] Error in join_room:", err);
        emitServerError(
          socket,
          "INTERNAL_ERROR",
          "Unable to join room right now. Please try again."
        );
      }
    });

    // Client -> Server: send_message
    socket.on(SOCKET_EVENTS.SEND_MESSAGE, (rawPayload) => {
      try {
        const activeUsername = socket.data.username;
        const activeRoom = socket.data.room;

        if (!activeUsername || !activeRoom || !socket.rooms.has(activeRoom)) {
          emitServerError(
            socket,
            "NOT_IN_ROOM",
            "You must join a room with a valid username before sending messages."
          );
          return;
        }

        if (!isPlainObject(rawPayload)) {
          emitServerError(
            socket,
            "INVALID_PAYLOAD",
            "Message payload must be an object with a message field."
          );
          return;
        }

        if (
          typeof rawPayload.room === "string" &&
          rawPayload.room.trim() !== "" &&
          rawPayload.room.trim() !== activeRoom
        ) {
          emitServerError(
            socket,
            "ROOM_MISMATCH",
            `You cannot send messages to "${rawPayload.room.trim()}" while in "${activeRoom}".`
          );
          return;
        }

        const messageCheck = validateMessage(rawPayload.message);
        if (!messageCheck.ok) {
          emitServerError(socket, messageCheck.code, messageCheck.error);
          return;
        }

        if (store.clearTyping(socket.id, activeRoom)) {
          socket.to(activeRoom).emit(SOCKET_EVENTS.USER_STOP_TYPING, {
            username: activeUsername,
            room: activeRoom,
            typingUsers: store.getTypingUsers(activeRoom),
            timestamp: new Date().toISOString(),
          });
        }

        // Ignore any username supplied by the client; always use server-stored socket.data.username.
        const chatMessage = {
          id: randomUUID(),
          username: activeUsername,
          message: messageCheck.value,
          room: activeRoom,
          timestamp: new Date().toISOString(),
        };

        store.appendMessage(activeRoom, chatMessage);

        // Broadcast strictly to the sender's verified active room (including the sender).
        io.to(activeRoom).emit(SOCKET_EVENTS.RECEIVE_MESSAGE, chatMessage);
      } catch (err) {
        console.error("[ConnectHub] Error in send_message:", err);
        emitServerError(
          socket,
          "INTERNAL_ERROR",
          "Unable to send message right now. Please try again."
        );
      }
    });

    // Client -> Server: typing
    socket.on(SOCKET_EVENTS.TYPING, () => {
      try {
        const activeUsername = socket.data.username;
        const activeRoom = socket.data.room;

        if (!activeUsername || !activeRoom || !socket.rooms.has(activeRoom)) {
          return;
        }

        const started = store.setTyping(
          socket.id,
          activeUsername,
          activeRoom,
          () => {
            io.to(activeRoom).emit(SOCKET_EVENTS.USER_STOP_TYPING, {
              username: activeUsername,
              room: activeRoom,
              typingUsers: store.getTypingUsers(activeRoom),
              timestamp: new Date().toISOString(),
            });
          }
        );

        if (started) {
          socket.to(activeRoom).emit(SOCKET_EVENTS.USER_TYPING, {
            username: activeUsername,
            room: activeRoom,
            typingUsers: store.getTypingUsers(activeRoom),
            timestamp: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.error("[ConnectHub] Error in typing:", err);
      }
    });

    // Client -> Server: stop_typing
    socket.on(SOCKET_EVENTS.STOP_TYPING, () => {
      try {
        const activeUsername = socket.data.username;
        const activeRoom = socket.data.room;

        if (!activeUsername || !activeRoom || !socket.rooms.has(activeRoom)) {
          return;
        }

        if (store.clearTyping(socket.id, activeRoom)) {
          socket.to(activeRoom).emit(SOCKET_EVENTS.USER_STOP_TYPING, {
            username: activeUsername,
            room: activeRoom,
            typingUsers: store.getTypingUsers(activeRoom),
            timestamp: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.error("[ConnectHub] Error in stop_typing:", err);
      }
    });

    // Built-in: disconnect
    socket.on("disconnect", (reason) => {
      try {
        const { session, leftRoomCompletely, wasTyping } = store.removeUser(
          socket.id
        );

        if (session) {
          const now = new Date().toISOString();

          if (wasTyping) {
            io.to(session.room).emit(SOCKET_EVENTS.USER_STOP_TYPING, {
              username: session.username,
              room: session.room,
              typingUsers: store.getTypingUsers(session.room),
              timestamp: now,
            });
          }

          if (leftRoomCompletely) {
            io.to(session.room).emit(SOCKET_EVENTS.USER_LEFT, {
              id: randomUUID(),
              username: session.username,
              room: session.room,
              timestamp: now,
            });
          }

          broadcastOnlineUsers(io, store, session.room);
          refreshOtherRoomCounts(io, store, session.room);
        }

        console.log(
          `[ConnectHub] Client disconnected | socketId=${socket.id} | user=${session ? session.username : "unjoined"} | room=${session ? session.room : "none"} | reason=${reason}`
        );
      } catch (err) {
        console.error("[ConnectHub] Error during disconnect:", err);
      }
    });
  });
}

module.exports = { registerChatSocket };
