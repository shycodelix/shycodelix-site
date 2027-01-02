/** Player-height captures of every playable Kanda area, for before/after review.
 *  BASE=http://127.0.0.1:3001 OUT=qa-shots node scripts/kanda-visual-tour.mjs [desktop|phone|wide] [segment...]
 *
 *  Real keys, collision, doors and camera. The clock is stepped and Math.random
 *  is seeded, so two builds reach the same pose at the same tick. Segments run
 *  in parallel. GPU=0 draws with SwiftShader instead of the machine's GPU. */
import { strict as assert } from "node:assert";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import sharp from "sharp";

const base = process.env.BASE || "http://127.0.0.1:3001", out = process.env.OUT || "tour-shots";
const query = process.env.QUERY || "", software = process.env.GPU === "0";
const [view = "desktop", ...only] = process.argv.slice(2);
const [width, height] = { desktop: [1440, 900], phone: [390, 844], wide: [844, 390] }[view];
const { PI } = Math;
mkdirSync(out, { recursive: true });

// [axis, target] walks, [/button/] presses E, "name@yaw,pitch" captures. Yaw 0 faces north.
const SEGMENTS = {
  foyer: [["shot", "foyer-arrival", 0], ["eye", "foyer-west", -PI / 2], ["x", -4.2], ["eye", "foyer-east", PI / 2], ["portrait", "portrait-front"], ["shot", "foyer-chase", -PI / 2]],
  kitchen: [["z", 2.9], ["eye", "kitchen-from-hall", -PI / 2], ["z", 5.45], ["x", -6.98], ["z", 3.89], ["eye", "kitchen-galley", 0], ["eye", "kitchen-east", PI / 2.6], ["shot", "kitchen-chase", PI / 2]],
  lounge: [["z", -1], ["eye", "lounge-from-hall", -PI / 3.4], ["z", -3.94], ["x", -2.2], ["eye", "lounge-west", -PI / 2], ["eye", "lounge-north", -0.35], ["shot", "lounge-chase", -0.6], ["use", /Sit on sofa/], ["shot", "sofa", null]],
  suite: [["z", -4.64], ["use", /Suite door/], ["x", 3.2], ["eye", "suite-door", PI / 2], ["x", 4.1], ["eye", "suite-north", 0.55], ["eye", "suite-wardrobe", 2.3], ["shot", "suite-chase", PI / 2], ["reach", "right", /Lie down/], ["use", /Lie down/], ["shot", "bed", null]],
  bath: [["z", -0.42], ["use", /Bath door/], ["x", 3], ["eye", "bath-door", PI / 2], ["x", 5.53], ["eye", "bath-vanity", PI * 0.9], ["eye", "bath-shower", 0.6], ["shot", "bath-chase", PI / 2]],
  studio: [["z", 3.8], ["use", /Room 03 studio door/], ["x", 3.2], ["eye", "studio-door", PI / 1.7], ["x", 5.4], ["eye", "studio-desk", 2.3], ["eye", "studio-shelf", 0.9], ["shot", "studio-chase", PI / 2]],
  street: [["z", 5.32], ["x", -6.36], ["eye", "lift-front", -PI / 2], ["lift", "street"]],
};

// Same idea outside: [name, yaw, ...stops to walk first]. The lift opens facing south.
const STREET = [
  ["lobby", PI], ["lobby-hall", PI, ["z", 172.2]], ["lobby-desk", -1.9, ["z", 176]], ["lobby-lift", -0.25, ["z", 180.6]],
  ["street-door", PI, ["z", 184]], ["street-tower", 0.5, ["z", 194.5]], ["street-crossing", PI, ["z", 195.5]], ["street-east", PI / 2, ["z", 200]], ["street-shops", -2.5, ["z", 206.5]],
  ["cafe-front", PI, ["z", 208.5]], ["cafe-inside", PI, ["z", 211.9]], ["street-alley", 2.5, ["z", 208.5], ["x", 153.2]], ["store-front", PI, ["x", 146]], ["store-inside", PI, ["z", 211.9]],
  ["street-machines", PI, ["z", 208.5], ["x", 139.6]], ["kiosk-front", PI, ["x", 174]],
];

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: software
  ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
  : ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const records = [];

async function tour(segment) {
  const mobile = view !== "desktop";
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
  page.setDefaultTimeout(30000);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  const home = page.locator('[data-engine="avante-room-step"]'), street = page.getByRole("dialog", { name: "Seoul street" });
  const step = async (n = 1) => { for (let i = 0; i < n; i++) await page.clock.fastForward(80); };
  let outside = false;
  const pose = () => outside ? street.locator("canvas").first().evaluate(c => c.dataset.pose.split(" ").map(Number)) : page.evaluate(() => window.lastDraw.pose);
  const wait = async (test, label, n = 150) => { for (let i = 0; i < n; i++) { if (await test()) return; await step(); await page.waitForTimeout(15); } throw Error(`timed out: ${label}`); };
  let eye = false;
  async function look(yaw) {
    // The same drag the player makes: 0.005 rad for each CSS pixel.
    for (let i = 0; i < 12; i++) {
      const at = (await pose())[3], left = Math.atan2(Math.sin(yaw - at), Math.cos(yaw - at));
      if (Math.abs(left) < 0.006) return;
      const dx = Math.max(-300, Math.min(300, left / 0.005)), x = width / 2 - dx / 2, y = height * 0.35;
      await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y); await page.mouse.up(); await step();
    }
  }
  async function camera(mode) {
    for (let i = 0; i < 3; i++) { if (await page.evaluate(() => window.lastDraw.mode) === mode) return; await page.keyboard.press("v"); await step(2); }
    throw Error(`no ${mode} view`);
  }
  async function walk(axis, target) {
    await look(0);
    const k = axis === "x" ? 0 : 2, from = (await pose())[k], sign = Math.sign(target - from);
    if (Math.abs(target - from) < 0.12) return;
    const key = axis === "x" ? (sign > 0 ? "d" : "a") : (sign > 0 ? "s" : "w");
    let last = from, stuck = 0;
    await page.keyboard.down(key);
    try {
      for (let i = 0; i < 300; i++) {
        await step(); const at = (await pose())[k];
        if (sign * (target - at) < 0.1) break;
        stuck = Math.abs(at - last) < 1e-4 ? stuck + 1 : 0; last = at;
        assert.ok(stuck < 8, `${segment}: blocked on ${axis} at ${at.toFixed(2)} towards ${target}`);
      }
    } finally { await page.keyboard.up(key); }
    await step(2);
  }
  async function shot(name, root = home) {
    await step(6);
    const info = await root.evaluate(el => { const c = el.querySelector("canvas"), s = c.dataset, d = el.tagName === "DIALOG" ? { calls: +s.calls, triangles: +s.triangles, textures: +s.textures, pose: s.pose } : window.lastDraw; return { calls: d?.calls, triangles: d?.triangles, pose: d?.pose, buffer: [c.width, c.height], textures: d?.textures, zone: el.dataset.zone }; });
    await page.screenshot({ path: `${out}/${name}-${view}.png` });
    records.push({ name, view, ...info });
    if (name === "lift-front" && view === "desktop") {
      // The sky through the top of this window is night: a pale band here is a shader fault.
      const { channels } = await sharp(await sharp(`${out}/${name}-${view}.png`).extract({ left: 600, top: 170, width: 200, height: 50 }).toBuffer()).stats();
      const bright = channels.slice(0, 3).reduce((sum, c) => sum + c.mean, 0) / 3;
      assert.ok(bright < 70, `the night sky is washed out: ${bright.toFixed(0)} of 255`);
    }
  }
  try {
    await page.clock.install({ time: new Date("2026-12-27T10:00:00Z") });
    await page.clock.pauseAt(new Date("2026-12-27T10:01:00Z"));
    await page.addInitScript(() => {
      let seed = 466; Math.random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
      document.addEventListener("kanda-rendered-frame", e => { window.lastDraw = e.detail; }, true);
    });
    await page.goto(`${base}/penthouse/${query}`, { waitUntil: "networkidle", timeout: 60000 });
    await wait(async () => await home.getAttribute("data-avatar") === "ready", "avatar");
    await home.locator("canvas").first().evaluate(c => { c.dataset.measureFrames = "true"; c.focus(); });
    await wait(() => page.evaluate(() => window.lastDraw?.source.dressingReady), "dressing");
    for (const [kind, a, b] of SEGMENTS[segment]) {
      if (kind === "x" || kind === "z") await walk(kind, a);
      else if (kind === "use") { await look(0); await wait(() => home.getByRole("button", { name: a }).isVisible(), String(a), 20); await page.keyboard.press("e"); await step(18); await page.waitForLoadState("networkidle"); await step(4); }
      else if (kind === "reach") { await look(0); await page.keyboard.down("d"); try { await wait(() => home.getByRole("button", { name: b }).isVisible(), String(b), 60); } finally { await page.keyboard.up("d"); } await step(2); }
      else if (kind === "lift") {
        await look(0); await page.keyboard.press("e"); await wait(() => street.isVisible(), "lift"); await page.waitForLoadState("networkidle");
        await wait(async () => await street.getAttribute("data-lift") === "open", "lift doors", 300);
        outside = true;
        for (const [name, yaw, ...stops] of STREET) { for (const [axis, to] of stops) await walk(axis, to); await look(yaw); await shot(name, street); }
      } else {
        await camera(kind === "eye" ? "first" : kind === "portrait" ? "portrait" : "third").catch(e => { if (b !== null) throw e; });
        if (b !== null && b !== undefined) await look(b);
        await shot(a);
        if (kind === "portrait") await camera("third");
      }
    }
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}
const names = only.length ? only : Object.keys(SEGMENTS);
const results = await Promise.allSettled(names.map(tour));
await browser.close();
writeFileSync(`${out}/tour-${view}.json`, JSON.stringify(records.sort((a, b) => a.name.localeCompare(b.name)), null, 1));
for (const r of records) console.log(`${r.name.padEnd(20)} ${String(r.calls).padStart(4)} calls ${String(r.triangles).padStart(7)} tris ${r.textures} tex`);
results.forEach((r, i) => { if (r.status === "rejected") { console.error(`FAIL ${names[i]}: ${r.reason.message.split("\n")[0]}`); process.exitCode = 1; } });
