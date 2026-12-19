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
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 850 }, hasTouch: width === 390 });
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
    if (width === 390) await fit.tap();
    else await fit.press("Enter");
    assert.equal(await fit.getAttribute("aria-pressed"), "true", "Fit restores the full frame");
    await page.keyboard.press("Escape");
    await preview.waitFor({state:"detached"});
    assert.equal(await file.evaluate(el=>el===document.activeElement),true,"focus returns to the first tile");
    const second = page.locator('.lab-app[data-layout="desktop"] .lab-file').nth(1);
    await page.keyboard.press("Tab");
    assert.equal(await second.evaluate(el=>el===document.activeElement),true,"Tab continues to the next file");
    const name = await second.locator(".lab-name").innerText();
    await page.keyboard.press("Enter");
    assert.equal(await preview.locator(".desk-win-title").innerText(),name);
    await close.click();
    assert.equal(await second.evaluate(el=>el===document.activeElement),true,"clicking Close returns focus too");
    const clip = page.getByRole("button", { name: /^lower-thirds\.mp4/ });
    if (width === 390) await clip.tap();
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
} finally { await browser.close(); }
