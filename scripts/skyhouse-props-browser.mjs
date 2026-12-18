import assert from "node:assert/strict";
import { chromium } from "playwright";
const origin = process.argv[2] || "http://127.0.0.1:35043";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const game = '[data-engine="avante-room-step"]';
const mobile=process.env.KANDA_PHOTO_MOBILE==="1";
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
async function handleProp(page,scene,id,label,whileHeld){
  const pick = scene.getByRole("button", {name: new RegExp("Grab " + label)});
  await pick.waitFor();
  await page.keyboard.press("g");
  await scene.and(page.locator(`[data-held="${id}"]`)).waitFor();
  assert.match(await scene.locator("footer").getByRole("status").innerText(), new RegExp("Carrying " + label));
  await whileHeld?.();
  await page.keyboard.press("g");
  await page.waitForFunction(() => !document.querySelector('[data-engine="avante-room-step"]').dataset.held);
  assert.match(await scene.locator("footer").getByRole("status").innerText(), /Placed on|Released/);
}
try{
  const page = await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1120,height:820},hasTouch:mobile,isMobile:mobile});
  const scene = page.locator(game);
  const foyer = await page.goto(new URL("/penthouse/",origin).href,{waitUntil:"domcontentloaded"});
  assert.ok(foyer?.ok());
  await page.locator(game+'[data-ready="ready"]').waitFor();
  await hold(page,"w",()=>walkUntil(page,"cy",139,true));
  await hold(page,"a",()=>scene.getByRole("button",{name:/Grab valet key/}).waitFor());
  await handleProp(page,scene,"key-fob","valet key");
  const studio = await page.goto(new URL("/penthouse/?room=studio",origin).href,{waitUntil:"domcontentloaded"});
  assert.ok(studio?.ok());
  await page.locator(game+'[data-ready="ready"]').waitFor();
  await hold(page,"w",()=>walkUntil(page,"cx",144.5,false));
  await hold(page,"d",()=>scene.getByRole("button",{name:/Grab compact camera/}).waitFor());
  await handleProp(page,scene,"camera","compact camera",async()=>{
    const shutter=scene.getByRole("button",{name:/Take photo/});
    const download=scene.getByRole("link",{name:"Save photo"});
    await shutter.waitFor({timeout:3500});
    await page.keyboard.press("v");
    if(mobile)await shutter.tap();
    else await page.keyboard.press("p");
    await download.waitFor();
    const shot=await download.evaluate(async link=>{
      const blob=await (await fetch(link.href)).blob();
      const image=await createImageBitmap(blob);
      const sample=document.createElement("canvas");
      sample.width=24;sample.height=24;
      const ctx=sample.getContext("2d");
      ctx.drawImage(image,0,0,24,24);
      const colors=new Set();
      const pixels=ctx.getImageData(0,0,24,24).data;
      for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]===255)colors.add(pixels.slice(i,i+3).join());
      return {type:blob.type, width:image.width, colors:colors.size, name:link.download};
    });
    assert.equal(shot.type,"image/png");
    assert.ok(shot.width>=200 && shot.colors>25,JSON.stringify(shot));
    assert.match(shot.name,/^kanda-afterlight-.*\.png$/);
    // The camera's in-memory photo must never be prefetched as a site route.
    const photo = new URL(await download.getAttribute("href"));
    assert.equal(photo.protocol, "blob:");
    const route = new URL(photo.pathname).pathname;
    const requests = [];
    page.on("request", req => {
      const url = new URL(req.url());
      if (url.origin === photo.origin && url.pathname.startsWith(route)) requests.push(url.pathname);
    });
    const file=page.waitForEvent("download");
    await download.click();
    assert.equal((await file).suggestedFilename(),shot.name);

    const prev=await download.getAttribute("href");
    if(mobile)await shutter.tap();
    else await shutter.click();
    await page.waitForFunction(previous=>document.querySelector('a[download^="kanda-afterlight-"]').href!==previous,prev);
    await page.evaluate(()=>{
      const gl=document.querySelector('[data-engine="avante-room-step"] canvas').getContext("webgl2");
      const ext=gl.getExtension("WEBGL_lose_context");
      ext.loseContext();
    });
    await page.waitForFunction(()=>document.querySelector('[data-engine="avante-room-step"]').dataset.ready==="map");
    assert.equal(await shutter.isEnabled(),false);
    const before=await download.getAttribute("href");
    await page.keyboard.press("p");
    assert.equal(await download.getAttribute("href"),before);
    assert.deepEqual(requests, [], "Saving a local photo should not request a page");
  });
  assert.equal(await scene.getByRole("button",{name:/Take photo/}).count(),0);
  console.log("PASS "+(mobile?"mobile touch":"desktop keyboard")+": original props picked up and released; nonblank PNG downloaded; map mode blocks shutter");
}finally{await browser.close();}
