"use client";

import { useEffect,useRef,useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { isTopWindow } from "../desktopFocus";
import { ROOM_STEP } from "../../packages/avante-engine/src/room.js";
import { currentRoom, createPenthouse, interact, movePenthouse, nearestTarget } from "../../lib/penthouse/runtime.js";
import { ROOMS } from "../../lib/penthouse/layout.js";
import styles from "./Penthouse.module.css";

const Room07=dynamic(()=>import("../room07/Room07"),{ssr:false,loading:()=> <p role="status">Loading Room 07…</p>});
const boot={room:"entry",target:"",x:0,z:0,steps:0};
const keysFor = {
  KeyW:"up",ArrowUp:"up",KeyS:"down",ArrowDown:"down",KeyA:"left",ArrowLeft:"left",
  KeyD:"right",ArrowRight:"right",KeyQ:"turnLeft",KeyR:"turnRight",ShiftLeft:"run",ShiftRight:"run",
};
const keyMap=[["up","Forward","↑"],["left","Left","←"],["down","Back","↓"],["right","Right","→"]];

export function StandalonePenthouse() {
  const room = useSearchParams().get("room");
  return <Penthouse key={room} start={room === "studio" ? "studio" : "entry"} />;
}

export default function Penthouse({win, start="entry"}) {
  const panel=useRef(null),canvas=useRef(null), state=useRef(null);
  const held=useRef({}), paint=useRef(null), camera=useRef("third"), action=useRef(null), sceneUp=useRef(false);
  const drag=useRef(null),turn=useRef({yaw:0,pitch:0}),stopAudio=useRef(null);
  const [hud,setHud]=useState(boot),[ready,setReady]=useState("loading"),[notice,setNotice]=useState("Find Room 07 on the east side.");
  const [avatar,setAvatar]=useState("loading"),[view,setView]=useState("third"),[archive,setArchive]=useState(false);
  const archiveVisible=useRef(false);
  if (!state.current) {
    const studio = win?.path === "studio";
    state.current = createPenthouse(studio ? "studio" : start);
  }

  function returnFromArchive() { archiveVisible.current=false;setArchive(false); }

  function setCamera() {
    camera.current=camera.current==="third"?"first":camera.current==="first"?"portrait":"third";setView(camera.current);
  }
  action.current=()=>{
    if(archiveVisible.current)return;
    const out=interact(state.current);setNotice(out.message);
    if(out.effect==="radio"){
      if(out.on)stopAudio.current=startRadio();else {stopAudio.current?.();stopAudio.current=null;}
    }
    if(out.handoff==="room07"){
      archiveVisible.current=true;setArchive(true);
    }
  };
  useEffect(()=>{
    const world=state.current;
    const node=canvas.current,root=panel.current;
    let ended=false,frame=0,previous=0,acc=0,lastHUD=0,dragging=false;
    const isActive=()=>!root?.closest(".desk-win")||isTopWindow(root);
    // Room physics stays alive even when WebGL is missing; the map and buttons
    // report real positions and interactions, not a fake 3D substitute.
    import("../../lib/penthouse/scene.js").then(({mountPenthouseScene})=>{
      if(ended)return;
      try{
        paint.current=mountPenthouseScene(node,world,{
          onAvatar:(v)=>{if(!ended)setAvatar(v);},
          onContextLost:()=>{sceneUp.current=false;setReady("map");},
        });
        sceneUp.current=true;setReady("ready");
      }catch{setReady("map");}
    }).catch(()=>{if(!ended)setReady("map");});
    function tick(now){
      frame=requestAnimationFrame(tick);
      const dt=previous?Math.min(0.055,(now-previous)/1000):ROOM_STEP;
      previous=now;
      if(document.hidden||!isActive()||archiveVisible.current){acc=0;held.current={};return;}
      const input=camera.current==="portrait"?{}:held.current;
      acc+=dt;
      while(acc>=ROOM_STEP){
        const t=turn.current;
        movePenthouse(world,{
          forward:Number(!!input.up)-Number(!!input.down),
          right:Number(!!input.right)-Number(!!input.left),
          turn:t.yaw+(Number(!!input.turnRight)-Number(!!input.turnLeft))*ROOM_STEP*1.95,
          look:t.pitch,run:!!input.run,
        });
        t.yaw=0;t.pitch=0;acc-=ROOM_STEP;
      }
      const target=nearestTarget(world);
      if(sceneUp.current)paint.current?.draw(dt,camera.current,target);
      if(now-lastHUD>110){
        const p=world.room.player;
        lastHUD=now;setHud({room:currentRoom(world),target:target?.label||"",x:p.x,z:p.z,steps:world.room.steps});
      }
    }
    const down=(event)=>{
      if(event.altKey||event.ctrlKey||event.metaKey||event.target.closest?.("input,textarea,select,[contenteditable=true]")||!isActive()||archiveVisible.current)return;
      const key=keysFor[event.code];
      if(key){held.current[key]=true;event.preventDefault();return;}
      if(event.repeat)return;
      if(event.code==="KeyE"){action.current();event.preventDefault();}
      if(event.code==="KeyV"){setCamera();event.preventDefault();}
    };
    const up=(event)=>{const key=keysFor[event.code];if(key)held.current[key]=false;};
    const clear=()=>{held.current={};turn.current={yaw:0,pitch:0};dragging=false;previous=0;};
    const startDrag=(event)=>{
      if(event.button>0)return;
      dragging=true;drag.current={x:event.clientX,y:event.clientY};node.setPointerCapture?.(event.pointerId);
    };
    const pointer=(event)=>{
      if(!dragging||!drag.current)return;
      turn.current.yaw+=(event.clientX-drag.current.x)*0.005;
      turn.current.pitch=Math.max(-0.2,Math.min(0.2,(drag.current.y-event.clientY)*0.004));
      drag.current={x:event.clientX,y:event.clientY};
    };
    const endDrag=()=>{dragging=false;drag.current=null;};
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("blur",clear);
    document.addEventListener("visibilitychange",clear);
    node.addEventListener("pointerdown",startDrag);node.addEventListener("pointermove",pointer);
    node.addEventListener("pointerup",endDrag);node.addEventListener("pointercancel",endDrag);node.addEventListener("lostpointercapture",endDrag);
    frame=requestAnimationFrame(tick);
    return ()=>{
      ended=true;cancelAnimationFrame(frame);stopAudio.current?.();stopAudio.current=null;
      sceneUp.current=false;paint.current?.dispose();paint.current=null;
      window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",clear);
      document.removeEventListener("visibilitychange",clear);
      node.removeEventListener("pointerdown",startDrag);node.removeEventListener("pointermove",pointer);
      node.removeEventListener("pointerup",endDrag);node.removeEventListener("pointercancel",endDrag);node.removeEventListener("lostpointercapture",endDrag);
    };
  },[]);

  const press=(key)=>({
    onPointerDown:(e)=>{e.currentTarget.setPointerCapture?.(e.pointerId);held.current[key]=true;},
    onPointerUp:()=>{held.current[key]=false;},
    onPointerCancel:()=>{held.current[key]=false;},
    onLostPointerCapture:()=>{held.current[key]=false;},
    onKeyDown:(e)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();held.current[key]=true;}},
    onKeyUp:(e)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();held.current[key]=false;}},
    onBlur:()=>{held.current[key]=false;},
  });
  const location=ROOMS.find((r)=>r.id===hud.room)?.label||"Elevator foyer";
  return (
    <section ref={panel} className={styles.shell} aria-label="s&amp;box · Kanda Skyhouse" data-engine="avante-room-step" data-zone={hud.room} data-ready={ready} data-avatar={avatar} data-steps={hud.steps}>
      <header className={styles.header}>
        <div><span>s&amp;box / 01</span><h1>Kanda Skyhouse</h1></div>
        <p><i /> Avante Engine <small>PENTHOUSE ONLY</small></p>
      </header>
      <div className={styles.stage}>
        <canvas ref={canvas} tabIndex={0} className={styles.canvas} aria-label="Walkable first and third person penthouse. Use W A S D or movement buttons." />
        {ready==="loading"&&<p className={styles.center} role="status">Preparing the penthouse…</p>}
        {ready==="map"&&<p className={styles.center} role="status">3D isn’t available here. The floor plan and interaction controls still work.</p>}
        {ready==="ready"&&view==="third"&&avatar==="unavailable"&&<p className={styles.center} role="status">Character asset unavailable. Switch to eye view.</p>}
        <div className={styles.where}><span>LEVEL 07 / INTERIOR</span><strong>{location}</strong></div>
        <PenthouseMap hud={hud} large={ready==="map"}/>
        <div className={styles.pad} aria-label="Movement">
          {keyMap.map(([key,label,glyph])=><button key={key} type="button" aria-label={label} data-direction={key} {...press(key)}>{glyph}</button>)}
        </div>
        <div className={styles.actions}>
          <button type="button" onClick={setCamera}>View: {view==="third"?"Chase":view==="first"?"Eye":"Portrait"}</button>
          <button type="button" onClick={()=>action.current()} aria-disabled={!hud.target} className={styles.use}>{hud.target||"Move near a fixture"} <kbd>E</kbd></button>
        </div>
      </div>
      <footer className={styles.footer}>
        <p role="status">{notice}</p>
        <span>WASD · drag to look · Q/R turn · E use · V camera</span>
      </footer>
      {archive&&<div className={styles.archive} role="dialog" aria-label="Room 07 studio">
        <button type="button" onClick={returnFromArchive}>← Return to penthouse</button>
        <Room07 inStudio onExit={returnFromArchive} />
      </div>}
    </section>
  );
}
function PenthouseMap({hud,large}){
  return <svg viewBox="0 0 180 160" className={large?styles.largeMap:styles.map} aria-label="Floor plan">
    {ROOMS.map(({id,bounds:[x0,x1,z0,z1]})=><rect key={id} x={(x0+9)*10} y={(z0+8)*10} width={(x1-x0)*10} height={(z1-z0)*10} data-current={hud.room===id}/>)}
    <circle cx={(hud.x+9)*10} cy={(hud.z+8)*10} r="4.3"/>
  </svg>;
}
function startRadio(){
  const Controller=window.AudioContext||window.webkitAudioContext;
  if(!Controller)return ()=>{};
  let audio;
  try{audio=new Controller();}catch{return ()=>{};}
  audio.resume().catch(()=>{});
  const notes=[146.83,174.61,196,220,196,174.61,130.81,164.81];
  let beat=0;
  function play(){
    if(audio.state!=="running")return;
    const tone=audio.createOscillator(), level=audio.createGain(), now=audio.currentTime;
    tone.type="sine";tone.frequency.value=notes[beat++%notes.length];
    level.gain.setValueAtTime(0,now);level.gain.linearRampToValueAtTime(0.05,now+0.025);
    level.gain.exponentialRampToValueAtTime(0.0003,now+0.33);
    tone.connect(level);level.connect(audio.destination);tone.start(now);tone.stop(now+0.36);
  }
  play();const timer=window.setInterval(play,450);
  return ()=>{window.clearInterval(timer);audio.close().catch(()=>{});};
}
