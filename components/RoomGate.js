"use client";
import { Suspense, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import CreatorRoom from "./CreatorRoom";

/* `?mode=room` walks the lab in first person; everything else is the room as it
   has always been. The walk is a canvas, loaded lazily and never on the
   server, so the flat room's load pays nothing for it. */
const RoomWalk = dynamic(() => import("./RoomWalk"), { ssr: false });

function RoomRoute() {
  const search = useSearchParams();
  const walking = search.get("mode") === "room";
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
