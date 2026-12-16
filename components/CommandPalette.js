"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { pushEscape } from "./escStack";
import { fuzzyScore } from "../lib/fuzzy";

/* ---------------------------------------------------------------------------
   The command palette.

   It owns no knowledge of the desktop: it is handed entries
   (`{ key, group, label, hint, run }`) and it searches them. That is deliberate
   — the window table, the folder list and the Avante scenes all live in
   `Desktop.js`, and a palette that imported them would be a second registry to
   keep in step.

   Two behaviours are non-negotiable and both are here rather than in the caller:
   Escape closes this layer and only this layer (through `escStack`, which is the
   site's one ordering), and focus returns to whatever had it when the palette
   opened.
   --------------------------------------------------------------------------- */

export default function CommandPalette({ open, entries, onClose, onPick, label = "Command" }) {
  const input = useRef(null);
  const list = useRef(null);
  const restore = useRef(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    const scored = [];
    for (const entry of entries) {
      const score = fuzzyScore(query, `${entry.label} ${entry.group || ""} ${entry.hint || ""}`);
      if (score === null) continue;
      scored.push({ entry, score });
    }
    scored.sort((a, b) => b.score - a.score || a.entry.label.localeCompare(b.entry.label));
    return scored.slice(0, 24).map((item) => item.entry);
  }, [entries, query]);

  // Escape is a layer, not a listener: push while open, pop on close.
  useEffect(() => {
    if (!open) return undefined;
    return pushEscape(() => onClose());
  }, [open, onClose]);

  // Focus out, focus back. The element that opened the palette is usually the
  // body on a keyboard shortcut, which is fine — it means "wherever you were".
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    restore.current = previous instanceof HTMLElement ? previous : null;
    setQuery("");
    setActive(0);
    const frame = requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
    return () => {
      cancelAnimationFrame(frame);
      const target = restore.current;
      restore.current = null;
      if (target && target.isConnected) target.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  // Keep the highlighted row in view without moving the page around it.
  useEffect(() => {
    const row = list.current?.querySelector('[data-active="true"]');
    row?.scrollIntoView({ block: "nearest" });
  }, [active, results]);

  if (!open) return null;

  const pick = (index) => {
    const entry = results[index];
    if (!entry) return;
    onPick?.(entry);
    onClose();
  };

  const move = (delta) => {
    if (!results.length) return;
    setActive((current) => (current + delta + results.length) % results.length);
  };

  const onKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      move(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActive(Math.max(0, results.length - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      pick(active);
    } else if (event.key === "Tab") {
      // Focus stays in the field; Tab walks the results instead of leaving the
      // layer, so the palette never becomes a focus trap with no way through it.
      event.preventDefault();
      move(event.shiftKey ? -1 : 1);
    }
  };

  return (
    <div className="cmdk" role="presentation" onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div
        className="cmdk-box ui-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={`${label} palette`}
      >
        <div className="cmdk-field">
          <span className="cmdk-glyph" aria-hidden="true">›</span>
          <input
            ref={input}
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Open a window, a folder, a game, a district…"
            aria-label={`Search ${label.toLowerCase()}s`}
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdk-results"
            aria-activedescendant={results[active] ? `cmdk-${results[active].key}` : undefined}
            autoComplete="off"
            spellCheck="false"
          />
          <kbd className="cmdk-kbd">esc</kbd>
        </div>

        <ul className="cmdk-results" id="cmdk-results" role="listbox" ref={list} aria-label="Results">
          {results.map((entry, index) => (
            <li
              className="ui-lift"
              key={entry.key}
              id={`cmdk-${entry.key}`}
              role="option"
              aria-selected={index === active}
              data-active={index === active ? "true" : undefined}
              onPointerMove={() => setActive(index)}
              onClick={() => pick(index)}
            >
              <span className="cmdk-label">{entry.label}</span>
              <span className="cmdk-meta">
                {entry.group && <em>{entry.group}</em>}
                {entry.hint && <span>{entry.hint}</span>}
              </span>
            </li>
          ))}
          {!results.length && (
            <li className="cmdk-empty" role="presentation">
              Nothing on this desk matches “{query}”.
            </li>
          )}
        </ul>

        <p className="cmdk-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> move</span>
          <span><kbd>↵</kbd> open</span>
          <span><kbd>esc</kbd> close</span>
          {/* The two desk chords a window needs, named where the keyboard user
              is already looking. Ctrl+F4 rather than Ctrl+W because the
              browser owns the second one. */}
          <span><kbd>⌘</kbd><kbd>M</kbd> minimise</span>
          <span><kbd>Ctrl</kbd><kbd>F4</kbd> close window</span>
        </p>
      </div>
    </div>
  );
}
