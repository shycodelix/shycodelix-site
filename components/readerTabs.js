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

const SECTION_TAB = {
  work: "work",
  skills: "work",
  verified: "work",
  experience: "work",
  career: "work",
  about: "about",
  avante: "about",
  setup: "about",
  lab: "lab",
  contact: "lab",
};

/** Which destination a section belongs to. */
export function tabForSection(id) {
  return SECTION_TAB[id] || "work";
}

let activeTab = "work";

function root() {
  return typeof document === "undefined" ? null : document.querySelector(".page.rd");
}

/** Publish the current destination on the page root. */
export function syncReaderTab(tab) {
  if (tab && READER_TABS.some((item) => item.id === tab)) activeTab = tab;
  const host = root();
  if (host) host.setAttribute("data-rd-tab", activeTab);
  return activeTab;
}

/** Move to a destination and publish it. */
export function setReaderTab(tab) {
  if (!tab || !READER_TABS.some((item) => item.id === tab) || tab === activeTab) {
    syncReaderTab();
    return;
  }
  activeTab = tab;
  syncReaderTab();
}
