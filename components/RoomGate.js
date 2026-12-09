"use client";
import { Suspense, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import CreatorRoom from "./CreatorRoom";

/* `?mode=room` walks the district in first person; everything else is the room
   as it has always been. The walk is a canvas, loaded lazily and never on the
   server, so the flat room's load pays nothing for it.

   `?mode=world` and `?mode=open-world` are the names the district answers to
   now. The old address keeps working: a link someone saved in 2024 is not a
   link that gets to 404 because the copy changed. */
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
