import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.argv[2] || "http://127.0.0.1:35043";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true });
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({viewport:{ width, height: 850 }});
    const response = await page.goto(new URL("/lab/", origin).href, {waitUntil:"domcontentloaded"});
    assert.ok(response?.ok());
    const file = page.locator('.lab-app[data-layout="desktop"] .lab-file').first();
    await file.waitFor();
    await file.focus();
    await page.keyboard.press("Enter");
    const preview = page.locator('.desk-win[data-window="preview"][data-focused="true"]');
    const close = preview.locator('[data-kind="close"]');
    await close.waitFor();
    await page.waitForFunction(() => document.activeElement?.getAttribute("data-kind") === "close",null,{timeout:3000});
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
    await page.close();
    console.log(`PASS ${width}px: keyboard opens Lab Preview and both close methods return focus to the file`);
  }
} finally { await browser.close(); }
