/* ---------------------------------------------------------------------------
   One reading of the reader's own field switch.

   ReaderTheme publishes data-rd-field="quiet" (or "full") on .page.rd, the
   canvas lowers its amplitude and ReaderMotionConfig refreshes the scrubbed
   timelines when it changes. What is left is the arithmetic each moving layer
   does: every travel value is multiplied by this, so a quiet page is the same
   choreography at a fraction of the distance rather than a different one.

   1 at full, QUIET when the reader has asked for a still page. Reading the
   attribute is cheap; querying for the root is not, so callers cache it once
   when they mount and pass it back in.
   --------------------------------------------------------------------------- */

export const QUIET = 0.35;

/** The reader root, or null outside a reader mount. */
export function readerRoot() {
  return typeof document === "undefined" ? null : document.querySelector(".page.rd");
}

/** How far a layer may travel: 1 at full, QUIET when the field is off. */
export function dampOf(root) {
  if (!root || typeof root.getAttribute !== "function") return 1;
  return root.getAttribute("data-rd-field") === "quiet" ? QUIET : 1;
}
