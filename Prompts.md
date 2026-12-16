# Prompts & Engineering Strategy — ConnectHub (Prodesk Sprint 12 · Track B)

This document records the actual architecture prompts, design strategy, and verification approach used to build **ConnectHub** from scratch.

---

## 1. Project Planning Prompt & Scope

> Build a complete, independent real-time chat application named **ConnectHub** for Prodesk Sprint 12 (Track B: Backend Architecture / Real-Time Systems). Focus on backend architecture, Socket.io, room isolation, strict validation, and clean React client-server integration. Keep all code modular with no database dependency (in-memory state only) and no hardcoded fake chat messages.

**Key Architectural Decisions:**
- Separate the backend cleanly into `server.js` (HTTP/Express bootstrap), `config/` (constants & CORS), `routes/` (health/rooms), `store/` (in-memory room membership, message ring buffer, typing timers), `utils/` (validation), and `socket/chatSocket.js` (event lifecycle).
- Provide two fixed, server-validated rooms: `General` and `Tech Support`.
- Never seed fake messages; show a dedicated empty-room welcome state when a room has 0 messages.

---

## 2. Backend Architecture Strategy

> Create a Node.js CommonJS HTTP server wrapping Express and attaching Socket.io. Read `PORT` and `CLIENT_URL` from environment variables. Expose `GET /health` and configure CORS so only explicitly allowed origins can connect in production. Never leak stack traces to clients.

**Implementation Highlights:**
- `http.createServer(app)` wraps Express with `x-powered-by` disabled and a `16kb` JSON body limit.
- `createCorsOptions()` reads `CLIENT_URL` (supporting comma-separated origins), strips trailing slashes, and rejects unrecognized browser origins while permitting origin-less health checks and CLI/Postman tests.
- Both `polling` and `websocket` transports are enabled so Render/reverse proxies perform reliable handshakes and seamlessly upgrade to WebSocket.
- `SIGINT` and `SIGTERM` handlers close Socket.io and the HTTP server gracefully.

---

## 3. Socket.io Event & Anti-Spoofing Strategy

> Implement `join_room`, `send_message`, `typing`, and `stop_typing` (client → server) alongside `joined_room`, `receive_message`, `user_joined`, `user_left`, `user_typing`, `user_stop_typing`, `online_users`, and `server_error` (server → client). Keep names consistent and never trust client-supplied sender names or room targets inside message payloads.

**Implementation Highlights:**
- `SOCKET_EVENTS` is centralized in a constants module so event names never drift.
- On initial `join_room`, the server validates `username` (2–20 chars, trimmed, control chars stripped, safe character regex) and stores it on `socket.data.username`. Subsequent `join_room` calls (room switches) reuse `socket.data.username` rather than accepting a new name.
- On `send_message`, the server verifies `socket.data.username`, `socket.data.room`, and `socket.rooms.has(activeRoom)`. Any client-supplied `username` is ignored, and a mismatched `room` emits `server_error` (`ROOM_MISMATCH`).
- Validated messages receive a server-generated `crypto.randomUUID()` and ISO timestamp, then emit via `io.to(activeRoom).emit("receive_message", chatMessage)` so the sender also receives the authoritative message.

---

## 4. Room Management & Isolation Strategy

> Enforce strict room isolation so messages and typing indicators in `General` never reach `Tech Support`. Leave the previous room before joining the next one, and broadcast presence updates only to affected rooms.

**Implementation Highlights:**
- `socket.leave(previousRoom)` runs before `socket.join(targetRoom)`.
- `roomStore.addOrMoveUser()` atomically moves the session record, clears any active typing timer in the previous room, and returns boolean flags (`wasTypingInPrevRoom`, `leftRoomCompletely`, `joinedRoomFirstTime`) so duplicate join/leave notices are suppressed when the same username holds two tabs.
- `online_users` deduplicates displayed usernames case-insensitively while tracking every socket ID internally, ensuring a user stays listed until their last socket disconnects from that room.
- Global `io.emit()` is never used for room messages, typing updates, or member lists.

---

## 5. Typing Indicator Strategy

> Emit `typing` when a user starts typing and `stop_typing` when they stop, send a message, clear the input, switch rooms, or disconnect. Auto-clear stale typing states and hide the user's own typing indicator.

**Implementation Highlights:**
- **Client side (`ChatInput`)**: Emits `typing` on the first non-empty keystroke, resets a `2200ms` inactivity timeout on subsequent edits, sends a periodic keepalive every `2600ms` during continuous typing, and emits `stop_typing` immediately on clear, submit, or timer expiration.
- **Server side (`roomStore` + `chatSocket`)**: Maintains a `4000ms` per-socket `setTimeout` fallback that automatically deletes the entry and emits `user_stop_typing` to `io.to(room)` if a client stops responding.
- **Display (`TypingIndicator`)**: Reserves a fixed vertical slot above the composer to prevent layout shift and filters out the active user's own username before formatting `"Samfraj is typing..."`.

---

## 6. React Integration Strategy (StrictMode-Safe)

> Build a reusable `socket.io-client` singleton service and a `useSocket` hook that attaches listeners once, cleans up exact handler references on unmount, avoids duplicate connections in React StrictMode, and handles reconnects gracefully.

**Implementation Highlights:**
- `services/socket.js` lazily instantiates a single `Socket` with `autoConnect: false`, `reconnection: true`, and `VITE_SERVER_URL`.
- `hooks/useSocket.js` stores `desiredSessionRef`, `activeRoomRef`, and `usernameRef` so listener callbacks never require `useEffect` to tear down and re-subscribe on every state change.
- On `connect` (including automatic reconnects), the hook re-emits `join_room` for `desiredSessionRef.current` so sessions recover cleanly.
- Every `socket.on(event, fn)` has a matching `socket.off(event, fn)` inside the cleanup function.

---

## 7. Testing & Debugging Approach

Verification covers both automated and live checks during development:
1. Syntax validation (`node --check`) across all CommonJS backend modules.
2. Production Vite build (`npm run build`) inside `Sprint-12-ConnectHub/frontend` and Next.js typegen/TypeScript/build verification on the preview host.
3. Live Socket.io integration tests verifying handshake logging, username validation, empty/oversized message rejection, username anti-spoofing, room-mismatch rejection, two-way messaging, typing indicator start/stop/isolation, room switching cleanup, and disconnect membership updates.
4. Two-browser-context Playwright testing (Samfraj and Rahul) checking end-to-end UI rendering, real-time cross-tab messaging, typing indicators, room isolation, and responsive mobile drawer behavior (`1280×800` and `390×844`).

*(Note: No automated unit test runner such as Jest/Vitest was bundled to keep dependencies minimal for Sprint 12.)*

---

## 8. Deployment Preparation

- Added `.env.example` files for both `backend/` (`PORT`, `CLIENT_URL`) and `frontend/` (`VITE_SERVER_URL`).
- Added `.gitignore` excluding `node_modules/`, build outputs, logs, and all `.env` files.
- Verified `package.json` `start` (`node src/server.js`) and `engines.node` (`>=18.17.0`) for Render Web Service deployment, and `vite build` output (`dist`) for Vercel deployment.
