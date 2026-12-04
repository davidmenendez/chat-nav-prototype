# Comparing this prototype with Carbon AI Chat, and how to get there

This doc compares the keyboard model in this prototype with the one in the real [carbon-ai-chat](https://github.com/carbon-design-system/carbon-ai-chat) repo. It then lists the changes needed to move the real chat to the prototype's model.

Read [`keyboard-navigation.md`](keyboard-navigation.md) first. It explains the prototype's model and why it is built this way. Its [glossary](keyboard-navigation.md#11-glossary) explains terms such as "focus", "tab stop" and "screen reader".

**Status: proposal for team review.** Where the code could not tell me something, this doc says so.

**Names used here:** the **message box** is where you type. The code calls it the "prompt line" (real chat) or "composer" (prototype). The **shells** are the new shared components that will hold the message list code (`cds-aichat-messages-shell` for the list, `cds-aichat-message-item-shell` for one message).

## Contents

1. [Summary](#1-summary)
2. [Side by side](#2-side-by-side)
3. [How the chat works today](#3-how-the-chat-works-today)
4. [What would change, and why](#4-what-would-change-and-why)
5. [Where the prototype is weaker or unproven](#5-where-the-prototype-is-weaker-or-unproven)
6. [Where each piece would live](#6-where-each-piece-would-live)
7. [Refactor plan](#7-refactor-plan)
8. [Public API and compatibility](#8-public-api-and-compatibility)
9. [Open questions](#9-open-questions)
10. [What was checked, and what was not](#10-what-was-checked-and-what-was-not)

---

## 1. Summary

- **The chat already has a keyboard model.** Each message has a hidden "focus handle" (an invisible element that takes keyboard focus for that message). `↑` and `↓` move between handles, `Esc` returns to the message box, and `Enter` re-reads the message. Two "scroll handles" at the top and bottom of the list are how users get in.
- **The main problem is discovery** (issue #1209). The entry point is a scroll handle that users only find if they happen to `Tab` onto it. The instructions are one long label on that handle.
- **The prototype changes four things:** how you enter (`↑` from the message box), what a message announces (its position and content), how you reach controls inside a message (`Enter` to step in, `Esc` to step back), and where the instructions live (a visible hint under the message box).
- **Do not refactor the legacy files.** `components-legacy/` is being deleted (#1843). The keyboard logic is already moving into the shared list shell (#1842). **Our changes should land in the shells, after #1842.**
- **Two prototype choices need proof before the chat adopts them:** binding `Home` and `End`, and taking message controls out of the `Tab` order until `Enter`. See [section 5](#5-where-the-prototype-is-weaker-or-unproven).

## 2. Side by side

"Today" is the `main` branch. "Prototype" is this repo.

| Topic | Today (`main`) | Prototype |
|---|---|---|
| **Enter the list** | `Tab` to a scroll handle ("Chat history begin" or "end"), then `Enter`, `Space` or click. `F6` also works, but it is off by default. | `↑` from the message box (cursor at the start). Also `F6`. |
| **Tab stops for the list** | The two scroll handles. Message handles are `tabindex="-1"`. | One message at a time is a tab stop ("roving tabindex"). No scroll handles. |
| **What takes focus** | A hidden `<div role="button" tabindex="-1">` inside each message. | The message itself (`<article tabindex="0">`). |
| **What it announces** | "{who} said" plus the message's text, built when focus arrives. | "Assistant, message 4 of 6", then the text as a description, then "N interactive items. Press Enter to interact." |
| **Move between messages** | `↑` / `↓`. Stops at the ends. | `↑` / `↓`, plus `Home` / `End`. `↓` on the last message returns to the message box. |
| **`Enter` on a message** | Re-reads the message. | Steps into its links and buttons. |
| **Controls inside a message** | Appear to stay in the normal `Tab` order (see [3.5](#35-controls-inside-messages)). | Out of the `Tab` order until `Enter`. |
| **`Esc`** | From anywhere in the list, straight to the message box. | One level at a time: control, then message, then message box. |
| **`F6`** | Toggles between the message box and the last message. Off by default. | Cycles header, messages and message box. |
| **Instructions** | One long `aria-label` on each scroll handle. Shown as text while the handle has focus (desktop). | A hint under the message box that changes with context. A shortcuts dialog (`?`). |
| **Announcements** | One shared announcer with a 250 ms delay for NVDA. Two `aria-live` regions that take turns, with the same 250 ms delay. |
| **List semantics** | Plain `div`s. I found no `list` or `article` roles on the message list or its messages. | `ol` / `li` / `article`, each named with its position. |
| **Mobile** | The handle is a hidden button with no click action. | Not handled. |

## 3. How the chat works today

All paths below are relative to the carbon-ai-chat repo and refer to commit `df0e06fbf` on `main`.

### 3.1 Entry: the scroll handles

- `components-legacy/MessagesComponent.tsx:753` (`renderScrollHandle`) builds a top and a bottom handle.
- On desktop it is a Carbon `ClickableTile` whose visible text is its own `aria-label` (`MessagesScrollHandle.tsx:58`). The label is long: it explains the arrow keys, `Esc`, and the shortcut (`languages/en.json:74-78`).
- Activating it moves focus to the first message (top handle) or the last message (bottom handle) (`MessagesComponent.tsx:789`).
- **On mobile**, the handle is a hidden button with no click action (`MessagesScrollHandle.tsx:42`).
- The messages-shell component has the same handles. Today they only handle `Esc` (`messages-shell.ts:448`).

### 3.2 The focus handle on each message

- `MessageComponent.tsx:1226` renders `<div role="button" tabIndex={-1}>` inside each message.
- Why it exists: the code comment says a focusable message would make a screen reader read the whole message whenever anything inside it takes focus (`MessageComponent.tsx:1218`).
- When the handle takes focus, `requestHandleFocus` (`:507`) builds its `aria-label` from "{who} said" plus the message's text (`nodeToText`, `utils/domUtils.ts:356`). While the handle has focus, the message body is `aria-hidden` so nothing is read twice (`:1420`, `:1448`, `:1474`).

### 3.3 Keys on a message

From `MessageComponent.tsx:1260`:

| Key | Result |
|---|---|
| `↑` / `↓` | Previous / next message. Stops at the ends (`MessagesComponent.tsx:700`). |
| `Esc` | Move to the message box. |
| `Enter` / `Space` | Re-announce the message. |
| Any key with `Alt`, `Ctrl`, `Meta` or `Shift` | Ignored. |
| `Home` / `End` | **Deliberately unbound.** A code comment says VoiceOver consumes them (`:1266`). |

### 3.4 App-wide keys

In `AppShell.tsx:734-815`:
- `F6` (configurable) toggles between the message box and the first item of the last message. It is **off by default** (`store/reducerUtils.ts:119`, `isOn: false`). It is an `@experimental` public setting (`types/config/ShortcutConfig.ts`).
- `Esc` anywhere in the message area moves focus to the message box. It also works for elements inside web components (their "shadow roots", which hide their contents from normal page searches).
- I found **no `↑` entry from the message box**.

### 3.5 Controls inside messages

I found no code that takes links or buttons inside a message out of the `Tab` order. The only `tabindex="-1"` I found is the handle itself, plus one in `file-upload-item.ts`. So I expect `Tab` from a handle to walk into that message's controls, and then into the next message's. **This is from reading code, not from running it.** A five-minute `Tab` test in the demo would confirm it.

### 3.6 Announcements

- One shared announcer (`providers/AriaAnnouncerProvider.tsx`). The Lit components use the same manager class.
- It waits 250 ms before speaking, to work around an NVDA bug where a focus change and a live-region update at the same moment drop the announcement (`aria-announcer-manager.ts:156`).
- `references/accessibility.md` says not to write raw `aria-live` for app announcements, not to combine `role="status"` with `aria-live`, and to test with VoiceOver and NVDA.

### 3.7 Work already in flight

| Issue | What | State |
|---|---|---|
| #2310 | Umbrella issue: extract a shared message list shell. | Open. |
| #1842 | Move this keyboard logic into `cds-aichat-messages-shell` and `cds-aichat-message-item-shell`. **No model change.** | Open. Branch `1842-keyboard-nav-messages-shell` exists, with the focus handle moved to the row and arrow navigation in the list. |
| #1843 | Make the chat use the shells and delete `components-legacy/`. | Open. |
| #1209 | Review the model and its instructions. **Follows #1842.** | Showed as closed on GitHub when checked. This prototype is the working demo for it. |

Rules in #1842 that our changes must respect or consciously break:
- Keep the two scroll handles as the list's tab stops.
- Message handles stay out of the `Tab` order.
- `Home` and `End` stay unbound.
- Text inputs and editable content keep their own keys.
- Arrow keys must not also scroll the panel.
- Skip rows that are hidden from users (`inert` or `aria-hidden`).
- Focus survives a row being replaced.
- The app keeps the document-level shortcuts and `Esc`.

The issue says that changing the model is out of scope for #1842, and that #1209 comes next. So breaking these rules is allowed. It just has to be done on purpose.

## 4. What would change, and why

### 4.1 Discovery and entry

- **Today:** the entry is a scroll handle that users find only by tabbing onto it. The instructions are a long label on that handle. #1209 records that users miss both.
- **Prototype:** `↑` from the message box enters the list. A hint under the message box always shows the keys that work right now, and the message box points to it with `aria-describedby`.
- **Why it is better:** it follows the APG advice to show key assignments on screen, not only in documentation. The [APG keyboard guide](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#kbd_shortcuts) says that if people must read documentation to learn the keys, the interface is accessible in practice only to the few who know that documentation exists.
- **Cost:** the message box is a text editor. `↑` already moves the cursor. See [5.4](#54-the-message-box-is-a-prompt-line-not-a-textarea).

### 4.2 What a message announces

- **Today:** "{who} said" followed by the full text of the message, read as one label.
- **Prototype:** a short name with position ("Assistant, message 4 of 6"), the text as a description, and a note on how many controls it holds.
- **Why it is better:** users learn where they are and whether there is anything to interact with, before pressing a key. The position matches the intent of the APG Feed pattern, which names each article and describes its main content.
- **Cost:** the prototype describes a message with its first text block. Real messages hold markdown, tables, cards, code and custom content, some inside shadow DOM (a web component's private, hidden part of the page). An `aria-describedby` link cannot point across that boundary. **Keep `nodeToText`** (the chat's helper that turns a message into plain text) to build the description, and put the text in the same tree as the element that refers to it.

### 4.3 Reaching controls inside a message

- **Today:** `Enter` only re-reads. Controls are reached with `Tab` (see [3.5](#35-controls-inside-messages)).
- **Prototype:** `Enter` steps in, `Tab` moves between controls, `Esc` steps back.
- **Why:** it keeps `Tab` from walking through every control in a long history.
- **Cost:** see [5.2](#52-controls-hidden-from-tab-until-enter). This is the riskiest change.

### 4.4 Exit

- **Today:** `Esc` always goes to the message box.
- **Prototype:** `Esc` goes back one level. `↓` on the last message also returns to the message box.
- **Why:** one rule ("`Esc` goes back one level") is easier to learn than two. With no deeper level to go back from, today's behavior is the same thing.
- **Cost:** a user inside a message's controls now needs two presses. That is a change to the document-level handler in `AppShell.tsx`.

### 4.5 Instructions

- **Today:** four long strings (`messages_scrollHandleDetailed`, `...EndDetailed` and the `NoShortcut` variants).
- **Prototype:** short, contextual hint text, plus a shortcuts list.
- **Why:** the #1209 review found the instructions unclear. Short strings are also easier to translate.

### 4.6 Announcements

Keep the chat's shared announcer. **Do not port the prototype's live regions.** The chat's announcer is more battle-tested: it rotates three regions and has screen reader workarounds. The prototype's version is a simplified copy of the same idea. The prototype's announcement wording is still useful (see [`keyboard-navigation.md` section 5](keyboard-navigation.md#5-what-a-screen-reader-says)).

### 4.7 Structure

- **Today:** I found no list or article roles on the message list or its messages. (`role="list"` is used elsewhere, for example file attachments and reasoning steps.)
- **Prototype:** a list of articles with names.
- **For the chat:** put the roles on the outer ("host") elements of the shells, because the chat's `accessibility.md` warns that shadow DOM can hide built-in semantics. Check the result with axe (the automated accessibility scanner) and with screen readers.

## 5. Where the prototype is weaker or unproven

### 5.1 `Home` and `End`

The chat leaves them unbound because VoiceOver consumes them, and #1842 requires that. The prototype binds them. **Unless VoiceOver testing shows they work, drop them from the proposal.** `↑` / `↓` are enough, and the first and last messages are one handle away.

### 5.2 Controls hidden from `Tab` until `Enter`

The prototype's first design rule says only the current message is a tab stop. That means a user who can only press `Tab` and `Enter` (for example, some switch setups) can reach controls only in the current message. Today's chat appears to leave all controls in the `Tab` order, which is more forgiving.

Options to test:
- **A. Keep today's behavior.** Controls stay in `Tab` order. Use roving only for message-to-message movement. Simplest and least risky.
- **B. The prototype's model.** Shorter `Tab` order, but it needs the `Enter` step.
- **C. A setting.** The lab already has "Tab on a message enters its content".

My recommendation is to start with A, and to move to B only if user testing shows the long `Tab` order is a real problem.

### 5.3 A focusable message versus a hidden handle

The chat uses a hidden handle because a focusable message was read in full whenever an inner control took focus (`MessageComponent.tsx:1218`; the #1842 plan makes the same argument). The prototype makes the `article` itself focusable. **I could not test whether screen readers repeat the message when focus moves to a control inside an article.** If they do, keep the handle and upgrade it:
- give it the short name and position
- reference the text as its description
- use a more honest role than `button`, since it is not a button

This keeps the proven structure and still fixes the announcement.

### 5.4 The message box is a prompt-line, not a textarea

The real input is a prompt-line with a rich editor and autocomplete. Autocomplete uses `↑` / `↓` while a suggestion list is open (`prompt-line/src/autocomplete-controller.ts:207`). So `↑` to enter the list must:
- do nothing while autocomplete is open
- apply only when the cursor is at the very start
- work with the rich editor, not just a textarea

The prompt-line already fires `cds-aichat-prompt-keydown` for each key. **I did not find a way to ask it whether the cursor is at the start or whether autocomplete is open.** That likely needs a small addition.

### 5.5 Things the chat does that the prototype does not

| Chat behavior | In the prototype? |
|---|---|
| Ignore keys pressed with a modifier | No. `Shift` + `↑` would navigate. |
| Skip rows that are hidden from users (`inert` or `aria-hidden`) | No. |
| Keep focus if a row is replaced or moved | No. |
| Stop at the ends without wrapping | Yes. |
| Keep native keys in text inputs inside messages | Partly. The list ignores keys that come from inside a message. |
| Work across shadow DOM (web components) | No. Plain React. |
| Mobile behavior | No. |
| Human-agent banner, home screen, streaming | No. |
| Scroll very tall messages with the keyboard | No. `↑` / `↓` are taken. This is also true today. |

### 5.6 `?` for the shortcuts list

`?` is a single-character shortcut, so WCAG [2.1.4 Character Key Shortcuts](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html) applies. Prefer a visible "Keyboard shortcuts" button, and add `?` only if it can be turned off.

## 6. Where each piece would live

```mermaid
flowchart TB
    subgraph app["@carbon/ai-chat (AppShell.tsx): app-wide keys"]
        A1["↑ entry from the message box"]
        A2["F6 region cycling"]
        A3["document Esc"]
    end
    subgraph list["cds-aichat-messages-shell: list navigation"]
        L1["↑ ↓ between rows, skip hidden rows"]
        L2["focus by id, restore lost focus"]
        L3["scroll handles"]
    end
    subgraph row["cds-aichat-message-item-shell: one row"]
        R1["focus handle: name, description, position"]
        R2["Enter: step in. Esc: step back"]
    end
    ann["AriaAnnouncer (shared)"]
    pl["prompt-line: caret at start? autocomplete open?"]

    app -->|"focusFirstItemOfLastMessage()"| list
    list -->|"move-focus events"| row
    row -->|"announce event"| ann
    app -.->|"asks"| pl
```

| Prototype piece | Today | Lands in |
|---|---|---|
| Roving tabindex, `↑` `↓` | `MessageComponent` handle + `MessagesComponent.requestMoveFocus` | `messages-shell` and `message-item-shell` (the #1842 work) |
| Name with position, description | `requestHandleFocus` + `nodeToText` | `message-item-shell`, reusing the shared `node-to-text` (added on the #1842 branch) |
| Step in, step back | does not exist | `message-item-shell` plus a new event for the list |
| `↑` entry from the message box | does not exist | `AppShell.tsx` (the app owns app-wide keys) plus a prompt-line hook |
| `F6` | `AppShell.handleFocusToggle` | stays in `AppShell.tsx`; extend to three regions only if wanted |
| Hint under the message box | does not exist | the input area, with new language-pack strings |
| Shortcuts list | does not exist | new; keep optional |
| Announcements | shared announcer | same announcer. Add the new strings to the language pack. |
| `list` / `article` roles | none | host elements of the two shells |

## 7. Refactor plan

Each phase should be its own PR, and the repo has size rules for PRs (`references/pr-reviewability.md`). Do not start phase 1 until #1842 and #1843 are merged. Otherwise the work lands in files that are about to be deleted.

| Phase | Change | Model change? | Done when |
|---|---|---|---|
| **0. Baseline** | Finish #1842 and #1843. Record a **before** screen-reader pass (VoiceOver and NVDA) for today's behavior. | No | Chat uses the shells. Notes exist to compare against. |
| **1. Semantics** | Add the name with position, the description, and `list` / `article` roles. Keep `↑` `↓` `Esc` as they are. | No, additive | axe passes. Screen readers announce position and content. |
| **2. Discovery** | Add the hint under the message box. Shorten the scroll-handle strings. Add `↑` entry from the message box with a prompt-line hook. Keep the handles. | Additive | A new user finds the keys without documentation. `↑` never fights autocomplete or cursor movement. |
| **3. Step in / step back** | Add `Enter` to step in and `Esc` one level at a time. Start with option **A** from [5.2](#52-controls-hidden-from-tab-until-enter). | Yes | Documented in the shortcuts list. Tests cover each level. |
| **4. Decide and clean up** | After user testing: decide on roving tabindex and option B, whether to keep the scroll handles, and on `Home` / `End`. Deprecate old strings. | Yes | Decisions written down as an ADR (architecture decision record) in `docs/adr/`. |

Tests for every phase:
- **Component tests** for each shell (small tests of one component; the repo already runs these in three browsers). Port the key checks from [`tests/keyboard.spec.ts`](../tests/keyboard.spec.ts).
- **End-to-end tests** (tests that drive a whole page like a user) in `examples/shared/playwright`. The repo already uses `@axe-core/playwright` there. Port the structure checks from [`tests/a11y.spec.ts`](../tests/a11y.spec.ts).
- **Manual** screen reader pass with VoiceOver and NVDA after every phase, as `references/accessibility.md` requires.

An optional safety net for phases 2 and 3 is an `@experimental` setting that turns the new behavior on, removed once the decision is made. The repo treats public API changes carefully (see `docs/adr/`), so check with the maintainers first.

## 8. Public API and compatibility

I did not check every public surface. Verify each of these before changing it:
- **`keyboardShortcuts.messageFocusToggle`** is an `@experimental` public setting. Changing `F6` from a two-region toggle to a three-region cycle changes what existing users get when they have turned it on.
- **Language-pack strings** such as `messages_scrollHandleDetailed` are keys the chat reads from a language pack. If hosts can override them, add new keys and deprecate the old ones. Do not delete.
- **Shell events and methods** from #1842 (`move-focus`, `focusMessage`, `focusFirstItemOfLastMessage`) are `@experimental`. New events for step in and step back, and any first / last direction, extend that set.
- **`Esc` behavior:** hosts that rely on `Esc` going straight to the message box would see a change in phase 3.

## 9. Open questions

1. Do VoiceOver and NVDA read the whole message again when focus moves to a control inside a focusable message ([5.3](#53-a-focusable-message-versus-a-hidden-handle))?
2. Does `Home` / `End` work in VoiceOver, or does it consume them as the chat's comment says?
3. Should controls stay in the `Tab` order ([5.2](#52-controls-hidden-from-tab-until-enter))?
4. Can the prompt-line tell the host that the cursor is at the start and that autocomplete is open?
5. Do we keep the scroll handles once `↑` entry exists? Today they also serve users who navigate by `Tab` only.
6. What is the mobile story? Today's mobile handle has no action, and neither does the prototype.
7. Should `F6` be on by default?

## 10. What was checked, and what was not

**Checked by reading code** in `/Users/davidmenendez/Documents/dev/carbon-ai-chat`: `main` at `df0e06fbf` (clean tree), the files cited above, and the `1842-keyboard-nav-messages-shell` branch at `35a8a0ac2`. Issue text for #1209, #1842, #2310, #1843, #1839 and #1840 came from the public GitHub API.

**Not checked:**
- Nothing was run. I did not start the chat or any demo, so every statement about runtime behavior (for example the `Tab` order in [3.5](#35-controls-inside-messages)) is an inference from code.
- No screen reader was used on either the chat or the prototype.
- The in-flight branch may change. The #1842 plan is a local, git-ignored working draft in that repo. Treat the branch code as the source of truth.
- I did not read every response-type renderer, so controls with their own `tabindex` handling may exist that I did not find.
- I did not check which language-pack keys hosts can override.
- This was written from the code as of the commits above and will go stale as #1842 and #1843 land.
