/**
 * Visually hidden regions that screen readers read out when their text changes.
 * Pass the `liveTexts` from `useAnnouncer`: only one region has text at a time.
 *
 * These are plain `aria-live` regions, without `role="status"`, so the same
 * text is not announced twice.
 */
export function LiveRegions({ texts }: { texts: string[] }) {
  return (
    <div className="sr-only" data-testid="live-regions">
      {texts.map((text, i) => (
        <div key={i} aria-live="polite">
          {text}
        </div>
      ))}
    </div>
  );
}
