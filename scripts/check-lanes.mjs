#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check-lanes — ask the provider which free models actually answer.

   The pool in `lib/llm/router.js` names only ids that passed this check. A model
   id is not a fact that stays true: OpenRouter retires `:free` slugs without
   notice, and four of them answered 404 on the live site. So this script asks
   the provider's own catalogue for the free ids, sends each one the same tiny
   prompt, and prints a table. `--strict` fails when an id in the source no
   longer answers, which is the check that keeps the pool honest.

   Needs `OPENROUTER_API_KEY` in the environment. It never prints the key.
   --------------------------------------------------------------------------- */

import { PROVIDERS_FOR_CHECK } from "./lanes-source.mjs";

const KEY = process.env.OPENROUTER_API_KEY || "";
const DEADLINE_MS = 8000;
const PROMPT = [{ role: "user", content: "say pong and name your model" }];

if (!KEY) {
  console.error("check-lanes — OPENROUTER_API_KEY is not set; nothing was asked, so nothing is proven");
  process.exit(2);
}

const headers = { authorization: `Bearer ${KEY}`, "content-type": "application/json" };

async function catalogue() {
  const res = await fetch("https://openrouter.ai/api/v1/models", { headers });
  if (!res.ok) throw new Error(`catalogue ${res.status}`);
  const body = await res.json();
  return (body.data || []).filter((model) => {
    const price = model?.pricing?.prompt;
    return price !== undefined && Number(price) === 0;
  }).map((model) => model.id);
}

async function ask(model) {
  const started = Date.now();
  const clock = new AbortController();
  const timer = setTimeout(() => clock.abort(), DEADLINE_MS);
  try {
    const res = await Promise.race([
      fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers,
        signal: clock.signal,
        body: JSON.stringify({ model, max_tokens: 40, messages: PROMPT }),
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("deadline")), DEADLINE_MS)),
    ]);
    const ms = Date.now() - started;
    const text = await res.text();
    let reported = "";
    let reply = "";
    try {
      const body = JSON.parse(text);
      reported = body?.model || "";
      reply = body?.choices?.[0]?.message?.content || "";
    } catch {}
    return { model, status: res.status, ms, reported, reply: String(reply).trim().slice(0, 60) };
  } catch (error) {
    return { model, status: 0, ms: Date.now() - started, reported: "", reply: "", detail: error.message };
  } finally {
    clearTimeout(timer);
  }
}

const free = await catalogue();
console.log(`openrouter: ${free.length} free ids in the catalogue`);
const rows = [];
for (const model of free) {
  const row = await ask(model);
  rows.push(row);
  console.log(`${row.status}\t${row.ms}ms\t${row.model}\t${row.reported ? `reports ${row.reported}` : row.detail || ""}`);
}

const working = rows.filter((row) => row.status === 200 && row.reply).map((row) => row.model);
console.log(`\nworking free ids (${working.length}):`);
for (const id of working) console.log(`  ${id}`);

const strict = process.argv.includes("--strict");
if (strict) {
  const missing = PROVIDERS_FOR_CHECK.filter((id) => !working.includes(id));
  if (missing.length) {
    console.error(`check-lanes — these ids are in the pool but did not answer: ${missing.join(", ")}`);
    process.exit(1);
  }
}
