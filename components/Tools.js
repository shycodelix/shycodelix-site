"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Sprite from "./Sprite";
import { icons } from "../app/sprites";
import ToolPalette from "./ToolPalette";
import { pushEscape } from "./escStack";
import ToolRaster from "./ToolRaster";
import ToolStudio from "./ToolStudio";
import ToolImageLab from "./ToolImageLab";
import ToolMediaLab from "./ToolMediaLab";
import ToolDevLab from "./ToolDevLab";
import ToolLetters from "./ToolLetters";
import ToolPdfLab from "./ToolPdfLab";
import ToolCodeLab from "./ToolCodeLab";
import ToolSens from "./ToolSens";
import FileDrop from "./FileDrop";
import EngineBadge, { EnginePanel } from "./EngineBadge";
import { unlock } from "./achievementStore";
import { GROUPS, TOOLS, WORKFLOWS, luckyTool, mediaType, panelLink, routePayload, searchTools } from "../lib/tools";
import { isStringArray, readStoredJson, writeStoredJson } from "../lib/storage";

/* ---------------------------------------------------------------------------
   TOOLS/ — the workbench

   A folder of tools rather than a list to scroll: one search, eight categories,
   a lucky button and a surface that reads what is dropped on it or pasted into
   it and opens the tool for it. A panel opens inside this window; the eight
   tools that had a window of their own keep it.

   Everything below runs in this tab: nothing is sent, nothing is saved after
   the window closes, and there is no account. The parody keeps its own folders
   (GAMES/, MEMES/), so nothing in here is a fake dialog, a prank or a screamer.
   --------------------------------------------------------------------------- */

const PANELS = {
  atlas: ToolPalette,
  raster: ToolRaster,
  studio: ToolStudio,
  imagelab: ToolImageLab,
  medialab: ToolMediaLab,
  devlab: ToolDevLab,
  letters: ToolLetters,
  pdflab: ToolPdfLab,
  codelab: ToolCodeLab,
  sens: ToolSens,
};

const ART = { Colour: "star", Images: "monitor", Text: "doc", Media: "player", Dev: "gear", PDF: "doc", Workflows: "gear" };

const CHAINS = {
  "workflow-dither": () => "raster",
  "workflow-palette": () => "atlas",
  "workflow-type": () => "studio",
  "workflow-strip": () => "imagelab",
  "workflow-frame": () => "medialab",
  "workflow-qr": () => "codelab",
};


const RECENT_KEY = "shycodelix.tools.v1";

export default function Tools({ open, handoff }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("All");
  const [recent, setRecent] = useState([]);
  const [panel, setPanel] = useState(null);
  const [incoming, setIncoming] = useState(null);
  const [note, setNote] = useState("");
  const [engineOpen, setEngineOpen] = useState(false);
  const field = useRef(null);
  const listRef = useRef(null);
  const handoffCounter = useRef(0);

  useEffect(() => {
    const preventFileNavigation = (event) => {
      if (event.dataTransfer?.types?.includes("Files")) event.preventDefault();
    };
    window.addEventListener("dragover", preventFileNavigation);
    window.addEventListener("drop", preventFileNavigation);
    return () => {
      window.removeEventListener("dragover", preventFileNavigation);
      window.removeEventListener("drop", preventFileNavigation);
    };
  }, []);

  // A workbench remembers what was last on it: three ids, not the tools.
  useEffect(() => {
    const stored = readStoredJson(RECENT_KEY, [], isStringArray);
    setRecent(stored.filter((id) => TOOLS.some((tool) => tool.id === id)).slice(0, 3));
  }, []);

  // A link into the folder names a panel, so it wins over the list a visitor
  // would otherwise land on: `?win=tools&tool=raster` arrives as a handoff, and
  // the name is checked against the panels this window can actually mount.
  useEffect(() => {
    const named = handoff?.panel;
    if (!named || !PANELS[named]) return;
    unlock("tools");
    setPanel(named);
  }, [handoff?.panel]);

  // The address is the panel, not the moment: a panel that opens is a place a
  // visitor can send, so it is written with `replaceState` rather than pushed
  // as another history entry to press Back through. Escape and Back both land
  // here, because both of them set the panel to null.
  useEffect(() => {
    try {
      const { pathname, search, hash } = window.location;
      history.replaceState(null, "", `${pathname}${panelLink(search, panel)}${hash}`);
    } catch {}
  }, [panel]);

  const items = useMemo(() => searchTools(TOOLS, query, group), [query, group]);
  const nameOf = (id) => TOOLS.find((tool) => tool.id === id)?.name || id;

  const visit = (id, handover = null) => {
    const tool = TOOLS.find((item) => item.id === id);
    if (!tool) {
      setNote("That tool is not in this folder.");
      return;
    }
    setRecent((current) => {
      const next = [id, ...current.filter((item) => item !== id)].slice(0, 3);
      writeStoredJson(RECENT_KEY, next, isStringArray);
      return next;
    });
    if (tool.panel && PANELS[id]) {
      unlock("tools");
      setIncoming(handover);
      setPanel(id);
    } else open(id, handover);
  };

  // Smart drop and paste: the folder reads what it is given and opens the tool
  // for it, rather than asking a visitor which of them a colour is for. What it
  // cannot use is a sentence, not an error.
  const route = (payload) => {
    const routed = routePayload(payload);
    if (!routed?.id) {
      setNote(routed?.label || "Nothing to read in that. Try a colour, JSON, a timecode, an image, audio, video or a PDF.");
      return;
    }
    const file = payload.files?.[0] || null;
    const type = file ? mediaType(file) : "";
    if (file && (type.startsWith("text/") || type === "application/json") && file.size > 10 * 1024 * 1024) {
      setNote("Text files over 10 MiB are too large for the in-tab scratchpad.");
      return;
    }
    const arrival = { ...routed, file, text: file ? "" : String(payload.text || ""), token: ++handoffCounter.current };
    setNote(routed.label);
    visit(routed.id, arrival);
  };

  const paste = (event) => {
    const files = [...(event.clipboardData?.files || [])];
    const text = event.clipboardData?.getData("text/plain") || "";
    if (!files.length && !text) return;
    event.preventDefault();
    route({ files, text });
  };

  // "/" or Cmd/Ctrl+K reaches the search, and Esc closes a panel — the two keys
  // the reader's palette and this work index both keep. The list itself moves
  // with the arrows rather than only with Tab, because a folder of fourteen is
  // a list to walk, and Tab through fourteen stops is fourteen presses.
  useEffect(() => {
    const onKey = (event) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || "");
      const find = event.key === "/";
      if (find && !typing && !event.altKey) {
        event.preventDefault();
        field.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // A panel takes the top of the Escape stack, so a key press closes the panel
  // and nothing behind it.
  useEffect(() => {
    if (!panel) return undefined;
    return pushEscape(() => setPanel(null));
  }, [panel]);

  function walk(event) {
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (!step && event.key !== "Home" && event.key !== "End") return;
    const buttons = [...(listRef.current?.querySelectorAll("button") || [])];
    if (!buttons.length) return;
    const at = buttons.indexOf(document.activeElement);
    if (at < 0 && event.target === event.currentTarget) return;
    event.preventDefault();
    const next = event.key === "Home"
      ? 0
      : event.key === "End"
        ? buttons.length - 1
        : (Math.max(0, at) + step + buttons.length) % buttons.length;
    buttons[next]?.focus();
  }

  const Panel = panel ? PANELS[panel] : null;
  if (Panel) return <Panel onBack={() => setPanel(null)} initialPayload={incoming} />;

  return (
    <div className="px-game tools">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>TOOLS</b>
        <span>{items.length} of {TOOLS.length}</span>
        <EngineBadge open={engineOpen} onToggle={() => setEngineOpen((value) => !value)} />
      </div>

      {engineOpen && <EnginePanel onClose={() => setEngineOpen(false)} />}

      <p className="tools-copy">
        A colour, an image, a waveform, a cipher and a page. Everything runs in
        this tab — nothing is sent, nothing is saved when the window closes, and
        there is no account. <kbd>/</kbd> or <kbd>⌘K</kbd> finds a tool,
        <kbd>R</kbd> re-runs a picture in RASTER.TXT, and <kbd>Esc</kbd> closes
        a panel. The engine behind it is in <a href="https://github.com/shycodelix/shycodelix-site/blob/main/docs/engine.md">docs/engine.md</a>.
      </p>

      <FileDrop
        className="tools-smart"
        title="Smart handoff"
        description="Drop or paste a colour, JSON, timecode or link; choose image, audio, video, PDF or text files."
        buttonLabel="Choose a file"
        accept={["image/*", "audio/*", "video/*", "application/pdf", "text/*", "application/json"]}
        aria-label="Smart file drop and paste"
        tabIndex={0}
        onPaste={paste}
        onFiles={(files) => route({ files, text: "" })}
      />

      <div className="wb-row">
        <label className="tool-label" htmlFor="tools-search" style={{ flex: "0 0 auto" }}>Search</label>
        <input
          id="tools-search"
          ref={field}
          className="tool-input"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              setQuery("");
            }
          }}
          placeholder="contrast, dither, timecode, invoice…"
          autoComplete="off"
          spellCheck="false"
        />
        <button type="button" className="px-btn" onClick={() => {
          const tool = luckyTool(items.length ? items : TOOLS);
          if (tool) visit(tool.id);
        }}>I'm feeling lucky</button>
      </div>

      <div className="tools-groups" role="group" aria-label="Tool categories">
        {GROUPS.map((name) => (
          <button key={name} type="button" className="px-btn" aria-pressed={group === name} onClick={() => setGroup(name)}>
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

      {group === "Workflows" || (group === "All" && !query) ? (
        <div className="tools-flows" aria-label="Workflows">
          {WORKFLOWS.map(([id, name, hint]) => (
            <button
              key={id}
              type="button"
              className="tools-item"
              onClick={() => {
                const target = CHAINS[id]?.();
                if (target) visit(target);
              }}
            >
              <b>{name}</b>
              <em>{hint}</em>
              <small className="tools-tag">one click</small>
            </button>
          ))}
        </div>
      ) : null}

      <ul className="tools-list" ref={listRef} onKeyDown={walk} aria-label="Tools">
        {items.map((tool) => (
          <li key={tool.id}>
            <button type="button" className="tools-item" onClick={() => visit(tool.id)}>
              <span className="tools-icon" aria-hidden="true"><Sprite art={icons[ART[tool.group]] || icons.doc} size={22} /></span>
              <b>{tool.name}</b>
              <em>{tool.note}</em>
              <small className="tools-tag">{tool.window ? `${tool.group} · its own window` : `${tool.group} · in this folder`}</small>
            </button>
          </li>
        ))}
        {!items.length && (
          <li className="tools-empty">Nothing matches “{query}”. Even the tools have limits.</li>
        )}
      </ul>

      {note && <p className="tools-note" role="status">{note}</p>}

      <p className="tools-note">
        The games, the savers and the fake popups are not in this folder: they
        keep their own windows, so a tool window stays a tool window.
      </p>
    </div>
  );
}
