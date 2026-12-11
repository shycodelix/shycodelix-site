#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check:boot — the built open world, booted in a real browser.

   Every other check here proves a module's logic. This one proves the page
   actually mounts: it serves `out/`, opens the desk with `debug=1`, presses
   headless Chromium and fails on any client exception, on the route error
   boundary, or on a missing debug hook. A `useCallback` dependency that names
   a `const` declared below it throws only at mount, which is exactly the bug
   class static tests cannot see.

   Needs `npm run build` first and a Chromium Playwright installed. If the
   bundled browser cannot start because this host lacks its shared libraries,
   the check says so and exits 0 rather than pretending to have passed.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { access } from "node:fs/promises";
import { chromium } from "playwright";
import { ASSETS } from "../packages/avante-engine/src/assets.js";

const PORT = Number(process.env.PORT || 4319);
const ORIGIN = `http://127.0.0.1:${PORT}`;

try {
  await access("out/os/index.html");
} catch {
  console.error("check:boot needs a build: run `npm run build` first.");
  process.exit(1);
}

const server = spawn(process.execPath, ["scripts/serve-static.mjs", "out"], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: ["ignore", "ignore", "inherit"],
});

async function stopServer() {
  if (server.exitCode !== null) return;
  server.kill("SIGTERM");
  await new Promise((resolve) => {
    server.once("exit", resolve);
    setTimeout(resolve, 2000).unref?.();
  });
}

async function waitForServer() {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${ORIGIN}/os/`);
      if (response.ok) return;
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`the static server never answered on ${ORIGIN}`);
}

let browser;
try {
  await waitForServer();
  browser = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader"] });
} catch (error) {
  await stopServer();
  const reason = String(error?.message || error);
  if (/shared libraries|Cannot run|Executable doesn't exist/i.test(reason)) {
    const line = `check:boot cannot start Playwright's Chromium on this host (${reason.split("\n")[0]})`;
    // `--install-deps` is the one-command fix for a host that has Playwright but
    // not the libraries its Chromium links against. It installs them once and
    // re-runs this file in a child, so the check stays a skip only when the
    // visitor asked for it.
    if (process.argv.includes("--install-deps") && !process.env.CHECK_BOOT_RETRIED) {
      console.warn(`${line}. Installing the browser's shared libraries, then retrying once.`);
      const install = spawnSync("npx", ["--yes", "playwright", "install-deps", "chromium"], { stdio: "inherit" });
      if (install.status !== 0) {
        console.error("check:boot — install-deps failed; nothing was booted.");
        process.exit(1);
      }
      const retry = spawnSync(process.execPath, [process.argv[1], ...process.argv.slice(2)], {
        stdio: "inherit",
        env: { ...process.env, CHECK_BOOT_RETRIED: "1" },
      });
      process.exit(retry.status ?? 1);
    }
    // On a runner, a browser that will not start is a broken check, not a quiet
    // pass — the open world would ship unverified. On a laptop missing the
    // shared libraries it is a skip, and it says so in the same breath.
    if (process.env.CI) {
      console.error(`${line}. On CI this is a failure. Run: npm run check:boot -- --install-deps`);
      process.exit(1);
    }
    console.warn(`${line}.`);
    console.warn("  Install the shared libraries (npx playwright install-deps chromium) or export LD_LIBRARY_PATH,");
    console.warn("  or run `npm run check:boot -- --install-deps` to install them and retry once.");
    console.warn("check:boot skipped — the open world was NOT booted in this pass.");
    process.exit(0);
  }
  throw error;
}

const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const failures = [];
page.on("pageerror", (error) => failures.push(`pageerror: ${error.message}`));
page.on("console", (message) => {
  if (message.type() === "error") failures.push(`console: ${message.text().slice(0, 300)}`);
});

try {
  // A save with a best time, so the HUD's pace bar is on screen and the
  // restore path is what boots, not a blank first visit.
  await page.addInitScript(() => {
    localStorage.setItem("shycodelix.openworld.save.v1", JSON.stringify({
      version: 2,
      cash: 1200,
      rep: 12,
      heat: 0,
      seed: "bayshore",
      vehicle: "coupe",
      owned: ["coupe"],
      contracts: { index: 0, progress: 0, done: [] },
      landmarks: [],
      trials: { bayshore: { gates: [], elapsed: 0, best: 147.81, runs: 1, times: [147.81] } },
    }));
  });

  // One door: the desk, then AVANTE_OPEN_WORLD.EXE. The review flags ride on
  // the desk's URL and the world reads them from it.
  const { openWorld } = await import("./lib/open-world.mjs");
  await openWorld(page, { origin: ORIGIN, search: "debug=1&contract=trial", timeout: 30000 });

  // The HUD paints a frame before the renderer's first ring query, so the
  // counters are part of the readiness condition: misses > 0 means the streamer
  // (not just React) came up.
  const booted = await page
    .waitForFunction(
      () => typeof window.__avante === "function"
        && Boolean(document.querySelector(".rw-trial-clock"))
        && (window.__avante().stream?.misses || 0) > 0,
      null,
      { timeout: 20000 },
    )
    .then(() => true)
    .catch(() => false);

  const snapshot = await page.evaluate(() => {
    const body = document.body.innerText;
    const hook = typeof window.__avante === "function" ? window.__avante() : null;
    return {
      boundary: /stopped responding/i.test(body),
      hook,
      clock: document.querySelector(".rw-trial-clock")?.textContent || null,
    };
  });

  assert.equal(snapshot.boundary, false, "the route must not land on its error boundary");
  assert.equal(booted, true, "the world has to mount its HUD within 20 s");
  assert.ok(snapshot.hook, "?debug=1 must expose the read-only snapshot");
  assert.match(snapshot.clock || "", /^\d\d:\d\d\.\d\d$/, "the trial clock renders a time");
  assert.ok(snapshot.hook.stream && Number.isFinite(snapshot.hook.stream.misses), "the snapshot carries the ring-cache counters");
  assert.ok(snapshot.hook.stream.misses > 0, "the first ring is a miss, so the cache is wired to the streamer");

  // The world claims to be drawn from a validated manifest: the browser has to
  // agree with the registry about how many assets that is.
  assert.equal(snapshot.hook.manifest?.entries, ASSETS.length, "the manifest in the page covers every registry asset");
  assert.equal(snapshot.hook.manifest?.drops, 0, "no external drop is claimed until its file is in public/");
  assert.ok(Object.keys(snapshot.hook.manifest?.byCategory || {}).length >= 4, "the manifest is categorised");

  // The atmosphere is a renderer thing: when WebGL came up, it must report a
  // legal phase and a wetness it could actually have produced.
  const atmosphere = snapshot.hook.atmosphere;
  if (atmosphere) {
    assert.ok(["DAWN", "DAY", "DUSK", "NIGHT"].includes(atmosphere.phase), `the atmosphere settled on a legal phase, not ${atmosphere.phase}`);
    assert.ok(Number.isFinite(atmosphere.wet) && atmosphere.wet >= 0 && atmosphere.wet <= 1, "wetness is a share, not a number from nowhere");
    // The clone pool has to be wired even on a first ring: the number is read
    // from `workspace.stats()`, so a zero means the bucket is fresh, not absent.
    assert.ok(Number.isFinite(atmosphere.district?.reused), "the snapshot reports the clone pool's reuse count");
    assert.ok(atmosphere.district?.reused >= 0, `reuse is a count, not ${atmosphere.district?.reused}`);
  }

  const paceStyle = await page.evaluate(() => document.querySelector(".rw-trial-pace i")?.style.transform ?? "");
  assert.match(paceStyle, /^scaleX\(/, "the pace bar is drawn with a transform, not a width");

  assert.deepEqual(failures, [], `no client exception may escape: ${failures.join(" | ")}`);
  console.log(`check:boot ok: world mounted, HUD clock ${snapshot.clock}, ${snapshot.hook.stream.misses} ring miss(es), manifest ${snapshot.hook.manifest?.entries} assets, atmosphere ${atmosphere ? `${atmosphere.phase} wet ${atmosphere.wet}` : "not this host"}, no page errors`);
} finally {
  await browser.close();
  await stopServer();
}
