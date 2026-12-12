"use client";
/* ---------------------------------------------------------------------------
   MobileHud — the open world's phone HUD, as one overlay.

   Everything here is a single layer over the canvas, laid out like a modern
   open-world game: move stick bottom-left, actions bottom-right, minimap and
   objective top-right, cash and threat top-left. It is deliberately not React
   state per frame: the stick writes straight to the sim ref and moves its knob
   with a transform, the readouts update at 6 Hz and only when the text changes,
   and the minimap repaints at 8 Hz from the same district generator the
   renderer streams.

   Portrait and landscape are both real layouts (no "rotate your phone" wall).
   Safe-area insets are respected in both, every target is >= 44 CSS px, and the
   thumb zones are kept apart from the minimap and from each other.
   --------------------------------------------------------------------------- */

import { useEffect, useRef, useState } from "react";
import styles from "./MobileHud.module.css";
import { generateNear } from "../../packages/avante-engine/src/procgen";
import { GATES } from "../../packages/avante-engine/src/gates";

/** The stick's resting zone: below this the thumb is "not pushing". */
const DEAD_ZONE = 0.12;
/** At the rim the stick asks for a run. */
const RUN_AT = 0.86;
/** Desktop's own mouse-look multiplier, reused so there is one sensitivity. */
const LOOK_GAIN = 0.004;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function Stick({ world, kind, label, variant }) {
  const ref = useRef(null);
  const knob = useRef(null);
  const active = useRef({ id: null, rect: null });

  const paint = (dx, dy) => {
    const element = knob.current;
    if (!element) return;
    element.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const measure = () => active.current.rect || ref.current.getBoundingClientRect();

  const push = (event) => {
    const rect = active.current.rect;
    const radius = Math.max(1, Math.min(rect.width, rect.height) * 0.34);
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy);
    if (length > radius) {
      dx *= radius / length;
      dy *= radius / length;
    }
    paint(dx, dy);
    const nx = dx / radius;
    const ny = dy / radius;
    const raw = Math.min(1, Math.hypot(nx, ny));
    // Analog, with the dead zone removed rather than clipped: a thumb at 30% of
    // the ring walks at 20%, not at zero and then suddenly at full speed.
    const magnitude = raw <= DEAD_ZONE ? 0 : (raw - DEAD_ZONE) / (1 - DEAD_ZONE);
    const state = world.current;
    if (kind === "move") {
      state.move = { x: nx * magnitude, y: ny * magnitude };
      state.sprint = raw >= RUN_AT;
    } else {
      const last = active.current.lastX;
      if (last !== null && last !== undefined) {
        // The same numbers the mouse path uses, so `sens.rs` drives both.
        state.dir += (event.clientX - last) * LOOK_GAIN * (state.lookGain || 1);
        state.lastLookX = event.clientX;
      }
      active.current.lastX = event.clientX;
    }
  };

  const down = (event) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    active.current = { id: event.pointerId, rect: ref.current.getBoundingClientRect(), lastX: null };
    ref.current.dataset.active = "true";
    push(event);
  };

  const move = (event) => {
    if (active.current.id !== event.pointerId) return;
    push(event);
  };

  const up = (event) => {
    if (active.current.id !== event.pointerId) return;
    active.current = { id: null, rect: null, lastX: null };
    if (ref.current) ref.current.dataset.active = "false";
    paint(0, 0);
    if (kind === "move") {
      world.current.move = { x: 0, y: 0 };
      world.current.sprint = false;
    }
  };

  const size = () => {
    const rect = measure();
    return rect;
  };

  return (
    <button
      ref={ref}
      type="button"
      className={styles.stick}
      data-variant={variant}
      data-stick={kind}
      data-active="false"
      aria-label={label}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        // Keyboard parity: the stick is not a keyboard control, but it must not
        // swallow the arrow keys either.
        if (event.key.startsWith("Arrow")) event.stopPropagation();
        size();
      }}
    >
      <span className={styles.stickRing} aria-hidden="true" />
      <span ref={knob} className={styles.stickKnob} aria-hidden="true" />
      <span className={styles.stickGlyph} aria-hidden="true">
        {kind === "move" ? "MOVE" : "LOOK"}
      </span>
      {/* The accessible name must contain the visible glyph word: axe's
          `label-content-name-mismatch` fires when a voice-control user says
          "MOVE" and the name the button answers to does not carry it. */}
      <span className={styles.srOnly}>{kind === "move" ? " Move" : " Look"}</span>
    </button>
  );
}

/** The right thumb: drag to look, pinch to zoom where that makes sense. */
function LookPad({ world, radius }) {
  const ref = useRef(null);
  const fingers = useRef(new Map());
  const last = useRef({ x: null, pinch: null });
  const [touching, setTouching] = useState(false);

  const point = (event) => ({ x: event.clientX, y: event.clientY });

  const down = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    fingers.current.set(event.pointerId, point(event));
    if (fingers.current.size === 1) last.current = { x: event.clientX, pinch: null };
    if (fingers.current.size === 2) {
      const [a, b] = [...fingers.current.values()];
      last.current.pinch = Math.hypot(a.x - b.x, a.y - b.y);
      last.current.x = null;
    }
    setTouching(true);
  };

  const move = (event) => {
    if (!fingers.current.has(event.pointerId)) return;
    fingers.current.set(event.pointerId, point(event));
    const state = world.current;
    if (fingers.current.size >= 2) {
      const [a, b] = [...fingers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const previous = last.current.pinch;
      if (previous && distance > 0) {
        // Pinch is a lens, not a brake: it trims the field of view the desktop's
        // V key also trims, inside the same clamp.
        state.fov = clamp(state.fov * (previous / distance), 55, 90);
      }
      last.current.pinch = distance;
      return;
    }
    if (last.current.x === null) {
      last.current.x = event.clientX;
      return;
    }
    const dx = event.clientX - last.current.x;
    last.current.x = event.clientX;
    state.dir += dx * LOOK_GAIN * (state.lookGain || 1);
  };

  const up = (event) => {
    fingers.current.delete(event.pointerId);
    if (fingers.current.size === 0) {
      last.current = { x: null, pinch: null };
      setTouching(false);
    } else {
      last.current.pinch = null;
      last.current.x = null;
    }
  };

  return (
    <div
      ref={ref}
      className={styles.lookPad}
      data-touching={touching ? "true" : "false"}
      role="presentation"
      style={radius ? { width: radius, height: radius } : undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
    >
      <span className={styles.lookHint} aria-hidden="true">
        LOOK · PINCH
      </span>
    </div>
  );
}

/** A scratch canvas at devicePixelRatio, repainted at 8 Hz, never per frame. */
function Minimap({ world, gatesCleared, objective }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    let frame = 0;
    let last = 0;
    const paint = () => {
      const dpr = window.devicePixelRatio || 1;
      const css = canvas.clientWidth || 96;
      const pixels = Math.round(css * dpr);
      if (canvas.width !== pixels || canvas.height !== pixels) {
        canvas.width = pixels;
        canvas.height = pixels;
      }
      const context = canvas.getContext("2d");
      if (!context) return;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, css, css);
      const state = world.current;
      const half = css / 2;
      const scale = css / 90; // 90 m across the disc
      const ox = state.car.active ? state.car.x : state.x;
      const oz = state.car.active ? state.car.y : state.y;
      const dir = state.car.active ? state.car.dir : state.dir;
      context.save();
      context.beginPath();
      context.arc(half, half, half - 1, 0, Math.PI * 2);
      context.clip();
      context.fillStyle = "rgba(9, 8, 16, 0.72)";
      context.fillRect(0, 0, css, css);
      // Streets come from the generator the renderer streams, in world metres.
      const near = generateNear({ seed: state.seed, x: ox, z: oz, radius: 46 });
      context.strokeStyle = "rgba(150, 168, 214, 0.34)";
      context.lineWidth = 0.5;
      for (const chunk of near) {
        for (const block of chunk.blocks || []) {
          const bx = (block.x - ox) * scale;
          const bz = (block.z - oz) * scale;
          context.beginPath();
          context.rect(half + bx, half + bz, Math.max(1, block.w * scale), Math.max(1, block.d * scale));
          context.stroke();
        }
      }
      const marker = (x, z, colour, size = 2.6) => {
        const px = half + (x - ox) * scale;
        const pz = half + (z - oz) * scale;
        context.fillStyle = colour;
        context.beginPath();
        context.arc(px, pz, size, 0, Math.PI * 2);
        context.fill();
      };
      for (const gate of GATES) {
        const cleared = (gatesCleared || []).includes(gate.id);
        marker(gate.x, gate.z, cleared ? "rgba(120, 240, 190, 0.95)" : "rgba(255, 199, 92, 0.95)", 2.2);
      }
      if (objective?.at) marker(objective.at.x, objective.at.z, "#7cf0c0", 3.4);
      // Player, heading up: the arrow points where the camera looks.
      context.save();
      context.translate(half, half);
      context.rotate(-dir * -1);
      context.fillStyle = "#f4f6ff";
      context.beginPath();
      context.moveTo(0, -5.2);
      context.lineTo(3.6, 4.4);
      context.lineTo(0, 2.3);
      context.lineTo(-3.6, 4.4);
      context.closePath();
      context.fill();
      context.restore();
      context.restore();
      context.strokeStyle = "rgba(245, 246, 255, 0.5)";
      context.lineWidth = 1;
      context.beginPath();
      context.arc(half, half, half - 0.7, 0, Math.PI * 2);
      context.stroke();
    };
    const tick = (time) => {
      frame = requestAnimationFrame(tick);
      if (time - last < 120) return;
      last = time;
      paint();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [world, gatesCleared, objective]);
  return (
    <div className={styles.mapWrap}>
      <canvas ref={ref} className={styles.map} aria-label="Minimap: streets from the district generator, the time-trial hoops, the objective and your heading arrow." role="img" />
    </div>
  );
}

export default function MobileHud({
  world,
  prompt,
  dialogue,
  contract,
  cash,
  heat,
  gatesCleared,
  objectiveAt,
  onUse,
  onJump,
  onSprint,
  onCar,
  onPause,
  onCrouch,
  onCam,
  onCrew,
  onPhone,
  phoneOpen,
}) {
  const readout = useRef(null);
  const [open, setOpen] = useState(false);
  const [sprint, setSprint] = useState(false);
  const [inCar, setInCar] = useState(false);

  // The readouts are polled and written as text, not rendered as React state:
  // a number that changes every step must not re-render a tree per step.
  useEffect(() => {
    const element = readout.current;
    if (!element) return undefined;
    const write = () => {
      const state = world.current;
      const distance = objectiveAt ? Math.hypot(objectiveAt.x - state.x, objectiveAt.z - state.y) : null;
      const speed = state.car.active ? Math.round(Math.abs(state.carSpeed || 0) * 3.6) : 0;
      const values = {
        cash: `$${Math.round(cashRef.current).toLocaleString("en-US")}`,
        stars: String(Math.max(1, state.heatStars || 1)),
        objective: contract?.label || "EXPLORE",
        progress: `${Math.round(contract?.progress || 0)}/${contract?.target || 0} ${contract?.unit || ""}`.trim(),
        distance: distance === null ? "" : `${Math.round(distance)} m`,
        speed: state.car.active ? `${speed} km/h` : "",
      };
      for (const [key, value] of Object.entries(values)) {
        const node = element.querySelector(`[data-readout="${key}"]`);
        if (node && node.textContent !== value) node.textContent = value;
      }
      setSprint(Boolean(state.sprint));
      setInCar(Boolean(state.car.active));
    };
    write();
    const id = setInterval(write, 160);
    return () => clearInterval(id);
  }, [world, contract, objectiveAt]);

  const cashRef = useRef(cash);
  cashRef.current = cash;

  const usable = Boolean(dialogue || prompt);
  const label = dialogue ? "NEXT" : prompt ? String(prompt.label || "USE").replace(/^THE |^INSPECT THE /, "") : "USE";

  return (
    <div className={styles.hud} data-ohud="true" data-open={open ? "true" : "false"}>
      {/* top-left: the two numbers the world actually owns */}
      <div className={styles.stats} ref={readout}>
        <p className={styles.cash} data-readout="cash">${Math.round(cash).toLocaleString("en-US")}</p>
        <p className={styles.heatRow}>
          <span className={styles.heatLabel}>HEAT</span>
          <span className={styles.stars} aria-hidden="true">{"★".repeat(Math.max(1, heat || 1))}</span>
          <span className={styles.srOnly}>{`heat ${heat || 1} of 5`}</span>
        </p>
        <p className={styles.speed} data-readout="speed" />
      </div>

      {/* top-right: objective + minimap, one card so they cannot overlap */}
      <div className={styles.corner}>
        <div className={styles.objective}>
          <p className={styles.objectiveLabel} data-readout="objective">{contract?.label || "EXPLORE"}</p>
          <p className={styles.objectiveMeta}>
            <span data-readout="progress" />
            <span data-readout="distance" />
          </p>
        </div>
        <Minimap world={world} gatesCleared={gatesCleared} objective={objectiveAt ? { at: objectiveAt } : null} />
      </div>

      <LookPad world={world} />

      <Stick world={world} kind="move" variant="move" label="MOVE stick — push past the ring to run. Keyboard WASD still works." />

      {/* the thumb cluster: four targets, then a wheel for the rest */}
      <div className={styles.actions} data-actions="true">
        <button
          type="button"
          className={`${styles.action} ${styles.actionWheel}`}
          aria-expanded={open}
          aria-label={open ? "Close the action wheel" : "Open the action wheel: crouch, camera, crew, pause, phone"}
          onClick={() => setOpen((value) => !value)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>
        </button>
        <button
          type="button"
          className={`${styles.action} ${styles.actionUse}`}
          data-enabled={usable ? "true" : "false"}
          aria-disabled={!usable}
          aria-label={dialogue ? "Next line of dialogue" : prompt ? `Use ${prompt.label}` : "Nothing in reach to use"}
          onClick={() => {
            if (usable) onUse?.();
          }}
        >
          <span>{label}</span>
        </button>
        <button type="button" className={`${styles.action} ${styles.actionJump}`} aria-label="Jump" onClick={() => onJump?.()}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6 12l6-6 6 6" /></svg>
        </button>
        <button
          type="button"
          className={`${styles.action} ${styles.actionRun}`}
          data-pressed={sprint ? "true" : "false"}
          aria-pressed={sprint}
          aria-label={sprint ? "Stop running" : "Run"}
          onClick={() => onSprint?.()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 4l-2 7h5l-6 9 2-7H7l6-9z" /></svg>
        </button>
        <button
          type="button"
          className={`${styles.action} ${styles.actionCar}`}
          aria-label={inCar ? "Exit the car" : "Enter the car"}
          data-pressed={inCar ? "true" : "false"}
          onClick={() => onCar?.()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15l1.6-4.4A2 2 0 017.5 9h9a2 2 0 011.9 1.6L20 15v3h-3v-1H7v1H4v-3z" /><circle cx="7.5" cy="15" r="1" /><circle cx="16.5" cy="15" r="1" /></svg>
          <span className={styles.actionSub}>{inCar ? "EXIT" : "CAR"}</span>
        </button>

        <div className={styles.wheel} role="group" aria-label="More actions" aria-hidden={!open}>
          <button type="button" className={`${styles.action} ${styles.actionSmall}`} tabIndex={open ? 0 : -1} aria-label="Crouch" onClick={() => onCrouch?.()}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5a2 2 0 104 0 2 2 0 10-4 0M7 21l2-6 4 3v3M9 15l-1-5 5-2 3 4" /></svg>
          </button>
          <button type="button" className={`${styles.action} ${styles.actionSmall}`} tabIndex={open ? 0 : -1} aria-label="Camera" onClick={() => onCam?.()}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-2h6l2 2h3v11H4z" /><circle cx="12" cy="13" r="3" /></svg>
          </button>
          <button type="button" className={`${styles.action} ${styles.actionSmall}`} tabIndex={open ? 0 : -1} aria-label="Swap protagonist" onClick={() => onCrew?.()}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 20v-2a3 3 0 013-3h4a3 3 0 013 3v2" /><circle cx="12" cy="8" r="3" /></svg>
          </button>
          <button type="button" className={`${styles.action} ${styles.actionSmall}`} tabIndex={open ? 0 : -1} aria-label="Pause the open world" onClick={() => onPause?.()}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14" /></svg>
          </button>
          {/* The phone is the way out on a touch UI: the pause menu's travel list
              sits behind it, and `M` needs a keyboard a phone has not got. Same
              `phoneOpen` the rail's Phone button publishes, so the two surfaces
              cannot disagree about whether the phone is up. */}
          <button
            type="button"
            className={`${styles.action} ${styles.actionSmall}`}
            tabIndex={open ? 0 : -1}
            aria-pressed={Boolean(phoneOpen)}
            aria-label={phoneOpen ? "Close the phone" : "Open the phone: map and fast travel"}
            onClick={() => { onPhone?.(); setOpen(false); }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2" /><path d="M11 18.5h2" /></svg>
            <span className={styles.actionSub}>PHONE</span>
          </button>
        </div>
      </div>
    </div>
  );
}
