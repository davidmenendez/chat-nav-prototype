/**
 * Selectors shared by the keyboard code in `Chat.tsx` and the markup in `Message.tsx`.
 * `Message` puts `data-msg-id` and `data-msg-index` on each message's `<article>`.
 */

/** Matches a message itself (not the controls inside it). */
export const MESSAGE_SELECTOR = "[data-msg-id]";

/** The controls `Enter` steps into on a message. */
export const INTERACTIVE_SELECTOR = "a[href], button";

export const messageAtIndexSelector = (index: number) =>
  `[data-msg-index="${index}"]`;
