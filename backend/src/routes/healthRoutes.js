const express = require("express");

function createHealthRouter(store) {
  const router = express.Router();

  router.get("/health", (_req, res) => {
    res.status(200).json({
      ok: true,
      status: "healthy",
      service: "ConnectHub Backend",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      connectedUsers: store.getTotalConnections(),
      rooms: store.getRoomSummaries(),
    });
  });

  router.get("/api/rooms", (_req, res) => {
    res.status(200).json({
      ok: true,
      rooms: store.getRoomSummaries(),
      totalOnline: store.getTotalConnections(),
    });
  });

  return router;
}

module.exports = { createHealthRouter };
