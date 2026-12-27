// R-348: walk to the primary suite and work both bedside lamps with real input.
// The authored bed must gain warm light, only on the lit side, and lose it again.
// Usage: node scripts/kanda-bedside-browser.mjs <origin> [shots] [mobile|desktop|missing]
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { floorPosition } from "./lib/open-world.mjs";
import { stickPoint } from "./lib/touch-stick.mjs";

const [origin = "http://127.0.0.1:3001", shots, only] = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
// "missing" answers the bedroom model with 404: the fallback bed must stay usable.
const VIEWS = { mobile: [390, 844], desktop: [1440, 900], missing: [390, 844] }, timeout = 60000;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function run(name) {
  const [width, height] = VIEWS[name], mobile = name !== "desktop", missing = name === "missing";
  const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: shots ? 2 : 1 });
  page.setDefaultTimeout(timeout);
  const errors = [], sets = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => { const m = /skyhouse\/(\w+)\.glb$/.exec(r.url()); if (m) sets.push(m[1]); });
  if (missing) await page.route("**/skyhouse/bedroom.glb", (route) => route.fulfill({ status: 404, body: "" }));
  const scene = page.locator('[data-engine="avante-room-step"]'), canvas = scene.locator("canvas").first();
  const cdp = await page.context().newCDPSession(page);
  const steps = async (n) => {
    const goal = Number(await scene.getAttribute("data-steps")) + n;
    await page.waitForFunction((g) => +document.querySelector("[data-steps]").dataset.steps >= g, goal);
  };
  async function hold(dir, until, push = 1) {
    const key = { up: "w", down: "s", left: "a", right: "d" }[dir];
    if (mobile) {
      const [edge, l, r, u, d] = [await stickPoint(scene, dir), ...await Promise.all(["left", "right", "up", "down"].map((n) => stickPoint(scene, n)))];
      const x = (l.x + r.x) / 2, y = (u.y + d.y) / 2;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x + (edge.x - x) * push, y: y + (edge.y - y) * push }] });
    } else await page.keyboard.down(key);
    try { await until(); } finally {
      if (mobile) await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      else await page.keyboard.up(key);
    }
  }
  /** Walk to a line. A full push coasts on a slow renderer, so short distances use a gentle one. */
  async function go(axis, value, slack = .2) {
    for (let tries = 0; tries < 5; tries++) {
      const from = await floorPosition(scene), up = from[axis] < value, gap = Math.abs(from[axis] - value);
      if (gap <= slack) return;
      const stop = value + (up ? -1 : 1) * Math.min(mobile && gap > 1 ? .5 : .17, gap * .65);
      await hold(axis === "x" ? (up ? "right" : "left") : (up ? "down" : "up"), () => page.waitForFunction(([k, inc, s]) => {
        const c = document.querySelector('svg[aria-label="Floor plan"] circle');
        const at = k === "x" ? c.cx.baseVal.value / 10 - 9 : c.cy.baseVal.value / 10 - 8;
        return inc ? at >= s : at <= s;
      }, [axis, up, stop]), gap > 1 ? 1 : .45);
      await steps(6);
    }
    assert.fail(`${axis} never settled near ${value}: ${JSON.stringify(await floorPosition(scene))}`);
  }
  async function use(label, key = "e") {
    const button = scene.getByRole("button", { name: label });
    await button.waitFor();
    if (mobile) await button.tap(); else await page.keyboard.press(key);
    await steps(30);
  }
  /** Mean colour of a canvas region, given as fractions. Decoded in the page, so no image library. */
  async function region(box, shot) {
    const png = await canvas.screenshot({ timeout });
    if (shot && shots) writeFileSync(`${shots}/${shot}-${width}.png`, png);
    return page.evaluate(async ([data, x, y, w, h]) => {
      const image = await createImageBitmap(await (await fetch("data:image/png;base64," + data)).blob());
      const [W, H] = [Math.round(w * image.width), Math.round(h * image.height)];
      const g = new OffscreenCanvas(W, H).getContext("2d");
      g.drawImage(image, -Math.round(x * image.width), -Math.round(y * image.height));
      const px = g.getImageData(0, 0, W, H).data, sum = [0, 0, 0];
      for (let i = 0; i < px.length; i++) if (i % 4 < 3) sum[i % 4] += px[i];
      return sum.map((n) => n / (W * H));
    }, [png.toString("base64"), ...box]);
  }
  try {
    assert.ok((await page.goto(origin + "/penthouse/", { waitUntil: "domcontentloaded" }))?.ok());
    await scene.and(page.locator('[data-ready="ready"][data-avatar="ready"]')).waitFor();
    await go("z", -4.8);
    const suite = page.waitForResponse((r) => r.url().endsWith("/bedroom.glb") && r.ok() !== missing);
    await use(/Suite door/); await suite; await steps(50);
    await go("x", 4.45);
    await hold("up", () => scene.getByRole("button", { name: /bedside lamp/i }).waitFor());
    await steps(20);
    if (!missing) {
      // The near pillow, clear of the player in the chase view.
      const linen = mobile ? [.7, .415, .2, .035] : [.565, .405, .065, .035];
      const off = await region(linen, "lamp-off");
      await use(/bedside lamp/i);
      const on = await region(linen, "lamp-on");
      await use(/bedside lamp/i);
      const again = await region(linen, "lamp-off-again");
      console.log(name, "pillow off/on/off", ...[off, on, again].map((c) => c.map((n) => n.toFixed(1)).join("/")));
      assert.ok(on[0] - off[0] > 5, `the lamp must warm the bed: red ${off[0].toFixed(1)} to ${on[0].toFixed(1)}`);
      assert.ok(on[0] - off[0] > on[2] - off[2] + 3, "warm, not white");
      again.forEach((n, c) => assert.ok(Math.abs(n - off[c]) < .5, "off restores the bed"));
    } else { await use(/bedside lamp/i); await use(/bedside lamp/i); }
    // Bed, lamp from the pillow, up again, and movement still answers.
    await go("z", -4.5);
    await hold("right", () => scene.getByRole("button", { name: /Lie down/ }).waitFor());
    await use(/Lie down/); await steps(30);
    assert.equal(await scene.getAttribute("data-pose"), "bed");
    await use(/Bedside lamp/, "g");
    if (shots) await region([0, 0, 1, 1], `${name}-from-bed`);
    await use(/Get up/); await steps(30);
    assert.equal(await scene.getAttribute("data-pose"), null);
    const up = await floorPosition(scene);
    await hold("left", () => page.waitForFunction((x) => document.querySelector('svg[aria-label="Floor plan"] circle').cx.baseVal.value / 10 - 9 < x - .3, up.x));
    assert.equal(sets.filter((n) => n === "bedroom").length, 1, "one bedroom request");
    assert.deepEqual(errors, []);
    console.log(`PASS ${name}: ${missing ? "the fallback bed works without the model" : "the lamp warms the bed and off restores it"}; rest, get up and walk on`);
  } catch (error) {
    console.error(name, await floorPosition(scene).catch(() => null), errors);
    if (shots) await page.screenshot({ path: `${shots}/failed-${width}.png`, timeout }).catch(() => {});
    throw error;
  } finally { await page.close(); }
}
const results = await Promise.allSettled((only ? [only] : Object.keys(VIEWS)).map(run));
await browser.close();
for (const r of results) if (r.status === "rejected") { console.error(r.reason); process.exitCode = 1; }
