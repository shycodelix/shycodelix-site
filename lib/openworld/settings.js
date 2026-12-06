/* ---------------------------------------------------------------------------
   Avante Open World — one settings object, validated once.

   The world has many knobs (look, tier, fog, reflections, motion, radio, camera)
   and they are all things a visitor expects to survive a reload and to be
   recoverable when the stored blob has been hand-edited into nonsense. `zod`
   earns its place here: the schema is the documentation, the parser is the
   guard, and a bad field falls back to its default instead of taking the whole
   settings object — and with it the pause menu — down with it.

   Everything is flat on purpose. A flat object merges with defaults in one
   spread, which is why a stored value from an older build (a field that no
   longer exists, a field that did not exist yet) still loads.
   --------------------------------------------------------------------------- */

import { z } from "zod";

export const LOOKS = ["modern", "psx"];
export const QUALITIES = ["ultra", "high", "performance", "potato"];
export const SETTINGS_KEY = "shycodelix.openworld.settings.v1";

export const SettingsSchema = z.object({
  // Graphics
  look: z.enum(LOOKS),
  quality: z.enum(QUALITIES),
  reflections: z.boolean(),
  fog: z.boolean(),
  bloom: z.boolean(),
  rain: z.boolean(),
  frameCap: z.number().int().min(12).max(60),
  // Camera & controls
  camera: z.number().int().min(0).max(2),
  sensitivity: z.number().min(0.2).max(3),
  motion: z.boolean(),
  autoQuality: z.boolean(),
  // Audio & radio
  sound: z.boolean(),
  volume: z.number().min(0).max(1),
  station: z.number().int().min(0).max(2),
  // HUD / engine
  hud: z.boolean(),
  radar: z.boolean(),
  touch: z.boolean(),
});

/** @typedef {z.infer<typeof SettingsSchema>} Settings */

/** @type {Readonly<Settings>} */
export const DEFAULT_SETTINGS = Object.freeze({
  look: "modern",
  quality: "high",
  reflections: true,
  fog: true,
  bloom: true,
  rain: false,
  frameCap: 20,
  camera: 0,
  sensitivity: 1,
  motion: true,
  autoQuality: true,
  sound: false,
  volume: 0.6,
  station: 0,
  hud: true,
  radar: true,
  touch: false,
});

/**
 * Three one-click looks. They are settings presets, not separate renderers:
 * "Low-poly" is the PSX pipeline the room has always had, kept as a choice
 * rather than the default it used to be.
 */
export const PRESETS = Object.freeze({
  modern: { look: "modern", quality: "high", reflections: true, fog: true, bloom: true, frameCap: 20 },
  lowpoly: { look: "psx", quality: "performance", reflections: false, fog: true, bloom: false, frameCap: 20 },
  performance: { look: "modern", quality: "potato", reflections: false, fog: true, bloom: false, frameCap: 24 },
});

/**
 * A stored value, made safe: unknown fields dropped, each bad field replaced by
 * its own default. Field-by-field on purpose — a whole-object `safeParse` would
 * throw away six good settings because a seventh was hand-edited, and losing the
 * visitor's radio station because they typed a bad look is not a fallback.
 */
export function sanitizeSettings(value) {
  if (!value || typeof value !== "object") return { ...DEFAULT_SETTINGS };
  const merged = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    if (!Object.hasOwn(value, key)) continue;
    const parsed = SettingsSchema.shape[key].safeParse(value[key]);
    if (parsed.success) merged[key] = parsed.data;
  }
  return merged;
}

function storeOrNull(store) {
  if (store) return store;
  try {
    return typeof globalThis.localStorage === "undefined" ? null : globalThis.localStorage;
  } catch {
    return null;
  }
}

/** @returns {Settings} */
export function readSettings(store) {
  const local = storeOrNull(store);
  if (!local) return { ...DEFAULT_SETTINGS };
  try {
    const raw = local.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/** Writes only if the whole object validates; returns what was written. */
export function writeSettings(settings, store) {
  const safe = sanitizeSettings(settings);
  const local = storeOrNull(store);
  if (!local) return safe;
  try {
    if (SettingsSchema.safeParse(safe).success) {
      local.setItem(SETTINGS_KEY, JSON.stringify(safe));
    }
  } catch {
    // A blocked or full store is not a reason to keep the visitor from playing.
  }
  return safe;
}

export function clearSettings(store) {
  const local = storeOrNull(store);
  try {
    local?.removeItem?.(SETTINGS_KEY);
  } catch {
    // Nothing to clear in a store that refuses writes.
  }
  return { ...DEFAULT_SETTINGS };
}

/** A preset merged over the current settings, still validated. */
export function applyPreset(settings, id) {
  const preset = PRESETS[id];
  if (!preset) return sanitizeSettings(settings);
  return sanitizeSettings({ ...settings, ...preset });
}
