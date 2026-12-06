/* ---------------------------------------------------------------------------
   Avante Engine — mouse sensitivity, measured in centimetres.

   The only number that transfers between games is the distance your hand
   travels for one full turn. Everything else — "0.382", "1.2", "39" — is a
   per-game unit with its own yaw, so the converter works in cm/360° and only
   turns back into a game's units at the edge.

     cm/360° = (360 × 2.54) / (DPI × sens × yaw)
     in/360° = cm/360° / 2.54
     eDPI    = DPI × sens
     target  = source × (sourceYaw / targetYaw) × (sourceDPI / targetDPI)

   `yaw` is degrees of camera rotation per mouse count. A game that reports
   "sensitivity" multiplies that count, which is why two games with the same
   skin of numbers produce wildly different turns.

   These presets are one feel at 1600 DPI: 21.38 cm/360°, which is 0.382 in
   VALORANT, 1.2145892 in CS2/Apex/Farlight, 0.094 in Roblox and 39 in PUBG.
   That is the point of the list — it is a claim that can be checked, not a
   vibe.
   --------------------------------------------------------------------------- */

export const CM_PER_INCH = 2.54;
export const TURN_DEGREES = 360;
export const PRESET_DPI = 1600;
/** The feel every preset below represents, in centimetres per 360°. */
export const REFERENCE_CM360 = 21.38;

/** @typedef {{ id: string, name: string, tag: string, yaw: number, preset?: { dpi: number, sens: number }, note?: string, fs?: boolean }} Game */

/** @type {Game[]} */
export const GAMES = [
  {
    id: "valorant",
    name: "VALORANT",
    tag: "[VAL]",
    yaw: 0.07,
    preset: { dpi: 1600, sens: 0.382 },
    note: "Riot's 0.07° per count; the preset is the 21.38 cm turn.",
  },
  {
    id: "cs2",
    name: "Counter-Strike 2",
    tag: "[CS2]",
    yaw: 0.022,
    preset: { dpi: 1600, sens: 1.2145892 },
    note: "The 0.022° source every CS conversion is built on.",
  },
  {
    id: "apex",
    name: "Apex Legends",
    tag: "[APEX]",
    yaw: 0.022,
    preset: { dpi: 1600, sens: 1.2145892 },
    note: "Source engine yaw; ADS keeps a per-optic multiplier.",
  },
  {
    id: "farlight",
    name: "Farlight 84",
    tag: "[FL84]",
    yaw: 0.022,
    preset: { dpi: 1600, sens: 1.2145892 },
    note: "Source-equivalent scale, calibrated against the free-look camera.",
  },
  {
    id: "roblox",
    name: "Roblox",
    tag: "[RBX]",
    yaw: 0.28437,
    preset: { dpi: 1600, sens: 0.094 },
    note: "Roblox has no yaw constant, only a camera scale: 0.28437° per count is the calibration that lands on the same turn.",
  },
  {
    id: "pubg",
    name: "PUBG: BATTLEGROUNDS",
    tag: "[PUBG]",
    yaw: 0.0006854,
    preset: { dpi: 1600, sens: 39 },
    note: "FOV-aware scale, calibrated so 39 at 1600 DPI is the same 21.38 cm turn. ADS is a separate 1.0–3.0 optic multiplier.",
  },
  { id: "overwatch2", name: "Overwatch 2", tag: "[OW2]", yaw: 0.0066, note: "0.0066° per count; relative scoped sensitivity is its own setting." },
  { id: "marvelrivals", name: "Marvel Rivals", tag: "[MRVL]", yaw: 0.0066, note: "Same 0.0066° family as Overwatch 2." },
  { id: "fortnite", name: "Fortnite", tag: "[FN]", yaw: 0.0055556, note: "0.0055556° per count at 1.0 sensitivity." },
  { id: "cod", name: "Call of Duty / Warzone", tag: "[COD]", yaw: 0.0066, note: "0.0066° per count; ADS uses its own multiplier." },
  { id: "r6", name: "Rainbow Six Siege", tag: "[R6]", yaw: 0.0057296, note: "0.0057296° per count." },
  { id: "deadlock", name: "Deadlock", tag: "[DL]", yaw: 0.022, note: "Source yaw, so a CS2 number transfers directly." },
  { id: "tarkov", name: "Escape from Tarkov", tag: "[EFT]", yaw: 0.088, note: "0.088° per count; the fastest yaw on this list." },
  { id: "rust", name: "Rust", tag: "[RUST]", yaw: 0.06, note: "0.06° per count. Aim sensitivity is a separate multiplier in-game." },
  {
    id: "avante",
    name: "Avante Engine",
    tag: "[AVANTE]",
    yaw: 0.022,
    preset: { dpi: 1600, sens: 1.2145892 },
    note: "AVANTE_ARENA.EXE and Avante Open World read the same yaw the Source family uses, so a CS2 number is already an Avante number.",
  },
];

/** @type {string[]} */
export const GAME_IDS = GAMES.map((game) => game.id);

const BY_ID = new Map(GAMES.map((game) => [game.id, game]));

/** @param {unknown} id @returns {Game | null} */
export function gameById(id) {
  return typeof id === "string" ? BY_ID.get(id) || null : null;
}

const finite = (value) => typeof value === "number" && Number.isFinite(value);
const positive = (value) => finite(value) && value > 0;

/**
 * Centimetres of mouse travel for one full turn. `null` when the inputs cannot
 * describe a turn, so a caller renders an em dash instead of `Infinity`.
 * @param {string} gameId @param {number} sens @param {number} [dpi]
 */
export function cm360(gameId, sens, dpi = PRESET_DPI) {
  const game = gameById(gameId);
  if (!game || !positive(sens) || !positive(dpi)) return null;
  return (TURN_DEGREES * CM_PER_INCH) / (dpi * sens * game.yaw);
}

/** @param {string} gameId @param {number} sens @param {number} [dpi] */
export function in360(gameId, sens, dpi = PRESET_DPI) {
  const cm = cm360(gameId, sens, dpi);
  return cm === null ? null : cm / CM_PER_INCH;
}

/** Effective DPI: the number two players compare when their in-game sens differs. */
export function edpi(sens, dpi = PRESET_DPI) {
  return positive(sens) && positive(dpi) ? dpi * sens : null;
}

/**
 * The same turn in another game's units.
 * @param {string} fromId @param {string} toId
 * @param {{ dpi?: number, sens: number, targetDpi?: number }} input
 */
export function convertSens(fromId, toId, { dpi = PRESET_DPI, sens, targetDpi = dpi }) {
  const from = gameById(fromId);
  const to = gameById(toId);
  if (!from || !to || !positive(sens) || !positive(dpi) || !positive(targetDpi)) return null;
  return sens * (from.yaw / to.yaw) * (dpi / targetDpi);
}

/**
 * Every game at once, in the order the matrix shows them: the two ends first,
 * then the rest. Values the row cannot compute are `null`, never zero.
 * @param {string} fromId
 * @param {{ dpi?: number, sens: number, targetDpi?: number }} input
 */
export function matrix(fromId, { dpi = PRESET_DPI, sens, targetDpi = dpi }) {
  const source = gameById(fromId);
  if (!source || !positive(sens)) return [];
  return GAMES.map((game) => ({
    game,
    sens: convertSens(fromId, game.id, { dpi, sens, targetDpi }),
    cm: cm360(game.id, convertSens(fromId, game.id, { dpi, sens, targetDpi }) || 0, targetDpi),
    same: game.id === fromId,
  }));
}

/**
 * A look multiplier for the engine itself. One unit of gain is the reference
 * feel (21.38 cm), so a visitor who moves their VALORANT preset across moves
 * their head the same distance per mouse count. Clamped: a 0.05 cm/360° setup
 * would otherwise spin the camera once per pixel.
 * @param {{ game?: string, dpi?: number, sens?: number, sensitivity?: number }} input
 */
export function lookGain({ game = "valorant", dpi = PRESET_DPI, sens = 0.382, sensitivity = 1 } = {}) {
  const cm = cm360(game, sens, dpi);
  if (cm === null) return 1;
  const raw = REFERENCE_CM360 / cm;
  const clamped = Math.min(4, Math.max(0.2, raw));
  return clamped * (positive(sensitivity) ? sensitivity : 1);
}

/** A number a person can read back into a game: no trailing zeros, no `1e-7`. */
export function formatSens(value) {
  if (!finite(value)) return "—";
  if (value === 0) return "0";
  if (Math.abs(value) >= 100) return value.toFixed(1).replace(/\.0$/, "");
  if (Math.abs(value) >= 1) return value.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  return value.toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
}

/** @param {number | null} value */
export function formatCm(value) {
  return finite(value) ? value.toFixed(2) : "—";
}
