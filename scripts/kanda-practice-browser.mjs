// Play through the actual opt-in route at desktop and emulated phone widths.
// Usage: node scripts/kanda-practice-browser.mjs http://127.0.0.1:3425 [width]
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {floorPosition} from "./lib/open-world.mjs";

const [base="http://127.0.0.1:3425",width]=process.argv.slice(2);
const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"],executablePath:process.env.CHROME_PATH||undefined});
try{
  for(const w of width?[Number(width)]:[390,1440]){
    const touch=w===390,page=await browser.newPage({viewport:{width:w,height:touch?844:900},isMobile:touch,hasTouch:touch});
    page.setDefaultTimeout(35000);
    const cdp=await page.context().newCDPSession(page);
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    const scene=page.locator('[data-engine="avante-room-step"]');
    const home=scene.locator('canvas[aria-label^="Walkable"]');
    const launch=scene.getByRole("button",{name:"Practice drive"});
    const drive=page.getByRole("dialog",{name:"Harbor practice drive"});
    const openDrive=async()=>{
      if(touch)await launch.tap();
      else {await launch.focus();await page.keyboard.press("Enter");}
      await drive.and(page.locator('[data-renderer="ready"]')).waitFor();
      assert.match(await drive.locator("button:focus").innerText(),/Return to Skyhouse/);
    };
    const hold=async(label,key,until)=>{
      if(touch){
        const b=await drive.getByRole("button",{name:label,exact:true}).boundingBox();
        assert(b,"touch control visible");
        await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
      }else await page.keyboard.down(key);
      try{await until();}finally{
        if(touch)await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
        else await page.keyboard.up(key);
      }
    };
    const pose=()=>drive.evaluate(el=>[+el.dataset.x,+el.dataset.z,+el.dataset.heading,+el.dataset.speed]);
    const untilPose=(field,op,value)=>page.waitForFunction(([key,operator,limit])=>{
      const d=document.querySelector("dialog[data-practice]").dataset;
      return operator==="<"?+d[key]<limit:+d[key]>limit;
    },[field,op,value]);
    try{
      await page.goto(base+"/penthouse/");
      await scene.and(page.locator('[data-gait="idle"]')).waitFor();
      const spawn=await floorPosition(scene);
      await page.keyboard.down("a");await page.keyboard.down("w");
      await page.waitForFunction(({x,z})=>{
        const c=document.querySelector('svg[aria-label="Floor plan"] circle');
        return Math.abs(c.cx.baseVal.value/10-9-x)>.1&&Math.abs(c.cy.baseVal.value/10-8-z)>.1;
      },spawn);
      await page.keyboard.up("a");await page.keyboard.up("w");
      await scene.and(page.locator('[data-zone="entry"][data-gait="idle"]')).waitFor();
      const origin=await floorPosition(scene);
      assert.notDeepEqual(origin,spawn);

      await openDrive();
      const homeTick=await scene.getAttribute("data-steps");
      const start=await pose();
      await hold("Accelerate","w",()=>untilPose("z","<",start[1]-3));
      const rolling=await pose();
      assert(rolling[3]>0,"car accelerated forwards");
      await hold("Steer right","d",()=>untilPose("headingMagnitude",">",Math.abs(start[2])+.035));
      assert.equal(await scene.getAttribute("data-steps"),homeTick,"room clock is paused while driving");
      await drive.getByRole("button",{name:"Restart",exact:true}).click();
      await page.waitForFunction(expected=>{
        const d=document.querySelector("dialog[data-practice]").dataset;
        return [+d.x,+d.z,+d.heading,+d.speed].every((v,i)=>v===expected[i]);
      },start);
      await hold("Brake or reverse","s",()=>untilPose("z",">",start[1]+.18));
      assert((await pose())[3]<0,"brake input backs a stopped car");
      const tune=drive.getByLabel("Drive tune");
      const apply=drive.getByRole("button",{name:"Apply & restart"});
      assert.equal(await tune.inputValue(),"stock");
      assert.equal(await drive.getByRole("button",{name:"Engine audio"}).getAttribute("aria-pressed"),"false");
      for(const choice of ["power","grip"]){
        if(touch)await tune.selectOption(choice);
        else{await tune.focus();await page.keyboard.press("ArrowDown");assert.equal(await tune.inputValue(),choice);}
        assert.notEqual(await drive.getAttribute("data-tune"),choice,"selection alone does not reset the run");
        if(touch)await apply.tap();else{await apply.focus();await page.keyboard.press("Enter");}
        assert.equal(await drive.getAttribute("data-tune"),choice);
        assert.deepEqual(await pose(),start,"applying restarts practice at the original pose");
        await drive.getByRole("button",{name:"Restart",exact:true}).click();
        assert.equal(await drive.getAttribute("data-tune"),choice);
      }

      await drive.getByRole("button",{name:/Return to Skyhouse/})[touch?"tap":"click"]();
      await drive.waitFor({state:"detached"});
      await page.waitForFunction(()=>document.activeElement?.getAttribute("aria-label")?.startsWith("Walkable"));
      assert.deepEqual(await floorPosition(scene),origin,"return preserves the non-spawn position");

      await openDrive();
      assert.deepEqual(await pose(),start,"reopen starts a fresh practice session");
      assert.equal(await drive.getAttribute("data-tune"),"stock");
      await page.keyboard.press("Escape");
      await drive.waitFor({state:"detached"});
      assert(await home.evaluate(el=>el===document.activeElement),"Escape restores home canvas focus");
      assert.deepEqual(await floorPosition(scene),origin);
      assert(await scene.getByRole("button",{name:"Rain walk"}).isVisible());
      assert.deepEqual(errors,[]);
      console.log(w,"entry, input, pause, exact restart, reverse, tuning, exit, focus and reopen passed");
    }finally{await cdp.detach();await page.close();}
  }
}finally{await browser.close();}
