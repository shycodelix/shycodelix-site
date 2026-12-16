/* ---------------------------------------------------------------------------
   Avante Engine — deriving a handling profile from a specification sheet.

   Somebody always has a folder of car spec sheets from a game they love. The
   sheets are *data*: horsepower, displacement, gears, drivetrain, tyre width.
   This module turns that data into the five numbers this engine's vehicle model
   actually uses (`top`, `accel`, `grip`, `spool`, `drift`), so a folder of
   specifications can be recompiled into drivable cars without a single byte of
   somebody else's art, audio or code entering the project.

   Two rules, both deliberate:

   - **Derive, never copy.** Nothing here reproduces a table from the source.
     Every output number is computed from a formula in this file, so the result
     is this engine's own curve that happens to be seeded by a real spec.
   - **The source format is text, so the parser is text.** The sheets are Lua
     assignment tables. A full Lua parser would be a dependency; the fields we
     want are `Key = value,` lines, and that is what the parser reads. A sheet
     with a field missing keeps its defaults and says so in `notes` rather than
     pretending the car is complete.
   --------------------------------------------------------------------------- */

/**
 * Drivetrain codes as the sheets use them, in the engine's own words. The codes
 * skip values (0, 2, 3, 4, 6 are the ones that occur), which is exactly why the
 * sheets also write the answer in a trailing comment — `DriveSystem = 6, --FF` —
 * and why the parser prefers that comment over this table.
 */
export const DRIVE_BY_CODE = Object.freeze({
  0: "RWD", // FR
  1: "FWD", // FF
  2: "MR",
  3: "AWD", // 4WD
  4: "AWD", // M4WD
  5: "AWD",
  6: "FWD", // FF
});

/** The drivetrain a comment names, if it names one. */
export function driveFromComment(comment) {
  const text = String(comment || "").toUpperCase();
  if (/4WD|AWD|M4WD/.test(text)) return "AWD";
  if (/FF|FWD/.test(text)) return "FWD";
  if (/MR/.test(text)) return "MR";
  if (/FR|RWD/.test(text)) return "RWD";
  return null;
}

/** Gear-count codes as the sheets label them. */
export const GEARS_BY_CODE = Object.freeze({ 0: 4, 1: 5, 2: 6, 3: 7 });

/** How much a drivetrain is worth off the line, and how much it refuses to
 *  slide. These are the two places a drivetrain is actually felt. */
const DRIVE = Object.freeze({
  RWD: { accel: 1, grip: 0.78, drift: 1.2 },
  FWD: { accel: 0.96, grip: 0.72, drift: 0.85 },
  MR: { accel: 1.05, grip: 0.8, drift: 1.15 },
  AWD: { accel: 1.08, grip: 0.86, drift: 0.9 },
});

/** The reference point every curve is anchored to: the shipped coupe's 280 hp
 *  RWD turbo, which is what `vehicles.js` calls `top: 83, accel: 9.4`. */
const REFERENCE_HP = 280;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const round = (value, places = 3) => Math.round(value * 10 ** places) / 10 ** places;

/**
 * Read a specification sheet into fields.
 *
 * Accepts the `Key = value,` table the sheets use, with `--` comments and CRLF
 * line endings, because that is what the files are. Strings lose their quotes;
 * numbers become numbers. Nothing is evaluated: a Lua chunk is code, and code
 * from a file is data to parse, never code to run.
 *
 * @param {unknown} text
 * @returns {{ ok: boolean, fields: Record<string, string | number>, comments: Record<string, string>, error?: string }}
 */
export function parseSpecificationText(text) {
  if (typeof text !== "string" || !text.trim()) {
    return { ok: false, fields: {}, error: "empty specification" };
  }
  const fields = {};
  const comments = {};
  for (const line of text.split(/\r?\n/)) {
    // Key = value,  -- comment
    // The comment is split off first: a value is never allowed to swallow it.
    const at = line.indexOf("--");
    const body = at >= 0 ? line.slice(0, at) : line;
    const match = /^\s*([A-Za-z_][\w]*)\s*=\s*(.+?)\s*,?\s*$/.exec(body);
    if (!match) continue;
    const [, key, rawValue] = match;
    const raw = rawValue.replace(/,\s*$/, "").trim();
    if (raw.startsWith('"') && raw.endsWith('"') && raw.length >= 2) {
      fields[key] = raw.slice(1, -1);
    } else if (/^-?\d+(?:\.\d+)?$/.test(raw)) {
      fields[key] = Number(raw);
    } else {
      fields[key] = raw;
    }
    if (at >= 0) comments[key] = line.slice(at + 2).trim();
  }
  if (!Object.keys(fields).length) {
    return { ok: false, fields, comments, error: "no assignments found" };
  }
  return { ok: true, fields, comments };
}

const num = (value, fallback) => (typeof value === "number" && Number.isFinite(value) ? value : fallback);
const str = (value, fallback = "") => (typeof value === "string" ? value : fallback);

/**
 * The five numbers the vehicle model reads, from a parsed sheet.
 *
 * `top` is anchored so a 280 hp car lands on the shipped coupe's ceiling;
 * `accel` follows the square-root-ish curve a power-to-weight ratio actually
 * has; `grip` and `drift` are the drivetrain's argument; `spool` is how fast the
 * boost ceiling arrives (a turbo is late, an engine with none is honest about
 * how little it has to spool).
 */
export function profileFromFields(fields = {}, comments = {}) {
  const hp = clamp(num(fields.Horsepower1st, 280), 40, 1200);
  const displacement = clamp(num(Number.parseInt(str(fields.EngineDisplacement, "2000"), 10), 2000), 500, 8000);
  const tire = clamp(num(fields.PureTireWidthFront, 215), 145, 355);
  const turbo = num(fields.ExistSupercharger, 0) === 1;
  // The comment wins: the code table is a guess about somebody else's enum, and
  // the sheet states the answer in words two characters to the right.
  const drive = driveFromComment(comments.DriveSystem) || DRIVE_BY_CODE[num(fields.DriveSystem, 0)] || "RWD";
  const gears = GEARS_BY_CODE[num(fields.MissionNumber, 2)] || 6;
  const spec = DRIVE[drive];

  const power = hp / REFERENCE_HP;
  return {
    drive,
    gears,
    turbo,
    top: round(clamp(83 * Math.pow(power, 0.28), 46, 104), 2),
    accel: round(clamp(9.4 * Math.pow(power, 0.34) * spec.accel * (1 + (gears - 6) * 0.012), 5.2, 14.5), 2),
    // Wider rubber is grip; a heavier drivetrain argument is grip. The tyre term
    // is deliberately small: 100 mm of section width is worth ~0.1, which is a
    // tune, not a different car.
    grip: round(clamp(spec.grip + (tire - 225) / 1000, 0.55, 0.95), 3),
    spool: round(turbo
      ? clamp(0.5 + (displacement - 1600) / 6000, 0.45, 0.86)
      : clamp(0.66 + (displacement - 1600) / 9000, 0.6, 0.82), 3),
    drift: round(clamp(spec.drift * (1 + (hp - REFERENCE_HP) / 2200), 0.6, 1.6), 3),
  };
}

/**
 * One sheet, as a roster row: the facts it states and the profile derived from
 * them. A sheet with no horsepower is rejected rather than given a default —
 * a car with invented power is worse than a car that is missing.
 *
 * @param {unknown} text
 * @param {{ file?: string }} [meta]
 */
export function carFromSpecification(text, meta = {}) {
  const parsed = parseSpecificationText(text);
  if (!parsed.ok) return { ok: false, error: parsed.error, file: meta.file || "" };
  const { fields } = parsed;
  const hp = num(fields.Horsepower1st, null);
  if (!Number.isFinite(hp)) {
    return { ok: false, error: "no Horsepower1st", file: meta.file || "" };
  }
  const modelId = str(fields.ModelIDName, "").replace(/^s_/, "");
  const notes = [];
  if (!modelId) notes.push("no model id");
  if (typeof fields.ExistSupercharger !== "number") notes.push("no induction field");
  if (typeof fields.PureTireWidthFront !== "number") notes.push("no tyre width");
  const profile = profileFromFields(fields, parsed.comments);
  const driveBy = driveFromComment(parsed.comments.DriveSystem) ? "comment" : "code";
  return {
    ok: true,
    file: meta.file || "",
    car: {
      driveBy,
      id: modelId || `spec-${round(hp, 0)}`,
      name: str(fields.CarNameFor2Dtest) || modelId,
      maker: str(fields.CarMakerName),
      model: str(fields.Keisiki),
      hp: round(hp, 0),
      cc: Math.round(num(Number.parseInt(str(fields.EngineDisplacement, "2000"), 10), 2000)),
      tire: num(fields.PureTireWidthFront, 215),
      ...profile,
      notes,
    },
  };
}

/**
 * A whole folder of sheets, in a stable order. Unparseable sheets are counted
 * and reported, never silently dropped: a roster that quietly lost a car is a
 * roster nobody can trust.
 *
 * @param {Array<{ text: string, file?: string }>} sheets
 */
export function rosterFromSpecifications(sheets = []) {
  const roster = [];
  const errors = [];
  for (const sheet of Array.isArray(sheets) ? sheets : []) {
    const result = carFromSpecification(sheet?.text, { file: sheet?.file });
    if (result.ok) roster.push(result.car);
    else errors.push({ file: result.file, error: result.error });
  }
  roster.sort((a, b) => a.id.localeCompare(b.id));
  return { roster, errors };
}

/** Counts for a review: how many cars, how the drivetrains and gears spread. */
export function rosterSummary(roster = []) {
  const byDrive = {};
  let turbo = 0;
  for (const car of roster) {
    byDrive[car.drive] = (byDrive[car.drive] || 0) + 1;
    if (car.turbo) turbo += 1;
  }
  return { cars: roster.length, byDrive, turbo, na: roster.length - turbo };
}
