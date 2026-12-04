import { useCallback, useState } from "react";
import { Chat } from "./Chat";
import { defaultSettings, type NavSettings } from "./settings";
import "./App.scss";

export default function App() {
  const [settings, setSettings] = useState<NavSettings>(defaultSettings);
  const [log, setLog] = useState<string[]>([]);
  const onLog = useCallback(
    (t: string) => setLog((l) => [t, ...l].slice(0, 8)),
    [],
  );
  const set = <K extends keyof NavSettings>(k: K, v: NavSettings[K]) =>
    setSettings((s) => ({ ...s, [k]: v }));

  const check = (
    k: "tabEntersMessage" | "f6" | "showHint" | "announce",
    label: string,
  ) => (
    <label className="opt">
      <input
        type="checkbox"
        checked={settings[k]}
        onChange={(e) => set(k, e.target.checked)}
      />{" "}
      {label}
    </label>
  );

  return (
    <div className="app">
      <a className="skip" href="#composer">
        Skip to message box
      </a>
      <main>
        <Chat settings={settings} onLog={onLog} />
      </main>

      <aside className="lab" aria-label="Prototype controls">
        <h2>Navigation lab</h2>
        <p className="muted">
          Prototype for{" "}
          <a href="https://github.com/carbon-design-system/carbon-ai-chat/issues/1209">
            carbon-ai-chat #1209
          </a>
          . Change the model, then try it with the keyboard.
        </p>

        <fieldset>
          <legend>Entry key (from message box)</legend>
          <label className="opt">
            <input
              type="radio"
              name="entry"
              checked={settings.entryKey === "ArrowUp"}
              onChange={() => set("entryKey", "ArrowUp")}
            />{" "}
            ↑ at start of input
          </label>
          <label className="opt">
            <input
              type="radio"
              name="entry"
              checked={settings.entryKey === "Alt+ArrowUp"}
              onChange={() => set("entryKey", "Alt+ArrowUp")}
            />{" "}
            Alt + ↑ anywhere
          </label>
        </fieldset>

        <fieldset>
          <legend>Message focused on entry</legend>
          <label className="opt">
            <input
              type="radio"
              name="target"
              checked={settings.entryTarget === "last"}
              onChange={() => set("entryTarget", "last")}
            />{" "}
            Latest message
          </label>
          <label className="opt">
            <input
              type="radio"
              name="target"
              checked={settings.entryTarget === "remembered"}
              onChange={() => set("entryTarget", "remembered")}
            />{" "}
            Last visited message
          </label>
        </fieldset>

        <fieldset>
          <legend>Options</legend>
          {check("tabEntersMessage", "Tab on a message enters its content")}
          {check("f6", "F6 cycles regions")}
          {check("showHint", "Show contextual key hint")}
          {check("announce", "Announce via live region")}
        </fieldset>

        <h3>Announcements</h3>
        {log.length ? (
          <ol className="log">
            {log.map((l, i) => (
              <li key={`${i}-${l}`}>{l}</li>
            ))}
          </ol>
        ) : (
          <p className="muted">Nothing announced yet.</p>
        )}
      </aside>
    </div>
  );
}
