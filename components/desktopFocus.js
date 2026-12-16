/* ---------------------------------------------------------------------------
   Which window has the keyboard.

   Three arcade games listen on the window, because that is where arrow keys
   arrive. With two games open, every one of them would steer at once, so each
   asks this before it takes a key: only the top-most visible window answers.
   --------------------------------------------------------------------------- */

export function isTopWindow(el) {
  if (typeof document === "undefined" || !el) return false;
  const win = el.closest?.(".desk-win") || el.closest?.(".win");
  if (!win) return true;
  if (win.getAttribute?.("data-window") !== null && win.getAttribute?.("data-window") !== undefined) {
    return win.getAttribute("data-focused") === "true";
  }
  const open = Array.from(document.querySelectorAll(".win")).filter(
    (node) => !node.classList.contains("hid") && !node.classList.contains("out")
  );
  if (!open.length) return true;
  let top = open[0];
  let best = Number(getComputedStyle(top).zIndex) || 0;
  open.forEach((node) => {
    const z = Number(getComputedStyle(node).zIndex) || 0;
    if (z >= best) {
      best = z;
      top = node;
    }
  });
  return top === win;
}
