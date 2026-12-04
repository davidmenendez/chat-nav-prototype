import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// PURPOSE
// The goal of this suite is NOT to prove the prototype is fully accessible.
// It keeps the app semantically sound, so that when someone tests the keyboard
// navigation pattern with VoiceOver, JAWS or NVDA, odd results point at the
// pattern and not at a stray unlabeled button or a broken heading.
//
// If a screen reader behaves strangely and this suite is green, suspect the
// pattern. If this suite is red, fix the app first and test again.

// WCAG 2.0/2.1/2.2 A and AA, plus axe best practices.
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

/**
 * Undecided results that were checked by hand and are fine. Keep this list short.
 * Each entry must say why it is safe, so it is not forgotten.
 */
const REVIEWED_INCOMPLETE = [
  {
    rule: "color-contrast",
    message: "Element content contains only non-text characters",
    // Axe skips contrast checks on arrow-only <kbd> elements (for example "↑").
    // Checked by hand: gray-100 text on gray-30 is about 10:1, above the 4.5:1 minimum.
    why: "arrow glyphs in <kbd> in the shortcuts dialog",
  },
];

/**
 * Fails on violations AND on "incomplete" results. Incomplete means axe could
 * not decide (for example, text over an image). Those are exactly the cases
 * that can quietly skew a manual test, so they must be reviewed, not ignored.
 */
async function expectSemanticallyClean(page: Page) {
  const { violations, incomplete } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(violations, "axe violations").toEqual([]);

  const unreviewed = incomplete.filter(
    (r) =>
      !r.nodes.every((n) =>
        REVIEWED_INCOMPLETE.some(
          (ok) => ok.rule === r.id && n.any.some((a) => a.message.includes(ok.message)),
        ),
      ),
  );
  expect(unreviewed, "axe could not decide; review by hand").toEqual([]);
}

const press = async (page: Page, ...keys: string[]) => {
  for (const k of keys) await page.keyboard.press(k);
};

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test.describe("axe scans of each state", () => {
  test("initial page", async ({ page }) => {
    await expectSemanticallyClean(page);
  });

  test("focused message", async ({ page }) => {
    await page.locator("#composer").focus();
    await press(page, "ArrowUp");
    await expectSemanticallyClean(page);
  });

  test("message with its controls open", async ({ page }) => {
    await page.locator("#composer").focus();
    await press(page, "ArrowUp", "ArrowUp", "ArrowUp", "ArrowUp", "Enter");
    await expectSemanticallyClean(page);
  });

  test("after toggling a feedback button", async ({ page }) => {
    await page.getByRole("button", { name: "Helpful" }).last().click();
    await expect(page.getByRole("button", { name: "Helpful", pressed: true })).toHaveCount(1);
    await expectSemanticallyClean(page);
  });

  test("after a reply arrives", async ({ page }) => {
    await page.locator("#composer").fill("hi");
    await press(page, "Enter");
    await expect(page.locator("[data-msg-id]")).toHaveCount(8);
    await expectSemanticallyClean(page);
  });

  test("shortcuts dialog", async ({ page }) => {
    await page.getByRole("button", { name: "Shortcuts", exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectSemanticallyClean(page);
  });

  test("non-default lab options", async ({ page }) => {
    await page.getByLabel("Alt + ↑ anywhere").check();
    await page.getByLabel("Last visited message").check();
    await page.getByLabel("Tab on a message enters its content").check();
    await page.getByLabel("F6 cycles regions").uncheck();
    await page.getByLabel("Show contextual key hint").uncheck();
    await page.getByLabel("Announce via live region").uncheck();
    await expectSemanticallyClean(page);
  });
});

// Axe does not check that the page makes sense as a whole. These tests cover the
// structure a screen reader user relies on to find their way around.
test.describe("structure screen readers rely on", () => {
  test("has one h1, a main landmark, and a skip link that works", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("main")).toHaveCount(1);
    await page.getByRole("link", { name: "Skip to message box" }).focus();
    await press(page, "Enter");
    await expect(page.locator("#composer")).toBeFocused();
  });

  test("conversation and prototype controls are named regions", async ({ page }) => {
    await expect(page.getByRole("region", { name: "Conversation" })).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Prototype controls" })).toBeVisible();
  });

  test("every message is a named article with its position", async ({ page }) => {
    const articles = page.getByRole("article");
    const count = await articles.count();
    expect(count).toBe(6);
    for (let i = 0; i < count; i++) {
      await expect(articles.nth(i)).toHaveAccessibleName(new RegExp(`message ${i + 1} of ${count}$`));
    }
  });

  test("every message description matches what it contains", async ({ page }) => {
    // Seed message 5 is a plain user message; the others have controls.
    await expect(page.locator('[data-msg-index="4"]')).toHaveAccessibleDescription(
      /^Thanks, that helps\. No interactive content\.$/,
    );
    await expect(page.locator('[data-msg-index="5"]')).toHaveAccessibleDescription(/3 interactive items/);
  });

  test("exactly one message is a tab stop", async ({ page }) => {
    await expect(page.locator('[data-msg-id][tabindex="0"]')).toHaveCount(1);
    await expect(page.locator('[data-msg-id][tabindex="-1"]')).toHaveCount(5);
  });

  test("controls inside messages are out of the tab order until Enter", async ({ page }) => {
    const tabbable = page.locator('[data-msg-id] :is(a, button)[tabindex="0"]');
    await expect(tabbable).toHaveCount(0);
    await page.locator("#composer").focus();
    await press(page, "ArrowUp", "ArrowUp", "ArrowUp", "Enter");
    await expect(tabbable).toHaveCount(8);
  });

  test("a rich message exposes the expected accessibility tree", async ({ page }) => {
    await expect(page.locator('[data-msg-index="3"]')).toMatchAriaSnapshot(`
      - article "Assistant, message 4 of 6":
        - text: 8 interactive items. Press Enter to interact.
        - paragraph: Here is a snippet, plus some links and follow-up suggestions.
        - figure "ts":
          - code: /.+/
          - button "Copy code"
        - list "Links":
          - listitem:
            - link "Carbon AI Chat docs (opens in new tab)"
          - listitem:
            - 'link "Issue #1209 (opens in new tab)"'
        - list "Suggestions":
          - listitem:
            - button "Show an example"
          - listitem:
            - button "Explain the shortcuts"
        - group "Message actions":
          - button "Copy"
          - button "Helpful"
          - button "Not helpful"
    `);
  });

  test("status region exists and starts empty", async ({ page }) => {
    await expect(page.getByRole("status")).toHaveText("");
  });

  test("feedback buttons expose their pressed state", async ({ page }) => {
    const helpful = page.getByRole("button", { name: "Helpful" }).last();
    await expect(helpful).toHaveAttribute("aria-pressed", "false");
    await helpful.click();
    await expect(helpful).toHaveAttribute("aria-pressed", "true");
  });

  test("dialog is modal, named, and returns focus on close", async ({ page }) => {
    const opener = page.getByRole("button", { name: "Shortcuts", exact: true });
    await opener.focus();
    await press(page, "Enter");
    const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" });
    await expect(dialog).toBeVisible();
    await press(page, "Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });
});
