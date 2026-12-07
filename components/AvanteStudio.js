"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createAvante, tierOptions } from "../lib/avante/facade";

/* ---------------------------------------------------------------------------
   AVANTE_STUDIO.EXE — the inspector.

   A cartridge is a scene, and a scene is something a person can read. This
   window opens the engine the games run on, lists what is in it, lets a
   transform be edited while the simulation is live, and writes the whole thing
   back out as `.avante.json`. Import is the reverse: a file in, entities
   spawned, the same engine the games use.

   Nothing here is a mock: the numbers are the module's own counters.
   --------------------------------------------------------------------------- */

const EMPTY = { format: "avante.cartridge", version: 1, targets: [], boxes: [], counters: {}, roots: [] };

export default function AvanteStudio({ open }) {
  const engine = useRef(null);
  const [scene, setScene] = useState(EMPTY);
  const [tier, setTier] = useState("high");
  const [selected, setSelected] = useState(null);
  const [telemetry, setTelemetry] = useState({ backend: "", ticks: 0, heapKb: 0, wasmKb: 0, tier: "high" });
  const [note, setNote] = useState("Booting the engine…");
  const [cartridgeText, setCartridgeText] = useState("");

  const refresh = useCallback(() => {
    const active = engine.current;
    if (!active) return;
    const next = active.cartridge();
    setScene(next);
    setTelemetry(active.telemetry());
    setCartridgeText(JSON.stringify(next, null, 2).slice(0, 4000));
  }, []);

  useEffect(() => {
    let alive = true;
    void createAvante({ tier, seed: 0x570d10 }).then((active) => {
      if (!alive) return;
      engine.current = active;
      active.setDriving(false);
      // A studio needs something to inspect: three targets and a wall.
      active.spawnBox({ x: -8, y: 0, z: -12 }, { x: 8, y: 3.2, z: -11.4 });
      active.spawnTarget(-2.4, 1.5, -6, 0.42);
      active.spawnTarget(0.6, 1.9, -8.5, 0.5);
      active.spawnTarget(3.1, 1.2, -5.2, 0.38);
      setNote(`Engine ready on the ${active.backend === "wasm" ? "WebAssembly" : "JavaScript"} backend.`);
      refresh();
    });
    return () => {
      alive = false;
      // The studio is the surface most likely to be opened and closed while a
      // scene is live, so it hands the world back every time.
      engine.current?.dispose();
      engine.current = null;
    };
  }, [tier, refresh]);

  useEffect(() => {
    const clock = setInterval(refresh, 700);
    return () => clearInterval(clock);
  }, [refresh]);

  const move = (axis, value) => {
    const active = engine.current;
    if (!active || !selected) return;
    const target = scene.targets.find((entry) => entry.entity === selected);
    if (!target) return;
    const next = [...target.p];
    next[axis] = Number(value);
    if (typeof active.moveTarget === "function") active.moveTarget(selected, ...next);
    else {
      // A backend without the move call re-spawns at the new transform rather
      // than pretending: the list shows a new entity, which is the truth.
      active.spawnTarget(...next, target.r);
    }
    refresh();
  };

  const exportCartridge = () => {
    const json = JSON.stringify(scene, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "district.avante.json";
    link.click();
    URL.revokeObjectURL(url);
    setNote("Cartridge written: district.avante.json");
  };

  const importCartridge = async (file) => {
    const active = engine.current;
    if (!active || !file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || parsed.format !== "avante.cartridge") throw new Error("That file is not an Avante cartridge.");
      let targets = 0;
      let boxes = 0;
      for (const target of parsed.targets || []) {
        if (!Array.isArray(target.p) || target.p.length !== 3) continue;
        active.spawnTarget(Number(target.p[0]) || 0, Number(target.p[1]) || 1, Number(target.p[2]) || -6, Number(target.r) || 0.4);
        targets += 1;
      }
      for (const box of parsed.boxes || []) {
        if (!Array.isArray(box.min) || !Array.isArray(box.max)) continue;
        active.spawnBox(
          { x: box.min[0], y: box.min[1], z: box.min[2] },
          { x: box.max[0], y: box.max[1], z: box.max[2] },
        );
        boxes += 1;
      }
      setNote(`Imported ${targets} target${targets === 1 ? "" : "s"} and ${boxes} collider${boxes === 1 ? "" : "s"}.`);
      refresh();
    } catch (error) {
      setNote(error instanceof Error ? error.message : "That file could not be read.");
    }
  };

  const selectedTarget = scene.targets.find((entry) => entry.entity === selected) || null;

  return (
    <div className="px-game studio">
      <div className="ava-head">
        <span className="ava-led" aria-hidden="true" />
        <b>AVANTE_STUDIO.EXE</b>
        <span className="ava-sub">
          {telemetry.backend === "wasm"
            ? telemetry.bindings ? "wasm-bindgen backend" : "raw wasm backend"
            : telemetry.backend === "js" ? "js fallback backend" : "booting"}
          {telemetry.backend ? ` · ${telemetry.ticks.toLocaleString()} ticks` : ""}
        </span>
      </div>

      <div className="ava-stats">
        <span><small>entities</small><b>{scene.targets.length + scene.boxes.length}</b></span>
        <span><small>targets</small><b>{scene.targets.filter((target) => target.alive).length}</b></span>
        <span><small>colliders</small><b>{scene.boxes.length}</b></span>
        <span><small>heap</small><b>{telemetry.heapKb ? `${telemetry.heapKb} kB` : "—"}</b></span>
        <span><small>module</small><b>{telemetry.wasmKb ? `${telemetry.wasmKb} kB` : "js"}</b></span>
        <span><small>tier</small><b>{telemetry.tier}</b></span>
      </div>

      <div className="studio-body">
        <div className="studio-scene">
          <p className="studio-label">Scene · Workspace</p>
          <ul className="studio-list">
            {scene.targets.map((target) => (
              <li key={`t${target.entity}`}>
                <button
                  type="button"
                  className={selected === target.entity ? "on" : ""}
                  aria-current={selected === target.entity ? "true" : undefined}
                  onClick={() => setSelected(target.entity)}
                >
                  <b>Sphere_{String(target.entity).padStart(3, "0")}</b>
                  <span>{target.p.map((value) => value.toFixed(1)).join(", ")}</span>
                  <em>{target.alive ? "alive" : "spent"}</em>
                </button>
              </li>
            ))}
            {scene.boxes.map((box) => (
              <li key={`b${box.entity}`}>
                <span className="studio-box">
                  <b>Box_{String(box.entity).padStart(3, "0")}</b>
                  <span>{box.min.map((value) => value.toFixed(1)).join(", ")}</span>
                  <em>static</em>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="studio-inspect">
          <p className="studio-label">Inspector</p>
          {selectedTarget ? (
            <>
              <p className="studio-id">Sphere_{String(selectedTarget.entity).padStart(3, "0")}</p>
              {/* Three sliders labelled X, Y and Z say nothing to a screen
                  reader on their own: the entity they belong to is only in the
                  heading above them, and a keyboard user tabbing straight here
                  never passes it. */}
              {["x", "y", "z"].map((axis, index) => (
                <label key={axis} className="studio-field">
                  <span>{axis.toUpperCase()}</span>
                  <input
                    type="range"
                    min={index === 1 ? 0.2 : -12}
                    max={index === 1 ? 4 : 12}
                    step="0.1"
                    value={selectedTarget.p[index]}
                    aria-label={`${axis.toUpperCase()} of Sphere_${String(selectedTarget.entity).padStart(3, "0")}`}
                    onChange={(event) => move(index, event.target.value)}
                  />
                  <b>{selectedTarget.p[index].toFixed(1)}</b>
                </label>
              ))}
              <p className="studio-meta">radius {selectedTarget.r.toFixed(2)} m · {selectedTarget.alive ? "live in the world" : "spent"}</p>
            </>
          ) : (
            <p className="studio-meta">Pick an entity on the left. Its transform is editable while the world runs.</p>
          )}
          <div className="ava-modes">
            <button
              type="button"
              className="px-chip"
              onClick={() => {
                engine.current?.respawn();
                refresh();
              }}
            >
              Respawn a target
            </button>
            <button type="button" className="px-chip" onClick={exportCartridge}>Export .avante.json</button>
            <label className="px-chip studio-import">
              Import
              <input
                type="file"
                accept="application/json,.json"
                onChange={(event) => {
                  void importCartridge(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
          </div>
          <label className="studio-field">
            <span>Tier</span>
            <select value={tier} onChange={(event) => setTier(event.target.value)}>
              {tierOptions().map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="ava-modes">
        <button type="button" className="px-btn primary" onClick={() => open?.("arena")}>Open AVANTE_ARENA</button>
        <button type="button" className="px-btn" onClick={() => open?.("clash")}>Open LANE_CLASH</button>
        <button type="button" className="px-btn" onClick={() => open?.("wmmtd")}>Open WMMTD_XYZ</button>
      </div>

      <details className="studio-json">
        <summary>Cartridge source <span aria-hidden="true">+</span></summary>
        <pre>{cartridgeText || "{}"}</pre>
      </details>

      <p className="px-help">
        The inspector reads the same cartridge the games run on: entities, colliders and counters. Editing a
        transform moves it in the live world; exporting writes the file a creator can keep or hand to someone else.
      </p>
      <p className="sr-only" role="status" aria-live="polite">{note}</p>
    </div>
  );
}
