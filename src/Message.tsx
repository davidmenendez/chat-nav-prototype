import { useState } from "react";
import { countInteractive, type ChatMessage } from "./data";

interface Props {
  message: ChatMessage;
  index: number;
  total: number;
  /** Roving tabindex: only the active message is a tab stop. */
  active: boolean;
  /** Whether the message's inner controls are in the tab order. */
  contentTabbable: boolean;
  onSend: (text: string) => void;
  onAction: (text: string) => void;
  /** Focus left this message entirely. */
  onLeave: () => void;
}

export function Message({
  message,
  index,
  total,
  active,
  contentTabbable,
  onSend,
  onAction,
  onLeave,
}: Props) {
  const ti = contentTabbable ? 0 : -1;
  const who = message.role === "user" ? "You" : "Assistant";
  const count = countInteractive(message);
  const firstText = message.blocks.find((b) => b.type === "text");
  const id = message.id;

  return (
    <li
      className={`msg msg--${message.role}`}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          onLeave();
      }}
    >
      <article
        className="msg__card"
        tabIndex={active ? 0 : -1}
        data-msg-id={id}
        data-msg-index={index}
        data-msg-total={total}
        aria-label={`${who}, message ${index + 1} of ${total}`}
        aria-describedby={`${id}-text ${id}-hint`}
      >
        <span id={`${id}-hint`} className="sr-only">
          {count > 0
            ? `${count} interactive items. Press Enter to interact.`
            : "No interactive content."}
        </span>

        {message.blocks.map((b, i) => {
          switch (b.type) {
            case "text":
              return (
                <p key={i} id={b === firstText ? `${id}-text` : undefined}>
                  {b.text}
                </p>
              );
            case "code":
              return (
                <figure key={i} className="code">
                  <figcaption>{b.lang}</figcaption>
                  <pre>
                    <code>{b.code}</code>
                  </pre>
                  <button
                    type="button"
                    tabIndex={ti}
                    onClick={() => {
                      void navigator.clipboard?.writeText(b.code);
                      onAction("Code copied");
                    }}
                  >
                    Copy code
                  </button>
                </figure>
              );
            case "links":
              return (
                <ul key={i} className="plain" aria-label="Links">
                  {b.links.map((l) => (
                    <li key={l.href}>
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noreferrer"
                        tabIndex={ti}
                      >
                        {l.label}
                        <span className="sr-only"> (opens in new tab)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              );
            case "chips":
              return (
                <ul key={i} className="plain chips" aria-label="Suggestions">
                  {b.options.map((o) => (
                    <li key={o}>
                      <button
                        type="button"
                        className="chip"
                        tabIndex={ti}
                        onClick={() => onSend(o)}
                      >
                        {o}
                      </button>
                    </li>
                  ))}
                </ul>
              );
            case "attachments":
              return (
                <ul key={i} className="plain chips" aria-label="Attachments">
                  {b.files.map((f) => (
                    <li key={f.name}>
                      <button
                        type="button"
                        className="chip"
                        tabIndex={ti}
                        onClick={() => onAction(`Opened ${f.name} (prototype)`)}
                      >
                        {f.name} <span className="muted">{f.size}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              );
          }
        })}

        {message.role === "assistant" && (
          <Feedback ti={ti} onAction={onAction} />
        )}
      </article>
    </li>
  );
}

function Feedback({
  ti,
  onAction,
}: {
  ti: number;
  onAction: (t: string) => void;
}) {
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const toggle = (v: "up" | "down") => {
    const next = vote === v ? null : v;
    setVote(next);
    onAction(
      next
        ? `Marked ${v === "up" ? "helpful" : "not helpful"}`
        : "Feedback removed",
    );
  };
  return (
    <div className="actions" role="group" aria-label="Message actions">
      <button
        type="button"
        tabIndex={ti}
        onClick={() => onAction("Message copied")}
      >
        Copy
      </button>
      <button
        type="button"
        tabIndex={ti}
        aria-pressed={vote === "up"}
        onClick={() => toggle("up")}
      >
        Helpful
      </button>
      <button
        type="button"
        tabIndex={ti}
        aria-pressed={vote === "down"}
        onClick={() => toggle("down")}
      >
        Not helpful
      </button>
    </div>
  );
}
