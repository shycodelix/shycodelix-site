"use client";

import {useEffect,useRef,useState} from "react";
import {createPracticeDrive} from "../../packages/avante-embedded/src/kanda-practice-drive.js";
import {mountPracticeScene} from "../../lib/penthouse/practice-scene.js";
import styles from "./PracticeDrive.module.css";

const keys={KeyW:"throttle",ArrowUp:"throttle",KeyS:"brake",ArrowDown:"brake",
  KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right",Space:"handbrake"};
const controls=[
  ["left","Steer left","←"],["right","Steer right","→"],["handbrake","Handbrake","Slide"],
  ["brake","Brake or reverse","Brake / R"],["throttle","Accelerate","Go"],
];

export default function PracticeDrive({onExit}){
  const dialog=useRef(null),canvas=useRef(null),exit=useRef(null),restart=useRef(null);
  const held=useRef(new Map());
  const [view,setView]=useState("loading"),[gauges,setGauges]=useState("0 km/h · N");
  useEffect(()=>{
    const panel=dialog.current,node=canvas.current;
    panel.showModal();
    exit.current.focus({preventScroll:true});
    const drive=createPracticeDrive();
    let renderer,frame=0,last=null,lost=false,previous="";
    const clear=()=>{held.current.clear();last=null;};
    const lostContext=(event)=>{event.preventDefault();lost=true;clear();setView("unavailable");};
    const restored=()=>{if(renderer){lost=false;setView("ready");}};
    const down=(event)=>{
      const input=keys[event.code];
      if(!input||event.altKey||event.ctrlKey||event.metaKey||event.defaultPrevented)return;
      if(event.code==="Space"&&event.target.closest?.("button"))return;
      event.preventDefault();held.current.set(event.code,input);
      if(event.code!=="Space"&&event.target!==node)node.focus({preventScroll:true});
    };
    const up=(event)=>held.current.delete(event.code);
    function display(pose){
      Object.assign(panel.dataset,{x:pose.x,z:pose.z,heading:pose.heading,headingMagnitude:Math.abs(pose.heading),
        speed:pose.speed,ticks:pose.ticks});
      const meter=`${Math.round(Math.abs(pose.speed)*3.6)} km/h · ${pose.speed<-.05?"R":pose.speed>.05?pose.gear:"N"}`;
      if(meter!==previous){previous=meter;setGauges(meter);}
    }
    function tick(now){
      frame=requestAnimationFrame(tick);
      if(document.hidden||!panel.open||lost)return;
      const dt=last===null?0:Math.min(.075,(now-last)/1000);last=now;
      const active=new Set(held.current.values());
      drive.advance(dt,{throttle:+active.has("throttle"),brake:+active.has("brake"),
        steer:+active.has("right")-+active.has("left"),handbrake:active.has("handbrake")});
      const p=drive.pose();display(p);renderer.draw(p);
    }
    restart.current=()=>{
      clear();drive.restart();
      const p=drive.pose();display(p);
      if(!lost)renderer?.draw(p);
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
      restart.current=null;clear();cancelAnimationFrame(frame);
      for(const [target,type,handler] of events)target.removeEventListener(type,handler);
      renderer?.dispose();panel.close();
    };
  },[]);
  const press=(input)=>({
    onPointerDown:(e)=>{if(e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);held.current.set(e.pointerId,input);},
    onPointerUp:(e)=>held.current.delete(e.pointerId),
    onPointerCancel:(e)=>held.current.delete(e.pointerId),
    onLostPointerCapture:(e)=>held.current.delete(e.pointerId),
    onKeyDown:(e)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();held.current.set(input,input);}},
    onKeyUp:(e)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();held.current.delete(input);}},
    onBlur:()=>held.current.delete(input),
  });
  return <dialog ref={dialog} className={styles.practice} aria-label="Harbor practice drive" data-practice="" data-renderer={view}
    onCancel={e=>{e.preventDefault();onExit();}}>
    <header className={styles.bar}>
      <button type="button" ref={exit} onClick={onExit}>← Return to Skyhouse</button>
      <strong>Kestrel R1 <span>· Harbor practice</span></strong>
      <button type="button" onClick={()=>restart.current?.()} disabled={view!=="ready"}>Restart</button>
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
