/* ---------------------------------------------------------------------------
   Editorial index and case-study structure helpers adapted from R-222 / R-232
   layout patterns. Pure data helpers: no copied template text, assets or CSS.
   --------------------------------------------------------------------------- */

/** Ordered section index for the editorial home; the page maps this list. */
export const HOME_EDITORIAL_SECTIONS = Object.freeze([
  Object.freeze({ id: "intro", label: "Statement" }),
  Object.freeze({ id: "play", label: "Reels and Shorts" }),
  Object.freeze({ id: "work", label: "Featured work" }),
  Object.freeze({ id: "skills", label: "What I do" }),
  Object.freeze({ id: "clients", label: "Clients" }),
  Object.freeze({ id: "contact", label: "Contact" }),
]);

/** Number the editorial sections in module order for visible index links. */
export function editorialSections(sections = HOME_EDITORIAL_SECTIONS) {
  return sections.map((section, index) => ({
    ...section,
    position: String(index + 1).padStart(2, "0"),
    marker: `(${String(index + 1).padStart(2, "0")})`,
  }));
}

export const SERIAL_CODE = /^[A-Z]{2}\d{2}$/;

/** Keep index rows in source order and annotate each with its stable position. */
export function indexRows(rows = []) {
  return rows.map((row, index) => ({
    ...row,
    position: String(index + 1).padStart(2, "0"),
    code: row.code || "",
    hasStudy: Boolean(row.slug && row.tags?.length),
  }));
}

/** A tag sentence reads Name, Client, disciplines, Case Study without chips. */
export function indexTagSentence(row = {}) {
  const tags = Array.isArray(row.tags) ? row.tags : [];
  const parts = [row.name, row.client, ...tags, row.hasStudy === false ? "Index" : "Case Study"].filter(Boolean);
  return parts.join(" · ");
}

/** Serial codes are unique per work index; throws before a duplicate ships. */
export function assertUniqueSerialCodes(rows = []) {
  const seen = new Map();
  for (const row of rows) {
    if (!row.code) continue;
    if (!SERIAL_CODE.test(row.code)) throw new Error(`editorial-index: bad serial code ${row.code}`);
    if (seen.has(row.code)) throw new Error(`editorial-index: duplicate serial code ${row.code}`);
    seen.set(row.code, row.slug || row.name || "");
  }
  return seen.size;
}

/** Numbered case-study sections preserve order and never renumber input markers. */
export function caseStudySections(sections = []) {
  return sections.map((section, index) => ({
    ...section,
    marker: `(${String(index + 1).padStart(2, "0")})`,
  }));
}

/** Previous/next links over an index, wrapping is not implied. */
export function caseStudyNeighbors(rows = [], slug = "") {
  const index = rows.findIndex((row) => row.slug === slug);
  if (index < 0) return { previous: null, next: null };
  return {
    previous: index > 0 ? rows[index - 1].slug : null,
    next: index < rows.length - 1 ? rows[index + 1].slug : null,
  };
}
