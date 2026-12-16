#!/usr/bin/env node
/* The /improve scan, the dispatch verdict and the one lane line. */

import { test } from "node:test";
import assert from "node:assert/strict";

import { defectPrompt, dispatchLine, runVerdict, singleLane } from "../lib/llm/improve.js";

test("/improve names the open row and the failing run, and forbids a symptom question", () => {
  const prompt = defectPrompt("avante engine", {
    repo: "shycodelix/avante",
    openRow: "| R-012 | graphics | `[ ]` |",
    failingRun: { name: "ci", url: "https://github.com/x/y/actions/runs/1", at: "2026-12-11T06:10:00Z" },
  });
  assert.match(prompt, /^Improve avante engine \(shycodelix\/avante\)\./);
  assert.match(prompt, /first open ledger row/);
  assert.match(prompt, /last failing run: ci/);
  assert.match(prompt, /Do not ask for a symptom/);
});

test("a clean scan still answers with a check, never a question", () => {
  const prompt = defectPrompt("engine", { repo: "shycodelix/avante" });
  assert.match(prompt, /found no red gate/);
  assert.match(prompt, /one check you would add first/);
  assert.doesNotMatch(prompt, /give me the symptom/i);
});

test("a skipped run is not a report, and has no link", () => {
  const skipped = runVerdict({ status: "completed", conclusion: "skipped", html_url: "https://x/1", conclusion_reason: "the workflow condition did not match" }, []);
  assert.equal(skipped.ran, false);
  assert.equal(skipped.link, null);
  assert.match(skipped.line, /^the worker skipped the run: /);
  assert.doesNotMatch(dispatchLine("shycodelix/avante", skipped), /https?:/);
});

test("a completed run with no jobs is a skip too", () => {
  const empty = runVerdict({ status: "completed", conclusion: null, html_url: "https://x/2" }, []);
  assert.equal(empty.ran, false);
  assert.equal(empty.link, null);
});

test("a run that really ran gets its link, once", () => {
  const running = runVerdict({ status: "in_progress", conclusion: null, html_url: "https://x/3" }, [{ name: "Write, check, land and sync one order" }]);
  assert.equal(running.ran, true);
  const line = dispatchLine("shycodelix/avante", running);
  assert.match(line, /^Buffy session in shycodelix\/avante: /);
  assert.equal((line.match(/https?:\/\//g) || []).length, 1);
});

test("no run yet says so, without a link", () => {
  const none = runVerdict(null, []);
  assert.equal(none.ran, false);
  assert.equal(none.link, null);
  assert.match(dispatchLine("shycodelix/avante", none), /no run appeared/);
});

test("one lane per reply: the body's model lines are removed, the resolved one is written once", () => {
  const body = "Use amazon/ergo-1.0 for this.\nmodel: amazon/ergo-1.0\n\nlane: z-ai/glm-5.4\n\nThe patch is small.";
  const out = singleLane(body, "z-ai/glm-5.4");
  assert.equal((out.match(/^model: /gm) || []).length, 1);
  assert.ok(out.endsWith("model: z-ai/glm-5.4"));
  assert.doesNotMatch(out, /^lane: /m);
  assert.equal((out.match(/z-ai\/glm-5\.4/g) || []).length, 1);
});
