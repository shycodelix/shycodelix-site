/* ---------------------------------------------------------------------------
   data/resume.js — the dated record, exactly as Andy gave it on 2026-12-11.

   Titles and dates are his words, untidied: a date that reads "Dec 2026 –
   Present" is the record, not a typo. The two entries with no dates are the
   ones he gave with no dates (Avante Esports, Drippy Lab), so they render with
   no date rather than a guess.
   --------------------------------------------------------------------------- */

export const profileLine = {
  names: ["Adam B. Aseniero", "Andrew Raphael", "@shycodelix"],
  places: ["Mandaue City", "Cebu City", "Philippines"],
  email: "shycodelix@gmail.com",
};

// The links, in the order the brief gives them: Instagram first because it is
// the primary video showcase.
export const socialLinks = [
  ["instagram", "https://www.instagram.com/shycodelix/"],
  ["tiktok", "https://www.tiktok.com/@.shycodelix"],
  ["youtube", "https://www.youtube.com/@shycodelix"],
  ["twitch", "https://twitch.tv/shycodelix"],
  ["kick", "https://kick.com/shycodelix"],
  ["facebook", "https://www.facebook.com/shycodelix/"],
];

// One row per role: [organisation, title, period]. A missing period is a role
// with no date on the record, and it renders as one line.
export const timeline = [
  ["Glitch Agency", "Talent Acquisition Agent SEA", "Dec 2026 – Present"],
  ["AXA Philippines", "Agency Unit Head", "Nov 2026 – Present"],
  ["Alorica · DoorDash account", "Operations Team Manager", "Nov 2025 – Aug 2026"],
  ["IntouchCX · Whatnot account", "SME", "Apr 2024 – Oct 2025"],
  ["AcadArena", "Senior Event Marshal", "Jun 2023 – Present"],
  ["VNG / Tencent Games · PUBG Mobile Esports", "Short-Form Video Editor", "Mar 2023 – Mar 2024"],
  ["Abaddon Esports / Liz Avenue Management OPC", "Operations Director & Head of Socials", "Dec 2022 – Apr 2023"],
  ["BOOM Esports", "Assistant Dota 2 Team Manager", "Aug 2022 – Jan 2023"],
  ["Lionne Esports", "COO & Team Manager", "Jun 2022 – Aug 2022"],
  ["Polaris Esports", "Social Media Manager", "Jan 2022 – Apr 2022"],
  ["Nooga Taxi", "Taxi Dispatching Specialist", "Jan 2021 – Jun 2022"],
  ["UNITY Productions", "Production Assistant", "Nov 2019 – Present"],
  ["Amazon Operation Services PH", "Customer Service Associate L2", "Oct 2018 – Feb 2022"],
  ["McDonald's PH", "Local Store Marketing Associate", "Oct 2017 – Apr 2018"],
  ["Gazoop Dispatch Solutions", "Technical Support Specialist", "Jun 2017 – Sep 2018"],
  ["Bertulfo-Piasidad Law Firm", "Assistant Secretary", "Sep 2014 – May 2015"],
  ["Avante Esports", "Founder & CEO", ""],
  ["Drippy Lab", "VALORANT Team Manager", ""],
];

// The three labelled numbered sections, absorbed from the reference's
// `versatility (01)` / `execution (02)` / `stewardship (03)`. The empty numbered
// slots after them are a design element on the reference, kept as one.
export const pillars = [
  {
    n: "01",
    label: "craft",
    body: "The edit is the product. Hooks that land in the first second, pacing that breathes, captions and sound that carry the joke — cut for the platform it ships to, exported in every aspect it needs.",
  },
  {
    n: "02",
    label: "rosters",
    body: "Creators and squads run like a floor: sourced, onboarded, scheduled and coached, with the brand fit decided before the paperwork and one person accountable for the whole deliverable.",
  },
  {
    n: "03",
    label: "presence",
    body: "On camera and behind the board — commentary, multistreaming across five platforms, and series built to recur rather than a one-off that ends with the stream.",
  },
];

export const emptySlots = ["04", "05", "06", "07", "08"];
