"use client";
/* ---------------------------------------------------------------------------
   R-124 — the sandbox street under Room 07.

   One 2D canvas draws the world graph, the player, the crowd, cars, police,
   weather and day/night; a phone overlay carries the map, contacts, wallet,
   radio and jobs; a pause map lists every node. All rules live in
   lib/sandbox/world.js and are tested there. No reduced-motion branch, no
   downscale: the backing store uses the native device pixel ratio up to 2.
   --------------------------------------------------------------------------- */

import { useEffect, useRef, useState } from "react";
import styles from "./SandboxWorld.module.css";
import {
  WORLD_NODES, WORLD_EDGES, PHONE_APPS, RADIO_STATIONS, CONTACTS, MISSION, SIDE_GIG,
  FEATURE_LIST, OUT_OF_SCOPE, newState, loadState, saveState, movePlayer, toggleVehicle,
  interact, raiseWanted, clearWanted, talkTo, cycleRadio, toggleRadio, togglePhone, openPhoneApp,
  togglePause, takePhoto, policeUnits, npcSchedule, dayPhase, weatherAt, clockLabel, mapRows,
  phoneSummary, advanceClock, nodeById, enterNode, distanceTo, clamp,
} from "../../lib/sandbox/world";

function outcomeText(action) {
  if (action === "mission-start") return "Mission started · go to Meridian Plaza";
  if (action === "mission-done") return "Mission complete · $250 paid";
  if (action === "side-done") return "Side gig complete · $25 paid";
  return "";
}

export default function SandboxWorld({ onBackToRoom }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const keysRef = useRef(new Set());
  const touchRef = useRef({ up: false, down: false, left: false, right: false });
  const actionsRef = useRef({});
  const audioRef = useRef(null);
  const audioTimer = useRef(null);
  const perfRef = useRef({ fps: 0, ms: 0, frames: 0, width: 0, height: 0, dpr: 1 });
  const [snap, setSnap] = useState(() => newState());
  const [toast, setToast] = useState("");
  const [photo, setPhoto] = useState(null);

  const publish = () => {
    const state = stateRef.current;
    if (!state) return;
    setSnap(JSON.parse(JSON.stringify(state)));
  };

  const stopRadio = () => {
    if (audioTimer.current) clearInterval(audioTimer.current);
    audioTimer.current = null;
  };

  const playRadio = (station) => {
    if (typeof window === "undefined") return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioRef.current) audioRef.current = new AC();
      const ac = audioRef.current;
      if (ac.state === "suspended") ac.resume();
      stopRadio();
      let step = 0;
      const beat = () => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = "triangle";
        osc.frequency.value = station.notes[step % station.notes.length];
        gain.gain.setValueAtTime(0.0001, ac.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.08, ac.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.36);
        osc.connect(gain).connect(ac.destination);
        osc.start();
        osc.stop(ac.currentTime + 0.4);
        step += 1;
      };
      beat();
      audioTimer.current = setInterval(beat, 430);
    } catch {
      // A browser that refuses audio still runs the station text.
    }
  };

  const commit = (saveNow = true) => {
    const state = stateRef.current;
    if (!state) return;
    advanceClock(state, 0);
    if (saveNow) saveState(state, window.localStorage);
    publish();
  };

  const showToast = (text) => {
    if (!text) return;
    setToast(text);
    setTimeout(() => setToast((current) => (current === text ? "" : current)), 2600);
  };

  const doInteract = () => {
    const state = stateRef.current;
    if (!state) return;
    const { action } = interact(state);
    saveState(state, window.localStorage);
    publish();
    if (outcomeText(action)) showToast(outcomeText(action));
  };

  const doPhone = () => {
    if (!stateRef.current) return;
    togglePhone(stateRef.current);
    commit();
  };

  const doMap = () => {
    if (!stateRef.current) return;
    if (stateRef.current.phone.open) stateRef.current.phone.open = false;
    else togglePause(stateRef.current);
    commit();
  };

  const doVehicle = () => {
    if (!stateRef.current) return;
    toggleVehicle(stateRef.current);
    commit();
  };

  const doRadio = () => {
    const state = stateRef.current;
    if (!state) return;
    cycleRadio(state);
    playRadio(RADIO_STATIONS[state.radio.station]);
    commit();
  };

  const doRadioPower = () => {
    const state = stateRef.current;
    if (!state) return;
    toggleRadio(state);
    if (state.radio.playing) playRadio(RADIO_STATIONS[state.radio.station]);
    else { stopRadio(); if (audioRef.current) audioRef.current.suspend?.(); }
    commit();
  };

  const doPhoto = () => {
    const state = stateRef.current;
    if (!state || !canvasRef.current) return;
    const url = canvasRef.current.toDataURL("image/png");
    takePhoto(state);
    setPhoto(url);
    commit();
  };

  const doHeat = () => {
    if (!stateRef.current) return;
    raiseWanted(stateRef.current, 1);
    commit();
  };

  const doClearHeat = () => {
    if (!stateRef.current) return;
    clearWanted(stateRef.current);
    commit();
  };

  const doTalk = (contactId) => {
    if (!stateRef.current) return;
    talkTo(stateRef.current, contactId);
    openPhoneApp(stateRef.current, "contacts");
    commit();
  };

  const doTravel = (to) => {
    const state = stateRef.current;
    if (!state) return;
    const ok = enterNode(state, to, state.node);
    if (ok !== state || state.node === to) commit();
  };

  const doAction = (action) => {
    if (action === "interact") doInteract();
    else if (action === "phone") doPhone();
    else if (action === "map") doMap();
    else if (action === "vehicle") doVehicle();
    else if (action === "radio") doRadio();
    else if (action === "radioPower") doRadioPower();
    else if (action === "photo") doPhoto();
    else if (action === "heat") doHeat();
    else if (action === "clearHeat") doClearHeat();
    else if (action === "room") {
      if (stateRef.current?.node === "streamer-room") onBackToRoom?.();
      else showToast("Return to Room 07 on Kanda Street first.");
    }
  };

  actionsRef.current = { doAction, doInteract, doPhone, doMap, doVehicle, doRadio, doPhoto, doTalk, doTravel };

  useEffect(() => {
    const local = window.localStorage;
    stateRef.current = loadState(local);
    saveState(stateRef.current, local);
    stateRef.current.weather = weatherAt(stateRef.current.timeMinutes);
    publish();

    const canvas = canvasRef.current;
    const el = rootRef.current;
    if (!canvas || !el) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    let w = 1, h = 1, dpr = 1;
    const fit = () => {
      const box = el.getBoundingClientRect();
      w = Math.max(1, box.width);
      h = Math.max(1, box.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      perfRef.current.width = Math.round(w);
      perfRef.current.height = Math.round(h);
      perfRef.current.dpr = dpr;
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    fit();

    const onKey = (event, down) => {
      const tag = event.target?.tagName;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(tag) || event.target?.isContentEditable) return;
      const key = event.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "w", "a", "s", "d"].includes(key)) {
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
        if (down) keysRef.current.add(key);
        else keysRef.current.delete(key);
        return;
      }
      if (!down) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (key === "e") { event.preventDefault(); actionsRef.current.doInteract(); }
      else if (key === "p") { event.preventDefault(); actionsRef.current.doPhone(); }
      else if (key === "m" || key === "escape") { event.preventDefault(); actionsRef.current.doMap(); }
      else if (key === "v") { event.preventDefault(); actionsRef.current.doAction("vehicle"); }
      else if (key === "r") { event.preventDefault(); actionsRef.current.doAction("radio"); }
      else if (key === "c") { event.preventDefault(); actionsRef.current.doAction("photo"); }
      else if (key === "g") { event.preventDefault(); actionsRef.current.doAction("heat"); }
      else if (key === "h") { event.preventDefault(); actionsRef.current.doAction("clearHeat"); }
    };
    const kd = (event) => onKey(event, true);
    const ku = (event) => onKey(event, false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);

    let hidden = false;
    const onVis = () => {
      hidden = document.hidden;
      perfRef.current.last = performance.now();
    };
    document.addEventListener("visibilitychange", onVis);

    let raf = 0;
    let last = performance.now();
    let frames = 0;
    let sampleStart = last;
    let drawFrames = 0;
    let saveAt = last;
    let cam = { x: stateRef.current.x, z: stateRef.current.z };
    const perf = perfRef.current;
    perf.last = last;

    const drawFrame = (now) => {
      raf = requestAnimationFrame(drawFrame);
      if (hidden || !stateRef.current) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const state = stateRef.current;
      const keys = keysRef.current;
      const touch = touchRef.current;
      let dx = (keys.has("d") || keys.has("arrowright") || touch.right ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") || touch.left ? 1 : 0);
      let dz = (keys.has("s") || keys.has("arrowdown") || touch.down ? 1 : 0) - (keys.has("w") || keys.has("arrowup") || touch.up ? 1 : 0);
      if (!state.paused && !state.phone.open && (dx || dz)) {
        const len = Math.hypot(dx, dz) || 1;
        dx /= len; dz /= len;
        movePlayer(state, dx, dz, dt);
        advanceClock(state, dt);
        if (now - saveAt > 700) { saveState(state, local); saveAt = now; }
      } else if (!state.paused) {
        advanceClock(state, dt * 0.15);
      }

      const node = nodeById(state.node) || WORLD_NODES[0];
      cam.x += (state.x - cam.x) * Math.min(1, dt * 7);
      cam.z += (state.z - cam.z) * Math.min(1, dt * 7);

      const scale = Math.min(w / Math.max(11, node.w * 0.78), h / Math.max(9, node.h * 0.78));
      const sx = (x) => w / 2 + (x - cam.x) * scale;
      const sy = (z) => h / 2 + (z - cam.z) * scale;

      const phase = dayPhase(state.timeMinutes);
      const sky = phase === "night" ? "#071015" : phase === "dawn" ? "#1c2535" : phase === "dusk" ? "#291d25" : "#16222f";
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      const kind = node.kind;
      const ground = kind === "plaza" ? "#27313b" : kind === "market" ? "#263238" : kind === "room" ? "#2c241f" : "#1e2933";
      ctx.fillStyle = ground;
      ctx.fillRect(sx(-node.w / 2), sy(-node.h / 2), node.w * scale, node.h * scale);

      // Road lanes and a block grid: a readable district without external art.
      ctx.save();
      ctx.translate(sx(0), sy(0));
      ctx.strokeStyle = "rgba(242,234,214,.14)";
      ctx.lineWidth = Math.max(1, scale * 0.04);
      if (kind !== "room") {
        ctx.setLineDash([scale * 0.5, scale * 0.45]);
        ctx.beginPath();
        ctx.moveTo(-node.w / 2 * scale, 0);
        ctx.lineTo(node.w / 2 * scale, 0);
        ctx.moveTo(0, -node.h / 2 * scale);
        ctx.lineTo(0, node.h / 2 * scale);
        ctx.stroke();
        ctx.setLineDash([]);
        const blocks = [
          [-1, -1, 0.62, 0.52], [0.38, -1, 0.56, 0.5], [-1, 0.38, 0.58, 0.6], [0.4, 0.42, 0.56, 0.52],
        ];
        for (const [bx, bz, bw, bh] of blocks) {
          const x = bx * (node.w / 2) * scale;
          const y = bz * (node.h / 2) * scale;
          const bwPx = bw * (node.w / 2) * scale;
          const bhPx = bh * (node.h / 2) * scale;
          ctx.fillStyle = kind === "street" ? "#0e1720" : "#17232d";
          ctx.fillRect(x, y, bwPx, bhPx);
          ctx.strokeStyle = "rgba(254,60,1,.28)";
          ctx.lineWidth = Math.max(1, scale * 0.03);
          ctx.strokeRect(x + 1, y + 1, bwPx - 2, bhPx - 2);
          for (let i = 0; i < 3; i += 1) {
            ctx.fillStyle = i === 1 && phase === "night" ? "rgba(255,219,171,.34)" : "rgba(242,234,214,.12)";
            ctx.fillRect(x + bwPx * 0.16, y + bhPx * (0.18 + i * 0.24), bwPx * 0.2, bhPx * 0.1);
          }
        }
      } else {
        // Inside Room 07: desk, shelf, sign and the exit strip.
        ctx.fillStyle = "#4b3729";
        ctx.fillRect(-1.4 * scale, -2.2 * scale, 2.8 * scale, 1.1 * scale);
        ctx.fillStyle = "#70472f";
        ctx.fillRect(-1.2 * scale, -1.5 * scale, 2.4 * scale, 0.5 * scale);
        ctx.fillStyle = "#ffcf6e";
        ctx.fillRect(-0.35 * scale, -3.0 * scale, 0.7 * scale, 0.2 * scale);
      }
      ctx.restore();

      // exits: a ring and a label on every door to another node
      for (const exit of node.exits) {
        const ex = sx(exit.x), ez = sy(exit.z);
        ctx.strokeStyle = "rgba(254,60,1,.9)";
        ctx.lineWidth = Math.max(2, scale * 0.09);
        ctx.beginPath();
        ctx.arc(ex, ez, Math.max(9, scale * 0.55), 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(15,17,16,.82)";
        ctx.fillRect(ex - Math.max(58, scale * 2.9), ez - Math.max(24, scale * 1.05), Math.max(116, scale * 5.8), Math.max(18, scale * 0.72));
        ctx.fillStyle = "#f2ead6";
        ctx.font = `${Math.max(10, Math.min(13, scale * 0.44))}px ui-monospace, monospace`;
        ctx.textAlign = "center";
        ctx.fillText(exit.label, ex, ez - Math.max(12, scale * 0.65));
      }

      // mission and side markers
      const marker = (at, label, color) => {
        const mx = sx(at.x), mz = sy(at.z);
        const pulse = 1 + Math.sin(now / 260) * 0.15;
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(mx, mz, Math.max(12, scale * 0.8) * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(15,17,16,.86)";
        ctx.fillRect(mx - 76, mz - 42, 152, 22);
        ctx.fillStyle = color;
        ctx.font = "11px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillText(label, mx, mz - 27);
      };
      if (state.mission.status === "available" && state.node === MISSION.start.node) marker(MISSION.start, "E · Night Drop", "#FE3C01");
      if (state.mission.status === "active" && state.node === MISSION.end.node) marker(MISSION.end, "E · Deliver parcel", "#7cf0c0");
      if (state.side.status === "available" && state.node === SIDE_GIG.node) marker(SIDE_GIG.at, `E · ${SIDE_GIG.title}`, "#ffcf6e");

      // NPC crowd with the district schedule
      for (const npc of npcSchedule(state.node, state.timeMinutes, drawFrames)) {
        const x = sx(npc.x), z = sy(npc.z);
        ctx.fillStyle = npc.tone;
        ctx.beginPath();
        ctx.arc(x, z, Math.max(4, scale * 0.24), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(15,17,16,.75)";
        ctx.fillRect(x - Math.max(9, scale * 0.5), z + Math.max(5, scale * 0.3), Math.max(18, scale), 3);
      }

      // parked coupe when not driving
      if (kind !== "room" && !state.vehicle) {
        const cx = sx(4.4), cz = sy(2.2);
        ctx.save();
        ctx.translate(cx, cz);
        ctx.fillStyle = "#bfc7cc";
        ctx.fillRect(-scale * 0.7, -scale * 0.36, scale * 1.4, scale * 0.72);
        ctx.fillStyle = "#0b1117";
        ctx.fillRect(-scale * 0.35, -scale * 0.25, scale * 0.7, scale * 0.5);
        ctx.fillStyle = "#f2ead6";
        ctx.font = "10px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillText("V · coupe", 0, scale * 0.72);
        ctx.restore();
      }

      // police response
      for (const unit of policeUnits(state.wanted)) {
        const px = sx(unit.x), pz = sy(unit.z);
        ctx.fillStyle = state.wanted > 0 ? "#3b82f6" : "#ddd";
        ctx.fillRect(px - scale * 0.55, pz - scale * 0.28, scale * 1.1, scale * 0.56);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(px - scale * 0.12, pz - scale * 0.42, scale * 0.24, scale * 0.16);
      }

      // player and vehicle
      const px = sx(state.x), pz = sy(state.z);
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(state.yaw);
      if (state.vehicle) {
        ctx.fillStyle = "#FE3C01";
        ctx.fillRect(-scale * 0.72, -scale * 0.38, scale * 1.44, scale * 0.76);
        ctx.fillStyle = "#0b1117";
        ctx.fillRect(-scale * 0.32, -scale * 0.24, scale * 0.64, scale * 0.48);
      } else {
        ctx.fillStyle = "#f2ead6";
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(6, scale * 0.28), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FE3C01";
        ctx.beginPath();
        ctx.moveTo(0, -Math.max(8, scale * 0.42));
        ctx.lineTo(Math.max(5, scale * 0.2), Math.max(5, scale * 0.25));
        ctx.lineTo(-Math.max(5, scale * 0.2), Math.max(5, scale * 0.25));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // weather and day/night tint
      if (phase === "night") { ctx.fillStyle = "rgba(5,10,20,.34)"; ctx.fillRect(0, 0, w, h); }
      else if (phase === "dusk" || phase === "dawn") { ctx.fillStyle = "rgba(70,40,30,.16)"; ctx.fillRect(0, 0, w, h); }
      if (state.weather === "rain") {
        ctx.strokeStyle = "rgba(190,220,255,.35)";
        ctx.lineWidth = 1;
        for (let i = 0; i < 70; i += 1) {
          const rx = (i * 97 + now * 0.18) % (w + 40) - 20;
          const ry = (i * 53 + now * 0.55) % (h + 40) - 20;
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 15); ctx.stroke();
        }
      } else if (state.weather === "fog") {
        ctx.fillStyle = "rgba(200,210,220,.12)"; ctx.fillRect(0, 0, w, h);
      }

      // frame telemetry, native ratio and real frame counts
      frames += 1;
      drawFrames = (drawFrames + 1) % 44;
      const span = now - sampleStart;
      if (span >= 800) {
        perf.fps = Math.round((frames * 1000) / span);
        perf.ms = +(span / frames).toFixed(1);
        perf.frames = frames;
        perf.width = Math.round(w);
        perf.height = Math.round(h);
        perf.dpr = dpr;
        perf.node = state.node;
        window.__sandboxPerf = { ...perf };
        sampleStart = now;
        frames = 0;
        if (window.__sandbox) window.__sandbox.perf = { ...perf };
      }
      if (now - (perf.published || 0) > 250) {
        perf.published = now;
        if (stateRef.current) {
          stateRef.current.uiFps = perf.fps;
          publish();
        }
      }
    };
    raf = requestAnimationFrame(drawFrame);

    window.__sandbox = {
      get state() { return stateRef.current ? JSON.parse(JSON.stringify(stateRef.current)) : null; },
      get perf() { return { ...perfRef.current }; },
      actions: actionsRef.current,
      enterNode: (to) => actionsRef.current.doTravel(to),
      interact: () => actionsRef.current.doInteract(),
      commit: () => commit(),
    };
    window.__sandboxState = () => stateRef.current;
    window.__sandboxReady = true;

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      document.removeEventListener("visibilitychange", onVis);
      stopRadio();
      try { audioRef.current?.close?.(); } catch {}
      if (window.__sandboxState) delete window.__sandboxState;
      if (window.__sandboxReady) delete window.__sandboxReady;
      if (window.__sandbox) delete window.__sandbox;
      if (window.__sandboxPerf) delete window.__sandboxPerf;
    };
  }, []);

  const node = nodeById(snap.node) || WORLD_NODES[0];
  const phase = dayPhase(snap.timeMinutes);
  const map = mapRows(snap);
  const summary = phoneSummary(snap);
  const contacts = CONTACTS.filter((c) => snap.contacts.includes(c.id));
  const perf = snap.uiFps ?? 0;

  const moveDown = (dir) => (event) => {
    event.preventDefault();
    touchRef.current[dir] = true;
  };
  const moveUp = (dir) => (event) => {
    event.preventDefault();
    touchRef.current[dir] = false;
  };

  return (
    <div ref={rootRef} className={styles.world} data-sandbox="world" data-node={snap.node} data-mission={snap.mission.status} data-money={snap.money}>
      <canvas ref={canvasRef} className={styles.canvas} role="img" aria-label={`Sandbox world: ${node.name}, ${node.district}`} />

      <header className={styles.hud}>
        <div className={styles.hudLeft}>
          <p className={styles.kicker}>{node.district} · {phase} · {snap.weather}</p>
          <h1 className={styles.title}>{node.name}</h1>
          <p className={styles.line}>{clockLabel(snap.timeMinutes)} · ${snap.money} · {snap.wanted ? `${"★".repeat(snap.wanted)}${"☆".repeat(5 - snap.wanted)}` : "no heat"} · {perf} fps</p>
        </div>
        <div className={styles.hudRight}>
          <span className={styles.pill} data-hud="radio">{RADIO_STATIONS[snap.radio.station].frequency} {RADIO_STATIONS[snap.radio.station].name}</span>
          <span className={styles.pill} data-hud="mission">{snap.mission.status === "available" ? "Mission: Night Drop" : snap.mission.status === "active" ? "Mission: deliver to Meridian Plaza" : "Mission complete · $250"}</span>
        </div>
      </header>

      {toast ? <p className={styles.toast} role="status">{toast}</p> : null}
      {snap.dialogue && !snap.phone.open ? <p className={styles.dialogue} data-dialogue>{snap.dialogue}</p> : null}

      <nav className={styles.actions} aria-label="Sandbox controls">
        <button type="button" className={styles.action} data-action="interact" onClick={() => doAction("interact")}>Use <kbd>E</kbd></button>
        <button type="button" className={styles.action} data-action="phone" onClick={() => doAction("phone")}>Phone <kbd>P</kbd></button>
        <button type="button" className={styles.action} data-action="map" onClick={() => doAction("map")}>Map <kbd>M</kbd></button>
        <button type="button" className={styles.action} data-action="vehicle" onClick={() => doAction("vehicle")}>Car <kbd>V</kbd></button>
        <button type="button" className={styles.action} data-action="radio" onClick={() => doAction("radio")}>Radio <kbd>R</kbd></button>
        <button type="button" className={styles.action} data-action="photo" onClick={() => doAction("photo")}>Photo <kbd>C</kbd></button>
        {snap.node === "streamer-room" ? <button type="button" className={styles.action} data-action="room" onClick={() => doAction("room")}>Room 07</button> : null}
      </nav>

      <div className={styles.pad} aria-label="Walk controls">
        <button type="button" className={styles.padBtn} aria-label="Walk up" onPointerDown={moveDown("up")} onPointerUp={moveUp("up")} onPointerLeave={moveUp("up")} onPointerCancel={moveUp("up")}>↑</button>
        <button type="button" className={styles.padBtn} aria-label="Walk left" onPointerDown={moveDown("left")} onPointerUp={moveUp("left")} onPointerLeave={moveUp("left")} onPointerCancel={moveUp("left")}>←</button>
        <button type="button" className={styles.padBtn} aria-label="Walk down" onPointerDown={moveDown("down")} onPointerUp={moveUp("down")} onPointerLeave={moveUp("down")} onPointerCancel={moveUp("down")}>↓</button>
        <button type="button" className={styles.padBtn} aria-label="Walk right" onPointerDown={moveDown("right")} onPointerUp={moveUp("right")} onPointerLeave={moveUp("right")} onPointerCancel={moveUp("right")}>→</button>
      </div>

      <p className={styles.hint}>WASD / arrows walk · E use · P phone · M map · V car · R radio · C photo · G heat · H cool down</p>

      {snap.phone.open ? (
        <section className={styles.phone} data-sandbox="phone" role="dialog" aria-label="Phone">
          <header className={styles.phoneTop}>
            <div>
              <p className={styles.phoneKicker}>KANDA PHONE · {summary.time}</p>
              <h2 className={styles.phoneTitle}>{PHONE_APPS.find((a) => a.id === snap.phone.app)?.label}</h2>
            </div>
            <button type="button" className={styles.close} onClick={() => doAction("phone")} aria-label="Close phone">Close</button>
          </header>
          <nav className={styles.apps} aria-label="Phone apps">
            {PHONE_APPS.map((app) => (
              <button key={app.id} type="button" className={styles.appBtn} data-phone-app={app.id} aria-pressed={snap.phone.app === app.id} onClick={() => { openPhoneApp(stateRef.current, app.id); commit(); }}>
                {app.label}
              </button>
            ))}
          </nav>

          {snap.phone.app === "map" ? (
            <div className={styles.panel} data-panel="map">
              <svg viewBox="0 0 220 140" className={styles.mapSvg} role="img" aria-label="World graph map">
                {WORLD_EDGES.map((edge) => {
                  const a = map.find((n) => n.id === edge.from);
                  const b = map.find((n) => n.id === edge.to);
                  const pos = { "streamer-room": [45, 38], "kanda-street": [82, 38], "meridian-plaza": [120, 62], "dock-market": [120, 112], "radio-row": [171, 76] };
                  if (!a || !b) return null;
                  return <line key={`${edge.from}-${edge.to}`} x1={pos[edge.from][0]} y1={pos[edge.from][1]} x2={pos[edge.to][0]} y2={pos[edge.to][1]} stroke="rgba(242,234,214,.32)" strokeWidth="2" />;
                })}
                {Object.entries({ "streamer-room": [45, 38], "kanda-street": [82, 38], "meridian-plaza": [120, 62], "dock-market": [120, 112], "radio-row": [171, 76] }).map(([id, [x, y]]) => {
                  const row = map.find((n) => n.id === id);
                  return (
                    <g key={id}>
                      <circle cx={x} cy={y} r={row?.current ? 10 : 7} fill={row?.current ? "#FE3C01" : row?.visited ? "#f2ead6" : "#3b4652"} stroke="#0f1110" strokeWidth="2" />
                      <text x={x} y={y - 13} textAnchor="middle" fill="#f2ead6" fontSize="8" fontFamily="ui-monospace, monospace">{nodeById(id).name.split(" · ")[0].split(" ")[0]}</text>
                    </g>
                  );
                })}
              </svg>
              <ul className={styles.list}>
                {map.map((row) => <li key={row.id} data-map-node={row.id} data-current={row.current ? "true" : "false"}>{row.name} · {row.district}{row.current ? " · you are here" : ""}</li>)}
              </ul>
            </div>
          ) : null}

          {snap.phone.app === "contacts" ? (
            <div className={styles.panel} data-panel="contacts">
              <ul className={styles.list}>
                {CONTACTS.map((contact) => (
                  <li key={contact.id}>
                    <button type="button" className={styles.rowBtn} data-contact={contact.id} onClick={() => doTalk(contact.id)}>
                      <strong>{contact.name}</strong> <span>{contact.role}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {snap.dialogue ? <p className={styles.dialogueBox}>{snap.dialogue}</p> : null}
            </div>
          ) : null}

          {snap.phone.app === "wallet" ? (
            <div className={styles.panel} data-panel="wallet">
              <p className={styles.big}>${summary.money}</p>
              <p className={styles.line}>Inventory: {summary.inventory.length ? summary.inventory.join(", ") : "empty"}</p>
              <p className={styles.line}>Photos: {summary.photos} · Wanted: {snap.wanted} / 5</p>
              <p className={styles.line}>Completed: {snap.completedMissions.length ? snap.completedMissions.join(", ") : "none yet"}</p>
            </div>
          ) : null}

          {snap.phone.app === "radio" ? (
            <div className={styles.panel} data-panel="radio">
              {RADIO_STATIONS.map((station, index) => (
                <button key={station.id} type="button" className={styles.rowBtn} data-station={station.id} onClick={() => { stateRef.current.radio.station = index; stateRef.current.radio.playing = true; playRadio(station); commit(); }}>
                  <strong>{station.frequency} {station.name}</strong> <span>{station.genre}{snap.radio.station === index && snap.radio.playing ? " · on air" : ""}</span>
                </button>
              ))}
              <button type="button" className={styles.rowBtn} onClick={doRadioPower}>{snap.radio.playing ? "Turn radio off" : "Turn radio on"}</button>
            </div>
          ) : null}

          {snap.phone.app === "jobs" ? (
            <div className={styles.panel} data-panel="jobs">
              <p className={styles.line}><strong>Mission</strong> · {MISSION.title}: {snap.mission.status}. Reward ${MISSION.reward}, item {MISSION.item}. Trigger: Kanda Street marker; drop: Meridian Plaza marker.</p>
              <p className={styles.line}><strong>Side gig</strong> · {SIDE_GIG.title}: {snap.side.status}. Reward ${SIDE_GIG.reward}. Trigger: Radio Row marker.</p>
              <button type="button" className={styles.rowBtn} onClick={() => { openPhoneApp(stateRef.current, "map"); doPhone(); }}>Close phone and go</button>
            </div>
          ) : null}
        </section>
      ) : null}

      {snap.paused ? (
        <section className={styles.pause} data-sandbox="map" role="dialog" aria-label="Pause map">
          <header className={styles.phoneTop}>
            <div>
              <p className={styles.phoneKicker}>PAUSE MAP · {node.district}</p>
              <h2 className={styles.phoneTitle}>{node.name}</h2>
            </div>
            <button type="button" className={styles.close} onClick={() => doAction("map")}>Resume</button>
          </header>
          <div className={styles.pauseMap}>
            {map.map((row) => (
              <div key={row.id} className={styles.mapRow} data-pause-node={row.id} data-current={row.current ? "true" : "false"}>
                <strong>{row.name}</strong>
                <span>{row.district} · exits: {row.exits.join(", ")}</span>
              </div>
            ))}
          </div>
          <div className={styles.pauseTools}>
            <button type="button" className={styles.rowBtn} onClick={doHeat}>Raise heat <kbd>G</kbd></button>
            <button type="button" className={styles.rowBtn} onClick={doClearHeat}>Cool down <kbd>H</kbd></button>
          </div>
          <p className={styles.line}>Money ${snap.money} · Inventory {snap.inventory.length ? snap.inventory.join(", ") : "empty"} · Photos {snap.photos}</p>
        </section>
      ) : null}

      {photo ? (
        <section className={styles.photo} data-sandbox="photo" role="dialog" aria-label="Photo preview">
          <header className={styles.phoneTop}>
            <div>
              <p className={styles.phoneKicker}>PHOTO MODE · {snap.photos} saved</p>
              <h2 className={styles.phoneTitle}>{node.name}</h2>
            </div>
            <button type="button" className={styles.close} onClick={() => setPhoto(null)}>Close</button>
          </header>
          <img src={photo} alt={`Captured frame in ${node.name}`} className={styles.shot} />
        </section>
      ) : null}
    </div>
  );
}
