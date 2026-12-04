import type { Ref } from "react";

interface Props {
  ref: Ref<HTMLElement>;
  onOpenShortcuts: () => void;
  onReset: () => void;
}

export function ChatHeader({ ref, onOpenShortcuts, onReset }: Props) {
  return (
    <header className="chat__header" ref={ref} aria-label="Chat header">
      <h1>Carbon AI chat (prototype)</h1>
      <div>
        <button type="button" onClick={onOpenShortcuts}>
          Shortcuts
        </button>
        <button type="button" onClick={onReset}>
          Reset
        </button>
      </div>
    </header>
  );
}
