import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { replies, seedMessages, type ChatMessage } from "./data";
import { Message } from "./Message";
import { ShortcutsDialog } from "./ShortcutsDialog";
import type { NavSettings } from "./settings";

type Zone = "header" | "list" | "content" | "composer";

interface Props {
  settings: NavSettings;
  /** Lets the lab panel mirror what a screen reader would be told. */
  onLog: (text: string) => void;
}

const INTERACTIVE = "a[href], button";

export function Chat({ settings, onLog }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>(seedMessages);
  const [active, setActive] = useState(seedMessages.length - 1); // roving tabindex target
  const [contentFor, setContentFor] = useState<string | null>(null); // message whose inner controls are tabbable
  const [zone, setZone] = useState<Zone>("composer");
  const [live, setLive] = useState("");
  const [dialog, setDialog] = useState(false);
  const [draft, setDraft] = useState("");

  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const replyCount = useRef(0);

  const entryLabel = settings.entryKey === "ArrowUp" ? "↑" : "Alt + ↑";

  const announce = useCallback(
    (text: string) => {
      onLog(text);
      if (!settings.announce) return;
      setLive("");
      // Re-set on next frame so repeated identical messages are re-announced.
      requestAnimationFrame(() => setLive(text));
    },
    [onLog, settings.announce],
  );

  const card = (i: number) =>
    listRef.current?.querySelector<HTMLElement>(`[data-msg-index="${i}"]`);

  const focusCard = (i: number) => {
    const n = Math.max(0, Math.min(messages.length - 1, i));
    setActive(n);
    setContentFor(null);
    card(n)?.focus();
  };

  const focusComposer = () => inputRef.current?.focus();

  // Keep the newest message in view.
  useEffect(() => {
    const l = listRef.current;
    if (l) l.scrollTop = l.scrollHeight;
  }, [messages.length]);

  const send = (text: string) => {
    const t = text.trim();
    if (!t) return;
    const id = `u${Date.now()}`;
    setMessages((m) => [
      ...m,
      { id, role: "user", blocks: [{ type: "text", text: t }] },
    ]);
    const r = replies[replyCount.current++ % replies.length];
    window.setTimeout(() => {
      setMessages((m) => [...m, { ...r, id: `a${Date.now()}` }]);
      announce("Assistant replied");
    }, 400);
  };

  const reset = () => {
    setMessages(seedMessages);
    setActive(seedMessages.length - 1);
    setContentFor(null);
    announce("Conversation reset");
    focusComposer();
  };

  // ---- Region cycling (F6) ----
  const cycleRegion = (dir: 1 | -1) => {
    const order: Zone[] = ["header", "list", "composer"];
    const cur = zone === "content" ? "list" : zone;
    const next =
      order[(order.indexOf(cur) + dir + order.length) % order.length];
    if (next === "header")
      headerRef.current?.querySelector<HTMLElement>("button")?.focus();
    else if (next === "list") focusCard(active);
    else focusComposer();
  };

  // ---- Root-level keys ----
  const onRootKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.defaultPrevented) return;
    if (settings.f6 && e.key === "F6") {
      e.preventDefault();
      cycleRegion(e.shiftKey ? -1 : 1);
      return;
    }
    const typing = (e.target as HTMLElement).matches("textarea, input");
    if (e.key === "?" && !typing) {
      e.preventDefault();
      setDialog(true);
    }
  };

  // ---- Message list keys ----
  const onListKeyDown = (e: KeyboardEvent<HTMLOListElement>) => {
    const t = e.target as HTMLElement;
    const onCard = t.matches("[data-msg-id]");
    const idx = Number(
      t.closest<HTMLElement>("[data-msg-index]")?.dataset.msgIndex ?? active,
    );

    if (e.key === "Escape") {
      e.preventDefault();
      if (onCard) {
        focusComposer();
        announce("Message box");
      } else {
        focusCard(idx);
        announce("Back on message");
      }
      return;
    }

    if (!onCard) return; // inside a message: native Tab / Enter / Space behaviour

    switch (e.key) {
      case "ArrowUp":
        e.preventDefault();
        focusCard(idx - 1);
        break;
      case "ArrowDown":
        e.preventDefault();
        if (idx >= messages.length - 1) {
          focusComposer();
          announce("Message box");
        } else focusCard(idx + 1);
        break;
      case "Home":
        e.preventDefault();
        focusCard(0);
        break;
      case "End":
        e.preventDefault();
        focusCard(messages.length - 1);
        break;
      case "Enter": {
        e.preventDefault();
        const first = t.querySelector<HTMLElement>(INTERACTIVE);
        if (!first) {
          announce("No interactive content in this message");
          break;
        }
        setContentFor(messages[idx].id);
        first.focus();
        announce(
          "Interacting with message. Tab to move between items, Escape to return.",
        );
        break;
      }
    }
  };

  // ---- Composer keys ----
  const onComposerKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(draft);
      setDraft("");
      return;
    }
    const ta = e.currentTarget;
    const atStart = ta.selectionStart === 0 && ta.selectionEnd === 0;
    const isEntry =
      settings.entryKey === "ArrowUp"
        ? e.key === "ArrowUp" && !e.altKey && !e.shiftKey && atStart
        : e.key === "ArrowUp" && e.altKey;
    if (isEntry && messages.length) {
      e.preventDefault();
      focusCard(settings.entryTarget === "last" ? messages.length - 1 : active);
    }
  };

  const hint: Record<Zone, string> = {
    header: "F6 next region · ? shortcuts",
    list: "↑ ↓ move between messages · Enter interact · Esc message box",
    content: "Tab next item · Esc back to message",
    composer: `${entryLabel} browse messages · Enter send · Shift+Enter new line · ? shortcuts`,
  };

  return (
    <div
      className="chat"
      ref={rootRef}
      onKeyDown={onRootKeyDown}
      onFocus={(e) => {
        const t = e.target as HTMLElement;
        if (t.matches("[data-msg-id]")) setZone("list");
        else if (t.closest(".msg")) setZone("content");
        else if (t.closest(".chat__header")) setZone("header");
        else if (t === inputRef.current) setZone("composer");
      }}
    >
      <header className="chat__header" ref={headerRef} aria-label="Chat header">
        <h1>Carbon AI chat (prototype)</h1>
        <div>
          <button type="button" onClick={() => setDialog(true)}>
            Shortcuts
          </button>
          <button type="button" onClick={reset}>
            Reset
          </button>
        </div>
      </header>

      <section className="chat__messages" aria-label="Conversation">
        <ol
          ref={listRef}
          className="plain list"
          onKeyDown={onListKeyDown}
          // Keyboard users reach the list through its active card; the scroll container itself needn't be a stop.
        >
          {messages.map((m, i) => (
            <Message
              key={m.id}
              message={m}
              index={i}
              total={messages.length}
              active={i === active}
              contentTabbable={
                contentFor === m.id ||
                (settings.tabEntersMessage && i === active)
              }
              onSend={send}
              onAction={announce}
              onLeave={() => setContentFor((c) => (c === m.id ? null : c))}
            />
          ))}
        </ol>
      </section>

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
            aria-describedby={settings.showHint ? "composer-hint" : undefined}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onComposerKeyDown}
          />
          <button
            type="button"
            className="primary"
            onClick={() => (send(draft), setDraft(""), focusComposer())}
          >
            Send
          </button>
        </div>
        {settings.showHint && (
          <p id="composer-hint" className="hint">
            {hint[zone]}
          </p>
        )}
      </footer>

      <div
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {live}
      </div>

      <ShortcutsDialog
        open={dialog}
        onClose={() => setDialog(false)}
        entryLabel={entryLabel}
      />
    </div>
  );
}
