/** Knobs for the keyboard model being prototyped. Toggle them live in the lab panel. */
export interface NavSettings {
  /** Key pressed in the composer (caret at start) to enter the message list. */
  entryKey: "ArrowUp" | "Alt+ArrowUp";
  /** Which message receives focus when entering from the composer. */
  entryTarget: "last" | "remembered";
  /** If true, Tab on a focused message steps straight into its content (no Enter needed). */
  tabEntersMessage: boolean;
  /** F6 / Shift+F6 cycles header → messages → composer. */
  f6: boolean;
  /** Visible, contextual key hints (also linked to the textarea via aria-describedby). */
  showHint: boolean;
  /** Send state changes to a polite live region. */
  announce: boolean;
}

export const defaultSettings: NavSettings = {
  entryKey: "ArrowUp",
  entryTarget: "last",
  tabEntersMessage: false,
  f6: true,
  showHint: true,
  announce: true,
};
