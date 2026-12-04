import { expect, test, type Page } from "@playwright/test";
import { press } from "./helpers.ts";

// Automated version of the checks in docs/keyboard-navigation.md.
// These check where focus lands, not what a screen reader says.

const where = (page: Page) =>
  page.evaluate(() => {
    const a = document.activeElement as HTMLElement;
    const card = a.closest<HTMLElement>("[data-msg-id]");
    if (a.matches("[data-msg-id]")) return `message ${a.dataset.msgIndex}`;
    if (card) return `in message ${card.dataset.msgIndex}: ${a.textContent?.trim()}`;
    return a.id || a.textContent?.trim() || a.tagName;
  });

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.locator("#composer").focus();
});

test("↑ in the message box enters the latest message", async ({ page }) => {
  await press(page, "ArrowUp");
  expect(await where(page)).toBe("message 5");
});

test("↑ does not enter the list when the cursor is not at the start", async ({ page }) => {
  await page.keyboard.type("hello");
  await press(page, "ArrowUp");
  // Cursor is at the end of a single line, so the browser moves it to the start.
  expect(await where(page)).toBe("composer");
  await press(page, "ArrowUp");
  expect(await where(page)).toBe("message 5");
});

test("↑ ↓ Home End move between messages", async ({ page }) => {
  await press(page, "ArrowUp", "ArrowUp");
  expect(await where(page)).toBe("message 4");
  await press(page, "Home");
  expect(await where(page)).toBe("message 0");
  await press(page, "End");
  expect(await where(page)).toBe("message 5");
});

test("↓ on the last message returns to the message box", async ({ page }) => {
  await press(page, "ArrowUp", "ArrowDown");
  expect(await where(page)).toBe("composer");
});

test("Esc on a message returns to the message box", async ({ page }) => {
  await press(page, "ArrowUp", "ArrowUp", "Escape");
  expect(await where(page)).toBe("composer");
});

test("the list is a single tab stop", async ({ page }) => {
  await press(page, "ArrowUp", "ArrowUp", "ArrowUp"); // message 3
  await press(page, "Tab");
  expect(await where(page)).toBe("composer");
  await press(page, "Shift+Tab");
  expect(await where(page)).toBe("message 3");
});

test("Enter moves into a message and Tab visits each control in order", async ({ page }) => {
  await press(page, "ArrowUp", "ArrowUp", "ArrowUp", "Enter");
  const seen = [await where(page)];
  for (let i = 0; i < 7; i++) {
    await press(page, "Tab");
    seen.push(await where(page));
  }
  expect(seen).toEqual([
    "in message 3: Copy code",
    "in message 3: Carbon AI Chat docs (opens in new tab)",
    "in message 3: Issue #1209 (opens in new tab)",
    "in message 3: Show an example",
    "in message 3: Explain the shortcuts",
    "in message 3: Copy",
    "in message 3: Helpful",
    "in message 3: Not helpful",
  ]);
});

test("focus is not trapped: Tab leaves after the last control, Shift+Tab leaves before the first", async ({ page }) => {
  // Message 1 is a user message with 2 attachment buttons. See "Decisions made" in docs/keyboard-navigation.md.
  await press(page, "ArrowUp", "ArrowUp", "ArrowUp", "ArrowUp", "ArrowUp", "Enter");
  expect(await where(page)).toBe("in message 1: requirements.pdf 240 KB");
  await press(page, "Tab");
  expect(await where(page)).toBe("in message 1: wireframe.png 1.1 MB");
  await press(page, "Tab");
  expect(await where(page)).toBe("composer");

  await page.locator("#composer").focus();
  await press(page, "ArrowUp", "ArrowUp", "ArrowUp", "ArrowUp", "ArrowUp", "Enter");
  await press(page, "Shift+Tab");
  expect(await where(page)).toBe("message 1");
});

test("Esc inside a message returns to the message, then the message box", async ({ page }) => {
  await press(page, "ArrowUp", "ArrowUp", "ArrowUp", "Enter", "Tab", "Escape");
  expect(await where(page)).toBe("message 3");
  await press(page, "Escape");
  expect(await where(page)).toBe("composer");
});

test("message controls are not tab stops until Enter is pressed", async ({ page }) => {
  await press(page, "ArrowUp", "ArrowUp", "ArrowUp", "Enter", "Escape");
  await press(page, "Tab");
  expect(await where(page)).toBe("composer");
});

test("Enter on a message with nothing interactive says so", async ({ page }) => {
  await press(page, "ArrowUp", "ArrowUp", "Enter"); // message 4: user text only
  expect(await where(page)).toBe("message 4");
  await expect(page.getByTestId("live-regions")).toHaveText("No interactive content in this message");
});

test("F6 and Shift+F6 cycle regions", async ({ page }) => {
  await press(page, "F6");
  expect(await where(page)).toBe("Shortcuts");
  await press(page, "F6");
  expect(await where(page)).toMatch(/^message /);
  await press(page, "F6");
  expect(await where(page)).toBe("composer");
  await press(page, "Shift+F6");
  expect(await where(page)).toMatch(/^message /);
});

test("? opens the shortcuts dialog outside the message box, and Esc closes it", async ({ page }) => {
  await press(page, "ArrowUp", "?");
  await expect(page.getByRole("dialog")).toBeVisible();
  await press(page, "Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(await where(page)).toMatch(/^message /);
});

test("? is typed normally in the message box", async ({ page }) => {
  await page.keyboard.type("why?");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.locator("#composer")).toHaveValue("why?");
});

test("sending a message adds a reply without moving focus", async ({ page }) => {
  await page.keyboard.type("hi");
  await press(page, "Enter");
  await expect(page.locator("[data-msg-id]")).toHaveCount(8);
  expect(await where(page)).toBe("composer");
});

test("the same announcement twice in a row is written to a different live region each time", async ({ page }) => {
  // A screen reader only speaks when a region's text changes, so repeats must alternate.
  const regions = page.locator("[aria-live=polite]");

  await page.locator("#composer").fill("one");
  await press(page, "Enter");
  await expect(regions.nth(0)).toHaveText("Assistant replied");
  await expect(regions.nth(1)).toHaveText("");

  await page.locator("#composer").fill("two");
  await press(page, "Enter");
  await expect(regions.nth(1)).toHaveText("Assistant replied");
  await expect(regions.nth(0)).toHaveText("");
});

test("Alt+↑ option: ↑ no longer enters, Alt+↑ does", async ({ page }) => {
  await page.getByLabel("Alt + ↑ anywhere").check();
  await page.locator("#composer").focus();
  await press(page, "ArrowUp");
  expect(await where(page)).toBe("composer");
  await press(page, "Alt+ArrowUp");
  expect(await where(page)).toBe("message 5");
});

test("each message has an accessible name with its position", async ({ page }) => {
  const first = page.locator('[data-msg-index="0"]');
  await expect(first).toHaveAccessibleName("Assistant, message 1 of 6");
});

test("clicking a control in a message opens its controls so Tab moves to adjoining items", async ({ page }) => {
  const helpfulBtn = page.locator('[data-msg-index="3"]').getByRole("button", { name: "Helpful", exact: true });
  await helpfulBtn.click();
  expect(await where(page)).toBe("in message 3: Helpful");
  await press(page, "Tab");
  expect(await where(page)).toBe("in message 3: Not helpful");
});

test("clicking a control in a message allows Esc to return to the message card", async ({ page }) => {
  const copyBtn = page.locator('[data-msg-index="3"]').getByRole("button", { name: "Copy", exact: true });
  await copyBtn.click();
  expect(await where(page)).toBe("in message 3: Copy");
  await press(page, "Escape");
  expect(await where(page)).toBe("message 3");
});
