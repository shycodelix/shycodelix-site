"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import AppBody from "../desktop/AppBody";
import { playTarget } from "../../lib/desktop/library";
import { studioGame } from "../../lib/penthouse/studio-games";

export default function Cartridge() {
  const query=useSearchParams();
  const row=query.getAll("game").length===1?studioGame(query.get("game")):null;
  // Site links would cover game controls inside the narrow PC display.
  useEffect(()=>{
    if(!row || window.parent===window)return;
    document.body.setAttribute("data-studio-cartridge","");
    return ()=>document.body.removeAttribute("data-studio-cartridge");
  },[row]);
  if(!row)return <p role="status">No game selected.</p>;
  const target=playTarget(row);
  return <div data-cartridge={row.id}>
    <AppBody key={row.id} appId={target.id} win={{path:target.path,embedded:true}} ctx={{closeWindow:()=>window.parent.postMessage("kanda:game-library",window.location.origin)}} />
  </div>;
}
