"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { pushEscape } from "../escStack";
import LicencesPanel from "../LicencesPanel";
import { LOOKS, PRESETS, QUALITIES, TARGET_FPS } from "../../lib/openworld/settings";
import { GAMES, cm360, edpi, formatCm, formatSens, gameById } from "../../packages/avante-engine/src/sensitivity.js";
import { WORLD_PRESETS, ZONE_IDS, ZONE_LABELS } from "../../packages/avante-engine/src/procgen.js";
import { PAINTS, TUNES, applyMods } from "../../packages/avante-engine/src/vehicles.js";
import { GARAGE, garageById, garageClasses } from "../../lib/openworld/garage";
import { CONTRACTS, activeContract, heatLabel } from "../../packages/avante-engine/src/contracts.js";
import { trialClock } from "../../packages/avante-engine/src/gates.js";

/** The car the bay would hand back, so the garage can state real numbers. */
function tunedOf(status) {
  const spec = garageById(status?.save?.vehicle || "coupe") || GARAGE[0];
  return applyMods(spec, {
    paint: status?.save?.paint,
    underglow: status?.save?.underglow,
    tune: status?.save?.tune,
  });
}

const PRESET_SENS = ["valorant", "cs2", "roblox", "pubg"];

/* The hour's look. Each id is one of the palette's phases in the room's LIGHT
   table, and `auto` is the district's own clock — the default, so nothing here
   claims an hour the sky does not have unless the visitor asks for it. */
const TIME_OF_DAY = [
  { id: "auto", label: "Auto · the district's clock" },
  { id: "DAWN", label: "Dawn" },
  { id: "DAY", label: "Day" },
  { id: "DUSK", label: "Dusk" },
  { id: "NIGHT", label: "Night" },
];

/* ---------------------------------------------------------------------------
   The pause menu, and the settings window inside it.

   Pausing has to do two jobs at once: stop the world, and get out of the way of
   the world's keys. The world listens on `window`; while this menu is open the
   world is told not to move, and Escape is claimed through `escStack` so the
   menu's own Escape is the one that closes it — settings first, then the pause
   menu, then (through the button, not a grabbed key) back to the desk.

   Everything in here writes through `onChange`, which the world persists with
   the zod schema in `lib/openworld/settings.js`. No setting is a local-only
   illusion.
   --------------------------------------------------------------------------- */

const TABS = [
  { id: "graphics", label: "Graphics & Low-Poly" },
  { id: "world", label: "World & Contracts" },
  { id: "controls", label: "Camera & Controls" },
  { id: "audio", label: "Audio & Radio" },
  { id: "engine", label: "Avante Engine" },
];

const TRAVEL = [
  { id: "penthouse", label: "Penthouse", note: "the desk and the rig" },
  { id: "boulevard", label: "Coastal boulevard", note: "the wet asphalt" },
  { id: "block", label: "Neon city block", note: "under the towers" },
  { id: "ramp", label: "Stunt ramp", note: "the north end" },
];

/* The districts are not room corners: each one is a different `zoneAt` ring of
   the generated city, and travelling there puts the visitor in the car on the
   first open road of that zone. The id carries the prefix so one `onTravel` can
   tell a room spot from a district without a second callback. */
const DISTRICT_NOTES = {
  downtown: "towers and the strip",
  beach: "the bayshore run",
  port: "docks and containers",
  keys: "the causeways",
  hills: "the switchbacks",
};
const DISTRICTS = ZONE_IDS.map((id) => ({ id, label: ZONE_LABELS[id], note: DISTRICT_NOTES[id] || "a drive out" }));

function Row({ label, hint, children }) {
  return (
    <label className="ow-row">
      <span className="ow-row-text">
        <b>{label}</b>
        {hint && <em>{hint}</em>}
      </span>
      {children}
    </label>
  );
}

function Switch({ label, hint, checked, onChange }) {
  return (
    <Row label={label} hint={hint}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className="ow-switch"
        onClick={() => onChange(!checked)}
      >
        {checked ? "On" : "Off"}
      </button>
    </Row>
  );
}

export default function PauseMenu({
  open,
  settings,
  status,
  onChange,
  onReset,
  onRestartTrial,
  onResume,
  onTravel,
  onLeave,
  onPhoto,
  onSave,
  onResetSave,
  onSpawn,
  prefabs,
  initialSheet = null,
}) {
  const shell = useRef(null);
  const returnTo = useRef(null);
  const [tab, setTab] = useState("graphics");
  const [settingsOpen, setSettingsOpen] = useState(false);
  // "licences" and "credits" are sheets over the frozen scene, not tabs: Esc
  // walks back sheet -> menu -> play, in that order.
  const [sheet, setSheet] = useState(initialSheet);
  const [spawnId, setSpawnId] = useState("pedestrian");

  const close = useCallback(() => {
    if (sheet) setSheet(null);
    else if (settingsOpen) setSettingsOpen(false);
    else onResume();
  }, [sheet, settingsOpen, onResume]);

  useEffect(() => {
    if (!open) return undefined;
    return pushEscape(close);
  }, [open, close]);

  // Focus in, focus back out: the pause menu is a place you return from, so it
  // must put the visitor where they were rather than at the top of the page.
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    returnTo.current = previous instanceof HTMLElement ? previous : null;
    const frame = requestAnimationFrame(() => {
      const first = shell.current?.querySelector("button, [href], input, select");
      first?.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(frame);
      const target = returnTo.current;
      returnTo.current = null;
      if (target && target.isConnected) target.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (!settingsOpen) return undefined;
    const frame = requestAnimationFrame(() => {
      shell.current?.querySelector(".ow-tab[aria-selected='true']")?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [settingsOpen]);

  // A tablist inside a modal is a small focus trap: Tab and Shift+Tab walk the
  // tabs, and Tab from the last control returns to the first. Escape is not
  // part of this — the escape stack owns it.
  const onKeyDown = (event) => {
    if (event.key !== "Tab") return;
    const nodes = [...(shell.current?.querySelectorAll("button, [href], input, select, [tabindex]:not([tabindex='-1'])") || [])]
      .filter((node) => !node.hasAttribute("disabled") && node.offsetParent !== null);
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    }
  };

  // Above the early return: a hook may not live behind a condition.
  const preset = useMemo(() => (
    Object.entries(PRESETS).find(([, value]) =>
      Object.entries(value).every(([key, item]) => settings[key] === item))?.[0] || null
  ), [settings]);

  if (!open) return null;
  const trialRun = status.save?.trials?.[status.save?.seed] || null;

  const time = status.time || "--:--";
  const stars = Math.max(0, Math.min(5, Math.round((status.hype || 0) / 20)));

  return (
    <div className="ow-pause" role="presentation" onKeyDown={onKeyDown}>
      <div className="ow-pause-box" ref={shell} role="dialog" aria-modal="true" aria-labelledby="ow-pause-title">
        <header className="ow-pause-head">
          <p className="ow-kicker">AVANTE OPEN WORLD</p>
          <h2 id="ow-pause-title">Paused</h2>
          <p className="ow-pause-sub">
            {status.district} · {status.phase} {time} · <span aria-hidden="true">{"★".repeat(stars)}{"☆".repeat(5 - stars)}</span> {Math.round(status.hype || 0)}%
          </p>
        </header>

        {sheet === "licences" ? (
          <div className="ow-pause-body ow-pause-sheet">
            <button type="button" className="ow-btn ow-back" onClick={() => setSheet(null)}>
              <span aria-hidden="true">‹</span> Back
            </button>
            <LicencesPanel onClose={() => setSheet(null)} onBack={() => setSheet(null)} autoFocus />
          </div>
        ) : sheet === "credits" ? (
          <div className="ow-pause-body ow-pause-sheet">
            <button type="button" className="ow-btn ow-back" onClick={() => setSheet(null)}>
              <span aria-hidden="true">‹</span> Back
            </button>
            <section className="ow-pause-panel" aria-label="Credits">
              <h3>Credits</h3>
              <p className="ow-note">
                Built by shycodelix. Every asset and library is free and open source; the licences sheet
                lists each one with its source. The district, the room and this menu are original work.
              </p>
              <button type="button" className="ow-btn" onClick={() => setSheet("licences")}>
                Open the licences sheet <span aria-hidden="true">›</span>
              </button>
            </section>
          </div>
        ) : !settingsOpen ? (
          <div className="ow-pause-body">
            <div className="ow-pause-actions">
              <button type="button" className="ow-primary" onClick={onResume}>Resume</button>
              <button type="button" className="ow-btn" onClick={() => setSettingsOpen(true)}>
                Settings <span aria-hidden="true">›</span>
              </button>
              <button type="button" className="ow-btn" onClick={() => setSheet("licences")}>
                Licences <span aria-hidden="true">›</span>
              </button>
              <button type="button" className="ow-btn" onClick={() => setSheet("credits")}>
                Credits <span aria-hidden="true">›</span>
              </button>
              <button type="button" className="ow-btn" onClick={onPhoto}>Photo mode</button>
              <button type="button" className="ow-btn ow-quiet" onClick={onLeave}>Back to the desk</button>
            </div>

            <section className="ow-pause-panel" aria-labelledby="ow-travel">
              <h3 id="ow-travel">Fast travel</h3>
              <ul className="ow-travel">
                {TRAVEL.map((place) => (
                  <li key={place.id}>
                    <button type="button" onClick={() => onTravel(place.id)}>
                      <b>{place.label}</b>
                      <em>{place.note}</em>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="ow-pause-panel" aria-labelledby="ow-districts">
              <h3 id="ow-districts">Districts</h3>
              <ul className="ow-travel">
                {DISTRICTS.map((place) => (
                  <li key={place.id}>
                    <button type="button" onClick={() => onTravel(`district:${place.id}`)}>
                      <b>{place.label}</b>
                      <em>{place.note} · puts you in the car</em>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="ow-pause-panel" aria-labelledby="ow-status">
              <h3 id="ow-status">World status</h3>
              <dl className="ow-status">
                <div><dt>District</dt><dd>{status.district}</dd></div>
                <div><dt>Street</dt><dd>{status.street}</dd></div>
                <div><dt>Vehicle</dt><dd>{status.vehicle}</dd></div>
                <div><dt>Top speed</dt><dd>{status.topSpeed} km/h</dd></div>
                <div><dt>Drift score</dt><dd>{status.drift}</dd></div>
                <div><dt>Activity</dt><dd>{status.mission}</dd></div>
                <div><dt>Weather</dt><dd>{settings.rain ? "Rain" : "Clear"}</dd></div>
                <div><dt>Look</dt><dd>{settings.look === "psx" ? "PSX low-poly" : "Modern"}</dd></div>
                <div><dt>Engine</dt><dd>{status.backend} · {status.tier}</dd></div>
                <div><dt>Frame</dt><dd>{status.fps} fps · {status.frameMs || "—"} ms</dd></div>
                <div><dt>Cash</dt><dd>${(status.cash || 0).toLocaleString("en-US")}</dd></div>
                <div><dt>Rep</dt><dd>{status.rep}</dd></div>
                <div><dt>Heat</dt><dd>{heatLabel(status.heat)}</dd></div>
                <div><dt>Seed</dt><dd>{status.seed}</dd></div>
              </dl>
            </section>
          </div>
        ) : (
          <div className="ow-window" role="group" aria-label="Settings window">
            <div className="ow-window-bar">
              <span className="ow-window-dot" aria-hidden="true" />
              <p>SETTINGS.EXE</p>
              <button type="button" className="ow-window-close" onClick={() => setSettingsOpen(false)} aria-label="Close settings">
                ✕
              </button>
            </div>

            <div className="ow-tabs" role="tablist" aria-label="Settings sections">
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`ow-tab-${item.id}`}
                  aria-selected={tab === item.id}
                  aria-controls={`ow-panel-${item.id}`}
                  tabIndex={tab === item.id ? 0 : -1}
                  className="ow-tab"
                  onClick={() => setTab(item.id)}
                  onKeyDown={(event) => {
                    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                    event.preventDefault();
                    const at = TABS.findIndex((entry) => entry.id === tab);
                    const next = TABS[(at + (event.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
                    setTab(next.id);
                    requestAnimationFrame(() => shell.current?.querySelector(`#ow-tab-${next.id}`)?.focus());
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div
              className="ow-panel"
              role="tabpanel"
              id={`ow-panel-${tab}`}
              aria-labelledby={`ow-tab-${tab}`}
              tabIndex={0}
            >
              {tab === "graphics" && (
                <>
                  <Row label="Look" hint="Modern is the GTA-6-inspired pipeline; PSX is the low-poly one the district opened with.">
                    <select value={settings.look} onChange={(event) => onChange({ look: event.target.value })}>
                      {LOOKS.map((id) => (
                        <option key={id} value={id}>{id === "psx" ? "PSX low-poly" : "Modern"}</option>
                      ))}
                    </select>
                  </Row>
                  <Row label="Preset" hint="One click, then tune it.">
                    <select
                      value={preset || "custom"}
                      onChange={(event) => {
                        if (event.target.value === "custom") return;
                        onChange(PRESETS[event.target.value]);
                      }}
                    >
                      <option value="custom">Custom</option>
                      <option value="modern">Modern (golden hour)</option>
                      <option value="lowpoly">PSX low-poly</option>
                      <option value="performance">Performance</option>
                    </select>
                  </Row>
                  <Row label="Quality tier" hint="Ultra draws shadows and bloom; potato drops the haze.">
                    <select value={settings.quality} onChange={(event) => onChange({ quality: event.target.value })}>
                      {QUALITIES.map((id) => <option key={id} value={id}>{id}</option>)}
                    </select>
                  </Row>
                  <Switch label="Wet reflections" hint="Neon smearing on the asphalt." checked={settings.reflections} onChange={(value) => onChange({ reflections: value })} />
                  <Switch label="Horizon fog" hint="Depth, at the cost of one gradient." checked={settings.fog} onChange={(value) => onChange({ fog: value })} />
                  <Switch label="Bloom" hint="Lightspill from headlights and signs." checked={settings.bloom} onChange={(value) => onChange({ bloom: value })} />
                  <Switch label="Rain" hint="Wet weather: a darker sky and rain on the lens." checked={settings.rain} onChange={(value) => onChange({ rain: value })} />
                  <Row label="Time of day" hint="Auto follows GMT+8. A preset pins the light — golden hour for a look, midnight for the neon.">
                    <select value={settings.timeOfDay} onChange={(event) => onChange({ timeOfDay: event.target.value })}>
                      {TIME_OF_DAY.map((entry) => (
                        <option key={entry.id} value={entry.id}>{entry.label}</option>
                      ))}
                    </select>
                  </Row>
                  <Row label="Frame cap" hint="The world steps at this rate; the picture upscales between steps.">
                    <input
                      type="range" min="12" max="60" step="4"
                      value={settings.frameCap}
                      onChange={(event) => onChange({ frameCap: Number(event.target.value) })}
                    />
                  </Row>
                </>
              )}

              {tab === "world" && (
                <>
                  <Row label="World seed" hint="Every seed is the same city every time: the skyline, the palms and the contracts are a pure function of it.">
                    <select
                      value={WORLD_PRESETS[status.save?.seed] ? status.save.seed : "custom"}
                      onChange={(event) => {
                        if (event.target.value === "custom") return;
                        onSave?.({ seed: event.target.value });
                      }}
                    >
                      {Object.values(WORLD_PRESETS).map((worldPreset) => (
                        <option key={worldPreset.id} value={worldPreset.id}>{worldPreset.label}</option>
                      ))}
                      <option value="custom">Custom seed…</option>
                    </select>
                  </Row>
                  <Row label="Custom seed" hint="Any word or number becomes a stable district.">
                    <input
                      type="text"
                      value={status.save?.seed || ""}
                      spellCheck="false"
                      autoComplete="off"
                      onChange={(event) => onSave?.({ seed: event.target.value })}
                    />
                  </Row>
                  <dl className="ow-status ow-status-inline">
                    <div><dt>Seed</dt><dd>{status.seed}</dd></div>
                    <div><dt>Chunks</dt><dd>{status.world?.chunks} · {status.world?.blocks} blocks</dd></div>
                    <div><dt>Foliage</dt><dd>{status.world?.palms} palms</dd></div>
                    <div><dt>Life</dt><dd>{status.world?.traffic} cars · {status.world?.peds} peds</dd></div>
                    {/* The DataModel's own numbers: what the streamed ring is
                        holding right now, rather than what the seed could hold. */}
                    {status.population ? (
                      <div>
                        <dt>Streamed ring</dt>
                        <dd>
                          {status.population.layers?.find((layer) => layer.kind === "crowd")?.count || 0} people ·
                          {" "}
                          {status.population.layers?.find((layer) => layer.kind === "trafficField")?.count || 0} vehicles ·
                          {" "}
                          {status.population.layers?.find((layer) => layer.kind === "streetProps")?.count || 0} props ·
                          {" "}
                          {status.population.sectors} sectors
                          {status.population.reused ? ` · ${status.population.reused} clones reused` : ""}
                        </dd>
                      </div>
                    ) : null}
                    {/* The manifest's slot count: a row that reads 0 on the
                        WebGL backend means the capsules fell back, which is a
                        downgrade a review should see, not a silent one. */}
                    {status.models != null ? (
                      <div><dt>Models</dt><dd>{status.models} drawn</dd></div>
                    ) : null}
                    <div><dt>Zones</dt><dd>{status.world?.zones?.length} active</dd></div>
                  </dl>

                  <Row label="Garage" hint="The district's five, plus the Asakura 6 reference class: handling recompiled from spec sheets, not ported.">
                    <select
                      value={status.save?.vehicle || "coupe"}
                      onChange={(event) => {
                        const vehicle = event.target.value;
                        const owned = [...new Set([...(status.save?.owned || []), vehicle])];
                        onSave?.({ vehicle, owned });
                      }}
                    >
                      {garageClasses().map((group) => (
                        <optgroup key={group.id} label={group.label}>
                          {group.cars.map((vehicle) => (
                            <option key={vehicle.id} value={vehicle.id}>{vehicle.label}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </Row>
                  {/* The reference class is only honest if the menu says where
                      the numbers came from, on the car that is selected. */}
                  {garageById(status.save?.vehicle)?.reference ? (
                    <p className="ow-note">{garageById(status.save.vehicle).blurb}</p>
                  ) : null}
                  <Row label="Paint" hint="A respray is free at the bay; the bay is where you lose a chase too.">
                    <select
                      value={status.save?.paint || "factory"}
                      onChange={(event) => onSave?.({ paint: event.target.value === "factory" ? null : event.target.value })}
                    >
                      <option value="factory">Factory</option>
                      {PAINTS.map((paint) => (
                        <option key={paint} value={paint}>{paint}</option>
                      ))}
                    </select>
                  </Row>
                  <Row label="Tune" hint="Grip trades drift for cornering; drift trades both for the slide.">
                    <select value={status.save?.tune || "street"} onChange={(event) => onSave?.({ tune: event.target.value })}>
                      {Object.values(TUNES).map((tune) => (
                        <option key={tune.id} value={tune.id}>{tune.label}</option>
                      ))}
                    </select>
                  </Row>

                  <h3 className="ow-subhead">Heat</h3>
                  <p className="ow-note">
                    <span aria-hidden="true">{heatLabel(status.heat)}</span> {Math.round((status.heat || 0) * 10) / 10} stars · speed, drift and air raise it; a slow minute or a mod bay clears it.
                  </p>

                  <h3 className="ow-subhead">Street contracts</h3>
                  <ul className="ow-contracts" role="list" aria-label="Street contracts">
                    {[...CONTRACTS].sort((a, b) => {
                      const done = status.save?.contracts?.done || [];
                      return Number(done.includes(a.id)) - Number(done.includes(b.id));
                    }).map((contract) => {
                      const active = activeContract(status.save?.contracts || { index: 0, progress: 0, done: [] }).id === contract.id;
                      const done = (status.save?.contracts?.done || []).includes(contract.id);
                      const progress = active ? Math.round(status.contractProgress || 0) : done ? contract.target : 0;
                      return (
                        <li key={contract.id} aria-current={active ? "step" : undefined} data-done={done ? "true" : undefined}>
                          <b>{contract.label}</b>
                          <i className="ow-contract-state">{done ? "cleared" : active ? "active" : "locked"}</i>
                          <span>{progress}/{contract.target} {contract.unit} · ${contract.reward} · +{contract.rep} rep</span>
                          <em>{contract.blurb}</em>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="ow-note" aria-live="polite">
                    {activeContract(status.save?.contracts || { index: 0, progress: 0, done: [] }).label}:{" "}
                    {Math.round(status.contractProgress || 0)}/
                    {activeContract(status.save?.contracts || { index: 0, progress: 0, done: [] }).target}{" "}
                    {activeContract(status.save?.contracts || { index: 0, progress: 0, done: [] }).unit}
                  </p>

                  <dl className="ow-status ow-status-inline">
                    <div><dt>Cash</dt><dd>${(status.cash || 0).toLocaleString("en-US")}</dd></div>
                    <div><dt>Rep</dt><dd>{status.rep}</dd></div>
                    <div><dt>Contracts cleared</dt><dd>{status.save?.contracts?.done?.length || 0}/{CONTRACTS.length}</dd></div>
                    <div><dt>Garage</dt><dd>{(status.save?.owned || []).length} · {tunedOf(status).label}</dd></div>
                    <div>
                      <dt>Tuned</dt>
                      <dd>
                        {tunedOf(status).top} km/h · grip {tunedOf(status).grip} · drift {tunedOf(status).drift}
                      </dd>
                    </div>
                  </dl>
                  <h3 className="ow-subhead">Time trial</h3>
                  <p className="ow-note">
                    {trialRun?.best
                      ? `Best on ${status.save?.seed}: ${trialClock(trialRun.best)}${trialRun.runs ? ` · ${trialRun.runs} run${trialRun.runs === 1 ? "" : "s"}` : ""}.`
                      : `No finished run on ${status.save?.seed} yet — the boulevard hoops are amber until you clear them.`}
                  </p>
                  {trialRun?.times?.length ? (
                    <ol className="ow-trials" aria-label="Recent times on this seed">
                      {trialRun.times.map((split, index) => (
                        <li key={`${split}-${index}`}>{trialClock(split)}</li>
                      ))}
                    </ol>
                  ) : null}
                  <p className="ow-note">A run survives a reload: the hoops you cleared and the clock you were holding are saved per seed.</p>
                  <button type="button" className="ow-btn" onClick={onRestartTrial}>Restart the time trial</button>

                  <button type="button" className="ow-btn ow-reset" onClick={onResetSave}>Reset the save</button>
                  <p className="ow-note">The save holds cash, rep, heat, the seed, the garage, the contracts and one time-trial record per seed. Settings are separate and reset from the Engine tab.</p>
                </>
              )}

              {tab === "controls" && (
                <>
                  <Row label="Camera" hint="Chase, hood or bumper. [V] cycles it in the car.">
                    <select value={settings.camera} onChange={(event) => onChange({ camera: Number(event.target.value) })}>
                      <option value={0}>Chase</option>
                      <option value={1}>Hood</option>
                      <option value={2}>Bumper</option>
                    </select>
                  </Row>
                  <Row label="Field of view" hint={`${settings.fov}° — wide sees more of the street and bends its edges; narrow is the console strafe.`}>
                    <input
                      type="range" min="55" max="105" step="1"
                      value={settings.fov}
                      onChange={(event) => onChange({ fov: Number(event.target.value) })}
                    />
                  </Row>
                  <Row label="Look sensitivity" hint={`${settings.sensitivity.toFixed(1)}× on top of the mouse profile below.`}>
                    <input
                      type="range" min="0.2" max="3" step="0.1"
                      value={settings.sensitivity}
                      onChange={(event) => onChange({ sensitivity: Number(event.target.value) })}
                    />
                  </Row>
                  <Row label="Mouse DPI" hint="The DPI your mouse driver reports. A turn is measured with it.">
                    <input
                      type="number" min="100" max="32000" step="50"
                      value={settings.dpi}
                      onChange={(event) => onChange({ dpi: Math.round(Number(event.target.value) || settings.dpi) })}
                    />
                  </Row>
                  <Row label="Sensitivity profile" hint="Which game's units the number below is written in.">
                    <select value={settings.sensGame} onChange={(event) => onChange({ sensGame: event.target.value })}>
                      {GAMES.map((game) => (
                        <option key={game.id} value={game.id}>{game.tag} {game.name}</option>
                      ))}
                    </select>
                  </Row>
                  <Row
                    label="In-game sensitivity"
                    hint={`${formatCm(cm360(settings.sensGame, settings.sensValue, settings.dpi))} cm/360° · ${formatSens(edpi(settings.sensValue, settings.dpi))} eDPI · ${formatSens(settings.sensValue)} in ${gameById(settings.sensGame)?.tag || ""}`}
                  >
                    <input
                      type="number" min="0.0001" step="0.001"
                      value={settings.sensValue}
                      onChange={(event) => onChange({ sensValue: Number(event.target.value) || settings.sensValue })}
                    />
                  </Row>
                  <div className="ow-chips" role="group" aria-label="Calibrated sensitivity presets at 1600 DPI">
                    {PRESET_SENS.map((id) => {
                      const game = gameById(id);
                      if (!game?.preset) return null;
                      return (
                        <button
                          key={id}
                          type="button"
                          className="ow-chip"
                          aria-pressed={settings.sensGame === id && Math.abs(settings.sensValue - game.preset.sens) < 1e-4}
                          onClick={() => onChange({ sensGame: id, sensValue: game.preset.sens, dpi: game.preset.dpi })}
                        >
                          {game.tag} {formatSens(game.preset.sens)}
                        </button>
                      );
                    })}
                  </div>
                  <Switch label="Head bob & sway" hint="Off is steadier, and the world still moves." checked={settings.motion} onChange={(value) => onChange({ motion: value })} />
                  <Switch label="Force touch controls" hint="Show the sticks and action buttons on a desktop." checked={settings.touch} onChange={(value) => onChange({ touch: value })} />
                </>
              )}

              {tab === "audio" && (
                <>
                  <Switch label="Sound" hint="Steps, doors, the engine and the radio." checked={settings.sound} onChange={(value) => onChange({ sound: value })} />
                  <Row label="Volume" hint={`${Math.round(settings.volume * 100)}%`}>
                    <input
                      type="range" min="0" max="1" step="0.05"
                      value={settings.volume}
                      onChange={(event) => onChange({ volume: Number(event.target.value) })}
                    />
                  </Row>
                  <Row label="Station" hint="[R] cycles without opening this menu.">
                    <select value={settings.station} onChange={(event) => onChange({ station: Number(event.target.value) })}>
                      {status.stations.map((name, index) => <option key={name} value={index}>{name}</option>)}
                    </select>
                  </Row>
                </>
              )}

              {tab === "engine" && (
                <>
                  <Switch label="Automatic quality" hint="The governor may drop a tier when a draw overruns its budget. It never climbs back on its own." checked={settings.autoQuality} onChange={(value) => onChange({ autoQuality: value })} />
                  <Switch label="Auto-detect & adaptive scaling" hint="Profiles this device on load, then moves the render scale one rung at a time to hold the target." checked={settings.autoScale} onChange={(value) => onChange({ autoScale: value })} />
                  <Row label="Target FPS" hint="Auto follows the display's measured refresh — 60 on a laptop, 144 or 240 where the panel allows it.">
                    <select value={settings.targetFps} onChange={(event) => onChange({ targetFps: event.target.value })}>
                      {TARGET_FPS.map((id) => (
                        <option key={id} value={id}>{id === "auto" ? "Auto · native" : id === "uncapped" ? "Uncapped" : `${id} FPS`}</option>
                      ))}
                    </select>
                  </Row>
                  <dl className="ow-status ow-status-inline">
                    <div><dt>Device</dt><dd>{status.device}</dd></div>
                    <div><dt>Display</dt><dd>{status.refresh} Hz</dd></div>
                    <div><dt>Render scale</dt><dd>{status.scale}× · {status.frameMs} ms P95</dd></div>
                    <div><dt>Renderer</dt><dd>{status.renderer}</dd></div>
                    <div><dt>Backend</dt><dd>{status.backend}</dd></div>
                    <div><dt>Artifact</dt><dd>{status.artifact}</dd></div>
                    <div><dt>Tier</dt><dd>{status.tier}</dd></div>
                    <div><dt>Frame</dt><dd>{status.fps} fps · cap {settings.frameCap}</dd></div>
                  </dl>
                  {/* The sandbox drawer: the DataModel's own prefab registry,
                      spawnable at the visitor's feet. Everything here goes
                      through the engine — this is a door, not a second sim. */}
                  {onSpawn && prefabs?.length ? (
                    <>
                      <h3 className="ow-subhead">Sandbox</h3>
                      <Row label="Spawn a prefab" hint="From the engine's validated registry, at your feet, in this sector.">
                        <select value={spawnId} onChange={(event) => setSpawnId(event.target.value)}>
                          {["character", "vehicle", "prop"].map((kind) => (
                            <optgroup key={kind} label={kind}>
                              {prefabs.filter((prefab) => prefab.kind === kind).map((prefab) => (
                                <option key={prefab.id} value={prefab.id}>{prefab.label}</option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                      </Row>
                      <button type="button" className="ow-btn" onClick={() => onSpawn(spawnId)}>
                        Spawn {spawnId}
                      </button>
                      <p className="ow-note">{prefabs.length} prefabs registered · a spawn is a real entity the streamer can unload.</p>
                    </>
                  ) : null}
                  <Switch label="HUD" hint="District callout, radar and the interaction pill." checked={settings.hud} onChange={(value) => onChange({ hud: value })} />
                  <Row label="HUD detail" hint="Clean is the console HUD: radar, district and the pill. Full adds heat, activity, radio and protagonist cards.">
                    <select value={settings.hudDetail} onChange={(event) => onChange({ hudDetail: event.target.value })}>
                      <option value="clean">Clean</option>
                      <option value="full">Full</option>
                    </select>
                  </Row>
                  <Switch label="Key hints" hint="Off is the default: the keys live in this menu, not over the picture." checked={settings.hints} onChange={(value) => onChange({ hints: value })} />
                  <Switch label="Radar" checked={settings.radar} onChange={(value) => onChange({ radar: value })} />
                  <button type="button" className="ow-btn ow-reset" onClick={onReset}>Reset all settings</button>
                  <p className="ow-note">Settings persist in this browser only. Reset forgets them; scores and found props are untouched.</p>
                </>
              )}
            </div>

            <p className="ow-window-foot">
              <span><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> move</span>
              <span><kbd>esc</kbd> back</span>
              <span>{preset ? `preset: ${preset}` : "custom"}</span>
            </p>
          </div>
        )}

        <p className="ow-pause-foot">
          <kbd>P</kbd> or <kbd>esc</kbd> pauses · <kbd>F</kbd> swaps protagonist · <kbd>Q</kbd> tool wheel · <kbd>V</kbd> camera
        </p>
      </div>
    </div>
  );
}
