/**
 * The work index in one place: the disciplines it offers, which studies a
 * discipline shows, and the two numbers a row can offer before the story is
 * opened.
 *
 * All of it is pure, so the component holds only the chosen filter, the
 * address is read the same way in one place, and the behaviour has a test
 * rather than a click (`npm test`).
 */

export const ALL = "All work";

// The disciplines are read from the studies, never typed a second time: a new
// discipline is one word in one record, and the filter appears with it.
export function filterNames(studies) {
  return [ALL, ...new Set(studies.flatMap((study) => study.disciplines || []))];
}

export function visibleStudies(studies, active) {
  if (!active || active === ALL) return studies;
  return studies.filter((study) => study.disciplines?.includes(active));
}

// The address is a request, not a promise: an unknown `?discipline=` is not a
// filter, and the caller writes it out of the address so the link a visitor
// copied says what they are actually looking at.
export function disciplineFrom(search, filters) {
  const chosen = new URLSearchParams(search).get("discipline");
  return chosen && filters.includes(chosen) ? chosen : null;
}

// Reading time is counted from the copy the record already carries, at 240
// words a minute, and never below a minute: a one-line study is still a study.
export function readingMinutes(study) {
  const words = [study.standfirst, ...(study.sections || []).flatMap((section) => [section.h, ...(section.p || [])])]
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 240));
}

// The year is the one dated thing the record has, and it is already written;
// a study without it shows nothing rather than a guess.
export function yearOf(study) {
  const year = (study.meta || []).find(([label]) => label === "Year");
  return year ? year[1] : "";
}


// A search is a filter like any other, read the same way: the words are
// normalised once (case and runs of space are not what a visitor meant) and
// every word has to appear somewhere in the record, so "production ops" is
// narrower than "production" rather than a different search.
export function normalizeQuery(value) {
  return String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
}

export function searched(studies, query) {
  const q = normalizeQuery(query);
  if (!q) return studies;
  const words = q.split(" ");
  return studies.filter((study) => {
    const record = [
      study.title,
      study.kicker,
      study.standfirst,
      ...(study.disciplines || []),
      ...(study.tags || []),
      ...(study.meta || []).flat(),
    ]
      .join(" ")
      .toLowerCase();
    return words.every((word) => record.includes(word));
  });
}


// A filter says how many stories it holds before it is chosen, read from the
// same records the list shows rather than a number typed beside the label.
export function countOf(studies, filter) {
  return visibleStudies(studies, filter).length;
}

// The words a search matched, cut out of the copy so a row can say *why* it
// matched rather than only that it did. Case is kept, the match is not.
export function matchParts(text, query) {
  const words = normalizeQuery(query).split(" ").filter(Boolean);
  const copy = String(text || "");
  if (!words.length) return [{ text: copy, match: false }];
  const pattern = new RegExp(
    `(${words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`,
    "gi"
  );
  return copy
    .split(pattern)
    .filter(Boolean)
    .map((part) => ({ text: part, match: words.includes(part.toLowerCase()) }));
}
