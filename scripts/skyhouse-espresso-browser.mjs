import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const origin = process.argv[2] || "http://127.0.0.1:3416";
const output = process.argv[3];
if (output) mkdirSync(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  for (const width of [1440,390]) {
    const touch=width===390;
    const page=await browser.newPage({viewport:{width,height:touch?820:900},isMobile:touch,hasTouch:touch});
    await page.goto(origin+"/penthouse/",{waitUntil:"domcontentloaded"});
    const game=page.locator('[data-ready="ready"][data-engine="avante-room-step"]');
    await game.waitFor();
    const pointer=await page.context().newCDPSession(page);
    async function walk(dir,key,axis,target,increment) {
      if(touch){
        const b=await game.locator(`[data-direction="${dir}"]`).boundingBox();
        await pointer.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
      }else await page.keyboard.down(key);
      try{
        await page.waitForFunction(([a,x,inc])=>{
          const dot=document.querySelector('svg[aria-label="Floor plan"] circle');
          const n=a==="x"?dot.cx.baseVal.value/10-9:dot.cy.baseVal.value/10-8;
          return inc?n>=x:n<=x;
        },[axis,target,increment],{timeout:60000});
      }finally{
        if(touch)await pointer.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
        else await page.keyboard.up(key);
      }
    }
    const action=name=>game.getByRole("button",{name});
    const use=async name=>touch?action(name).tap():action(name).click();
    const phase=p=>game.and(page.locator(`[data-espresso="${p}"]`)).waitFor();
    // Approach from the lounge so the dining set does not block the path.
    await walk("up","w","z",.05,false);
    await walk("left","a","x",-4.92,false);
    await walk("down","s","z",.68,true);
    await use(/^Brew an espresso/);
    await phase("brewing");
    assert.equal(await game.getAttribute("data-inspect"),"espresso");
    await phase("ready");
    assert.match(await game.getByRole("status").textContent(),/Espresso poured/);
    if(output)await page.screenshot({path:join(output,`espresso-${width}.png`)});
    await use(/^Clear espresso/);
    await phase("idle");
    await use(/^Brew an espresso/);
    await phase("brewing");
    await use(/^Cancel espresso/);
    await phase("idle");
    assert.match(await game.getByRole("status").textContent(),/Espresso canceled/);
    console.log(`${width}: approach, close-up, brew, ready, clear and cancel passed`);
    await page.close();
  }
}finally{
  await browser.close();
}
