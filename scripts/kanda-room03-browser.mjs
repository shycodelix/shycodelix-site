// R-477: an evening in Room 03, played three times with real keys, mouse and touch.
// Walk in, sit down, launch a game, leave it, close the PC, stand up, walk out.
// No state is injected. One exception is named: a headless browser cannot lose
// window focus, so "blur" is sent as an event.
// Usage: node scripts/kanda-room03-browser.mjs <origin> [portrait|landscape|desktop|map] [shots dir]
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { floorPosition } from "./lib/open-world.mjs";
import { stickPoint } from "./lib/touch-stick.mjs";

const [origin = "http://127.0.0.1:3001", only, shots] = process.argv.slice(2);
const VIEWS = { portrait: [390, 844, true], landscape: [844, 390, true], desktop: [1440, 900, false], map: [1440, 900, false] };
const KEYS = { up: "w", down: "s", left: "a", right: "d" }, timeout = 120000, LOOPS = Number(process.env.KANDA_LOOPS || 3);
if (shots) mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function run(name) {
  const [width, height, touchy] = VIEWS[name];
  const page = await browser.newPage({ viewport: { width, height }, isMobile: touchy, hasTouch: touchy, deviceScaleFactor: shots ? 2 : 1 });
  page.setDefaultTimeout(timeout);
  const errors = [], models = [], landed = []; page.on("requestfinished", (r) => { if (/skyhouse\/\w+\.glb/.test(r.url())) landed.push(r.url().split("/").pop()); }); page.on("pageerror", (e) => errors.push(e.message)); page.on("request", (r) => { if (/skyhouse\/\w+\.glb/.test(r.url())) models.push(r.url().split("/").pop()); });
  try {
    assert.ok((await page.goto(origin + "/penthouse/?room=studio", { waitUntil: "domcontentloaded" }))?.ok());
    const scene = page.locator('[data-engine="avante-room-step"]'), view = scene.locator("canvas").first();
    await scene.and(page.locator('[data-zone="studio"][data-ready="ready"][data-avatar="ready"]')).waitFor();
    await page.waitForFunction(() => document.querySelector("canvas").dataset.geometries);
    if (name === "map") {
      await view.evaluate((el) => el.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
      await scene.and(page.locator('[data-ready="map"]')).waitFor();
    }
    await view.evaluate((el) => { el.dataset.measureFrames = "true"; window.__drawn = []; el.addEventListener("kanda-rendered-frame", ({ detail }) => { window.__drawn.push(detail); if (window.__drawn.length > 40) window.__drawn.shift(); window.__serial = detail.serial; }); });

    const cdp = touchy ? await page.context().newCDPSession(page) : null, touch = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    const shot = (label) => (shots ? page.screenshot({ path: `${shots}/${name}-${label}.png` }) : null);
    const facing = () => scene.locator('svg[aria-label="Floor plan"] path').evaluate((el) => +/rotate\(([-\d.e]+)/.exec(el.getAttribute("transform"))[1]);
    const place = async () => { const { x, z } = await floorPosition(scene); return { x, z, yaw: await facing() }; };
    const until = (test, arg, what) => page.waitForFunction(test, arg, { timeout }).catch(() => assert.fail(what));
    const at = (axis, side, metres) => until(([attr, way, value]) => { const n = document.querySelector('svg[aria-label="Floor plan"] circle')[attr].baseVal.value; return way === "<" ? n < value : n > value; }, [axis === "x" ? "cx" : "cy", side, (metres + (axis === "x" ? 9 : 8)) * 10], `never reached ${axis} ${side} ${metres}`);
    const target = (label) => until((t) => document.querySelector('[data-engine="avante-room-step"]').dataset.target === t, label, `never offered "${label}"`);
    const press = async (way) => { if (touchy) await touch("touchStart", [{ ...await stickPoint(scene, way), id: 1 }]); else await page.keyboard.down(KEYS[way]); };
    const release = async (way) => { if (touchy) await touch("touchEnd", []); else await page.keyboard.up(KEYS[way]); };
    const walk = async (way, ...goal) => { await press(way); try { await (goal.length === 1 ? target(goal[0]) : at(...goal)); } finally { await release(way); } };
    const use = async (label, key = "e") => { if (touchy) await scene.getByRole("button", { name: new RegExp(label) }).tap(); else await page.keyboard.press(key); };
    const pose = (want) => until((p) => (document.querySelector('[data-engine="avante-room-step"]').dataset.pose || "") === p, want, `pose should be "${want}"`);
    const still = async (why) => { const a = await place(), b = await place(); assert.deepEqual(b, a, why); return a; };
    const one = async () => assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('[data-engine="avante-room-step"]').length, document.querySelectorAll('[data-engine="avante-room-step"] canvas').length, document.querySelectorAll("iframe").length, document.querySelectorAll("dialog").length]), [1, 1, 0, 0], "one player, one view, nothing left open");
    // Leaving opens the apartment, which loads its own sets. Count once those have
    // arrived and ten frames in a row hold the same number.
    const memory = async () => {
      if (name === "map") return null;
      const began = Date.now(); while (!["entry.glb", "kitchen.glb", "lounge.glb"].every((m) => landed.includes(m))) { assert.ok(Date.now() - began < timeout, "the apartment never finished loading"); await page.waitForTimeout(200); }
      await page.evaluate(() => { window.__drawn.length = 0; });
      await until(() => { const d = window.__drawn.slice(-10); return d.length === 10 && d.every((f) => f.geometries === d[0].geometries && f.textures === d[0].textures); }, null, "GPU object counts never settled");
      return page.evaluate(() => { const { geometries, textures } = window.__drawn.at(-1); return { geometries, textures }; });
    };
    if (!touchy) await view.focus();

    await shot("door");
    const pc = page.getByRole("dialog", { name: "Skyhouse Studio PC" }), counts = [];
    for (let loop = 1; loop <= LOOPS; loop++) {
      // In from the doorway to the desk. The first walk is cut off part way.
      if (loop === 1) {
        await press("up"); await at("x", ">", 4.6);
        if (touchy) await touch("touchCancel", []); else await page.evaluate(() => window.dispatchEvent(new Event("blur")));
        await still(touchy ? "a cancelled touch stops the walk" : "losing the window stops the walk, even with W down");
        if (!touchy) await page.keyboard.up("w");
      }
      await walk("up", "x", ">", 7.4);
      await walk("right", "Use Studio PC");
      const stood = await still("standing at the desk");
      await shot(`desk-${loop}`);

      // Sit. A walk held through the whole move changes nothing.
      await use("Use Studio PC");
      // An eager second press is still "sit down", not "stand up".
      if (loop === 1 && !touchy) await page.keyboard.press("e");
      if (name !== "map") await pose("studio-pc");
      await press("up"); await pc.waitFor(); await release("up");
      const list = pc.getByRole("list", { name: "Installed games" }); await list.waitFor();

      // Play. The penthouse takes no step and draws no frame behind the PC. Keys go
      // to the library first, where they reach the page, then into the game.
      const frozen = () => scene.evaluate((el) => [el.dataset.steps, el.querySelector('svg[aria-label="Floor plan"] circle').getAttribute("cx"), el.querySelector('svg[aria-label="Floor plan"] circle').getAttribute("cy"), el.querySelector('svg[aria-label="Floor plan"] path').getAttribute("transform"), window.__serial ?? 0]);
      const before = await frozen(), mash = async () => { for (const key of ["w", "a", "s", "d", "q", "r"]) await page.keyboard.press(key, { delay: 40 }); };
      if (!touchy) { await mash(); assert.deepEqual(await frozen(), before, "keys in the game library stay out of the room"); }
      await list.getByRole("button", { name: /SNAKE 032/ }).click();
      const snake = pc.frameLocator('iframe[title="SNAKE 032"]');
      await snake.getByRole("button", { name: "Start game" }).click(); await snake.getByRole("img", { name: /Snake board/ }).waitFor();
      if (touchy) { const box = await pc.boundingBox(); await touch("touchStart", [{ x: box.x + box.width / 2, y: box.y + box.height * .6, id: 3 }]); await touch("touchMove", [{ x: box.x + box.width / 2 + 60, y: box.y + box.height * .6, id: 3 }]); await touch("touchCancel", []); }
      else await mash();
      await page.evaluate(() => window.dispatchEvent(new Event("blur"))); await page.waitForTimeout(400);
      assert.deepEqual(await frozen(), before, "playing moves neither the player nor the camera");
      await shot(`playing-${loop}`);

      // Out of the game, then out of the PC: still in the chair, in the same place.
      await pc.getByRole("button", { name: "Game library" }).click(); await list.waitFor(); assert.equal(await pc.locator("iframe").count(), 0, "the game is gone");
      if (loop === 2 && !touchy) await page.keyboard.press("Escape"); else await pc.getByRole("button", { name: "Back to penthouse" }).click();
      await pc.waitFor({ state: "detached" }); await one();
      await until(() => document.activeElement?.tagName === "CANVAS", null, "the keyboard returns to the room");
      assert.deepEqual(await still("nothing drifts after the PC closes"), stood, "seated where he stood"); await pose("studio-pc");
      await shot(`seated-${loop}`);

      // From the chair the PC opens again at once. Then stand: by button, or by walking.
      // On the desktop a look-drag is held right through it, and let go afterwards.
      const box = loop === 2 && !touchy ? await view.boundingBox() : null, grip = box && [box.x + box.width / 2, box.y + 160];
      if (grip) { await page.mouse.move(...grip); await page.mouse.down(); }
      if (loop === 2) { await use("Use Studio PC", "g"); await pc.waitFor(); if (grip) await page.keyboard.press("Escape"); else await pc.getByRole("button", { name: "Back to penthouse" }).click(); await pc.waitFor({ state: "detached" }); if (grip) await page.mouse.up(); await until(() => document.activeElement?.tagName === "CANVAS", null, "the keyboard returns again"); }
      if (loop === 3) { await press("left"); await pose(""); await release("left"); }
      else { await use("Stand up"); await pose(""); assert.deepEqual(await still("standing again"), stood, "stood up exactly where he sat down"); }
      await shot(`return-${loop}`);
      if (grip) {
        const from = await facing(), [x, y] = grip;
        await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 90, y, { steps: 3 });
        await until((was) => Math.abs(+/rotate\(([-\d.e]+)/.exec(document.querySelector('svg[aria-label="Floor plan"] path').getAttribute("transform"))[1] - was) > 10, from, "drag to look died with the PC");
        await page.mouse.move(x, y, { steps: 3 }); await page.mouse.up();
        await until((was) => Math.abs(+/rotate\(([-\d.e]+)/.exec(document.querySelector('svg[aria-label="Floor plan"] path').getAttribute("transform"))[1] - was) < 1, from, "the view did not come back");
      }
      if (name !== "map") { const frame = await page.evaluate(() => window.__drawn.at(-1)); assert.equal(frame.source.avatarVisible, true, "the player is in the room"); assert.equal(frame.source.rest, null); }

      // Leave, and come back in.
      if (await scene.evaluate((el) => el.querySelector('svg[aria-label="Floor plan"] circle').cy.baseVal.value) > 120.5) await walk("left", "z", "<", 4.05);
      await walk("down", "x", "<", 3.2);
      if (loop === 1) { await target("Room 03 studio door"); await use("Room 03 studio door"); }
      await walk("down", "x", "<", 1.2); assert.notEqual(await scene.getAttribute("data-zone"), "studio", "out of Room 03");
      await one();
      if (LOOPS > 1) { await walk("up", "x", ">", 3.6); counts.push(await memory()); }
    }
    assert.equal(models.filter((m) => m === "studio.glb").length, 1, "Room 03 downloads once");
    // Something first seen on a later visit adds to the count once. A leak adds every time.
    if (name !== "map" && counts.length > 2) for (const kind of ["geometries", "textures"]) assert.ok(counts.some((c, i) => i && c[kind] <= counts[i - 1][kind]), `${kind} grow on every visit: ${JSON.stringify(counts)}`);
    assert.deepEqual(errors, []);
    console.log("PASS", name, `${LOOPS} evening(s): in, sit, play, close, stand, out`, JSON.stringify(counts));
  } finally { await page.close(); }
}

try {
  const names = only ? only.split(",") : Object.keys(VIEWS), failed = [];
  await Promise.all(names.map((name) => run(name).catch((e) => { failed.push(name); console.error("FAIL", name, e.message.split("\n").slice(0, 14).join("\n"), /browser\.mjs:\d+/.exec(e.stack)?.[0]); })));
  assert.deepEqual(failed, [], "Room 03 evenings failed");
} finally { await browser.close(); }
