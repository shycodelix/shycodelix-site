/* self-review-gate — a review runs before the bot says done. Findings are
   graded blocker / important / nit; a finding at a blocking grade holds the
   "done" claim back until it is cleared or downgraded. This is the other half
   of "done": a check that ran, not an intention. Ported from the Avante SDK's
   review gate. */

/** The grades a finding can carry, worst first. */
export const REVIEW_SEVERITIES = ["blocker", "important", "nit"];

const grade = (finding) => {
  const s = String(finding && finding.severity ? finding.severity : "important").toLowerCase();
  return REVIEW_SEVERITIES.includes(s) ? s : "important";
};

/**
 * Grade a list of findings and say whether a "done" claim may stand.
 * @param {Array} findings
 * @param {{blockOn?: string[]}} [opts] grades that block (default blocker + important)
 * @returns {{ok: boolean, counts: object, blocking: Array, severities: string[]}}
 */
export function reviewGate(findings = [], { blockOn = ["blocker", "important"] } = {}) {
  const list = Array.isArray(findings) ? findings : [];
  const block = new Set(blockOn);
  const counts = { blocker: 0, important: 0, nit: 0 };
  const blocking = [];
  for (const finding of list) {
    const g = grade(finding);
    counts[g] += 1;
    if (block.has(g)) blocking.push({ ...finding, severity: g });
  }
  return { ok: blocking.length === 0, counts, blocking, severities: [...block] };
}

/** The one-line verdict a surface shows. */
export function renderReview(gate) {
  const { counts } = gate;
  const tally = `${counts.blocker} blocker, ${counts.important} important, ${counts.nit} nit`;
  if (gate.ok) return `Review passed (${tally}) — done.`;
  return `Review holds the claim: ${gate.blocking.length} blocking (${tally}). Not done until cleared.`;
}

export const selfReviewGate = {
  id: "self-review-gate",
  summary: "Runs a review before the bot says done; a blocker or an important finding holds the claim back until it is cleared.",
  licence: "MIT",
  create({ blockOn = ["blocker", "important"] } = {}) {
    return {
      // Only a "done" claim is this plugin's concern; any other check passes
      // through untouched (undefined is skipped by the host).
      check({ claim = null, findings = [] } = {}) {
        if (claim !== "done") return undefined;
        const gate = reviewGate(findings, { blockOn });
        return { gate: "self-review", ok: gate.ok, counts: gate.counts, blocking: gate.blocking, line: renderReview(gate) };
      },
    };
  },
};
