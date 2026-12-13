"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createEngine } from "./Chiptune";
import { createVehicle, draftStrength, shiftVehicle, stepVehicle } from "../packages/avante-engine/src/physics.js";
import { isTopWindow } from "./desktopFocus";
import { emptyCard as blankCard, readCard as loadCard, writeCard } from "../lib/wangan/card.js";
import { createRace, formatClock, pauseRace, raceResult, remainingMs, resumeRace, stepRace } from "../lib/wangan/race.js";

/* ---------------------------------------------------------------------------
   WANGAN.EXE — midnight expressway

   An arcade highway racer: a pseudo-3D expressway drawn with the projection the
   genre has used since the cabinets, but rendered smooth — high-DPI canvas,
   gradients, glow and antialiased vector gauges, never a pixelated upscale.

   It is an original cabinet: its own courses, cars, traffic, art and procedural
   music. No arcade ROM, disc image or publisher asset is read, bundled or
   emulated here. The shape it borrows is the genre's: a card that keeps your
   car and your mileage, six gears, four routes, a rival you chase by metres.
   --------------------------------------------------------------------------- */

const W = 960;
const H = 540;
const SEG = 200;
const ROAD = 2000;
const CAM_H = 1000;
const DEPTH = 1 / Math.tan(((100 / 2) * Math.PI) / 180);
const DRAW = 200;
// One displayed km/h is this many world units per second: the projection keeps
// its own scale, and this is the only place the two are tied together.
const PER_KMH = 32;
// The cabinet draws in its own units (32 to a kilometre an hour). The engine's
// solver is metres and seconds, so every step crosses the bridge once.
const WANGAN_UNITS_PER_METRE = PER_KMH * 3.6;

/** A cabinet car as the engine's solver reads a car: m/s, m/s², grip, spool. */
function wanganSpec(car) {
  return {
    top: (car.top * PER_KMH) / WANGAN_UNITS_PER_METRE,
    accel: car.accel / WANGAN_UNITS_PER_METRE,
    grip: car.grip,
    spool: car.spool,
  };
}
// The card key, the old cabinet's key and the copy forward all live in
// `lib/wangan/card.js` now: a renamed save is not a lost save, and the reader
// that proves it has tests.

const CARS = [
  { id: "s30", name: "Devil Z S30", spec: "3.1 L L28 · FR", hp: 600, top: 318, accel: 3300, grip: 0.72, spool: 0.55, body: "#1b2634", trim: "#5fd4ff" },
  { id: "964", name: "Blackbird 964", spec: "3.6 L flat-six · RR", hp: 640, top: 326, accel: 3450, grip: 0.9, spool: 0.6, body: "#101014", trim: "#ff4d6d" },
  { id: "r32", name: "R32 GT-R", spec: "2.6 L RB26 · AWD", hp: 740, top: 338, accel: 3700, grip: 0.84, spool: 0.74, body: "#1d2231", trim: "#a78bfa" },
  { id: "fd3s", name: "FD3S RX-7", spec: "1.3 L 13B · FR", hp: 830, top: 352, accel: 3950, grip: 0.78, spool: 0.92, body: "#141019", trim: "#f5c542" },
];

const COURSES = [
  {
    id: "c1", name: "C1 Inner Loop", where: "Shuto Expressway · 3.4 km", accent: "#38e1ff",
    sky: ["#070b18", "#141b33", "#2a2340"], fog: "#0a0f1e", ground: "#0b1220", road: "#22242b", edge: "#c8d2dc",
    skyline: "#0d1424", marks: "C1 · INNER", layout: [[40, 90, 40, 0, 0], [40, 80, 40, 2.4, 0], [30, 60, 30, -3.2, 8], [40, 90, 40, 0, -8], [40, 70, 40, 3.6, 0]] ,
  },
  {
    id: "belt", name: "New Belt Line", where: "Shuto Expressway · 4.1 km", accent: "#ff9f43",
    sky: ["#100a18", "#2a1533", "#4a2036"], fog: "#160c20", ground: "#120b18", road: "#26232c", edge: "#e2cbb4",
    skyline: "#180e26", marks: "NEW BELT", layout: [[40, 100, 40, 0, 0], [40, 60, 40, -2.8, 14], [40, 80, 40, 0, -6], [30, 50, 30, 4.2, 0], [40, 90, 40, 0, -8]],
  },
  {
    id: "wangan", name: "Wangan Line", where: "Bayshore · 5.2 km", accent: "#7cf0c0",
    sky: ["#04070f", "#0a1a2c", "#123048"], fog: "#050c17", ground: "#061019", road: "#1e242c", edge: "#b9d4e0",
    skyline: "#081523", marks: "WANGAN", layout: [[60, 140, 60, 0, 0], [50, 90, 50, 1.6, -10], [60, 150, 60, 0, 6], [50, 80, 50, -2.2, 0], [60, 140, 60, 0, 0]],
  },
  {
    id: "yokohane", name: "Yokohane Line", where: "Yokohama · 4.6 km", accent: "#ff6ec7",
    sky: ["#0a0714", "#1c1030", "#331a45"], fog: "#0d0818", ground: "#0b0a16", road: "#23212e", edge: "#d6c8e6",
    skyline: "#130d22", marks: "YOKOHANE", layout: [[40, 90, 40, 0, 0], [30, 50, 30, 3.4, 10], [40, 80, 40, -3.4, -10], [30, 50, 30, 2.2, 12], [40, 100, 40, 0, -12]],
  },
];

const AURAS = [
  [0, "#e9f2ff", "White"],
  [1500, "#5fd4ff", "Sky"],
  [6000, "#7cf0c0", "Mint"],
  [15000, "#f5c542", "Gold"],
  [30000, "#ff6ec7", "Crimson"],
];

const easing = {
  in: (a, b, p) => a + (b - a) * p * p,
  out: (a, b, p) => a + (b - a) * (1 - (1 - p) * (1 - p)),
  both: (a, b, p) => a + (b - a) * (-Math.cos(p * Math.PI) / 2 + 0.5),
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

function buildTrack(course) {
  const segments = [];
  const add = (enter, hold, leave, curve, rise) => {
    const from = segments.length ? segments[segments.length - 1].y : 0;
    const to = from + rise * SEG;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n += 1) segments.push({ curve: easing.in(0, curve, n / enter), y: easing.both(from, to, n / total) });
    for (let n = 0; n < hold; n += 1) segments.push({ curve, y: easing.both(from, to, (enter + n) / total) });
    for (let n = 0; n < leave; n += 1) segments.push({ curve: easing.both(curve, 0, n / leave), y: easing.both(from, to, (enter + hold + n) / total) });
  };
  course.layout.forEach(([enter, hold, leave, curve, rise]) => add(enter, hold, leave, curve, rise));
  const count = segments.length;
  segments.forEach((segment, i) => {
    segment.index = i;
    segment.p1 = { world: { x: 0, y: segment.y, z: i * SEG }, camera: {}, screen: {} };
    segment.p2 = { world: { x: 0, y: segments[(i + 1) % count].y, z: (i + 1) * SEG }, camera: {}, screen: {} };
  });
  return { segments, length: count * SEG };
}

function projectPoint(p, camX, camY, camZ) {
  const z = Math.max(p.world.z - camZ, 1);
  const scale = DEPTH / z;
  p.camera.x = -camX;
  p.camera.y = p.world.y - camY;
  p.camera.z = z;
  p.screen.scale = scale;
  p.screen.x = W / 2 + scale * -camX * (W / 2);
  p.screen.y = H / 2 - scale * (p.world.y - camY) * (H / 2);
  p.screen.w = scale * ROAD * (W / 2);
  // The point, not just its screen rect: the draw loop reads `camera.z` to drop
  // segments behind the eye, and a screen rect has no camera on it.
  return p;
}

function quad(ctx, colour, x1, y1, x2, y2, x3, y3, x4, y4) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function auraFor(km) {
  let found = AURAS[0];
  for (const tier of AURAS) if (km >= tier[0]) found = tier;
  return found;
}

const emptyCard = blankCard;
// The card, its old key and its migration are `lib/wangan/card.js`: one reader,
// one version stamp, and a test for a truncated file and a file that is not a
// save at all.
const readCard = () => loadCard(localStorage).card;
const saveCardTo = (next) => writeCard(localStorage, next);

export default function Wangan({ sound, say }) {
  const canvasRef = useRef(null);
  const audio = useRef(null);
  const music = useRef({ at: 0, step: 0 });
  const sim = useRef(null);
  const track = useRef(null);
  const [card, setCard] = useState(emptyCard);
  const [mode, setMode] = useState("cabinet"); // cabinet | race
  const [carId, setCarId] = useState(0);
  const [courseId, setCourseId] = useState(0);
  const [auto, setAuto] = useState(true);
  const [camera, setCamera] = useState("chase");
  const [hud, setHud] = useState({ kmh: 0, gear: 1, rpm: 0, boost: 0, distance: 0, delta: 0, rival: "", top: 0, place: 1 });
  const [note, setNote] = useState("");
  // The run itself: a clock with an end, a pause that stops it, and a result
  // the player can start again from.
  const race = useRef(null);
  const held = useRef(null);
  const [overlay, setOverlay] = useState(null);

  useEffect(() => {
    const stored = readCard();
    setCard(stored);
    setCarId(stored.car);
    setCourseId(stored.course);
  }, []);

  const saveCard = useCallback((next) => {
    setCard(next);
    saveCardTo(next);
  }, []);

  const play = useCallback((name) => {
    if (!sound) return;
    if (!audio.current) audio.current = createEngine(0.3);
    audio.current?.sfx(name);
  }, [sound]);

  useEffect(() => () => {
    audio.current?.close();
    audio.current = null;
  }, []);

  const start = useCallback(() => {
    track.current = buildTrack(COURSES[courseId]);
    const car = CARS[carId];
    sim.current = {
      car: carId,
      course: courseId,
      position: SEG * 20,
      playerX: 0,
      speed: 0,
      gear: 1,
      boost: 0,
      slip: 0,
      rpm: 900,
      draft: 0,
      // The cabinet's car is the engine's car: one solver, one gearbox.
      veh: createVehicle(wanganSpec(CARS[carId])),
      throttle: false,
      brake: false,
      steer: 0,
      shake: 0,
      distance: 0,
      top: 0,
      splitAt: 0,
      passed: 0,
      rivalRel: 90000,
      traffic: [],
      shiftFlash: 0,
      startedAt: performance.now(),
    };
    spawnTraffic(sim.current, track.current, car);
    setHud({ kmh: 0, gear: 1, rpm: 0, boost: 0, distance: 0, delta: 0, rival: "Devil Z", top: 0, place: 1 });
    setMode("race");
    setNote("");
    music.current = { at: 0, step: 0 };
    race.current = createRace(performance.now());
    held.current = null;
    setOverlay(null);
    play("level");
    say?.("Wangan: the card is inserted. Six gears, four routes, and a rival somewhere up the expressway.");
  }, [carId, courseId, play, say]);

  const holdRace = useCallback(() => {
    if (!race.current || race.current.finished) return;
    if (held.current === "pause") {
      held.current = null;
      race.current = resumeRace(race.current);
      setOverlay(null);
    } else {
      held.current = "pause";
      race.current = pauseRace(race.current);
      setOverlay({ kind: "pause" });
    }
  }, []);

  const finish = useCallback((state) => {
    held.current = "result";
    const result = raceResult(race.current);
    setOverlay({
      kind: "result",
      result,
      kmh: Math.round(state?.top || 0),
      rival: state?.rivalGap ?? null,
    });
    const metres = result.distance;
    if (metres > 0) {
      const next = { ...card, km: Math.round(card.km + metres / 1000) };
      saveCard(next);
    }
    say?.(`Run finished: ${result.clock}, ${result.distance} metres, top speed ${Math.round(state?.top || 0)} km/h.`);
  }, [card, saveCard, say]);

  const stop = useCallback(() => {
    const state = sim.current;
    setMode("cabinet");
    if (!state) return;
    const metres = Math.round(state.distance);
    if (metres > 0) {
      const next = { ...card, km: Math.round(card.km + metres / 1000) };
      saveCard(next);
      say?.(`Run ended at ${metres} metres, top speed ${state.top} km/h.`);
    }
  }, [card, saveCard, say]);

  // The run's records are written the moment they improve, so a closed window
  // never costs a best.
  const record = useCallback((patch) => {
    setCard((prev) => {
      const records = { ...prev.records };
      let changed = false;
      for (const [key, value] of Object.entries(patch)) {
        if (value > (records[key] || 0)) {
          records[key] = value;
          changed = true;
        }
      }
      if (!changed) return prev;
      const next = { ...prev, records, km: Math.round(prev.km) };
      saveCardTo(next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (mode !== "race") return undefined;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return undefined;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;
    let last = 0;
    let top = true;
    let topAt = 0;
    let hudAt = 0;

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;
      if (now - topAt > 500) {
        top = isTopWindow(canvas);
        topAt = now;
      }
      if (!top) return;
      const state = sim.current;
      const course = COURSES[state.course];
      const car = CARS[state.car];
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;

      // A held run takes no time and no distance: the pause is a pause, not a
      // slower race.
      if (held.current) {
        render(ctx, state, track.current, course, car, camera);
        return;
      }
      stepPhysics(state, track.current, car, dt, auto);
      race.current = stepRace(race.current, dt * 1000, state.distance);

      // The music is the expressway's own: a bass arpeggio whose tempo rises
      // with the needle, and an engine note that follows the revs.
      if (sound) {
        if (!audio.current) audio.current = createEngine(0.3);
        const engine = audio.current;
        const pct = clamp(state.speed / (car.top * PER_KMH), 0, 1);
        engine?.tone({ freq: 58 + pct * 168, to: 54 + pct * 150, type: "sawtooth", dur: 0.12, gain: 0.028 });
        const tempo = 0.3 - pct * 0.13;
        if (now / 1000 >= music.current.at) {
          music.current.at = now / 1000 + tempo;
          const bass = [55, 55, 82.4, 73.4, 55, 61.7, 98, 82.4];
          engine?.tone({ freq: bass[music.current.step % 8], type: "triangle", dur: tempo * 0.85, gain: 0.05 });
          if (music.current.step % 4 === 0) {
            engine?.tone({ freq: bass[music.current.step % 8] * 4, type: "square", dur: tempo * 0.4, gain: 0.018 });
          }
          music.current.step += 1;
        }
      }

      render(ctx, state, track.current, course, car, camera);

      if (now - hudAt > 90) {
        hudAt = now;
        const rival = state.traffic.find((item) => item.rival);
        setHud({
          kmh: Math.round(state.speed / PER_KMH),
          gear: state.gear,
          rpm: clamp((state.rpm || 900) / 9000, 0.05, 1),
          boost: state.boost,
          distance: Math.round(state.distance),
          delta: rival ? Math.round((rival.z - state.position) / 100) : 0,
          rival: rival ? rival.name : "",
          top: state.top,
          place: state.passed + 1,
          clock: formatClock(race.current?.elapsed || 0),
          left: formatClock(remainingMs(race.current)),
        });
        if (race.current?.finished) finish(state);
        if (state.distance > 1000 && state.distance > card.records.distance) record({ distance: Math.round(state.distance) });
        if (state.top > card.records.top) record({ top: state.top });
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [mode, auto, camera, sound, record, card.records.distance, card.records.top]);

  useEffect(() => {
    if (mode !== "race") return undefined;
    const down = (event) => {
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select")) return;
      if (!isTopWindow(canvasRef.current)) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const state = sim.current;
      if (!state) return;
      if (["ArrowUp", "w", "ArrowDown", "s", "ArrowLeft", "a", "ArrowRight", "d", " "].includes(key)) event.preventDefault();
      if (key === "ArrowUp" || key === "w") state.throttle = true;
      else if (key === "ArrowDown" || key === "s") state.brake = true;
      else if (key === "ArrowLeft" || key === "a") state.steer = -1;
      else if (key === "ArrowRight" || key === "d") state.steer = 1;
      else if (key === " ") setCamera((view) => (view === "chase" ? "hood" : view === "hood" ? "bumper" : "chase"));
      else if (key === "e" || key === "Shift") shift(state, 1, auto, play);
      else if (key === "q" || key === "Control") shift(state, -1, auto, play);
      else if (key === "m") setAuto((value) => !value);
      else if (key === "r") resetCar(state);
      else if (key === "p" || key === "Escape") holdRace();
    };
    const up = (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const state = sim.current;
      if (!state) return;
      if (key === "ArrowUp" || key === "w") state.throttle = false;
      else if (key === "ArrowDown" || key === "s") state.brake = false;
      else if (key === "ArrowLeft" || key === "a") state.steer = 0;
      else if (key === "ArrowRight" || key === "d") state.steer = 0;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    const blur = () => {
      const state = sim.current;
      if (!state) return;
      state.throttle = false;
      state.brake = false;
      state.steer = 0;
    };
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [mode, auto, play]);

  const press = (field, value) => () => {
    const state = sim.current;
    if (state) state[field] = value;
  };

  const aura = auraFor(card.km);
  const course = COURSES[courseId];

  return (
    <div className="px-game wmm">
      <div className="wmm-head">
        <span className="wmm-mark" aria-hidden="true" />
        <b>WANGAN.EXE</b>
        <span className="wmm-sub">midnight expressway · cabinet</span>
      </div>

      {mode === "cabinet" ? (
        <div className="wmm-shell">
          <div className="wmm-card" style={{ "--aura": aura[1] }}>
            <div className="wmm-card-top">
              <span>Banapassport</span>
              <span className="wmm-aura">{aura[2]} aura</span>
            </div>
            <label className="wmm-field">
              <span>Card name</span>
              <input
                value={card.name}
                maxLength={12}
                onChange={(event) => saveCard({ ...card, name: event.target.value.toUpperCase().slice(0, 12) || "SHY-032" })}
                aria-label="Banapassport card name"
              />
            </label>
            <dl className="wmm-stats">
              <div><dt>Mileage</dt><dd>{card.km.toLocaleString()} km</dd></div>
              <div><dt>Best distance</dt><dd>{card.records.distance.toLocaleString()} m</dd></div>
              <div><dt>Top speed</dt><dd>{card.records.top || 0} km/h</dd></div>
              <div><dt>Best 1 km</dt><dd>{card.records.split ? `${card.records.split.toFixed(2)} s` : "—"}</dd></div>
            </dl>
          </div>

          <div className="wmm-pick">
            <p className="wmm-label">Car</p>
            <div className="wmm-grid" role="group" aria-label="Car">
              {CARS.map((entry, index) => (
                <button
                  key={entry.id}
                  type="button"
                  className={`wmm-option ${carId === index ? "on" : ""}`}
                  aria-pressed={carId === index}
                  onClick={() => { setCarId(index); saveCard({ ...card, car: index }); }}
                >
                  <b>{entry.name}</b>
                  <em>{entry.spec}</em>
                  <span className="wmm-bars">
                    <i style={{ width: `${(entry.hp / 840) * 100}%` }} />
                  </span>
                  <small>{entry.hp} HP · {entry.top} km/h</small>
                </button>
              ))}
            </div>
          </div>

          <div className="wmm-pick">
            <p className="wmm-label">Course</p>
            <div className="wmm-grid course" role="group" aria-label="Course">
              {COURSES.map((entry, index) => (
                <button
                  key={entry.id}
                  type="button"
                  className={`wmm-option ${courseId === index ? "on" : ""}`}
                  aria-pressed={courseId === index}
                  onClick={() => { setCourseId(index); saveCard({ ...card, course: index }); }}
                >
                  <b>{entry.name}</b>
                  <em>{entry.where}</em>
                </button>
              ))}
            </div>
          </div>

          <div className="wmm-actions">
            <button type="button" className="px-btn primary" onClick={start}>Insert card · start</button>
            <button type="button" className="px-btn" onClick={() => setAuto((value) => !value)} aria-pressed={auto}>
              {auto ? "Transmission: AT" : "Transmission: MT"}
            </button>
            <button
              type="button"
              className="px-btn"
              onClick={() => {
                saveCard(emptyCard());
                setCarId(0);
                setCourseId(0);
                setNote("Card erased from this browser.");
              }}
            >
              Forget card
            </button>
          </div>
          {note && <p className="wmm-note" role="status">{note}</p>}
          <p className="px-help">
            {course.name}: {course.where}. A card lives in this browser only; nothing is uploaded. The cabinet keeps
            your car, mileage, aura and records, the way the real one keeps a card.
          </p>
        </div>
      ) : (
        <div className="wmm-race">
          <div className="wmm-gauges" aria-hidden="true">
            <div className="wmm-tach">
              <svg viewBox="0 0 120 64">
                <path d="M8 56a52 52 0 0 1 104 0" fill="none" stroke="#1d2433" strokeWidth="9" strokeLinecap="round" />
                <path
                  d="M8 56a52 52 0 0 1 104 0"
                  fill="none"
                  stroke={hud.rpm > 0.94 ? "#ff4d6d" : hud.rpm > 0.8 ? "#f5c542" : course.accent}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray="163"
                  strokeDashoffset={163 - hud.rpm * 163}
                />
              </svg>
              <span>{Math.round(hud.rpm * 9000).toLocaleString()}<small>rpm</small></span>
            </div>
            <div className="wmm-speed">
              <b>{hud.kmh}</b>
              <span>km/h</span>
            </div>
            <div className="wmm-gearbox">
              <small>gear</small>
              <b>{hud.gear}</b>
              <em>{auto ? "AT" : "MT"}</em>
            </div>
            <div className="wmm-boost">
              <small>boost</small>
              <i style={{ width: `${Math.round(hud.boost * 100)}%` }} />
            </div>
          </div>

          <div className="px-screen">
            <canvas
              ref={canvasRef}
              className="wmm-canvas"
              width={W}
              height={H}
              role="img"
              aria-label={`${COURSES[courseId].name}: drive the expressway with the arrow keys.`}
            />
            {overlay ? (
              <div className="wmm-hold" role="dialog" aria-modal="true" aria-label={overlay.kind === "pause" ? "Race paused" : "Race result"}>
                {overlay.kind === "pause" ? (
                  <>
                    <h3>Paused</h3>
                    <p>The clock is stopped. The expressway is not going anywhere.</p>
                    <button type="button" className="px-btn primary" onClick={holdRace}>Resume</button>
                    <button type="button" className="px-btn" onClick={() => { held.current = null; setOverlay(null); stop(); }}>End run</button>
                  </>
                ) : (
                  <>
                    <h3>{overlay.result.reason === "distance" ? "Course complete" : "Time up"}</h3>
                    <dl>
                      <div><dt>Time</dt><dd>{overlay.result.clock}</dd></div>
                      <div><dt>Distance</dt><dd>{overlay.result.distance.toLocaleString()} m</dd></div>
                      <div><dt>Top speed</dt><dd>{overlay.kmh} km/h</dd></div>
                    </dl>
                    <button type="button" className="px-btn primary" onClick={start}>Race again</button>
                    <button type="button" className="px-btn" onClick={stop}>Back to the cabinet</button>
                  </>
                )}
              </div>
            ) : null}
            <div className="wmm-overlay">
              <span className="wmm-chip">{overlay?.kind === "pause" ? "paused" : `time ${hud.clock || "0:00"} · ${hud.left || "3:00"} left`}</span>
              <span className="wmm-chip">{hud.rival ? `rival ${hud.delta >= 0 ? "+" : ""}${hud.delta} m` : "clear road"}</span>
              <span className="wmm-chip">{COURSES[courseId].marks}</span>
              <span className="wmm-chip">{camera}</span>
            </div>
          </div>

          <div className="wmm-map" aria-hidden="true">
            <span style={{ left: `${((hud.distance % (track.current ? Math.round(track.current.length / 100) : 1)) / Math.max(1, track.current ? Math.round(track.current.length / 100) : 1)) * 100}%` }} />
          </div>

          <div className="wmm-touch">
            <div className="wmm-pad">
              <button type="button" onPointerDown={press("steer", -1)} onPointerUp={press("steer", 0)} onPointerLeave={press("steer", 0)} aria-label="Steer left">◀</button>
              <button type="button" onPointerDown={press("steer", 1)} onPointerUp={press("steer", 0)} onPointerLeave={press("steer", 0)} aria-label="Steer right">▶</button>
            </div>
            <div className="wmm-pad pedals">
              <button type="button" onPointerDown={press("brake", true)} onPointerUp={press("brake", false)} onPointerLeave={press("brake", false)} aria-label="Brake">BRAKE</button>
              <button type="button" onPointerDown={press("throttle", true)} onPointerUp={press("throttle", false)} onPointerLeave={press("throttle", false)} aria-label="Accelerate">GAS</button>
            </div>
            <div className="wmm-pad shifts">
              <button type="button" onClick={() => sim.current && shift(sim.current, -1, auto, play)} aria-label="Shift down">−</button>
              <button type="button" onClick={() => sim.current && shift(sim.current, 1, auto, play)} aria-label="Shift up">+</button>
            </div>
          </div>

          <div className="wmm-actions">
            <button type="button" className="px-btn" onClick={() => setCamera((view) => (view === "chase" ? "hood" : view === "hood" ? "bumper" : "chase"))}>
              Camera: {camera}
            </button>
            <button type="button" className="px-btn" onClick={() => setAuto((value) => !value)}>{auto ? "AT" : "MT"}</button>
            <button type="button" className="px-btn" onClick={() => sim.current && resetCar(sim.current)}>Reset car</button>
            <button type="button" className="px-btn" onClick={holdRace}>{overlay?.kind === "pause" ? "Resume" : "Pause"}</button>
            <button type="button" className="px-btn" onClick={stop}>End run</button>
          </div>
          <p className="px-help">
            W/S throttle and brake · A/D steer · E/Q shift · Space camera · M transmission · R reset. On glass: the two
            pads and the shift pair. Top speed this run: {hud.top} km/h.
          </p>
          <p className="sr-only" role="status" aria-live="polite">
            {hud.kmh} kilometres per hour, gear {hud.gear}, {hud.distance} metres.
          </p>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   The simulation
   --------------------------------------------------------------------------- */

function spawnTraffic(state, track, car) {
  const rival = {
    z: state.position + 70000,
    offset: -0.18,
    speed: car.top * PER_KMH * 0.86,
    rival: true,
    name: ["Devil Z", "Blackbird", "Reina", "Kitami"][Math.floor(Math.random() * 4)],
    tone: "#ff4d6d",
  };
  state.traffic = [rival];
  for (let i = 0; i < 22; i += 1) {
    state.traffic.push({
      z: state.position + 4000 + Math.random() * (track.length - 8000),
      offset: (Math.random() * 2 - 1) * 0.78,
      speed: car.top * PER_KMH * (0.18 + Math.random() * 0.3),
      rival: false,
      name: ["Hiace", "Truck", "Sedan", "Coupe"][Math.floor(Math.random() * 4)],
      tone: "#8a93a6",
    });
  }
}

function shift(state, direction, auto, play) {
  if (auto) return;
  const next = shiftVehicle(state.veh, direction);
  if (next === state.gear) return;
  state.gear = next;
  state.shiftFlash = 1;
  state.boost = state.veh.boost;
  play("bounce");
}

function resetCar(state) {
  state.playerX = 0;
  state.speed = Math.min(state.speed, 60 * PER_KMH * 0.25);
  state.shake = 0;
}

function stepPhysics(state, track, car, dt, auto) {
  if (!track || !dt) return;
  const top = car.top * PER_KMH;
  const segment = track.segments[Math.floor((state.position + CAM_H * DEPTH) / SEG) % track.segments.length];
  const veh = state.veh || (state.veh = createVehicle(wanganSpec(car)));

  // Power, gearbox, turbo, tyres and tow: the engine's one vehicle solver, the
  // same one the district's car steps, reached across the cabinet's units.
  stepVehicle(veh, {
    throttle: state.throttle ? 1 : 0,
    brake: state.brake ? 1 : 0,
    steer: state.steer,
    auto,
    draft: state.draft || 0,
  }, wanganSpec(car), dt);
  state.speed = veh.speed * WANGAN_UNITS_PER_METRE;
  state.gear = veh.gear;
  state.rpm = veh.rpm;
  state.boost = veh.boost;
  state.slip = veh.slip;

  const pct = clamp(state.speed / top, 0, 1);
  // Steering loses authority with speed, the way a heavy car does — and a car
  // that is already sliding has less of it left, because the tyres are busy.
  const authority = (1.5 + car.grip * 1.6) * (1 - pct * 0.42) * (1 - Math.abs(veh.slip) * 0.35);
  if (state.steer) state.playerX += state.steer * dt * authority;
  state.playerX -= segment.curve * pct * dt * 0.46;
  state.playerX = clamp(state.playerX, -1.8, 1.8);
  if (Math.abs(state.playerX) > 1) {
    state.speed *= 1 - 2.4 * dt;
    state.shake = 1;
  }
  state.shake = Math.max(0, state.shake - dt * 2.4);
  state.shiftFlash = Math.max(0, state.shiftFlash - dt * 3);

  state.position += state.speed * dt;
  if (state.position >= track.length) state.position -= track.length;
  state.distance += (state.speed * dt) / 100;
  state.top = Math.max(state.top, Math.round(state.speed / PER_KMH));

  if (state.distance >= (state.splitAt + 1) * 1000) {
    state.splitAt += 1;
    if (state.splitAt === 1) state.splitMs = performance.now() - state.startedAt;
  }

  // Traffic: it drives, it is passed, it is hit.
  const playerZ = state.position + CAM_H * DEPTH;
  let draft = 0;
  for (const item of state.traffic) {
    item.z += item.speed * dt;
    if (item.z >= track.length) item.z -= track.length;
    const rel = (item.z - playerZ + track.length) % track.length;
    if (rel < 260 && rel > -260) {
      const gap = Math.abs(item.offset - state.playerX);
      if (gap < 0.34 && rel < 240) {
        state.speed *= 0.55;
        state.shake = 1;
        item.offset += (item.offset > state.playerX ? 0.5 : -0.5);
        if (!item.hit) {
          item.hit = true;
          state.boost = 0;
        }
        continue;
      }
      if (rel < 0 && !item.passed) {
        item.passed = true;
        state.passed += 1;
      }
      // Slipstream: close behind a car and the air is doing half the work.
      // The gap is measured in metres, which is what the solver's wake is in.
      if (rel > 260 && rel < 2200 && gap < 0.3) {
        draft = Math.max(draft, draftStrength(rel / WANGAN_UNITS_PER_METRE));
      }
    } else if (rel > 260) {
      item.passed = false;
      item.hit = false;
    }
    // The rival is a rival, not scenery: it keeps station ahead of you.
    if (item.rival) {
      const target = playerZ + 30000 + Math.sin(state.distance / 400) * 12000;
      item.z = (item.z + (target - item.z) * Math.min(1, dt * 0.35) + track.length) % track.length;
      item.offset = Math.sin(state.position / 9000) * 0.4;
    }
  }

  // The tow is measured here and spent on the next step, and anything the road
  // did to the car — a hit, a wall — becomes the solver's new state.
  state.draft = draft;
  veh.speed = state.speed / WANGAN_UNITS_PER_METRE;
  veh.boost = state.boost;
}

/* ---------------------------------------------------------------------------
   The picture
   --------------------------------------------------------------------------- */

function render(ctx, state, track, course, car, camera) {
  const base = track.segments[Math.floor(state.position / SEG) % track.segments.length];
  const basePct = (state.position % SEG) / SEG;
  const playerSeg = track.segments[Math.floor((state.position + CAM_H * DEPTH) / SEG) % track.segments.length];
  const playerPct = ((state.position + CAM_H * DEPTH) % SEG) / SEG;
  const playerY = lerp(playerSeg.p1.world.y, playerSeg.p2.world.y, playerPct);
  const camX = state.playerX * ROAD;
  const camY = playerY + (camera === "hood" ? CAM_H * 0.62 : camera === "bumper" ? CAM_H * 0.45 : CAM_H);
  const shakeX = state.shake ? (Math.random() - 0.5) * 10 * state.shake : 0;
  const shakeY = state.shake ? (Math.random() - 0.5) * 8 * state.shake : 0;

  drawSky(ctx, course, state);

  let x = 0;
  let dx = -(base.curve * basePct);
  const projected = [];
  for (let n = 0; n < DRAW; n += 1) {
    const segment = track.segments[(base.index + n) % track.segments.length];
    const looped = segment.index < base.index;
    const camZ = state.position - (looped ? track.length : 0);
    const p1 = projectPoint(segment.p1, camX - x, camY, camZ);
    const p2 = projectPoint(segment.p2, camX - x - dx, camY, camZ);
    projected.push({ segment, p1, p2, fog: Math.exp(-1.1 * Math.pow(n / DRAW, 2)) });
    x += dx;
    dx += segment.curve;
  }

  ctx.save();
  ctx.translate(shakeX, shakeY);
  for (let i = projected.length - 1; i >= 0; i -= 1) {
    const { segment, p1, p2, fog } = projected[i];
    if (p1.camera.z <= DEPTH || p2.screen.y >= p1.screen.y) continue;
    drawSegment(ctx, course, segment, p1.screen, p2.screen, fog);
  }

  // Traffic, far to near, drawn on the road it belongs to.
  const playerZ = state.position + CAM_H * DEPTH;
  const cars = state.traffic
    .map((item) => ({ item, rel: (item.z - playerZ + track.length) % track.length }))
    .filter(({ rel }) => rel > SEG && rel < DRAW * SEG)
    .sort((a, b) => b.rel - a.rel);
  for (const { item, rel } of cars) {
    const entry = projected[Math.floor(rel / SEG)];
    if (!entry) continue;
    const t = (rel % SEG) / SEG;
    const sx = lerp(entry.p1.screen.x, entry.p2.screen.x, t);
    const sy = lerp(entry.p1.screen.y, entry.p2.screen.y, t);
    const sw = lerp(entry.p1.screen.w, entry.p2.screen.w, t);
    const scale = lerp(entry.p1.screen.scale, entry.p2.screen.scale, t);
    drawCarSprite(ctx, item, sx + item.offset * sw, sy, scale, W * 0.0011);
  }

  if (camera === "chase") drawPlayer(ctx, state, car);

  // Speed lines live in screen space, so a fast car reads as fast even when the
  // road ahead is straight.
  const pct = clamp(state.speed / (car.top * PER_KMH), 0, 1);
  if (pct > 0.62) {
    ctx.strokeStyle = `rgba(255,255,255,${(pct - 0.62) * 0.5})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 22; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const inner = 210 + Math.random() * 120;
      const outer = inner + 90 + pct * 160;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(angle) * inner, H / 2 + Math.sin(angle) * inner * 0.62);
      ctx.lineTo(W / 2 + Math.cos(angle) * outer, H / 2 + Math.sin(angle) * outer * 0.62);
      ctx.stroke();
    }
  }
  ctx.restore();

  if (state.shiftFlash) {
    ctx.fillStyle = `rgba(255,255,255,${state.shiftFlash * 0.16})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawSky(ctx, course, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  sky.addColorStop(0, course.sky[0]);
  sky.addColorStop(0.55, course.sky[1]);
  sky.addColorStop(1, course.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // The city, as one silhouette per tower: no texture, no upload, no asset.
  ctx.fillStyle = course.skyline;
  const drift = ((state.distance * 1.2) % 420) - 420;
  for (let i = 0; i < 26; i += 1) {
    const bx = i * 74 + drift;
    const bh = 40 + ((i * 37) % 130);
    const bw = 34 + ((i * 19) % 38);
    ctx.fillRect(bx, H * 0.52 - bh, bw, bh);
    ctx.fillStyle = course.accent;
    for (let wy = H * 0.52 - bh + 8; wy < H * 0.52 - 6; wy += 14) {
      for (let wx = bx + 5; wx < bx + bw - 5; wx += 11) {
        if ((wx + wy + i) % 3 === 0) ctx.fillRect(wx, wy, 3, 5);
      }
    }
    ctx.fillStyle = course.skyline;
  }

  // Haze where the city meets the road.
  const haze = ctx.createLinearGradient(0, H * 0.36, 0, H * 0.62);
  haze.addColorStop(0, "rgba(0,0,0,0)");
  haze.addColorStop(1, course.fog);
  ctx.fillStyle = haze;
  ctx.fillRect(0, H * 0.36, W, H * 0.28);
}

function drawSegment(ctx, course, segment, a, b, fog) {
  const { x: x1, y: y1, w: w1 } = a;
  const { x: x2, y: y2, w: w2 } = b;
  const band = Math.max(1, y1 - y2);

  ctx.fillStyle = course.ground;
  ctx.fillRect(0, y2, W, band);

  const rumble = segment.index % 6 < 3 ? "#e6ecf5" : "#2b3242";
  quad(ctx, rumble, x1 - w1 * 1.16, y1, x1 + w1 * 1.16, y1, x2 + w2 * 1.16, y2, x2 - w2 * 1.16, y2);
  quad(ctx, course.road, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2);

  // Lane paint: two dashed separators, a solid edge line each side.
  const line = segment.index % 8 < 4 ? "#f2f6ff" : null;
  if (line) {
    for (const offset of [-0.5, 0.5]) {
      const ex1 = x1 + w1 * offset * 0.9;
      const ex2 = x2 + w2 * offset * 0.9;
      quad(ctx, line, ex1 - w1 * 0.018, y1, ex1 + w1 * 0.018, y1, ex2 + w2 * 0.018, y2, ex2 - w2 * 0.018, y2);
    }
  }
  quad(ctx, "rgba(240,246,255,0.6)", x1 - w1 * 0.98, y1, x1 - w1 * 0.955, y1, x2 - w2 * 0.955, y2, x2 - w2 * 0.98, y2);
  quad(ctx, "rgba(240,246,255,0.6)", x1 + w1 * 0.955, y1, x1 + w1 * 0.98, y1, x2 + w2 * 0.98, y2, x2 + w2 * 0.955, y2);

  if (fog < 0.99) {
    ctx.fillStyle = course.fog;
    ctx.globalAlpha = (1 - fog) * 0.9;
    ctx.fillRect(0, y2, W, band);
    ctx.globalAlpha = 1;
  }
}

function drawCarSprite(ctx, item, cx, cy, scale, size) {
  const w = clamp(220 * scale * size * 100, 14, 210);
  if (w < 6) return;
  const h = w * 0.52;
  ctx.save();
  ctx.translate(cx, cy);
  // Shadow first: it is what puts the car on the tarmac.
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.6, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = item.rival ? "#20242f" : item.tone;
  roundRect(ctx, -w / 2, -h * 1.15, w, h * 1.05, w * 0.1);
  ctx.fill();
  ctx.fillStyle = "rgba(10,14,22,0.85)";
  roundRect(ctx, -w * 0.34, -h * 1.02, w * 0.68, h * 0.42, w * 0.07);
  ctx.fill();
  // Tail lamps, and the rival gets the brighter pair.
  ctx.fillStyle = item.rival ? "#ff4d6d" : "#ff7a5c";
  ctx.shadowColor = item.rival ? "#ff4d6d" : "#ff7a5c";
  ctx.shadowBlur = w * 0.22;
  ctx.fillRect(-w * 0.44, -h * 0.42, w * 0.16, h * 0.13);
  ctx.fillRect(w * 0.28, -h * 0.42, w * 0.16, h * 0.13);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawPlayer(ctx, state, car) {
  const w = 230;
  const h = 118;
  const cx = W / 2 + state.playerX * 74;
  const cy = H - 46;

  // Headlights, as two cones that reach up the road and fade.
  const reach = ctx.createLinearGradient(0, cy, 0, cy - 260);
  reach.addColorStop(0, "rgba(255,250,235,0.16)");
  reach.addColorStop(1, "rgba(255,250,235,0)");
  ctx.fillStyle = reach;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.3, cy);
  ctx.lineTo(cx - w * 0.9, cy - 260);
  ctx.lineTo(cx + w * 0.9, cy - 260);
  ctx.lineTo(cx + w * 0.3, cy);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);

  // Wet tarmac under the car: a soft reflection, not a mirror.
  const wet = ctx.createLinearGradient(0, 0, 0, 90);
  wet.addColorStop(0, "rgba(12,18,28,0.75)");
  wet.addColorStop(1, "rgba(12,18,28,0)");
  ctx.fillStyle = wet;
  ctx.beginPath();
  ctx.ellipse(0, 22, w * 0.62, 40, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.beginPath();
  ctx.ellipse(0, 18, w * 0.52, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body: one tapered shape, wider at the haunches.
  const paint = ctx.createLinearGradient(0, -h, 0, 0);
  paint.addColorStop(0, car.trim);
  paint.addColorStop(0.18, car.body);
  paint.addColorStop(1, "#080a10");
  ctx.fillStyle = paint;
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 10);
  ctx.lineTo(-w * 0.46, -h * 0.34);
  ctx.quadraticCurveTo(-w * 0.4, -h * 0.62, -w * 0.22, -h * 0.72);
  ctx.lineTo(w * 0.22, -h * 0.72);
  ctx.quadraticCurveTo(w * 0.4, -h * 0.62, w * 0.46, -h * 0.34);
  ctx.lineTo(w * 0.5, 10);
  ctx.closePath();
  ctx.fill();

  // Glass.
  const glass = ctx.createLinearGradient(0, -h * 0.7, 0, -h * 0.3);
  glass.addColorStop(0, "rgba(150,200,235,0.75)");
  glass.addColorStop(1, "rgba(18,26,40,0.9)");
  ctx.fillStyle = glass;
  roundRect(ctx, -w * 0.28, -h * 0.68, w * 0.56, h * 0.3, 10);
  ctx.fill();

  // Tail lights: the accent, with the glow a modern cabinet would give it.
  ctx.fillStyle = car.trim;
  ctx.shadowColor = car.trim;
  ctx.shadowBlur = 26;
  roundRect(ctx, -w * 0.42, -h * 0.22, w * 0.3, 10, 5);
  ctx.fill();
  roundRect(ctx, w * 0.12, -h * 0.22, w * 0.3, 10, 5);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Wheels.
  ctx.fillStyle = "#05070c";
  ctx.fillRect(-w * 0.52, -6, 16, 26);
  ctx.fillRect(w * 0.52 - 16, -6, 16, 26);
  ctx.restore();
}
