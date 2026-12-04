/**
 * The terminal's ask, tested against a fake network.
 *
 * `lib/ask.js` is the only place a question leaves the browser, and every way
 * that can go wrong — slow, refused, rate-limited, not wired into the build,
 * nothing returned, no network at all — is a status it hands back rather than
 * a throw, because the window it is printed in has no other way to say it.
 *
 * Usage:  npm test
 */
import test from "node:test";
import assert from "node:assert/strict";
import { ASK_TIMEOUT_MS, askShell, clearAnswers } from "../lib/ask.js";

// Every request is recorded, so a cached repeat is proved by the count rather
// than by trusting the reply it hands back.
function recorder(answer) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    return answer(init);
  };
  return { calls, fetchImpl };
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

test("the terminal's promise is fifteen seconds", () => {
  assert.equal(ASK_TIMEOUT_MS, 15000);
});

test("a reply comes back trimmed, from one POST", async () => {
  clearAnswers();
  const { calls, fetchImpl } = recorder(() => json({ reply: "  shycodelix.  " }));
  const out = await askShell(" who is this? ", { fetchImpl });

  assert.equal(out.status, "ok");
  assert.equal(out.reply, "shycodelix.");
  assert.equal(out.message, "");
  assert.ok(Number.isFinite(out.cachedAt));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "/api/shell");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.headers["content-type"], "application/json");
  assert.deepEqual(calls[0].body, { question: "who is this?" });
});

test("the same question is answered from the cache", async () => {
  clearAnswers();
  const { calls, fetchImpl } = recorder(() => json({ reply: "shycodelix." }));
  assert.equal((await askShell("who is this?", { fetchImpl })).status, "ok");

  const again = await askShell("  WHO  is this? ", { fetchImpl });
  assert.equal(again.status, "cached");
  assert.equal(again.reply, "shycodelix.");
  assert.equal(calls.length, 1, "the second ask never left the browser");
});

test("facts and last-known-good replies keep their source visible", async () => {
  clearAnswers();
  const fact = await askShell("who is this", { fetchImpl: async () => json({ reply: "On record.", source: "facts" }) });
  assert.equal(fact.status, "facts");
  assert.equal(fact.reply, "On record.");

  clearAnswers();
  const cachedAt = 1760000000000;
  const stale = await askShell("who is this", { fetchImpl: async () => json({ reply: "Earlier answer.", source: "cache", cachedAt }) });
  assert.equal(stale.status, "lastKnownGood");
  assert.equal(stale.cachedAt, cachedAt);
  const repeated = await askShell("who is this", { fetchImpl: async () => { throw new Error("must use the local cache"); } });
  assert.equal(repeated.status, "cached");
  assert.equal(repeated.cachedAt, cachedAt);
});

test("a blank question is not a request", async () => {
  clearAnswers();
  const { calls, fetchImpl } = recorder(() => json({ reply: "unreachable" }));
  const out = await askShell("   ", { fetchImpl });

  assert.equal(out.status, "blank");
  assert.match(out.message, /what do you want to know/);
  assert.equal(calls.length, 0);
});

test("a 404 says the model is not in this build", async () => {
  clearAnswers();
  const { fetchImpl } = recorder(() => json({ error: "no route" }, 404));
  const out = await askShell("anything", { fetchImpl });

  assert.equal(out.status, "notWired");
  assert.match(out.message, /not wired/i);
  assert.equal(out.reply, "");
});

test("a 429 is a queue, not a failure", async () => {
  clearAnswers();
  const { fetchImpl } = recorder(() => json({ error: "Too many questions." }, 429));
  const out = await askShell("where are you based?", { fetchImpl });

  assert.equal(out.status, "limited");
  assert.match(out.message, /rate-limited/i);
});

test("a 500 belongs to the server", async () => {
  clearAnswers();
  const { fetchImpl } = recorder(() => new Response("<html>oops</html>", { status: 500 }));
  const out = await askShell("how fast is the fastest car", { fetchImpl });

  assert.equal(out.status, "server");
  assert.match(out.message, /server error/i);
});

test("a 400 is an answer that isn't one", async () => {
  clearAnswers();
  const { fetchImpl } = recorder(() => json({ error: "Malformed request." }, 400));
  const out = await askShell("what are your skills", { fetchImpl });

  assert.equal(out.status, "malformed");
  assert.match(out.message, /isn't an answer/);
});

test("an empty reply is not an answer", async () => {
  clearAnswers();
  const { fetchImpl } = recorder(() => json({ reply: "   " }));
  const out = await askShell("what are your skills", { fetchImpl });

  assert.equal(out.status, "empty");
  assert.match(out.message, /nothing useful/i);
});

test("a network that isn't there is said plainly", async () => {
  clearAnswers();
  const { fetchImpl } = recorder(() => {
    throw new TypeError("Failed to fetch");
  });
  const out = await askShell("where are you based?", { fetchImpl });

  assert.equal(out.status, "offline");
  assert.match(out.message, /can't reach the model/);
});

test("a request that never settles is the clock", async () => {
  clearAnswers();
  const slow = (init) =>
    new Promise((_, reject) => {
      init.signal.addEventListener(
        "abort",
        () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })),
        { once: true }
      );
    });
  const { fetchImpl } = recorder(slow);
  const out = await askShell("are you available for hire?", { fetchImpl, timeoutMs: 20 });

  assert.equal(out.status, "timeout");
  assert.match(out.message, /took too long/);
});

test("closing the terminal drops the question", async () => {
  clearAnswers();
  const outer = new AbortController();
  // The fake refuses an already-aborted signal at once, the way fetch does;
  // one that only listens for the event would never answer, and the test
  // would hang rather than fail.
  const slow = (init) =>
    new Promise((_, reject) => {
      const bail = () => reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
      if (init.signal.aborted) bail();
      else init.signal.addEventListener("abort", bail, { once: true });
    });
  const { fetchImpl } = recorder(slow);
  outer.abort();


  const out = await askShell("who is this?", { fetchImpl, signal: outer.signal });
  assert.equal(out.status, "offline", "a cancelled ask is not a timeout");
});
