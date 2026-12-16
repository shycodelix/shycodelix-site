"use client";
/* R-124 — /room starts in Room 07 (the streamer room) and walks through its
   exit door into the Kanda Street sandbox. The room and the world stay two
   components: Room07 keeps its six-draw scene and becomes the first node. */

import { useState } from "react";
import dynamic from "next/dynamic";
import { enterNode, loadState, saveState } from "../../lib/sandbox/world";
import styles from "./SandboxRoom.module.css";

// Both halves load as their own chunks, the way /room loaded its scene before:
// three.js rides in the Room07 chunk and never sits in the shared eager bundle.
const Room07 = dynamic(() => import("../room07/Room07"), {
  ssr: false,
  loading: () => <p className={styles.loading}>Opening Room 07…</p>,
});
const SandboxWorld = dynamic(() => import("./SandboxWorld"), {
  ssr: false,
  loading: () => <p className={styles.loading}>Entering Kanda Street…</p>,
});

export default function SandboxRoom() {
  const [phase, setPhase] = useState("room");
  const leaveRoom = () => {
    const state = loadState(window.localStorage);
    if (state.node === "streamer-room") enterNode(state, "kanda-street", "streamer-room");
    saveState(state, window.localStorage);
    setPhase("world");
  };
  return (
    <div className={styles.shell} id="content" tabIndex={-1} data-skip-target data-sandbox-shell data-phase={phase}>
      {phase === "room" ? (
        <Room07 onExit={leaveRoom} />
      ) : (
        <SandboxWorld onBackToRoom={() => setPhase("room")} />
      )}
    </div>
  );
}
