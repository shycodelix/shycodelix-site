// Capture inspection views of the player in the actual exported apartment.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import {floorPosition} from "./lib/open-world.mjs";
import {sampleRenderedFrames, holdForCapture, portraitStartup} from "./lib/rendered-frames.mjs";
const origin=process.argv[2],dir=process.argv[3],baseline=process.argv[4];
// A paired run uses two local static exports (same checkout except the
// previous avatar source), one software browser, one active page at a time.
const paired=new Map();
const WARMUP=8,SAMPLES=20,DEADLINE_MS=150_000;
mkdirSync(dir,{recursive:true});
// Keep WebGL on SwiftShader, but composite the page on the CPU. Sharing its
// software GPU queue with viewport copies can starve a screenshot even after
// the game has stopped requesting frames. Use the same path for both exports.
const browser=await chromium.launch({args:[
  "--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-gpu-compositing"
]});
try{
  for(const width of [1440,390])for(const style of ["original","retro"]){
    const mobile=width===390;
    const versions=baseline
      ? (mobile!==(style==="retro")?[["after",origin],["before",baseline]]:[["before",baseline],["after",origin]])
      : [["after",origin]];
    for(const [version,source] of versions){
    const output=baseline?`${dir}/${version}`:dir;
    mkdirSync(output,{recursive:true});
    const p=await browser.newPage({viewport:{width,height:mobile?844:900},hasTouch:mobile,isMobile:mobile});
    const errors=[], textures=new Set();let assetRequests=0;
    p.on("pageerror",e=>errors.push(e.message));
    p.on("request",req=>{if(req.resourceType()==="image"||/\.(?:glb|gltf)(?:\?|$)/i.test(req.url())){textures.add(new URL(req.url()).pathname);assetRequests++;}});
    const canvas=p.locator(`canvas[data-avatar-style="${style}"]`);
    const ready=async()=>{
      await canvas.waitFor();
      await p.waitForFunction(()=>document.querySelector("canvas[data-avatar-style]")?.dataset.triangles);
    };
    const shot=async name=>{
      await ready();
      const start = Date.now();
      const draw = await canvas.evaluate(holdForCapture);
      const presented = Date.now();
      try {
        await p.screenshot({path:`${output}/${style}-${name}-${width}.png`});
      } finally {
        await p.evaluate(() => window.releaseKandaFrame());
      }
      console.log("portrait capture", JSON.stringify({style,width,name,pose:draw.pose,
        calls:draw.calls,triangles:draw.triangles,geometries:draw.geometries,
        textures:draw.textures,readbackMs:draw.readbackMs,prepareMs:presented-start,
        screenshotMs:Date.now()-presented,elapsedMs:Date.now()-start}));
      console.log(JSON.stringify({version,style,width,name,position:await floorPosition(scene),metrics:await canvas.evaluate(el=>({calls:Number(el.dataset.calls),triangles:Number(el.dataset.triangles),canvas:[el.width,el.height]})),textures:[...textures].sort()}));
    };
    await p.goto(source+"/penthouse/"+(style==="retro"?"?avatar=retro":""));
    const scene=p.locator('[data-engine="avante-room-step"][data-avatar="ready"]');
    // Cold desktop traces reached avatar readiness at 55s. Reject stalled steps earlier.
    await p.waitForFunction(portraitStartup, undefined, {timeout:75000});
    await scene.waitFor();
    const session=await p.context().newCDPSession(p);
    const touch=(type,x,y)=>session.send("Input.dispatchTouchEvent",{type,touchPoints:x?[{x,y}]:[]});
    const view=scene.getByRole("button",{name:/View:/});
    const cycle=async()=>{if(mobile)await view.tap();else await p.keyboard.press("v");await floorPosition(scene);};
    const hudBookend=async phase=>{
      // Match the actual canvas's owning penthouse, rather than a global
      // selector that could match another component.
      const readHud=()=>canvas.evaluate(el=>{
        const root=el.closest('[data-engine="avante-room-step"]');
        return {hidden:el.ownerDocument.hidden,connected:el.isConnected&&root?.isConnected===true,
          ready:root?.dataset.ready??null,avatar:root?.dataset.avatar??null,gait:root?.dataset.gait??null};
      });
      try{
        await p.waitForFunction(avatarStyle=>{
          const el=document.querySelector('canvas[data-avatar-style="'+avatarStyle+'"]');
          const root=el?.closest('[data-engine="avante-room-step"]');
          return !document.hidden && root?.dataset.ready==="ready" &&
            root.dataset.avatar==="ready" && root.dataset.gait==="idle";
        },style);
      }catch(error){
        throw new Error(`R482 HUD ${phase} failed: ${JSON.stringify(await readHud())}`,{cause:error});
      }
      const observed=await readHud();
      assert.deepEqual(observed,{hidden:false,connected:true,ready:"ready",avatar:"ready",gait:"idle"},
        `R482 HUD ${phase} ${JSON.stringify(observed)}`);
      return observed;
    };
    const measure=async name=>{
      // Single-export builds also need a pacing record for this revision.
      await ready();
      const position=await floorPosition(scene);
      const beforeHud=await hudBookend("before");
      assert.equal(await view.textContent(),name==="chase"?"View: Chase":"View: Portrait");
      // No screenshot, input or polling during the sample. The canvas emits
      // one opt-in event only after the game actually submits a render.
      const measured=await canvas.evaluate(sampleRenderedFrames,{
        warmup:WARMUP,samples:SAMPLES,deadline:DEADLINE_MS,mode:name==="chase"?"third":"portrait"
      });
      const graphics=await canvas.evaluate(el=>{
        const gl=el.getContext("webgl2"),debug=gl?.getExtension("WEBGL_debug_renderer_info");
        return {renderer:gl?.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
          dpr:devicePixelRatio,canvas:[el.width,el.height]};
      });
      assert.equal(measured.intervals.length,SAMPLES);
      assert.ok(measured.intervals.every(n=>Number.isFinite(n)&&n>0));
      assert.equal(measured.frames,WARMUP+SAMPLES+1);
      assert.equal(measured.lastFrame-measured.firstFrame,SAMPLES);
      assert.ok(graphics.renderer && measured.calls>0 && measured.triangles>0);
      assert.deepEqual(await floorPosition(scene),position,"stationary sample must not move the player");
      const afterHud=await hudBookend("after");
      assert.deepEqual(afterHud,beforeHud,"matched HUD bookends");
      assert.equal(await view.textContent(),name==="chase"?"View: Chase":"View: Portrait");
      const sorted=[...measured.intervals].sort((a,b)=>a-b);
      const rank=n=>sorted[Math.ceil(sorted.length*n)-1];
      const result={version,width,style,name,position,browser:browser.version(),warmup:WARMUP,samples:SAMPLES,deadlineMs:DEADLINE_MS,
        p50:rank(.5),p95:rank(.95),max:sorted.at(-1),...measured,...graphics,beforeHud,afterHud,assetRequests,assets:[...textures].sort()};
      console.log("R482 frame pacing",JSON.stringify(result));
      if(!baseline)return;
      const key=`${width}/${style}/${name}`;
      const previous=paired.get(key);
      if(previous){
        const before=version==="before"?result:previous;
        const after=version==="after"?result:previous;
        for(const field of ["position","pose","mode","browser","renderer","dpr","canvas","assets"]){
          assert.deepEqual(after[field],before[field],`matched ${key} ${field}`);
        }
        console.log("R482 matched pair",JSON.stringify({key,before:{p50:before.p50,p95:before.p95,max:before.max,calls:before.calls,triangles:before.triangles,assetRequests:before.assetRequests},after:{p50:after.p50,p95:after.p95,max:after.max,calls:after.calls,triangles:after.triangles,assetRequests:after.assetRequests}}));
      }else paired.set(key,result);
    };
    await measure("chase");await shot("body");await cycle();await cycle();
    await measure("front");await shot("front");
    for(const name of ["three-quarter","profile","rear-three-quarter","rear"]){
      if(mobile){
        await touch("touchStart",101,430);await touch("touchMove",258,430);await touch("touchEnd");
      }else{
        await p.mouse.move(571,478);await p.mouse.down();await p.mouse.move(728,478,{steps:4});await p.mouse.up();
      }
      await floorPosition(scene);
      assert.equal(await p.locator(".cur-dot:visible, .cur-ring:visible").count(),0,
        "the portfolio pointer must not cover the avatar after camera rotation");
      await shot(name);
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
  }
}finally{await browser.close();}
