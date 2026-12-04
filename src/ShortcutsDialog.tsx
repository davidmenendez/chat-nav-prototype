import { useEffect, useRef } from "react";

interface Shortcut {
  /** Where the key works. */
  where: string;
  keys: string;
  action: string;
}

/** The shortcut list. `entryLabel` is the key that enters the message list from the message box. */
function shortcutsFor(entryLabel: string): Shortcut[] {
  return [
    { where: "Message box", keys: entryLabel, action: "Move to the most recent message" },
    { where: "Message box", keys: "F6", action: "Switch region: header, messages, message box" },
    {
      where: "Messages",
      keys: "↑ / ↓",
      action: "Previous / next message (↓ on the last message returns to the message box)",
    },
    { where: "Messages", keys: "Home / End", action: "First / last message" },
    {
      where: "Messages",
      keys: "Enter",
      action: "Interact with the message: move into its links, buttons and files",
    },
    { where: "Messages", keys: "Esc", action: "Return to the message box" },
    {
      where: "Message content",
      keys: "Tab / Shift+Tab",
      action: "Next / previous item in the message",
    },
    { where: "Message content", keys: "Esc", action: "Return to the message" },
    { where: "Anywhere (not typing)", keys: "?", action: "Open this dialog" },
  ];
}

interface Props {
  open: boolean;
  onClose: () => void;
  entryLabel: string;
}

/** Modal list of keyboard shortcuts, built on the native `<dialog>`. */
export function ShortcutsDialog({ open, onClose, entryLabel }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Keep the native dialog in step with the `open` prop.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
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
          {shortcutsFor(entryLabel).map(({ where, keys, action }) => (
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
