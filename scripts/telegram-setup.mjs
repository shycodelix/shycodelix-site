#!/usr/bin/env node
/**
 * telegram-setup — register @avanteenginebot's webhook, once, from a host that
 * holds the secrets.
 *
 * The webhook URL points at the server build's `/api/telegram/webhook` (a
 * `route.server.js`, so it exists on the server deployment and not in the
 * static export). Telegram needs to be told that address once, with the same
 * secret the route verifies, and that is all this script does: `setWebhook`,
 * then `getWebhookInfo` to prove what Telegram now believes, then the route's
 * own liveness GET so the registered URL is known to answer.
 *
 * Secrets come from the environment and are never printed, never logged and
 * never written to a file. Run it by hand with the env set, or dispatch the
 * `Telegram setup` workflow, which reads the same names from the repository's
 * Actions secrets.
 *
 *   TELEGRAM_BOT_TOKEN=… TELEGRAM_WEBHOOK_SECRET=… \
 *     node scripts/telegram-setup.mjs https://<host>/api/telegram/webhook
 *
 * The allowlist is a runtime setting on the host that serves the webhook
 * (`TELEGRAM_ALLOWED_CHAT_IDS`), not a Telegram one: an unset list answers
 * nobody, on purpose, so setting it is part of going live, not of registering.
 */

const url = process.argv[2] || process.env.TELEGRAM_WEBHOOK_URL || "";
const token = process.env.TELEGRAM_BOT_TOKEN || "";
const secret = process.env.TELEGRAM_WEBHOOK_SECRET || "";

const fail = (message) => {
  console.error(`telegram-setup: ${message}`);
  process.exit(1);
};

if (!/^https:\/\/[^\s]+$/.test(url)) {
  fail("a public https webhook URL is required: node scripts/telegram-setup.mjs https://<host>/api/telegram/webhook");
}
if (!token) fail("TELEGRAM_BOT_TOKEN is not set");
if (secret.length < 16) fail("TELEGRAM_WEBHOOK_SECRET is not set, or is shorter than 16 characters");
// Telegram's own rule for `secret_token`: A–Z, a–z, 0–9, `_` and `-` only,
// 1–256 characters. A password-manager secret full of punctuation is refused
// by the API with a message that does not name the rule, so it is named here
// before the call.
if (!/^[A-Za-z0-9_-]{1,256}$/.test(secret)) {
  fail("TELEGRAM_WEBHOOK_SECRET may only contain letters, digits, '_' and '-' (Telegram's rule for secret_token) — pick a URL-safe random string instead");
}

const api = (method, body) =>
  fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).then((res) => res.json());

const registered = await api("setWebhook", {
  url,
  secret_token: secret,
  // Only the updates the route reads: a chat message, never an edited one or
  // a callback the bot has no handler for.
  allowed_updates: ["message"],
  // A jam is a delivery loop, not a queue: when the route was failing, every
  // retry of the same stuck update hit the same failure, and Telegram stopped
  // re-delivering. `--drop-pending` clears that backlog so the next message is
  // the first one the healthy route sees. Ordinary messages were answered by
  // their own send while the route was alive, so the backlog is the jam
  // itself, not a conversation someone is waiting on.
  ...(process.argv.includes("--drop-pending") ? { drop_pending_updates: true } : {}),
});
if (!registered.ok) {
  fail(`Telegram refused setWebhook: ${registered.description || "unknown error"}`);
}
console.log(`setWebhook accepted${process.argv.includes("--drop-pending") ? " (pending updates dropped)" : ""}.`);

const info = await api("getWebhookInfo", {});
const result = info.ok ? info.result : null;
if (!result) {
  fail(`getWebhookInfo failed: ${info.description || "unknown error"}`);
}
console.log(`registered url: ${result.url || "(none)"}`);
console.log(`pending updates: ${result.pending_update_count ?? 0}`);
if ((result.pending_update_count ?? 0) > 0 && !process.argv.includes("--drop-pending")) {
  console.error("there is a backlog — re-run with --drop-pending to clear it, then message the bot again");
}
if (result.last_error_message) {
  console.error(`last delivery error: ${result.last_error_message} (${result.last_error_date ? new Date(result.last_error_date * 1000).toISOString() : "unknown time"})`);
}

const live = await fetch(url).then((res) => (res.ok ? res.json() : null));
if (live?.webhook) {
  console.log(`liveness: the route answers (limit ${live.limit}, ${live.commands} commands).`);
} else {
  console.error("liveness: the registered URL did not answer the route's own GET — the deployment serving it is not the server build, or is down.");
  process.exitCode = 1;
}
