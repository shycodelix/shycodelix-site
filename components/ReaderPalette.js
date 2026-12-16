"use client";
import { usePathname, useRouter } from "next/navigation";
import { SHORTCUTS } from "../lib/desktop/windows.js";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TOTAL, foundCount, unlock } from "./achievementStore";
import { pushEscape } from "./escStack";
import { READER_TABS } from "./readerTabs";
import { FEED_PATH, agesAgo, readFeed, storyRows } from "../lib/feed";

const SECTIONS = [
  ["work", "Selected work"], ["skills", "What I do"], ["experience", "Experience"],
  ["verified", "Verified record"], ["career", "Teams and people"], ["about", "About"],
  ["avante", "Avante Esports"], ["setup", "Setup"], ["lab", "Lab"], ["contact", "Contact"],
];
const SURFACES = [["dark", "Dark"], ["light", "Light"]];
const SIZES = [["minus", "Smaller"], ["default", "Default"], ["plus", "Larger"]];
const PAGES = [
  ["/", "Reader mode"], ["/work", "Selected work"],
  ["/os/desktop", "Desktop"], ["/links", "Links"],
];

// One fetch per tab, not one per open: the index is a file the build wrote, and
// this is the only thing that reads it in the browser. A route change keeps it,
// because the palette is mounted once by the root layout.
let cachedFeed = null;

function fuzzyMatch(text, query) {
  let at = 0;
  for (const character of text) {
    if (character === query[at]) at += 1;
    if (at === query.length) return true;
  }
  return false;
}

export default function ReaderPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const isReader = pathname === "/";
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [display, setDisplay] = useState({ theme: "light", size: "default", field: "full", sound: false, ruler: false });
  const [here, setHere] = useState("");
  const [feedback, setFeedback] = useState("");
  // The seven stories are read from the generated index rather than imported:
  // `app/work/case-studies.js` is 500-plus lines of copy, and the palette is on
  // every route. `lib/feed.js` guards the file; this holds what came back.
  const [feed, setFeed] = useState(cachedFeed);
  const [feedState, setFeedState] = useState(cachedFeed ? "ready" : "idle");
  const input = useRef(null);
  const closeButton = useRef(null);
  const list = useRef(null);
  const overlay = useRef(null);
  const returnFocus = useRef(null);
  const focusNewPage = useRef(false);
  const previousPath = useRef(pathname);

  const close = useCallback((restoreFocus = false) => {
    setOpen(false);
    setQuery("");
    setActive(0);
    setFeedback("");
    if (restoreFocus) {
      requestAnimationFrame(() => {
        const target = returnFocus.current;
        if (target?.isConnected && typeof target.focus === "function") target.focus({ preventScroll: true });
      });
    }
  }, []);

  const openPalette = useCallback(() => {
    unlock("palette");
    returnFocus.current = document.activeElement;
    const root = isReader ? document.querySelector(".page.rd") : null;
    setDisplay({
      theme: root?.getAttribute("data-rd-theme") || "dark",
      size: root?.getAttribute("data-size") || "default",
      field: root?.getAttribute("data-rd-field") || "full",
      sound: root?.getAttribute("data-rd-sound") === "on",
      ruler: root?.getAttribute("data-rd-ruler") === "on",
    });
    setQuery("");
    setActive(0);
    setFeedback("");
    setOpen(true);
    try { setHere(isReader ? sessionStorage.getItem("rd-here") || "" : ""); } catch { setHere(""); }
  }, [isReader]);

  useEffect(() => {
    const onKey = (event) => {
      // The desk's Spotlight owns Cmd/Ctrl+K while the desk is on screen. This
      // listener is in the capture phase, so without the check it took the key
      // before the desk ever saw it.
      const combo = SHORTCUTS.sitePalette(event, { desk: Boolean(document.querySelector(".desk")) });
      if (!combo) return;
      event.preventDefault();
      event.stopPropagation();
      if (open) close(true);
      else openPalette();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [close, open, openPalette]);

  // Escape closes the palette and only the palette: the key goes to the layer on
  // top of the stack, so opening this over the HUD and pressing Escape does not
  // close both at once.
  useEffect(() => {
    if (!open) return undefined;
    return pushEscape(() => close(true));
  }, [close, open]);

  useEffect(() => {
    const openEvent = () => openPalette();
    window.addEventListener("rd:palette", openEvent);
    return () => window.removeEventListener("rd:palette", openEvent);
  }, [openPalette]);

  useEffect(() => {
    if (!open) return undefined;
    const frame = requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [open]);

  // A palette that waits on a file has to give up: five seconds, then the
  // commands it already has. Nothing here blocks a keystroke, and a failed read
  // is a sentence in the foot rather than an empty group.
  useEffect(() => {
    if (!open || feed) return undefined;
    const control = new AbortController();
    let live = true;
    setFeedState("loading");
    const timer = setTimeout(() => control.abort(), 5000);
    fetch(FEED_PATH, { signal: control.signal, headers: { accept: "application/json" } })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((payload) => {
        const index = readFeed(payload);
        if (!index) throw new Error("Unexpected index shape");
        cachedFeed = index;
        if (!live) return;
        setFeed(index);
        setFeedState("ready");
      })
      .catch(() => {
        if (live) setFeedState("error");
      })
      .finally(() => clearTimeout(timer));
    return () => {
      live = false;
      clearTimeout(timer);
      control.abort();
    };
  }, [feed, open]);

  useEffect(() => {
    if (!open) return;
    const root = overlay.current;
    if (!root) return;
    const changed = [];
    let branch = root;
    while (branch.parentElement && branch.parentElement !== document.body) {
      const parent = branch.parentElement;
      for (const sibling of parent.children) {
        if (sibling === branch) continue;
        changed.push([sibling, sibling.inert]);
        sibling.inert = true;
      }
      branch = parent;
    }
    for (const sibling of document.body.children) {
      if (sibling === branch) continue;
      changed.push([sibling, sibling.inert]);
      sibling.inert = true;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      changed.forEach(([element, inert]) => { element.inert = inert; });
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const rows = list.current?.querySelectorAll("[role='option']");
    rows?.[Math.min(active, Math.max(0, rows.length - 1))]?.scrollIntoView({ block: "nearest" });
  }, [active, open, query, display]);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (focusNewPage.current) {
      focusNewPage.current = false;
      requestAnimationFrame(() => document.querySelector("[data-skip-target]")?.focus({ preventScroll: true }));
    }
    close(false);
  }, [pathname, close]);

  const apply = (patch) => window.dispatchEvent(new CustomEvent("rd:display", { detail: patch }));
  const jump = (id) => {
    if (typeof window.__rdScrollTo === "function") window.__rdScrollTo(id);
    else document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const navigate = useCallback((href) => {
    if (pathname === href || pathname === `${href}/`) {
      close(true);
      return;
    }
    focusNewPage.current = true;
    router.push(href);
  }, [close, pathname, router]);
  const copyLink = useCallback(async (url) => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(url);
      setFeedback("Link copied.");
    } catch {
      setFeedback("Could not copy the link. Check clipboard permission and try again.");
    }
  }, []);

  const items = useMemo(() => {
    const commands = [];
    if (isReader) {
      if (here) {
        const target = READER_TABS.find((tab) => tab.id === here);
        commands.push({
          id: "resume", group: "Where you stopped", label: "Back to where you stopped",
          hint: target?.hint || here, run: () => jump(here),
        });
        commands.push({
          id: "here-link", group: "Where you stopped", label: "Copy a link to this section",
          hint: `#${here}`, keepOpen: true,
          run: () => copyLink(`${window.location.origin}${window.location.pathname}#${here}`),
        });
      }
      SECTIONS.forEach(([id, label]) => commands.push({
        id: `go-${id}`, group: "Jump to", label, hint: "Reader section", run: () => jump(id),
      }));
      SURFACES.forEach(([key, label]) => commands.push({
        id: `theme-${key}`, group: "Reading surface", label: `${label} surface`,
        hint: display.theme === key ? "Current" : "Reading surface", run: () => apply({ theme: key }),
      }));
      SIZES.forEach(([key, label]) => commands.push({
        id: `size-${key}`, group: "Text size", label: `${label} text`,
        hint: display.size === key ? "Current" : "Text size", run: () => apply({ size: key }),
      }));
      commands.push({
        id: "field", group: "Display",
        label: display.field === "quiet" ? "Full background field" : "Quiet background field",
        hint: "Animated ground", run: () => apply({ field: display.field === "quiet" ? "full" : "quiet" }),
      });
      commands.push({
        id: "sound", group: "Display", label: display.sound ? "Interface sound off" : "Interface sound on",
        hint: "Ticks on the controls", run: () => apply({ sound: !display.sound }),
      });
      commands.push({
        id: "ruler", group: "Display", label: display.ruler ? "Reading ruler off" : "Reading ruler on",
        hint: "A line under the pointer", run: () => apply({ ruler: !display.ruler }),
      });
    }
    PAGES.forEach(([href, label]) => commands.push({
      id: `page-${href}`, group: "Elsewhere", label, hint: href, run: () => navigate(href),
    }));
    // A ⌘K that finds a page but not a story is a page switcher. The stories
    // appear once something is typed, so the resting list stays a command list,
    // and the group says how old the index it came from is.
    const stories = storyRows(feed, query);
    const storyGroup = feed?.stamp ? `Stories · updated ${agesAgo(feed.stamp)}` : "Stories";
    stories.forEach((story) => commands.push({
      id: `story-${story.slug}`, group: storyGroup, label: story.title,
      hint: story.disciplines.length ? story.disciplines.join(" · ") : "Case study",
      run: () => navigate(story.href),
    }));
    commands.push({
      id: "share", group: "Clipboard", label: "Copy a link to this page", hint: "Clipboard", keepOpen: true,
      run: () => copyLink(window.location.href),
    });
    const q = query.trim().toLowerCase();
    return q ? commands.filter((item) => fuzzyMatch(`${item.label} ${item.hint}`.toLowerCase(), q)) : commands;
  }, [copyLink, display, feed, here, isReader, navigate, query]);

  const index = Math.min(active, Math.max(0, items.length - 1));
  const groups = [];
  items.forEach((item, i) => {
    const last = groups[groups.length - 1];
    if (!last || last.name !== item.group) groups.push({ name: item.group, rows: [] });
    groups[groups.length - 1].rows.push([i, item]);
  });
  const secrets = useMemo(() => (open && isReader ? foundCount() : 0), [isReader, open]);


  const run = (item) => {
    if (!item) return;
    item.run();
    if (item.keepOpen) {
      requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
    } else {
      close(!focusNewPage.current);
    }
  };

  const onKeyDown = (event) => {
    if (event.key === "Tab") {
      event.preventDefault();
      if (event.shiftKey && document.activeElement === input.current) closeButton.current?.focus();
      else if (!event.shiftKey && document.activeElement === closeButton.current) input.current?.focus();
      else if (event.shiftKey) input.current?.focus();
      else closeButton.current?.focus();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => (items.length ? (current + 1) % items.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => (items.length ? (current - 1 + items.length) % items.length : 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      run(items[index]);
    }
  };

  if (!open) return null;

  return (
    <div className="rd-palette" ref={overlay} onKeyDown={onKeyDown}>
      <button type="button" className="rd-palette-scrim" onClick={() => close(true)} tabIndex={-1} aria-label="Close the command palette" />
      <section className="rd-palette-panel" role="dialog" aria-modal="true" aria-label="Site commands">
        <input
          ref={input}
          type="search"
          role="combobox"
          value={query}
          onChange={(event) => { setQuery(event.target.value); setActive(0); }}
          placeholder="Find a page, story or command…"
          aria-label="Search site commands"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls="site-command-list"
          aria-activedescendant={items[index] ? `site-command-${items[index].id.replace(/[^a-z0-9-]/gi, "-")}` : undefined}
          autoComplete="off"
          spellCheck="false"
        />
        <div className="rd-palette-list" id="site-command-list" ref={list} role="listbox" aria-label="Matching commands">
          {groups.map((group) => (
            <Fragment key={group.name}>
              <div className="rd-palette-group" role="presentation" aria-hidden="true">{group.name}</div>
              {group.rows.map(([i, item]) => (
                <button
                  key={item.id}
                  type="button"
                  id={`site-command-${item.id.replace(/[^a-z0-9-]/gi, "-")}`}
                  role="option"
                  tabIndex={-1}
                  aria-selected={i === index}
                  data-active={i === index ? "true" : "false"}
                  onPointerEnter={() => setActive(i)}
                  onClick={() => run(item)}
                >
                  <span>{item.label}</span><em>{item.hint}</em>
                </button>
              ))}
            </Fragment>
          ))}
        </div>
        {!items.length && <p className="rd-palette-empty" role="status">Nothing matches “{query}”.</p>}
        <div className="rd-palette-foot">
          <span aria-hidden="true">↑ ↓ move · Enter open · Esc close · ⌘K / Ctrl+K</span>
          <span className="sr-only">Use the up and down arrows to select a command, Enter to run it, or Escape to close.</span>
          {feedback && <span className="rd-palette-feedback" role="status">{feedback}</span>}
          {feedState === "loading" && <span role="status">Reading the story index…</span>}
          {feedState === "error" && (
            <span role="status">Story index unavailable — the work page still lists every study.</span>
          )}
          {secrets > 0 && <span>{secrets} of {TOTAL} secrets found</span>}
          <button ref={closeButton} className="rd-palette-close" type="button" onClick={() => close(true)}>Close</button>
        </div>
      </section>
    </div>
  );
}
