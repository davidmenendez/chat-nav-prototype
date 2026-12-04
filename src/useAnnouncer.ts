import { useCallback, useState } from "react";

/**
 * Tells screen reader users what just happened ("Code copied", "Back on message").
 * Render the returned `liveText` in a `<LiveRegion>`.
 *
 * Every announcement is also passed to `onLog`, so the lab panel can show what
 * a screen reader would say even when the live region is switched off.
 */
export function useAnnouncer(enabled: boolean, onLog: (text: string) => void) {
  const [liveText, setLiveText] = useState("");

  const announce = useCallback(
    (text: string) => {
      onLog(text);
      if (!enabled) return;
      // Clear first and set on the next frame, so the same text twice in a row is read twice.
      setLiveText("");
      requestAnimationFrame(() => setLiveText(text));
    },
    [onLog, enabled],
  );

  return { liveText, announce };
}
