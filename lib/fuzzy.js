/* ---------------------------------------------------------------------------
   One fuzzy matcher, in a plain module so it can be tested without a DOM.

   The palette is the only caller today, but a scorer is a pure function and a
   pure function should not live inside a React component: `node --test` cannot
   import JSX, and "the search sorted strangely" is not something a browser check
   catches well.

   Scoring: a subsequence match is required; consecutive characters and matches
   at word starts score higher; a prefix gets the largest bonus; no match is
   `null` rather than 0 so callers can filter without a magic value.
   --------------------------------------------------------------------------- */

const WORD_SEPARATOR = /[\s._/·-]/;

export function fuzzyScore(query, text) {
  if (!query) return 0;
  // Spaces are the visitor's, not the haystack's: "avante arena" should find
  // `AVANTE_ARENA.EXE`, and the underscore is not a character they typed.
  const needle = query.toLowerCase().replace(/\s+/g, "");
  if (!needle) return 0;
  const haystack = String(text).toLowerCase();

  let at = 0;
  let score = 0;
  let streak = 0;
  for (let index = 0; index < haystack.length && at < needle.length; index += 1) {
    if (haystack[index] !== needle[at]) {
      streak = 0;
      continue;
    }
    streak += 1;
    const wordStart = index === 0 || WORD_SEPARATOR.test(haystack[index - 1]);
    score += 1 + streak + (wordStart ? 3 : 0);
    at += 1;
  }

  if (at !== needle.length) return null;
  return score + (haystack.startsWith(needle) ? 4 : 0);
}

/** Rank entries by `label`, dropping anything that does not match. */
export function rankEntries(entries, query, key = (entry) => entry.label) {
  const scored = [];
  for (const entry of entries) {
    const score = fuzzyScore(query, key(entry));
    if (score === null) continue;
    scored.push({ entry, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.map((item) => item.entry);
}
