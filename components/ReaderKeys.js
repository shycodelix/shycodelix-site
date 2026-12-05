"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/* ---------------------------------------------------------------------------
   The reader's shortcut sheet.

   The rail now has four shortcuts — [ and ] for chapters, R for the room, ⌘K
   for the palette — and a shortcut nobody is told about is a shortcut only its
   author uses. This is the one place they are listed: `?` opens it, Esc or the
   button closes it, and focus goes to the close button and comes back to
   wherever it was, so a keyboard visitor is never dropped at the top of the
   document for asking a question.
   --------------------------------------------------------------------------- */

const KEYS = [
  { key: "[  ]", what: "Previous and next chapter" },
  { key: "R", what: "Enter the 3D room" },
  { key: "⌘K", what: "Command palette — jump to any section or link" },
  { key: "?", what: "This list" },
];

export default function ReaderKeys() {
  const [open, setOpen] = useState(false);
  const closeRef = useRef(null);
  const returnTo = useRef(null);

  const close = useCallback(() => {
    setOpen(false);
    const target = returnTo.current;
    returnTo.current = null;
    if (target && target.isConnected) target.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      const inField =
        target instanceof HTMLElement &&
        target.closest("input, textarea, select, [contenteditable='true']");

      // One control in the card, so Tab has nowhere to go inside it: holding
      // focus on the close button is the trap, and it stops a keyboard visitor
      // walking into the page behind a modal.
      if (open && event.key === "Tab") {
        event.preventDefault();
        closeRef.current?.focus({ preventScroll: true });
        return;
      }
      if (event.key === "Escape" && open) {
        event.preventDefault();
        close();
        return;
      }
      // Shift+/ is "?" — a field keeps its own question mark, as it should.
      if ((event.key === "?" || (event.shiftKey && event.key === "/")) && !inField) {
        event.preventDefault();
        returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => closeRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [open]);

  if (!open) return null;

  return (
    <div className="rd-keys" role="dialog" aria-modal="true" aria-labelledby="rd-keys-title">
      <div className="rd-keys-card">
        <h2 id="rd-keys-title">Keyboard</h2>
        <dl className="rd-keys-list">
          {KEYS.map((row) => (
            <div key={row.key}>
              <dt><kbd>{row.key}</kbd></dt>
              <dd>{row.what}</dd>
            </div>
          ))}
        </dl>
        <button type="button" ref={closeRef} onClick={close}>Close · Esc</button>
      </div>
    </div>
  );
}
