"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { READER_MOTION } from "./readerMotion";

/* ---------------------------------------------------------------------------
   THE MONITOR, IN THE LAB

   The reader's `03 lab` used to describe the creator room and then hand the
   visitor a link. This is the room's monitor, live, without the room: the three
   scenes cut on their own clock, the model talks when chat moves, and the label
   says which scene is on air.

   It is a preview, not the room. The room is a full-viewport surface with its own
   scroll model and keyboard contract, and inlining it here would put a second
   one inside the reader. Everything under this card is still one click away.
   --------------------------------------------------------------------------- */

const SCENES = [
  { src: "/kit/scene-starting.webp", label: "Starting", note: "Doors open before the players do." },
  { src: "/kit/scene-brb.webp", label: "BRB", note: "Back in a moment. The moment is forty minutes." },
  { src: "/kit/scene-ending.webp", label: "Ending", note: "That is the show. This is the desk behind it." },
];

const CHAT = [
  ["pixelpanda", "the overlay pack is doing numbers"],
  ["lag_wizard", "chat is this real"],
  ["mika.mp4", "scene 3 next pls"],
  ["jersey_guy", "avante jersey when"],
  ["clipfarmer", "someone clip that"],
  ["gg_no_re", "aim trainer high score attempt"],
];

const LAB = READER_MOTION.lab;

export default function LabMonitor() {
  const [scene, setScene] = useState(0);
  const [chat, setChat] = useState(0);
  const [talking, setTalking] = useState(false);
  const host = useRef(null);
  // The card is the last thing in the reader, so its clocks start when it comes
  // near the viewport and stop when it leaves: a monitor nobody is looking at
  // should not be advancing scenes on a phone.
  const [live, setLive] = useState(false);

  useEffect(() => {
    const element = host.current;
    if (!element) return undefined;
    if (!("IntersectionObserver" in window)) {
      setLive(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setLive(entry.isIntersecting),
      { rootMargin: `${LAB.nearPx}px` }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Three clocks, and none of them run while the card is off screen or the tab
  // is hidden: a monitor nobody is looking at should not be redrawing itself.
  useEffect(() => {
    if (!live) return undefined;
    let voice = 0;
    const cut = window.setInterval(() => {
      if (document.hidden) return;
      setScene((i) => (i + 1) % SCENES.length);
    }, LAB.sceneMs);
    const talk = window.setInterval(() => {
      if (document.hidden) return;
      setChat((i) => (i + 1) % CHAT.length);
      setTalking(true);
      clearTimeout(voice);
      voice = window.setTimeout(() => setTalking(false), LAB.talkMs);
    }, LAB.chatMs);
    return () => {
      clearInterval(cut);
      clearInterval(talk);
      clearTimeout(voice);
    };
  }, [live]);

  const now = SCENES[scene];
  const line = CHAT[chat];

  return (
    <div
      className="rd-lab-monitor"
      ref={host}
      role="group"
      aria-label="The creator room's monitor, previewed live"
    >
      <div className="rd-lab-screen">
        {SCENES.map((item, i) => (
          <img
            key={item.src}
            className="rd-lab-shot"
            src={item.src}
            alt=""
            width={1200}
            height={675}
            loading="lazy"
            data-on={i === scene ? "true" : "false"}
          />
        ))}
        {/* The rig sits over the scene the way a camera frame sits over an OBS
            scene: one picture in the corner, not a second composition. */}
        <figure className="rd-lab-cam" aria-hidden="true">
          <img
            src={talking ? "/kit/talk.webp" : "/kit/idle.webp"}
            alt=""
            width={232}
            height={265}
            loading="lazy"
          />
        </figure>
        <p className="rd-lab-live"><i aria-hidden="true" />On air</p>
        <p className="rd-lab-scene">{now.label}</p>
      </div>

      <div className="rd-lab-bar">
        {/* Keyed on the line so each one lands fresh; never a live region, or a
            screen reader would read chat forever. */}
        <p className="rd-lab-chat" key={chat}>
          <b>{line[0]}</b> {line[1]}
        </p>
        <p className="rd-lab-note">{now.note}</p>
        <p className="rd-lab-actions">
          <Link href="/os/desktop/" prefetch={false}>Open the desk</Link>
          <Link href="/os/desktop" prefetch={false}>Boot the desktop</Link>
        </p>
      </div>
    </div>
  );
}
