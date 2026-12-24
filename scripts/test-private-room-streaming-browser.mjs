// R-330: trace actual cold model requests, independent of camera view.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const origin = (process.argv[2] || "http://127.0.0.1:35043").replace(/\/$/, "");
const shots = process.argv[3];
if (shots) mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined,
  headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const publicRooms = ["entry", "kitchen", "lounge"];
const targetRoom = request => /\/assets\/skyhouse\/(entry|kitchen|lounge|bedroom|bath|studio)\.glb$/.exec(new URL(request.url()).pathname)?.[1];
const timeout = 120000;
const reports = [], failures = [];

function trace(page) {
  const requests = [], finished = [], failed = [], pending = new Set();
  let peak = 0, changed = Date.now();
  page.on("request", r => {
    const name = targetRoom(r); if (!name) return;
    requests.push(name); pending.add(r); peak = Math.max(peak, pending.size); changed = Date.now();
  });
  page.on("requestfinished", r => {
    const name = targetRoom(r); if (!name) return;
    finished.push(name); pending.delete(r); changed = Date.now();
  });
  page.on("requestfailed", r => {
    const name = targetRoom(r); if (!name) return;
    failed.push(`${name}: ${r.failure()?.errorText}`); pending.delete(r); changed = Date.now();
  });
  page.on("response", r => {
    const name = targetRoom(r.request()); if (name && r.status() >= 400) failed.push(`${name}: HTTP ${r.status()}`);
  });
  async function quiet(expected) {
    const end = Date.now() + timeout;
    while (!expected.every(name => finished.includes(name)) || pending.size || Date.now() - changed < 1500) {
      if (failed.length || Date.now() > end) throw new Error(`room set did not settle: ${JSON.stringify({ requests, finished, failed, pending: pending.size })}`);
      await page.waitForTimeout(150);
    }
  }
  return { quiet, snapshot: () => ({ requests: [...requests], finished: [...finished], failed: [...failed], peak }) };
}
function checkNames(report, expected) {
  try {
    assert.deepEqual([...report.requests].sort(), [...expected].sort(), `${report.width} ${report.phase}: exact room request names and counts`);
    assert.deepEqual([...report.finished].sort(), [...expected].sort());
    assert.deepEqual(report.failed, []);
    assert.ok(report.peak <= 2, "at most two modeled room downloads in flight (network observation)");
  } catch (e) { failures.push(e.message); }
}
async function position(scene) {
  return scene.locator('svg[aria-label="Floor plan"] circle').evaluate(el => ({ x: el.cx.baseVal.value / 10 - 9, z: el.cy.baseVal.value / 10 - 8 }));
}
async function drawAfter(page, scene) {
  const before = Number(await scene.getAttribute("data-frames"));
  await page.waitForFunction(n => {
    const el = document.querySelector('[data-engine="avante-room-step"][data-ready="ready"]');
    return Number(el?.dataset.frames) > n && Number(el?.querySelector("canvas")?.dataset.calls) > 0;
  }, before, { timeout });
}
async function openCold(width, studio) {
  const mobile = width === 390;
  const page = await browser.newPage({ viewport: { width, height: mobile ? 820 : 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
  const monitor = trace(page), errors = [];
  page.on("pageerror", e => errors.push(String(e)));
  try {
    const response = await page.goto(`${origin}/penthouse/${studio ? "?room=studio" : ""}`, { waitUntil: "domcontentloaded", timeout });
    assert.ok(response?.ok());
    const scene = page.locator('[data-engine="avante-room-step"][data-ready="ready"]');
    await scene.waitFor({ timeout });
    assert.equal(await scene.getAttribute("data-zone"), studio ? "studio" : "entry");
    async function checkpoint(phase, expected) {
      await monitor.quiet(expected); await drawAfter(page, scene); await monitor.quiet(expected);
      if (shots) await page.screenshot({ path: join(shots, `${phase}-${width}.png`) });
      const at = await position(scene);
      const report = { width, phase, position: at, ...monitor.snapshot() };
      reports.push(report); console.log(JSON.stringify(report)); checkNames(report, expected);
      return at;
    }
    const expected = studio ? ["studio"] : publicRooms;
    const at = await checkpoint(studio ? "studio" : "foyer", expected);
    for (const [from, to] of [["Chase", "Eye"], ["Eye", "Portrait"], ["Portrait", "Chase"]]) {
      const button = scene.getByRole("button", { name: `View: ${from}` });
      if (mobile) await button.tap(); else await button.click();
      await scene.getByRole("button", { name: `View: ${to}` }).waitFor({ timeout });
      await drawAfter(page, scene);
    }
    assert.deepEqual(await checkpoint(studio ? "studio-views" : "foyer-views", expected), at, "camera mode changes preserve player coordinates");
    if (!studio) {
      const aim = () => page.waitForFunction(() => document.querySelector('[data-engine="avante-room-step"]')?.dataset.target === "Room 03 studio door", null, { timeout });
      if (mobile) {
        const session = await page.context().newCDPSession(page);
        const {x,y,width:w,height:h} = await scene.getByRole("button", { name: "Forward", exact: true }).boundingBox();
        await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x+w/2, y: y+h/2 }] });
        try { await aim(); } finally { await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
        await session.detach();
      } else {
        await scene.locator("canvas").focus();
        await page.keyboard.down("w"); try { await aim(); } finally { await page.keyboard.up("w"); }
      }
      await scene.and(page.locator('[data-gait="idle"]')).waitFor({ timeout });
      const door = scene.getByRole("button", { name: /Room 03 studio door/ });
      await door.waitFor({ timeout });
      const before = await checkpoint("studio-door-closed", publicRooms);
      if (mobile) await door.tap(); else { await scene.locator("canvas").focus(); await page.keyboard.press("e"); }
      await scene.getByRole("status").filter({hasText:"Door opening"}).waitFor({ timeout });
      const after = await checkpoint("studio-door-open", [...publicRooms, "studio"]);
      assert.deepEqual(after, before, "opening the door at use distance does not move the player");
    }
    assert.deepEqual(errors, []);
  } catch (e) { failures.push(`${width} ${studio ? "studio" : "foyer"}: ${e.message}`); }
  finally { await page.close(); }
}
try {
  for (const width of [390, 1440]) { await openCold(width, false); await openCold(width, true); }
} finally { await browser.close(); }
console.log(JSON.stringify({ origin, reports, failures }));
assert.deepEqual(failures, [], "R-330 cold browser trace failed");
