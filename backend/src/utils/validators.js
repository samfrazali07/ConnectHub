const { ALLOWED_ROOM_NAMES, LIMITS } = require("../config/constants");

const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const USERNAME_ALLOWED_REGEX = /^[\p{L}\p{N}_\-. ]+$/u;

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateUsername(raw) {
  if (typeof raw !== "string") {
    return {
      ok: false,
      code: "INVALID_USERNAME",
      error: "Username must be a valid text value.",
    };
  }

  const cleaned = raw.replace(CONTROL_CHARS_REGEX, "").replace(/\s+/g, " ").trim();

  if (cleaned.length === 0) {
    return {
      ok: false,
      code: "INVALID_USERNAME",
      error: "Username is required.",
    };
  }

  if (cleaned.length < LIMITS.USERNAME_MIN) {
    return {
      ok: false,
      code: "INVALID_USERNAME",
      error: `Username must be at least ${LIMITS.USERNAME_MIN} characters.`,
    };
  }

  if (cleaned.length > LIMITS.USERNAME_MAX) {
    return {
      ok: false,
      code: "INVALID_USERNAME",
      error: `Username cannot exceed ${LIMITS.USERNAME_MAX} characters.`,
    };
  }

  if (!USERNAME_ALLOWED_REGEX.test(cleaned)) {
    return {
      ok: false,
      code: "INVALID_USERNAME",
      error:
        "Username may only contain letters, numbers, spaces, hyphens, dots, or underscores.",
    };
  }

  return { ok: true, value: cleaned };
}

function validateRoomName(raw) {
  if (typeof raw !== "string") {
    return {
      ok: false,
      code: "INVALID_ROOM",
      error: "Room name must be a valid text value.",
    };
  }

  const trimmed = raw.trim();
  if (!ALLOWED_ROOM_NAMES.includes(trimmed)) {
    return {
      ok: false,
      code: "INVALID_ROOM",
      error: `Invalid room "${trimmed}". Available rooms: ${ALLOWED_ROOM_NAMES.join(", ")}.`,
    };
  }

  return { ok: true, value: trimmed };
}

function validateMessage(raw) {
  if (typeof raw !== "string") {
    return {
      ok: false,
      code: "INVALID_MESSAGE",
      error: "Message payload must be a string.",
    };
  }

  const cleaned = raw.replace(CONTROL_CHARS_REGEX, "").replace(/\r\n/g, "\n").trim();

  if (cleaned.length < LIMITS.MESSAGE_MIN) {
    return {
      ok: false,
      code: "EMPTY_MESSAGE",
      error: "Message cannot be empty.",
    };
  }

  if (cleaned.length > LIMITS.MESSAGE_MAX) {
    return {
      ok: false,
      code: "MESSAGE_TOO_LONG",
      error: `Message cannot exceed ${LIMITS.MESSAGE_MAX} characters.`,
    };
  }

  return { ok: true, value: cleaned };
}

module.exports = {
  isPlainObject,
  validateUsername,
  validateRoomName,
  validateMessage,
};
