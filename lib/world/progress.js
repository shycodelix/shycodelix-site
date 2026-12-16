/* ---------------------------------------------------------------------------
   Local high scores and progress (Phase 3, feature 7).

   A small leaderboard kept on the machine: the top ten scores, each a cleaned
   name and a number, always sorted high to low. A score qualifies when the board
   is not full or it beats the lowest entry; adding returns the rank so the UI can
   prompt for a name. The board serialises to a versioned blob and round-trips.
   (Whole-world save is subsystem 6; this is the scores beside it.)

   Invariants proved in scripts/test-world-progress.mjs:
     1. the board is always sorted high → low and never longer than the cap;
     2. a score qualifies iff the board is not full or it beats the lowest; one
        too low on a full board is rejected and changes nothing;
     3. names are cleaned — trimmed, capped in length, upper-cased, never empty;
     4. the board round-trips through save/load; a bad version is refused;
     5. add is deterministic and never mutates its input.
   --------------------------------------------------------------------------- */

export const MAX_SCORES = 10;
export const NAME_MAX = 12;
export const SAVE_VERSION = 1;

/** Clean a player name: trim, strip control chars, cap length, upper-case, fallback. */
export function cleanName(name) {
  const base = String(name ?? "")
    .replace(/[\u0000-\u001f]/g, "")
    .trim()
    .slice(0, NAME_MAX)
    .toUpperCase();
  return base || "AAA";
}

/** A fresh, empty board. */
export function createBoard() {
  return { scores: [] };
}

/** Would `score` make the board? */
export function qualifies(board, score) {
  if (!Number.isFinite(score)) return false;
  if (board.scores.length < MAX_SCORES) return true;
  return score > board.scores[board.scores.length - 1].score;
}

/**
 * Add a score. Returns `{ board, rank }` — rank is the 1-based place, or null if
 * it did not qualify (then the board is unchanged). Input untouched.
 */
export function addScore(board, name, score) {
  if (!qualifies(board, score)) return { board, rank: null };
  const entry = { name: cleanName(name), score };
  const next = [...board.scores, entry].sort((a, b) => b.score - a.score).slice(0, MAX_SCORES);
  const rank = next.indexOf(entry) + 1;
  return { board: { scores: next }, rank: rank || null };
}

/** The best score, or 0 on an empty board. */
export function topScore(board) {
  return board.scores.length ? board.scores[0].score : 0;
}

/** Serialise the board. */
export function saveBoard(board) {
  return JSON.stringify({ v: SAVE_VERSION, scores: board.scores });
}

/** Load a board blob, refusing a bad version. */
export function loadBoard(blob) {
  const data = typeof blob === "string" ? JSON.parse(blob) : blob;
  if (!data || data.v !== SAVE_VERSION || !Array.isArray(data.scores)) throw new Error(`high scores: not a v${SAVE_VERSION} blob`);
  const scores = data.scores
    .filter((s) => s && Number.isFinite(s.score))
    .map((s) => ({ name: cleanName(s.name), score: s.score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_SCORES);
  return { scores };
}
