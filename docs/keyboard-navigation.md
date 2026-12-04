# Chat keyboard navigation: proposal and prototype guide

Prototype for [carbon-ai-chat#1209](https://github.com/carbon-design-system/carbon-ai-chat/issues/1209).

**Status: proposal for team review.** Nothing here is final. The prototype exists so the team can try the keys, discuss them, and decide.

**Related:** [`comparison-with-carbon-ai-chat.md`](comparison-with-carbon-ai-chat.md) compares this model with the real chat and lists the changes needed to adopt it.

**New to terms like "focus", "tab stop" or "live region"?** See the [glossary](#11-glossary).

## Contents

1. [The problem](#1-the-problem)
2. [Run it and try it (5 minutes)](#2-run-it-and-try-it-5-minutes)
3. [The proposed flow](#3-the-proposed-flow)
4. [Key reference](#4-key-reference)
5. [What a screen reader says](#5-what-a-screen-reader-says)
6. [The Navigation lab toggles](#6-the-navigation-lab-toggles)
7. [How it is built, and why](#7-how-it-is-built-and-why)
   - [Decisions made](#decisions-made)
8. [Open questions and known gaps](#8-open-questions-and-known-gaps)
9. [Test checklist](#9-test-checklist)
10. [Sources](#10-sources)
11. [FAQ and architectural rationale](#11-faq-and-architectural-rationale)
12. [Glossary](#12-glossary)

---

## 1. The problem

Chat is mostly a long list of messages, and each message can hold buttons, links, files and code. Mouse users just click. Keyboard and screen reader users need a way to:

- find out that message navigation exists (**discover**),
- get into the message list (**enter**),
- move from message to message (**move**),
- reach the buttons and links inside a message (**interact**),
- get back to the message box (**exit**).

Issue #1209 asks for a flow that covers all five and for instructions that clearly explain the keys.

There is no standard for this. The W3C's ARIA Authoring Practices Guide (APG) is the main source of recommended keyboard patterns, and it has no chat pattern. Its closest one, [Feed](https://www.w3.org/WAI/ARIA/apg/patterns/feed/), says there is no established keyboard convention for it, and that "providing easily discoverable keyboard interface documentation is especially important". That is why this prototype puts hints on screen and not only in documentation.

## 2. Run it and try it (5 minutes)

```sh
yarn
yarn dev
```

Open the URL Vite prints. The chat is on the left and the **Navigation lab** panel is on the right.

**Put your mouse away.** Then:

1. Press `Tab` until you reach the message box (the first `Tab` offers a skip link).
2. Press `↑`. Focus jumps to the **latest message**, and a blue outline shows where you are.
3. Press `↑` and `↓` to move between messages. Try `Home` and `End`.
4. Stop on the message with the code block, links and chips. Press `Enter`. Focus moves to its first button.
5. Press `Tab` a few times to walk through its controls. Press `Esc` to return to the message.
6. Press `Esc` again to return to the message box.
7. Press `F6` to jump between the header, the messages and the message box.
8. Press `?` (when you're not typing in the message box) to open the shortcuts list.

Also watch two things while you try it:

- The line of small text under the message box changes depending on where you are. It always shows the keys that work right now.
- The **Announcements** list in the lab panel shows what a screen reader would be told.

## 3. The proposed flow

Think of the chat as three **regions**: header, messages, and message box. Inside the messages region there are two **levels**: the message itself, and the controls inside it.

```mermaid
stateDiagram-v2
    direction LR
    Composer: Message box
    Message: On a message
    Inside: Inside a message
    Composer --> Message: ↑ (entry)
    Message --> Message: ↑ ↓ Home End
    Message --> Composer: ↓ on last message, or Esc
    Message --> Inside: Enter
    Inside --> Inside: Tab / Shift+Tab
    Inside --> Message: Esc
```

The five steps from the issue map to the flow like this:

| Step | What happens |
|---|---|
| **Discover** | A hint under the message box says `↑ browse messages`. The message box also points to it with `aria-describedby`, so screen readers read it. Each message says how many controls it holds. A `?` key opens the full list. |
| **Enter** | Press `↑` with the cursor at the start of the message box. Focus goes to the latest message. |
| **Move** | `↑` and `↓` change message. `Home` and `End` jump to the first and last. |
| **Interact** | Press `Enter` on a message to move into its buttons and links. `Tab` moves between them. |
| **Exit** | `Esc` steps back one level: controls → message → message box. `↓` on the last message also returns to the message box. |

### Design rules behind the flow

These rules explain most of the choices. If you change a key, check it against the rules.

1. **One tab stop for the whole list.** `Tab` should not walk through 40 messages × 5 buttons. Only the current message is tabbable. Other keys move within the list.
2. **Stepping into a message is deliberate.** A message's buttons are skipped by default. `Enter` opens them. This keeps `Tab` fast.
3. **`Esc` always means "go back one level".** It never closes things you didn't open.
4. **Never trap focus.** `Tab` always moves on and leaves the message when its controls run out. `Esc` is a shortcut back, never the only way out. See [decision 1](#decisions-made).
5. **Show the keys on screen.** Nobody should have to read documentation to learn the keys.
6. **Say what changed.** Anything that happens without moving focus is announced.

## 4. Key reference

### In the message box

| Key | Action |
|---|---|
| `↑` (cursor at the very start) | Go to the latest message |
| `Enter` | Send |
| `Shift` + `Enter` | New line |
| `F6` / `Shift` + `F6` | Next / previous region |
| `Shift` + `Tab` | Go to the current message |

`↑` only enters the list when the cursor is at the start. If you're editing multi-line text, `↑` still moves the cursor.

### On a message

| Key | Action |
|---|---|
| `↑` / `↓` | Previous / next message |
| `Home` / `End` | First / last message |
| `↓` on the last message | Back to the message box |
| `Enter` | Move into the message's buttons and links. If there are none, you are told so. |
| `Esc` | Back to the message box |
| `Tab` | Leave the list (to the message box) |
| `F6` / `Shift` + `F6` | Next / previous region |

### Inside a message

| Key | Action |
|---|---|
| `Tab` / `Shift` + `Tab` | Next / previous control in this message |
| `Tab` on the last control | Leaves the message and moves to the message box (the next thing on the page) |
| `Shift` + `Tab` on the first control | Moves to the message itself |
| `Enter` / `Space` | Activate the control (normal browser behavior) |
| `Esc` | Back to the message |

Focus is **not trapped** inside a message. For example, with a message that has 2 buttons: `Tab` focuses the message, `Enter` steps in, `Tab` reaches button 1, `Tab` reaches button 2, and the next `Tab` moves on to the message box. `↑` and `↓` do nothing here, because the arrow keys belong to the message list. To go back a level, use `Esc`.

### Anywhere

| Key | Action |
|---|---|
| `?` (when not typing) | Open the shortcuts dialog |
| `Esc` (in the dialog) | Close it. Focus returns to where you were. |

## 5. What a screen reader says

Each message is marked up as an `article` (a self-contained piece of content) with a name and a description. Focusing the latest assistant message should sound roughly like:

> "Assistant, message 6 of 6. Glad to hear it. Press ↑ from the message box to start browsing the conversation. 3 interactive items. Press Enter to interact."

Messages with nothing to interact with say "No interactive content." Pressing `Enter` on one is announced the same way.

Other announcements (made through a polite live region, which reads text aloud without moving focus):

| When | Announced |
|---|---|
| `Enter` on a message with controls | "Interacting with message. Tab to move between items, Escape to return." |
| `Esc` out of a message | "Message box" |
| `Esc` out of its controls | "Back on message" |
| Copy, Helpful, Not helpful, file open | "Message copied", "Marked helpful", and so on |
| A new assistant reply | "Assistant replied" |
| Reset | "Conversation reset" |

The lab panel's **Announcements** list shows the same text, so you can check it without a screen reader.

## 6. The Navigation lab toggles

These switch between alternatives live. Each one is a question the team should answer.

| Toggle | Question it helps answer |
|---|---|
| **Entry key: `↑` at start of input** vs **`Alt` + `↑` anywhere** | Is plain `↑` discoverable and easy enough, or does it clash with text editing? `Alt` + `↑` never clashes, but it is harder to find and type. |
| **Message focused on entry: latest** vs **last visited** | Should you always land on the newest message, or return to where you were? Latest is predictable. Last visited is better for re-reading. |
| **Tab on a message enters its content** | Is `Enter` to step in too much work? With this on, `Tab` goes straight into the current message's controls. The cost is more `Tab` presses to leave. |
| **F6 cycles regions** | Is a region shortcut worth the risk? See [open questions](#8-open-questions-and-known-gaps). |
| **Show contextual key hint** | Does the visible hint help? Turn it off and see how lost you get. |
| **Announce via live region** | Turn it off to see how much a screen reader user depends on the announcements. |

## 7. How it is built, and why

Keyboard navigation between regions and messages is in [`src/Chat.tsx`](../src/Chat.tsx). The `↑` entry key is in [`src/Composer.tsx`](../src/Composer.tsx) (the code calls the message box "composer"). Message markup is in [`src/Message.tsx`](../src/Message.tsx) and [`src/MessageBlock.tsx`](../src/MessageBlock.tsx). The options in section 6 are in [`src/settings.ts`](../src/settings.ts).

The table lists the main techniques, the file each one lives in, and the reason for it.

| Technique | Where | Why |
|---|---|---|
| **Roving tabindex.** Only the current message has `tabindex="0"`. The rest have `-1`. | `Message.tsx` (`tabIndex={isActive ? 0 : -1}`) | Gives one tab stop for the list. This is the APG technique for [managing focus in composite components](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#kbd_roving_tabindex). |
| **Controls inside a message are `tabindex="-1"` until you press `Enter`.** | `Message.tsx` (`controlsTabbable`) | Same idea one level down. Keeps `Tab` fast. |
| **Messages are `<article>` elements with `aria-label`, `aria-describedby`, and "N of M" in the name.** | `Message.tsx` | Follows the APG Feed pattern's advice to name each article and describe its main content. |
| **Built-in HTML elements everywhere** (`<button>`, `<a>`, `<textarea>`, `<dialog>`). | all | A built-in element already has the right role and keyboard behavior. This is the first rule of ARIA: use plain HTML when it does the job. |
| **Native `<dialog>` with `showModal()`.** | `ShortcutsDialog.tsx` | The browser traps focus, closes on `Esc`, and returns focus on close. This matches the APG [Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) behavior. |
| **Two polite live regions that take turns** (`aria-live="polite"`), written after a 250 ms delay. | `LiveRegions.tsx`, `useAnnouncer.ts` | Announces results without moving focus. WCAG [4.1.3 Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) requires this for changes that don't take focus. **Taking turns matters:** a screen reader only speaks when a region's text *changes*, so writing the same sentence into the same region twice (even after clearing it) can be silent. This was a real bug found with VoiceOver: the second "Assistant replied" was never read. Taking turns alone was not enough, though: with two regions, the third announcement repeated what a region had held two writes earlier, and it was silent in Chrome with VoiceOver. So every write is also rendered as a brand-new DOM node (keyed by a counter), and every other write in a region ends in an invisible no-break space so its text never matches the previous one. Rapid repeated sends are now all read. The real chat's announcer uses three regions. |
| **`aria-pressed` on Helpful and Not helpful.** | `MessageBlock.tsx` | These are toggle buttons. |
| **Link text adds "(opens in new tab)" for screen readers only.** | `MessageBlock.tsx` | Warns before a context change. |
| **Strong focus ring.** 2px, or 3px on messages. It turns white on dark backgrounds. | `index.scss`, `App.scss` | WCAG [2.4.7 Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html). A blue ring would vanish on blue and black backgrounds. |
| **Skip link** to the message box. | `App.tsx` | Lets keyboard users jump past the page header and straight to the message box. |

### Decisions made

These were settled while building the prototype. Reopen one only with a reason.

**Decision 1: focus is not trapped inside a message.**
- **What:** `Tab` on a message's last control moves on to the next thing on the page. `Shift` + `Tab` on its first control goes back to the message. `Esc` is a shortcut back, never the only way out.
- **Why:** `Tab` keeps working the way people expect, and nobody has to know about `Esc` to get unstuck. This follows WCAG [2.1.2 No Keyboard Trap](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html).
- **Cost:** a user who leaves with `Tab` has to come back to the message to continue. The roving tab stop remembers the message they were on.
- **Checked by:** the "focus is not trapped" test in `tests/keyboard.spec.ts`.

**Decision 2: clicking or focusing any control inside a message synchronizes keyboard navigation.**
- **What:** When a button, link, or child control inside a message receives focus (via mouse click or direct focus), that message becomes the active message and its controls become tabbable (`tabIndex="0"`).
- **Why:** Clicking a button inside a message must not leave sibling controls at `tabIndex="-1"`, which would cause subsequent `Tab` presses to skip adjoining buttons. It also ensures `Esc` correctly steps back to the message container.
- **Checked by:** the "clicking a control in a message opens its controls so Tab moves to adjoining items" test in `tests/keyboard.spec.ts`.

## 8. Open questions and known gaps

This section matters most. These are the places where the prototype is unproven or departs from published guidance. Resolve them before anything ships.

### A. Does the arrow-key model work in screen readers' browse mode?

Screen readers like NVDA and JAWS have a **browse mode** where they capture arrow keys to read the page line by line. The page may never see our `↑` and `↓`. Switching to **focus mode** passes the keys through, but users may not know to do that.

- The APG Feed pattern notes that screen readers in reading mode supply their own keys for moving between articles.
- The VoiceOver check in the issue covered only one route on macOS, and the original JAWS finding has not been confirmed.

**Needed:** test the exact key set with NVDA, JAWS and VoiceOver, in both browse and focus modes. This is the biggest risk to the proposal.

### B. Should we follow the Feed pattern instead?

The APG Feed pattern suggests `Page Down` / `Page Up` for next / previous article, and `Ctrl` + `End` / `Ctrl` + `Home` to leave the feed. The prototype uses Arrow keys, which are more familiar in chat but depart from that suggestion. The prototype also does not use `role="feed"`. MDN names chat logs as an example of [`role="log"`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/log_role). We should decide which role fits and whether to offer both key sets.

### C. The `?` shortcut

`?` is a single-character shortcut. WCAG [2.1.4 Character Key Shortcuts](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html) requires such shortcuts to be turned off, remapped, or active only when the component has focus. Voice control users are especially affected. The prototype ignores `?` while typing, but it is not otherwise remappable. Options: make `?` work only inside the chat, add a setting, or use a different key.

### D. The `F6` shortcut

Browsers already use `F6` to move focus between the page and the address bar. Taking it inside the page overrides that, and some browsers or assistive technologies may not pass the key through. It is useful, but it needs real testing, and we should offer a second way to reach each region. The APG says to [avoid conflicts with browser shortcuts](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#kbd_shortcuts_assignments_browser_conflicts), and names the address bar specifically. It also says [not to use shortcuts as a substitute for access via navigation](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#kbd_shortcuts). `Tab` already reaches every region, so this is a convenience, not the only way.

### E. Other things not yet prototyped

- **New messages arriving while focus is in the list.** Focus must not jump. The prototype only handles a reply to a message you send.
- **Streaming responses.** Announcing every token would be unusable. We need a rule, such as announcing once when the reply starts and once when it finishes.
- **Long histories** that load more on scroll (the Feed pattern covers this with `aria-busy`).
- **Touch and mobile screen readers.** These have no arrow keys and need a different model.
- **Right-to-left languages** and **non-US keyboards**, where `↑`, `?` and `Alt` combinations may behave differently.
- **Messages in a Carbon AI Chat web component's shadow DOM**, where focus and `aria-describedby` references may not cross boundaries.
- **People who can only press `Tab` and `Enter`** (some switch setups). With roving tabindex, only the current message is a tab stop, so they reach other messages' controls less easily. See [section 5.2 of the comparison](comparison-with-carbon-ai-chat.md#52-controls-hidden-from-tab-until-enter).

### F. Not tested with assistive technology

The prototype is checked with automated tests in Chrome only (see [Automated tests](#automated-tests)). No screen reader testing has been done.

## 9. Test checklist

### Automated tests

```sh
yarn test           # runs everything, starts the dev server if needed
yarn test:report    # opens the last HTML report
```

**Why they exist.** We are testing a *navigation pattern*, not the whole app. If the app has an unlabeled button or a missing landmark, VoiceOver or JAWS may behave oddly for reasons that have nothing to do with the pattern, and that would skew the results. The accessibility tests keep the app semantically sound, so that when a screen reader does something strange, you can blame the pattern.

> **Rule of thumb.** Tests green and a screen reader acts strangely → suspect the pattern. Tests red → fix the app first, then test again.

| File | What it checks |
|---|---|
| `tests/a11y.spec.ts` | **Semantics.** [axe-core](https://github.com/dequelabs/axe-core) scans (WCAG 2.0, 2.1 and 2.2 A/AA, plus best practices) of the initial page, a focused message, a message with its controls open, after a feedback toggle, after a reply arrives, the dialog, and the non-default lab options. It also checks the things axe can't: landmarks and headings, the skip link, message names and descriptions, the accessibility tree of a rich message, tab stops, and `aria-pressed`. |
| `tests/keyboard.spec.ts` | **Pattern behavior.** Where focus lands for each key in section 4 (enter, move, interact, exit, `F6`, `?`, and the `Alt` + `↑` option). |

**"Could not decide" counts as a failure.** Axe sometimes reports a check as *incomplete* (it can't tell). That could hide a real problem, so the suite fails on it. If you review one by hand and it is fine, add it to `REVIEWED_INCOMPLETE` in `tests/a11y.spec.ts` with a reason. Today there is one: the arrow glyphs in the shortcuts dialog.

**What these tests cannot tell you.** Axe can see that a label exists, but not whether it makes sense. The key tests check where focus goes, not what a screen reader says. So passing tests mean the app is a fair baseline. They do not mean the pattern works. That is what the manual checklist is for.

If you change a key or a label, update the docs and the matching test.

### Manual checklist

Use this with a keyboard alone first, then with a screen reader.

- [ ] I can reach the message box with `Tab`, and the skip link works.
- [ ] `↑` from the message box lands on the latest message and a visible ring appears.
- [ ] `↑` / `↓` / `Home` / `End` move between messages, and focus stays visible.
- [ ] `↓` on the last message returns to the message box.
- [ ] `Enter` on a message with controls moves to its first control.
- [ ] `Enter` on a message without controls tells me so.
- [ ] `Tab` inside a message visits every control, in a sensible order.
- [ ] Clicking a button inside a message allows `Tab` to reach adjoining controls and `Esc` to return to the message.
- [ ] `Esc` goes back one level every time: controls → message → message box.
- [ ] `Tab` and `Shift` + `Tab` never get stuck.
- [ ] After `Tab` leaves the chat and I come back, I land on the message I last used.
- [ ] `F6` visits all three regions in order, and `Shift` + `F6` goes backwards.
- [ ] `?` opens the dialog. `Esc` closes it and focus returns to where I was.
- [ ] Sending a message puts the reply in the list without stealing focus.
- [ ] The hint text under the message box matches the keys that really work.
- [ ] A screen reader names each message, says its position, and mentions interactive content.
- [ ] A screen reader announces the actions listed in section 5.
- [ ] I can see the focus ring on every element, including inside blue and dark areas.
- [ ] With browser zoom at 200%, everything is still reachable.

## 10. Sources

Read these before changing the model.

**W3C ARIA Authoring Practices Guide**
- [Feed pattern](https://www.w3.org/WAI/ARIA/apg/patterns/feed/): the closest existing pattern. It states that no keyboard convention exists.
- [Developing a keyboard interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/): roving tabindex, and choosing shortcut behavior.
- [Dialog (Modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
- [Toolbar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/): a possible way to reduce tab stops in the message actions. It is not used in the prototype.

**WCAG 2.2 (Understanding documents)**
- [2.1.2 No Keyboard Trap](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html)
- [2.1.4 Character Key Shortcuts](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html)
- [2.4.7 Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)
- [4.1.3 Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)

**MDN**
- [ARIA live regions](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions)
- [`status` role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/status_role)
- [`log` role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/log_role)

## 11. FAQ and architectural rationale

This section addresses architectural context, questions about industry standards, and the rationale for creating a standalone prototype.

### 11.1 Is there an existing W3C or ARIA standard for chat navigation?

**No.** The W3C WAI-ARIA Authoring Practices Guide (APG) has no Chat pattern.

- **`role="log"`**: The ARIA specification defines `role="log"` strictly for status updates (live region announcements when new entries arrive). It specifies no keyboard navigation keys.
- **`role="feed"`**: The closest APG pattern (`feed`) explicitly notes:
  > *"There is no established keyboard convention for a feed... Providing easily discoverable keyboard interface documentation is especially important."*
- There is no browser-native `<chat>` element. Consequently, every major platform (Slack, Teams, Discord, VS Code) has had to author its own custom keyboard patterns.

### 11.2 Traditional chat vs. AI assistant chat: why AI chat needs a dedicated model

Traditional human-to-human messaging apps (Slack, Discord, Teams) and AI assistant interfaces (Carbon AI Chat, ChatGPT, Claude) have fundamentally different content and interaction density:

| Dimension | Traditional Chat (Slack, Discord) | AI Assistant Chat (Carbon AI Chat, Copilot) |
|---|---|---|
| **Content structure** | Mostly short plain text or single paragraphs. | Multi-block markdown, syntax-highlighted code, tables, citations, and collapsible reasoning blocks. |
| **Interactive controls** | 0 to 1 buttons (actions often hidden in hover/context menus). | **5 to 10+ interactive controls per message**: "Copy code" buttons, external documentation links (`opens in new tab`), suggestion chips, attachment downloads, and message feedback actions (Copy, Helpful, Not helpful). |
| **Cost of flat `Tab` navigation** | Manageable (~10 messages = 10 tab stops). | **Catastrophic** (~10 messages = 60–80+ tab stops before reaching the prompt box). |
| **Shortcuts & host clash** | Often standalone desktop apps with single-key shortcuts (`e` to edit, `r` to reply). | Embedded web widgets, modals, or enterprise dashboards where single-character shortcuts can conflict with host applications ([WCAG 2.1.4](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html)). |

Because an AI assistant message contains multiple functional components, flat `Tab` navigation fails completely.

### 11.3 What problems does this prototype solve over Carbon AI Chat's previous model?

1. **The Discovery & Entry Problem**:
   - *Previous*: Users had to navigate to invisible "Scroll Handles" ("Chat history begin" / "Chat history end") with long instruction labels. Keyboard users rarely discovered them.
   - *Prototype*: Contextual hints appear directly below the message box (`↑ browse messages`), pointing to the list via `aria-describedby`. Pressing `↑` from the prompt enters immediately.
2. **Announcements and Screen Reader Verbosity**:
   - *Previous*: Moving focus to a message read a monolithic block of raw text and speaker metadata all at once, which re-read completely if an inner control took focus.
   - *Prototype*: Messages expose a concise name with position (`"Assistant, message 4 of 6"`), the primary text as a description, and an interactive count hint (`"3 interactive items. Press Enter to interact."`).
3. **Focus Trapping vs. Navigation Flow**:
   - *Previous*: Users could get trapped or faced long tab sequences with no predictable drill-down.
   - *Prototype*: Implements a two-tier hierarchy (`↑`/`↓` between messages; `Enter` to step into controls; `Esc` to step back one level). `Tab` past the last control gracefully continues without trapping ([WCAG 2.1.2](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html)).
4. **Pointer and Keyboard Synchronization**:
   - *Prototype*: Clicking any control inside a message immediately syncs roving tabindex state, ensuring subsequent `Tab` and `Esc` key presses work predictably from that element.

### 11.4 Why build a standalone prototype before changing the main repository?

1. **Rapid Cycle Time**: Testing accessibility nuances (such as live region race conditions across screen readers and roving tabindex edge cases) in a small, isolated React app is significantly faster than debugging inside complex multi-package web component mono-repos.
2. **Empirical Evidence**: The prototype provides automated Playwright key-flow tests and axe-core compliance scans that prove the model works before writing production web components.
3. **Reference Implementation**: When implementing the shared list shells (`cds-aichat-messages-shell` and `cds-aichat-message-item-shell` in issues #1842 / #1843), engineers have an exact behavioral specification to follow.

---

## 12. Glossary

Short definitions of the terms used in these docs.

| Term | Meaning |
|---|---|
| **Focus** | The one element that receives key presses right now. It is shown by a visible ring (the "focus ring"). |
| **Tab stop** | An element that `Tab` can land on. |
| **Roving tabindex** | A technique where only one item in a group (here, one message) is a tab stop. Arrow keys move the tab stop to another item. |
| **Region** | A big area of the page: the header, the messages, or the message box. |
| **Screen reader** | Software that reads the screen aloud for people who are blind or have low vision. Examples: VoiceOver (Mac), NVDA and JAWS (Windows). |
| **Live region** | A hidden area of the page whose text a screen reader reads aloud when it changes. We use it to say "Code copied" without moving focus. |
| **Browse mode / focus mode** | Two ways a Windows screen reader handles keys. In browse mode it keeps the arrow keys for reading. In focus mode it passes them to the page. |
| **Focus trap** | A place focus cannot leave using `Tab`. Allowed only in modal dialogs. |
| **ARIA** | A set of HTML attributes (such as `aria-label`) that give assistive technology extra information. |
| **APG** | The W3C's ARIA Authoring Practices Guide. It describes recommended keyboard behavior for common widgets. |
| **WCAG** | The Web Content Accessibility Guidelines. The numbered rules (such as 2.1.2) are the accessibility requirements. |
| **axe** | An automated tool that scans a page for accessibility problems. It finds many, but not all. |
