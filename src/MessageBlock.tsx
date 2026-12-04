import { useState } from "react";
import type { Block } from "./data";

/** What every control inside a message needs from the message. */
export interface BlockActions {
  /** 0 when the message's controls are in the tab order, -1 when they are not (roving tabindex). */
  tabIndex: 0 | -1;
  /** Sends a chat message, for example when a suggestion chip is chosen. */
  onSend: (text: string) => void;
  /** Reports a small action ("Code copied") so it can be announced. */
  onAction: (text: string) => void;
}

interface MessageBlockProps {
  block: Block;
  /** Set on the first text block, so the message can use it as its description. */
  textId?: string;
  actions: BlockActions;
}

/** Renders one piece of a message: text, code, links, suggestion chips or attachments. */
export function MessageBlock({ block, textId, actions }: MessageBlockProps) {
  const { tabIndex, onSend, onAction } = actions;

  switch (block.type) {
    case "text":
      return <p id={textId}>{block.text}</p>;

    case "code":
      return (
        <figure className="code">
          <figcaption>{block.lang}</figcaption>
          <pre>
            <code>{block.code}</code>
          </pre>
          <button
            type="button"
            tabIndex={tabIndex}
            onClick={() => {
              void navigator.clipboard?.writeText(block.code);
              onAction("Code copied");
            }}
          >
            Copy code
          </button>
        </figure>
      );

    case "links":
      return (
        <ul className="plain" aria-label="Links">
          {block.links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                target="_blank"
                rel="noreferrer"
                tabIndex={tabIndex}
              >
                {link.label}
                <span className="sr-only"> (opens in new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      );

    case "chips":
      return (
        <ul className="plain chips" aria-label="Suggestions">
          {block.options.map((option) => (
            <li key={option}>
              <button
                type="button"
                className="chip"
                tabIndex={tabIndex}
                onClick={() => onSend(option)}
              >
                {option}
              </button>
            </li>
          ))}
        </ul>
      );

    case "attachments":
      return (
        <ul className="plain chips" aria-label="Attachments">
          {block.files.map((file) => (
            <li key={file.name}>
              <button
                type="button"
                className="chip"
                tabIndex={tabIndex}
                onClick={() => onAction(`Opened ${file.name} (prototype)`)}
              >
                {file.name} <span className="muted">{file.size}</span>
              </button>
            </li>
          ))}
        </ul>
      );
  }
}

type Vote = "up" | "down";

const VOTE_ANNOUNCEMENT: Record<Vote, string> = {
  up: "Marked helpful",
  down: "Marked not helpful",
};

/**
 * The Copy / Helpful / Not helpful toolbar under an assistant message.
 * It has `FEEDBACK_BUTTON_COUNT` buttons (see `data.ts`); keep the two in sync.
 */
export function FeedbackActions({ tabIndex, onAction }: BlockActions) {
  const [vote, setVote] = useState<Vote | null>(null);

  const toggleVote = (clicked: Vote) => {
    const next = vote === clicked ? null : clicked;
    setVote(next);
    onAction(next ? VOTE_ANNOUNCEMENT[next] : "Feedback removed");
  };

  return (
    <div className="actions" role="group" aria-label="Message actions">
      <button
        type="button"
        tabIndex={tabIndex}
        onClick={() => onAction("Message copied")}
      >
        Copy
      </button>
      <button
        type="button"
        tabIndex={tabIndex}
        aria-pressed={vote === "up"}
        onClick={() => toggleVote("up")}
      >
        Helpful
      </button>
      <button
        type="button"
        tabIndex={tabIndex}
        aria-pressed={vote === "down"}
        onClick={() => toggleVote("down")}
      >
        Not helpful
      </button>
    </div>
  );
}
