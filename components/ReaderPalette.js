"use client";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TOTAL, foundCount, unlock } from "./achievementStore";
import { pushEscape } from "./escStack";
import { READER_TABS } from "./readerTabs";

/* ---------------------------------------------------------------------------
   The reader's command palette.

   A CV is long and the rail only carries three destinations, so the keyboard
   gets the whole map: every section, the reading surface, the text size, the
   field, the interface sound, and the other routes. Arc-UI shape — one input,
   a filtered list, arrows and Enter — with the reader's own palette.

   It talks to the page two ways and owns no state of its own beyond being open:
   display changes are a `rd:display` event that ReaderTheme applies, and a jump
   asks Nav for its Lenis handle through `window.__rdScrollTo`, so the palette
   never mounts a second smooth-scroll engine.
   --------------------------------------------------------------------------- */

const SECTIONS = [
  ["work", "Selected work"],
  ["skills", "What I do"],
  ["experience", "Experience"],
  ["verified", "Verified record"],
  ["career", "Teams and people"],
  ["about", "About"],
  ["avante", "Avante Esports"],
  ["setup", "Setup"],
  ["lab", "Lab"],
  ["contact", "Contact"],
];

const SURFACES = [
  ["dark", "Dark"],
  ["sepia", "Sepia"],
  ["light", "Light"],
];

const SIZES = [
  ["minus", "Smaller"],
  ["default", "Default"],
  ["plus", "Larger"],
];

const ELSEWHERE = [
  ["/work", "Work index"],
  ["/os", "Creator room"],
  ["/os/desktop", "Desktop"],
  ["/links", "Links"],
];

export default function ReaderPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [display, setDisplay] = useState({ theme: "light", size: "default", field: "full", sound: false, ruler: false });
  // The destination the reader was last on, so the palette can offer the way back.
  const [here, setHere] = useState("");
  const input = useRef(null);
  const list = useRef(null);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActive(0);
  }, []);

  const openPalette = useCallback(() => {
    // Opening it is the whole point of the secret: the palette is the way to
    // everything the rail does not carry, and finding it is worth a line.
    unlock("palette");
    const root = document.querySelector(".page.rd");
    setDisplay({
      theme: root?.getAttribute("data-rd-theme") || "light",
      size: root?.getAttribute("data-size") || "default",
      field: root?.getAttribute("data-rd-field") || "full",
      sound: root?.getAttribute("data-rd-sound") === "on",
      ruler: root?.getAttribute("data-rd-ruler") === "on",
    });
    setQuery("");
    setActive(0);
    setOpen(true);
    try { setHere(sessionStorage.getItem("rd-here") || ""); } catch { setHere(""); }
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      const combo = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
      if (!combo) return;
      event.preventDefault();
      if (open) close();
      else openPalette();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, open, openPalette]);

  // Escape closes the palette and only the palette: the key goes to the layer on
  // top of the stack, so opening this over the HUD and pressing Escape does not
  // close both at once.
  useEffect(() => {
    if (!open) return undefined;
    return pushEscape(() => close());
  }, [close, open]);

  useEffect(() => {
    const openEvent = () => openPalette();
    window.addEventListener("rd:palette", openEvent);
    return () => window.removeEventListener("rd:palette", openEvent);
  }, [openPalette]);

  useEffect(() => {
    if (!open) return undefined;
    const frame = requestAnimationFrame(() => input.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  // The arrows move the selection, so the selection has to stay in the window:
  // a filtered list is taller than the panel more often than not. The row is
  // found from the list itself, and this depends on the two pieces of state the
  // list is built from — never on `items` or `index`, which are declared
  // below it. Reading either in this array is a temporal-dead-zone error on
  // load, which took the whole reader down on the static build.
  useEffect(() => {
    if (!open) return;
    const host = list.current;
    if (!host) return;
    const rows = host.querySelectorAll("button");
    const row = rows[Math.min(active, Math.max(0, rows.length - 1))];
    row?.scrollIntoView({ block: "nearest" });
  }, [active, open, query, display]);

  const apply = (patch) => window.dispatchEvent(new CustomEvent("rd:display", { detail: patch }));

  const jump = (id) => {
    if (typeof window.__rdScrollTo === "function") window.__rdScrollTo(id);
    else document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const items = useMemo(() => {
    const list = [];
    // The way back is the first thing offered, because a reader who has scrolled
    // to the credits is looking for the section they came from.
    if (here) {
      const target = READER_TABS.find((tab) => tab.id === here);
      list.push({
        id: "resume",
        group: "Where you stopped",
        label: "Back to where you stopped",
        hint: target ? target.hint : here,
        run: () => jump(here),
      });
      // A deep link is what somebody pastes into a message, and the section
      // they are reading is the one they mean.
      list.push({
        id: "here-link",
        group: "Where you stopped",
        label: "Copy a link to this section",
        hint: `#${here}`,
        run: () => {
          try {
            const url = `${window.location.origin}${window.location.pathname}#${here}`;
            navigator.clipboard.writeText(url);
          } catch {}
        },
      });
    }
    SECTIONS.forEach(([id, label]) => {
      list.push({ id: `go-${id}`, group: "Jump to", label, hint: "Jump to section", run: () => jump(id) });
    });
    SURFACES.forEach(([key, label]) => {
      list.push({
        id: `theme-${key}`,
        group: "Reading surface",
        label: `${label} surface`,
        hint: display.theme === key ? "Current" : "Reading surface",
        run: () => apply({ theme: key }),
      });
    });
    SIZES.forEach(([key, label]) => {
      list.push({
        id: `size-${key}`,
        group: "Text size",
        label: `${label} text`,
        hint: display.size === key ? "Current" : "Text size",
        run: () => apply({ size: key }),
      });
    });
    list.push({
      id: "field",
      group: "Display",
      label: display.field === "quiet" ? "Full background field" : "Quiet background field",
      hint: "Animated ground",
      run: () => apply({ field: display.field === "quiet" ? "full" : "quiet" }),
    });
    list.push({
      id: "sound",
      group: "Display",
      label: display.sound ? "Interface sound off" : "Interface sound on",
      hint: "Ticks on the controls",
      run: () => apply({ sound: !display.sound }),
    });
    list.push({
      id: "ruler",
      group: "Display",
      label: display.ruler ? "Reading ruler off" : "Reading ruler on",
      hint: "A line under the pointer",
      run: () => apply({ ruler: !display.ruler }),
    });
    ELSEWHERE.forEach(([href, label]) => {
      list.push({
        id: `elsewhere-${href}`,
        group: "Elsewhere",
        label,
        hint: href,
        run: () => router.push(href),
      });
    });
    // A link that can be pasted is the one thing a palette is good for besides
    // jumping: the other is a clipboard.
    list.push({
      id: "share",
      group: "Clipboard",
      label: "Copy a link to this page",
      hint: "Clipboard",
      run: () => {
        try { navigator.clipboard.writeText(window.location.href); } catch {}
      },
    });
    // The palette matches characters in order rather than a substring: "contast"
    // finds "Contrast" and "wrk" finds "Work index", which is what a palette
    // that is opened instead of a menu has to do.
    const q = query.trim().toLowerCase();
    if (!q) return list;
    const fuzzy = (text) => {
      let at = 0;
      for (const character of text) {
        if (character === q[at]) at += 1;
        if (at === q.length) return true;
      }
      return false;
    };
    return list.filter((item) => fuzzy(`${item.label} ${item.hint}`.toLowerCase()));
  }, [here, query, display, router]);

  const index = Math.min(active, Math.max(0, items.length - 1));

  // The list is long enough that a flat run of rows reads as one category. The
  // group heads are drawn between runs of the same `group`, and because they are
  // list items rather than buttons the arrow keys still step only through the
  // things that can be run.
  const groups = [];
  items.forEach((item, i) => {
    const last = groups[groups.length - 1];
    if (!last || last.name !== item.group) groups.push({ name: item.group, rows: [] });
    groups[groups.length - 1].rows.push([i, item]);
  });

  // How many have been found, read once per opening. The
  // desktop is the only other place that lists them, so without this a reader
  // had to leave the page to learn there was something left to find.
  const secrets = useMemo(() => (open ? foundCount() : 0), [open]);

  const run = (item) => {
    if (!item) return;
    item.run();
    close();
  };

  const onKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => (items.length ? (current + 1) % items.length : 0));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => (items.length ? (current - 1 + items.length) % items.length : 0));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      run(items[index]);
    }
  };

  if (!open) return null;

  return (
    <div className="rd-palette" role="dialog" aria-modal="true" aria-label="Reader commands">
      <button type="button" className="rd-palette-scrim" onClick={close} tabIndex={-1} aria-label="Close the command palette" />
      <div className="rd-palette-panel">
        <input
          ref={input}
          type="text"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          placeholder="Jump to a section, switch the surface, open the lab…"
          aria-label="Search reader commands"
          autoComplete="off"
          spellCheck="false"
        />
        <ul className="rd-palette-list" ref={list}>
          {groups.map((group) => (
            <Fragment key={group.name}>
              <li className="rd-palette-group" aria-hidden="true">{group.name}</li>
              {group.rows.map(([i, item]) => (
                <li key={item.id}>
                  <button
                    type="button"
                    data-active={i === index ? "true" : "false"}
                    onPointerEnter={() => setActive(i)}
                    onClick={() => run(item)}
                  >
                    <span>{item.label}</span>
                    <em>{item.hint}</em>
                  </button>
                </li>
              ))}
            </Fragment>
          ))}
          {!items.length && <li className="rd-palette-empty">Nothing matches “{query}”.</li>}
        </ul>
        <p className="rd-palette-foot">
          ↑ ↓ to move · Enter to run · Esc to close
          {secrets > 0 && ` · ${secrets} of ${TOTAL} secrets found`}
        </p>
      </div>
    </div>
  );
}
