import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChatHeader } from "./ChatHeader";
import { Composer } from "./Composer";
import { replies, seedMessages, type ChatMessage } from "./data";
import {
  INTERACTIVE_SELECTOR,
  MESSAGE_SELECTOR,
  messageAtIndexSelector,
} from "./dom";
import { LiveRegions } from "./LiveRegions";
import { Message } from "./Message";
import type { NavSettings } from "./settings";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { useAnnouncer } from "./useAnnouncer";

/** Where keyboard focus is. Decides which key hint is shown. */
type Zone = "header" | "list" | "content" | "composer";

/** Delay before the canned assistant reply, so it feels like a response. */
const REPLY_DELAY_MS = 400;

/** The regions F6 moves between, in order. */
const F6_REGIONS = ["header", "list", "composer"] as const satisfies readonly Zone[];

interface Props {
  settings: NavSettings;
  /** Lets the lab panel mirror what a screen reader would be told. */
  onLog: (text: string) => void;
}

/** Works out which zone an element belongs to, or null if it is outside all of them. */
function zoneOf(element: HTMLElement, composer: HTMLElement | null): Zone | null {
  if (element.matches(MESSAGE_SELECTOR)) return "list";
  if (element.closest(".msg")) return "content";
  if (element.closest(".chat__header")) return "header";
  if (element === composer) return "composer";
  return null;
}

function keyHints(entryLabel: string): Record<Zone, string> {
  return {
    header: "F6 next region · ? shortcuts",
    list: "↑ ↓ move between messages · Enter interact · Esc message box",
    content: "Tab next item · Esc back to message",
    composer: `${entryLabel} browse messages · Enter send · Shift+Enter new line · ? shortcuts`,
  };
}

/**
 * The chat window, and all of the keyboard navigation between its parts:
 * header, message list, the controls inside a message, and the message box.
 */
export function Chat({ settings, onLog }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>(seedMessages);
  // The message that is the list's tab stop (roving tabindex).
  const [activeIndex, setActiveIndex] = useState(seedMessages.length - 1);
  // The message whose links and buttons are currently in the tab order.
  const [openMessageId, setOpenMessageId] = useState<string | null>(null);
  const [zone, setZone] = useState<Zone>("composer");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const listRef = useRef<HTMLOListElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const repliesSent = useRef(0);

  const { liveTexts, announce } = useAnnouncer(settings.announce, onLog);

  const lastIndex = messages.length - 1;
  const entryLabel = settings.entryKey === "ArrowUp" ? "↑" : "Alt + ↑";

  // ---- Moving focus ----

  const focusComposer = () => composerRef.current?.focus();

  const focusMessage = (index: number) => {
    const clamped = Math.max(0, Math.min(lastIndex, index));
    setActiveIndex(clamped);
    setOpenMessageId(null);
    listRef.current
      ?.querySelector<HTMLElement>(messageAtIndexSelector(clamped))
      ?.focus();
  };

  const focusHeader = () =>
    headerRef.current?.querySelector<HTMLElement>("button")?.focus();

  const leaveListForComposer = () => {
    focusComposer();
    announce("Message box");
  };

  /** F6: move to the next (1) or previous (-1) region. */
  const cycleRegion = (direction: 1 | -1) => {
    const focusRegion: Record<(typeof F6_REGIONS)[number], () => void> = {
      header: focusHeader,
      list: () => focusMessage(activeIndex),
      composer: focusComposer,
    };
    // Focus inside a message counts as being in the list.
    const currentRegion = zone === "content" ? "list" : zone;
    const current = F6_REGIONS.indexOf(currentRegion as (typeof F6_REGIONS)[number]);
    const next = (current + direction + F6_REGIONS.length) % F6_REGIONS.length;
    focusRegion[F6_REGIONS[next]]();
  };

  // Keep the newest message in view.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length]);

  // ---- Sending and resetting ----

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMessage: ChatMessage = {
      id: `u${Date.now()}`,
      role: "user",
      blocks: [{ type: "text", text: trimmed }],
    };
    setMessages((current) => [...current, userMessage]);

    const reply = replies[repliesSent.current++ % replies.length];
    window.setTimeout(() => {
      setMessages((current) => [...current, { ...reply, id: `a${Date.now()}` }]);
      announce("Assistant replied");
    }, REPLY_DELAY_MS);
  };

  const reset = () => {
    setMessages(seedMessages);
    setActiveIndex(seedMessages.length - 1);
    setOpenMessageId(null);
    announce("Conversation reset");
    focusComposer();
  };

  // ---- Keys ----

  /** Keys that work anywhere in the chat: F6 and ?. */
  const handleChatKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented) return;
    if (settings.f6 && event.key === "F6") {
      event.preventDefault();
      cycleRegion(event.shiftKey ? -1 : 1);
      return;
    }
    const isTyping = (event.target as HTMLElement).matches("textarea, input");
    if (event.key === "?" && !isTyping) {
      event.preventDefault();
      setShortcutsOpen(true);
    }
  };

  /** Esc goes back one level: control → message → message box. */
  const handleEscape = (isOnMessage: boolean, messageIndex: number) => {
    if (isOnMessage) {
      leaveListForComposer();
    } else {
      focusMessage(messageIndex);
      announce("Back on message");
    }
  };

  /** Enter on a message: step into its links and buttons. */
  const stepIntoMessage = (messageElement: HTMLElement, messageIndex: number) => {
    const firstControl =
      messageElement.querySelector<HTMLElement>(INTERACTIVE_SELECTOR);
    if (!firstControl) {
      announce("No interactive content in this message");
      return;
    }
    setOpenMessageId(messages[messageIndex].id);
    firstControl.focus();
    announce("Interacting with message. Tab to move between items, Escape to return.");
  };

  /** Keys while focus is on a message or on a control inside one. */
  const handleListKeyDown = (event: KeyboardEvent<HTMLOListElement>) => {
    const target = event.target as HTMLElement;
    const isOnMessage = target.matches(MESSAGE_SELECTOR);
    const messageIndex = Number(
      target.closest<HTMLElement>("[data-msg-index]")?.dataset.msgIndex ??
        activeIndex,
    );

    if (event.key === "Escape") {
      event.preventDefault();
      handleEscape(isOnMessage, messageIndex);
      return;
    }

    // Inside a message, Tab / Enter / Space keep their normal behavior.
    if (!isOnMessage) return;

    switch (event.key) {
      case "ArrowUp":
        event.preventDefault();
        focusMessage(messageIndex - 1);
        break;
      case "ArrowDown":
        event.preventDefault();
        if (messageIndex >= lastIndex) leaveListForComposer();
        else focusMessage(messageIndex + 1);
        break;
      case "Home":
        event.preventDefault();
        focusMessage(0);
        break;
      case "End":
        event.preventDefault();
        focusMessage(lastIndex);
        break;
      case "Enter":
        event.preventDefault();
        stepIntoMessage(target, messageIndex);
        break;
    }
  };

  const enterList = () =>
    focusMessage(settings.entryTarget === "last" ? lastIndex : activeIndex);

  const handleMessageFocus = (index: number, insideControls: boolean) => {
    setActiveIndex(index);
    if (insideControls) {
      setOpenMessageId(messages[index].id);
    } else {
      setOpenMessageId(null);
    }
  };

  const hint = settings.showHint ? keyHints(entryLabel)[zone] : undefined;

  return (
    <div
      className="chat"
      onKeyDown={handleChatKeyDown}
      onFocus={(event) => {
        const nextZone = zoneOf(event.target as HTMLElement, composerRef.current);
        if (nextZone) setZone(nextZone);
      }}
    >
      <ChatHeader
        ref={headerRef}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onReset={reset}
      />

      <section className="chat__messages" aria-label="Conversation">
        {/* No tab stop on the list itself: keyboard users reach it through the active message. */}
        <ol ref={listRef} className="plain list" onKeyDown={handleListKeyDown}>
          {messages.map((message, index) => (
            <Message
              key={message.id}
              message={message}
              index={index}
              total={messages.length}
              isActive={index === activeIndex}
              controlsTabbable={
                openMessageId === message.id ||
                (settings.tabEntersMessage && index === activeIndex)
              }
              onSend={send}
              onAction={announce}
              onFocus={handleMessageFocus}
              onLeave={() =>
                setOpenMessageId((id) => (id === message.id ? null : id))
              }
            />
          ))}
        </ol>
      </section>

      <Composer
        inputRef={composerRef}
        entryKey={settings.entryKey}
        canEnterList={messages.length > 0}
        onEnterList={enterList}
        onSend={send}
        hint={hint}
      />

      <LiveRegions texts={liveTexts} />

      <ShortcutsDialog
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        entryLabel={entryLabel}
      />
    </div>
  );
}
