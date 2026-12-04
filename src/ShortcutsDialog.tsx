import { useEffect, useRef } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  entryLabel: string;
}

export function ShortcutsDialog({ open, onClose, entryLabel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const rows: [string, string, string][] = [
    ["Message box", entryLabel, "Move to the most recent message"],
    ["Message box", "F6", "Switch region: header, messages, message box"],
    [
      "Messages",
      "↑ / ↓",
      "Previous / next message (↓ on the last message returns to the message box)",
    ],
    ["Messages", "Home / End", "First / last message"],
    [
      "Messages",
      "Enter",
      "Interact with the message: move into its links, buttons and files",
    ],
    ["Messages", "Esc", "Return to the message box"],
    [
      "Message content",
      "Tab / Shift+Tab",
      "Next / previous item in the message",
    ],
    ["Message content", "Esc", "Return to the message"],
    ["Anywhere (not typing)", "?", "Open this dialog"],
  ];

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="shortcuts-title"
      onClose={onClose}
    >
      <h2 id="shortcuts-title">Keyboard shortcuts</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Where</th>
            <th scope="col">Keys</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([where, keys, action]) => (
            <tr key={where + keys}>
              <td>{where}</td>
              <td>
                <kbd>{keys}</kbd>
              </td>
              <td>{action}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" className="primary" onClick={onClose}>
        Close
      </button>
    </dialog>
  );
}
