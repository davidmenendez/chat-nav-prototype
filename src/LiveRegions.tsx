import type { LiveText } from "./useAnnouncer";

/**
 * Visually hidden regions that screen readers read out when their content changes.
 * Pass the `liveTexts` from `useAnnouncer`: only one region has text at a time.
 *
 * These are plain `aria-live` regions, without `role="status"`, so the same
 * text is not announced twice. The text sits in an element keyed by `seq`, so
 * every announcement adds a new node, even when the words are the same. Every
 * other announcement also ends in a no-break space, so the string itself differs
 * from the one before it in the same region (it is not spoken).
 */
export function LiveRegions({ texts }: { texts: LiveText[] }) {
  return (
    <div className="sr-only" data-testid="live-regions">
      {texts.map(({ text, seq }, i) => (
        <div key={i} aria-live="polite">
          {text && <span key={seq}>{seq % 4 > 1 ? `${text}\u00A0` : text}</span>}
        </div>
      ))}
    </div>
  );
}
