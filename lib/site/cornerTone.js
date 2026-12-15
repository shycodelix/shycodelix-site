/* Which corner labels sit on a dark full-bleed band right now.
 *
 * HomeTone reads the bounding boxes of `[data-cb-invert]` (the orange what-i-do
 * band and the black clients/footer bands) and checks each corner point. The
 * pure predicate lives here so a property test can prove "inside a dark band
 * iff the label inverts" without a browser.
 */
export function pointInRect(rect, x, y) {
  return x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom;
}

export function invertForPoint(rects, x, y) {
  return rects.some((rect) => pointInRect(rect, x, y));
}

export function cornerPoints(width, height) {
  return {
    tl: [24, 24],
    tr: [width - 24, 24],
    bl: [24, height - 24],
    br: [width - 24, height - 24],
  };
}
