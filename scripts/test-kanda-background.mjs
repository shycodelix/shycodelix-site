import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { openBackgroundProofPages, proofContext } from "./kanda-background-browser.mjs";
import { createInputOwnership, isKeyRepeat } from "../lib/penthouse/input-ownership.js";

test("Kanda background proof uses the noDefaults CDP default context and real tabs", async () => {
  const defaultContext = { name: "default" };
  const browser = {
    contexts: () => [defaultContext],
    newContext: () => { throw new Error("proof must not create a focus-emulated context"); },
  };
  assert.equal(proofContext(browser), defaultContext);
  assert.throws(() => proofContext({ contexts: () => [] }), /default context is missing/);

  const calls = [];
  const context = {
    async newPage(options) {
      calls.push(options);
      return { name: `page-${calls.length}` };
    },
  };
  const { page, sibling } = await openBackgroundProofPages(context);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls, [undefined, undefined], "both pages are normal tabs in the default context");
  assert.notEqual(page, sibling);
});

test("R-473: a repeated keydown after native resume cannot re-arm held input", () => {
  assert.equal(isKeyRepeat({ repeat: true }), true);
  assert.equal(isKeyRepeat({ repeat: false }), false);
  const held = createInputOwnership();
  held.press("keyboard:KeyW", "up");
  held.clear();
  assert.equal(held.active("up"), false, "native hide/blur clears held input");
  assert.match(readFileSync(new URL("../components/penthouse/Penthouse.js", import.meta.url), "utf8"),
    /if\(key&&isKeyRepeat\(event\)\)\{event\.preventDefault\(\);return;\}[\s\S]*if\(key\)\{listen\(\);held\.current\.press\("keyboard:"\+event\.code,key\)/,
    "the repeated key guard must run before held input is armed");
});
