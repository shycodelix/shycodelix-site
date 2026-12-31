import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin=process.argv[2]||"http://127.0.0.1:35047";
const mobile=process.env.KANDA_PC_MOBILE==="1";
const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH||undefined,
  args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"],
});
try{
  const page=await browser.newPage({
    viewport:mobile?{width:390,height:844}:{width:1140,height:820},hasTouch:mobile,isMobile:mobile,
  });
  const game=page.locator('[data-engine="avante-room-step"]');
  const open=game.getByRole("button",{name:/Use Studio PC/});
  assert.ok((await page.goto(origin+"/penthouse/?room=studio"))?.ok());
  await page.locator('[data-ready="ready"]').waitFor();
  await page.keyboard.down("w");
  try{
    await page.waitForFunction(()=>document.querySelector('svg[aria-label="Floor plan"] circle').cx.baseVal.value>160);
  }finally{await page.keyboard.up("w");}
  await page.keyboard.down("d");
  try{await open.waitFor();}
  finally{await page.keyboard.up("d");}
  await page.locator('[data-gait="idle"]').waitFor();
  if(mobile)await open.tap();else await page.keyboard.press("e");
  const pc=page.getByRole("dialog",{name:"Skyhouse Studio PC"});
  const list=pc.getByRole("list",{name:"Installed games"});
  await list.waitFor();
  assert.equal(await list.getByRole("button").count(),12);
  const readLocation=()=>game.evaluate(el=>{
    const dot=el.querySelector('svg[aria-label="Floor plan"] circle');
    return [dot.getAttribute("cx"),dot.getAttribute("cy"),el.dataset.steps];
  });
  const before=await readLocation();

  // Check before locator actions can scroll a clipped cartridge into view.
  async function checkScreen(title,board,controls){
    const frame=pc.locator(`iframe[title="${title}"]`);
    const cartridge=frame.contentFrame();
    const start=cartridge.getByRole("button",{name:"Start game"});
    await start.waitFor();
    if(mobile)await page.setViewportSize({width:844,height:390});
    await frame.evaluate(el=>new Promise(resolve=>el.contentWindow.requestAnimationFrame(()=>resolve())));
    const screen=await frame.boundingBox();
    for(const control of [start,cartridge.getByRole("img",{name:board}),
      ...controls.map(name=>cartridge.getByRole("button",{name,exact:true}))]){
      const box=await control.boundingBox();
      assert.ok(box && box.x>=screen.x && box.y>=screen.y &&
        box.x+box.width<=screen.x+screen.width && box.y+box.height<=screen.y+screen.height,
        `PC clips ${control}: ${JSON.stringify({box,screen})}`);
    }
    return cartridge;
  }

  await list.getByRole("button",{name:/SNAKE 032/}).click();
  const snake=await checkScreen("SNAKE 032",/Snake board/,["Up","Left","Down","Right","Pause"]);
  if(mobile)await page.setViewportSize({width:390,height:844});
  const start=snake.getByRole("button",{name:"Start game"});
  await start.click();
  await snake.getByRole("img",{name:/Snake board/}).waitFor();
  if(mobile){
    await snake.getByRole("button",{name:"Pause",exact:true}).tap();
  }else{
    await page.keyboard.press("w");
    await page.keyboard.press("Space");
  }
  await snake.getByRole("heading",{name:"Take your time."}).waitFor();
  assert.deepEqual(await readLocation(),before);

  await pc.getByRole("button",{name:"Game library"}).click();
  await list.getByRole("button",{name:/BRICK BREAKER/}).click();
  const bricks=await checkScreen("BRICK BREAKER",/Brick breaker/,["Paddle left","Paddle right","Pause"]);
  const play=bricks.getByRole("button",{name:"Start game"});
  if(mobile)await play.tap();else await play.click();
  const pause=bricks.getByRole("button",{name:"Pause",exact:true});
  if(mobile)await pause.tap();else await pause.click();
  await bricks.getByRole("button",{name:"Resume"}).waitFor();
  assert.deepEqual(await readLocation(),before);
  if(mobile)await page.setViewportSize({width:390,height:844});
  await pc.getByRole("button",{name:"Game library"}).click();

  await list.getByRole("button",{name:/NIGHT RUN/}).click();
  const racer=pc.frameLocator('iframe[title="NIGHT RUN"]');
  await racer.locator('[data-status="playing"]').waitFor();
  await racer.getByRole("button",{name:"Back to installed games"}).click();
  await list.waitFor();
  await pc.getByRole("button",{name:"Back to penthouse"}).click();
  await pc.waitFor({state:"detached"});
  assert.deepEqual((await readLocation()).slice(0,2),before.slice(0,2));
  await page.waitForFunction(()=>document.activeElement===document.querySelector('[data-engine="avante-room-step"] canvas'));

  await page.goto(origin+"/play/cartridge/?game=sbox");
  await page.getByText("No game selected.").waitFor();
  console.log("PASS loaded 12 games, played Snake, Brick Breaker and Night Run, returned without moving, and refused a recursive world");
}finally{await browser.close();}
