"use client";
import { useEffect, useRef } from "react";
import styles from "./Penthouse.module.css";

const ticks=[["up","↑"],["left","←"],["down","↓"],["right","→"]];

/** The fixed stick. Its axes live in `stick`; React never re-renders for a drag. */
export default function MoveStick({stick,onStart}) {
  const base=useRef(null),thumb=useRef(null);
  useEffect(()=>stick.watch(({x,y},active)=>{
    if(!base.current)return;
    thumb.current.style.transform=`translate(${x}px,${y}px)`;
    base.current.dataset.active=String(active);
  }),[stick]);
  const end=(e)=>{stick.release(e.pointerId);};
  return <div ref={base} className={styles.stick} data-stick="" data-active="false" role="img"
    aria-label="Movement stick. Drag to walk, or use W A S D or the arrow keys."
    onPointerDown={(e)=>{
      if(e.button>0||!stick.grab(e.pointerId,e.clientX,e.clientY,e.currentTarget.getBoundingClientRect()))return;
      e.currentTarget.setPointerCapture?.(e.pointerId);onStart?.();
    }}
    onPointerMove={(e)=>{stick.move(e.pointerId,e.clientX,e.clientY);}}
    onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
    onContextMenu={(e)=>e.preventDefault()}>
    {ticks.map(([id,glyph])=><i key={id} data-direction={id} aria-hidden="true">{glyph}</i>)}
    <b ref={thumb} aria-hidden="true"/>
  </div>;
}
