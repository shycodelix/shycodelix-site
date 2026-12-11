"use client";

/* ---------------------------------------------------------------------------
   The creator room's shell: the HUD that sits over the render.

   The room is the interface, so the chrome is the reference's four pieces and
   nothing else — one context line, one glass card, one pill, one info button —
   plus a pause menu that holds every setting, including the PSX toggle (off by
   default, and only ever inside that window).
   --------------------------------------------------------------------------- */

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DESTINATIONS, CREDITS, ROOM } from "./creator-room/layout";
import { destinationList } from "./creator-room/destinations";
import { createRoomAudio } from "./creator-room/audio";
import LicencesPanel from "./LicencesPanel";
import PcSpecs from "./PcSpecs";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function today(now) {
  if (!now) return { line: "Saturday, October 18", year: "1997" };
  return {
    line: `${WEEKDAYS[now.getDay()]}, ${MONTHS[now.getMonth()]} ${now.getDate()}`,
    year: String(now.getFullYear()),
  };
}

export default function CreatorRoom3D() {
  const router = useRouter();
  const host = useRef(null);
  const handle = useRef(null);
  const audio = useRef(null);
  const [ready, setReady] = useState(false);
  const [target, setTarget] = useState(null);
  const [paused, setPaused] = useState(false);
  const [credits, setCredits] = useState(false);
  const [licences, setLicences] = useState(false);
  // The rig drawer: the desk's hardware and the creator setup, opened from the
  // room without a route change.
  const [rig, setRig] = useState(false);
  const [muted, setMuted] = useState(true);
  const [psx, setPsx] = useState(false);
  const [stats, setStats] = useState(null);
  const [clock, setClock] = useState(null);

  useEffect(() => setClock(new Date()), []);
  useEffect(() => {
    audio.current = createRoomAudio();
    return () => audio.current?.dispose();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let instance = null;
    import("./creator-room/scene").then(({ mountCreatorRoom }) => {
      if (cancelled || !host.current) return;
      instance = mountCreatorRoom(host.current, {
        onTarget: setTarget,
        onAction: (id) => {
          const destination = DESTINATIONS.find((d) => d.prop === id);
          if (!destination) return;
          if (id === "gamebox") instance?.openDrawer();
          router.push(destination.href);
        },
      });
      handle.current = instance;
      // The scene loads its models asynchronously; report when they are in.
      const poll = setInterval(() => {
        const next = instance.stats();
        setStats(next);
        if (next.loaded.length + next.missing.length >= 4) {
          setReady(true);
          clearInterval(poll);
        }
      }, 400);
      setTimeout(() => setReady(true), 6000);
    });
    return () => {
      cancelled = true;
      handle.current?.dispose();
      handle.current = null;
    };
  }, [router]);

  useEffect(() => {
    handle.current?.setPaused(paused || credits || licences);
  }, [paused, credits, licences]);

  useEffect(() => {
    handle.current?.setLowFi(psx);
  }, [psx]);

  const date = today(clock);

  const toggleSound = () => {
    const on = audio.current?.toggle();
    setMuted(!on);
  };

  const act = () => {
    if (!target) return;
    const destination = DESTINATIONS.find((d) => d.prop === target);
    if (!destination) return;
    if (target === "gamebox") audio.current?.step("oak");
    router.push(destination.href);
  };

  return (
    <div className="croom" id="content" tabIndex={-1} data-skip-target data-ready={ready ? "1" : "0"}>
      <div className="croom-stage" ref={host} />

      {/* The grain and the vignette are a CSS layer: cheaper than a pass, and
          they never touch the pixels the textures live in. */}
      <div className="croom-grain" aria-hidden="true" />
      <div className="croom-vignette" aria-hidden="true" />

      <header className="croom-context">
        <p className="croom-date">{date.line}</p>
        <h1 className="croom-year">{date.year}</h1>
        <p className="croom-place">
          Shy penthouse <span>· {ROOM.width} × {ROOM.depth} m · lights on</span>
        </p>
      </header>

      <section className="croom-card" aria-label="Now in the room">
        <div className="croom-card-art" aria-hidden="true">♪</div>
        <div className="croom-card-text">
          <p className="croom-card-title">Penthouse tone</p>
          <p className="croom-card-artist">
            {muted ? "room audio is off" : "room audio is on"} · press M
          </p>
          <div className="croom-bars" aria-hidden="true">
            {Array.from({ length: 28 }, (_, i) => (
              <span key={i} style={{ height: `${20 + ((i * 37) % 70)}%`, opacity: muted ? 0.18 : 0.9 }} />
            ))}
          </div>
        </div>
        <button type="button" className="croom-icon" onClick={toggleSound} aria-label={muted ? "Turn sound on" : "Turn sound off"}>
          {muted ? "🔇" : "🔊"}
        </button>
      </section>

      <div className="croom-pill" role="group" aria-label="Look at a prop">
        <button type="button" className="croom-pill-action" onClick={act} disabled={!target}>
          <span aria-hidden="true">→</span>
        </button>
        <p>{target ? DESTINATIONS.find((d) => d.prop === target)?.prompt : "look at a prop, then press E"}</p>
      </div>

      <button type="button" className="croom-info" onClick={() => setCredits(true)} aria-label="Open credits">
        i
      </button>

      <button type="button" className="croom-pause" onClick={() => setPaused(true)} aria-label="Open the pause menu">
        {paused ? "▶" : "❚❚"}
      </button>

      <p className="croom-load" role="status">
        {ready ? "Room ready" : `Loading the room · ${stats ? stats.loaded.length : 0}/4 props`}
      </p>

      {paused && !credits && !licences && (
        <div className="croom-window" role="dialog" aria-modal="true" aria-label="Pause menu">
          <h2>Paused</h2>
          <div className="croom-row">
            <span>PSX look</span>
            <button type="button" className="croom-switch" aria-pressed={psx} onClick={() => setPsx((v) => !v)}>
              {psx ? "On" : "Off"}
            </button>
          </div>
          <div className="croom-row">
            <span>Room audio</span>
            <button type="button" className="croom-switch" aria-pressed={!muted} onClick={toggleSound}>
              {muted ? "Off" : "On"}
            </button>
          </div>
          <div className="croom-row">
            <span>Size</span>
            <span>
              {ROOM.width} × {ROOM.depth} m, {ROOM.height} m ceiling
            </span>
          </div>
          <p className="croom-hint">WASD to walk · drag to look · E to open · M for sound</p>
          {/* Five ways out, without aiming: the same five the props open. */}
          <div className="croom-go" role="group" aria-label="Go to a destination">
            {destinationList().map((destination) => (
              <button key={destination.id} type="button" className="croom-go-item" onClick={() => router.push(destination.href)}>
                <b>{destination.number}</b>
                <span>{destination.label}</span>
              </button>
            ))}
          </div>
          <p className="croom-hint">Or press 1 to 5 anywhere in the room</p>
          <button type="button" className="croom-close" onClick={() => setRig(true)}>
            Hardware &amp; Creator Rig Specs
          </button>
          <button type="button" className="croom-close" onClick={() => setLicences(true)}>
            Licences
          </button>
          <button type="button" className="croom-close" onClick={() => setPaused(false)}>
            Back to the room
          </button>
        </div>
      )}

      {licences && (
        <div className="croom-window" role="dialog" aria-modal="true" aria-label="Licences">
          <LicencesPanel onClose={() => setLicences(false)} onBack={() => setLicences(false)} autoFocus />
        </div>
      )}

      {rig && (
        <div className="croom-window" role="dialog" aria-modal="true" aria-label="Hardware and creator rig specs">
          <button type="button" className="croom-x" onClick={() => setRig(false)} aria-label="Close the rig specs">
            ×
          </button>
          <h2>Hardware &amp; Creator Rig Specs</h2>
          <PcSpecs />
          <button type="button" className="croom-close" onClick={() => setRig(false)}>
            Back to the room
          </button>
        </div>
      )}

      {credits && (
        <div className="croom-window" role="dialog" aria-modal="true" aria-label="Credits">
          <button type="button" className="croom-x" onClick={() => setCredits(false)} aria-label="Close credits">
            ×
          </button>
          <h2>Credits</h2>
          <ul className="croom-credits">
            {CREDITS.map((row) => (
              <li key={row.asset}>
                <b>{row.asset}</b>
                <span>{row.licence}</span>
                <small>{row.source}</small>
              </li>
            ))}
          </ul>
          <p className="croom-hint">
            Composed after the reference at boaredgames.org/room. No asset, texture, model or
            track from it is used here.
          </p>
          <p className="croom-hint">
            <Link href="/os/desktop/">Open the desk, then AVANTE_OPEN_WORLD.EXE →</Link>
          </p>
        </div>
      )}

      <div className="croom-touch" aria-hidden="true">
        <span>{target ? "Tap →" : "Drag to look"}</span>
      </div>
    </div>
  );
}
