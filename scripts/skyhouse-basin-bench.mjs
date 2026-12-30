// node scripts/skyhouse-basin-bench.mjs http://127.0.0.1:3000 [390|1440]
// Run against one static export at a time. Compare revisions in ABBA order.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { sampleRenderedFrames } from "./lib/rendered-frames.mjs";
import { stickPoint } from "./lib/touch-stick.mjs";

const origin = process.argv[2];
const width = Number(process.argv[3] ?? 1440);
assert.ok(width === 390 || width === 1440);
const mobile = width === 390;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-gpu-compositing"],
});
try {
  const page = await browser.newPage({
    viewport: { width, height: mobile ? 844 : 900 }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile,
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const build = await page.request.get(new URL("/build.json", origin).href);
  assert.ok(build.ok());
  const { commit } = await build.json();
  assert.match(commit, /^[0-9a-f]{40}$/);

  // Pace only the approach. No simulation writes, clock replacement or GL interception.
  await page.addInitScript(() => {
    let seed = 571, id = 0, time = 0;
    Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const request = window.requestAnimationFrame, cancel = window.cancelAnimationFrame;
    const queue = new Map();
    window.requestAnimationFrame = fn => { queue.set(++id, fn); return id; };
    window.cancelAnimationFrame = key => queue.delete(key);
    window.advance = () => {
      time += 80;
      for (const key of [...queue.keys()]) {
        const fn = queue.get(key);
        queue.delete(key);
        fn?.(time);
      }
    };
    window.release = () => {
      window.requestAnimationFrame = request;
      window.cancelAnimationFrame = cancel;
      for (const fn of queue.values()) window.requestAnimationFrame(fn);
      queue.clear();
    };
  });
  await page.goto(new URL("/penthouse/", origin).href, { waitUntil: "networkidle", timeout: 90000 });
  const scene = page.locator('[data-engine="avante-room-step"]');
  const canvas = scene.locator("canvas").first();
  async function step(n) {
    for (let i = 0; i < n; i++) await page.evaluate(() => window.advance());
  }
  for (let i = 0; i < 100 && await scene.getAttribute("data-ready") !== "ready"; i++) {
    await step(1);
    await page.waitForTimeout(100);
  }
  assert.equal(await scene.getAttribute("data-ready"), "ready");
  await canvas.evaluate(c => {
    c.dataset.measureFrames = "true";
    c.addEventListener("kanda-rendered-frame", e => { window.pose = e.detail.pose; });
  });
  const session = await page.context().newCDPSession(page);
  async function use(label, key = "e") {
    const button = scene.getByRole("button", { name: label });
    assert.ok(await button.isVisible(), String(label));
    if (!mobile) return page.keyboard.press(key);
    const rect = await button.boundingBox();
    await page.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2);
  }
  async function walk(key, direction, axis, goal) {
    const position = () => page.evaluate(i => window.pose[i], axis);
    if (mobile) {
      const point = await stickPoint(scene, direction);
      await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ ...point, id: 2 }] });
    } else await page.keyboard.down(key);
    const sign = Math.sign(goal - await position());
    for (let i = 0; i < 80 && sign * (goal - await position()) >= .145; i++) await step(1);
    if (mobile) await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    else await page.keyboard.up(key);
    await step(2);
    assert.ok(Math.abs(goal - await position()) < .17, "route blocked");
  }
  await step(16);
  if (mobile) await use(/Jog/);
  else await page.keyboard.down("Shift");
  await use(/View:/, "v");
  await step(2);
  await walk("w", "up", 2, -.45);
  await use(/Bath door/);
  await step(11);
  await walk("d", "right", 0, 5.90);
  if (!mobile) await page.keyboard.up("Shift");
  for (const [dx, dy] of [[155,0],[155,0],[155,0],[155,0],[0,45],[0,45],[0,45],[8,18]]) {
    const x = (width - dx) / 2, y = (page.viewportSize().height - dy) / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy);
    await page.mouse.up();
    if (dy) await step(1);
  }
  await step(4);
  await use(/Run basin tap/);
  await step(6);
  assert.equal(await scene.getAttribute("data-target"), "Stop basin tap");
  const graphics = await canvas.evaluate(c => {
    const gl = c.getContext("webgl2"), ext = gl.getExtension("WEBGL_debug_renderer_info");
    delete c.dataset.measureFrames;
    window.release();
    return { renderer: gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
      buffer: [c.width, c.height], dpr: devicePixelRatio };
  });
  const result = await canvas.evaluate(sampleRenderedFrames, {
    mode: "first", warmup: 10, samples: 50, deadline: 150000,
  });
  assert.equal(await scene.getAttribute("data-target"), "Stop basin tap");
  assert.deepEqual(errors, []);
  const sorted = [...result.intervals].sort((a,b) => a-b);
  console.log(JSON.stringify({ commit, width, browser: browser.version(), ...graphics, ...result,
    p50: (sorted[24]+sorted[25])/2, p95: sorted[47] }));
} finally {
  await browser.close();
}
