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
// The engine's own idle scheduler: a settings write is not urgent, and
// `localStorage.setItem` is synchronous, so a slider drag used to serialise one
// write per pixel. The write still happens — just after the frame.
import { onIdle } from "../../packages/avante-engine/src/web.js";
// The looks, tiers and presets are the engine's: a renderer profile is not site
// lore, and the standalone engine package ships the same list. The sensitivity
// catalogue and the frame-rate targets are the engine's for the same reason.
import { LOOKS, QUALITIES, PRESETS } from "../../packages/avante-engine/src/profiles.js";
import { GAME_IDS, PRESET_DPI } from "../../packages/avante-engine/src/sensitivity.js";
import { TARGET_FPS } from "../../packages/avante-engine/src/device.js";

export { GAME_IDS, LOOKS, PRESETS, QUALITIES, TARGET_FPS };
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
  // Camera: the field of view is a setting because the room is a room and a
  // 55° console strafe and a 105° wide drive-through are different pictures of
  // the same district. The clock's hour is a setting for the same reason: the
  // lighting preset follows GMT+8 by default, and a review must be able to pin
  // it to golden hour without waiting for five in the afternoon.
  fov: z.number().int().min(55).max(105),
  timeOfDay: z.enum(["auto", "DAWN", "DAY", "DUSK", "NIGHT"]),
  // Adaptive pacing: `auto` follows the display, the rest are explicit caps.
  targetFps: z.enum(TARGET_FPS),
  autoScale: z.boolean(),
  // Camera & controls
  camera: z.number().int().min(0).max(2),
  sensitivity: z.number().min(0.2).max(3),
  motion: z.boolean(),
  autoQuality: z.boolean(),
  // Input: a real mouse setting, not a multiplier on an imaginary one.
  dpi: z.number().int().min(100).max(32000),
  sensGame: z.enum(GAME_IDS),
  sensValue: z.number().min(0.0001).max(200),
  // Audio & radio
  sound: z.boolean(),
  volume: z.number().min(0).max(1),
  station: z.number().int().min(0).max(2),
  // HUD / engine
  hud: z.boolean(),
  // How much of the world the HUD says at rest: `clean` keeps the radar, the
  // district card and the interaction pill (and the driving readout while it is
  // driving), which is the console HUD the world is drawn for; `full` puts the
  // heat, activity, radio and protagonist cards back. Tooltips are the other
  // half of the same question, and they start hidden — a visitor learns the keys
  // from the pause menu or by pressing them, not from a wall over the picture.
  hudDetail: z.enum(["clean", "full"]),
  hints: z.boolean(),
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
  fov: 74,
  timeOfDay: "auto",
  targetFps: "auto",
  autoScale: true,
  camera: 0,
  sensitivity: 1,
  motion: true,
  autoQuality: true,
  dpi: PRESET_DPI,
  sensGame: "valorant",
  sensValue: 0.382,
  sound: false,
  volume: 0.6,
  station: 0,
  hud: true,
  hudDetail: "clean",
  hints: false,
  radar: true,
  touch: false,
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
  const write = () => {
    try {
      if (SettingsSchema.safeParse(safe).success) {
        local.setItem(SETTINGS_KEY, JSON.stringify(safe));
      }
    } catch {
      // A blocked or full store is not a reason to keep the visitor from playing.
    }
  };
  // An explicit store is a caller that wants the write to have happened before
  // the next line (tests, and anything that reads the store straight back). The
  // page's own localStorage is written when the browser is idle, because it is
  // the one being written once per slider pixel.
  if (store) write();
  else onIdle(write);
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
