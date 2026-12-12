"use client";
import { Suspense } from "react";
import CreatorRoom from "./CreatorRoom";

/* The world has exactly one door: AVANTE_OPEN_WORLD.EXE on the desktop.
   `?mode=world|room|open-world` used to be a second door; it is sealed. A
   direct world URL lands on the desktop with the EXE closed (app/os/page.js
   redirects), and this gate renders only the flat room. The walk lives
   solely inside the EXE window. */

export default function RoomGate() {
  return (
    <Suspense fallback={<CreatorRoom />}>
      <CreatorRoom />
    </Suspense>
  );
}
