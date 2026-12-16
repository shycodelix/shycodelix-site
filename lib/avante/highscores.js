/* R-013 #24: local high scores with a name prompt. One versioned store per
   browser, five entries per game, newest best first. A bad stored value is
   ignored field by field; a name is trimmed, uppercased and capped at 12. */

export const SCORES_KEY = "shycodelix.arcade.scores.v1";
export const MAX_SCORES = 5;
export const GAME_IDS = ["wangan", "arena", "clash"];

export function cleanName(value) {
  const name = String(value ?? "").trim().replace(/\s+/g, " ").toUpperCase().slice(0, 12).trim();
  return name || "PLAYER";
}

export function cleanScore(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

function cleanEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const score = cleanScore(raw.score);
  if (!score) return null;
  return { name: cleanName(raw.name), score, at: Number.isFinite(Number(raw.at)) ? Number(raw.at) : 0 };
}

export function readAll(storage) {
  let raw = null;
  try { raw = storage?.getItem?.(SCORES_KEY); } catch { raw = null; }
  if (!raw) return {};
  let parsed = null;
  try { parsed = JSON.parse(raw); } catch { return {}; }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
  const out = {};
  for (const id of GAME_IDS) {
    const rows = Array.isArray(parsed[id]) ? parsed[id].map(cleanEntry).filter(Boolean) : [];
    out[id] = rows.sort((a, b) => b.score - a.score || a.at - b.at).slice(0, MAX_SCORES);
  }
  return out;
}

export function readScores(game, storage) {
  return readAll(storage)[game] || [];
}

export function addScore(game, { name, score }, storage, now = Date.now()) {
  if (!GAME_IDS.includes(game)) return readScores(game, storage);
  const value = cleanScore(score);
  if (!value) return readScores(game, storage);
  const all = readAll(storage);
  const rows = [...(all[game] || []), { name: cleanName(name), score: value, at: Number.isFinite(now) ? now : 0 }]
    .sort((a, b) => b.score - a.score || a.at - b.at)
    .slice(0, MAX_SCORES);
  all[game] = rows;
  try { storage?.setItem?.(SCORES_KEY, JSON.stringify(all)); } catch { /* private mode: the board still shows in memory */ }
  return rows;
}

export function clearScores(game, storage) {
  if (!GAME_IDS.includes(game)) return;
  const all = readAll(storage);
  all[game] = [];
  try { storage?.setItem?.(SCORES_KEY, JSON.stringify(all)); } catch { /* ignore */ }
}
