/* ---------------------------------------------------------------------------
   Avante Engine — look and quality profiles.

   These belong to the engine, not to the site: "modern", "low-poly" and
   "performance" are statements about what a renderer draws and what it costs,
   not about anyone's lore. The pause menu reads them, the settings schema
   validates them, and a standalone engine package ships them.

   A profile is a *complete* look: the preset list is what a visitor picks, and
   the per-field defaults are what a fresh world opens with. Keeping them beside
   the tier table means a new tier cannot be added without a profile that can
   actually drive it.
   --------------------------------------------------------------------------- */

export const LOOKS = ["modern", "psx"];

/** The renderer tiers the core understands, best first. */
export const QUALITIES = ["ultra", "high", "performance", "potato"];

/**
 * The three one-click looks. `psx` is the low-poly pipeline the district opened
 * with; it is a choice now, not the only thing the engine can do.
 */
export const PRESETS = Object.freeze({
  modern: Object.freeze({
    look: "modern",
    quality: "high",
    reflections: true,
    fog: true,
    bloom: true,
    frameCap: 20,
  }),
  lowpoly: Object.freeze({
    look: "psx",
    quality: "performance",
    reflections: false,
    fog: true,
    bloom: false,
    frameCap: 20,
  }),
  performance: Object.freeze({
    look: "modern",
    quality: "potato",
    reflections: false,
    fog: true,
    bloom: false,
    frameCap: 24,
  }),
});

export const DEFAULT_LOOK = "modern";
export const DEFAULT_QUALITY = "high";

/** @param {unknown} value */
export function isLook(value) {
  return typeof value === "string" && LOOKS.includes(value);
}

/** @param {unknown} value */
export function isQuality(value) {
  return typeof value === "string" && QUALITIES.includes(value);
}

/**
 * Which preset a settings object currently matches, or null for a custom look.
 * Used by the pause menu so the select can say "Modern" instead of lying with
 * "Custom" while every field happens to agree.
 */
export function matchPreset(settings) {
  if (!settings || typeof settings !== "object") return null;
  for (const [id, preset] of Object.entries(PRESETS)) {
    if (Object.entries(preset).every(([key, value]) => settings[key] === value)) return id;
  }
  return null;
}
