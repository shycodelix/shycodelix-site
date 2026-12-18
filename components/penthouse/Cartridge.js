"use client";

import { useSearchParams } from "next/navigation";
import AppBody from "../desktop/AppBody";
import { playTarget } from "../../lib/desktop/library";
import { studioGame } from "../../lib/penthouse/studio-games";

export default function Cartridge() {
  const query=useSearchParams();
  const row=query.getAll("game").length===1?studioGame(query.get("game")):null;
  if(!row)return <p role="status">No game selected.</p>;
  const target=playTarget(row);
  return <div data-cartridge={row.id}>
    <AppBody key={row.id} appId={target.id} win={{path:target.path,embedded:true}} ctx={{closeWindow:()=>window.parent.postMessage("kanda:game-library",window.location.origin)}} />
  </div>;
}
