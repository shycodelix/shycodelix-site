"use client";
import { useMemo, useState } from "react";
import {
  GAMES,
  PRESET_DPI,
  REFERENCE_CM360,
  cm360,
  convertSens,
  edpi,
  formatCm,
  formatSens,
  gameById,
  in360,
  matrix,
} from "../packages/avante-engine/src/sensitivity.js";
import { readSettings, writeSettings } from "../lib/openworld/settings";

/* ---------------------------------------------------------------------------
   TOOLS/ — SENS_CONVERTER.EXE

   A game does not store "how far your hand moves". It stores a number that is
   multiplied by a yaw, and two games with the same-looking numbers can be 3×
   apart. This panel works in cm/360° and only turns back into game units at the
   edge, which is the one way a conversion can be wrong in a way you can see.

   Everything is local: no account, no upload, no skit. "Apply to Avante" writes
   the same settings blob the open world reads, so the number you verified here
   is the number your mouse actually uses.
   --------------------------------------------------------------------------- */

const PRESET_IDS = ["valorant", "cs2", "roblox", "pubg"];

function Copy({ value, label }) {
  const [said, setSaid] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setSaid("copied");
    } catch {
      setSaid("select it instead");
    }
    setTimeout(() => setSaid(""), 1600);
  };
  return (
    <button type="button" className="px-btn" onClick={copy} aria-label={`Copy ${label}`}>
      {said || "Copy"}
    </button>
  );
}

export default function ToolSens({ onBack, say }) {
  const stored = useMemo(() => readSettings(), []);
  const [sourceId, setSourceId] = useState(stored.sensGame || "valorant");
  const [targetId, setTargetId] = useState("cs2");
  const [dpi, setDpi] = useState(stored.dpi || PRESET_DPI);
  const [targetDpi, setTargetDpi] = useState(stored.dpi || PRESET_DPI);
  const [sens, setSens] = useState(stored.sensValue || 0.382);
  const [note, setNote] = useState("");

  const source = gameById(sourceId) || GAMES[0];
  const target = gameById(targetId) || GAMES[1];
  const converted = convertSens(sourceId, targetId, { dpi, sens, targetDpi });
  const sourceCm = cm360(sourceId, sens, dpi);
  const sourceIn = in360(sourceId, sens, dpi);
  const sourceEdpi = edpi(sens, dpi);
  const rows = matrix(sourceId, { dpi, sens, targetDpi });

  function applyPreset(id) {
    const game = gameById(id);
    if (!game?.preset) return;
    setSourceId(id);
    setDpi(game.preset.dpi);
    setTargetDpi(game.preset.dpi);
    setSens(game.preset.sens);
    setNote(`${game.tag} preset loaded: ${game.preset.sens} at ${game.preset.dpi} DPI — ${formatCm(REFERENCE_CM360)} cm/360°.`);
  }

  function swap() {
    setSourceId(targetId);
    setTargetId(sourceId);
    setDpi(targetDpi);
    setTargetDpi(dpi);
    setSens(converted ?? sens);
  }

  function applyToAvante() {
    const next = writeSettings({
      ...readSettings(),
      dpi: Math.round(targetDpi),
      sensGame: targetId,
      sensValue: Number(converted ?? sens),
    });
    try {
      window.dispatchEvent(new CustomEvent("avante:sens", { detail: { game: next.sensGame, dpi: next.dpi, sens: next.sensValue } }));
    } catch {}
    setNote(`Applied to Avante: ${target.name} ${formatSens(next.sensValue)} at ${next.dpi} DPI. The open world's look uses it on the next frame.`);
    say?.(`Avante look set to ${target.name} ${formatSens(next.sensValue)}.`);
  }

  return (
    <div className="wb">
      <div className="wb-head">
        <button type="button" className="px-btn" onClick={onBack}>← Folders</button>
        <b>SENS_CONVERTER.EXE</b>
        <span>nothing leaves this tab</span>
      </div>

      <div className="wb-grid2">
        <div className="wb-form" style={{ display: "grid", gap: "0.4rem", padding: "0.5rem" }}>
          <label className="tool-label" htmlFor="sens-from">From</label>
          <select id="sens-from" className="tool-input" value={sourceId} onChange={(event) => setSourceId(event.target.value)}>
            {GAMES.map((game) => (
              <option key={game.id} value={game.id}>{game.tag} {game.name}</option>
            ))}
          </select>
          <label className="tool-label" htmlFor="sens-dpi">Your DPI</label>
          <input
            id="sens-dpi"
            className="tool-input"
            type="number"
            min="100"
            max="32000"
            step="50"
            value={dpi}
            onChange={(event) => setDpi(Number(event.target.value) || PRESET_DPI)}
          />
          <label className="tool-label" htmlFor="sens-value">In-game sensitivity</label>
          <input
            id="sens-value"
            className="tool-input"
            type="number"
            min="0.0001"
            step="0.001"
            value={sens}
            onChange={(event) => setSens(Number(event.target.value) || 0)}
          />
          <div className="wb-row">
            <b>{formatCm(sourceCm)} cm/360°</b>
            <span className="wb-note">{formatCm(sourceIn)} in · {formatSens(sourceEdpi)} eDPI</span>
            <Copy value={String(sens)} label="source sensitivity" />
          </div>
        </div>

        <div className="wb-form" style={{ display: "grid", gap: "0.4rem", padding: "0.5rem" }}>
          <label className="tool-label" htmlFor="sens-to">To</label>
          <select id="sens-to" className="tool-input" value={targetId} onChange={(event) => setTargetId(event.target.value)}>
            {GAMES.map((game) => (
              <option key={game.id} value={game.id}>{game.tag} {game.name}</option>
            ))}
          </select>
          <label className="tool-label" htmlFor="sens-target-dpi">Their DPI</label>
          <input
            id="sens-target-dpi"
            className="tool-input"
            type="number"
            min="100"
            max="32000"
            step="50"
            value={targetDpi}
            onChange={(event) => setTargetDpi(Number(event.target.value) || PRESET_DPI)}
          />
          <p className="wb-band" style={{ margin: 0, fontSize: "1.1rem" }}>
            {formatSens(converted)} <span style={{ fontSize: "0.7rem" }}>{target.tag}</span>
          </p>
          <div className="wb-row">
            <b>{formatCm(cm360(targetId, converted || 0, targetDpi))} cm/360°</b>
            <span className="wb-note">{formatSens(edpi(converted || 0, targetDpi))} eDPI</span>
            <Copy value={String(converted ?? "")} label="converted sensitivity" />
            <button type="button" className="px-btn" onClick={swap}>Swap</button>
          </div>
        </div>
      </div>

      <h3 className="wb-h3">One feel, four games (1600 DPI, {formatCm(REFERENCE_CM360)} cm/360°)</h3>
      <div className="wb-row">
        {PRESET_IDS.map((id) => {
          const game = gameById(id);
          if (!game?.preset) return null;
          return (
            <button key={id} type="button" className="px-btn" onClick={() => applyPreset(id)}>
              {game.tag} {formatSens(game.preset.sens)}
            </button>
          );
        })}
      </div>

      <h3 className="wb-h3">Every game at once</h3>
      <table className="wb-table">
        <thead>
          <tr><th scope="col">Game</th><th scope="col">Sensitivity</th><th scope="col">cm/360°</th><th scope="col">eDPI</th><th scope="col"><span className="wb-hidden">Copy</span></th></tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.game.id}>
              <th scope="row">{row.game.tag} {row.game.name}{row.same ? " · source" : ""}</th>
              <td><code>{formatSens(row.sens)}</code></td>
              <td>{formatCm(row.cm)}</td>
              <td>{formatSens(edpi(row.sens || 0, targetDpi))}</td>
              <td><Copy value={String(row.sens ?? "")} label={`${row.game.name} sensitivity`} /></td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className="wb-h3">Use it in Avante</h3>
      <div className="wb-row">
        <button type="button" className="btn primary" onClick={applyToAvante}>
          Apply to Avante Open World &amp; Arena
        </button>
        <span className="wb-note">
          Writes {target.tag} {formatSens(converted)} at {targetDpi} DPI into the world's own settings.
        </span>
      </div>
      <p className="wb-note">
        The maths is the engine's, not this panel's: {source.name} rotates {source.yaw}° per mouse count, so one turn is{" "}
        {formatCm(sourceCm)} cm. {target.name} rotates {target.yaw}° per count, which is why its number is {formatSens(converted)}.
        {source.note ? ` ${source.note}` : ""}
      </p>
      {note && <p className="wb-note" role="status">{note}</p>}
    </div>
  );
}
