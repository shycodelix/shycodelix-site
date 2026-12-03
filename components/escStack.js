/* ---------------------------------------------------------------------------
   One Escape, one layer.

   Every overlay on this site closes on Escape — the command palette, the HUD,
   the creator room's panel, a tool panel, a desktop window. Each of them used
   to add its own `window` listener, so a key press reached all of them at once:
   opening the palette over the HUD and pressing Escape closed both, and a tab
   stop the reader never saw disappeared with it.

   This is the ordering, not the behaviour: a layer pushes its handler while it
   is open, and only the layer pushed last hears the key. The listener is on the
   capture phase, so the top layer answers before any handler further down the
   page — and it stops the event there, which is what keeps the layer below out
   of it. A closed layer pops itself; if the stack is empty nothing is prevented
   and the browser keeps its own Escape.
   --------------------------------------------------------------------------- */

const stack = [];
let bound = false;

function onKeyDown(event) {
  if (event.key !== "Escape" || !stack.length) return;
  const handler = stack[stack.length - 1];
  event.preventDefault();
  event.stopPropagation();
  handler(event);
}

function bind() {
  if (bound || typeof window === "undefined") return;
  bound = true;
  window.addEventListener("keydown", onKeyDown, true);
}

/** Put a handler on top of the stack. Returns the function that takes it off. */
export function pushEscape(handler) {
  bind();
  stack.push(handler);
  return () => {
    const at = stack.lastIndexOf(handler);
    if (at >= 0) stack.splice(at, 1);
  };
}
