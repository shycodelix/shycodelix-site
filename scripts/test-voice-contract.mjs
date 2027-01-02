#!/usr/bin/env node
/* R-593 consumer: hosted site copy and the vendored agent read one shared voice-tone module. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { systemFor } from "../lib/llm/prompts.js";
import { botSystemPrompt, composeReply, VOICE_RULES, PERSONALITY } from "../packages/avante-engine/src/agent.js";
import { PROSE_RULE, CASUAL_WIT, NO_COPY, BANTER_LIMITS, WORK_TONE, banterAllowed } from "../packages/avante-engine/src/voice-tone.js";

test("R-593 consumer contract: hosted copy and agent share one tone module", () => {
  assert.equal(VOICE_RULES[0], PROSE_RULE);
  assert.equal(PERSONALITY[0], CASUAL_WIT);
  assert.equal(PERSONALITY[1], NO_COPY);
  assert.equal(PERSONALITY[2], BANTER_LIMITS);
  assert.equal(PERSONALITY[3], WORK_TONE);
  const ava = systemFor("ava");
  for (const rule of [PROSE_RULE, CASUAL_WIT, NO_COPY, BANTER_LIMITS, WORK_TONE]) assert.ok(ava.includes(rule), rule.slice(0, 30));
  assert.equal((ava.match(/irreverent/gi) || []).length, 1);
  assert.equal((ava.match(/Avoid unnecessary dashes or hyphens/g) || []).length, 1);
  const desk = systemFor("freemilk");
  assert.ok(desk.includes(PROSE_RULE));
  assert.ok(desk.includes(WORK_TONE));
  assert.equal(desk.includes(CASUAL_WIT), false);
  const prompt = botSystemPrompt({});
  assert.equal((prompt.match(/irreverent/gi) || []).length, 1);
  assert.equal((prompt.match(/Banter stays out of professional emails, client or partner work/g) || []).length, 1);
  const promptsSource = readFileSync(new URL("../lib/llm/prompts.js", import.meta.url), "utf8");
  const agentSource = readFileSync(new URL("../packages/avante-engine/src/agent.js", import.meta.url), "utf8");
  assert.match(promptsSource, /from "\.\.\/\.\.\/packages\/avante-engine\/src\/voice-tone\.js"/);
  assert.doesNotMatch(promptsSource, /Stay original: quick-witted|Banter stays out of professional emails, client or partner work, code/);
  assert.match(agentSource, /import \{ VOICE_RULES, PERSONALITY, banterAllowed \} from "\.\/voice-tone\.js";/);
  assert.doesNotMatch(agentSource, /"Original voice: quick-witted|"Banter stays out of professional emails/);
});

test("R-593 consumer contract: work-critical replies never pick up banter", () => {
  const quip = "we are so back";
  for (const [prompt, body] of [
    ["fix the parser", "Fixed the parser. commit d401882c4"],
    ["review this patch", "Patch ready: tests pass."],
    ["check the billing total", "Invoice total: $42."],
    ["what's the weather?", "Patch ready for the billing code."],
  ]) {
    assert.equal(banterAllowed(`${prompt}\n${body}`), false, prompt);
    assert.equal(composeReply({ ack: "", prompt, body, quip, model: "fixture/model:free" }).includes(quip), false, prompt);
  }
  assert.equal(banterAllowed("what's the weather?"), true);
  assert.match(composeReply({ ack: "", prompt: "what's the weather?", body: "Sunny, 24 degrees.", quip }), /we are so back$/);
});
