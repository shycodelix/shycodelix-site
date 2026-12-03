"use client";
import { useEffect, useRef, useState } from "react";
import { unlock } from "./achievementStore";

const THEMES = {
  dark: {
    label: "Dark",
    root: "#171716",
    paper: "#20201e",
    paper2: "#292826",
    ink: "#f4f2ec",
    inkSoft: "#d1cec5",
    dusk: "#a9a49a",
    tang: "#ef7042",
    line: "rgba(244, 242, 236, 0.16)",
    accent: "#ef7042",
    readerBg: "#171716",
    readerSurface: "rgba(32, 32, 30, 0.72)",
    readerText: "#f4f2ec",
    readerTextSoft: "#d1cec5",
    readerEdge: "rgba(244, 242, 236, 0.16)",
    marqueeBg: "rgba(32, 32, 30, 0.92)",
    marqueeText: "#d1cec5",
    marqueeAccent: "#ef7042",
    glass: "rgba(32, 32, 30, 0.76)",
  },
  sepia: {
    label: "Sepia",
    root: "#e9e5dc",
    paper: "#f1eee6",
    paper2: "#f8f6ef",
    ink: "#292824",
    inkSoft: "#5f5b53",
    dusk: "#777268",
    tang: "#b9552f",
    line: "rgba(41, 40, 36, 0.18)",
    accent: "#b9552f",
    readerBg: "#e9e5dc",
    readerSurface: "rgba(248, 246, 239, 0.82)",
    readerText: "#292824",
    readerTextSoft: "#5f5b53",
    readerEdge: "rgba(41, 40, 36, 0.18)",
    marqueeBg: "rgba(83, 77, 66, 0.94)",
    marqueeText: "#f8f6ef",
    marqueeAccent: "#b9552f",
    glass: "rgba(248, 246, 239, 0.78)",
  },
  light: {
    label: "Light",
    root: "#f7f7f4",
    paper: "#f7f7f4",
    paper2: "#ffffff",
    ink: "#1a1a18",
    inkSoft: "#46443e",
    dusk: "#666259",
    tang: "#e56537",
    line: "rgba(26, 26, 24, 0.18)",
    accent: "#e56537",
    readerBg: "#f7f7f4",
    readerSurface: "rgba(255, 255, 255, 0.86)",
    readerText: "#1a1a18",
    readerTextSoft: "#46443e",
    readerEdge: "rgba(26, 26, 24, 0.16)",
    marqueeBg: "rgba(255, 255, 255, 0.92)",
    marqueeText: "#1a1a18",
    marqueeAccent: "#e56537",
    glass: "rgba(255, 255, 255, 0.8)",
  },
};

/** The floating HUD: reading surface and text size. Section navigation lives
 *  in the fixed top rail, so it is not duplicated here. */
// One remembered display choice: the surface, the text size and the field
// together. They used to be three keys, so a reader who changed one of them came
// back to a page from one day and a ground from another. This is one record,
// rewritten whenever any of the three changes.
const DISPLAY_KEY = "rd-display-v1";
const DISPLAY_OLD = ["rd-theme-v2", "rd-size", "rd-field"];

function readDisplay() {
  try {
    const stored = JSON.parse(localStorage.getItem(DISPLAY_KEY) || "null");
    if (stored && typeof stored === "object") {
      return {
        theme: THEMES[stored.theme] ? stored.theme : null,
        size: stored.size === "minus" || stored.size === "plus" ? stored.size : "default",
        field: stored.field === "quiet" ? "quiet" : "full",
        sound: stored.sound === true,
        ruler: stored.ruler === true,
      };
    }
    // A reader from before the record existed: take the three old keys once, write
    // the record, and drop them, so the next visit is wholly restored.
    const theme = localStorage.getItem("rd-theme-v2");
    const size = localStorage.getItem("rd-size");
    const field = localStorage.getItem("rd-field");
    const migrated = {
      theme: THEMES[theme] ? theme : null,
      size: size === "minus" || size === "plus" ? size : "default",
      field: field === "quiet" ? "quiet" : "full",
      sound: false,
      ruler: false,
    };
    localStorage.setItem(DISPLAY_KEY, JSON.stringify(migrated));
    DISPLAY_OLD.forEach((key) => localStorage.removeItem(key));
    return migrated;
  } catch {
    return null;
  }
}

export default function ReaderTheme() {
  const [theme, setTheme] = useState("light");
  const [size, setSize] = useState("default");
  const [field, setField] = useState("full");
  const [sound, setSound] = useState(false);
  // A line under the pointer, for a long page that a reader reads with a
  // finger on the screen: the one display choice that is not about colour.
  const [ruler, setRuler] = useState(false);
  // The options fold away on a phone; wide screens always show them.
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const stored = readDisplay();
    if (!stored) {
      // A dark OS gets the dark surface on the first visit only. From then on
      // the record is the visitor's, and the effect below writes it.
      if (window.matchMedia("(prefers-color-scheme: dark)").matches) setTheme("dark");
      return;
    }
    if (stored.theme) setTheme(stored.theme);
    setSize(stored.size);
    setField(stored.field);
    setSound(stored.sound);
    setRuler(stored.ruler);
  }, []);

  // Apply data-rd-theme (surface), data-size (text scale) and data-rd-field
  // (how hard the animated ground may push) to the .page.rd root, so the reader
  // CSS can switch all three. The canvas reads the field as --rd-field-alpha.
  useEffect(() => {
    const root = document.querySelector(".page.rd");
    if (!root) return;
    root.setAttribute("data-rd-theme", theme);
    root.setAttribute("data-rd-field", field);
    root.setAttribute("data-rd-sound", sound ? "on" : "off");
    root.setAttribute("data-rd-ruler", ruler ? "on" : "off");
    if (size === "default") {
      root.removeAttribute("data-size");
    } else {
      root.setAttribute("data-size", size);
    }

    // The reading size lives on the document root, not on .page.rd. Almost every
    // size in the reader is a rem, which resolves against the root, so a size set
    // on the page below it moved only the few lines that inherit — which is why
    // the control felt half-dead. Scaling the root moves all of them together,
    // and it is the one thing the printed sheet inherits from the screen.
    const html = document.documentElement;
    html.style.fontSize = size === "plus" ? "116%" : size === "minus" ? "88%" : "";

    return () => {
      root.removeAttribute("data-rd-theme");
      root.removeAttribute("data-rd-field");
      root.removeAttribute("data-rd-sound");
      root.removeAttribute("data-rd-ruler");
      root.removeAttribute("data-size");
      html.style.fontSize = "";
    };
  }, [theme, size, field, sound, ruler]);

  useEffect(() => {
    try {
      localStorage.setItem(DISPLAY_KEY, JSON.stringify({ theme, size, field, sound, ruler }));
    } catch {}
  }, [theme, size, field, sound, ruler]);

  // The command palette does not own this state; it asks for a change and the
  // one component that applies display settings applies it.
  useEffect(() => {
    const onDisplay = (event) => {
      const patch = event.detail || {};
      if (patch.theme && THEMES[patch.theme]) setTheme(patch.theme);
      if (patch.size === "minus" || patch.size === "plus" || patch.size === "default") setSize(patch.size);
      if (patch.field === "quiet" || patch.field === "full") setField(patch.field);
      if (typeof patch.sound === "boolean") setSound(patch.sound);
      if (typeof patch.ruler === "boolean") setRuler(patch.ruler);
    };
    window.addEventListener("rd:display", onDisplay);
    return () => window.removeEventListener("rd:display", onDisplay);
  }, []);

  // Esc closes the panel, as it closes the palette: the HUD is a panel, and a
  // panel that ignores the key every other panel obeys is the one thing that
  // makes a page feel trapped.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // The ruler follows the hand, not the scroll: it is a line under the pointer
  // for a reader who follows a long line with a finger on the screen. The line
  // is moved in its own element, so following the pointer never re-renders the
  // page it is drawn over.
  const rulerRef = useRef(null);
  useEffect(() => {
    if (!ruler) return undefined;
    const move = (event) => {
      const el = rulerRef.current;
      if (el) el.style.transform = `translate3d(0, ${event.clientY}px, 0)`;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [ruler]);

  const t = THEMES[theme];

  // Liquid glass tint for floating HUD controls only. This must stay a single
  // colour: the blur lives in the .rd-theme-btn rule, and stitching extra
  // declarations onto the value makes it an invalid custom property that
  // silently falls back to the dark tint on every surface.
  const glass = t.glass;

  return (
    <>
      {ruler && <div className="rd-ruler" ref={rulerRef} aria-hidden="true" />}
      <div
        className="rd-theme-hud"
      role="toolbar"
      aria-label="Reader controls"
      data-open={open ? "true" : "false"}
      style={{
        "--glass": glass,
        "--accent": t.accent,
        "--ink": t.ink,
        "--ink-soft": t.inkSoft,
        "--paper": t.paper2,
        "--dusk": t.dusk,
      }}
    >
      {/* Below 48rem the row folds into this one button; a pill of seven
          controls is wider than the screen it sits on. */}
      <button
        type="button"
        className="rd-theme-toggle"
        aria-expanded={open}
        aria-controls="rd-theme-panel"
        aria-label="Reading display options"
        title="Reading display options"
        onClick={() => setOpen((v) => !v)}
      >
        Aa
      </button>

      <div className="rd-theme-panel" id="rd-theme-panel">
      {/* Font-size scaler. Three buttons rather than two: A- and A+ set a step,
          and A is the way back to the default from either one, which a pair of
          toggles could not offer without stepping through the other size. */}
      <div className="rd-theme-group" role="group" aria-label="Text size">
        <button
          type="button"
          className="rd-theme-btn"
          aria-label="Smaller text"
          title="Smaller text (A-)"
          onClick={() => setSize("minus")}
          aria-pressed={size === "minus"}
        >
          A-
        </button>
        <button
          type="button"
          className="rd-theme-btn rd-theme-reset"
          aria-label="Default text size"
          title="Default text size (A)"
          onClick={() => setSize("default")}
          aria-pressed={size === "default"}
        >
          A
        </button>
        <button
          type="button"
          className="rd-theme-btn"
          aria-label="Larger text"
          title="Larger text (A+)"
          onClick={() => setSize("plus")}
          aria-pressed={size === "plus"}
        >
          A+
        </button>
      </div>

      {/* Theme switcher — only three surfaces. */}
      <div className="rd-theme-group" role="group" aria-label="Reading surface">
        {Object.entries(THEMES).map(([key, th]) => (
          <button
            key={key}
            type="button"
            className={`rd-theme-chip ${theme === key ? "on" : ""}`}
            aria-label={`${th.label} reading surface`}
            title={`${th.label} surface`}
            onClick={() => setTheme(key)}
            aria-pressed={theme === key}
          >
            {th.label}
          </button>
        ))}
      </div>

      {/* The ground: the animated canvas behind the reading column. One state,
          remembered like the surface, for a reader who wants the page still. */}
      <div className="rd-theme-group" role="group" aria-label="Background field">
        <button
          type="button"
          className={`rd-theme-chip ${field === "quiet" ? "on" : ""}`}
          aria-label="Quiet the background field"
          title="Quiet the background field"
          aria-pressed={field === "quiet"}
          onClick={() => {
            // Only the click that quiets it counts: the field is restored from
            // the record on load, and a restored state is not something found.
            const next = field === "quiet" ? "full" : "quiet";
            if (next === "quiet") unlock("quiet");
            setField(next);
          }}
        >
          {field === "quiet" ? "Field off" : "Field on"}
        </button>
      </div>

      {/* Two extras that are not display settings but belong on the same
          surface: the interface sound, and the way into the command palette. */}
      <div className="rd-theme-group" role="group" aria-label="Reader extras">
        <button
          type="button"
          className={`rd-theme-chip ${sound ? "on" : ""}`}
          aria-label="Interface sound"
          title="Interface sound: a tick on the controls"
          aria-pressed={sound}
          onClick={() => {
            // Told once, when it is turned on, never when it is restored.
            if (!sound) unlock("sound");
            setSound(!sound);
          }}
        >
          {sound ? "Sound on" : "Sound off"}
        </button>
        <button
          type="button"
          className={`rd-theme-chip ${ruler ? "on" : ""}`}
          aria-label="Reading ruler"
          title="A line under the pointer, for a long page"
          aria-pressed={ruler}
          onClick={() => setRuler((on) => !on)}
        >
          {ruler ? "Ruler on" : "Ruler off"}
        </button>
        <button
          type="button"
          className="rd-theme-chip"
          onClick={() => window.dispatchEvent(new CustomEvent("rd:palette"))}
          title="Jump to a section (⌘K)"
        >
          Jump
        </button>
      </div>
      </div>

      {/* Every one of these changes has a static cue — a pressed button — but a
          reader on a screen reader hears only the press it made. This is the
          sentence: the whole state, said once, whenever any of it moves. */}
      <p className="sr-only" aria-live="polite">
        {t.label} surface,{" "}
        {size === "plus" ? "larger text" : size === "minus" ? "smaller text" : "default text"},{" "}
        {field === "quiet" ? "quiet field" : "full field"}, sound {sound ? "on" : "off"},{" "}
        reading ruler {ruler ? "on" : "off"}
      </p>
      </div>
    </>
  );
}
