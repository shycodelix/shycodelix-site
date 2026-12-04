"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import CreatorRoom from "./CreatorRoom";

/* `?mode=room` walks the lab in first person; everything else is the room as it
   has always been. The walk is a canvas, loaded lazily and never on the
   server, so the flat room's load pays nothing for it. */
const RoomWalk = dynamic(() => import("./RoomWalk"), { ssr: false });

export default function RoomGate() {
  const [walking, setWalking] = useState(false);
  useEffect(() => {
    setWalking(new URLSearchParams(window.location.search).get("mode") === "room");
  }, []);
  return walking ? <RoomWalk /> : <CreatorRoom />;
}
