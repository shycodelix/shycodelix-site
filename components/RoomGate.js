"use client";
import { Suspense, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import CreatorRoom from "./CreatorRoom";

/* `?mode=room` walks the district in first person; everything else is the room
   as it has always been. The walk is a canvas, loaded lazily and never on the
   server, so the flat room's load pays nothing for it.

   The world's own flags still select the walk, because the desk opens it in a
   window and the review harnesses pass them through. No public URL reaches the
   scene any more: the one door is AVANTE_OPEN_WORLD.EXE on the desktop. */
const RoomWalk = dynamic(() => import("./RoomWalk"), { ssr: false });

function RoomRoute() {
  const search = useSearchParams();
  const mode = search.get("mode");
  const walking = mode === "room" || mode === "world" || mode === "open-world" || search.get("panel") === "licences";
  const previous = useRef(walking);

  useEffect(() => {
    if (previous.current && !walking) {
      requestAnimationFrame(() => document.querySelector(".room[data-skip-target]")?.focus({ preventScroll: true }));
    }
    previous.current = walking;
  }, [walking]);

  return walking ? <RoomWalk /> : <CreatorRoom />;
}

export default function RoomGate() {
  return (
    <Suspense fallback={<CreatorRoom />}>
      <RoomRoute />
    </Suspense>
  );
}
