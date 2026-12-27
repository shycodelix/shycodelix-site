#!/usr/bin/env node
/* R-199: absorbed Freebuff limit nudge applied to the site's free-model health. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { resolveFreebuffLimitNudge } from "../vendor/freebuff/common/src/util/freebuff-limit-nudge.ts";
import { freeLaneNudge } from "../lib/llm/limit-nudge.js";
import { healthSnapshot } from "../lib/llm/router.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(ROOT, path), "utf8");

test("vendored Freebuff helper is whole, pinned and Apache-2.0 licensed", () => {
  const licence = readFileSync(join(ROOT, "vendor/freebuff/LICENSE"));
  const sha = createHash("sha256").update(licence).digest("hex");
  assert.equal(sha, "9c4dbb2a50bff1fa68a3f9ce758c374c5e47d57aea2b08013de2f2a3caea7469");
  const provenance = read("vendor/freebuff/AVANTE-PROVENANCE.md");
  assert.match(provenance, /CodebuffAI\/freebuff/);
  assert.match(provenance, /503f89ba972e323f738608ec6e0d9be67bb01032/);
  assert.match(provenance, /Apache-2\.0/);
});

test("vendor verdict: near at 80 percent, wall at the limit, null when clear", () => {
  assert.deepEqual(resolveFreebuffLimitNudge({ rateLimits: { a: { recentCount: 7, limit: 10, poolLabel: "Free" } } }), null);
  assert.deepEqual(resolveFreebuffLimitNudge({ rateLimits: { a: { recentCount: 8, limit: 10, poolLabel: "Free" } } }), { kind: "near", label: "free sessions", used: 8, limit: 10 });
  assert.deepEqual(resolveFreebuffLimitNudge({ rateLimits: { a: { recentCount: 10, limit: 10, poolLabel: "Free" } } }), { kind: "wall", label: "your free sessions" });
});

test("free-lane adapter counts cooling free lanes and ignores paid lanes", () => {
  const lanes = [
    { id: "a", paid: false, retryInMs: 60000 },
    { id: "b", paid: false, retryInMs: 60000 },
    { id: "c", paid: false, retryInMs: 60000 },
    { id: "d", paid: false, retryInMs: 60000 },
    { id: "e", paid: false, retryInMs: 0 },
    { id: "paid", paid: true, retryInMs: 60000 },
  ];
  const nudge = freeLaneNudge(lanes);
  assert.equal(nudge.kind, "near");
  assert.equal(nudge.used, 4);
  assert.equal(nudge.limit, 5);
  assert.equal(freeLaneNudge(lanes.map((lane) => ({ ...lane, retryInMs: lane.paid ? 0 : 90000 }))).kind, "wall");
  assert.equal(freeLaneNudge([{ id: "paid", paid: true, retryInMs: 90000 }]), null);
  assert.equal(freeLaneNudge([]), null);
});

test("health snapshot exposes the nudge next to the existing provider states", () => {
  const snapshot = healthSnapshot({}, undefined, 0);
  assert.ok("nudge" in snapshot);
  assert.ok(Array.isArray(snapshot.providers));
  assert.equal(snapshot.nudge, null, "no key means no lane, so no quota nudge");
});
