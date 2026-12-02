import { chromium } from "playwright";

/* ---------------------------------------------------------------------------
   The motion contract, checked.

   Two decisions have no test and both are load-bearing: the reader never reduces
   its motion, and the desktop always skips the boot under reduced motion. This
   visits both with `reducedMotion: "reduce"` and fails when either flips.
   --------------------------------------------------------------------------- */

const base = process.env.BASE || "http://127.0.0.1:3001";
const checks = [];
const check = (name, ok, detail = "") => checks.push({ name, ok, detail });

const browser = await chromium.launch();
try {
  const reader = await browser.newPage({ reducedMotion: "reduce" });
  await reader.goto(`${base}/`, { waitUntil: "domcontentloaded" });
  await reader.waitForTimeout(900);

  const motion = await reader.evaluate(() => document.documentElement.getAttribute("data-rd-motion"));
  check("the reader keeps data-rd-motion=full under reduced motion", motion === "full", `got ${motion}`);

  const scroll = await reader.evaluate(() => typeof window.__rdScrollTo === "function");
  check("the reader's Lenis handle is published", scroll);

  const field = await reader.evaluate(() => {
    const canvas = document.querySelector(".page.rd canvas");
    return !!canvas && canvas.width > 0 && canvas.height > 0;
  });
  check("the reader's field canvas is drawn", field);

  const desktop = await browser.newPage({ reducedMotion: "reduce" });
  await desktop.goto(`${base}/os/desktop/`, { waitUntil: "domcontentloaded" });
  await desktop.waitForTimeout(700);
  const booting = await desktop.evaluate(() => !!document.querySelector(".boot"));
  check("reduced motion skips the boot screen", !booting);
  const desk = await desktop.evaluate(() => !!document.querySelector(".desk[data-pixel='8bit']"));
  check("the desktop renders with the boot skipped", desk);
} finally {
  await browser.close();
}

let failed = 0;
for (const item of checks) {
  console.log(`${item.ok ? "ok  " : "FAIL"} ${item.name}${item.ok || !item.detail ? "" : ` (${item.detail})`}`);
  if (!item.ok) failed += 1;
}
if (failed) {
  console.error(`${failed} motion check${failed === 1 ? "" : "s"} failed`);
  process.exit(1);
}
console.log(`${checks.length} motion checks passed`);
