require("dotenv").config();

const http = require("node:http");
const express = require("express");
const cors = require("cors");
const { Server } = require("socket.io");

const { createCorsOptions, parseAllowedOrigins } = require("./config/cors");
const { RoomStore } = require("./store/roomStore");
const { createHealthRouter } = require("./routes/healthRoutes");
const { registerChatSocket } = require("./socket/chatSocket");

const PORT = Number(process.env.PORT) || 5000;
const corsOptions = createCorsOptions();
const store = new RoomStore();

const app = express();
app.disable("x-powered-by");
app.use(cors(corsOptions));
app.use(express.json({ limit: "16kb" }));

app.get("/", (_req, res) => {
  res.status(200).json({
    service: "ConnectHub Real-Time Chat Server",
    status: "running",
    health: "/health",
  });
});

app.use("/", createHealthRouter(store));

// 404 fallback
app.use((_req, res) => {
  res.status(404).json({ ok: false, error: "Route not found" });
});

// Safe error handler (never exposes stack traces to clients)
app.use((err, _req, res, _next) => {
  const status = err.message && err.message.includes("CORS") ? 403 : 500;
  console.error("[ConnectHub] HTTP error:", err.message);
  res.status(status).json({
    ok: false,
    error: status === 403 ? "Forbidden origin" : "Internal server error",
  });
});

// Create Node.js HTTP server and attach Socket.io with polling + WebSocket support
const server = http.createServer(app);
const io = new Server(server, {
  cors: corsOptions,
  transports: ["polling", "websocket"],
  pingTimeout: 20000,
  pingInterval: 25000,
});

registerChatSocket(io, store);

server.listen(PORT, () => {
  console.log(`[ConnectHub] Backend server listening on port ${PORT}`);
  console.log(
    `[ConnectHub] Allowed CORS origins: ${parseAllowedOrigins().join(", ")}`
  );
  console.log(`[ConnectHub] Health endpoint: GET /health`);
});

function shutdown(signal) {
  console.log(`[ConnectHub] Received ${signal}. Shutting down gracefully...`);
  io.close(() => {
    server.close(() => {
      process.exit(0);
    });
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
