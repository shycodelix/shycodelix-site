/* ---------------------------------------------------------------------------
   Ranks, records and the one honest thing a leaderboard needs: it never trusts
   what it reads back. Every value here is clamped into its own range on the way
   in and on the way out, so a corrupted key costs a rank rather than a crash.
   --------------------------------------------------------------------------- */

export const TIERS = [
  [0, "Iron"],
  [600, "Bronze"],
  [900, "Silver"],
  [1200, "Gold"],
  [1500, "Platinum"],
  [1800, "Diamond"],
  [2100, "Ascendant"],
  [2400, "Avante"],
];

const GAMES = {
  arena: { key: "shycodelix.avante.arena", mmr: 1000 },
  clash: { key: "shycodelix.avante.clash", mmr: 1000 },
};

function clampNumber(value, lo, hi, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(hi, Math.max(lo, Math.round(number)));
}

export function rankOf(mmr) {
  let tier = TIERS[0][1];
  let next = null;
  for (let index = 0; index < TIERS.length; index += 1) {
    if (mmr >= TIERS[index][0]) {
      tier = TIERS[index][1];
      next = TIERS[index + 1] || null;
    }
  }
  return { tier, next: next ? next[1] : null, nextAt: next ? next[0] : null };
}

/** The stored record for one game, sanitised. */
export function readRecord(game) {
  const spec = GAMES[game];
  if (!spec) return null;
  const base = {
    mmr: spec.mmr,
    best: 0,
    played: 0,
    wins: 0,
    accuracy: 0,
    headshots: 0,
    reaction: 0,
    streak: 0,
  };
  try {
    const raw = JSON.parse(localStorage.getItem(spec.key) || "null");
    if (!raw || typeof raw !== "object") return base;
    return {
      mmr: clampNumber(raw.mmr, 0, 4000, base.mmr),
      best: clampNumber(raw.best, 0, 100000, 0),
      played: clampNumber(raw.played, 0, 100000, 0),
      wins: clampNumber(raw.wins, 0, 100000, 0),
      accuracy: clampNumber(raw.accuracy, 0, 100, 0),
      headshots: clampNumber(raw.headshots, 0, 100, 0),
      reaction: clampNumber(raw.reaction, 0, 5000, 0),
      streak: clampNumber(raw.streak, 0, 1000, 0),
    };
  } catch {
    return base;
  }
}

export function writeRecord(game, record) {
  const spec = GAMES[game];
  if (!spec) return;
  try {
    localStorage.setItem(spec.key, JSON.stringify(record));
  } catch {}
}

/**
 * Apply one result. MMR moves on a duel's outcome, not on how long someone
 * played: a win is worth more against a higher-rated opponent, and a loss costs
 * less against one. `k` is fixed because a browser has no pool to calibrate on.
 */
export function applyResult(record, { won, score, accuracy, headshots, reaction, opponent = null }) {
  const k = 32;
  const expected = opponent === null ? 0.5 : 1 / (1 + 10 ** ((opponent - record.mmr) / 400));
  const actual = won ? 1 : 0;
  const mmr = clampNumber(record.mmr + k * (actual - expected), 0, 4000, record.mmr);
  const next = {
    mmr,
    best: Math.max(record.best, clampNumber(score, 0, 100000, 0)),
    played: record.played + 1,
    wins: record.wins + (won ? 1 : 0),
    accuracy: accuracy === undefined ? record.accuracy : clampNumber(accuracy, 0, 100, record.accuracy),
    headshots: headshots === undefined ? record.headshots : clampNumber(headshots, 0, 100, record.headshots),
    reaction: reaction ? clampNumber(reaction, 0, 5000, record.reaction) : record.reaction,
    streak: won ? Math.min(999, record.streak + 1) : 0,
  };
  return next;
}
