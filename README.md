# ConnectHub — Real-Time Chat Application (Prodesk Sprint 12 · Track B)

ConnectHub is a standalone, modular, real-time multi-room chat application built from scratch with **Node.js**, **Express.js**, **Socket.io**, **React**, and **Vite** for **Prodesk Sprint 12 (Track B: Backend Architecture / Real-Time Systems)**.

---

## Features

- **Username Entry & Validation**: Session-entry modal enforcing 2–20 characters, automatic trimming, allowed-character validation, and both client- and server-side checks.
- **Instant Bidirectional Messaging**: Powered by Socket.io (`polling` + automatic `websocket` upgrade) with server-assigned UUIDs, ISO timestamps, auto-scrolling, and distinct styling for outgoing vs. incoming messages. Senders always receive their own message back from the room broadcast.
- **Strict Chat Room Isolation**: Separate **General** and **Tech Support** rooms using native Socket.io rooms (`socket.join`, `socket.leave`, `io.to(room).emit`, `socket.to(room).emit`). Messages and typing indicators never cross room boundaries.
- **Real-Time Typing Indicators**: Room-scoped `typing` / `stop_typing` events with client inactivity debounce, server-side auto-expiration timeout, and automatic cleanup on message send, room switch, or disconnect. Users never see their own typing indicator.
- **Live Online Users List**: Synchronized per active room, deduplicated case-insensitively by username while tracking multiple sockets per user accurately.
- **Connection & Reconnection Status**: Live indicator (`Standby`, `Connecting`, `Connected`, `Reconnecting`, `Disconnected`, `Offline`) showing the active transport (`WS` / `HTTP`), plus an inline disconnected banner with a manual retry button.
- **Anti-Spoofing & Safe Error Handling**: Sender identity and active room are stored in server-side `socket.data`. Client-supplied usernames inside `send_message` payloads are ignored, mismatched room targets are rejected via `server_error`, and stack traces are never exposed to the client.
- **Responsive Light UI**: Clean, modern light-theme workspace designed for desktop, tablet, and mobile with a collapsible sidebar drawer and empty-room states.

---

## Technology Stack

### Backend
- Node.js (CommonJS, built-in `node:http` & `node:crypto`)
- Express.js
- Socket.io (v4)
- CORS
- dotenv

### Frontend
- React.js (functional components & hooks, JavaScript JSX)
- Vite
- `socket.io-client`
- Pure CSS3 (custom properties, Flexbox/Grid, responsive drawer)
- `lucide-react` icons

> **Storage Note:** Per Sprint 12 requirements, no database is used. Active sessions, typing timers, and a bounded per-room recent message buffer (up to 100 messages per room) are stored strictly in memory.

---

## Folder Structure

```text
Sprint-12-ConnectHub/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── constants.js       # Allowed rooms, payload limits, shared event names
│   │   │   └── cors.js            # Dynamic CORS origin helper reading CLIENT_URL
│   │   ├── routes/
│   │   │   └── healthRoutes.js    # GET /health and GET /api/rooms
│   │   ├── socket/
│   │   │   └── chatSocket.js      # Socket.io handshake, room, messaging & typing handlers
│   │   ├── store/
│   │   │   └── roomStore.js       # In-memory sessions, deduplicated presence, history, timers
│   │   ├── utils/
│   │   │   └── validators.js      # Server-side validation for usernames, rooms, and messages
│   │   └── server.js              # Express app, Node HTTP server, Socket.io attachment
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Chat/
│   │   │   │   ├── ChatHeader.jsx
│   │   │   │   ├── ChatInput.jsx
│   │   │   │   ├── ChatMessage.jsx
│   │   │   │   ├── ConnectionStatus.jsx
│   │   │   │   ├── MessageList.jsx
│   │   │   │   ├── RoomSelector.jsx
│   │   │   │   ├── TypingIndicator.jsx
│   │   │   │   └── UserList.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── UsernameModal.jsx
│   │   ├── hooks/
│   │   │   └── useSocket.js       # StrictMode-safe singleton Socket.io React hook
│   │   ├── pages/
│   │   │   └── ChatPage.jsx
│   │   ├── services/
│   │   │   └── socket.js          # Reusable socket.io-client wrapper
│   │   ├── utils/
│   │   │   └── helpers.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
├── Prompts.md
└── README.md
```

---

## Local Setup & Installation

### Prerequisites
- Node.js `>= 18.17.0`
- npm `>= 9`

### 1. Backend Setup
```bash
cd Sprint-12-ConnectHub/backend
cp .env.example .env
npm install
npm run dev
```
- Default backend URL: `http://localhost:5000`
- Health check endpoint: `GET http://localhost:5000/health`

### 2. Frontend Setup
Open a second terminal:
```bash
cd Sprint-12-ConnectHub/frontend
cp .env.example .env
npm install
npm run dev
```
- Default frontend URL: `http://localhost:5173`

---

## Environment Variables

### Backend (`backend/.env.example`)
```env
PORT=5000
CLIENT_URL=http://localhost:5173
```
*(You may pass multiple comma-separated origins to `CLIENT_URL` in production if needed.)*

### Frontend (`frontend/.env.example`)
```env
VITE_SERVER_URL=http://localhost:5000
```

Never commit actual `.env` files to GitHub.

---

## HTTP Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | Basic service status summary |
| `GET` | `/health` | Health check returning uptime, connected user count, and room summaries |
| `GET` | `/api/rooms` | Public allowed room definitions and online user counts (never returns messages) |

---

## Socket.io Event Documentation

### Client → Server
| Event | Payload | Validation & Server Behavior |
| --- | --- | --- |
| `join_room` | `{ username?: string, room: string }` | Requires valid `username` (2–20 chars) on first join; preserves `socket.data.username` when switching rooms. Validates `room` against `["General", "Tech Support"]`. Leaves previous room, clears typing timer, joins target room. |
| `send_message` | `{ message: string }` | Verifies socket is joined to an active room. Ignores any client-supplied `username` and rejects mismatched `room`. Rejects empty messages or messages `> 1000` chars. Broadcasts `receive_message` to `io.to(activeRoom)`. |
| `typing` | *(none required)* | Marks the socket as typing in its server-verified active room, refreshes the 4s auto-expire timer, and emits `user_typing` to `socket.to(activeRoom)`. |
| `stop_typing` | *(none required)* | Clears the typing state and emits `user_stop_typing` to `socket.to(activeRoom)`. |

### Server → Client
| Event | Payload | Scope |
| --- | --- | --- |
| `joined_room` | `{ room, username, socketId, users, messages, typingUsers, availableRooms, timestamp }` | Joining socket only |
| `receive_message` | `{ id, username, message, room, timestamp }` | `io.to(room)` (includes sender) |
| `user_joined` | `{ id, username, room, timestamp }` | `socket.to(room)` |
| `user_left` | `{ id, username, room, timestamp }` | `io.to(previousRoom)` |
| `user_typing` | `{ username, room, typingUsers, timestamp }` | `socket.to(room)` (excludes typer) |
| `user_stop_typing` | `{ username, room, typingUsers, timestamp }` | `socket.to(room)` or `io.to(room)` on timeout/leave |
| `online_users` | `{ room, users, count, roomCounts }` | `io.to(room)` |
| `server_error` | `{ code, message, timestamp }` | Emitting socket only |

---

## Testing With Two Browser Sessions

1. Start both backend (`http://localhost:5000`) and frontend (`http://localhost:5173`).
2. Open **Browser 1** (normal window) at `http://localhost:5173`.
   - Confirm empty or 1-character usernames are rejected.
   - Enter `Samfraj`, keep `General` selected, click **Join Workspace**.
   - Check backend terminal for `[ConnectHub] Client connected` and `[ConnectHub] Room join`.
3. Open **Browser 2** (incognito window) at `http://localhost:5173`.
   - Enter `Rahul`, select `General`, click **Join Workspace**.
   - Verify Browser 1 displays `Rahul joined #General` and both sidebars show 2 online users (`Samfraj`, `Rahul`).
4. **Two-Way Messaging**: Send a message from Samfraj and reply from Rahul. Verify instant delivery on both screens, timestamps, and distinct own (right/indigo) vs. peer (left/slate) bubble styling.
5. **Typing Indicator**: Start typing in Browser 1 without pressing Enter. Verify Browser 2 displays `Samfraj is typing...` and Browser 1 does **not** show its own typing indicator. Pause typing for ~2.5s and verify it disappears.
6. **Room Isolation**: In Browser 2 (Rahul), click `# Tech Support` in the sidebar.
   - Verify Browser 1 shows `Rahul left #General` and online count drops to 1.
   - Send a message in `General` and a message in `Tech Support`. Confirm neither crosses to the other room.
7. **Room Switching & Typing Cleanup**: Start typing in `General` and switch to `Tech Support` without sending. Verify the previous room's messages and typing indicator do not appear in the new room.
8. **Disconnect**: Close Browser 2 and verify Browser 1 reflects the updated online users list and departure notice (when in the same room), and backend logs `[ConnectHub] Client disconnected`.
9. **Responsive UI**: Resize to mobile width (`375px`) and confirm the hamburger menu opens the slide-over sidebar drawer and switches rooms cleanly.

---

## Deployment Instructions

### Backend — Render
1. Push the `Sprint-12-ConnectHub` directory to a GitHub repository.
2. On [Render](https://render.com), click **New → Web Service** and connect the repository.
3. Configure:
   - **Root Directory:** `backend` *(or `Sprint-12-ConnectHub/backend` if pushing the outer monorepo)*
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Add environment variable:
   - `CLIENT_URL` = `https://your-frontend.vercel.app` *(update once Vercel deploys)*
   - *(Render injects `PORT` automatically.)*
5. Deploy and verify `https://your-backend.onrender.com/health` returns `{ "ok": true }`.

### Frontend — Vercel
1. On [Vercel](https://vercel.com), click **Add New → Project** and import the same repository.
2. Configure:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend` *(or `Sprint-12-ConnectHub/frontend`)*
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add environment variable:
   - `VITE_SERVER_URL` = `https://your-backend.onrender.com`
4. Deploy. Copy the assigned Vercel URL back into Render's `CLIENT_URL` environment variable and redeploy the Render backend if required.

---

## Known Limitations & Security Notes

- **Temporary Session Identities**: Usernames are temporary session labels stored on `socket.data.username` for the lifetime of a socket connection. They are **not** authenticated or verified accounts.
- **Not a Production-Hardened Messaging Platform**: ConnectHub is an educational Sprint 12 real-time architecture project. It does not implement end-to-end encryption, persistent database storage, rate limiting, spam moderation, or horizontal Socket.io scaling (e.g., Redis adapter).
- **In-Memory State**: Restarting or redeploying the backend clears the in-memory recent message buffer (max 100 messages/room) and active session maps. Connected clients automatically reconnect and rejoin their last active room.
