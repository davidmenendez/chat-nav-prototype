import { countInteractive, type ChatMessage } from "./data";
import { MESSAGE_SELECTOR } from "./dom";
import { FeedbackActions, MessageBlock, type BlockActions } from "./MessageBlock";

interface Props {
  message: ChatMessage;
  /** Position in the list, starting at 0. */
  index: number;
  total: number;
  /** Roving tabindex: only the active message is a tab stop. */
  isActive: boolean;
  /** Whether this message's links and buttons are in the tab order. */
  controlsTabbable: boolean;
  onSend: (text: string) => void;
  onAction: (text: string) => void;
  /** Focus entered this message or a control inside it. */
  onFocus: (index: number, insideControls: boolean) => void;
  /** Focus left this message entirely. */
  onLeave: () => void;
}

const SPEAKER: Record<ChatMessage["role"], string> = {
  user: "You",
  assistant: "Assistant",
};

/**
 * One chat message. The `<article>` is the focus target for list navigation.
 * A screen reader says its name ("Assistant, message 4 of 6"), then its
 * description (the first text block and a hint about interactive items).
 */
export function Message({
  message,
  index,
  total,
  isActive,
  controlsTabbable,
  onSend,
  onAction,
  onFocus,
  onLeave,
}: Props) {
  const { id, role, blocks } = message;
  const interactiveCount = countInteractive(message);
  const firstTextBlock = blocks.find((block) => block.type === "text");
  const textId = `${id}-text`;
  const hintId = `${id}-hint`;

  const actions: BlockActions = {
    tabIndex: controlsTabbable ? 0 : -1,
    onSend,
    onAction,
  };

  const hint =
    interactiveCount > 0
      ? `${interactiveCount} interactive items. Press Enter to interact.`
      : "No interactive content.";

  const handleFocus = (event: React.FocusEvent<HTMLLIElement>) => {
    const isControl = !(event.target as HTMLElement).matches(MESSAGE_SELECTOR);
    onFocus(index, isControl);
  };

  const handleBlur = (event: React.FocusEvent<HTMLLIElement>) => {
    const focusStayedInside = event.currentTarget.contains(
      event.relatedTarget as Node | null,
    );
    if (!focusStayedInside) onLeave();
  };

  return (
    <li
      className={`msg msg--${role}`}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      <article
        className="msg__card"
        tabIndex={isActive ? 0 : -1}
        data-msg-id={id}
        data-msg-index={index}
        aria-label={`${SPEAKER[role]}, message ${index + 1} of ${total}`}
        aria-describedby={`${textId} ${hintId}`}
      >
        <span id={hintId} className="sr-only">
          {hint}
        </span>

        {blocks.map((block, i) => (
          <MessageBlock
            key={i}
            block={block}
            textId={block === firstTextBlock ? textId : undefined}
            actions={actions}
          />
        ))}

        {role === "assistant" && <FeedbackActions {...actions} />}
      </article>
    </li>
  );
}
