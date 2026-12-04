import { useCallback, useState } from "react";
import { Chat } from "./Chat";
import { LabPanel } from "./LabPanel";
import { defaultSettings, type NavSettings } from "./settings";
import "./App.scss";

/** How many recent announcements the lab panel keeps. */
const LOG_LIMIT = 8;

export default function App() {
  const [settings, setSettings] = useState<NavSettings>(defaultSettings);
  const [log, setLog] = useState<string[]>([]);

  // Newest first, trimmed to LOG_LIMIT.
  const addToLog = useCallback(
    (text: string) => setLog((entries) => [text, ...entries].slice(0, LOG_LIMIT)),
    [],
  );

  const changeSetting = <K extends keyof NavSettings>(
    key: K,
    value: NavSettings[K],
  ) => setSettings((current) => ({ ...current, [key]: value }));

  return (
    <div className="app">
      <a className="skip" href="#composer">
        Skip to message box
      </a>
      <main>
        <Chat settings={settings} onLog={addToLog} />
      </main>
      <LabPanel settings={settings} onChange={changeSetting} log={log} />
    </div>
  );
}
