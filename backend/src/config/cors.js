/**
 * Builds CORS origin configuration from CLIENT_URL (supports comma-separated origins).
 * Never falls back to wildcard "*" in production when CLIENT_URL is explicitly configured.
 */
function parseAllowedOrigins() {
  const raw = process.env.CLIENT_URL || "http://localhost:5173";
  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

function createCorsOptions() {
  const allowedOrigins = parseAllowedOrigins();

  return {
    origin(origin, callback) {
      // Allow requests with no Origin header (e.g. curl, Postman, server-to-server health checks).
      if (!origin) {
        return callback(null, true);
      }

      const normalized = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS policy"));
    },
    methods: ["GET", "POST", "OPTIONS"],
    credentials: true,
  };
}

module.exports = {
  parseAllowedOrigins,
  createCorsOptions,
};
