/* ---------------------------------------------------------------------------
   The keyboard contract of a layer: a dialog, a menu, any plate over the desk.

   Three rules, and the tests hold all three:
   - Escape closes the top layer and hands focus back to what opened it;
   - Tab and Shift+Tab move inside the layer and wrap, so the layer cannot be
     tabbed out of by accident while it is open;
   - a pointer down outside the layer closes it, and one inside does not.

   Nothing here touches the DOM: it answers what to do, and the component does
   it. That is what makes the behaviour provable without a browser.
   --------------------------------------------------------------------------- */

/** Where focus goes when the layer closes, if the opener does not say. */
export const FALLBACK_FOCUS = "#content";

/**
 * What one key press means inside an open layer.
 *
 * `index` is the position of the focused control among the layer's focusable
 * elements, and `count` how many there are. The answer is either `close`, a
 * new `index`, or `null` for "the layer does not use this key".
 */
export function layerKey(key, { shift = false, index = 0, count = 0 } = {}) {
  if (key === "Escape") return { close: true };
  if (key !== "Tab" || count <= 0) return null;
  const step = shift ? -1 : 1;
  return { index: ((index + step) % count + count) % count };
}

/** The element to focus on close: what opened the layer, or the page content. */
export function returnTarget(openedFrom) {
  return typeof openedFrom === "string" && openedFrom.trim() ? openedFrom : FALLBACK_FOCUS;
}

/**
 * Whether a pointer at `point` landed outside `box`.
 *
 * Absence of a box means outside: a layer that has not been measured yet cannot
 * own a click, and closing is the safe reading.
 */
export function pointOutside(box, point) {
  if (!box || !point) return true;
  const { x, y, w, h } = box;
  if (![x, y, w, h].every(Number.isFinite)) return true;
  return point.x < x || point.x > x + w || point.y < y || point.y > y + h;
}
