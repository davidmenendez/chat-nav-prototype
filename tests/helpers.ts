import type { Page } from "@playwright/test";

/** Presses each key in order, for example `press(page, "ArrowUp", "Enter")`. */
export const press = async (page: Page, ...keys: string[]) => {
  for (const key of keys) await page.keyboard.press(key);
};
