/**
 * The four routes a static export cannot carry, written down once.
 *
 * The pages document themselves; the API does not, because it is not a page. A
 * hand-written table in the README drifts the first time a field is added, and a
 * stale example is worse than none: it is a promise the deployment keeps
 * breaking. So the contracts live here, the table in `README.md` between two
 * markers is rendered from them, and `--check` fails when the two disagree.
 *
 * It also proves the routes it documents are the routes the worker serves: a
 * contract for a path `sites-static/serve.js` does not answer is a table about
 * nothing.
 *
 * Usage:
 *   node scripts/api-docs.mjs            # --check: the README matches these
 *   node scripts/api-docs.mjs --write    # rewrite the table in place
 */
import { readFileSync, writeFileSync } from "node:fs";

const ROUTES = [
  {
    method: "POST",
    path: "/api/shell",
    body: `{"question": "are you available?"}`,
    answers: `{"reply": "…", "source": "model", "cachedAt": 1767225600000}`,
    note: "cmd.exe's brain. Cached per isolate for fifteen minutes; a provider that is down falls back to the facts, and `source` says which answered.",
    fields: ["source:", "cachedAt"],
  },
  {
    method: "POST",
    path: "/api/chat",
    body: `{"bot": "freemilk", "prompt": "who are you?", "rtk": true, "pinned": "auto"}`,
    answers: `{"reply": "…", "route": {"id": "groq:…", "tier": 1}, "mode": "auto-rotate", "hops": 1, "tokensSaved": 38, "sponsor": {"label": "…"}}`,
    note: "FREEMILK_AI.EXE. `pinned` names one lane (the visitor's choice); `auto` rotates the pool. `hops` is how many lanes were actually asked.",
    fields: ["tokensSaved", "attempts:", "sponsor:"],
  },
  {
    method: "GET",
    path: "/api/llm/health",
    body: "—",
    answers: `{"mode": "auto-rotate", "providers": [{"id": "…", "state": "ready", "ok": 12, "fail": 0}], "cooling": [], "recent": []}`,
    note: "Which lanes exist, which are cooling and for how long, what each has done, and the last twenty hops.",
    fields: ["cooling", "recent:"],
  },
  {
    method: "GET",
    path: "/api/health",
    body: "—",
    answers: `{"status": "ok", "checks": {"home": 200, "sitemap": 200}, "snapshot": "present", "llm": {"lanes": 1, "ready": 1}}`,
    note: "Can this deployment serve the site, and can it answer a question. 503 when the export cannot serve itself.",
    fields: ["checks:", "snapshot:"],
  },
];

const README = "README.md";
const WORKER = "sites-static/serve.js";
const START = "<!-- api:start -->";
const END = "<!-- api:end -->";

const worker = readFileSync(WORKER, "utf8");
const problems = [];
for (const route of ROUTES) {
  if (!worker.includes(`pathname === "${route.path}"`)) {
    problems.push(`${route.path} is documented here and not served by ${WORKER}`);
  }
  // A response shape nobody writes is the same failure as a route nobody
  // serves, one field later. The check is per file rather than per handler, so
  // it catches a field that was deleted outright, not one that moved between
  // two routes.
  for (const field of route.fields || []) {
    if (!worker.includes(field)) {
      problems.push(`${route.path} documents \`${field.replace(/:$/, "")}\`, which ${WORKER} never writes`);
    }
  }
}

const table = [
  "| Method | Route | Body | Answers with |",
  "| --- | --- | --- | --- |",
  ...ROUTES.map(
    (route) =>
      `| \`${route.method}\` | \`${route.path}\` | \`${route.body}\` | \`${route.answers}\` |`,
  ),
  "",
  ...ROUTES.map((route) => `- **\`${route.path}\`** — ${route.note}`),
].join("\n");

const readme = readFileSync(README, "utf8");
const start = readme.indexOf(START);
const end = readme.indexOf(END);
if (start === -1 || end === -1 || end < start) {
  console.error(`README.md is missing the ${START} / ${END} markers, so the table has nowhere to go.`);
  process.exit(1);
}

const current = readme.slice(start + START.length, end).trim();
const next = `${readme.slice(0, start + START.length)}\n\n${table}\n\n${readme.slice(end)}`;

if (process.argv.includes("--write")) {
  writeFileSync(README, next);
  console.log(`api: wrote ${ROUTES.length} route contracts into ${README}`);
} else if (current !== table) {
  problems.push("the README's table no longer matches the contracts — run `node scripts/api-docs.mjs --write`");
}

if (problems.length) {
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(`api ok: ${ROUTES.length} routes documented, served and in step with ${README}`);
