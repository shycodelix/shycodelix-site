#!/usr/bin/env node
/* The pinned lane answers (section 22.4).

   A local fake provider records the model it was asked for, and the worker's
   own /api/shell is called with a pin. The reply must be the pinned lane's
   answer, the response must name it, and the fake must have been asked for it.
   The unpinned call must use the shell's own model. A pin with no key must
   refuse in words, never fall back to a different lane. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";

const asked = [];
const server = createServer((request, response) => {
  let raw = "";
  request.on("data", (chunk) => { raw += chunk; });
  request.on("end", () => {
    let body = {};
    try { body = JSON.parse(raw || "{}"); } catch {}
    asked.push(body.model);
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ choices: [{ message: { content: "answered by " + body.model } }] }));
  });
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;
// The fake provider must not hold the test process open after the last test.
server.unref();

const worker = (await import("../sites-static/serve.js")).default;
const env = {
  OPENAI_API_KEY: "test-key",
  OPENAI_BASE_URL: "http://127.0.0.1:" + port + "/v1",
  SHELL_MODEL: "shell-default-model",
};

const call = (body, bindings = env) =>
  worker
    .fetch(
      new Request("http://site.test/api/shell", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
      bindings,
    )
    .then((res) => res.json());

test("a pinned lane is the lane that answers, and the reply names it", async () => {
  const askedBefore = asked.length;
  const out = await call({ question: "pin test one", model: "z-ai/glm-5.4" });
  assert.equal(out.model, "z-ai/glm-5.4", "the response names the pinned lane");
  assert.equal(out.pinned, "z-ai/glm-5.4");
  assert.equal(out.reply, "answered by z-ai/glm-5.4");
  assert.deepEqual(asked.slice(askedBefore), ["z-ai/glm-5.4"], "the provider was asked for the pin");
});

test("with no pin the shell's own lane answers", async () => {
  const askedBefore = asked.length;
  const out = await call({ question: "pin test two" });
  assert.equal(out.model, "shell-default-model");
  assert.equal(out.pinned, null);
  assert.deepEqual(asked.slice(askedBefore), ["shell-default-model"]);
});

test("a pin is not served from the answer cache", async () => {
  const first = await call({ question: "pin test three" });
  assert.equal(first.model, "shell-default-model");
  const second = await call({ question: "pin test three", model: "deepseek/deepseek-v4.1-flash-1017" });
  assert.equal(second.source, "model", "a cached answer would have ignored the pin");
  assert.equal(second.model, "deepseek/deepseek-v4.1-flash-1017");
});

test("a pin with no keyed lane refuses in words, never swaps lanes", async () => {
  const out = await call({ question: "pin test four", model: "z-ai/glm-5.4" }, {});
  assert.equal(out.pinned, "z-ai/glm-5.4");
  assert.match(out.reply, /no keyed lane/);
});
