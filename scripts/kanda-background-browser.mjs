// R-473: actual background tabs, not blur alone, visibility emulation, or reload.
// Headed Chromium is required: xvfb-run -a node scripts/kanda-background-browser.mjs <origin>
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

function nativeCycle(before, hidden, after) {
  assert.ok(before.token && Number.isFinite(before.origin), "document identity recorded");
  for (const sample of [hidden, after]) {
    assert.equal(sample.token, before.token, "same document probe");
    assert.equal(sample.origin, before.origin, "same document time origin");
  }
  assert.deepEqual([before.visibility, before.hidden, hidden.visibility, hidden.hidden, after.visibility, after.hidden],
    ["visible", false, "hidden", true, "visible", false], "real document state changes");
  const events = after.events.slice(before.events.length);
  assert.ok(!events.some(e => e.type === "pagehide" || e.type === "pageshow"), "no navigation/history replacement");
  const changes = events.filter(e => e.type === "visibilitychange");
  assert.deepEqual(changes.map(e => [e.trusted, e.visibility]), [[true, "hidden"], [true, "visible"]], "native hidden then visible");
  assert.ok(hidden.events.slice(before.events.length).some(e => e.type === "visibilitychange" && e.trusted && e.visibility === "hidden"),
    "hidden was actually observed while sibling was foreground");
}
function exactBoundary(trace, rendered) {
  // Solver telemetry is a read-only copy made inside the owning tick/real
  // visibility handler; unlike the HUD, it is never sampled on a timer.
  const boundaries=trace.filter(e=>e.kind==="solver"&&e.phase==="visibility");
  assert.deepEqual(boundaries.map(e=>[e.trusted,e.hidden]),[[true,true],[true,false]],"authoritative hidden/visible boundaries");
  const [hide,visibleBoundary]=boundaries, h=trace.indexOf(hide), v=trace.indexOf(visibleBoundary);
  const sane=e=>assert.ok(Number.isInteger(e.steps)&&e.pose?.length===5&&e.pose.every(Number.isFinite),"authoritative finite pose and step");
  const step=e=>e.kind==="solver"&&e.phase==="step";
  const prior=trace.slice(0,h).filter(step), last=prior.at(-1);
  assert.ok(last&&prior.some(e=>e.moving),"real walking solver steps before hidden");
  for(const e of [last,hide,visibleBoundary]) sane(e);
  assert.deepEqual([last.steps,last.pose],[hide.steps,hide.pose],"exact last solver state at trusted hide");
  assert.deepEqual(visibleBoundary.pose,hide.pose,"no pose jump at visible event");
  const after=trace.slice(h+1).filter(step);
  assert.ok(after.length>=16,"at least sixteen actual resumed fixed steps");
  let expected=hide.steps;
  for(const e of after){
    sane(e);assert.equal(e.steps,++expected,"no missing resumed solver sample");
    assert.equal(e.hidden,false,"no step while genuinely hidden");
    assert.equal(e.moving,false,"no residual movement intent translated into travel");
    assert.deepEqual(e.pose,hide.pose,"every resumed step keeps exact authoritative pose");
  }
  assert.equal(visibleBoundary.steps,hide.steps+trace.slice(h+1,v).filter(step).length,"visibility event can follow an already-visible stationary tick");
  const draw=e=>e.kind==="draw", previous=trace.slice(0,h).filter(draw).at(-1), resumed=trace.slice(h+1).filter(draw);
  if(!rendered){assert.equal(resumed.length,0,"genuine map fallback does not claim rendered-frame proof");return;}
  assert.ok(previous&&resumed.length,"actual rendered frames before and after hidden");
  const frame=e=>assert.ok(Number.isFinite(e.serial)&&e.mode==="third"&&e.pose?.length===6&&e.pose.every(Number.isFinite)&&e.contextLost===false,"valid real third-person draw");
  frame(previous);
  const drawnStep=trace.slice(0,trace.indexOf(previous)).filter(step).at(-1);
  assert.ok(drawnStep,"pre-hide draw has an actual solver sample");
  assert.deepEqual(previous.pose.slice(0,5),drawnStep.pose,"pre-hide draw agrees with last real step at that draw");
  // A legitimate pre-hide step after the last draw is accounted for by the
  // authoritative hidden boundary, not mistaken for a ghost on resume.
  let serial=previous.serial;
  for(const e of resumed){
    frame(e);assert.ok(e.serial>serial,"render serial advances");serial=e.serial;
    assert.deepEqual(e.pose,[...hide.pose,previous.pose[5]],"first and all resumed rendered poses match the true hidden boundary");
    if(trace.slice(h+1,trace.indexOf(e)).some(step)) assert.equal(e.moving,false,"draw after real resumed step is idle");
  }
}
function stationary(first, next) {
  for (const s of [first, next]) {
    const p = s.state;
    assert.ok(p && [p.x, p.z, p.yaw, p.steps].every(Number.isFinite), "finite real simulation sample");
    assert.equal(p.gait, "idle");
    assert.equal(p.stick, false);
    assert.equal(s.focusMatches, true, "expected input focus restored");
    assert.ok(["canvas","body-touch"].includes(s.focusKind),"explicit owning canvas or native touch body focus");
    assert.equal(s.focused, true, "native document focused");
  }
  const a = first.state, b = next.state;
  assert.ok(b.steps >= a.steps + 8, "at least eight fresh simulation ticks");
  assert.deepEqual([b.x,b.z,b.yaw], [a.x,a.z,a.yaw], "no residual movement or look while ticks resume");
}
// These are intentionally only assertion controls; the actual browser path is
// mandatory below. A fabricated visibility transcript must fail the gate.
function selfTest() {
  const before = {token:"probe",origin:1,visibility:"visible",hidden:false,events:[]};
  const e = (visibility, trusted=true) => ({type:"visibilitychange",visibility,trusted});
  const hidden = {...before,visibility:"hidden",hidden:true,events:[e("hidden")]};
  const after = {...before,events:[e("hidden"),e("visible")]};
  nativeCycle(before,hidden,after);
  for (const bad of [
    {...after,token:"reload"}, {...after,origin:2}, {...after,events:[e("hidden",false),e("visible")]},
    {...after,events:[e("visible")]}, {...after,events:[e("hidden")]},
    {...after,events:[e("hidden"),{type:"pagehide"},e("visible")]},
    {...after,visibility:"hidden",hidden:true},
  ]) assert.throws(() => nativeCycle(before,hidden,bad));
  assert.throws(() => nativeCycle(before,{...hidden,hidden:false},after));
  assert.throws(() => nativeCycle(before,{...hidden,events:[]},after));
  const first = {focused:true,focusMatches:true,focusKind:"canvas",state:{x:1,z:2,yaw:3,steps:4,gait:"idle",stick:false}};
  const next = {...first,state:{...first.state,steps:12}};
  stationary(first,next);
  for (const bad of [
    {...next,focused:false}, {...next,focusMatches:false}, {...next,focusKind:"unrelated"},
    ...[{steps:11},{x:1.1},{z:2.1},{yaw:3.1},{gait:"walk"},{stick:true},{x:NaN}].map(p => ({...next,state:{...next.state,...p}})),
  ]) assert.throws(() => stationary(first,bad));
  const a=[1,0,2,3,0], b=[1.2,0,2,3,0];
  const step=(steps,pose,moving=false,hiddenState=false)=>({kind:"solver",phase:"step",steps,pose,moving,hidden:hiddenState});
  const bound=(hiddenState,steps)=>({kind:"solver",phase:"visibility",trusted:true,hidden:hiddenState,steps,pose:b});
  const draw=(serial,pose,moving=false)=>({kind:"draw",serial,pose:[...pose,0],moving,mode:"third",contextLost:false});
  // Last drawn/HUD pose may be older than the true boundary. A real step
  // legitimately advances it before hide, even if the old display lagged.
  const resume=Array.from({length:16},(_,i)=>step(i+3,b));
  const trace=[step(1,a,true),draw(1,a,true),step(2,b,true),bound(true,2),bound(false,2),...resume,draw(2,b)];
  exactBoundary(trace,true);exactBoundary(trace.filter(entry=>entry.kind!=="draw"),false);
  const firstIndex=trace.indexOf(resume[0]);
  for(const altered of [
    {...resume[0],pose:[1.3,0,2,3,0]}, // ghost then settles before first HUD poll
    {...resume[0],pose:[1.2,0,2,3.2,0]}, // early look then settles
    {...resume[0],hidden:true}, {...resume[0],moving:true}, {...resume[0],steps:4},
  ]) {const bad=trace.slice();bad[firstIndex]=altered;assert.throws(()=>exactBoundary(bad,true));}
  const badDraw=trace.slice();badDraw.splice(firstIndex,0,draw(2,a));badDraw[badDraw.length-1]=draw(3,b);assert.throws(()=>exactBoundary(badDraw,true));
  // Browser may start stepping once actually visible, before dispatching the
  // visible event. Such an idle step must be checked, not ignored.
  const early=[...trace.slice(0,4),resume[0],bound(false,3),...resume.slice(1),draw(2,b)];exactBoundary(early,true);
  const repeatGhost=[...trace,step(19,[1.3,0,2,3,0],true),step(20,b)];assert.throws(()=>exactBoundary(repeatGhost,true));
  console.log("PASS R473 assertion controls (5 positive, 26 negative); no browser claim");
}
const timeout = 60000;
// Evaluate from the runner rather than waiting on requestAnimationFrame in a
// genuinely backgrounded page, whose animation callbacks may be suspended.
async function until(read, predicate, reason, ms=timeout) {
  const end = Date.now()+ms;
  let last;
  do {
    last = await read();
    if (predicate(last)) return last;
    await delay(100);
  } while (Date.now() < end);
  assert.fail(reason + ": " + JSON.stringify(last));
}
async function observe(page) {
  await page.evaluate(token => {
    const sample = () => {
      const scene = document.querySelector('[data-engine="avante-room-step"]');
      if (!scene) return null;
      const floor = scene.querySelector('svg[aria-label="Floor plan"]');
      const dot = floor?.querySelector("circle");
      const yaw = floor?.querySelector("path")?.getAttribute("transform")?.match(/rotate\(([-\d.eE+]+)\)/);
      return {x: dot?.cx.baseVal.value/10-9,z:dot?.cy.baseVal.value/10-8,yaw:Number(yaw?.[1]),
        steps:Number(scene.dataset.steps),gait:scene.dataset.gait,stick:scene.querySelector("[data-stick]")?.dataset.active === "true"};
    };
    const events = [], probe = {token, sample, events, focus:null,focusKind:null,trace:[],solverSteps:null};
    window.__r473Probe = probe;
    for (const [node, type] of [
      [document,"visibilitychange"],[window,"blur"],[window,"focus"],[window,"pagehide"],[window,"pageshow"],
      [window,"keydown"],[window,"keyup"],[window,"pointerdown"],[window,"pointerup"],[window,"pointercancel"],
    ]) node.addEventListener(type,e => {
      events.push({type,trusted:e.isTrusted,visibility:document.visibilityState,at:performance.now(),
        code:e.code,repeat:e.repeat,pointerType:e.pointerType,...(type==="visibilitychange"?{state:sample()}: {})});
    },true);
  },randomUUID());
}
const sample = page => page.evaluate(() => {
  const p=window.__r473Probe;
  return {token:p?.token,origin:performance.timeOrigin,visibility:document.visibilityState,hidden:document.hidden,
    focused:document.hasFocus(),focusMatches:!!p&&document.activeElement===p.focus,focusKind:p?.focusKind,
    solverSteps:p?.solverSteps,state:p?.sample(),events:p?.events||[]};
});
async function measure(canvas) {
  await canvas.evaluate(node=>{
    const p=window.__r473Probe;
    // Existing rendered-frame diagnostic remains unchanged. Request the
    // separate lifecycle samples too, including real solver steps in map mode.
    node.dataset.measureFrames="true";node.dataset.measureLifecycle="true";
    node.addEventListener("kanda-lifecycle-sample",({detail})=>{
      p.trace.push({kind:"solver",...detail});p.solverSteps=detail.steps;
    });
    node.addEventListener("kanda-rendered-frame",({detail})=>{
      p.trace.push({kind:"draw",serial:detail.serial,pose:detail.pose,mode:detail.mode,moving:detail.source.moving,contextLost:detail.source.contextLost});
    });
  });
}
export function proofContext(browser) {
  const context=browser.contexts()[0];
  if(!context) throw new Error("native Chromium default context is missing");
  return context;
}
export async function openBackgroundProofPages(context) {
  // The connected CDP default context with noDefaults has no Playwright focus
  // emulation, so these two pages are real tabs and bringToFront() hides one.
  const page=await context.newPage();
  const sibling=await context.newPage();
  return {page,sibling};
}
async function pageSession(context,page,mobile) {
  const cdp=await context.newCDPSession(page);
  await cdp.send("Emulation.setDeviceMetricsOverride",mobile
    ?{width:390,height:844,deviceScaleFactor:1,mobile:true,screenWidth:390,screenHeight:844}
    :{width:1440,height:900,deviceScaleFactor:1,mobile:false,screenWidth:1440,screenHeight:900});
  if(mobile) await cdp.send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:5});
  return cdp;
}
async function stopChild(child) {
  if(child.exitCode!==null||child.signalCode!==null) return;
  await new Promise(done=>{
    const finish=()=>{clearTimeout(timer);done();};
    const timer=setTimeout(()=>{try{child.kill("SIGKILL");}catch{}finish();},3000);
    child.once("exit",finish);
    try{child.kill();}catch{finish();}
  });
}
async function launchNativeBrowser(chromium) {
  const profile=await mkdtemp(join(tmpdir(),"kanda-native-"));
  const child=spawn(chromium.executablePath(),[
    "--remote-debugging-port=0",`--user-data-dir=${profile}`,"--no-first-run","--no-default-browser-check","--no-sandbox",
    "--use-angle=swiftshader","--enable-unsafe-swiftshader","about:blank",
  ],{stdio:["ignore","ignore","pipe"]});
  try {
    const endpoint=await new Promise((finish,reject)=>{
      let stderr="";
      const timer=setTimeout(()=>reject(new Error(`Chromium did not start: ${stderr.slice(-1200)}`)),15000);
      child.stderr.setEncoding("utf8");
      child.stderr.on("data",chunk=>{
        stderr+=chunk;
        const found=stderr.match(/DevTools listening on (ws:\/\/\S+)/);
        if(found){clearTimeout(timer);finish(`http://127.0.0.1:${new URL(found[1]).port}`);}
      });
      child.once("exit",code=>{clearTimeout(timer);reject(new Error(`Chromium exited ${code}: ${stderr.slice(-1200)}`));});
    });
    const browser=await chromium.connectOverCDP(endpoint,{noDefaults:true});
    return {browser,close:async()=>{
      await browser.close().catch(()=>{});
      await stopChild(child);
      await rm(profile,{recursive:true,force:true,maxRetries:10,retryDelay:100});
    }};
  } catch(error) {
    await stopChild(child);
    await rm(profile,{recursive:true,force:true,maxRetries:10,retryDelay:100});
    throw error;
  }
}
async function show(page) {
  await page.bringToFront();
  await until(() => sample(page),s => !s.hidden && s.focused,"native foreground",15000);
}
async function background(game, sibling, before) {
  await show(sibling);
  const hidden=await until(() => sample(game),s => s.hidden&&s.events.slice(before.events.length)
    .some(e=>e.type==="visibilitychange"&&e.trusted&&e.visibility==="hidden"),"native background",15000);
  await delay(250);
  const still=await sample(game);
  assert.equal(still.hidden,true);
  assert.equal(still.token,before.token);
  if (hidden.state) assert.equal(still.state.steps,hidden.state.steps,"no published simulation ticks while hidden");
  await show(game);
  const visible=await until(() => sample(game),s=>!s.hidden&&s.events.slice(before.events.length)
    .some(e=>e.type==="visibilitychange"&&e.trusted&&e.visibility==="visible"),"native resume",15000);
  nativeCycle(before,hidden,visible);
  return {hidden,visible};
}
async function preflight(browser) {
  const context=proofContext(browser);
  const {page,sibling}=await openBackgroundProofPages(context);
  try {
    await observe(page); await observe(sibling); await show(page);
    const before=await sample(page);
    const cycle=await background(page,sibling,before);
    console.log("PASS R473 native tab capability",JSON.stringify(cycle.visible.events.slice(before.events.length)));
  } finally { await page.close().catch(()=>{}); await sibling.close().catch(()=>{}); }
}
async function journey(browser,origin,which,stickPoint) {
  const mobile=which!=="desktop";
  const context=proofContext(browser);
  let page,sibling;
  try {
    ({page,sibling}=await openBackgroundProofPages(context));
    const cdp=await pageSession(context,page,mobile);
    await observe(sibling); await sibling.bringToFront();
    assert.ok((await page.goto(origin+"/penthouse/",{waitUntil:"domcontentloaded"}))?.ok());
    await observe(page); await show(page);
    const scene=page.locator('[data-engine="avante-room-step"]');
    await scene.and(page.locator('[data-ready="ready"][data-avatar="ready"]')).waitFor({timeout});
    const canvas=scene.locator("canvas").first();
    if(which==="map") {
      await canvas.evaluate(el=>{
        const extension=el.getContext("webgl2")?.getExtension("WEBGL_lose_context");
        if(!extension) throw Error("genuine WebGL loss unavailable");
        extension.loseContext();
      });
      await scene.and(page.locator('[data-ready="map"]')).waitFor({timeout});
    }
    await measure(canvas);
    await canvas.focus();
    const read=()=>sample(page), start=await read();
    const touch=async(type,direction)=>cdp.send("Input.dispatchTouchEvent",{
      type,touchPoints:direction?[{...await stickPoint(scene,direction),id:1}]:[],
    });
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
    const movedFrom=(from)=>s=>s.state?.steps>from.state.steps&&distance(s.state,from.state)>.2&&s.state.gait!=="idle";
    if(mobile) await touch("touchStart","up");
    else {await page.keyboard.down("w");await page.keyboard.down("ArrowUp");}
    try {
      await until(read,movedFrom(start),"real input must move the player");
      await canvas.evaluate((node,touchView)=>{
        const p=window.__r473Probe, focus=document.activeElement;
        // A real touch on the non-focusable stick can leave focus on body.
        // Distinguish that from keyboard ownership; never call arbitrary
        // retained activeElement the game canvas focus.
        p.focus=focus;p.focusKind=focus===node?"canvas":touchView&&focus===document.body?"body-touch":"unrelated";
      },mobile);
      const before=await read();
      assert.notEqual(before.state.gait,"idle","still moving at tab switch");
      assert.ok((mobile?["canvas","body-touch"]:["canvas"]).includes(before.focusKind),"correct focus target before hidden");
      assert.ok(mobile ? before.state.stick&&before.events.some(e=>e.type==="pointerdown"&&e.trusted&&e.pointerType==="touch") :
        ["KeyW","ArrowUp"].every(code=>before.events.some(e=>e.type==="keydown"&&e.trusted&&e.code===code)),"real input held");
      const {hidden,visible}=await background(page,sibling,before);
      // Keep our original key/touch down until after both fresh stationary
      // samples. This is not a keyup/touchEnd test.
      assert.ok(Number.isInteger(hidden.solverSteps),"actual hidden solver boundary recorded");
      const first=await until(read,s=>s.state?.steps>=hidden.solverSteps+8&&s.solverSteps>=hidden.solverSteps+8,"simulation resumes");
      const next=await until(read,s=>s.state?.steps>=first.state.steps+8&&s.solverSteps>=first.solverSteps+8,"another eight fresh simulation ticks");
      nativeCycle(before,hidden,next);
      stationary(first,next);
      assert.equal(next.focusKind,before.focusKind);
      const trace=await page.evaluate(()=>window.__r473Probe.trace.slice());
      exactBoundary(trace,which!=="map");
      const lifecycle=next.events.slice(before.events.length);
      if(!mobile) assert.ok(!lifecycle.some(e=>e.type==="keyup"&&["KeyW","ArrowUp"].includes(e.code)),"no keyup delivered across native tab switch");
      console.log("PASS R473",which,JSON.stringify({before:before.state,hidden:hidden.state,visible:visible.state,first:first.state,next:next.state,
        focus:next.focusKind,events:lifecycle,actualTrace:trace}));
      if(!mobile){
        // Separate from the no-new-event native proof above: the runner still
        // owns W, so a second real keydown must deliver repeat=true. An old
        // repeating key is not a fresh press and must not re-arm input.
        const repeatBefore=await read();await page.keyboard.down("w");
        const delivered=await until(read,s=>s.events.slice(repeatBefore.events.length)
          .some(e=>e.type==="keydown"&&e.code==="KeyW"&&e.trusted&&e.repeat===true),
          "browser did not deliver the real repeated keydown",15000);
        const repeatAfter=await until(read,s=>s.solverSteps>=repeatBefore.solverSteps+16&&s.state?.steps>=repeatBefore.state.steps+16,"solver remains live after repeated key");
        const repeatTrace=await page.evaluate(()=>window.__r473Probe.trace.slice());
        const repeatEvents=delivered.events.slice(repeatBefore.events.length);
        console.log("R473 actual repeat after resume",JSON.stringify({before:repeatBefore.state,after:repeatAfter.state,events:repeatEvents,actualTrace:repeatTrace.slice(trace.length)}));
        assert.ok(!repeatAfter.events.slice(repeatBefore.events.length).some(e=>e.type==="keyup"&&e.code==="KeyW"),"no release before repeat test");
        exactBoundary(repeatTrace,true);stationary(next,repeatAfter);
        console.log("PASS R473 stale repeat cannot re-arm after native resume");
      }
    } finally {
      if(mobile) await touch("touchEnd"); else {await page.keyboard.up("ArrowUp");await page.keyboard.up("w");}
    }
    const stopped=await read();
    if(mobile) await touch("touchStart","up");else await page.keyboard.down("w");
    try {const again=await until(read,movedFrom(stopped),"fresh input after resume moves");console.log("PASS R473",which,"fresh input",JSON.stringify(again.state));}
    finally {if(mobile) await touch("touchEnd");else await page.keyboard.up("w");}
  } finally { await page?.close().catch(()=>{}); await sibling?.close().catch(()=>{}); }
}
const isMain=process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url);
if(isMain&&process.argv.includes("--self-test")) selfTest();
else if(isMain) {
  const {chromium}=await import("playwright");
  const {stickPoint}=await import("./lib/touch-stick.mjs");
  const origin=process.argv[2]||"http://127.0.0.1:3001";
  const native=await launchNativeBrowser(chromium);
  try {
    await preflight(native.browser);
    const failures=[];
    for(const which of ["desktop","mobile","map"]){
      try {await journey(native.browser,origin,which,stickPoint);}
      catch(error){failures.push(which);console.error("FAIL R473",which,error.stack||error);}
    }
    assert.deepEqual(failures,[],"native R473 journeys must all pass");
  } finally {await native.close();}
}
