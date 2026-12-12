/* ---------------------------------------------------------------------------
   The desktop's settings, named once.

   The tray and the System Settings window are two doors to the same state, and
   two lists of the same five choices is how a settings window ends up offering
   a wallpaper the desktop cannot paint. The Desktop imports the lists for its
   state machine; SystemSettings imports them for its radio rows; this file has
   no React and no DOM, so it can also be read by a test.
   --------------------------------------------------------------------------- */

// `aurora` is the one wallpaper that is not a pixel scene: the glass shell is a
// frosted surface, and a frosted surface over eight-bit hills shows every seam.
// It is a CSS gradient, painted by `Wallpaper.js`, and the default on a first
// visit to the glass desk.
export const WALLPAPERS = ["aurora", "mesh", "bliss", "grid", "midnight"];
export const WALLPAPER_LABEL = {
  aurora: "Wall: aurora",
  mesh: "Wall: mesh",
  bliss: "Wall: hills",
  grid: "Wall: grid",
  midnight: "Wall: night",
};
export const WALLPAPER_NAME = {
  aurora: "Aurora",
  mesh: "Mesh",
  bliss: "Hills",
  grid: "Vaporwave grid",
  midnight: "Midnight",
};

// The scanlines have three settings rather than two: off, the readable one, and
// the one that is a joke at the expense of the text.
export const CRTS = ["soft", "hard", "off"];
export const CRT_LABEL = { soft: "CRT soft", hard: "CRT hard", off: "CRT off" };
export const CRT_NAME = { soft: "Soft scanlines", hard: "Hard scanlines", off: "No scanlines" };

// Two shells, one desk. The 8-bit chrome is the desk as it shipped; the glass
// chrome is the modern rebuild and the one a visitor lands on. Both are the same
// windows, the same programs and the same keyboard, so the choice is a skin and
// it is remembered per browser rather than per session.
export const SHELLS = ["glass", "classic"];
export const SHELL_LABEL = { glass: "Chrome: glass", classic: "Chrome: 8-bit" };
export const SHELL_NAME = { glass: "Liquid Glass", classic: "8-bit chrome" };
export const SHELL_KEY = "shycodelix.shell";

// The wallpaper's lean with the pointer has three depths, because a desktop
// that drifts as the cursor moves is a look, not a law.
export const SWAYS = ["off", "subtle", "full"];
export const SWAY_LABEL = { off: "Sway: none", subtle: "Sway: some", full: "Sway: full" };
export const SWAY_NAME = { off: "None", subtle: "Subtle", full: "Full" };

// How big the OS sets its own text. One multiplier in the stylesheet, so this
// switch reaches every reading size at once — the windows, the taskbar, the
// games' readouts and the dialogs.
export const TYPE_SIZES = ["md", "lg", "sm"];
export const TYPE_LABEL = { md: "Text M", lg: "Text L", sm: "Text S" };
export const TYPE_NAME = { md: "Medium", lg: "Large", sm: "Small" };

// The motion scale, the editorial surface's one setting: Low / Balanced / High
// / Ultra, plus Auto from the device. Each multiplies every duration through
// the one `--motion-factor` in editorial.css, so "no motion" is scale `none`
// and never a second switch. Stored per browser; the default is auto.
export const MOTION_SCALES = ["auto", "low", "balanced", "high", "ultra"];
export const MOTION_SCALE_NAME = {
  auto: "Auto",
  low: "Low",
  balanced: "Balanced",
  high: "High",
  ultra: "Ultra",
};
export const MOTION_SCALE_KEY = "shycodelix.motion-scale";

/** The scale a device picks for itself under Auto, from what it reports. */
export function autoMotionScale({ cores = 4, memoryGb = 4, mobile = false, refresh = 60 } = {}) {
  if (mobile && refresh < 120) return cores >= 8 ? "balanced" : "low";
  if (refresh >= 120 && cores >= 8) return "ultra";
  if (refresh >= 120) return "high";
  if (cores >= 8 && memoryGb >= 8) return "high";
  return "balanced";
}

/** Every key the desktop persists, in one place, so Reset can name them. */
export const STORED_KEYS = [
  "shycodelix.desktop",
  "shycodelix.wallpaper",
  "shycodelix.crt",
  "shycodelix.type",
  "shycodelix.sway",
  "shycodelix.sound",
  SHELL_KEY,
  MOTION_SCALE_KEY,
];
