/* The one line of arithmetic behind the ambient scroll link, kept out of the
   component so it can be property-tested without a browser.

   `offsetFor` returns the frame offset (-1..1) of an element whose document
   top is `top` and whose height is `height`, for a viewport of `vh` at scroll
   `scrollY`. 0 when the element's centre sits at the viewport's centre; -1 when
   it is one full viewport below, +1 when one above. It never exceeds 1, so the
   travel is capped at the element's `data-ambient` strength in pixels. */
export function offsetFor(scrollY, top, height, vh) {
  if (!(vh > 0)) return 0;
  const centre = top + height / 2;
  const raw = (scrollY + vh / 2 - centre) / vh;
  return Math.max(-1, Math.min(1, raw));
}
