/* ---------------------------------------------------------------------------
   Tooltips, as two rules and no more.

   One at a time: a tip is the answer to "what is this button", so two of them
   at once is a wall of words over the room. Safe areas: the world runs inside
   a phone frame by default now, and a tip that lands under the notch or the
   home bar is a tip nobody reads.

   Both rules are pure functions so a test can fail on them without a browser.
   --------------------------------------------------------------------------- */

/**
 * Which tip is open, given the one that is open and the one the pointer just
 * entered. Leaving (`id` null) closes whatever was open.
 *
 * @param {string|null} open the tip that is open now
 * @param {string|null} id the tip the pointer or focus moved to
 * @returns {string|null}
 */
export function nextTip(open, id) {
  if (!id) return null;
  return id === open ? open : id;
}

/**
 * Where a tip sits, clamped inside the safe area.
 *
 * The anchor is the button's box in viewport pixels, the size is the tip's
 * measured box, and the insets are the device's own (notch, home bar). The tip
 * prefers to sit above its button and centred on it, then slides, never
 * shrinks.
 *
 * @param {{x:number,y:number,width:number,height:number}} anchor
 * @param {{width:number,height:number}} size
 * @param {{width:number,height:number}} viewport
 * @param {{top?:number,right?:number,bottom?:number,left?:number}} safe
 * @returns {{x:number,y:number,placement:"above"|"below"}}
 */
export function placeTip(anchor, size, viewport, safe = {}) {
  const top = safe.top || 0;
  const right = safe.right || 0;
  const bottom = safe.bottom || 0;
  const left = safe.left || 0;
  // 12 px, not 8: the touch chips are round and close together, and a tip that
  // touches one reads as part of it.
  const gap = 12;
  const minX = left + gap;
  const maxX = Math.max(minX, viewport.width - right - gap - size.width);
  const centred = anchor.x + anchor.width / 2 - size.width / 2;
  const x = Math.min(maxX, Math.max(minX, centred));
  const above = anchor.y - gap - size.height;
  const below = anchor.y + anchor.height + gap;
  const fitsAbove = above >= top + gap;
  const y = fitsAbove ? above : below;
  const maxY = Math.max(top + gap, viewport.height - bottom - gap - size.height);
  return { x: Math.round(x), y: Math.round(Math.min(maxY, Math.max(top + gap, y))), placement: fitsAbove ? "above" : "below" };
}

/** The four safe-area insets, read off a computed style, in px. */
export function readInsets(style) {
  const px = (value) => (Number.parseFloat(value) || 0);
  return {
    top: px(style?.paddingTop),
    right: px(style?.paddingRight),
    bottom: px(style?.paddingBottom),
    left: px(style?.paddingLeft),
  };
}
