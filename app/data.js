import { newPortraits, newTeamPhotos, photoByName } from "./photo-set.js";

export const profile = {
  name: "shycodelix",
  status: "Open to work",
  country: "Philippines",
  base: "Cebu, Philippines",
  bio: "Esports operations manager, content producer and founder of Avante Esports.",
  tag: "shycodelix",
  email: "shycodelix@gmail.com",
  links: [
    { label: "Twitch", group: "stream", href: "https://twitch.tv/shycodelix" },
    { label: "TikTok", group: "stream", href: "https://www.tiktok.com/@.shycodelix" },
    { label: "Kick", group: "stream", href: "https://kick.com/shycodelix" },
    { label: "YouTube", group: "stream", href: "https://www.youtube.com/@shycodelix" },
    { label: "Facebook", group: "social", href: "https://www.facebook.com/shycodelix/" },
    { label: "Instagram", group: "social", href: "https://www.instagram.com/shycodelix/" },
    { label: "Tip me", group: "support", href: "https://www.streamelements.com/shycodelix/tip" },
    { label: "Steam", group: "other", href: "https://steamcommunity.com/id/shycodelix/" },
    { label: "FACEIT", group: "other", href: "https://faceit.com/en/players/shycodelix-" },
    { label: "Spotify", group: "other", href: "https://open.spotify.com/user/f1n8o3gbee19lcxwjhr1rozx7" },
    { label: "Apple Music", group: "other", href: "https://music.apple.com/profile/shyc0delix" },
    { label: "VLR.gg", group: "verified", href: "https://www.vlr.gg/player/35519/shycodelix", note: "Player profile" },
    { label: "Liquipedia", group: "verified", href: "https://liquipedia.net/dota2/BOOM_Esports", note: "BOOM Esports staff" },
    { label: "Konect", group: "verified", href: "https://konect.gg/shycodelix", note: "Link-in-bio profile" },
  ],
  source: "https://konect.gg/shycodelix",
};

// The short version a hiring manager or client needs in the first five seconds.
export const lookingFor = {
  role: "Video editing · Team management · Events production · Social media · Marketing",
  type: "Full-time or contract",
  place: "Cebu, Philippines · remote-friendly",
  start: "Available now",
  note: "Also taking on production, tournament operations and content retainers through Avante Esports.",
  roles: [
    { k: "Video editing", v: "Short-form at volume for PUBG Mobile Esports through VNG and Tencent, plus the Avante edits archive." },
    { k: "Team management", v: "Assistant manager of a Dota 2 squad through The International 2022; team manager of a 20-person customer service floor." },
    { k: "Events production", v: "Tournament marshalling at CONQuest and Campus ACES; production operations at regional conventions." },
    { k: "Social media & marketing", v: "Led social, brand and campaign work for Abaddon and Polaris Esports, and now for Avante." },
  ],
};

export const capabilities = [
  {
    k: "Team & programme operations",
    v: "Roster management, player welfare, contracts and logistics. Ran a Dota 2 squad through The International, plus boots-on-the-ground tournament marshalling at CONQuest and Campus ACES.",
    services: ["Roster management", "Player welfare", "Team logistics", "Tournament operations"],
  },
  {
    k: "Production & content",
    v: "Short-form editing at volume, show packaging and production direction. Broadcast graphics come from our creative director; I run the pipeline and the deliverable.",
    services: ["Short-form editing", "Show packaging", "Production direction", "Deliverable management"],
  },
  {
    k: "Brand, social & community",
    v: "Social strategy, campaign planning, community management and the unglamorous work of answering DMs. Grew and ran social for two esports organisations, and built Avante's visual system.",
    services: ["Social strategy", "Campaign planning", "Community management", "Visual systems"],
  },
  {
    k: "Customer-facing leadership",
    v: "Nine years across Amazon, IntouchCX and Alorica, up to team manager: metric coaching, onboarding, escalations and employee engagement.",
    services: ["Metric coaching", "Manager onboarding", "Escalation handling", "Employee engagement"],
  },
];

export const roles = [
  { game: "Valorant", roles: ["Controller", "Sentinel", "Duelist", "Initiator"] },
  { game: "Counter-Strike 2", roles: ["Rifle", "In-game Leader", "Support"] },
  { game: "Overwatch", roles: ["Damage", "Tank", "Support"] },
  { game: "Fortnite", roles: ["Support", "In-game Leader"] },
];

export const achievements = [
  {
    place: "1st",
    event: "VCL Philippines: Split 2 — Open Qualifiers",
    date: "Mar 2023",
    team: "Abaddon Esports",
    role: "Operations Director",
    note: "First team to qualify for the regular season.",
    tags: ["Tournament ops", "Qualification"],
    href: "https://www.vlr.gg/event/1505/challengers-league-philippines-split-2/open-qualifier",
    slug: "vcl-ph",
  },
  {
    place: "9–12th",
    event: "The International 2022 — Dota 2",
    date: "Oct 2022",
    team: "BOOM Esports",
    role: "Assistant Manager",
    note: "Ran squad logistics, visas and travel for the SEA champions through TI11 in Singapore. $378,612 result.",
    tags: ["Major", "Logistics", "Broadcast"],
    href: "https://liquipedia.net/dota2/The_International/2022",
    slug: "ti11",
  },
  {
    place: "6th",
    event: "VCL Philippines: Split 1 — Regular Season",
    date: "Feb 2023",
    team: "Abaddon Esports",
    role: "Operations Director",
    note: "Qualified for playoffs, then rebuilt the roster for the next split.",
    tags: ["Roster rebuild", "Playoffs"],
    href: "https://www.vlr.gg/event/1442/challengers-league-philippines-split-1/playoffs",
    slug: "vcl-ph",
  },
  {
    place: "1st",
    event: "GAMERS GALAXY: Dubai 2022 — Dota 2",
    date: "Mar 2022",
    team: "BOOM Esports",
    role: "Assistant Manager (joined Aug 2022)",
    note: "A Tier 1 title for the squad I went on to manage later that season.",
    tags: ["Tier 1 title", "Event ops"],
    href: "https://liquipedia.net/dota2/GAMERS_GALAXY/Invitational_Series/Dubai/2022",
  },
];

export const teams = [
  { org: "Avante Esports", role: "Founder & CEO", period: "2020 – 2022 · 2026 – now" },
  { org: "AcadArena", role: "Senior Marshal", period: "Jun 2023 – now" },
  { org: "Abaddon Esports", role: "Operations Director / Head of Socials", period: "Dec 2022 – Apr 2023" },
  { org: "BOOM Esports", role: "Assistant Manager, Dota 2", period: "Aug 2022 – Jan 2023" },
  { org: "Lionne Esports", role: "Chief Operating Officer", period: "Jun 2022 – Aug 2022" },
];

export const sensitivity = [
  ["Valorant", "0.29 @ 1600 DPI"],
  ["CS2 / Apex Legends", "0.92145892"],
  ["Overwatch 2", "3.07"],
  ["Roblox", "0.071"],
  ["PUBG", "33"],
];

export const sensitivityNote = {
  text: "Based on my CS2 sensitivity. When I change it, I convert the rest with",
  label: "this converter",
  href: "https://gamingsmart.com/mouse-sensitivity-converter/",
};

export const gear = {
  Peripherals: [
    ["Mouse", "Logitech G Pro X Superlight"],
    ["Mousepad", "Artisan Zero XL Soft"],
    ["Keyboard", "Royal Kludge RK61 (60%, wireless)"],
    ["Headphones", "Cooler Master MH752"],
    ["IEM", "KZ PR1"],
    ["Monitor", "ASUS VG248QE, 144Hz"],
    ["Webcam", "Logitech C922 Pro"],
    ["Microphone", "HyperX QuadCast S"],
    ["Controller", "Sony DualSense"],
  ],
  PC: [
    ["OS", "Windows 11"],
    ["CPU", "AMD Ryzen 5 5600X"],
    ["GPU", "Nvidia GeForce RTX 2060"],
    ["RAM", "16 GB (2×8) G.Skill Trident Z Neo 3600"],
    ["Motherboard", "Gigabyte B550M DS3H AC"],
    ["SSD", "1 TB Kingston Fury Renegade NVMe"],
    ["HDD", "1 TB Toshiba"],
    ["PSU", "Corsair CV550"],
    ["Case", "Fractal Design Meshify C"],
  ],
};

export const valorant = {
  mouse: [["DPI", "1600"], ["Sensitivity", "0.29"], ["Scoped sensitivity", "1"], ["Polling rate", "1000 Hz"], ["Raw input buffer", "On"]],
  crosshairCode:
    "0;c;1;s;1;P;c;1;u;000000FF;f;0;m;1;0l;5;0v;5;0a;1;0f;0;1l;5;1v;5;1g;1;1o;3;1a;1;1m;0;1e;2;S;c;6;t;000000FF;s;0.921;o;1",
  crosshair: [["Color", "Green"], ["Outlines", "On"], ["Center dot", "Off"], ["Inner lines", "5 long, 2 thick, 3 offset"], ["Outer lines", "5 long, 2 thick, 3 offset"], ["Firing error", "On (×2)"]],
  keybinds: [["Walk", "Shift"], ["Crouch", "Ctrl"], ["Jump", "Space"], ["Use object", "E"], ["Primary", "1"], ["Secondary", "2"], ["Melee", "3"], ["Spike", "4"], ["Ability 1", "Q"], ["Ability 2", "C"], ["Ability 3", "E"], ["Ultimate", "R"]],
  map: [["Orientation", "Rotate"], ["Minimap size", "1.102"], ["Minimap zoom", "0.9"], ["Vision cones", "On"], ["Region names", "Always"]],
};

export const experience = [
  { role: "Founder & CEO", org: "Avante Esports", period: "Aug 2026 – now", type: "Founder", place: "Cebu City", desc: "Rebooted the org I founded in 2020 after its Lootbox Agency chapter. Building a Filipino esports media and production outfit: production direction, tournament operations, a creator/editor pool, an editorial desk and community events." },
  { role: "Team Manager", org: "Alorica", period: "Nov 2025 – Aug 2026", type: "Full-time", place: "Cebu City", desc: "Managed daily performance and service quality for the DoorDash account. Coached agents using metric analysis, onboarded incoming managers and ran employee engagement and recognition programs." },
  { role: "Subject Matter Expert", org: "IntouchCX Philippines", period: "Apr 2024 – Oct 2025", type: "Full-time", place: "Cebu City", desc: "Floor support and email resolution for the Whatnot live shopping marketplace, covering buyer-seller operations, escalations and real-time agent guidance." },
  { role: "Video Editor", org: "VNG Corporation", period: "Mar 2023 – Mar 2024", type: "Part-time", place: "Remote", desc: "Edited short-form TikTok, Reels and YouTube Shorts content for PUBG Mobile Esports with Tencent Games and VNG." },
  { role: "Senior Marshal", org: "AcadArena", period: "Jun 2023 – Present", type: "Freelance", place: "Remote", desc: "Event marshal in the Play Team pool for tournaments such as the Alliance Games at CONQuest 2023 and the monthly Campus ACES, handling participants, rule enforcement and floor support." },
  { role: "Operations Director & Head of Socials", org: "Abaddon Esports / Liz Avenue Management OPC", period: "Dec 2022 – Apr 2023", type: "Full-time", place: "Cebu City", desc: "Executive support to the CEO, ran daily operations and rosters, and led social media, marketing and content." },
  { role: "Assistant Manager", org: "BOOM Esports", period: "Aug 2022 – Jan 2023", type: "Full-time", place: "Pampanga", desc: "Assistant Dota 2 team manager handling logistics, reporting, visas and international travel, and organized bootcamps ahead of The International 2022." },
  { role: "Chief Operating Officer", org: "Lionne Esports", period: "Jun 2022 – Aug 2022", type: "Full-time", place: "Mandaue City", desc: "Ran daily operations and team logistics, and linked players with marketing, content and service partners." },
  { role: "Social Media Manager", org: "Polaris Esports", period: "Jan 2022 – Apr 2022", type: "Full-time", place: "Cebu City", desc: "Led brand strategy and social campaigns to grow audience engagement and share team results." },
  { role: "Taxi Dispatching Specialist", org: "Nooga Taxi", period: "Jan 2021 – Jun 2022", type: "Part-time", place: "Remote", desc: "Remote dispatcher for Chattanooga, TN, coordinating fleets, routes and ride requests." },
  { role: "Production Assistant", org: "UNITY Productions", period: "Nov 2019 – Present", type: "Freelance", place: "Cebu City", desc: "Moved from esports event marshaling to leading production operations at regional conventions like ARCHcon 2019." },
  { role: "Customer Service Associate (L2)", org: "Amazon Operation Services Philippines", period: "Oct 2018 – Feb 2022", type: "Full-time", place: "Cebu City", desc: "Phone, chat and email support for Amazon UK, including Tier 2 delivery escalations and order management." },
  { role: "Local Store Marketing Associate", org: "McDonald's Philippines (Golden Arches Development Corp.)", period: "Oct 2017 – Apr 2018", type: "Full-time", place: "Cebu City", desc: "Ran store promotions and booked events such as birthday parties and corporate functions." },
  { role: "Technical Support", org: "Gazoop Dispatch Solutions", period: "Jun 2017 – Sep 2018", type: "Part-time", place: "Remote", desc: "Non-voice email and live chat support for dispatch software users." },
  { role: "Assistant Secretary", org: "Bertulfo-Piasidad Law Firm", period: "Sep 2014 – May 2015", type: "Part-time", place: "Cebu City", desc: "Handled calls, schedules, meeting minutes and notary and filing work for legal staff." },
];

// Career strip in reader mode. The new Drive photos come first; the old
// placeholders stay after them as the last-resort fallback.
const careerNew = [
  "abaddon-4t1a0717.jpg",
  "boom-bme01103.jpg",
  "lionne-73_03856.jpg",
  "lionne-wacky-poster.jpg",
  "abaddon-4t1a0687.jpg",
  "boom-bme01127.jpg",
].map((name) => {
  const photo = photoByName[name];
  return { ...photo, team: photo.label };
});

export const photos = [
  ...careerNew,
  { src: "/photos/lionne.jpg", ar: 0.667, team: "Lionne Esports", note: "2022", alt: "shycodelix in a black and white Lionne Esports jersey, arms crossed" },
  { src: "/photos/boom-team.jpg", ar: 1.776, team: "BOOM Esports", note: "2022 – 2023", alt: "BOOM Esports roster and staff posing together in white jerseys" },
  { src: "/photos/boom-solo.jpg", ar: 0.563, focus: "50% 20%", team: "BOOM Esports", note: "The International 2022", alt: "shycodelix leaning forward in a BOOM Esports jersey at the TI11 shoot" },
  { src: "/photos/abaddon-team.jpg", ar: 1.501, team: "Abaddon Esports", note: "2022 – 2023", alt: "Abaddon Esports team in purple and white jackets" },
  { src: "/photos/abaddon-solo.jpg", ar: 0.666, team: "Abaddon Esports", note: "Operations Director", alt: "shycodelix in a purple and white Abaddon Esports jacket" },
  { src: "/photos/studio.jpg", ar: 0.776, team: "Studio portrait", note: "Esports shoot", alt: "shycodelix in a black hooded jacket, arms crossed" },
];

// Photo folder: two tabs. "me" is only the frames I can verify are him.
export const archive = {
  me: [
    ...newPortraits,
    { src: "/photos/main.jpg", ar: 0.69, focus: "50% 22%", label: "Off-duty", note: "2024", alt: "Close-up selfie of shycodelix" },
    { src: "/photos/boom-solo.jpg", ar: 0.563, focus: "50% 20%", label: "BOOM Esports", note: "Pre-TI shoot · 2022", credit: "EZZ Studio", alt: "shycodelix leaning forward in a white BOOM Esports jersey at the TI11 shoot" },
    { src: "/photos/archive/me-studio-01.webp", ar: 0.776, focus: "50% 18%", label: "Studio", note: "2022", alt: "shycodelix in a black jacket, arms crossed, studio backdrop" },
    { src: "/photos/archive/me-abaddon-01.webp", ar: 0.666, focus: "50% 24%", label: "Abaddon Esports", note: "2022", alt: "shycodelix in a purple and white Abaddon Esports jacket on a green screen" },
  ],
  team: [
    ...newTeamPhotos,
    { src: "/photos/archive/team-abaddon-01.webp", ar: 1.5, focus: "50% 32%", label: "Abaddon Esports", note: "Roster & staff · 2022", credit: "Green screen shoot", alt: "Abaddon Esports roster and staff posing on a green screen in purple jackets" },
    { src: "/photos/archive/team-abaddon-02.webp", ar: 1.5, focus: "50% 32%", label: "Abaddon Esports", note: "Roster & staff · 2022", credit: "Green screen shoot", alt: "Abaddon Esports team group photo on a green screen" },
    { src: "/photos/archive/team-boom-01.webp", ar: 1.776, focus: "50% 32%", label: "BOOM Esports", note: "Pre-TI shoot · 2022", credit: "EZZ Studio", alt: "BOOM Esports team gathered in white jerseys in a studio" },
    { src: "/photos/archive/team-boom-02.webp", ar: 1.776, focus: "50% 32%", label: "BOOM Esports", note: "Pre-TI shoot · 2022", credit: "EZZ Studio", alt: "BOOM Esports players huddled arm in arm with heads down" },
    { src: "/photos/archive/team-boom-03.webp", ar: 1.776, focus: "50% 32%", label: "BOOM Esports", note: "Pre-TI shoot · 2022", credit: "EZZ Studio", alt: "BOOM Esports players huddled together laughing" },
    { src: "/photos/archive/team-boom-04.webp", ar: 1.776, focus: "50% 32%", label: "BOOM Esports", note: "Pre-TI shoot · 2022", credit: "EZZ Studio", alt: "BOOM Esports lineup standing in a row on a white studio floor" },
    { src: "/photos/archive/team-boom-05.webp", ar: 1.776, focus: "50% 32%", label: "BOOM Esports", note: "Pre-TI shoot · 2022", credit: "EZZ Studio", alt: "BOOM Esports group photo in dark navy jerseys" },
    { src: "/photos/archive/team-boom-06.webp", ar: 1.776, focus: "50% 32%", label: "BOOM Esports", note: "Pre-TI shoot · 2022", credit: "EZZ Studio", alt: "BOOM Esports lineup seen from behind with player names on jerseys" },
  ],
};

export const avante = {
  name: "Avante Esports",
  tagline: "Filipino esports media and production, built to move forward.",
  role: "Founder & CEO",
  founded: "2020",
  rebooted: "August 2026",
  base: "Cebu, Philippines",
  intro:
    "Avante Esports is a Filipino esports media and production outfit, founded in Cebu in 2020 and rebooted in August 2026. We build the parts of an esports event that people actually see and remember — the broadcast, the graphics, the story around it, and the community that shows up for it.",
  about:
    "The org started in 2020 on the local tournament floor. In 2022 it was absorbed in a merger that became The Lootbox Agency, and when that chapter closed in 2023 the Avante name went quiet. It came back in August 2026 as a media and production outfit, run by shycodelix, with a small crew of editors, casters and tournament staff who were already doing the work under other banners.",
  history: [
    { when: "2020", what: "Founded in Cebu by shycodelix and a crew from the local tournament floor." },
    { when: "2022", what: "Absorbed in a merger that became The Lootbox Agency." },
    { when: "2023", what: "The Lootbox chapter closed. Avante went inactive." },
    { when: "Aug 2026", what: "Rebooted as an esports media and production outfit." },
  ],
  motto: "Cebu-born. Esports-driven. Always moving forward.",
  what: [
    { k: "Production & show packaging", v: "Overlays, replay packages and show packaging for tournaments, watch parties and community events, directed by our creative director." },
    { k: "Tournament operations", v: "Rulebooks, brackets, scheduling, officiating and floor operations for grassroots and mid-size competitive events." },
    { k: "Talent & creator management", v: "Casters, hosts and creators matched to a show, with the paperwork and scheduling handled." },
    { k: "Content & editor pool", v: "Short-form editing retainers that turn stream VODs into clips that travel across TikTok, Reels and Shorts." },
    { k: "Editorial newsroom", v: "Coverage of the Philippine esports scene: results, community stories and the people behind them." },
  ],
  how: [
    { k: "Fixed scope, fixed rate card", v: "Every engagement starts with a written deliverable list and a rate, not an estimate that moves." },
    { k: "Two revision rounds", v: "Included in the quote. Anything after that is a new line item, agreed before we start." },
    { k: "Crew confirmed before lock", v: "Nobody gets promised to a client until they've confirmed availability in writing." },
    { k: "One point of contact", v: "You talk to one person who is accountable for the whole deliverable, not a group chat." },
  ],
  roadmap: [
    { when: "2027 · H1", what: "Formalising Avante as a registered production outfit and publishing our service packages and rate cards." },
    { when: "2027 · H1", what: "One flagship community tournament, fully produced in-house from rulebook to broadcast." },
    { when: "2027 · H2", what: "Scaling the creator/editor pipeline into standing retainers for partner streamers." },
    { when: "2027 · H2", what: "An Avante apparel line through print-on-demand and a local jersey partner, with no inventory risk." },
    { when: "2027 · H2", what: "Extending live production into our own event formats once the core service work is steady." },
  ],
  facts: [
    ["Founded", "2020, Cebu"],
    ["Rebooted", "August 2026"],
    ["Run by", "shycodelix, Founder & CEO"],
    ["Creative direction", "In-house"],
    ["Focus", "Esports media & production"],
    ["Working with", "Brands, teams, tournament organisers"],
  ],
  credit: {
    role: "Creative direction",
    note: "Broadcast graphics and the Avante visual system are made by our creative director, credited on request.",
  },
  cta: {
    label: "Work with Avante",
    subject: "Avante Esports — project enquiry",
    email: "avanteesports@gmail.com",
    cc: "shycodelix@gmail.com",
  },
  links: [
    { label: "Facebook", href: "https://www.facebook.com/avanteesports.gg" },
    { label: "Instagram", href: "https://www.instagram.com/avanteesports.gg/" },
    { label: "TikTok", href: "https://www.tiktok.com/@avanteesports.gg" },
    { label: "Threads", href: "https://www.threads.com/@avanteesports.gg" },
    { label: "Discord", href: "https://discord.gg/YjEVdVfAjc" },
  ],
};

export const avanteMail =
  `mailto:${avante.cta.email}?cc=${avante.cta.cc}&subject=${encodeURIComponent(avante.cta.subject)}`;

// Stream schedule: add entries like { day: "Mon", time: "8 PM", game: "Valorant" }
export const schedule = [];
