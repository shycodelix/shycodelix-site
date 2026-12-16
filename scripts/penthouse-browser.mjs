import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const origin=process.argv[2]||"http://127.0.0.1:35043";
const folder=process.argv[3];
if(folder)mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  for(const width of [1440,390]){
    const page=await browser.newPage({viewport:{width,height:width===1440?900:820}});
    const response=await page.goto(new URL("/penthouse/",origin).href,{waitUntil:"domcontentloaded"});
    assert.ok(response?.ok(),"the standalone penthouse loads");
    const scene=page.locator('[data-engine="avante-room-step"]');
    await scene.waitFor({state:"visible"});
    await scene.and(page.locator('[data-ready="ready"][data-avatar="ready"]')).waitFor({state:"visible",timeout:30000});
    const cursor=scene.locator("svg circle");
    const start=Number(await cursor.getAttribute("cy"));
    if(folder)await page.screenshot({path:join(folder,`entry-${width}.png`)});
    if(width===390){
      const button=scene.getByRole("button",{name:"Forward"});
      await button.focus();await page.keyboard.down("Space");
    }else await page.keyboard.down("w");
    await page.waitForFunction((from)=>Number(document.querySelector('[data-engine="avante-room-step"] svg circle')?.getAttribute('cy'))<from-6,start);
    await page.keyboard.up(width===390?"Space":"w");
    await scene.getByRole("button",{name:"View: Chase"}).click();
    await scene.getByRole("button",{name:"View: Eye"}).waitFor({state:"visible"});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"the scene does not overflow the page");
    if(folder)await page.screenshot({path:join(folder,`eye-${width}.png`)});
    await scene.getByRole("button",{name:"View: Eye"}).click();
    await scene.getByRole("button",{name:"View: Portrait"}).waitFor({state:"visible"});
    if(folder)await page.screenshot({path:join(folder,`portrait-${width}.png`)});
    console.log(`PASS ${width}: real CC0 rig, Avante step movement, chase/eye/portrait views and no horizontal overflow`);
    await page.close();
  }
  const desk=await browser.newPage({viewport:{width:1440,height:900}});
  const deskResponse=await desk.goto(new URL("/play/?app=openworld",origin).href,{waitUntil:"domcontentloaded"});
  assert.ok(deskResponse?.ok(),"the original Room 07 launcher is still live");
  const studio=desk.locator('[data-engine="avante-room-step"][data-zone="studio"]');
  await studio.and(desk.locator('[data-ready="ready"]')).waitFor({state:"visible",timeout:30000});
  await desk.keyboard.down("w");
  const archiveButton=studio.getByRole("button",{name:/Open the original Room 07/});
  await archiveButton.waitFor({state:"visible",timeout:12000});
  await desk.keyboard.up("w");
  await archiveButton.click();
  const archive=studio.getByRole("dialog",{name:"Original Room 07 studio archive"});
  await archive.waitFor({state:"visible"});
  await archive.getByRole("button",{name:"Return to penthouse"}).click();
  await archive.waitFor({state:"hidden"});
  assert.equal(await studio.getAttribute("data-zone"),"studio");
  console.log("PASS Room 07 launcher: shared studio, in-game archive, and return");
  await desk.close();
}finally{await browser.close();}
