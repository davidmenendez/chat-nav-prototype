import { useCallback, useEffect, useRef, useState } from "react";

/**
 * How many live regions the announcer rotates through. Two is the minimum:
 * one holds the new text while the other is emptied.
 */
export const LIVE_REGION_COUNT = 2;

/**
 * Wait before writing, so a focus change that happens at the same moment does
 * not swallow the announcement. The real chat uses 250 ms for the same reason.
 */
const ANNOUNCE_DELAY_MS = 250;

/**
 * Tells screen reader users what just happened ("Code copied", "Back on message").
 * Render the returned `liveTexts` with `<LiveRegions>`.
 *
 * Why it rotates between regions: a screen reader only speaks when a region's
 * text *changes*. Clearing a region and re-writing the same text a moment later
 * looks like no change, so the second "Assistant replied" would be silent.
 * Writing to a different region each time makes every announcement a change.
 *
 * Every announcement is also passed to `onLog`, so the lab panel can show what
 * a screen reader would say even when the live regions are switched off.
 */
export function useAnnouncer(enabled: boolean, onLog: (text: string) => void) {
  const [liveTexts, setLiveTexts] = useState<string[]>(() =>
    Array(LIVE_REGION_COUNT).fill(""),
  );
  const nextRegion = useRef(0);
  const pending = useRef<string[]>([]);
  const timer = useRef<number | undefined>(undefined);

  const writeToNextRegion = useCallback(() => {
    // Announcements that arrive close together are read as one sentence.
    const text = pending.current.join(" ");
    pending.current = [];
    const target = nextRegion.current;
    nextRegion.current = (target + 1) % LIVE_REGION_COUNT;
    setLiveTexts((texts) => texts.map((_, i) => (i === target ? text : "")));
  }, []);

  const announce = useCallback(
    (text: string) => {
      onLog(text);
      if (!enabled) return;
      pending.current.push(text);
      if (timer.current === undefined) {
        timer.current = window.setTimeout(() => {
          timer.current = undefined;
          writeToNextRegion();
        }, ANNOUNCE_DELAY_MS);
      }
    },
    [onLog, enabled, writeToNextRegion],
  );

  // Cancel a pending announcement if the chat is removed.
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return { liveTexts, announce };
}
