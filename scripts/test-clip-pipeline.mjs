/**
 * The Desktop OS clip pipeline numbers panel (R-137 panel, R-140 site pass).
 *
 * Invariants:
 *  - first cut time and render time per output minute are shown with no made-up
 *    number: unknown output length stays "unknown (output length unknown)";
 *  - the panel line and rows carry the real formatted values for every run;
 *  - no jobs gives "no clip runs yet", never a zero row;
 *  - CLIPFARM.EXE mounts the panel and the desktop gate still knows the app.
 *
 * Usage: node --test scripts/test-clip-pipeline.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import {
  PIPELINE_NOTE,
  PIPELINE_RUNS,
  formatTimingMs,
  pipelinePanel,
  videoMetricsLine,
} from "../lib/desktop/clip-pipeline.js";
import { APPS } from "../lib/desktop/apps.js";

const ROOT = resolve(import.meta.dirname, "..");

test("the example run shows first cut time and render time per output minute", () => {
  const panel = pipelinePanel(PIPELINE_RUNS);
  assert.equal(panel.title, "Clip pipeline");
  assert.equal(panel.rows.length, 1);
  assert.match(panel.rows[0].line, /first cut: 5\.00 s \(cut decision\)/);
  assert.match(panel.rows[0].line, /render: 8\.00 s per output minute/);
  assert.match(panel.line, /^vid-1 · first cut: 5\.00 s/);
  assert.equal(panel.rows[0].firstCutMs, 5000);
  assert.equal(panel.rows[0].renderMsPerMinute, 8000);
  assert.match(PIPELINE_NOTE, /Example measurement/);
});

test("an unknown output length stays unknown and never becomes zero", () => {
  const unknown = {
    id: "vid-2",
    kind: "clip",
    status: "done",
    metrics: { firstCutMs: 1200, firstCutKind: "rendered", renderMs: 300, outputSeconds: null, renderMsPerMinute: null },
  };
  const line = videoMetricsLine(unknown);
  assert.match(line, /first cut: 1\.20 s \(rendered cut\)/);
  assert.match(line, /render: unknown \(output length unknown\)/);
  assert.doesNotMatch(line, /render: 0/);
  const panel = pipelinePanel([unknown]);
  assert.equal(panel.rows[0].renderMsPerMinute, null);
  assert.match(panel.line, /unknown \(output length unknown\)/);
});

test("property: every run formats finite numbers and never invents an unknown one", () => {
  let state = 140;
  const rng = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  for (let round = 0; round < 30; round += 1) {
    const hasFirst = rng() > 0.15;
    const hasOutput = rng() > 0.25;
    const firstCutMs = hasFirst ? Math.floor(rng() * 12000) : null;
    const outputSeconds = hasOutput ? Math.max(1, Math.floor(rng() * 180)) : null;
    const renderMs = Math.floor(rng() * 9000);
    const renderMsPerMinute = outputSeconds ? renderMs / (outputSeconds / 60) : null;
    const job = {
      id: `run-${round}`,
      kind: round % 2 ? "clip" : "edit",
      status: "done",
      metrics: {
        firstCutMs,
        firstCutKind: hasFirst ? (round % 3 ? "cut" : "rendered") : "",
        renderMs,
        outputSeconds,
        renderMsPerMinute,
      },
    };
    const line = videoMetricsLine(job);
    assert.equal(Number.isFinite(Number.NaN), false);
    assert.doesNotMatch(line, /NaN|Infinity/);
    if (hasFirst) assert.ok(line.includes(formatTimingMs(firstCutMs)), `round ${round}: first cut shown`);
    else assert.match(line, /first cut: unknown/);
    if (outputSeconds) {
      assert.ok(line.includes(`${formatTimingMs(renderMsPerMinute)} per output minute`), `round ${round}: render per minute shown`);
    } else {
      assert.match(line, /render: unknown \(output length unknown\)/);
      assert.doesNotMatch(line, /render: 0/);
    }
    const panel = pipelinePanel([job]);
    assert.equal(panel.rows[0].firstCutMs, hasFirst ? firstCutMs : null);
    assert.equal(panel.rows[0].renderMsPerMinute, outputSeconds ? renderMsPerMinute : null);
    assert.equal(panel.rows[0].line, line);
  }
});

test("the Desktop OS CLIPFARM.EXE mounts the panel and the app stays in the registry", () => {
  assert.ok(APPS.some((app) => app.id === "clipfarm"), "clipfarm app is in the registry");
  const panel = pipelinePanel([]);
  assert.equal(panel.line, "no clip runs yet");
  assert.equal(panel.rows.length, 0);
  const body = readFileSync(resolve(ROOT, "components/desktop/Clipfarm.js"), "utf8");
  assert.match(body, /pipelinePanel\(PIPELINE_RUNS\)/);
  assert.match(body, /className="cfarm-pipeline"/);
  assert.match(body, /Clip pipeline/);
  assert.match(body, /PIPELINE_NOTE/);
  const css = readFileSync(resolve(ROOT, "app/desktop.css"), "utf8");
  assert.match(css, /\.cfarm-pipeline\b/);
});
