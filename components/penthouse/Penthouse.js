"use client";

import { useEffect,useRef,useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { isTopWindow } from "../desktopFocus";
import { ROOM_STEP } from "../../packages/avante-engine/src/room.js";
import { currentRoom, createPenthouse, espressoState, interact, movePenthouse, nearestTarget, grab, handAction, takeSeat } from "../../lib/penthouse/runtime.js";
import { roomAudio } from "../../lib/penthouse/audio";
import { SKYHOUSE_TITLE, WORLD_TITLE } from "../../lib/penthouse/identity";
import { ROOMS } from "../../lib/penthouse/layout.js";
import { createInputOwnership, isKeyRepeat } from "../../lib/penthouse/input-ownership.js";
import { createAnalogStick } from "../../lib/penthouse/analog-stick.js";
import MoveStick from "./MoveStick";
import StudioPC from "./StudioPC";
import styles from "./Penthouse.module.css";

const RainWalk=dynamic(()=>import("./RainWalk"),{ssr:false});
const StreetWalk=dynamic(()=>import("./StreetWalk"),{ssr:false});
const PracticeDrive=dynamic(()=>import("./PracticeDrive"),{ssr:false});
const Room07=dynamic(()=>import("../room07/Room07"),{ssr:false,loading:()=> <p role="status">Loading Room 03…</p>});
const boot={room:"entry",target:"",x:0,z:0,steps:0};
const keysFor = {
  KeyW:"up",ArrowUp:"up",KeyS:"down",ArrowDown:"down",KeyA:"left",ArrowLeft:"left",
  KeyD:"right",ArrowRight:"right",KeyQ:"turnLeft",KeyR:"turnRight",ShiftLeft:"run",ShiftRight:"run",
};

export function StandalonePenthouse() {
  const room = useSearchParams().get("room");
  return <Penthouse key={room} start={room === "studio" ? "studio" : "entry"} standalone />;
}

export default function Penthouse({win, start="entry", standalone=false}) {
  const panel=useRef(null),canvas=useRef(null), state=useRef(null);
  const [stick]=useState(createAnalogStick);
  const held=useRef(null), paint=useRef(null), camera=useRef("third"), action=useRef(null), sceneUp=useRef(false);
  const drag=useRef(null),turn=useRef({yaw:0,pitch:0});
  const [hud,setHud]=useState(boot),[ready,setReady]=useState("loading"),[notice,setNotice]=useState(win?.path==="studio"||start==="studio"?"Room 03 · the PC is on the desk by the window.":"Find Room 03 on the east side.");
  const [avatar,setAvatar]=useState("loading"),[view,setView]=useState("third"),[archive,setArchive]=useState(false);
  const [photo,setPhoto]=useState(null),[takingPhoto,setTakingPhoto]=useState(false);
  const photoUrl=useRef(null),shutterBusy=useRef(false);
  const [pc,setPC]=useState(false);
  const [rain,setRain]=useState(false);
  const [driving,setDriving]=useState(false);
  // The exact place the lift was called from, or null while at home.
  const [street,setStreet]=useState(null);
  const walking=useRef(false);
  const archiveVisible=useRef(false),pcVisible=useRef(false);
  const jog=useRef(false);
  // Set while the player walks to the chair; the PC opens when they are seated.
  const booting=useRef(false);
  held.current??=createInputOwnership(()=>stick.clear());
  if (!state.current) {
    const studio = win?.path === "studio";
    state.current = createPenthouse(studio ? "studio" : start);
    // Someone lives here: the far bedside lamp is already on.
    state.current.flags.rightLamp = true;
  }

  const sound=useRef(null);
  function listen() {
    try { sound.current??=roomAudio();sound.current?.resume(); } catch { /* muted browser */ }
  }
  // The archive stays inside this window, so the penthouse behind it goes inert
  // instead of the whole desktop. Focus moves only once that has been rendered.
  const archiveBack=useRef(null);
  function returnFromArchive() { setArchive(false); }
  useEffect(()=>{
    if(archive)archiveBack.current?.focus({preventScroll:true});
    else if(archiveVisible.current){archiveVisible.current=false;canvas.current?.focus({preventScroll:true});}
  },[archive]);

  function openPC() {
    booting.current=false;pcVisible.current=true;held.current.clear();turn.current={yaw:0,pitch:0};
    sound.current?.suspend();setPC(true);
  }
  const startPC=useRef(null);startPC.current=openPC;
  function returnFromPC() {
    // Anything pressed or dragged while the PC was up belongs to the PC.
    held.current.clear();turn.current={yaw:0,pitch:0};drag.current=null;
    pcVisible.current=false;setPC(false);requestAnimationFrame(()=>canvas.current?.focus({preventScroll:true}));
    if(state.current.rest==="studio-pc")setNotice("Seated · walk or press E to stand up");
  }

  // Focus only after the modal is gone and the penthouse is no longer inert.
  useEffect(()=>{
    if(rain||driving||street||!walking.current)return;
    walking.current=false;
    canvas.current?.focus({preventScroll:true});
  },[rain,driving,street]);

  function setCamera() {
    state.current.inspect=null;
    camera.current=camera.current==="third"?"first":camera.current==="first"?"portrait":"third";setView(camera.current);
  }
  async function takePhoto() {
    const mounted=paint.current;
    if(state.current.held!=="camera"||archiveVisible.current||pcVisible.current||walking.current||shutterBusy.current)return;
    if(!sceneUp.current||!mounted){setNotice("The camera needs the live 3D view.");return;}
    shutterBusy.current=true;setTakingPhoto(true);
    try{
      const blob=await mounted.capturePhoto();
      if(paint.current!==mounted)return;
      if(!blob||!sceneUp.current){setNotice("Photo unavailable. Try again in the live 3D view.");return;}
      const url=URL.createObjectURL(blob);
      if(photoUrl.current)URL.revokeObjectURL(photoUrl.current);
      photoUrl.current=url;
      setPhoto({url,name:"kanda-afterlight-"+new Date().toISOString().replace(/[:.]/g,"-")+".png"});
      setNotice("Photo ready to save.");
    }catch{
      if(paint.current===mounted)setNotice("Couldn’t capture this frame. Try again.");
    }finally{
      if(paint.current===mounted){shutterBusy.current=false;setTakingPhoto(false);}
    }
  }
  action.current=(hand=false)=>{
    if(archiveVisible.current||pcVisible.current||walking.current)return;
    // An eager second press on the way down still means sit, not stand.
    if(!hand&&booting.current&&state.current.pose<0.35)return;
    listen();
    const out=hand?grab(state.current):interact(state.current);
    setNotice(out.message);sound.current?.click(out.ok);
    if(out.handoff==="street"){
      const {x,z,yaw,pitch}=state.current.room.player;
      held.current.clear();turn.current={yaw:0,pitch:0};sound.current?.suspend();
      walking.current=true;setStreet({x,z,yaw,pitch});
    }
    if(out.handoff==="studio-pc"){
      const world=state.current;
      held.current.clear();
      if(camera.current==="portrait"){camera.current="third";setView("third");}
      const seated=world.rest==="studio-pc"&&world.pose===1;
      const quick=!sceneUp.current;
      if(!seated&&takeSeat(world,{quick})&&!quick){booting.current=true;setNotice("Taking a seat");}
      else openPC();
    }
    if(out.handoff==="room07"){
      archiveVisible.current=true;held.current.clear();sound.current?.suspend();setArchive(true);
    }
  };
  useEffect(()=>{
    const world=state.current;
    const node=canvas.current,root=panel.current;
    let ended=false,frame=0,framesDrawn=0,previous=0,acc=0,lastHUD=0;
    const isActive=()=>!root?.closest(".desk-win")||isTopWindow(root);
    // Room physics stays alive even when WebGL is missing; the map and buttons
    // report real positions and interactions, not a fake 3D substitute.
    import("../../lib/penthouse/scene.js").then(({mountPenthouseScene})=>{
      if(ended)return;
      try{
        paint.current=mountPenthouseScene(node,world,{
          onAvatar:(v)=>{if(!ended)setAvatar(v);},
          onContextLost:()=>{sceneUp.current=false;setReady("map");},
          onContextRestored:()=>{sceneUp.current=true;setReady("ready");},
        });
        sceneUp.current=true;setReady("ready");
      }catch{setReady("map");}
    }).catch(()=>{if(!ended)setReady("map");});
    let audible=true,previousTimer=0,previousBrew=0,wasRising=false;
    // The existing opt-in frame benchmark stays unchanged unless lifecycle
    // QA also opts in. Report copies of authoritative state, never mutate it.
    const lifecycleMeasured=()=>node.dataset.measureFrames==="true"&&node.dataset.measureLifecycle==="true";
    const reportLifecycle=(phase,event)=>{
      const p=world.room.player;
      node.dispatchEvent(new CustomEvent("kanda-lifecycle-sample",{detail:{phase,steps:world.room.steps,
        pose:[p.x,p.y,p.z,p.yaw,p.pitch],moving:world.moving,hidden:document.hidden,trusted:event?.isTrusted}}));
    };
    function tick(now){
      frame=requestAnimationFrame(tick);
      if(root)root.dataset.frames=String(++framesDrawn);
      const dt=previous?Math.min(0.09,(now-previous)/1000):ROOM_STEP;
      previous=now;
      if(document.hidden||!isActive()||archiveVisible.current||pcVisible.current||walking.current){
        if(audible)sound.current?.suspend();
        // A look drag still held from before must not turn the view on return.
        audible=false;acc=0;held.current.clear();turn.current={yaw:0,pitch:0};return;
      }
      if(!audible)sound.current?.resume();
      audible=true;
      const portrait=camera.current==="portrait"&&!world.rest;
      const pressed=(name)=>held.current.active(name);
      let spin=0;
      acc+=dt;
      const measure=lifecycleMeasured();
      while(acc>=ROOM_STEP){
        const t=turn.current;
        if(portrait||world.rest==="studio-pc")spin+=t.yaw+(Number(pressed("turnRight"))-Number(pressed("turnLeft")))*ROOM_STEP*1.55;
        movePenthouse(world,{
          forward:Number(pressed("up"))-Number(pressed("down"))+stick.forward,
          right:Number(pressed("right"))-Number(pressed("left"))+stick.right,
          turn:portrait?0:t.yaw+(Number(pressed("turnRight"))-Number(pressed("turnLeft")))*ROOM_STEP*1.95,
          look:portrait?0:t.pitch,run:pressed("run")||jog.current,
        });
        t.yaw=0;t.pitch=0;acc-=ROOM_STEP;
        if(measure)reportLifecycle("step");
      }
      if(booting.current&&(!world.rest||world.rising))booting.current=false;
      if(world.rising&&!wasRising&&world.rest==="studio-pc")setNotice("Standing up");
      wasRising=world.rising;
      const target=nearestTarget(world);
      if(sceneUp.current)paint.current?.draw(dt,camera.current,target,spin);
      sound.current?.update(world);
      if(booting.current&&world.pose===1){startPC.current();return;}
      if(previousTimer&&!world.timer)setNotice("Chime · the meal is ready");
      if(previousBrew&&!world.brew&&world.flags.coffee)setNotice("Espresso poured");
      previousTimer=world.timer;previousBrew=world.brew;
      if(now-lastHUD>110){
        const p=world.room.player;
        lastHUD=now;setHud({room:currentRoom(world),target:target?.label||"",hand:handAction(world)?.label,
          jog:jog.current,pose:world.rest,inspect:world.inspect,espresso:espressoState(world).phase,held:world.held,hot:world.hot,meal:world.meal,yaw:p.yaw,walk:world.moving?(world.running?"run":"walk"):"idle",x:p.x,z:p.z,steps:world.room.steps});
      }
    }
    const down=(event)=>{
      if(event.altKey||event.ctrlKey||event.metaKey||event.target.closest?.("input,textarea,select,[contenteditable=true]")||!isActive()||archiveVisible.current||pcVisible.current||walking.current)return;
      const key=keysFor[event.code];
      // A repeated key is never a fresh press: not after sitting, not after a native tab switch.
      if(key&&isKeyRepeat(event)){event.preventDefault();return;}
      if(key){listen();held.current.press("keyboard:"+event.code,key);event.preventDefault();return;}
      if(event.repeat)return;
      if(event.code==="KeyG"){action.current(true);event.preventDefault();}
      if(event.code==="KeyE"){action.current();event.preventDefault();}
      if(event.code==="KeyV"){setCamera();event.preventDefault();}
      if(event.code==="KeyP"&&world.held==="camera"){void takePhoto();event.preventDefault();}
    };
    const up=(event)=>{if(keysFor[event.code])held.current.release("keyboard:"+event.code);};
    const clear=(event)=>{drag.current=null;if(document.hidden)sound.current?.suspend();held.current.clear();turn.current={yaw:0,pitch:0};previous=0;
      if(event?.type==="visibilitychange"&&lifecycleMeasured())reportLifecycle("visibility",event);
    };
    const startDrag=(event)=>{
      if(event.button>0 || drag.current)return;
      drag.current={x:event.clientX,y:event.clientY,id:event.pointerId};node.setPointerCapture?.(event.pointerId);
    };
    const pointer=(event)=>{
      if(drag.current?.id!==event.pointerId)return;
      turn.current.yaw+=(event.clientX-drag.current.x)*0.005;
      turn.current.pitch=Math.max(-0.2,Math.min(0.2,(drag.current.y-event.clientY)*0.004));
      drag.current={x:event.clientX,y:event.clientY,id:event.pointerId};
    };
    const endDrag=(e)=>{if(e.pointerId===drag.current?.id)drag.current=null;};
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("blur",clear);
    document.addEventListener("visibilitychange",clear);
    node.addEventListener("pointerdown",startDrag);node.addEventListener("pointermove",pointer);
    node.addEventListener("pointerup",endDrag);node.addEventListener("pointercancel",endDrag);node.addEventListener("lostpointercapture",endDrag);
    frame=requestAnimationFrame(tick);
    return ()=>{
      sound.current?.dispose();sound.current=null;
      ended=true;cancelAnimationFrame(frame);
      sceneUp.current=false;paint.current?.dispose();paint.current=null;
      if(photoUrl.current)URL.revokeObjectURL(photoUrl.current);
      photoUrl.current=null;shutterBusy.current=false;
      window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",clear);
      document.removeEventListener("visibilitychange",clear);
      node.removeEventListener("pointerdown",startDrag);node.removeEventListener("pointermove",pointer);
      node.removeEventListener("pointerup",endDrag);node.removeEventListener("pointercancel",endDrag);node.removeEventListener("lostpointercapture",endDrag);
    };
  },[stick]);

  const location=ROOMS.find((r)=>r.id===hud.room)?.label||"Elevator foyer";
  return (
    <section ref={panel} className={styles.shell} aria-label={`${WORLD_TITLE} · ${SKYHOUSE_TITLE}`} data-engine="avante-room-step" data-zone={hud.room} data-ready={ready} data-target={hud.target} data-frames="0" data-avatar={avatar} data-steps={hud.steps} data-pose={hud.pose} data-gait={hud.walk} data-held={hud.held} data-meal={hud.meal} data-hot={hud.hot} data-espresso={hud.espresso} data-inspect={hud.inspect}>
      <header className={styles.header} inert={archive}>
        <div><span>{WORLD_TITLE} / 01</span><h1>{SKYHOUSE_TITLE}</h1></div>
        {standalone ? <a className={styles.backToPlay} href="/play/">Back to Play</a> : <p><i /> Avante Engine <small>PENTHOUSE + FIRST STREET</small></p>}
      </header>
      <div className={styles.stage} inert={archive}>
        <canvas ref={canvas} tabIndex={0} className={styles.canvas} aria-label="Walkable first and third person penthouse. Use W A S D or the movement stick; drag to look." />
        {ready==="loading"&&<p className={styles.center} role="status">Preparing the penthouse…</p>}
        {ready==="map"&&<p className={styles.center} role="status">3D isn’t available here. The floor plan and interaction controls still work.</p>}
        {ready==="ready"&&view==="third"&&avatar==="unavailable"&&<p className={styles.center} role="status">Character asset unavailable. Switch to eye view.</p>}
        <div className={styles.where}><span>LEVEL 07 / INTERIOR</span><strong>{location}</strong></div>
        <PenthouseMap hud={hud} large={ready==="map"}/>
        <div className={styles.pad} aria-label="Movement">
          <button type="button" className={styles.jog} aria-pressed={!!hud.jog} onClick={()=>{jog.current=!jog.current;}}>Jog</button>
          <MoveStick stick={stick} onStart={listen}/>
        </div>
        <div className={styles.actions}>
          {hud.room==="entry"&&!hud.held&&<button type="button" onClick={()=>{
            held.current.clear();turn.current={yaw:0,pitch:0};sound.current?.suspend();
            walking.current=true;setRain(true);
          }}>Rain walk</button>}
          {hud.room==="entry"&&!hud.held&&<button type="button" onClick={()=>{
            held.current.clear();turn.current={yaw:0,pitch:0};sound.current?.suspend();
            walking.current=true;setDriving(true);
          }}>Practice drive</button>}
          <button type="button" onClick={setCamera}>View: {view==="third"?"Chase":view==="first"?"Eye":"Portrait"}</button>
          {hud.held==="camera"&&<button type="button" onClick={takePhoto} disabled={ready!=="ready"||takingPhoto}>Take photo <kbd>P</kbd></button>}
          {hud.hand&&<button type="button" onClick={()=>action.current(true)}>{hud.hand} <kbd>G</kbd></button>}
          <button type="button" onKeyDown={(event)=>{if(event.repeat)event.preventDefault();}} onClick={()=>action.current()} aria-disabled={!hud.target} className={styles.use}>{hud.target||"Move near a fixture"} <kbd>E</kbd></button>
        </div>
      </div>
      <footer className={styles.footer} inert={archive}>
        <p role="status">{notice}</p>
        {photo&&<a className={styles.savePhoto} href={photo.url} download={photo.name}>Save photo</a>}
        <span>WASD · drag or Q/R turn · E use · G grab/drop · V view</span>
      </footer>
      {rain&&<RainWalk onExit={()=>setRain(false)}/>}
      {street&&<StreetWalk anchor={street} onExit={(message)=>{setNotice(message);setStreet(null);}}/>}
      {driving&&<PracticeDrive onExit={()=>setDriving(false)}/>}
      {pc&&<StudioPC onExit={returnFromPC} />}
      {archive&&<div className={styles.archive} role="dialog" aria-label="Room 03 studio">
        <button ref={archiveBack} type="button" onClick={returnFromArchive} onKeyDown={(event)=>{
          if(event.key!=="Escape"||event.repeat)return;
          event.preventDefault();event.stopPropagation();returnFromArchive();
        }}>← Return to penthouse</button>
        <Room07 inStudio onExit={returnFromArchive} />
      </div>}
    </section>
  );
}
function PenthouseMap({hud,large}){
  return <svg viewBox="0 0 180 160" className={large?styles.largeMap:styles.map} aria-label="Floor plan">
    {ROOMS.map(({id,bounds:[x0,x1,z0,z1]})=><rect key={id} x={(x0+9)*10} y={(z0+8)*10} width={(x1-x0)*10} height={(z1-z0)*10} data-current={hud.room===id}/>)}
    <path d="M-3 0L0 -9L3 0Z" fill="#ffc189" transform={`translate(${(hud.x+9)*10} ${(hud.z+8)*10}) rotate(${(hud.yaw||0)*180/Math.PI})`}/>
    <circle cx={(hud.x+9)*10} cy={(hud.z+8)*10} r="4.3"/>
  </svg>;
}
