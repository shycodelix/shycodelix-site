"use client";
/* ---------------------------------------------------------------------------
   The phone: the district in the palm of the hand.

   This is the one surface in the open world that is *about* the world instead of
   in it — the map, the district names, and the way out to another one. It is
   drawn from the same `generateNear` the streamer reads, so the streets on the
   glass are the streets under the wheels; a map built from anything else would
   be a drawing of a city that is not there.

   Nothing here is a simulation: it opens, it draws, it closes, and it never
   takes the wheel.
   --------------------------------------------------------------------------- */

import { useEffect, useRef, useState } from "react";
import { pushEscape } from "../escStack";
import {
  CHUNK_SIZE,
  ZONE_IDS,
  ZONE_LABELS,
  ZONE_STYLE,
  generateAround,
  worldSeed,
} from "../../packages/avante-engine/src/procgen.js";
import { districtAt, districtSpawn } from "../../packages/avante-engine/src/city.js";

/** Chunks around the car the glass shows. Seven chunks is a district and its street. */
const RADIUS = 3;

/** The map is drawn at this size in CSS pixels, then scaled by the device pixel ratio. */
const GLASS = 224;

export default function Phone({ seed, x, z, dir = 0, onTravel, onClose }) {
  const canvas = useRef(null);
  // Escape is a ladder in this world; a phone that ignores it would be the one
  // surface a visitor could not back out of.
  useEffect(() => pushEscape(onClose), [onClose]);

  const here = districtAt(seed, x, z);
  const world = worldSeed(seed);
  const pins = ZONE_IDS.map((id) => {
    const spawn = districtSpawn(seed, id);
    return spawn ? { id, label: ZONE_LABELS[id], accent: ZONE_STYLE[id].accent, x: spawn.x, z: spawn.z } : null;
  }).filter(Boolean);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const ratio = window.devicePixelRatio || 1;
    element.width = GLASS * ratio;
    element.height = GLASS * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, GLASS, GLASS);
    // The ring is chunk-aligned, so its edge lands inside the glass wherever the
    // car sits in a chunk. Painting the glass first turns that edge into a soft
    // beyond-the-map tone instead of a ragged transparent band.
    context.fillStyle = "#05070c";
    context.fillRect(0, 0, GLASS, GLASS);

    const pinList = ZONE_IDS.map((id) => {
      const spawn = districtSpawn(seed, id);
      return spawn ? { id, accent: ZONE_STYLE[id].accent, x: spawn.x, z: spawn.z } : null;
    }).filter(Boolean);
    const centre = { cx: Math.round(x / CHUNK_SIZE), cz: Math.round(z / CHUNK_SIZE) };
    // The glass is a window centred on the car: the span is the whole ring, so
    // the map is the chunks the streamer would have rebuilt around it.
    const span = (RADIUS * 2 + 1) * CHUNK_SIZE;
    const scale = GLASS / span;
    const originX = x - span / 2;
    const originZ = z - span / 2;
    const toGlass = (wx, wz) => ({ x: (wx - originX) * scale, y: (wz - originZ) * scale });

    // Ground first: each chunk tinted by what it is, so the map reads as five
    // districts and not five hundred rectangles.
    const chunks = generateAround({ seed: world, cx: centre.cx, cz: centre.cz, radius: RADIUS });
    for (const chunk of chunks) {
      const at = toGlass(chunk.originX, chunk.originZ);
      context.fillStyle = ZONE_STYLE[chunk.zone].ground;
      context.fillRect(at.x, at.y, CHUNK_SIZE * scale, CHUNK_SIZE * scale);
      context.strokeStyle = "rgba(186,206,236,0.14)";
      context.lineWidth = 0.5;
      context.strokeRect(at.x + 0.25, at.y + 0.25, CHUNK_SIZE * scale - 0.5, CHUNK_SIZE * scale - 0.5);
    }

    // Then what is built on it.
    for (const chunk of chunks) {
      context.fillStyle = "rgba(6,9,16,0.82)";
      for (const block of chunk.blocks) {
        const at = toGlass(block.x, block.z);
        context.fillRect(at.x, at.y, block.w * scale, block.d * scale);
      }
      context.fillStyle = ZONE_STYLE[chunk.zone].accent;
      context.globalAlpha = 0.5;
      for (const palm of chunk.palms) {
        const at = toGlass(palm.x, palm.z);
        context.fillRect(at.x, at.y, Math.max(1, scale * 0.5), Math.max(1, scale * 0.5));
      }
      context.globalAlpha = 1;
    }

    // The district roads: the same cross the generator keeps clear, so the map
    // shows the lanes a car can use rather than only the buildings it cannot.
    context.strokeStyle = "rgba(232,238,248,0.16)";
    context.lineWidth = 1;
    for (const chunk of chunks) {
      const centreAt = toGlass(chunk.originX + CHUNK_SIZE / 2, chunk.originZ + CHUNK_SIZE / 2);
      context.beginPath();
      context.moveTo(centreAt.x, centreAt.y - (CHUNK_SIZE / 2) * scale);
      context.lineTo(centreAt.x, centreAt.y + (CHUNK_SIZE / 2) * scale);
      context.moveTo(centreAt.x - (CHUNK_SIZE / 2) * scale, centreAt.y);
      context.lineTo(centreAt.x + (CHUNK_SIZE / 2) * scale, centreAt.y);
      context.stroke();
    }

    // Pins: where a district starts, marked in that district's own colour.
    for (const pin of pinList) {
      const at = toGlass(pin.x, pin.z);
      context.beginPath();
      context.arc(at.x, at.y, 3.4, 0, Math.PI * 2);
      context.fillStyle = pin.accent;
      context.fill();
      context.strokeStyle = "rgba(4,6,10,0.9)";
      context.lineWidth = 1;
      context.stroke();
    }

    // The car, pointing where it points. A map without a heading is a poster.
    const car = toGlass(x, z);
    context.save();
    context.translate(car.x, car.y);
    context.rotate(dir);
    context.beginPath();
    context.moveTo(0, -5);
    context.lineTo(3.4, 4);
    context.lineTo(0, 2.2);
    context.lineTo(-3.4, 4);
    context.closePath();
    context.fillStyle = "#ffd76a";
    context.fill();
    context.strokeStyle = "#14120f";
    context.lineWidth = 1;
    context.stroke();
    context.restore();
  }, [seed, x, z, dir]);

  const current = ZONE_LABELS[here.zone] || "The city";
  // Three tabs, one panel at a time. A tab with nothing behind it says so
  // instead of inventing content.
  const TABS = [
    { id: "map", label: "Map" },
    { id: "missions", label: "Missions" },
    { id: "music", label: "Music" },
  ];
  const [tab, setTab] = useState(() => {
    if (typeof window === "undefined") return "map";
    const wanted = new URLSearchParams(window.location.search).get("tab");
    return TABS.some((entry) => entry.id === wanted) ? wanted : "map";
  });

  return (
    <div className="ow-phone" role="presentation">
      <div className="ow-phone-shell" role="dialog" aria-modal="true" aria-labelledby="ow-phone-title">
        <header className="ow-phone-head">
          <p className="ow-kicker">SHY-OS 27 · GPS</p>
          <h2 id="ow-phone-title">{current}</h2>
          <p className="ow-phone-sub">
            chunk {here.cx},{here.cz} · {Math.round(x)}, {Math.round(z)} · {pins.length} districts
          </p>
        </header>
        <div className="ow-phone-tabs" role="tablist" aria-label="Phone sections">
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              id={`ow-tab-${entry.id}`}
              aria-selected={tab === entry.id}
              aria-controls={`ow-panel-${entry.id}`}
              tabIndex={tab === entry.id ? 0 : -1}
              onClick={() => setTab(entry.id)}
            >
              {entry.label}
            </button>
          ))}
        </div>
        {tab === "map" && (
          <div className="ow-phone-glass" role="tabpanel" id="ow-panel-map" aria-labelledby="ow-tab-map">
            <canvas ref={canvas} className="ow-phone-map" aria-label={`Map of ${current} and the districts around it`} role="img" />
          </div>
        )}
        {tab === "map" && (
          <section className="ow-phone-panel" role="tabpanel" aria-labelledby="ow-phone-drive" id="ow-panel-map-travel">
            <h3 id="ow-phone-drive">Drive here</h3>
            <ul className="ow-travel">
              {pins.map((pin) => (
                <li key={pin.id}>
                  <button type="button" onClick={() => { onTravel(`district:${pin.id}`); onClose(); }}>
                    <b style={{ color: pin.accent }}>{pin.label}</b>
                    <em>{Math.round(pin.x)}, {Math.round(pin.z)}</em>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {tab === "missions" && (
          <section className="ow-phone-panel" role="tabpanel" id="ow-panel-missions" aria-labelledby="ow-tab-missions">
            <h3>Missions</h3>
            <p className="ow-phone-empty">No contract is running. The board fills when a district offers one — nothing here is invented to fill the space.</p>
          </section>
        )}
        {tab === "music" && (
          <section className="ow-phone-panel" role="tabpanel" id="ow-panel-music" aria-labelledby="ow-tab-music">
            <h3>Music</h3>
            <p className="ow-phone-empty">The radio belongs to the desk for now. This tab has no station list to show yet, and an empty list would be a lie.</p>
          </section>
        )}
        <p className="ow-phone-foot">
          <kbd>M</kbd> closes the phone · <kbd>Esc</kbd> too · the map is the city the streamer built
        </p>
        <button type="button" className="ow-phone-close" onClick={onClose} aria-label="Close the phone">✕</button>
      </div>
    </div>
  );
}
