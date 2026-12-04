# chat-nav

Prototype for exploring keyboard navigation in a chat UI, based on
[carbon-ai-chat#1209](https://github.com/carbon-design-system/carbon-ai-chat/issues/1209).

**Live demo:** https://davidmenendez.github.io/chat-nav-prototype/

```sh
yarn        # install
yarn dev    # start the dev server
yarn lint   # oxlint
yarn build  # typecheck + production build
yarn test   # automated keyboard + axe accessibility tests
```

- [`docs/keyboard-navigation.md`](docs/keyboard-navigation.md) – the proposed flow, key reference, open questions, test checklist and glossary. **Start here.**
- [`docs/comparison-with-carbon-ai-chat.md`](docs/comparison-with-carbon-ai-chat.md) – how this model differs from the real chat, and a phased plan to get there.
- `tests/a11y.spec.ts` – keeps the app semantically sound (axe-core scans plus structure checks), so screen reader results reflect the navigation pattern and not unrelated bugs
- `tests/keyboard.spec.ts` – automated keyboard-flow checks
- `src/Chat.tsx` – the chat window and all keyboard navigation between its parts
- `src/Composer.tsx` – the message box, including the `↑` entry key
- `src/Message.tsx` – one message: roving tabindex, name and description
- `src/MessageBlock.tsx` – the content inside a message (text, code, links, chips, attachments, feedback buttons)
- `src/useAnnouncer.ts` + `src/LiveRegions.tsx` – screen reader announcements
- `src/dom.ts` – selectors shared by the keyboard code and the markup
- `src/LabPanel.tsx` + `src/settings.ts` – the navigation options toggled in the "Navigation lab" panel
- `src/data.ts` – seed messages and canned replies
