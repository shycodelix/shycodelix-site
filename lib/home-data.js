/* ---------------------------------------------------------------------------
   home-data.js — the home's record.

   Every row comes from Andy's own material: the case-study files
   (app/work/case-studies.js, app/work/more-studies.js), the work rows
   (app/work/rows.js), the dated record (data/resume.js) and the site profile
   (app/data.js). Nothing here invents a number. A work whose case study has no
   measured result carries the literal marker `(fill: numbers)` in `metric`;
   that marker is for the data file, not for the rendered card.
   --------------------------------------------------------------------------- */

export const HOME_EMAIL = "shycodelix@gmail.com";

export const HOME_STATEMENT =
  "Esports operations manager, content producer and founder of Avante Esports. Nine years of customer-facing leadership across Amazon, IntouchCX and Alorica. Assistant manager of a BOOM Esports Dota 2 squad through The International 2022. Operations director and head of socials at Abaddon Esports. Senior event marshal at AcadArena. Short-form video editor for PUBG Mobile Esports through VNG and Tencent Games. Builder of the Streamer Room, the Desktop OS and clipfarm.";

export const HOME_WORKS = [
  {
    slug: "pubg-mobile",
    name: "PUBG Mobile",
    client: "VNG / Tencent Games",
    year: "2023–2024",
    copy: "Short-form edits across TikTok, Reels and Shorts for PUBG Mobile Esports, working with Tencent Games and VNG Corporation.",
    og: "/og/pubg-mobile.png",
    metric: "(fill: numbers)",
  },
  {
    slug: "acadarena",
    name: "AcadArena",
    client: "AcadArena",
    year: "2023–present",
    copy: "Senior event marshal in the Play Team pool at the Alliance Games at CONQuest and the monthly Campus ACES.",
    og: "/og/acadarena.png",
    metric: "(fill: numbers)",
  },
  {
    slug: "abaddon",
    name: "Abaddon",
    client: "Abaddon Esports",
    year: "2022–2023",
    copy: "Operations director and head of socials: daily operations and rosters, plus social, marketing and content.",
    og: "/og/abaddon.png",
    metric: "(fill: numbers)",
  },
  {
    slug: "ti11",
    name: "BOOM",
    client: "BOOM Esports",
    year: "2022–2023",
    copy: "Assistant manager for a Dota 2 squad through The International 2022: logistics, travel, visas and bootcamp.",
    og: "/og/ti11.png",
    metric: "9–12th · The International 2022",
  },
  {
    slug: "lionne",
    name: "Lionne",
    client: "Lionne Esports",
    year: "2022",
    copy: "COO and team manager: daily operations, team logistics, and the link between players and partners.",
    og: "/og/lionne.png",
    metric: "(fill: numbers)",
  },
  {
    slug: "polaris",
    name: "Polaris",
    client: "Polaris Esports",
    year: "2022",
    copy: "Social media manager: brand strategy, campaigns and the content calendar that carried team results.",
    og: "/og/polaris.png",
    metric: "(fill: numbers)",
  },
  {
    slug: "avante",
    name: "Avante Esports",
    client: "Avante Esports",
    year: "2020 · 2026",
    copy: "Founder and CEO. Founded in Cebu in 2020, rebooted in August 2026 as an esports media and production outfit.",
    og: "/og/avante.png",
    metric: "(fill: numbers)",
  },
  {
    slug: "drippy-lab",
    name: "Drippy Lab",
    client: "Drippy Lab",
    year: "—",
    copy: "VALORANT team manager: schedule, scrim block, player needs and the paperwork that keeps a roster together.",
    og: "/og/drippy-lab.png",
    metric: "(fill: numbers)",
  },
  {
    slug: "glitch-agency",
    name: "Glitch Agency",
    client: "Glitch Agency",
    year: "2026–present",
    copy: "Talent acquisition agent for South-East Asia: sourcing creators, screening them against the brief and onboarding.",
    og: "/og/glitch-agency.png",
    metric: "(fill: numbers)",
  },
  {
    slug: "axa",
    name: "AXA",
    client: "AXA Philippines",
    year: "2026–present",
    copy: "Agency unit head: recruitment, onboarding and the weekly coaching that turns a group into a unit.",
    og: "/og/axa.png",
    metric: "(fill: numbers)",
  },
  {
    slug: "shycodelix-site",
    name: "Streamer Room / Desktop OS",
    client: "Own build",
    year: "2026",
    copy: "The streamer room and desktop OS: an editorial reader, an eight-bit desktop and a room on one set of tokens.",
    og: "/og/shycodelix-site.png",
    metric: "(fill: numbers)",
  },
  {
    slug: "clipfarm",
    name: "clipfarm",
    client: "Own build",
    year: "2026",
    copy: "A desktop studio for vertical clips: cut, caption, reframe and export, built with a Rust core and Tauri shell.",
    og: "/og/clipfarm.png",
    metric: "(fill: numbers)",
  },
  {
    slug: "reels-shorts",
    name: "Reels and Shorts",
    client: "@shycodelix",
    year: "2024–present",
    copy: "Personal vertical cuts for Instagram, TikTok and YouTube Shorts, written for the first second and published on a cadence.",
    og: "/og/reels-shorts.png",
    metric: "(fill: numbers)",
  },
];

export const HOME_PILLARS = [
  {
    n: "01",
    label: "craft",
    body: "The edit is the product. Hooks that land in the first second, pacing that breathes, captions and sound that carry the joke — cut for the platform it ships to, exported in every aspect it needs.",
    items: [
      ["01.01", "Short-form editing"],
      ["01.02", "Show packaging"],
      ["01.03", "Production direction"],
      ["01.04", "Deliverable management"],
      ["01.05", "Pacing and hooks"],
      ["01.06", "Multi-aspect exports"],
    ],
  },
  {
    n: "02",
    label: "rosters",
    body: "Creators and squads run like a floor: sourced, onboarded, scheduled and coached, with the brand fit decided before the paperwork and one person accountable for the whole deliverable.",
    items: [
      ["02.01", "Roster management"],
      ["02.02", "Player welfare"],
      ["02.03", "Team logistics"],
      ["02.04", "Tournament operations"],
      ["02.05", "Talent sourcing"],
      ["02.06", "Onboarding"],
    ],
  },
  {
    n: "03",
    label: "presence",
    body: "On camera and behind the board — commentary, multistreaming across five platforms, and series built to recur rather than a one-off that ends with the stream.",
    items: [
      ["03.01", "Social strategy"],
      ["03.02", "Campaign planning"],
      ["03.03", "Community management"],
      ["03.04", "Visual systems"],
      ["03.05", "Metric coaching"],
      ["03.06", "Escalation handling"],
    ],
  },
];

export const HOME_CLIENTS = [
  "PUBG Mobile Esports",
  "Tencent Games",
  "VNG Corporation",
  "BOOM Esports",
  "Abaddon Esports",
  "AcadArena",
  "Lionne Esports",
  "Polaris Esports",
  "Avante Esports",
  "Drippy Lab",
  "Glitch Agency",
  "AXA Philippines",
  "Red Bull",
  "Mineski Philippines",
  "Webmasters Esports",
  "University of Cebu",
];
