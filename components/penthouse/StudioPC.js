"use client";

import { useEffect,useRef,useState } from "react";
import { STUDIO_GAMES } from "../../lib/penthouse/studio-games";
import styles from "./Penthouse.module.css";

export default function StudioPC({onExit}) {
  const [game,setGame]=useState(null);
  const dialog=useRef(null),frame=useRef(null),back=useRef(null);
  useEffect(()=>{
    const popup=dialog.current;
    popup.showModal();
    const fromGame=(event)=>{
      if(event.origin===window.location.origin&&event.source===frame.current?.contentWindow&&event.data==="kanda:game-library")setGame(null);
    };
    window.addEventListener("message",fromGame);
    return ()=>{
      window.removeEventListener("message",fromGame);
      popup.close();
    };
  },[]);
  useEffect(()=>{
    if(game)frame.current?.focus();
    else back.current?.focus();
  },[game]);
  return <dialog ref={dialog} className={styles.studioPC} aria-label="Skyhouse Studio PC" onCancel={(event)=>{event.preventDefault();onExit();}}>
    <header>
      <strong>SKYHOUSE / STUDIO PC</strong>
      {game&&<button type="button" onClick={()=>setGame(null)}>Game library</button>}
      <button ref={back} type="button" onClick={onExit}>Back to penthouse</button>
    </header>
    {game?<iframe ref={frame} key={game.id} title={game.title} src={"/play/cartridge/?game="+encodeURIComponent(game.id)}/>:
      <div className={styles.gameList}>
        <p>Pick a game. Your place in the penthouse stays put.</p>
        <ul aria-label="Installed games">{STUDIO_GAMES.map((row)=><li key={row.id}>
          <button type="button" onClick={()=>setGame(row)}>
            <img src={row.cover} alt="" width={160} height={90} loading="lazy"/>
            <strong>{row.title}</strong><small>{row.line}</small>
          </button>
        </li>)}</ul>
      </div>}
  </dialog>;
}
