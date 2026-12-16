/* ---------------------------------------------------------------------------
   Avante Engine — the anti-slop rules a machine can check.

   The useful half of a design skill is the list of tells, not the prose around
   it. Hallmark (MIT, Together AI) sorts its checks into a floor that never
   ships, reflexes a model falls into, and finish detail that never blocks; the
   unslop skill (CC-BY-4.0, Damir Sokolovsky) names the same class of slop from
   the other end. Neither is copied here — no source file from either project is
   included. This module is the rule set expressed as patterns over our own
   source, with the tier that decides whether it fails a build.

   Only tells that a regex can prove are here. "An eyebrow above every heading"
   is a real tell and not a detectable one without parsing the rendered page, so
   it lives in the audit checklist rather than pretending to be a gate.
   --------------------------------------------------------------------------- */

/** Floor fails the build. Reflex and finish are reported, never blocking. */
export const TIERS = Object.freeze({ FLOOR: "floor", REFLEX: "reflex", FINISH: "finish" });

/**
 * The rules. `pattern` must be global so a scan can find every occurrence;
 * `scanSource` rebuilds it per call so a shared `lastIndex` cannot skip a file.
 */
export const CRAFT_RULES = Object.freeze([
  Object.freeze({
    id: "placeholder-copy",
    tier: TIERS.FLOOR,
    pattern: /\b(lorem ipsum|dolor sit amet|TODO|FIXME|your text here|coming soon)\b/gi,
    why: "placeholder copy or an unfinished note is shipped text",
  }),
  Object.freeze({
    id: "gradient-text",
    tier: TIERS.FLOOR,
    pattern: /background-clip\s*:\s*text/gi,
    why: "a gradient headline is the loudest generic-UI tell",
  }),
  Object.freeze({
    id: "slop-accent",
    tier: TIERS.FLOOR,
    pattern: /#(?:8b5cf6|a855f7|7c3aed|6366f1)\b|\b(?:from|to|via)-(?:purple|violet|indigo)-\d{3}\b/gi,
    why: "the default violet-on-dark accent reads as generated, not chosen",
  }),
  Object.freeze({
    id: "zero-offset-glow",
    tier: TIERS.REFLEX,
    pattern: /(?:text|box)-shadow\s*:\s*0(?:px)?\s+0(?:px)?\s+[1-9]\d*(?:px)?/gi,
    why: "a halo with no offset is a glow, and a glow is decoration standing in for hierarchy",
  }),
  Object.freeze({
    id: "tracked-caps",
    tier: TIERS.FINISH,
    pattern: /text-transform\s*:\s*uppercase[^}]{0,120}?letter-spacing\s*:\s*0?\.(?:0[7-9]|[1-9])\d*em/gi,
    why: "tracked capitals on every label is a template reflex; a few are a system",
  }),
]);

const RULE_BY_ID = new Map(CRAFT_RULES.map((rule) => [rule.id, rule]));

/**
 * Every finding in one source string.
 *
 * @param {string} source
 * @param {string} [path] used only to label the finding
 * @returns {{ rule: string, tier: string, why: string, path: string, line: number, evidence: string }[]}
 */
export function scanSource(source, path = "") {
  const text = String(source || "");
  const findings = [];
  for (const rule of CRAFT_RULES) {
    const pattern = new RegExp(rule.pattern.source, rule.pattern.flags);
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const line = text.slice(0, match.index).split("\n").length;
      findings.push({
        rule: rule.id,
        tier: rule.tier,
        why: rule.why,
        path,
        line,
        evidence: match[0].trim().slice(0, 80),
      });
      if (match[0].length === 0) pattern.lastIndex += 1;
    }
  }
  return findings;
}

/**
 * The report for a set of `{ path, source }` files. `pass` is the only field a
 * build acts on: a floor finding fails, a reflex or finish finding does not.
 */
export function craftReport(sources = []) {
  const findings = [];
  for (const file of sources) findings.push(...scanSource(file.source, file.path));
  const count = (tier) => findings.filter((finding) => finding.tier === tier).length;
  return {
    findings,
    floor: count(TIERS.FLOOR),
    reflex: count(TIERS.REFLEX),
    finish: count(TIERS.FINISH),
    pass: count(TIERS.FLOOR) === 0,
  };
}

/** The rule a finding names, for a report that wants its reason. */
export function ruleOf(id) {
  return RULE_BY_ID.get(id) || null;
}
