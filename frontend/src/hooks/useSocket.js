import { useCallback, useEffect, useRef, useState } from "react";
import {
  connectSocket,
  disconnectSocket,
  getServerUrl,
  getSocket,
} from "../services/socket.js";
import {
  DEFAULT_ROOM,
  DEFAULT_ROOMS,
  SOCKET_EVENTS,
} from "../utils/helpers.js";

export function useSocket() {
  const [connectionState, setConnectionState] = useState("idle");
  const [transport, setTransport] = useState(null);
  const [socketId, setSocketId] = useState(null);
  const [username, setUsername] = useState(null);
  const [activeRoom, setActiveRoom] = useState(DEFAULT_ROOM);
  const [hasJoined, setHasJoined] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [rooms, setRooms] = useState(DEFAULT_ROOMS);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [error, setError] = useState(null);

  const desiredSessionRef = useRef(null);
  const activeRoomRef = useRef(DEFAULT_ROOM);
  const usernameRef = useRef(null);
  const manualLeaveRef = useRef(false);

  // Fetch initial public room counts prior to joining.
  useEffect(() => {
    let cancelled = false;
    fetch(`${getServerUrl()}/api/rooms`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.ok && Array.isArray(data.rooms)) {
          setRooms(data.rooms);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Register listeners once and clean up exact handler references (StrictMode-safe).
  useEffect(() => {
    const socket = getSocket();

    const handleConnect = () => {
      setConnectionState("connected");
      setTransport(socket.io.engine?.transport?.name || "polling");
      setSocketId(socket.id || null);
      setError(null);
      manualLeaveRef.current = false;

      socket.io.engine?.once("upgrade", (upgraded) => {
        if (upgraded?.name) setTransport(upgraded.name);
      });

      const desired = desiredSessionRef.current;
      if (desired) {
        socket.emit(SOCKET_EVENTS.JOIN_ROOM, {
          username: desired.username,
          room: desired.room,
        });
      }
    };

    const handleDisconnect = (reason) => {
      setSocketId(null);
      setTransport(null);
      setTypingUsers([]);
      if (manualLeaveRef.current) {
        setConnectionState("idle");
        return;
      }
      setConnectionState(
        reason === "io server disconnect" ? "disconnected" : "reconnecting"
      );
    };

    const handleConnectError = () => {
      setConnectionState("error");
      setIsJoining(false);
      setError({
        code: "CONNECTION_ERROR",
        message: "Unable to connect to the ConnectHub backend server. Please retry.",
      });
    };

    const handleReconnectAttempt = () => {
      setConnectionState("reconnecting");
    };

    const handleJoinedRoom = (payload) => {
      activeRoomRef.current = payload.room;
      usernameRef.current = payload.username;
      desiredSessionRef.current = {
        username: payload.username,
        room: payload.room,
      };

      setUsername(payload.username);
      setActiveRoom(payload.room);
      setHasJoined(true);
      setIsJoining(false);
      setOnlineUsers(payload.users || []);
      if (Array.isArray(payload.availableRooms)) {
        setRooms(payload.availableRooms);
      }
      setTimeline(
        (payload.messages || []).map((msg) => ({ ...msg, type: "message" }))
      );
      setTypingUsers(
        (payload.typingUsers || []).filter(
          (u) => u.toLowerCase() !== payload.username.toLowerCase()
        )
      );
      setError(null);
    };

    const handleReceiveMessage = (payload) => {
      if (payload.room !== activeRoomRef.current) return;
      setTimeline((prev) => {
        if (prev.some((item) => item.id === payload.id)) return prev;
        return [...prev, { ...payload, type: "message" }];
      });
    };

    const handleUserJoined = (payload) => {
      if (payload.room !== activeRoomRef.current) return;
      setTimeline((prev) => {
        if (prev.some((item) => item.id === payload.id)) return prev;
        return [
          ...prev,
          {
            id: payload.id,
            type: "system",
            event: "user_joined",
            text: `${payload.username} joined #${payload.room}`,
            timestamp: payload.timestamp,
          },
        ];
      });
    };

    const handleUserLeft = (payload) => {
      if (payload.room !== activeRoomRef.current) return;
      setTimeline((prev) => {
        if (prev.some((item) => item.id === payload.id)) return prev;
        return [
          ...prev,
          {
            id: payload.id,
            type: "system",
            event: "user_left",
            text: `${payload.username} left #${payload.room}`,
            timestamp: payload.timestamp,
          },
        ];
      });
    };

    const handleTypingUpdate = (payload) => {
      if (payload.room !== activeRoomRef.current) return;
      const self = usernameRef.current?.toLowerCase();
      setTypingUsers(
        (payload.typingUsers || []).filter(
          (u) => !self || u.toLowerCase() !== self
        )
      );
    };

    const handleOnlineUsers = (payload) => {
      if (payload.room === activeRoomRef.current) {
        setOnlineUsers(payload.users || []);
      }
      if (payload.roomCounts) {
        setRooms((prev) =>
          prev.map((r) => ({
            ...r,
            onlineCount: payload.roomCounts[r.name] ?? r.onlineCount,
          }))
        );
      }
    };

    const handleServerError = (payload) => {
      setIsJoining(false);
      setError(payload);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.io.on("reconnect_attempt", handleReconnectAttempt);
    socket.on(SOCKET_EVENTS.JOINED_ROOM, handleJoinedRoom);
    socket.on(SOCKET_EVENTS.RECEIVE_MESSAGE, handleReceiveMessage);
    socket.on(SOCKET_EVENTS.USER_JOINED, handleUserJoined);
    socket.on(SOCKET_EVENTS.USER_LEFT, handleUserLeft);
    socket.on(SOCKET_EVENTS.USER_TYPING, handleTypingUpdate);
    socket.on(SOCKET_EVENTS.USER_STOP_TYPING, handleTypingUpdate);
    socket.on(SOCKET_EVENTS.ONLINE_USERS, handleOnlineUsers);
    socket.on(SOCKET_EVENTS.SERVER_ERROR, handleServerError);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.io.off("reconnect_attempt", handleReconnectAttempt);
      socket.off(SOCKET_EVENTS.JOINED_ROOM, handleJoinedRoom);
      socket.off(SOCKET_EVENTS.RECEIVE_MESSAGE, handleReceiveMessage);
      socket.off(SOCKET_EVENTS.USER_JOINED, handleUserJoined);
      socket.off(SOCKET_EVENTS.USER_LEFT, handleUserLeft);
      socket.off(SOCKET_EVENTS.USER_TYPING, handleTypingUpdate);
      socket.off(SOCKET_EVENTS.USER_STOP_TYPING, handleTypingUpdate);
      socket.off(SOCKET_EVENTS.ONLINE_USERS, handleOnlineUsers);
      socket.off(SOCKET_EVENTS.SERVER_ERROR, handleServerError);
    };
  }, []);

  useEffect(() => {
    const onUnload = () => disconnectSocket();
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, []);

  const joinWorkspace = useCallback((rawUsername, room) => {
    const cleaned = rawUsername.replace(/\s+/g, " ").trim();
    setError(null);
    setIsJoining(true);
    setConnectionState("connecting");
    manualLeaveRef.current = false;
    desiredSessionRef.current = { username: cleaned, room };

    const socket = connectSocket();
    if (socket.connected) {
      socket.emit(SOCKET_EVENTS.JOIN_ROOM, { username: cleaned, room });
    }
  }, []);

  const switchRoom = useCallback((targetRoom) => {
    const socket = getSocket();
    const currentUser = usernameRef.current;
    if (!currentUser || targetRoom === activeRoomRef.current) return;

    if (!socket.connected) {
      setError({
        code: "DISCONNECTED",
        message: "Reconnect to the server before switching rooms.",
      });
      return;
    }

    setIsJoining(true);
    setTypingUsers([]);
    setTimeline([]);
    setOnlineUsers([]);
    setError(null);
    desiredSessionRef.current = { username: currentUser, room: targetRoom };
    socket.emit(SOCKET_EVENTS.JOIN_ROOM, { room: targetRoom });
  }, []);

  const sendMessage = useCallback((rawMessage) => {
    const socket = getSocket();
    const trimmed = rawMessage.trim();
    if (!trimmed) return false;
    if (!socket.connected || !usernameRef.current) {
      setError({
        code: "DISCONNECTED",
        message: "Message not sent — you are currently disconnected.",
      });
      return false;
    }
    socket.emit(SOCKET_EVENTS.SEND_MESSAGE, { message: trimmed });
    return true;
  }, []);

  const emitTyping = useCallback(() => {
    const socket = getSocket();
    if (socket.connected && usernameRef.current) {
      socket.emit(SOCKET_EVENTS.TYPING);
    }
  }, []);

  const emitStopTyping = useCallback(() => {
    const socket = getSocket();
    if (socket.connected && usernameRef.current) {
      socket.emit(SOCKET_EVENTS.STOP_TYPING);
    }
  }, []);

  const leaveWorkspace = useCallback(() => {
    manualLeaveRef.current = true;
    desiredSessionRef.current = null;
    usernameRef.current = null;
    activeRoomRef.current = DEFAULT_ROOM;
    disconnectSocket();

    setHasJoined(false);
    setIsJoining(false);
    setUsername(null);
    setActiveRoom(DEFAULT_ROOM);
    setOnlineUsers([]);
    setTimeline([]);
    setTypingUsers([]);
    setError(null);
    setConnectionState("idle");
  }, []);

  const retryConnection = useCallback(() => {
    setError(null);
    setConnectionState("connecting");
    manualLeaveRef.current = false;
    connectSocket();
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    connectionState,
    transport,
    socketId,
    username,
    activeRoom,
    hasJoined,
    isJoining,
    rooms,
    onlineUsers,
    timeline,
    typingUsers,
    error,
    joinWorkspace,
    switchRoom,
    sendMessage,
    emitTyping,
    emitStopTyping,
    leaveWorkspace,
    retryConnection,
    clearError,
  };
}
