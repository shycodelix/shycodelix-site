// Capture inspection views of the player in the actual exported apartment.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import {floorPosition} from "./lib/open-world.mjs";
const origin=process.argv[2],dir=process.argv[3];
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  for(const width of [1440,390])for(const style of ["original","retro"]){
    const mobile=width===390;
    const p=await browser.newPage({viewport:{width,height:mobile?844:900},hasTouch:mobile,isMobile:mobile});
    const errors=[], textures=new Set();
    p.on("pageerror",e=>errors.push(e.message));
    p.on("request",req=>{if(req.resourceType()==="image"||/\.(?:glb|gltf)(?:\?|$)/i.test(req.url()))textures.add(new URL(req.url()).pathname);});
    const shot=async name=>{
      const canvas=p.locator(`canvas[data-avatar-style="${style}"]`);
      await canvas.waitFor();
      await p.waitForFunction(()=>document.querySelector("canvas[data-avatar-style]")?.dataset.triangles);
      await p.screenshot({path:`${dir}/${style}-${name}-${width}.png`});
      console.log(JSON.stringify({style,width,name,position:await floorPosition(scene),metrics:await canvas.evaluate(el=>({calls:Number(el.dataset.calls),triangles:Number(el.dataset.triangles),canvas:[el.width,el.height]})),textures:[...textures].sort()}));
    };
    await p.goto(origin+"/penthouse/"+(style==="retro"?"?avatar=retro":""));
    const scene=p.locator('[data-avatar="ready"]');
    await scene.waitFor();
    const session=await p.context().newCDPSession(p);
    const touch=(type,x,y)=>session.send("Input.dispatchTouchEvent",{type,touchPoints:x?[{x,y}]:[]});
    const view=scene.getByRole("button",{name:/View:/});
    const cycle=async()=>{if(mobile)await view.tap();else await p.keyboard.press("v");await floorPosition(scene);};
    await shot("body");await cycle();await cycle();
    await shot("front");
    for(const name of ["three-quarter","profile"]){
      if(mobile){
        await touch("touchStart",101,430);await touch("touchMove",258,430);await touch("touchEnd");
      }else{
        await p.mouse.move(571,478);await p.mouse.down();await p.mouse.move(728,478,{steps:4});await p.mouse.up();
      }
      await floorPosition(scene);await shot(name);
    }
    console.log(style,width,"portrait angles");
    await cycle();
    for(const gait of ["walk","run"]){
      const start=await floorPosition(scene);
      if(mobile){
        if(gait==="run")await scene.getByRole("button",{name:"Jog"}).tap({timeout:12000});
        const pad=await scene.locator('[data-direction="up"]').boundingBox();
        await touch("touchStart",pad.x+22,pad.y+22);
      }else{
        if(gait==="run")await p.keyboard.down("Shift");
        await p.keyboard.down("w");
      }
      await p.waitForSelector('[data-gait="'+gait+'"]');
      await shot(gait);
      if(mobile)await touch("touchEnd");
      else {await p.keyboard.up("w");await p.keyboard.up("Shift");}
      const end=await floorPosition(scene);
      assert.ok(end.z<start.z);
      console.log(width,gait,start,end);
    }
    assert.deepEqual(errors,[]);
    await p.close();
  }
}finally{await browser.close();}
