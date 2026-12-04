import { useState, type KeyboardEvent, type RefObject } from "react";
import type { NavSettings } from "./settings";

interface Props {
  /** Owned by `Chat`, so it can move focus here from anywhere. */
  inputRef: RefObject<HTMLTextAreaElement | null>;
  entryKey: NavSettings["entryKey"];
  /** False when there are no messages to move into. */
  canEnterList: boolean;
  onEnterList: () => void;
  onSend: (text: string) => void;
  /** Key hint shown under the box. Leave out to hide it. */
  hint?: string;
}

const caretIsAtStart = (input: HTMLTextAreaElement) =>
  input.selectionStart === 0 && input.selectionEnd === 0;

/** True when this key press should leave the message box and enter the message list. */
function isListEntryKey(
  event: KeyboardEvent<HTMLTextAreaElement>,
  entryKey: NavSettings["entryKey"],
): boolean {
  if (event.key !== "ArrowUp") return false;
  if (entryKey === "Alt+ArrowUp") return event.altKey;
  // Plain ↑ only counts at the very start, otherwise it moves the caret as usual.
  return !event.altKey && !event.shiftKey && caretIsAtStart(event.currentTarget);
}

/** The message box, send button and contextual key hint. */
export function Composer({
  inputRef,
  entryKey,
  canEnterList,
  onEnterList,
  onSend,
  hint,
}: Props) {
  const [draft, setDraft] = useState("");

  const sendDraft = () => {
    onSend(draft);
    setDraft("");
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const isPlainEnter =
      event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing;
    if (isPlainEnter) {
      event.preventDefault();
      sendDraft();
      return;
    }
    if (canEnterList && isListEntryKey(event, entryKey)) {
      event.preventDefault();
      onEnterList();
    }
  };

  return (
    <footer className="chat__composer">
      <label htmlFor="composer" className="sr-only">
        Message
      </label>
      <div className="composer__row">
        <textarea
          id="composer"
          ref={inputRef}
          rows={2}
          value={draft}
          placeholder="Type a message"
          aria-describedby={hint ? "composer-hint" : undefined}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          type="button"
          className="primary"
          onClick={() => {
            sendDraft();
            inputRef.current?.focus();
          }}
        >
          Send
        </button>
      </div>
      {hint && (
        <p id="composer-hint" className="hint">
          {hint}
        </p>
      )}
    </footer>
  );
}
