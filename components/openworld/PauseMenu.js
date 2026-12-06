"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { pushEscape } from "../escStack";
import { LOOKS, PRESETS, QUALITIES, TARGET_FPS } from "../../lib/openworld/settings";
import { GAMES, cm360, edpi, formatCm, formatSens, gameById } from "../../packages/avante-engine/src/sensitivity.js";

const PRESET_SENS = ["valorant", "cs2", "roblox", "pubg"];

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
  onResume,
  onTravel,
  onLeave,
  onPhoto,
}) {
  const shell = useRef(null);
  const returnTo = useRef(null);
  const [tab, setTab] = useState("graphics");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const close = useCallback(() => {
    if (settingsOpen) setSettingsOpen(false);
    else onResume();
  }, [settingsOpen, onResume]);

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

        {!settingsOpen ? (
          <div className="ow-pause-body">
            <div className="ow-pause-actions">
              <button type="button" className="ow-primary" onClick={onResume}>Resume</button>
              <button type="button" className="ow-btn" onClick={() => setSettingsOpen(true)}>
                Settings <span aria-hidden="true">›</span>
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
                <div><dt>Frame</dt><dd>{status.fps} fps</dd></div>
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
                  <Row label="Frame cap" hint="The world steps at this rate; the picture upscales between steps.">
                    <input
                      type="range" min="12" max="60" step="4"
                      value={settings.frameCap}
                      onChange={(event) => onChange({ frameCap: Number(event.target.value) })}
                    />
                  </Row>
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
                  <Switch label="HUD" hint="District callout, meter and prompts." checked={settings.hud} onChange={(value) => onChange({ hud: value })} />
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
