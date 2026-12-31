// Run against a static export. Compare the same floor and window patches in
// fresh contexts, including a failed albedo as a negative control.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { LOUNGE_FLOOR } from "../lib/penthouse/lounge-floor.js";

const origin=process.argv[2] || "http://127.0.0.1:3017";
const dir=process.argv[3];
if(dir)mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-gpu-compositing"]});
async function capture(missing){
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  try{
    let blocked=0;
    if(missing)await page.route("**"+LOUNGE_FLOOR.maps[missing],route=>{blocked++;return route.abort();});
    await page.clock.install({time:new Date("2026-12-27T10:00:00Z")});
    await page.clock.pauseAt(new Date("2026-12-27T10:01:00Z"));
    await page.addInitScript(()=>{
      let seed=571;
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      document.addEventListener("kanda-rendered-frame",e=>window.frameProof=e.detail,true);
    });
    await page.goto(origin+"/penthouse/",{waitUntil:"networkidle"});
    const scene=page.locator('[data-engine="avante-room-step"][data-ready="ready"]');
    await scene.waitFor();
    const canvas=scene.locator("canvas").first();
    await canvas.evaluate(c=>c.dataset.measureFrames="true");
    async function step(n){for(let i=0;i<n;i++)await page.clock.fastForward(80);}
    await step(16);await page.keyboard.press("v");await step(2);
    await page.keyboard.down("Shift");await page.keyboard.down("w");await step(27);
    await page.keyboard.up("w");await page.keyboard.up("Shift");
    await page.mouse.move(284,365.5);await page.mouse.down();
    await page.mouse.move(106,478.5);await page.mouse.up();await step(4);
    const state=await canvas.evaluate(c=>({
      pose:window.frameProof.pose,buffer:[c.width,c.height],shading:c.dataset.floorShading,
      floor:c.dataset.loungeFloor,calls:window.frameProof.calls,triangles:window.frameProof.triangles
    }));
    assert.equal(await scene.getAttribute("data-zone"),"lounge");
    assert.equal(state.shading,"textured");
    assert.equal(blocked,missing?1:0);
    const label=missing||"complete";
    if(dir)await page.screenshot({path:dir+"/"+label+".png"});
    const patch=async(x,y,width,height)=>page.screenshot({clip:{x,y,width,height}});
    const floor=await patch(186,630,141,50),windowPatch=await patch(50,150,125,60);
    assert.deepEqual(errors,[]);
    console.log(label,JSON.stringify(state));
    return {state,floor,windowPatch};
  }finally{await page.close();}
}
try{
  const base=await capture(null);
  assert.equal(base.state.floor,"ready");
  for(const role of ["normal","roughness","albedo"]){
    const result=await capture(role);
    assert.deepEqual(result.state.pose,base.state.pose);
    assert.deepEqual(result.state.buffer,base.state.buffer);
    assert.ok(result.windowPatch.equals(base.windowPatch),"window control changed");
    assert.equal(result.floor.equals(base.floor),role!=="albedo",role+" changed the wrong floor pixels");
    assert.equal(result.state.floor,role==="albedo"?"fallback":"ready");
  }
}finally{await browser.close();}
