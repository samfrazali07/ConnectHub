import { AlertCircle, Send, WifiOff, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { LIMITS } from "../../utils/helpers.js";

const TYPING_IDLE_MS = 2200;
const TYPING_KEEPALIVE_MS = 2600;

export default function ChatInput({
  roomName,
  connectionState,
  hasJoined,
  isJoining,
  error,
  onSendMessage,
  onTyping,
  onStopTyping,
  onRetryConnection,
  onClearError,
}) {
  const [value, setValue] = useState("");
  const inputRef = useRef(null);
  const timerRef = useRef(null);
  const isTypingRef = useRef(false);
  const lastEmitRef = useRef(0);

  const isConnected = connectionState === "connected";
  const isDisabled = !hasJoined || isJoining || !isConnected;
  const isOverLimit = value.length > LIMITS.MESSAGE_MAX;
  const canSend = !isDisabled && value.trim().length > 0 && !isOverLimit;

  const stopTypingNow = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (isTypingRef.current) {
      isTypingRef.current = false;
      onStopTyping();
    }
  }, [onStopTyping]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      isTypingRef.current = false;
    };
  }, [roomName]);

  useEffect(() => {
    if (hasJoined && !isJoining && isConnected) {
      inputRef.current?.focus();
    }
  }, [hasJoined, isJoining, isConnected, roomName]);

  const handleChange = (e) => {
    const next = e.target.value;
    setValue(next);
    if (error) onClearError();
    if (isDisabled) return;

    if (next.trim().length === 0) {
      stopTypingNow();
      return;
    }

    const now = Date.now();
    if (!isTypingRef.current || now - lastEmitRef.current >= TYPING_KEEPALIVE_MS) {
      isTypingRef.current = true;
      lastEmitRef.current = now;
      onTyping();
    }

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (isTypingRef.current) {
        isTypingRef.current = false;
        onStopTyping();
      }
      timerRef.current = null;
    }, TYPING_IDLE_MS);
  };

  const submit = () => {
    if (!canSend) return;
    stopTypingNow();
    if (onSendMessage(value)) {
      setValue("");
      inputRef.current?.focus();
    }
  };

  const showOfflineBanner =
    hasJoined &&
    (connectionState === "disconnected" ||
      connectionState === "reconnecting" ||
      connectionState === "error");

  return (
    <div className="composer-area">
      <div className="composer-inner">
        {showOfflineBanner && (
          <div
            className={`alert-banner ${
              connectionState === "reconnecting"
                ? "alert-banner--warn"
                : "alert-banner--error"
            }`}
            role="alert"
          >
            <span className="alert-banner__text">
              <WifiOff size={14} />
              <span>
                {connectionState === "reconnecting"
                  ? "Connection lost. Reconnecting to ConnectHub..."
                  : "Disconnected from the server. Messages cannot be sent right now."}
              </span>
            </span>
            <button type="button" className="retry-btn" onClick={onRetryConnection}>
              Retry
            </button>
          </div>
        )}

        {hasJoined && error && !showOfflineBanner && (
          <div className="alert-banner alert-banner--error" role="alert">
            <span className="alert-banner__text">
              <AlertCircle size={14} />
              <span>{error.message}</span>
            </span>
            <button
              type="button"
              className="icon-btn icon-btn--ghost"
              onClick={onClearError}
              aria-label="Dismiss error"
            >
              <X size={14} />
            </button>
          </div>
        )}

        <form
          className="composer-form"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label htmlFor="connecthub-input" className="sr-only">
            Message #{roomName}
          </label>
          <textarea
            id="connecthub-input"
            ref={inputRef}
            rows={1}
            className="composer-input"
            disabled={isDisabled}
            value={value}
            maxLength={LIMITS.MESSAGE_MAX + 50}
            placeholder={
              !hasJoined
                ? "Enter a username to join..."
                : !isConnected
                  ? "Waiting for server connection..."
                  : `Message #${roomName}...`
            }
            onChange={handleChange}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
          />
          <button
            type="submit"
            className="send-btn"
            disabled={!canSend}
            aria-label="Send message"
          >
            <Send size={15} />
            <span>Send</span>
          </button>
        </form>

        <div className="composer-hint">
          <span>Enter to send · Shift+Enter for new line</span>
          <span className={isOverLimit ? "composer-hint__count--over" : ""}>
            {value.length} / {LIMITS.MESSAGE_MAX}
          </span>
        </div>
      </div>
    </div>
  );
}
