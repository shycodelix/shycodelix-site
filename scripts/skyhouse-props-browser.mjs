import assert from "node:assert/strict";
import { chromium } from "playwright";
const origin = process.argv[2] || "http://127.0.0.1:35043";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const game = '[data-engine="avante-room-step"][data-ready="ready"]';
async function hold(page,key,wait){
  await page.keyboard.down(key);
  try { await wait(); } finally { await page.keyboard.up(key); }
}
async function walkUntil(page, property, threshold, below){
  return page.waitForFunction(({axis,limit,less})=>{
    const value = document.querySelector('svg[aria-label="Floor plan"] circle')[axis].baseVal.value;
    return less ? value < limit : value > limit;
  },{axis:property,limit:threshold,less:below});
}
async function handleProp(page,scene,id,label){
  const pick = scene.getByRole("button", {name: new RegExp("Grab " + label)});
  await pick.waitFor();
  await page.keyboard.press("g");
  await scene.and(page.locator(`[data-held="${id}"]`)).waitFor();
  assert.match(await scene.getByRole("status").innerText(), new RegExp("Carrying " + label));
  await page.keyboard.press("g");
  await page.waitForFunction(() => !document.querySelector('[data-engine="avante-room-step"]').dataset.held);
  assert.match(await scene.getByRole("status").innerText(), /Placed on|Released/);
}
try{
  const page = await browser.newPage({viewport:{width:1120,height:820}});
  const scene = page.locator(game);
  const foyer = await page.goto(new URL("/penthouse/",origin).href,{waitUntil:"domcontentloaded"});
  assert.ok(foyer?.ok());
  await scene.waitFor();
  await hold(page,"w",()=>walkUntil(page,"cy",139,true));
  await hold(page,"a",()=>scene.getByRole("button",{name:/Grab valet key/}).waitFor());
  await handleProp(page,scene,"key-fob","valet key");
  const studio = await page.goto(new URL("/penthouse/?room=studio",origin).href,{waitUntil:"domcontentloaded"});
  assert.ok(studio?.ok());
  await scene.waitFor();
  await hold(page,"w",()=>walkUntil(page,"cx",144.5,false));
  await hold(page,"d",()=>scene.getByRole("button",{name:/Grab compact camera/}).waitFor());
  await handleProp(page,scene,"camera","compact camera");
  console.log("PASS played in the foyer and studio: both authored objects can be reached, picked up and released");
}finally{await browser.close();}
