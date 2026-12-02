"use client";
import { useEffect, useMemo, useState } from "react";
import Sprite from "./Sprite";
import { icons } from "../app/sprites";

/* ---------------------------------------------------------------------------
   TOOLS/ — the workbench

   Eight utilities, one search box and three categories, because a folder of eight
   is a folder you scroll rather than a folder you use. Everything below runs in
   this tab: nothing is sent, nothing is saved after the window closes, and there
   is no account.

   The parody keeps its own folders (GAMES/, MEMES/), so nothing in here is a
   fake dialog, a prank or a screamer, and nothing in here is opened from outside
   this folder.
   --------------------------------------------------------------------------- */

const GROUPS = ["All", "Design & media", "Code & text", "Dev & business"];

const LIST = [
  ["toolimage", "IMAGE.TXT", "Resize and convert an image, and name a colour.", "monitor", "Design & media"],
  ["toolcolor", "COLOR.TXT", "A WCAG contrast ratio, a gradient and a shadow.", "star", "Design & media"],
  ["tooljson", "JSON.TXT", "Format, minify, validate and diff a block.", "doc", "Code & text"],
  ["tooldata", "DATA.TXT", "Base64, URL, JWT, CSV and a SHA-256.", "doc", "Code & text"],
  ["tooltext", "CAPTION.TXT", "Case, counts and a clip stamp.", "doc", "Code & text"],
  ["tooldev", "DEV.TXT", "A regex tester and a unit converter.", "gear", "Dev & business"],
  ["toolgen", "GENERATE.EXE", "A UUID, a password, a slug and a focus timer.", "gear", "Dev & business"],
  ["toolmoney", "MONEY.XLS", "A margin and an invoice, tax after discount.", "sheet", "Dev & business"],
];

const RECENT_KEY = "shycodelix.tools.v1";

export default function Tools({ open }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("All");
  const [recent, setRecent] = useState([]);

  // A workbench remembers what was last on it: three ids, not the tools.
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
      if (Array.isArray(stored)) setRecent(stored.filter((id) => LIST.some(([item]) => item === id)).slice(0, 3));
    } catch {}
  }, []);

  const nameOf = (id) => LIST.find(([item]) => item === id)?.[1] || id;

  const visit = (id) => {
    setRecent((current) => {
      const next = [id, ...current.filter((item) => item !== id)].slice(0, 3);
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
    open(id);
  };

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LIST.filter(([id, name, note, icon, category]) => {
      if (group !== "All" && category !== group) return false;
      if (!q) return true;
      return `${name} ${note} ${category}`.toLowerCase().includes(q);
    });
  }, [query, group]);

  return (
    <div className="px-game tools">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>TOOLS</b>
        <span>{items.length} of {LIST.length}</span>
      </div>

      <p className="tools-copy">
        Eight things that are useful on a Tuesday. Everything runs in this tab:
        nothing is sent, nothing is saved when the window closes, and there is no
        account.
      </p>

      <label className="tool-label" htmlFor="tools-search">Search</label>
      <input
        id="tools-search"
        className="tool-input"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="contrast, base64, regex, invoice…"
        autoComplete="off"
        spellCheck="false"
      />

      <div className="tools-groups" role="group" aria-label="Tool categories">
        {GROUPS.map((name) => (
          <button
            key={name}
            type="button"
            className="px-btn"
            aria-pressed={group === name}
            onClick={() => setGroup(name)}
          >
            {name}
          </button>
        ))}
      </div>

      {recent.length > 0 && (
        <div className="tools-recent" aria-label="Recent tools">
          <span className="tools-recent-label">Recent</span>
          {recent.map((id) => (
            <button key={id} type="button" className="px-btn" onClick={() => visit(id)}>{nameOf(id)}</button>
          ))}
        </div>
      )}

      <ul className="tools-list">
        {items.map(([id, name, note, icon, category]) => (
          <li key={id}>
            <button type="button" className="tools-item" onClick={() => visit(id)}>
              <span className="tools-icon" aria-hidden="true"><Sprite art={icons[icon]} size={22} /></span>
              <b>{name}</b>
              <em>{note}</em>
              <small className="tools-tag">{category}</small>
            </button>
          </li>
        ))}
        {!items.length && (
          <li className="tools-empty">Nothing matches “{query}”. Even the tools have limits.</li>
        )}
      </ul>

      <p className="tools-note">
        The games, the savers and the fake popups are not in this folder: they
        keep their own windows, so a tool window stays a tool window.
      </p>
    </div>
  );
}
