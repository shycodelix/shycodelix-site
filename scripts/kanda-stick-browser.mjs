// R-483: real multi-touch input → simulation → return. Touch points go through
// Chromium's input pipeline; no world state is injected.
// Usage: node scripts/kanda-stick-browser.mjs <origin> [shots] [portrait|landscape|desktop] [--rain-look-only]
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { floorPosition } from "./lib/open-world.mjs";
import { stickPoint } from "./lib/touch-stick.mjs";

const [origin = "http://127.0.0.1:3001", shots, only] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const lookOnly = process.argv.includes("--rain-look-only");
if (shots) mkdirSync(shots, { recursive: true });
const VIEWS = { portrait: [390, 844], landscape: [844, 390], desktop: [1440, 900] };
const timeout = 60000;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

/** Named fingers. A touchEnd naming one point lifts that finger alone; leaving a
    point out of a touchMove lifts nothing, so lift() demands the real pointerup. */
async function touchscreen(page) {
  const cdp = await page.context().newCDPSession(page), down = new Map();
  const send = (type, points = [...down]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([id, p]) => ({ ...p, id })) });
  await page.evaluate(() => { window.fingersUp = 0; window.addEventListener("pointerup", () => { window.fingersUp++; }, true); });
  const ups = () => page.evaluate(() => window.fingersUp);
  return {
    async press(id, p) { down.set(id, p); await send("touchStart"); },
    async drag(id, to, parts = 5) {
      const from = down.get(id);
      for (let i = 1; i <= parts; i++) {
        down.set(id, { x: from.x + (to.x - from.x) * i / parts, y: from.y + (to.y - from.y) * i / parts });
        await send("touchMove");
      }
    },
    async lift(id) {
      const before = await ups(), point = [id, down.get(id)];
      down.delete(id); await send("touchEnd", down.size ? [point] : []);
      assert.equal(await ups(), before + 1, `finger ${id} lifts alone`);
    },
    async cancel() { down.clear(); await send("touchCancel"); },
  };
}

async function rainWalk(page, touch, mobile) {
  const walk = page.getByRole("dialog", { name: "Rain walk" });
  await page.waitForFunction(() => Number(document.querySelector("dialog[data-phase]")?.dataset.tick) > 5, null, { timeout });
  const at = () => walk.evaluate((el) => ({ x: +el.dataset.x, z: +el.dataset.z, tick: +el.dataset.tick }));
  const past = (tick) => page.waitForFunction((n) => +document.querySelector("dialog[data-phase]").dataset.tick > n, tick, { timeout });
  const b = await walk.locator("canvas").boundingBox();
  if (mobile) {
    // One finger rests on the view. A second landing there must not take the look.
    const rest = { x: b.x + b.width * .45, y: b.y + b.height * .3 };
    await touch.press(1, rest);
    await touch.press(2, { x: b.x + b.width * .2, y: b.y + b.height * .45 });
    await touch.drag(2, { x: b.x + b.width * .8, y: b.y + b.height * .45 });
    await touch.cancel();
    const from = await at();
    await page.keyboard.down("w");
    await page.waitForFunction((z) => +document.querySelector("dialog[data-phase]").dataset.z < z - .5, from.z, { timeout });
    await page.keyboard.up("w");
    const to = await at();
    assert.ok(Math.abs(to.x - from.x) < .05, `a second finger turned the Rain walk view: x drifted ${(to.x - from.x).toFixed(3)} m`);
    console.log("PASS rain walk: second finger cannot steal the look");
  }
  if (lookOnly) return;
  const from = await at();
  const left = await stickPoint(walk, "left");
  const until = (x) => page.waitForFunction((n) => +document.querySelector("dialog[data-phase]").dataset.x < n, x, { timeout });
  if (mobile) { await touch.press(1, left); await until(from.x - .3); await touch.cancel(); }
  else { await page.mouse.move(left.x, left.y); await page.mouse.down(); await until(from.x - .3); await page.mouse.up(); }
  await past((await at()).tick + 3);
  const stopped = await at(); await past(stopped.tick + 20);
  const later = await at();
  assert.deepEqual([later.x, later.z], [stopped.x, stopped.z], "rain walk stops with the stick");
  console.log("PASS rain walk: stick walks and releases");
}

async function run(name, part) {
  const [width, height] = VIEWS[name], mobile = name !== "desktop";
  const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: shots ? 2 : 1 });
  page.setDefaultTimeout(timeout);
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  try {
    assert.ok((await page.goto(origin + "/penthouse/", { waitUntil: "domcontentloaded" }))?.ok());
    const scene = page.locator('[data-engine="avante-room-step"]');
    await scene.and(page.locator('[data-ready="ready"][data-avatar="ready"]')).waitFor();
    const touch = await touchscreen(page);
    const enterRain = () => scene.getByRole("button", { name: "Rain walk" });
    if (lookOnly) { await enterRain().tap(); await rainWalk(page, touch, true); return; }

    const yaw = async () => { await floorPosition(scene); return scene.locator('svg[aria-label="Floor plan"] path').evaluate((el) => +/rotate\(([-\d.e]+)/.exec(el.getAttribute("transform"))[1]); };
    const still = async (why) => { await floorPosition(scene); const a = await floorPosition(scene), b = await floorPosition(scene); assert.deepEqual(b, a, why); return b; };
    const moves = async (axis, sign, why, least = .15) => {
      const from = await floorPosition(scene);
      await page.waitForFunction(([k, s, v, d]) => {
        const c = document.querySelector('svg[aria-label="Floor plan"] circle');
        return s * ((k === "x" ? c.cx.baseVal.value / 10 - 9 : c.cy.baseVal.value / 10 - 8) - v) > d;
      }, [axis, sign, from[axis], least], { timeout }).catch(() => assert.fail(why));
    };
    if (shots) await page.screenshot({ path: `${shots}/stick-idle-${name}.png` });

    // Layout: fixed, on screen, clear of the actions, and the rest of the view takes the look drag.
    const stick = scene.locator("[data-stick]"), box = await stick.boundingBox();
    const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height, "stick is on screen " + JSON.stringify(box));
    assert.ok(centre.x < width / 2, "stick is on the left");
    for (const button of await scene.getByRole("button").all()) {
      const r = await button.boundingBox();
      assert.ok(r.x >= box.x + box.width || r.x + r.width <= box.x || r.y >= box.y + box.height || r.y + r.height <= box.y, "stick overlaps " + await button.innerText());
    }
    const view = await scene.locator("canvas").boundingBox();
    const look = { x: view.x + view.width * .5, y: view.y + view.height * .45 };
    assert.equal(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, look), "CANVAS");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "no horizontal overflow");

    if (part === "travel") {
      // The other page covers the controls; this one leaves and returns.
    } else if (!mobile) {
      const up = await stickPoint(scene, "up");
      await page.mouse.move(up.x, up.y); await page.mouse.down();
      await moves("z", -1, "the mouse can push the stick"); await page.mouse.up(); await still("mouse release stops");
      await page.keyboard.down("a"); await moves("x", -1, "A still walks"); await page.keyboard.up("a"); await still("key release stops");
      const before = await yaw();
      await page.mouse.move(look.x, look.y); await page.mouse.down(); await page.mouse.move(look.x + 90, look.y, { steps: 4 }); await page.mouse.up();
      assert.ok(await yaw() > before + 10, "mouse drag still looks");
      console.log("PASS desktop: mouse stick, keyboard, mouse look");
    } else {
      // Resting on the centre is not input.
      const home = await still("starts still");
      await touch.press(1, centre);
      assert.deepEqual(await still("dead zone"), home, "the stick centre does not walk");
      await touch.lift(1);

      await touch.press(1, await stickPoint(scene, "up")); await moves("z", -1, "up walks forward");
      if (shots) await page.screenshot({ path: `${shots}/stick-walk-${name}.png` });
      // Past the ring the same finger still owns the stick, on a diagonal.
      await touch.drag(1, { x: centre.x - 200, y: centre.y - 200 });
      await Promise.all([moves("x", -1, "diagonal walks left"), moves("z", -1, "diagonal walks forward")]);
      await touch.lift(1); await still("release stops");
      assert.deepEqual(await stick.boundingBox(), box, "the stick never moves");
      await touch.press(1, await stickPoint(scene, "right")); await moves("x", 1, "right"); 
      await touch.drag(1, await stickPoint(scene, "down")); await moves("z", 1, "down"); await touch.lift(1); await still("release stops");
      console.log("PASS", name, "dead zone, cardinals, diagonal, captured outside the ring");

      // Walk and look together; each finger lifts on its own.
      const facing = await yaw();
      await touch.press(1, await stickPoint(scene, "up")); await touch.press(2, look);
      const dragPixels = 60;
      await touch.drag(2, { x: look.x + dragPixels, y: look.y });
      // CDP can acknowledge the fifth move while the map still shows the
      // fourth. Observe the complete 0.005 rad/px turn before finger 3 lands.
      const expected = facing + dragPixels * 0.005 * 180 / Math.PI;
      await page.waitForFunction(target => {
        const path = document.querySelector('svg[aria-label="Floor plan"] path');
        const angle = /rotate\(([-\d.e]+)/.exec(path?.getAttribute("transform"));
        return angle && Math.abs(Number(angle[1]) - target) < 0.001;
      }, expected, { timeout });
      const turned = await yaw();
      assert.ok(turned > facing + 8, `look turns while walking: ${facing} → ${turned}`);
      assert.equal(await scene.getAttribute("data-gait"), "walk", "still walking while looking");
      await touch.press(3, { x: look.x, y: look.y - 60 }); await touch.drag(3, { x: look.x + 80, y: look.y - 60 });
      assert.equal(await yaw(), turned, "a third finger cannot steal the look"); await touch.lift(3);
      await touch.lift(2); await floorPosition(scene);
      assert.equal(await scene.getAttribute("data-gait"), "walk", "lifting the look finger keeps the walk");
      await touch.press(2, look); await touch.lift(1);
      const parked = await still("lifting the stick finger stops the walk");
      await touch.drag(2, { x: look.x - 60, y: look.y });
      assert.ok(await yaw() < turned - 8, "look survives the stick release");
      assert.deepEqual(await still("look only"), parked); await touch.lift(2);
      console.log("PASS", name, "simultaneous walk + look, both release orders, no third-finger steal");

      await touch.press(1, await stickPoint(scene, "down")); await floorPosition(scene);
      await touch.cancel(); await still("touchcancel stops");
      // Synthetic blur: the handler is real, the event is dispatched by the test.
      await touch.press(1, await stickPoint(scene, "up")); await floorPosition(scene);
      await page.evaluate(() => window.dispatchEvent(new Event("blur")));
      const blurred = await still("blur stops the walk under a finger that never lifted");
      await touch.drag(1, await stickPoint(scene, "left"));
      assert.deepEqual(await still("stale finger"), blurred, "a finger from before the blur stays dead"); await touch.lift(1);
      console.log("PASS", name, "touchcancel and blur leave no ghost walk");
    }

    if (part === "controls") { assert.deepEqual(errors, []); return; }

    // Rain walk from away from spawn, opened while the stick is still held on touch.
    if (mobile) await touch.press(1, await stickPoint(scene, "up"));
    const open = await enterRain().boundingBox();
    if (mobile) { await touch.press(2, { x: open.x + open.width / 2, y: open.y + open.height / 2 }); await touch.lift(2); }
    else await enterRain().click();
    // A multi-touch tap need not synthesise a click; a plain tap opens it after a lift.
    const dialog = page.getByRole("dialog", { name: "Rain walk" });
    if (mobile) { await touch.lift(1); if (!await dialog.isVisible()) await enterRain().tap(); }
    await dialog.waitFor();
    const map = () => scene.locator('svg[aria-label="Floor plan"] circle').evaluate((el) => [el.cx.baseVal.value, el.cy.baseVal.value]);
    const parked = await map();
    await rainWalk(page, touch, mobile);
    if (shots) await page.screenshot({ path: `${shots}/stick-rain-${name}.png` });
    const back = dialog.getByRole("button", { name: /Return to Skyhouse/ });
    if (mobile) await back.tap(); else await back.click();
    await dialog.waitFor({ state: "detached" });
    await still("no ghost walk after Rain walk"); assert.deepEqual(await map(), parked, "returns to the same spot");
    console.log("PASS", name, "Rain walk and exact return", parked);

    // Floor-plan fallback after a real context loss keeps the stick.
    await page.evaluate(() => document.querySelector('[data-engine="avante-room-step"] canvas').getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
    await scene.and(page.locator('[data-ready="map"]')).waitFor();
    const point = await stickPoint(scene, "down"), start = await still("map mode");
    if (mobile) await touch.press(1, point); else { await page.mouse.move(point.x, point.y); await page.mouse.down(); }
    await page.waitForFunction(([x, z]) => { const c = document.querySelector('svg[aria-label="Floor plan"] circle'); return Math.hypot(c.cx.baseVal.value / 10 - 9 - x, c.cy.baseVal.value / 10 - 8 - z) > .15; }, [start.x, start.z], { timeout });
    if (mobile) await touch.lift(1); else await page.mouse.up();
    await still("map release stops");
    assert.deepEqual(errors, []);
    console.log("PASS", name, "stick works on the floor-plan fallback");
  } finally { await page.close(); }
}

try {
  const names = only ? [only] : lookOnly ? ["portrait"] : Object.keys(VIEWS);
  // Independent pages: controls, then leaving and returning. One failure still reports the others.
  // Phone-sized pages share the runner. Two 1440 × 900 software-rendered pages starve it, so desktop takes turns.
  const jobs = names.flatMap((name) => ["controls", "travel"].map((part) => [name, part])).filter(([, part]) => !lookOnly || part === "travel");
  let turn = Promise.resolve();
  const results = await Promise.allSettled(jobs.map((job) => {
    if (job[0] !== "desktop") return run(...job);
    const mine = turn.then(() => run(...job)); turn = mine.catch(() => {}); return mine;
  }));
  results.forEach((r, i) => { if (r.status === "rejected") console.error("FAIL", ...jobs[i], r.reason?.stack || r.reason); });
  assert.ok(results.every((r) => r.status === "fulfilled"), "R-483 stick browser checks failed");
} finally { await browser.close(); }
