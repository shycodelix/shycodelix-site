/* ---------------------------------------------------------------------------
   One colour readback, installed into every page an audit measures.

   A colour read out of `getComputedStyle` is not always `rgb()`: a `color-mix()`
   resolves to `color(srgb 0.97 0.97 0.96 / 0.9)` and a modern function can
   answer `oklab(…)`, whose numbers are 0–1, not 0–255. Reading those digits as
   channels painted the reader's paper as #010101 and made every section 1.08:1.
   A `fillStyle` round-trip is not a normaliser either: Chromium echoes
   `color(srgb 1 1 1 / 0.9)` back unchanged, so its digits still read as 0–255.

   Filling one pixel and reading it back is the parser that cannot lie: every
   syntax the page can use comes back as sRGB bytes over 255, and a value the
   browser cannot parse leaves the sentinel untouched.

   It lives here, as source, because the audits run it inside the page — a page
   function is serialised, so it cannot close over an import. `addInitScript`
   installs it before any document script runs, which is what makes three page
   functions share one parser instead of holding three copies that can drift.
   --------------------------------------------------------------------------- */

/** The page-side definition of `window.__rdColour(value)`; install with `addInitScript`. */
export const COLOUR_INIT = `
window.__rdColour = (() => {
  const probe = document.createElement("canvas").getContext("2d");
  return (value) => {
    if (!value) return [];
    probe.clearRect(0, 0, 1, 1);
    // The sentinel is a colour no stylesheet would compute to on purpose: if the
    // pixel still holds it, the browser refused the value rather than reading it.
    probe.fillStyle = "#010203";
    probe.fillStyle = value;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
    if (r === 1 && g === 2 && b === 3) return [];
    return [r, g, b, a / 255];
  };
})();
`;