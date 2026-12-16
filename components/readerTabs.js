/* ---------------------------------------------------------------------------
   The reader's three destinations, and the one channel that says which is on
   screen.

   The top rail owns the state. Everything that has to follow it — the canvas
   field, the section accents, the rail's own indicator — reads it from the
   page root's data-rd-tab attribute instead of subscribing, because the canvas
   wants the value once per frame, for free, not as an event.

   The sections keep their own order below the rail: a tab is a destination,
   not a hidden panel, so the reader can still scroll the whole record.
   --------------------------------------------------------------------------- */

export const READER_TABS = [
  { id: "work", index: "01", label: "work", hint: "selected work" },
  { id: "about", index: "02", label: "about", hint: "the record" },
  { id: "lab", index: "03", label: "lab", hint: "the lab" },
];

/* ---------------------------------------------------------------------------
   Every numbered heading in the page, in reading order, under the destination
   it belongs to.

   The three that open a destination carry its own number (01, 02, 03); the rest
   carry it as a sub-number (01.1, 01.2, …), so the sequence walks forward and
   never jumps. Nothing in the reader types one of these by hand: that is how
   `about` came to be stamped (03) under the 02 destination, `skills` (02) under
   the 01 one, `setup` (07) after no 06 at all, and `lab` with no number.

   The page order has to match: the work group, then about, then the lab.
   --------------------------------------------------------------------------- */
export const READER_SECTIONS = {
  work: { tab: "work", index: "01", label: "Selected work" },
  skills: { tab: "work", index: "01.1", label: "What I do" },
  career: { tab: "work", index: "01.2", label: "Teams and people" },
  verified: { tab: "work", index: "01.3", label: "Verified record" },
  experience: { tab: "work", index: "01.4", label: "Experience" },
  about: { tab: "about", index: "02", label: "The record" },
  avante: { tab: "about", index: "02.1", label: "Avante Esports" },
  setup: { tab: "about", index: "02.2", label: "Setup" },
  lab: { tab: "lab", index: "03", label: "The lab" },
  contact: { tab: "lab", index: "03.1", label: "Contact" },
};

/** The number a section carries, as its eyebrow writes it. */
export function sectionIndex(id) {
  return READER_SECTIONS[id]?.index || "";
}

/** The label beside that number. */
export function sectionLabel(id) {
  return READER_SECTIONS[id]?.label || "";
}

/** Which destination a section belongs to. */
export function tabForSection(id) {
  return READER_SECTIONS[id]?.tab || "work";
}

let activeTab = "work";
let written = "";

function root() {
  return typeof document === "undefined" ? null : document.querySelector(".page.rd");
}

/** Publish the current destination on the page root. */
export function syncReaderTab(tab) {
  if (tab && READER_TABS.some((item) => item.id === tab)) activeTab = tab;
  const host = root();
  // An attribute written with the value it already has still queues a mutation
  // record, and the kinetic beat listens for exactly that record — so the rail
  // observer calling setReaderTab with the destination it is already inside
  // re-masked every section on every IntersectionObserver tick, and the whole
  // page beat every 420 ms while the scroll never left one chapter. Same
  // value, no write; the beat fires when the destination actually turns.
  if (host && host.getAttribute("data-rd-tab") !== activeTab) host.setAttribute("data-rd-tab", activeTab);
  // The palette offers the way back, so the destination is kept for the visit
  // rather than the browsing session: a returning reader starts at the top.
  try {
    if (typeof window !== "undefined" && window.sessionStorage.getItem("rd-here") !== activeTab) {
      window.sessionStorage.setItem("rd-here", activeTab);
    }
  } catch {}
  return activeTab;
}

/** Move to a destination, publish it, and put it in the address.
 *
 *  `?section=<id>` is written with `replaceState` — one entry per destination,
 *  never a history item of its own — so a reader link shared mid-page opens on
 *  the chapter it was shared from. Written once per change, not once per
 *  observer tick: a marquee of address writes is an address that fights Back. */
export function setReaderTab(tab) {
  if (!tab || !READER_TABS.some((item) => item.id === tab) || tab === activeTab) {
    syncReaderTab();
    return;
  }
  activeTab = tab;
  syncReaderTab();
  try {
    if (typeof window === "undefined" || written === tab) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("section") !== tab) {
      url.searchParams.set("section", tab);
      history.replaceState(null, "", url);
    }
    written = tab;
  } catch {}
}
