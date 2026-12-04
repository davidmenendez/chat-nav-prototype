export type Block =
  | { type: "text"; text: string }
  | { type: "code"; lang: string; code: string }
  | { type: "links"; links: { label: string; href: string }[] }
  | { type: "chips"; options: string[] }
  | { type: "attachments"; files: { name: string; size: string }[] };

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  blocks: Block[];
}

/** Copy, Helpful and Not helpful. Shown under every assistant message. */
export const FEEDBACK_BUTTON_COUNT = 3;

/** How many controls a block holds. */
function countBlockControls(block: Block): number {
  switch (block.type) {
    case "text":
      return 0;
    case "code":
      return 1; // the Copy code button
    case "links":
      return block.links.length;
    case "chips":
      return block.options.length;
    case "attachments":
      return block.files.length;
  }
}

/** Number of tab stops inside a message. Drives the "Enter to interact" hint. */
export function countInteractive(message: ChatMessage): number {
  const feedback = message.role === "assistant" ? FEEDBACK_BUTTON_COUNT : 0;
  return message.blocks.reduce(
    (total, block) => total + countBlockControls(block),
    feedback,
  );
}

export const seedMessages: ChatMessage[] = [
  {
    id: "m1",
    role: "assistant",
    blocks: [
      {
        type: "text",
        text: "Hi! I can help you explore the keyboard navigation prototype. What would you like to try?",
      },
    ],
  },
  {
    id: "m2",
    role: "user",
    blocks: [
      { type: "text", text: "Can you review the files I attached?" },
      {
        type: "attachments",
        files: [
          { name: "requirements.pdf", size: "240 KB" },
          { name: "wireframe.png", size: "1.1 MB" },
        ],
      },
    ],
  },
  {
    id: "m3",
    role: "assistant",
    blocks: [
      {
        type: "text",
        text: "Sure. This message only has the Copy and feedback buttons below it.",
      },
    ],
  },
  {
    id: "m4",
    role: "assistant",
    blocks: [
      {
        type: "text",
        text: "Here is a snippet, plus some links and follow-up suggestions.",
      },
      {
        type: "code",
        lang: "ts",
        code: "chat.on('focus', (el) => announce(el.label))",
      },
      {
        type: "links",
        links: [
          {
            label: "Carbon AI Chat docs",
            href: "https://chat.carbondesignsystem.com/",
          },
          {
            label: "Issue #1209",
            href: "https://github.com/carbon-design-system/carbon-ai-chat/issues/1209",
          },
        ],
      },
      { type: "chips", options: ["Show an example", "Explain the shortcuts"] },
    ],
  },
  {
    id: "m5",
    role: "user",
    blocks: [{ type: "text", text: "Thanks, that helps." }],
  },
  {
    id: "m6",
    role: "assistant",
    blocks: [
      {
        type: "text",
        text: "Glad to hear it. Press ↑ from the message box to start browsing the conversation.",
      },
    ],
  },
];

/** Canned assistant replies, cycled when the user sends a message. */
export const replies: Omit<ChatMessage, "id">[] = [
  {
    role: "assistant",
    blocks: [
      { type: "text", text: "Here is a reply with a couple of links." },
      {
        type: "links",
        links: [
          {
            label: "Carbon Design System",
            href: "https://carbondesignsystem.com/",
          },
        ],
      },
    ],
  },
  {
    role: "assistant",
    blocks: [
      {
        type: "text",
        text: "A plain text reply with nothing interactive inside, besides the action toolbar.",
      },
    ],
  },
  {
    role: "assistant",
    blocks: [
      { type: "text", text: "Want to keep going?" },
      { type: "chips", options: ["Yes", "Not now"] },
    ],
  },
];
