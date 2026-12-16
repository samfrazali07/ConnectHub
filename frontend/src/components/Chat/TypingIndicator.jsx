import { formatTypingText } from "../../utils/helpers.js";

export default function TypingIndicator({ typingUsers }) {
  const label = formatTypingText(typingUsers);

  return (
    <div className="typing-bar" aria-live="polite">
      {label ? (
        <>
          <span className="typing-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span>{label}</span>
        </>
      ) : null}
    </div>
  );
}
