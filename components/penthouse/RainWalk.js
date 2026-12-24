"use client";
import {useEffect,useRef,useState} from "react";
import * as physics from "../../packages/avante-engine/src/room.js";
import {fixedRoomClock} from "../../packages/avante-engine/src/room-session.js";
import {available, createRainBlock, greeting, machine} from "../../packages/avante-engine/src/rain-block.js";
import {streetSound} from "../../lib/penthouse/rain-sound.js";
import {rainScene} from "../../lib/penthouse/rain-scene.js";
import { createInputOwnership } from "../../lib/penthouse/input-ownership.js";
import styles from "./Penthouse.module.css";

const labels={yuzu:"Yuzu soda",tea:"Roasted tea",collect:"Collect can",inspect:"Inspect can",open:"Open can"};
const keys={KeyW:"up",KeyS:"down",KeyA:"left",KeyD:"right",ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",KeyQ:"turnLeft",KeyR:"turnRight"};
const directions=[["up","↑"],["left","←"],["down","↓"],["right","→"]];
function hint(s){
  if(s.phase==="opened")return s.drink+" · opened";
  if(s.phase==="held"||s.phase==="inspect")return s.drink+" · sealed";
  if(!s.near)return s.line||(s.greetingTicks?greeting:"Walk toward the blue vending machine.");
  if(s.phase==="idle"&&s.line)return s.line;
  if(s.phase==="dispense")return "Dispensing…";
  return s.phase==="ready"?"Your can is in the tray.":"Pick a drink.";
}

export default function RainWalk({onExit}) {
  const dialog=useRef(null),canvas=useRef(null),controls=useRef(null);
  const [hud,setHud]=useState({phase:"idle"});
  const [fault,setFault]=useState(false);
  useEffect(()=>{
    const panel=dialog.current, node=canvas.current;
    panel.showModal();
    const block=createRainBlock(physics), clock=fixedRoomClock();
    let view;
    try { view=rainScene(node,block); }
    catch { setFault(true); return ()=>panel.close(); }
    let audio,action,drag,turn=0,look=0,raf,previous="";
    const held=createInputOwnership();
    function listen(){
      if(!window.AudioContext)return;
      audio??=streetSound(); audio.resume();
    }
    function use(id){listen();action??=id;}
    controls.current={held,listen,use};
    function clear(){
      clock.pause();held.clear();action=drag=null;turn=look=0;audio?.pause();
    }
    function down(e){
      if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
      if(keys[e.code]){e.preventDefault();listen();held.press("keyboard:"+e.code,keys[e.code]);}
      if(e.code==="KeyE"||e.code==="Digit1"||e.code==="Digit2"){
        e.preventDefault();use(available(block.state)[Number(e.code==="Digit2")]);
      }
    }
    const up=e=>{if(keys[e.code])held.release("keyboard:"+e.code);};
    const start=e=>{listen();node.setPointerCapture(e.pointerId);drag=e;};
    const move=e=>{
      if(e.pointerId!==drag?.pointerId)return;
      turn+=(e.clientX-drag.clientX)*.004;
      look+=(drag.clientY-e.clientY)*.004;
      drag=e;
    };
    const end=()=>{drag=null;};
    const axis=(a,b)=>Number(held.active(a))-Number(held.active(b));
    const {state:s,room}=block;
    function tick(now){
      raf=requestAnimationFrame(tick);
      if(document.hidden||!panel.open){held.clear();return;}
      clock.frame(now,()=>{
        const before=s.phase;
        const event=block.step({forward:axis("up","down"),right:axis("right","left"),
          turn:turn+axis("turnRight","turnLeft")*.032,look,action});
        action=null;turn=look=0;
        if(event.foot)audio?.foot();
        if(s.phase!==before)audio?.play(s.phase);
      });
      audio?.update(room.player,machine);
      view.draw(now);
      const key=[s.phase,s.near,!!s.greetingTicks].join();
      if(previous!==key){previous=key;setHud({...s});}
      panel.dataset.tick=room.steps;
      panel.dataset.x=room.player.x;
      panel.dataset.z=room.player.z;
    }
    const events=[[window,"keydown",down],[window,"keyup",up],[window,"blur",clear],
      [document,"visibilitychange",clear],[node,"pointerdown",start],[node,"pointermove",move],
      [node,"lostpointercapture",end]];
    for(const [target,name,fn] of events)target.addEventListener(name,fn);
    raf=requestAnimationFrame(tick);
    return ()=>{
      cancelAnimationFrame(raf); controls.current=null;
      for(const [target,name,fn] of events)target.removeEventListener(name,fn);
      audio?.dispose();view.dispose();panel.close();
    };
  },[]);
  return <dialog className={styles.rain} ref={dialog} aria-label="Rain walk" onCancel={onExit} data-phase={hud.phase}>
    <div className={styles.shell}>
      <header className={styles.header}><div><span>Kanda Afterlight</span><h2>Lantern Lane</h2></div>
        <button type="button" onClick={onExit}>Return to Skyhouse</button></header>
      <div className={styles.stage}>
        <canvas ref={canvas} className={styles.canvas} aria-label="Rainy lane. Walk with WASD, drag to look, E to use."/>
        {fault?<p className={styles.center}>This walk needs WebGL.</p>:<>
          <div className={styles.pad}>
            {directions.map(([id,glyph])=><button key={id} type="button" aria-label={id} data-direction={id}
              onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);controls.current.listen();controls.current.held.press("pointer:"+e.pointerId,id);}}
              onLostPointerCapture={e=>controls.current?.held.release("pointer:"+e.pointerId)}
              onPointerUp={e=>controls.current?.held.release("pointer:"+e.pointerId)}
              onPointerCancel={e=>controls.current?.held.release("pointer:"+e.pointerId)}>{glyph}</button>)}
          </div>
          <div className={styles.actions}>{available(hud).map((id,i)=><button className={styles.use} type="button"
            key={id} onClick={()=>controls.current.use(id)}>{labels[id]} <kbd>{i?"2":"E"}</kbd></button>)}</div>
        </>}
      </div>
      <footer className={styles.footer}><p role="status">{hint(hud)}</p><span>WASD · drag to look · E use</span></footer>
    </div>
  </dialog>;
}
