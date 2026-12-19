import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const origin = process.argv[2] || "http://127.0.0.1:35043";
if (process.argv.includes("--static-server")) {
  const url = new URL("/media/lower-thirds.mp4", origin);
  const full = await fetch(url);
  assert.equal(full.status, 200);
  const bytes = Buffer.from(await full.arrayBuffer());
  assert.ok(bytes.length > 4);
  const head = await fetch(url, { method: "HEAD", headers: { Range: "bytes=0-3" } });
  assert.equal(head.status, 200, "Range applies only to GET");
  assert.equal(head.headers.get("content-length"), String(bytes.length));
  assert.equal(head.headers.get("accept-ranges"), "bytes");
  assert.equal((await head.arrayBuffer()).byteLength, 0);
  for (const [range, start, end] of [
    ["bytes=0-3", 0, 3],
    ["bytes=-4", bytes.length - 4, bytes.length - 1],
    [`bytes=${bytes.length - 4}-`, bytes.length - 4, bytes.length - 1],
  ]) {
    const part = await fetch(url, { headers: { Range: range } });
    assert.equal(part.status, 206, "the export server serves partial video bytes");
    assert.equal(part.headers.get("content-range"), `bytes ${start}-${end}/${bytes.length}`);
    assert.deepEqual(Buffer.from(await part.arrayBuffer()), bytes.subarray(start, end + 1));
  }
  const invalid = await fetch(url, { headers: { Range: `bytes=${bytes.length}-` } });
  assert.equal(invalid.status, 416);
  assert.equal(invalid.headers.get("content-range"), `bytes */${bytes.length}`);
  assert.equal((await invalid.arrayBuffer()).byteLength, 0);
}
const engine = process.env.LAB_BROWSER === "webkit" ? webkit : chromium;
const browser = await engine.launch({ executablePath: engine === chromium ? process.env.CHROME_PATH : undefined, headless: true });
try {
  for (const width of [1440, 390, 320]) {
    const touch = width < 500;
    const page = await browser.newPage({ viewport: { width, height: width === 320 ? 568 : 850 }, hasTouch: touch });
    const response = await page.goto(new URL("/lab/", origin).href, {waitUntil:"domcontentloaded"});
    assert.ok(response?.ok());
    // The server renders tiles before their handlers hydrate. The local clock
    // only appears once the desktop has mounted in the browser.
    await page.locator(".mb-clock time").waitFor({ state: "attached" });
    const file = page.locator('.lab-app[data-layout="desktop"] .lab-file').first();
    await file.waitFor();
    await file.focus();
    await page.keyboard.press("Enter");
    const preview = page.locator('.desk-win[data-window="preview"][data-focused="true"]');
    const close = preview.locator('[data-kind="close"]');
    await close.waitFor();
    await page.waitForFunction(() => document.activeElement?.getAttribute("data-kind") === "close",null,{timeout:3000});
    const fit = preview.getByRole("button", { name: "Fit to window" });
    assert.equal(await fit.getAttribute("aria-pressed"), "true", "Lab stills fit by default");
    const stage = preview.locator(".preview-stage");
    await page.waitForFunction(() => {
      const img = document.querySelector(".preview-stage img");
      return img?.complete && img.naturalWidth > 0;
    });
    assert.equal(await stage.evaluate((el) => {
      const picture = el.querySelector("img");
      const body = el.closest(".desk-win-body");
      return getComputedStyle(picture).objectFit === "contain" &&
        body.scrollHeight <= body.clientHeight + 1;
    }), true, "full still is visible without making the window body scroll");
    const zoom = preview.getByRole("slider", { name: "Zoom" });
    await zoom.press("End");
    assert.equal(await fit.getAttribute("aria-pressed"), "false");
    assert.ok(await stage.evaluate((el) => el.scrollWidth > el.clientWidth), "zoom still enlarges the still");
    if (touch) await fit.tap();
    else await fit.press("Enter");
    assert.equal(await fit.getAttribute("aria-pressed"), "true", "Fit restores the full frame");
    await page.keyboard.press("Escape");
    await preview.waitFor({state:"detached"});
    assert.equal(await file.evaluate(el=>el===document.activeElement),true,"focus returns to the first tile");
    // The Lab's eight tiles form one Quick Look gallery. Users can browse
    // without repeatedly closing the preview or using a select menu.
    if (touch) await file.tap();
    else await page.keyboard.press("Enter");
    const next = preview.getByRole("button", { name: "Next Lab file" });
    const previous = preview.getByRole("button", { name: "Previous Lab file" });
    const status = preview.getByRole("status").filter({ hasText: "file 1 of 8" });
    await next.waitFor({ timeout: 3000 });
    assert.equal(await page.locator(".desk").evaluate(el => el.scrollLeft), 0, "opening Quick Look cannot push the fixed Lab canvas sideways");
    assert.match(await status.innerText(), /world-spawn-dpr2\.png/);
    const galleryWindow = await preview.getAttribute("aria-label");
    await zoom.press("End");
    if (touch) {
      // Wait out the desk window's opening scale animation before measuring.
      await page.waitForFunction(() => {
        const box = document.querySelector('[aria-label="Next Lab file"]')?.getBoundingClientRect();
        return box?.width >= 44 && box.height >= 44;
      }, null, { timeout: 3000 });
      await next.tap();
    } else {
      await next.focus();
      await page.keyboard.press("Space");
      assert.equal(await next.evaluate((el) => el === document.activeElement), true, "stepping keeps keyboard focus on the arrow");
    }
    assert.equal(await preview.locator(".desk-win-title").innerText(), "studio.jpg");
    assert.notEqual(await preview.getAttribute("aria-label"), galleryWindow);
    assert.match(await preview.getByRole("status").filter({ hasText: "file 2 of 8" }).innerText(), /studio\.jpg/);
    assert.equal(await fit.getAttribute("aria-pressed"), "true", "a different gallery file starts fit");
    const step = async (button) => touch ? button.tap() : button.press("Enter");
    await step(previous);
    await step(previous);
    assert.equal(await preview.locator(".desk-win-title").innerText(), "idle.webp", "Previous wraps across the eight Lab files, not the Preview catalog");
    await step(next);
    assert.equal(await preview.locator(".desk-win-title").innerText(), "world-spawn-dpr2.png");
    await step(next);
    await step(next);
    await step(next);
    const galleryVideo = preview.locator(".preview-stage video");
    await galleryVideo.waitFor();
    assert.equal(await galleryVideo.evaluate((el) => el.paused && el.currentTime === 0), true, "reaching a clip through the gallery does not autoplay");
    await step(next);
    await galleryVideo.waitFor({state:"detached"});
    await step(previous);
    await galleryVideo.waitFor();
    assert.equal(await galleryVideo.evaluate((el) => el.paused && el.currentTime === 0), true, "returning to the clip starts paused");
    if (touch) await close.tap();
    else await page.keyboard.press("Escape");
    await preview.waitFor({state:"detached"});
    assert.equal(await file.evaluate(el=>el===document.activeElement),true,"after browsing, focus still returns to the tile that opened the preview");

    const second = page.locator('.lab-app[data-layout="desktop"] .lab-file').nth(1);
    await page.keyboard.press("Tab");
    assert.equal(await second.evaluate(el=>el===document.activeElement),true,"Tab continues to the next file");
    const name = await second.locator(".lab-name").innerText();
    await page.keyboard.press("Enter");
    assert.equal(await preview.locator(".desk-win-title").innerText(),name);
    await close.click();
    assert.equal(await second.evaluate(el=>el===document.activeElement),true,"clicking Close returns focus too");
    const clip = page.getByRole("button", { name: /^lower-thirds\.mp4/ });
    if (touch) await clip.tap();
    else {
      await clip.focus();
      await page.keyboard.press("Enter");
      await page.waitForFunction(() => document.activeElement?.getAttribute("data-kind") === "close", null, { timeout: 3000 });
    }
    const video = preview.locator(".preview-stage video");
    await video.waitFor();
    assert.equal(await video.evaluate((el) => el.controls && el.paused && getComputedStyle(el).objectFit === "contain"), true, "video fits, keeps controls and does not autoplay");
    if (width === 1440) {
      await page.waitForFunction(() => document.querySelector(".preview-stage video")?.readyState >= 2);
      const seek = preview.getByRole("slider", { name: "Seek in lower-thirds.mp4" });
      const play = preview.getByRole("button", { name: "Play lower-thirds.mp4" });
      const pause = preview.getByRole("button", { name: "Pause lower-thirds.mp4" });
      const isFocused = (locator) => locator.evaluate((el) => el === document.activeElement);
      const position = () => preview.evaluate((el) => [el.style.left, el.style.top]);
      const initial = await position();
      await page.keyboard.press("ArrowRight");
      assert.notDeepEqual(await position(), initial, "arrows still move the window from its chrome");
      const before = await position();

      await page.keyboard.press("Shift+Tab");
      assert.equal(await isFocused(seek), true, "reverse wrap stays inside Quick Look and reaches Seek");
      await page.keyboard.press("ArrowRight");
      await page.waitForFunction(() => document.querySelector(".preview-stage video")?.currentTime > 0.1);
      assert.deepEqual(await position(), before, "seeking does not move the Quick Look window");
      const seeked = await video.evaluate((el) => el.currentTime);

      await page.keyboard.press("Shift+Tab");
      assert.equal(await isFocused(play), true, "Play is reachable by keyboard");
      await page.keyboard.press("Space");
      await page.waitForFunction((time) => {
        const el = document.querySelector(".preview-stage video");
        return el && !el.paused && el.currentTime > time + 0.1;
      }, seeked);
      assert.equal(await isFocused(pause), true, "playback keeps focus on the button, now labeled Pause");
      await page.keyboard.press("Space");
      await page.waitForFunction(() => document.querySelector(".preview-stage video")?.paused);
      await page.keyboard.press("Tab");
      assert.equal(await isFocused(seek), true, "forward navigation reaches Seek");
      await page.keyboard.press("Tab");
      assert.equal(await isFocused(close), true, "forward wrap returns to Close rather than the dock");

      const picker = preview.getByRole("combobox", { name: "Media file" });
      const clipSource = await picker.inputValue();
      await picker.selectOption({ label: "studio.jpg" });
      await video.waitFor({ state: "detached" });
      assert.equal(await seek.count(), 0, "stills do not show playback controls");
      await picker.selectOption(clipSource);
      await page.waitForFunction(() => {
        const el = document.querySelector(".preview-stage video");
        return el && el.readyState >= 2 && el.paused && el.currentTime === 0;
      });
      await close.focus();

      for (let stop = 0; stop < 10 && !(await isFocused(video)); stop += 1) {
        await page.keyboard.press("Tab");
      }
      assert.equal(await isFocused(video), true, "the browser's own media controls remain reachable");
      const nativeBefore = await video.evaluate((el) => el.currentTime);
      await page.keyboard.press("ArrowRight");
      if (engine === chromium) {
        await page.waitForFunction((time) => document.querySelector(".preview-stage video")?.currentTime > time, nativeBefore);
      }
      assert.deepEqual(await position(), before, "native video arrows do not reach the window shortcut");
      await page.keyboard.press("Escape");
      await preview.waitFor({ state: "detached" });
    } else {
      await close.tap();
    }
    assert.equal(await clip.evaluate((el) => el === document.activeElement), true, "video returns focus to its file");
    await page.close();
    console.log(`PASS ${engine.name()} ${width}px: Lab fits media and returns focus${width === 1440 ? ", with keyboard play, pause, and seek" : " after touch"}`);
  }
  // A fresh desktop leaves both tiles exposed beside the singleton Quick Look.
  // This exercises desktop tile clicks, not the in-window media picker.
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await desktop.goto(new URL("/lab/", origin).href, { waitUntil: "domcontentloaded" });
  await desktop.locator(".mb-clock time").waitFor({ state: "attached" });
  const idle = desktop.getByRole("button", { name: /^idle\.webp/ });
  const boom = desktop.getByRole("button", { name: /^boom-team\.jpg/ });
  const window = desktop.locator('.desk-win[data-window="preview"]');
  const fit = window.getByRole("button", { name: "Fit to window" });
  await idle.click({ timeout: 3000 });
  await window.getByRole("slider", { name: "Zoom" }).press("End");
  assert.equal(await fit.getAttribute("aria-pressed"), "false");
  await boom.click({ timeout: 3000 });
  assert.equal(await window.locator(".desk-win-title").innerText(), "boom-team.jpg");
  assert.equal(await fit.getAttribute("aria-pressed"), "true");
  await idle.click({ timeout: 3000 });
  assert.equal(await window.locator(".desk-win-title").innerText(), "idle.webp");
  assert.equal(await fit.getAttribute("aria-pressed"), "true", "a desktop tile re-opened after an external switch must not restore stale zoom");
  await window.locator('[data-kind="close"]').click();
  assert.equal(await idle.evaluate(el=>el===document.activeElement), true, "closing after external switching focuses the latest opening tile");
  await desktop.close();
  console.log(`PASS ${engine.name()} 1440px: external Lab tile switches reopen fit and restore focus`);
} finally { await browser.close(); }
