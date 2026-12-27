/* ---------------------------------------------------------------------------
   The /improve scan, the dispatch verdict, and one lane per reply.

   A serverless webhook holds no checkout, so "scan the named tree" means read
   what the tree publishes: the ledger's first open row and the repository's
   last failing workflow run. That is enough to name a real defect, and it is
   never a question back to the reader: if the scan finds nothing, the answer
   says so and names the check to add first.
   --------------------------------------------------------------------------- */

/**
 * The instruction /improve sends to the model. The scan's findings are the
 * symptom; the model never asks for one the scan can find.
 */
export function defectPrompt(target, scan = {}) {
  const name = String(target || "").trim() || "the engine";
  const repo = scan.repo || "shycodelix/avante";
  const facts = [];
  if (scan.openRow) facts.push(`The first open ledger row: ${scan.openRow}`);
  if (scan.failingRun) facts.push(`The last failing run: ${scan.failingRun.name} (${scan.failingRun.url}) at ${scan.failingRun.at}`);
  const head = `Improve ${name} (${repo}).`;
  if (!facts.length) {
    return `${head} The scan found no red gate and no open ledger row. Answer with the one check you would add first, and why. Do not ask for a symptom.`;
  }
  return [
    head,
    ...facts,
    "Build the smallest change that kills the defect the scan names, then the VerifyBeforeClose gate it must pass.",
    "Do not ask for a symptom: the scan is the symptom. If the change cannot be made from here, say exactly which check is red and why.",
  ].join("\n");
}

/**
 * What a dispatch really did.
 *
 * A run that is `skipped`, or that has no jobs, did not run. Its link is not a
 * report, so it is not printed. `run` is a GitHub run object, `jobs` its job list.
 */
export function runVerdict(run, jobs = []) {
  if (!run) {
    return { ran: false, link: null, line: "the dispatch was accepted, but no run appeared within 10 s" };
  }
  const list = Array.isArray(jobs) ? jobs : [];
  if (run.conclusion === "skipped" || (run.status === "completed" && list.length === 0)) {
    const reason = run.conclusion_reason || (list.length === 0 ? "no job ran" : "the workflow was skipped");
    return { ran: false, link: null, line: `the worker skipped the run: ${reason}` };
  }
  if (list.length === 0) {
    return { ran: false, link: null, line: "the run has no job evidence yet" };
  }
  if (run.status === "completed" && run.conclusion && run.conclusion !== "success") {
    return { ran: true, link: run.html_url, line: `the run finished "${run.conclusion}" — its log is the report` };
  }
  return { ran: true, link: run.html_url, line: run.status === "completed" ? "the run finished" : `the run is running (${run.status})` };
}

/** The one line a dispatch adds to a reply. No link unless a job ran. */
export function dispatchLine(repo, verdict, receipt = null) {
  const suffix = receipt?.id ? ` [receipt ${receipt.id} ${receipt.status || "queued"}]` : "";
  return verdict.link
    ? `Buffy session in ${repo}: ${verdict.line}. ${verdict.link}${suffix}`
    : `Buffy session in ${repo}: ${verdict.line}.${suffix}`;
}

const LANE_LINE = /^\s*(?:model|lane|resolved model)\s*:\s*\S.*$/gim;

/**
 * One lane per reply: every model line the body or the composer added is
 * removed, then the resolved model is written once. A second lane in the text
 * is how a reader learns to distrust the first.
 */
export function singleLane(reply, model) {
  const text = String(reply || "").replace(LANE_LINE, "").replace(/\n{3,}/g, "\n\n").trimEnd();
  const name = String(model || "").trim();
  return name ? `${text}\n\nmodel: ${name}` : text;
}
