/* Clip pipeline numbers for the Desktop OS (R-137 pipeline panel, ported to
   shycodelix-site in R-140). Pure: same rules as the Avante SDK panel — first
   cut is the end of the refine step, or the first rendered export only when the
   run has no refine step; render time per output minute is
   renderMs / (outputSeconds / 60); unknown output length stays unknown and
   never becomes zero. No model, no network, no invented number. */

export const PIPELINE_TITLE = "Clip pipeline";

/* One measured example from the Avante pipeline check (fake clock: start 1000,
   refine ends 6000, export 4000 ms over 30 s output). The card labels it as an
   example; no render runs in this browser. */
export const PIPELINE_RUNS = Object.freeze([
  Object.freeze({
    id: "vid-1",
    kind: "edit",
    status: "done",
    metrics: Object.freeze({
      firstCutMs: 5000,
      firstCutKind: "cut",
      renderMs: 4000,
      outputSeconds: 30,
      renderMsPerMinute: 8000,
    }),
  }),
]);

export const PIPELINE_NOTE =
  "Example measurement from the Avante pipeline check; no render ran in this browser.";

function clean(value, cap = 120) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, cap);
}

export function formatTimingMs(ms) {
  const value = Number(ms);
  if (!Number.isFinite(value) || value < 0) return "unknown";
  if (value < 1000) return `${Math.round(value)} ms`;
  return `${(value / 1000).toFixed(2)} s`;
}

export function videoMetricsLine(job) {
  if (!job || !job.metrics) return "";
  const m = job.metrics;
  const status = String(job.status || "");
  const pending = status === "queued" || status === "running";
  const firstCut =
    Number.isFinite(m.firstCutMs) && m.firstCutMs >= 0
      ? `${formatTimingMs(m.firstCutMs)} (${m.firstCutKind === "rendered" ? "rendered cut" : "cut decision"})`
      : pending
        ? "pending"
        : "unknown";
  const render =
    Number.isFinite(m.renderMsPerMinute) && m.renderMsPerMinute >= 0
      ? `${formatTimingMs(m.renderMsPerMinute)} per output minute`
      : pending
        ? "pending"
        : "unknown (output length unknown)";
  return `first cut: ${firstCut} · render: ${render}`;
}

export function pipelinePanel(jobs = []) {
  const rows = (Array.isArray(jobs) ? jobs : [])
    .filter((job) => job && typeof job === "object")
    .map((job, index) => {
      const m = job.metrics && typeof job.metrics === "object" ? job.metrics : {};
      const metric = (value) => (value !== null && value !== undefined && Number.isFinite(Number(value)) ? Number(value) : null);
      const id = clean(job.id || `run-${index + 1}`, 80);
      const kind = clean(job.kind || "clip", 40);
      const status = clean(job.status || "unknown", 20);
      return {
        id,
        kind,
        status,
        firstCutMs: metric(m.firstCutMs),
        renderMsPerMinute: metric(m.renderMsPerMinute),
        outputSeconds: metric(m.outputSeconds),
        line: videoMetricsLine(job) || "no timings yet",
      };
    });
  const latest = rows.length ? rows[rows.length - 1] : null;
  return {
    title: PIPELINE_TITLE,
    rows,
    latest,
    line: latest ? `${latest.id} · ${latest.line}` : "no clip runs yet",
  };
}
