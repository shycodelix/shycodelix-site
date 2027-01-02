"use client";
import { useEffect, useRef, useState } from "react";
import * as physics from "../../packages/avante-engine/src/room.js";
import { fixedRoomClock } from "../../packages/avante-engine/src/room-session.js";
import { createNeighborhood, serviceRoute } from "../../packages/avante-engine/src/seoul-services.js";
import { serviceLabels, loadWallet, saveWallet, serviceNote } from "../../lib/penthouse/service-guide.js";
import { streetScene } from "../../lib/penthouse/street-scene.js";
import { guideLine, streetNote, streetPlace } from "../../lib/penthouse/street-guide.js";
import { createInputOwnership } from "../../lib/penthouse/input-ownership.js";
import { createAnalogStick } from "../../lib/penthouse/analog-stick.js";
import MoveStick from "./MoveStick";
import styles from "./Penthouse.module.css";

const labels = { ...serviceLabels, "ride-home": "Ride up home", "ask-way": "Ask the way" };
const keys = { KeyW: "up", KeyS: "down", KeyA: "left", KeyD: "right", ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", KeyQ: "turnLeft", KeyR: "turnRight", ShiftLeft: "run", ShiftRight: "run" };

/* The lift down, the lobby and the first block. The penthouse stands still
   behind it: `anchor` goes into the engine and the same values come back. */
export default function StreetWalk({ anchor, onExit }) {
  const dialog = useRef(null), canvas = useRef(null), controls = useRef(null), jog = useRef(false), leave = useRef(onExit);
  const [hud, setHud] = useState({ place: "lift", phase: "riding", to: "lobby", offers: [], line: "", x: 160, z: 168.8, yaw: Math.PI });
  const [ready, setReady] = useState("loading"), [running, setRunning] = useState(false), [map, setMap] = useState(null);
  const [stick] = useState(createAnalogStick);
  useEffect(() => { leave.current = onExit; }, [onExit]);
  useEffect(() => {
    const panel = dialog.current, node = canvas.current;
    panel.showModal();
    const block = createNeighborhood(physics, { wallet:loadWallet() }), clock = fixedRoomClock(), { room, state } = block;
    // No way down unless the whole way out and back is sound.
    if (!block.depart(anchor)) { leave.current("The lift is out of service."); return () => panel.close(); }
    setMap({...block.layout,venues:block.venues});
    panel.dataset.lift = state.lift.phase; panel.dataset.place = streetPlace(block.layout, room.player);
    let view = null, live = false, action, drag, turn = 0, look = 0, raf = 0, lastHud = 0, home = false;
    try {
      view = streetScene(node, block, { onContextLost: () => { live = false; setReady("map"); }, onContextRestored: () => { live = true; setReady("ready"); } });
      live = true; setReady("ready");
    } catch { setReady("map"); }
    const held = createInputOwnership(() => stick.clear());
    let saved=true;
    const use = (id) => { action ??= id; };
    controls.current = { use };
    const clear = () => { clock.pause(); held.clear(); action = drag = undefined; turn = look = 0; };
    const down = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (keys[e.code]) { e.preventDefault(); held.press("keyboard:" + e.code, keys[e.code]); return; }
      const index = ["KeyE","Digit2","Digit3","Digit4","Digit5"].indexOf(e.code);
      if (index >= 0 && !e.repeat) { e.preventDefault(); const offer=block.available()[index]; if(offer)use(offer); }
    };
    const up = (e) => { if (keys[e.code]) held.release("keyboard:" + e.code); };
    const start = (e) => { if (drag || e.button > 0) return; node.setPointerCapture(e.pointerId); drag = e; };
    const move = (e) => { if (e.pointerId !== drag?.pointerId) return; turn += (e.clientX - drag.clientX) * 0.005; look += (drag.clientY - e.clientY) * 0.004; drag = e; };
    const end = (e) => { if (e.pointerId === drag?.pointerId) drag = undefined; };
    const axis = (a, b) => Number(held.active(a)) - Number(held.active(b));
    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (document.hidden || !panel.open || home) { clear(); return; }
      clock.frame(now, () => {
        if (home) return;
        const out = block.step({ forward: axis("up", "down") + stick.forward, right: axis("right", "left") + stick.right, turn: turn + axis("turnRight", "turnLeft") * 0.032, look, run: jog.current || held.active("run"), action });
        if(out.accepted && (["buy","drink","eat","inspect"].includes(action) || action?.startsWith("to-"))) saved=saveWallet(block.snapshot().wallet);
        action = undefined; turn = look = 0;
        if (out.arrived) { home = true; leave.current("Back home. Everything is as you left it."); }
      });
      if (home) return;
      if (live) view.draw();
      const p = room.player;
      panel.dataset.tick = room.steps; panel.dataset.x = p.x; panel.dataset.z = p.z; panel.dataset.yaw = p.yaw; panel.dataset.pitch = p.pitch;
      panel.dataset.lift = state.lift.phase; panel.dataset.place = streetPlace(block.layout, p);
      panel.dataset.item=block.service.item || "";
      panel.dataset.receipts=block.service.receipts.length;
      panel.dataset.destination=block.service.destination || "";
      panel.dataset.seated=block.service.seated;
      if (now - lastHud > 110) {
        lastHud = now;
        setHud({ route:block.service.destination ? serviceRoute(block,block.service.destination) : null, note:(saved?"":"Not saved · ")+serviceNote(block), place: streetPlace(block.layout, p), phase: state.lift.phase, to: state.lift.to, offers: block.available(), line: guideLine(block.layout, state.hint), x: p.x, z: p.z, yaw: p.yaw });
      }
    }
    const events = [[window, "keydown", down], [window, "keyup", up], [window, "blur", clear], [document, "visibilitychange", clear], [node, "pointerdown", start], [node, "pointermove", move], [node, "pointerup", end], [node, "pointercancel", end], [node, "lostpointercapture", end]];
    for (const [target, name, fn] of events) target.addEventListener(name, fn);
    node.focus({ preventScroll: true });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf); controls.current = null;
      for (const [target, name, fn] of events) target.removeEventListener(name, fn);
      stick.clear(); view?.dispose(); panel.close();
    };
  }, [anchor, stick]);

  const place = { lift: "Lift", lobby: "Tower lobby", street: "Tower block" }[hud.place];
  return <dialog className={styles.rain} ref={dialog} aria-label="Seoul street" onCancel={(e) => { e.preventDefault(); onExit("Back home. Everything is as you left it."); }} data-ready={ready}>
    <div className={styles.shell}>
      <header className={styles.header}><div><span>Kanda Afterlight</span><h2>Central Tower, Seoul</h2></div>
        <button type="button" onClick={() => onExit("Back home. Everything is as you left it.")}>Return to Skyhouse</button></header>
      <div className={styles.stage}>
        <canvas ref={canvas} tabIndex={0} className={styles.canvas} aria-label="Walkable lift, lobby and street. Use W A S D or the movement stick; drag to look." />
        {ready === "map" && <p className={styles.center} role="status">3D isn’t available here. The street map and controls still work.</p>}
        <div className={styles.where}><span>SEOUL / STREET LEVEL</span><strong>{place}</strong></div>
        {map && <StreetMap layout={map} hud={hud} large={ready === "map"} />}
        <div className={styles.pad} aria-label="Movement">
          <button type="button" className={styles.jog} aria-pressed={running} onClick={() => { jog.current = !jog.current; setRunning(jog.current); }}>Jog</button>
          <MoveStick stick={stick} onStart={() => {}} />
        </div>
        <div className={styles.actions}>{hud.offers.map((id,i) => <button className={styles.use} type="button" key={id} onClick={() => controls.current?.use(id)}>{labels[id]} <kbd>{i?i+1:"E"}</kbd></button>)}</div>
      </div>
      <footer className={styles.footer}><p role="status">{hud.note || streetNote(hud)}</p><span>WASD · drag or Q/R turn · Shift run · E use</span></footer>
    </div>
  </dialog>;
}

function StreetMap({ layout, hud, large }) {
  const [x0, z0, x1, z1] = layout.region, area = ([ax, az, bx, bz]) => ({ x: ax, y: az, width: bx - ax, height: bz - az });
  return <svg viewBox={`${x0 - 2} ${z0 - 2} ${x1 - x0 + 4} ${z1 - z0 + 4}`} className={large ? styles.largeMap : styles.map} aria-label="Street map">
    <rect {...area(layout.region)} />
    <rect {...area(layout.tower)} />
    <rect {...area(layout.lobby)} data-current={hud.place !== "street"} />
    {layout.venues?.map(v=><rect key={v.id} x={v.x-3} y={v.z} width="6" height="4" />)}
    {hud.route && <polyline points={hud.route.map(point=>point.join(",")).join(" ")} fill="none" stroke="#ffe396" strokeWidth="3" />}
    <path d="M-3 0L0 -9L3 0Z" fill="#ffc189" transform={`translate(${hud.x} ${hud.z}) rotate(${hud.yaw * 180 / Math.PI})`} />
    <circle cx={hud.x} cy={hud.z} r="2.6" />
  </svg>;
}
