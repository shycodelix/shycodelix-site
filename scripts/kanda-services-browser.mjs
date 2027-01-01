/** QA only. BASE=http://127.0.0.1:3017 node scripts/kanda-services-browser.mjs phone wide desktop
 * KANDA_EVENING=1 starts in the foyer and visits the bed, Studio PC and sofa before the lift.
 * TRANSIT=1 omits intermediate screen drawing for software-only travel, never captured frames.
 * All inputs, collision, game logic, action routing and camera use the production page. */
import { strict as assert } from 'node:assert';
import { mkdirSync, appendFileSync } from 'node:fs';
import { stickPoint } from './lib/touch-stick.mjs';
import {chromium} from 'playwright';
const base=process.env.BASE || 'http://127.0.0.1:3017', dir=process.env.DIR||'route-shots';
const fast=process.env.TRANSIT==='1';
const views={phone:[390,844],wide:[844,390],desktop:[1440,900]};
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-compositing']});
async function route(view){
 const [width,height]=views[view],mobile=view!=='desktop';
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,isMobile:mobile,hasTouch:mobile});
 const cd=await page.context().newCDPSession(page);
 const touch=(type,touchPoints=[])=>cd.send('Input.dispatchTouchEvent',{type,touchPoints});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(15000);
 const home=page.locator('[data-engine="avante-room-step"]');
 const street=page.getByRole('dialog',{name:'Seoul street'});
 const button=(root,name)=>root.getByRole('button',{name});
 const streetState=()=>street.evaluate(el=>({...el.dataset}));
 const homeState=()=>home.evaluate(el=>[window.lastDraw.pose,window.lastDraw.mode,...['zone','meal','hot','held','inspect','espresso','pose'].map(k=>el.dataset[k]??null)]);
 const step=async(n=1)=>{for(let i=0;i<n;i++)await page.clock.fastForward(80)};
 const wait=async(test,name,n=80)=>{for(let i=0;i<n;i++){if(await test())return;await step()}throw Error('timed out '+name)};
 async function press(el,k){
  assert.ok(await el.isVisible(),'expected button '+el);
  if(!mobile&&k)return page.keyboard.press(k);
  const r=await el.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
  assert.ok(x>0&&x<width&&y>0&&y<height,'offscreen '+el);
  if(mobile)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
 }
 async function move(scope,key,start){
  if(!mobile)return start?page.keyboard.down(key):page.keyboard.up(key);
  if(!start)return touch('touchEnd');
  await touch('touchStart',[{...await stickPoint(scope,({w:'up',s:'down',a:'left',d:'right'})[key]),id:1}]);
 }
 async function walk(scope,axis,target){
  const out=scope===street;
  const read=async()=>out?+(await streetState())[axis]:(await homeState())[0][axis==='x'?0:2];
  const from=await read(),sign=Math.sign(target-from);
  if(Math.abs(target-from)<.16)return;
  const key=axis==='x'?(sign>0===out?'a':'d'):(sign>0===out?'w':'s');
  let last=from,stuck=0;
  await move(scope,key,true);
  try{
   for(let i=0;i<360;i++){
    await step();const at=await read();
    if(sign*(target-at)<.15)break;
    stuck=Math.abs(at-last)<.0001?stuck+1:0;
    assert.ok(stuck<6,'blocked '+axis+' at '+at+' heading to '+target);
    last=at;
   }
  }finally{await move(scope,key,false)}
  await step(2);const end=await read();
  console.log(view,axis,end.toFixed(2));assert.ok(Math.abs(end-target)<.18);
 }
 const x=n=>walk(street,'x',n),z=n=>walk(street,'z',n);
 async function action(name){
  const first=street.locator('button:has(kbd)').first();
  await wait(()=>first.isVisible(),name,6);
  console.log(view,name,await first.innerText());await press(first,'e');await step(3);
 }
 async function shot(label,root=street){
  if(fast)await page.evaluate(()=>window.inTransit=false);
  await step(2);
  const record=await root.evaluate(el=>{
   const c=el.querySelector('canvas'),d=window.lastDraw;
   return {data:{...el.dataset},text:el.innerText,canvas:[c.width,c.height],calls:+c.dataset.calls||d?.calls,triangles:+c.dataset.triangles||d?.triangles};
  });
  assert.equal(record.data.ready,'ready');assert.ok(record.calls&&record.triangles);
  await page.screenshot({path:dir+'/'+view+'-'+label+'.png'});
  appendFileSync(dir+'/metrics.jsonl',JSON.stringify({view,label,fast,...record})+'\n');
  if(fast)await page.evaluate(()=>window.inTransit=true);
 }
 // One uninterrupted visit. The PC must return to the same pose before
 // we follow the original services route, without a reset or a deep link.
 async function evening(){
  const go=(axis,n)=>walk(home,axis,n);
  const use=async(name)=>{await press(button(home,name),'e');await step(16)};
  const rest=async(name,id)=>{
   await use(name);assert.equal(await home.getAttribute('data-pose'),id);
   await shot(id,home);
   await use(/Get up|Stand up/);assert.equal(await home.getAttribute('data-pose'),null);
  };
  await go('z',-4.64);await use(/Suite door/);await go('x',5.6);
  await rest(/Lie down/,'bed');await go('x',.7);
  await go('z',3.8);await use(/Room 03 studio door/);
  await go('x',7.5);await go('z',5.16);
  const stood=await homeState();
  await use(/Use Studio PC/);
  const pc=page.getByRole('dialog',{name:'Skyhouse Studio PC'});
  await wait(()=>pc.isVisible(),'PC');
  // The landscape PC library and cartridge each scroll inside the dialog.
  const choose=async el=>{await el.scrollIntoViewIfNeeded();await press(el)};
  const library=button(pc,/SNAKE 032/);
  await wait(()=>library.isVisible(),'library');
  const frozen=await homeState();
  await choose(library);
  const game=pc.frameLocator('iframe[title="SNAKE 032"]');
  const start=button(game,/Start game/);
  await wait(()=>start.isVisible(),'Snake start');await choose(start);await step(2);
  const board=game.getByRole('img',{name:/Snake board/});
  await wait(()=>board.isVisible(),'Snake board');
  // Snake.js paints the head #8bf7a6 on row 10 before the first turn.
  const headRow=()=>board.evaluate(canvas=>{
   const ctx=canvas.getContext('2d'),cell=canvas.width/20;
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
   for(let y=0;y<20;y++)for(let col=0;col<20;col++){
    const i=4*(Math.floor((y+.5)*cell)*canvas.width+Math.floor((col+.5)*cell));
    if(pixels[i]===139&&pixels[i+1]===247&&pixels[i+2]===166)return y;
   }
   return -1;
  });
  assert.equal(await headRow(),10);
  if(mobile)await choose(game.getByRole('button',{name:'Up',exact:true}));
  else await page.keyboard.press('ArrowUp');
  await wait(async()=>await headRow()===9,'Snake upward turn',10);
  assert.deepEqual(await homeState(),frozen,'PC input stays inside the game');
  await page.screenshot({path:dir+'/'+view+'-snake.png'});
  await press(button(pc,/Game library/));await wait(()=>library.isVisible(),'back to library');
  await press(button(pc,/Back to penthouse/));await step(4);
  assert.ok(await home.locator('canvas').first().evaluate(c=>document.activeElement===c));
  await use(/Stand up/);await wait(async()=>!await home.getAttribute('data-pose'),'stand up');assert.deepEqual(await homeState(),stood);
  await go('z',3.8);await go('x',.7);await go('z',-3.94);await go('x',-2.2);
  await rest(/Sit on sofa/,'sofa');await go('x',.7);
 }
 try{
  await page.clock.install({time:new Date('2026-12-27T10:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-27T10:01:00Z'));
  if(fast)await page.addInitScript(()=>{
   window.inTransit=true;const proto=window.WebGL2RenderingContext.prototype;
   for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
    const submit=proto[name];proto[name]=function(...args){
     if(window.inTransit&&this.canvas.isConnected&&!this.getParameter(this.FRAMEBUFFER_BINDING))return;
     return submit.apply(this,args);
    };
   }
  });
  await page.addInitScript(()=>{
   let seed=466;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   document.addEventListener('kanda-rendered-frame',e=>window.lastDraw=e.detail,true);
  });
  await page.goto(base+'/penthouse/',{waitUntil:'networkidle',timeout:90000});
  await wait(async()=>await home.getAttribute('data-ready')==='ready','game');
  await home.locator('canvas').first().evaluate(c=>c.dataset.measureFrames='true');
  await step(12);await press(button(home,/Jog/));await press(button(home,/View:/),'v');await step(2);
  if(process.env.KANDA_EVENING==='1')await evening();
  await walk(home,'z',5.32);await walk(home,'x',-6.36);
  const anchor=await homeState();
  await press(button(home,/Call elevator/),'e');await wait(()=>street.isVisible(),'lift');
  await wait(async()=>(await streetState()).lift==='open','lift open');
  await move(street,'w',true);
  try{await wait(()=>button(street,/Ask the way/).isVisible(),'guide')}finally{await move(street,'w',false)}
  await press(button(street,/Ask the way/),'e');await step(3);
  assert.match(await street.innerText(),/미터.*m on foot/);
  await press(button(street,/Jog/));await step(2);
  await z(206);await shot('approach');
  for(const [id,cx,receipt] of [['store',146,1],['cafe',160,2],['kiosk',174,2]]){
   await x(cx);await z(212.8);
   if(id==='kiosk'){
    await action('directions');assert.equal((await streetState()).destination,'store');
    await shot('kiosk');
   }else{
    await action('select');
    if(id==='store'){
     await press(button(street,/Cancel/),'2');await step(3);
     assert.equal(+(await streetState()).receipts,0);
     assert.equal((await streetState()).item,'');
     await action('select');
    }
    await action('buy');
    const paid=await streetState();assert.equal(paid.item,id==='store'?'yuzu':'toast');assert.equal(+paid.receipts,receipt);
    await action('inspect');
    if(id==='cafe'){
     await z(212.4);await x(161.1);await action('sit');
     assert.equal((await streetState()).seated,'true');
    }
    await shot(id);await action('consume');assert.equal((await streetState()).item,'');
    if(id==='cafe'){
     await action('stand');assert.notEqual((await streetState()).seated,'true');await x(cx);
    }
   }
   assert.equal(+(await streetState()).receipts,receipt);
   await z(206);
  }
  await x(160);await z(169.2);
  await press(button(street,/Ride up home/),'e');
  await wait(async()=>!await street.isVisible(),'home');await step(4);
  assert.deepEqual(await homeState(),anchor);assert.ok(await page.evaluate(()=>document.activeElement.tagName==='CANVAS'));
  await shot('return',home);
  const wallet=await page.evaluate(()=>JSON.parse(localStorage.getItem('kanda.south-arcade.v1')));
  assert.deepEqual(wallet.receipts,[{id:1,item:'yuzu',cost:1500},{id:2,item:'toast',cost:3000}]);
  assert.equal(wallet.balance,7500);assert.equal(wallet.destination,'store');assert.equal(wallet.item,null);
  console.log('wallet',wallet);
  await press(button(home,/Call elevator/),'e');await wait(()=>street.isVisible(),'re-entry');
  await wait(async()=>(await streetState()).lift==='open','second lift open');
  const again=await streetState();assert.equal(+again.receipts,2);
  assert.equal(again.item,'');assert.equal(again.destination,'store');
  if(mobile){
   const stick={...await stickPoint(street,'up'),id:1};
   const look={x:width*.55,y:height*.42,id:2};
   await touch('touchStart',[stick]);
   await touch('touchStart',[stick,look]);
   await touch('touchMove',[stick,{...look,x:look.x+60}]);await step(2);
   const moved=await streetState();
   assert.ok(+moved.z>+again.z && +moved.yaw>+again.yaw+.1);
   await touch('touchCancel');await step(3);
   const stopped=await streetState();await step(4);
   const after=await streetState();
   for(const k of ['x','z','yaw'])assert.equal(after[k],stopped[k]);
   console.log('PASS simultaneous stick and look, touch cancellation');
  }
  await press(button(street,/Ride up home/),'e');
  await wait(async()=>!await street.isVisible(),'second home');await step(4);
  assert.deepEqual(await homeState(),anchor);assert.ok(await page.evaluate(()=>document.activeElement.tagName==='CANVAS'));
  assert.deepEqual(errors,[]);
  console.log('PASS',view,'services, exact home and focus',anchor);
 }catch(e){
  console.log(view,'failure',errors,await street.isVisible()?await streetState():await homeState().catch(()=>null),await page.locator('body').innerText().catch(()=>null));
  throw e;
 }finally{await page.close()}
}
try{for(const view of process.argv.length>2?process.argv.slice(2):['phone'])await route(view)}finally{await browser.close()}
