// Walk the exported home using Chromium input. No world state is injected.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {floorPosition} from "./lib/open-world.mjs";
const origin=process.argv[2]||"http://127.0.0.1:3425", folder=process.argv[3];
if(folder)mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  for(const width of (Number(process.argv[4])?[Number(process.argv[4])]:[390,900])){
    const mobile=width===390;
    const page=await browser.newPage({viewport:{width,height:mobile?820:660},hasTouch:mobile,isMobile:mobile});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const session=await page.context().newCDPSession(page);
    const scene=page.locator('[data-engine="avante-room-step"][data-avatar="ready"]');
    const shot=async name=>{if(folder)await page.screenshot({path:folder+"/"+name+"-"+width+".png",timeout:60000});};
    const delay=async steps=>{
      const goal=Number(await scene.getAttribute("data-steps"))+steps;
      await page.waitForFunction(n=>+document.querySelector("[data-steps]").dataset.steps>=n,goal,{timeout:65000});
    };
    const visit=async()=>{
      await page.goto(origin+"/penthouse/");
      await scene.waitFor();
      await delay(8);
    };
    async function hold(dir,until){
      const key={up:"w",down:"s",left:"a",right:"d"}[dir];
      const send=(type,touchPoints=[])=>session.send("Input.dispatchTouchEvent",{type,touchPoints});
      if(mobile){
        const b=await scene.locator('[data-direction="'+dir+'"]').boundingBox();
        await send("touchStart",[{x:b.x+b.width/2,y:b.y+b.height/2}]);
      }else await page.keyboard.down(key);
      try{await until();}
      finally{if(mobile)await send("touchEnd");else await page.keyboard.up(key);}
    }
    async function go(axis,value){
      const from=await floorPosition(scene);
      console.log(width,"walk",from,"toward",axis,value);
      if(Math.abs(from[axis]-value)<.18)return;
      const inc=from[axis]<value;
      const dir=axis==="x"?(inc?"right":"left"):(inc?"down":"up");
      // Leave braking room for touchEnd to reach the next simulation frame.
      const aisle=from.x < -6.36 && value>.2 && value<4.68;
      const lead=mobile?(aisle?.32:.52):.17;
      const goal=value+(inc?-1:1)*Math.min(lead,Math.abs(from[axis]-value)*.65);
      await hold(dir,()=>page.waitForFunction(([key,increasing,stop])=>{
        const c=document.querySelector('svg[aria-label="Floor plan"] circle');
        const pos=key==="x"?c.cx.baseVal.value/10-9:c.cy.baseVal.value/10-8;
        return increasing?pos>=stop:pos<=stop;
      },[axis,inc,goal],{timeout:60000}));
    }
    async function use(name,key="e"){
      const button=scene.getByRole("button",{name});
      await button.waitFor({timeout:6000});
      if(mobile)await button.tap();
      else if(key==="mouse")await button.click();
      else await page.keyboard.press(key);
      await delay(9);
    }
    try{
      const prep = page.waitForResponse(r=>r.url().endsWith("/assets/skyhouse/prep.glb") && r.ok(), {timeout:60000});
      await visit();
      await prep;
      await go("x",-6.98);await go("z",3.89);
      await use(/Open fridge/);await delay(40);await shot("fridge");
      await use(/Grab meal/,"g");await shot("empty-shelf");
      assert.equal(await scene.getAttribute("data-held"),"meal");
      await use(/Close fridge/);await delay(40);
      await go("z",2.73);
      await use(/Open microwave/);await delay(45);
      await use(/Put meal inside/);
      assert.equal(await scene.getAttribute("data-meal"),"oven");
      await shot("loaded");
      await use(/Start · 8s/,"mouse");
      await scene.getByRole("button",{name:/Heating/}).waitFor();
      await delay(60);await shot("cooking");
      await page.waitForSelector('[data-hot="true"]',{timeout:110000});
      await use(/Open microwave/);await delay(45);await shot("ready");await use(/Take hot meal/);
      assert.equal(await scene.getAttribute("data-held"),"meal");
      await use(/Close microwave/);
      await go("z",3.72);await use(/Open fridge/);await delay(43);
      await use(/Store meal/,"g");
      assert.equal(await scene.getAttribute("data-meal"),"fridge");
      await use(/Close fridge/);await delay(42);
      assert.equal(await scene.getAttribute("data-held"),null);
      console.log(width,"fridge, carry, microwave timer, retrieve and store passed");
      await go("z",1.68);await use(/Open drawers/);await delay(32);await use(/Close drawers/);
      await go("z",.8);await use(/Run kitchen tap/);await use(/Stop kitchen tap/);
      // Turn before the foyer seat even with a late touch release.
      await go("z",5.45);await go("x",.7);
      await page.waitForSelector('[data-zone="entry"][data-meal="fridge"][data-hot="false"]:not([data-held])',{timeout:110000});
      console.log(width,"drawers, tap, kitchen exit and tray cooled");
      if(process.argv.includes("--kitchen")){
        await go("z",3.8);await use(/Room 03 studio door/);await delay(66);
        await go("x",3.6);
        assert.equal(await scene.getAttribute("data-zone"),"studio");
        await go("x",.7);await go("z",6.2);
        assert.equal(await scene.getAttribute("data-zone"),"entry");
        const back=scene.getByRole("link",{name:"Back to Play"});
        if(mobile)await back.tap();else await back.click();
        await page.waitForURL("**/play/");
        assert.deepEqual(errors,[]);
        console.log(width,"studio door both ways and Back to Play passed");
        continue;
      }
      await visit();
      await go("z",-4.64);await use(/Suite door/);await delay(66);
      // The bed frame can stop the player before a fixed x, already within reach.
      await hold("right",()=>scene.getByRole("button",{name:/Lie down/}).waitFor());
      await shot("suite");await use(/Lie down/);await delay(50);
      assert.equal(await scene.getAttribute("data-pose"),"bed");
      await shot("rest");await use(/Bedside lamp/,"g");await shot("bed");
      await use(/Get up/);await delay(40);
      assert.equal(await scene.getAttribute("data-pose"),null);
      await go("z",-3.9);await go("x",7.45);await use(/Open wardrobe/);await delay(37);await use(/Close wardrobe/);
      console.log(width,"drawers, tap, suite, lie down, lamp, get up and wardrobe passed");
      await visit();await go("z",-.42);await use(/Bath door/);await delay(66);
      await go("x",5.53);await use(/Run basin/);
      await go("z",-1.29);await go("x",6.76);await use(/Start the rain/);await delay(28);await shot("shower");
      await use(/Stop shower/);await go("z",-.42);await go("x",7.32);await use(/Flush/);
      console.log(width,"basin, shower and flush passed");
      await visit();await go("z",3.8);await use(/Room 03 studio door/);await delay(66);
      await go("x",5.41);await go("z",5.26);await use(/Switch the studio/);
      await go("z",3.65);await go("x",6.92);
      const before=await floorPosition(scene);
      const shelf=scene.getByRole("button",{name:/Enter Room 03/});if(mobile)await shelf.tap();else await shelf.click();
      const room=scene.locator('[data-room="room07"][data-ready="true"]');
      await room.waitFor();
      const back=scene.getByRole("button",{name:/Return to penthouse/});
      if(mobile)await back.tap();else await back.click();
      await room.waitFor({state:"detached"});
      await delay(12);
      assert.deepEqual(await floorPosition(scene),before,"studio x/z after returning");
      assert.ok(await scene.evaluate(root=>root.querySelector("canvas")===document.activeElement),"Room 03 restores movement focus");
      console.log(width,"studio door, desk and Room 03 passed");
      assert.deepEqual(errors,[]);
    }catch(err){
      console.error(page.url(),await floorPosition(scene),await scene.innerText(),errors);
      await shot("failed");throw err;
    }finally{await page.close();}
  }
}finally{await browser.close();}
