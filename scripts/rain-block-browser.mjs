// Browser-only probe. Time WebGL submissions outside the game and collect
// timer-query results only when supported. Nothing writes simulation state.
import {chromium} from "playwright";
import {mkdirSync} from "node:fs";
import assert from "node:assert/strict";
import {counterLines} from "../packages/avante-engine/src/rain-block.js";
const [base,dir,profile] = process.argv.slice(2);
if(dir)mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({args:["--enable-webgl-developer-extensions"],executablePath:process.env.CHROME_PATH||undefined});
try{
  for(const width of profile?[Number(profile)]:[390,1440]){
    const mobile=width===390;
    const page=await browser.newPage({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:2});
    page.setDefaultTimeout(60000);
    const errors=[];
    page.on("pageerror",e=>{errors.push(e.message);console.error(e.message);});
    await page.addInitScript(()=>{
      const proto=window.WebGL2RenderingContext.prototype;
      const pending=[], live=new Set();
      let created=0;
      for(const kind of ["Texture","Buffer"]){
        const make=proto["create"+kind], free=proto["delete"+kind];
        proto["create"+kind]=function(...args){
          const item=make.apply(this,args);
          if(this.canvas.dataset?.bench==="attached"){ live.add(item);created++; }
          return item;
        };
        proto["delete"+kind]=function(item){live.delete(item);return free.call(this,item);};
      }
      window.inventory=()=>({created,live:live.size});
      const decode=window.createImageBitmap.bind(window);
      const delayed=[];
      window.delayImages=()=>{window.gate=new Promise(resolve=>{window.releaseImages=resolve;});};
      window.closedImages=()=>delayed.map(image=>image.width);
      window.createImageBitmap=async(...args)=>{
        const image=await decode(...args);
        if(window.gate){
          delayed.push(image);
          await window.gate;
        }
        return image;
      };
      let submissions=0,ms=0;
      for(const name of ["bufferData","texImage2D","texSubImage2D","texStorage2D"]){
        const original=proto[name];
        proto[name]=function(...args){
          if(this.canvas.dataset?.bench!=="attached")return original.apply(this,args);
          const ext=this.getExtension("EXT_disjoint_timer_query_webgl2");
          const query=ext&&this.createQuery();
          if(query)this.beginQuery(ext.TIME_ELAPSED_EXT,query);
          const t=performance.now();
          const output=original.apply(this,args);
          ms+=performance.now()-t;
          submissions++;
          if(query){
            this.endQuery(ext.TIME_ELAPSED_EXT);
            pending.push({gl:this,ext,query});
          }
          return output;
        };
      }
      window.measure=async()=>{
        for(let i=0;i<40&&pending.some(({gl,query})=>!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE));i++)
          await new Promise(resolve=>requestAnimationFrame(resolve));
        let nanos=0,valid=pending.length===submissions;
        for(const {gl,ext,query} of pending){
          if(!gl.getParameter(ext.GPU_DISJOINT_EXT)&&gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))
            nanos+=gl.getQueryParameter(query,gl.QUERY_RESULT);
          else valid=false;
          gl.deleteQuery(query);
        }
        return {submissions,cpuUploadMs:ms,gpuUploadMs:valid&&nanos>0?nanos/1e6:null};
      };
    });
    const capture=async id=>{if(dir)await page.screenshot({path:dir+"/"+width+"-"+id+".png"});};
    const open=page.getByRole("button",{name:"Rain walk"});
    const walk=page.getByRole("dialog",{name:"Rain walk"});
    const canvas=walk.locator("canvas");
    const activate=async target=>mobile?target.tap():target.click();
    const phase=async name=>walk.and(page.locator('[data-phase="'+name+'"]')).waitFor();
    const enter=async()=>{
      if(mobile)await open.tap();
      else {await open.focus();await page.keyboard.press("Enter");}
      await walk.locator("button:focus").waitFor();
      assert.match(await walk.locator("button:focus").innerText(),/Return to Skyhouse/);
    };
    const exit=async(escape=false)=>{
      const steps=await page.locator("[data-steps]").getAttribute("data-steps");
      if(escape)await page.keyboard.press("Escape");
      else await activate(walk.getByRole("button",{name:/Return to Skyhouse/}));
      await walk.waitFor({state:"detached"});
      await page.waitForFunction(n=>+document.querySelector("[data-steps]").dataset.steps>n,+steps);
      assert(await page.locator("canvas[aria-label^='Walkable']").evaluate(el=>el===document.activeElement),"return focus to Skyhouse");
      assert.deepEqual(await position(),origin);
      const inventory=await page.evaluate(()=>window.inventory());
      assert.equal(inventory.live,0);
      console.log(width,"foyer return",origin,"focused, bench objects",inventory);
    };
    await page.goto(base+"/penthouse/");
    await page.locator('[data-avatar="ready"]').waitFor();
    const position=()=>page.locator('svg[aria-label="Floor plan"] circle').evaluate(el=>[el.getAttribute("cx"),el.getAttribute("cy")]);
    // Move away from spawn so a reset cannot pass for a return.
    const spawn=await position();
    await page.keyboard.down("a");await page.keyboard.down("w");
    await page.waitForFunction(([x,z])=>{
      const dot=document.querySelector('svg[aria-label="Floor plan"] circle');
      return dot.getAttribute("cx")!==x && dot.getAttribute("cy")!==z;
    },spawn);
    await page.keyboard.up("a");await page.keyboard.up("w");
    await page.locator('[data-zone="entry"][data-gait="idle"]').waitFor();
    const origin=await position();
    assert(origin.every((v,i)=>v!==spawn[i]));
    await enter();
    const look=async direction=>{
      const b=await canvas.boundingBox();
      const start=b.x+b.width/2-107*direction, y=b.y+b.height*.41;
      const input=await page.context().newCDPSession(page);
      const send=(type,x)=>input.send("Input.dispatchTouchEvent",{type,touchPoints:x?[{x,y}]:[]});
      if(mobile){
        // Slide, then settle. Chromium drops the next tap after a fast flick, even on an empty page.
        await send("touchStart",start);
        for(let i=1;i<=14;i++){await send("touchMove",start+214*direction*i/14);await page.waitForTimeout(16);}
        await page.waitForTimeout(250);await send("touchEnd");
      }else{
        await page.mouse.move(start,y);await page.mouse.down();
        await page.mouse.move(start+214*direction,y);await page.mouse.up();
      }
      await input.detach();
    };
    await walk.locator('[data-bench]').waitFor();
    await look(-1);
    await walk.locator('[data-bench="rendered"]').waitFor();
    await capture("bench");await look(1);
    await capture("lane");
    const metrics=await page.evaluate(()=>window.measure());
    assert(metrics.submissions>0);
    console.log(width,"decode ms",await canvas.getAttribute("data-decode-ms"),metrics);
    const cdp=await page.context().newCDPSession(page);
    const move=async(direction,key,axis,target,sign)=>{
      const b=await walk.locator('[data-direction="'+direction+'"]').boundingBox();
      if(mobile)await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
      else await page.keyboard.down(key);
      await page.waitForFunction(([field,end,factor])=>factor*(+document.querySelector("dialog[data-phase]").dataset[field]-end)>=0,[axis,target,sign]);
      if(mobile)await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
      else await page.keyboard.up(key);
    };
    const status=walk.getByRole("status");
    const counter=async()=>{
      await move("up","w","z",-.4,-1);
      assert.match(await status.innerText(),/Walk toward/);
      await move("right","d","x",2,1);
      await status.filter({hasText:counterLines[0]}).waitFor();
      await move("left","a","x",.35,-1);
      await status.filter({hasText:"Walk toward"}).waitFor();
    };
    await counter();
    await move("right","d","x",2,1);
    await status.filter({hasText:counterLines[1]}).waitFor(); // each visit takes the next line
    await move("left","a","x",.35,-1);
    await move("up","w","z",-3.85,-1);
    await status.filter({hasText:"Pick a drink"}).waitFor();
    await capture("machine");
    for(const [id,name] of [["ready",mobile?"Roasted tea":"Yuzu soda"],["held","Collect can"],["inspect","Inspect can"],["opened","Open can"]]){
      if(mobile)await activate(walk.getByRole("button",{name:new RegExp(name)}));
      else await page.keyboard.press("e");
      await phase(id);await capture(id);
    }
    await page.keyboard.press("e");await phase("opened");
    assert.match(await walk.getByRole("status").innerText(),mobile?/Roasted tea/:/Yuzu soda/);
    await exit(!mobile);
    assert((await page.evaluate(()=>window.inventory())).created>0);
    await page.route("**/bench-plaza.glb",route=>route.abort(),{times:1});
    await enter();await walk.locator('[data-bench="fallback"]').waitFor();
    await phase("idle");await counter();await exit();
    // Hold real image decodes across an exit, reopen, then release the old
    // promise. The bench is one verified GLB with three embedded JPEGs.
    await page.evaluate(()=>window.delayImages());
    await enter();
    await page.waitForFunction(()=>window.closedImages().length===3);
    const old=await canvas.elementHandle();
    await exit();await enter();await phase("idle");
    await page.evaluate(()=>{window.gate=null;window.releaseImages();});
    await page.waitForFunction(()=>window.closedImages().every(w=>w===0));
    assert.equal(await old.getAttribute("data-bench"),null);
    await walk.locator('[data-bench]').waitFor();await look(-1);await walk.locator('[data-bench="rendered"]').waitFor();
    await phase("idle");await exit();
    assert.deepEqual(errors,[]);
    console.log("PASS",width,"walk, vend, collect, inspect, single open, return, failed bench and reopen");
    await page.close();
  }
}finally{await browser.close();}
