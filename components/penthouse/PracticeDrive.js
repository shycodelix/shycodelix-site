"use client";

import {useEffect,useId,useRef,useState} from "react";
import {createPracticeDrive,PRACTICE_TUNES} from "../../packages/avante-embedded/src/kanda-practice-drive.js";
import {mountPracticeScene} from "../../lib/penthouse/practice-scene.js";
import {createPracticeAudio} from "../../lib/penthouse/practice-audio.js";
import { createInputOwnership } from "../../lib/penthouse/input-ownership.js";
import styles from "./PracticeDrive.module.css";

const keys={KeyW:"throttle",ArrowUp:"throttle",KeyS:"brake",ArrowDown:"brake",
  KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right",Space:"handbrake"};
const controls=[
  ["left","Steer left","←"],["right","Steer right","→"],["handbrake","Handbrake","Slide"],
  ["brake","Brake or reverse","Brake / R"],["throttle","Accelerate","Go"],
];

export default function PracticeDrive({onExit}){
  const dialog=useRef(null),canvas=useRef(null),exit=useRef(null),restart=useRef(null);
  const applyTune=useRef(null),toggleAudio=useRef(null),tuneId=useId();
  const [currentTune,setCurrentTune]=useState("stock"),[selectedTune,setSelectedTune]=useState("stock");
  const [audioState,setAudioState]=useState("off");
  const held=useRef(createInputOwnership());
  const [view,setView]=useState("loading"),[gauges,setGauges]=useState("0 km/h · N");
  useEffect(()=>{
    const panel=dialog.current,node=canvas.current;
    panel.showModal();
    exit.current.focus({preventScroll:true});
    const drive=createPracticeDrive();
    let renderer,frame=0,last=null,lost=false,previous="";
    let audio,engineAudible=false,audioStarting=false,disposed=false;
    const clear=()=>{held.current.clear();last=null;audio?.quiet();};
    toggleAudio.current=async()=>{
      if(audioStarting||disposed)return;
      if(engineAudible){engineAudible=false;audio?.quiet();setAudioState("off");return;}
      audio??=createPracticeAudio(window.AudioContext||window.webkitAudioContext);
      if(!audio){setAudioState("unavailable");return;}
      audioStarting=true;
      const ok=await audio.enable();
      audioStarting=false;
      if(disposed)return;
      engineAudible=ok;setAudioState(ok?"on":"unavailable");
    };
    const lostContext=(event)=>{event.preventDefault();lost=true;clear();setView("unavailable");};
    const restored=()=>{if(renderer){lost=false;setView("ready");}};
    const down=(event)=>{
      const input=keys[event.code];
      if(event.target.closest?.("select"))return;
      if(!input||event.altKey||event.ctrlKey||event.metaKey||event.defaultPrevented)return;
      if(event.code==="Space"&&event.target.closest?.("button"))return;
      event.preventDefault();held.current.press("keyboard:"+event.code,input);
      if(event.code!=="Space"&&event.target!==node)node.focus({preventScroll:true});
    };
    const up=(event)=>held.current.release("keyboard:"+event.code);
    function display(pose){
      Object.assign(panel.dataset,{x:pose.x,z:pose.z,heading:pose.heading,headingMagnitude:Math.abs(pose.heading),
        speed:pose.speed,ticks:pose.ticks,tune:drive.tune()});
      const meter=`${Math.round(Math.abs(pose.speed)*3.6)} km/h · ${pose.speed<-.05?"R":pose.speed>.05?pose.gear:"N"}`;
      if(meter!==previous){previous=meter;setGauges(meter);}
    }
    function tick(now){
      frame=requestAnimationFrame(tick);
      if(document.hidden||!panel.open||lost)return;
      const dt=last===null?0:Math.min(.075,(now-last)/1000);last=now;
      const pressed=(action)=>held.current.active(action);
      drive.advance(dt,{throttle:+pressed("throttle"),brake:+pressed("brake"),
        steer:+pressed("right")-+pressed("left"),handbrake:pressed("handbrake")});
      const p=drive.pose();display(p);renderer.draw(p);
      if(engineAudible&&document.hasFocus())audio?.update(p.rpm,pressed("throttle"));else audio?.quiet();
    }
    const resetPose=(pose)=>{clear();display(pose);if(!lost)renderer?.draw(pose);};
    restart.current=()=>resetPose(drive.restart());
    applyTune.current=(id)=>{
      resetPose(drive.setTune(id));setCurrentTune(drive.tune());setSelectedTune(drive.tune());
    };
    display(drive.pose());
    try {
      renderer=mountPracticeScene(node);renderer.draw(drive.pose());
      setView("ready");frame=requestAnimationFrame(tick);
    } catch {renderer?.dispose();renderer=null;setView("unavailable");}
    const events=[[panel,"keydown",down],[panel,"keyup",up],[window,"blur",clear],
      [document,"visibilitychange",clear],[node,"webglcontextlost",lostContext],[node,"webglcontextrestored",restored]];
    for(const [target,type,handler] of events)target.addEventListener(type,handler);
    return ()=>{
      disposed=true;restart.current=null;applyTune.current=null;toggleAudio.current=null;
      clear();audio?.dispose();cancelAnimationFrame(frame);
      for(const [target,type,handler] of events)target.removeEventListener(type,handler);
      renderer?.dispose();panel.close();
    };
  },[]);
  const press=(input)=>({
    onPointerDown:(e)=>{if(e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);held.current.press("pointer:"+e.pointerId,input);},
    onPointerUp:(e)=>held.current.release("pointer:"+e.pointerId),
    onPointerCancel:(e)=>held.current.release("pointer:"+e.pointerId),
    onLostPointerCapture:(e)=>held.current.release("pointer:"+e.pointerId),
    onKeyDown:(e)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();held.current.press("control:"+input,input);}},
    onKeyUp:(e)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();held.current.release("control:"+input);}},
    onBlur:()=>held.current.release("control:"+input),
  });
  return <dialog ref={dialog} className={styles.practice} aria-label="Harbor practice drive" data-practice="" data-renderer={view}
    onCancel={e=>{e.preventDefault();onExit();}}>
    <header className={styles.bar}>
      <button type="button" ref={exit} onClick={onExit}>← Return to Skyhouse</button>
      <strong>Kestrel R1 <span>· Harbor practice</span></strong>
      <button type="button" onClick={()=>restart.current?.()} disabled={view!=="ready"}>Restart</button>
      <button type="button" onClick={()=>void toggleAudio.current?.()} aria-pressed={audioState==="on"} disabled={view!=="ready"||audioState==="unavailable"}>{audioState==="unavailable"?"Engine audio unavailable":"Engine audio"}</button>
      <div className={styles.tune}>
        <label htmlFor={tuneId}>Drive tune</label>
        <select id={tuneId} value={selectedTune} onChange={event=>setSelectedTune(event.target.value)} disabled={view!=="ready"}>
          {PRACTICE_TUNES.map(({id,label})=><option key={id} value={id}>{label}</option>)}
        </select>
        <button type="button" onClick={()=>applyTune.current?.(selectedTune)} disabled={view!=="ready"||selectedTune===currentTune}>Apply &amp; restart</button>
        <span role="status">Active: {PRACTICE_TUNES.find(preset=>preset.id===currentTune)?.label}</span>
      </div>
    </header>
    <div className={styles.stage}>
      <canvas ref={canvas} aria-label="Harbor driving view. WASD or arrows drive. Space handbrake." tabIndex={0} />
      {view==="unavailable"&&<p role="status" className={styles.fault}>The driving view needs WebGL. Return to keep exploring Skyhouse.</p>}
      <output aria-live="off" className={styles.gauges}>{gauges}</output>
    </div>
    <footer className={styles.bar}>
      <small>WASD / arrows · Space to slide</small>
      <div className={styles.controls} aria-label="Driving controls">
        {controls.map(([input,label,text])=><button type="button" key={input} aria-label={label} disabled={view!=="ready"} {...press(input)}>{text}</button>)}
      </div>
    </footer>
  </dialog>;
}
