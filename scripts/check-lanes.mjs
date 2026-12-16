#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check-lanes — ask the provider which models actually answer.

   The pool in `lib/llm/router.js` names only ids that passed this check. A model
   id is not a fact that stays true: OpenRouter retires `:free` slugs without
   notice, and four of them answered 404 on the live site. So this script asks
   the provider's own catalogue for the free ids, asks each pool id as well, and
   prints a table. `--strict` fails when an id in the pool no longer answers,
   which is the check that keeps the pool honest.

   The pool ids are asked directly because not every lane is priced at zero:
   ad-funded ids answer for free and are still not in the free catalogue.

   Needs `OPENROUTER_API_KEY` in the environment. It never prints the key.
   --------------------------------------------------------------------------- */

import { PROVIDERS_FOR_CHECK } from "./lanes-source.mjs";

const KEY = process.env.OPENROUTER_API_KEY || "";
const DEADLINE_MS = 12000;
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
  return (body.data || [])
    .filter((model) => {
      const price = model?.pricing?.prompt;
      return price !== undefined && Number(price) === 0;
    })
    .map((model) => model.id);
}

/** One ask. A model can send an empty body on a short prompt, so an empty 200 is asked once more before it counts as a failure. */
async function ask(model, attempts = 2) {
  let last = null;
  for (let i = 0; i < attempts; i += 1) {
    last = await askOnce(model);
    if (last.status === 200 && last.reply) return last;
    if (last.status !== 200) return last;
  }
  return last;
}

async function askOnce(model) {
  const started = Date.now();
  const clock = new AbortController();
  const timer = setTimeout(() => clock.abort(), DEADLINE_MS);
  try {
    const res = await Promise.race([
      fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers,
        signal: clock.signal,
        // 300, not 64: a reasoner spends its budget on reasoning and then sends no
        // text at all, which would read as a dead lane.
        body: JSON.stringify({ model, max_tokens: 300, messages: PROMPT }),
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("deadline")), DEADLINE_MS)),
    ]);
    const ms = Date.now() - started;
    const text = await res.text();
    let reported = "";
    let reply = "";
    let finish = "";
    try {
      const body = JSON.parse(text);
      reported = body?.model || "";
      const message = body?.choices?.[0]?.message || {};
      // A reasoning model may put its words in `reasoning_content`; either one is
      // an answer from a live lane.
      reply = message.content || message.reasoning_content || "";
      finish = body?.choices?.[0]?.finish_reason || "";
    } catch {}
    return { model, status: res.status, ms, reported, finish, reply: String(reply).trim().slice(0, 60) };
  } catch (error) {
    return { model, status: 0, ms: Date.now() - started, reported: "", finish: "", reply: "", detail: error.message };
  } finally {
    clearTimeout(timer);
  }
}

const free = await catalogue();
const ids = [...new Set([...free, ...PROVIDERS_FOR_CHECK])];
console.log(`openrouter: ${free.length} free ids in the catalogue, ${PROVIDERS_FOR_CHECK.length} in the pool, ${ids.length} asked`);

const rows = [];
for (const model of ids) {
  const row = await ask(model);
  rows.push(row);
  const where = PROVIDERS_FOR_CHECK.includes(model) ? "pool" : "free";
  console.log(
    `${row.status}\t${row.ms}ms\t${where}\t${row.model}\t${
      row.reported ? `reports ${row.reported}` : row.detail || ""
    }${row.status === 200 && !row.reply ? "\t(200 with no text)" : ""}`,
  );
}

// 200 is the bar, and 429 is not a dead lane: a free model that says "too many
// requests" is alive and will answer again. Everything else — a 404, a 401, a
// 400, a 5xx, no answer at all — is a lane that has stopped, and that is what
// this check fails on.
const alive = rows
  .filter((row) => row.status === 200 || row.status === 429)
  .map((row) => row.model);
console.log(`\nids that are alive (${alive.length}):`);
for (const lane of rows.filter((row) => alive.includes(row.model))) {
  const note = lane.status === 429 ? "  (rate-limited, not dead)" : lane.reply ? "" : "  (no text this run)";
  console.log(`  ${lane.model}${note}`);
}

const strict = process.argv.includes("--strict");
if (strict) {
  // 200 or 429 is the bar, not 200-with-text. A 404, a 400, a 5xx or no answer
  // is a lane that has stopped; that is the failure this step exists for.
  const missing = PROVIDERS_FOR_CHECK.filter((id) => !alive.includes(id));
  if (missing.length) {
    console.error(`check-lanes — these ids are in the pool but did not answer: ${missing.join(", ")}`);
    process.exit(1);
  }
  console.log(`check-lanes — every pool id answered (${PROVIDERS_FOR_CHECK.length}/${PROVIDERS_FOR_CHECK.length})`);
}
