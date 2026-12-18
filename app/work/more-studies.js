/* ---------------------------------------------------------------------------
   more-studies.js — the case studies the work index needs so every row it
   lists has a page behind it.

   Every paragraph is written from Andy's own record (role, organisation, the
   dates in data/resume.js). No metric is invented: a project that has no
   number yet carries a `(fill: numbers)` marker in this file, which the page
   renders as written, and the marker is the thing that gets replaced when the
   number arrives. A study with no photograph has no `lead` — the page draws a
   typographic plate instead of borrowing another org's frame.
   --------------------------------------------------------------------------- */
import { photoByName } from "../photo-set.js";

const leadFor = (name) => {
  const p = photoByName[name];
  return { src: p.src, srcSet: p.srcSet, alt: p.alt, ar: p.ar, focus: p.focus, width: p.width, height: p.height };
};

const frame = (name, caption) => {
  const p = photoByName[name];
  return { src: p.src, srcSet: p.srcSet, alt: p.alt, ar: p.ar, focus: p.focus, width: p.width, height: p.height, caption };
};

export const moreStudies = {
  acadarena: {
    slug: "acadarena",
    disciplines: ["Live / Events"],
    tags: ["Live Events", "Floor Ops", "Recap Cuts"],
    kicker: "Senior Event Marshal · Jun 2023 – Present",
    title: "AcadArena — the floor is the product",
    standfirst:
      "Tournament marshalling in the Play Team pool: participants, rule enforcement and floor support at the Alliance Games at CONQuest and the monthly Campus ACES.",
    meta: [
      ["Year", "2023 – present"],
      ["Client", "AcadArena"],
      ["Role", "Senior Event Marshal"],
      ["Check", "(fill: numbers) — events worked, players on the floor"],
    ],
    verify: { label: "CONQuest Festival 2023", href: "https://www.smxconventioncenter.com/events/conquest-festival-2023/" },
    sections: [
      {
        n: "01",
        h: "What the role actually is",
        p: [
          "A marshal is the person a bracket falls back on. When a team is late, a rule needs reading out loud, or a station needs a body in front of it, the floor calls the marshal. I worked that role across the Alliance Games at CONQuest 2023 and the monthly Campus ACES run.",
          "The work is equal parts rulebook and logistics: check-ins, station assignment, timing, escalation, and the hand-off to production when a match has to move.",
        ],
      },
      {
        n: "02",
        h: "What it taught the rest of the record",
        p: [
          "Floor work is where every later operations role got its habits: one owner per problem, a written run of show, and the assumption that something will go wrong on the day.",
          "(fill: numbers) — event count, player count and the recap cuts that came out of them belong here once the archive is counted.",
        ],
      },
    ],
  },

  abaddon: {
    slug: "abaddon",
    disciplines: ["Talent Management", "Video Edits"],
    tags: ["Socials", "Operations", "Brand Systems"],
    kicker: "Operations Director & Head of Socials · Dec 2022 – Apr 2023",
    title: "Abaddon Esports — one desk for ops and socials",
    standfirst:
      "Executive support to the CEO, daily operations and rosters, and the social, marketing and content output — under one title, because the org was small enough that they were one job.",
    meta: [
      ["Year", "2022 – 2023"],
      ["Client", "Abaddon Esports / Liz Avenue Management OPC"],
      ["Role", "Operations Director & Head of Socials"],
      ["Check", "(fill: numbers) — follower growth and campaign reach"],
    ],
    lead: leadFor("abaddon-4t1a0717.jpg"),
    sections: [
      {
        n: "01",
        h: "Ops and socials on the same desk",
        p: [
          "The roster, the schedule and the post are the same decision in a small org: a match move changes the content calendar, and a campaign needs the team in front of a camera on a day that already has a scrim in it. Holding both meant the calendar was decided once, not twice.",
        ],
      },
      {
        n: "02",
        h: "The social side",
        p: [
          "Led social media, marketing and content for the org: matchday posts, roster announcements, campaign work with partners, and the graphics pipeline that carried the brand across platforms.",
          "(fill: numbers) — follower count and campaign reach are Andy's to supply; no figure is invented here.",
        ],
      },
    ],
    gallery: [
      frame("abaddon-4t1a0719.jpg", "Abaddon Esports roster and staff, green screen shoot · 2022"),
      frame("abaddon-4t1a0720.jpg", "Abaddon Esports group portrait, green screen shoot · 2022"),
      frame("abaddon-4t1a0687.jpg", "shycodelix on the Abaddon Esports green screen shoot · 2022"),
      frame("abaddon-4t1a0700.jpg", "Abaddon Esports jacket back on the green screen shoot · 2022"),
    ],
  },

  lionne: {
    slug: "lionne",
    disciplines: ["Talent Management", "Live / Events"],
    tags: ["Team Ops", "Talent Management"],
    kicker: "COO & Team Manager · Jun 2022 – Aug 2022",
    title: "Lionne Esports — a short season, run properly",
    standfirst:
      "Daily operations and team logistics for a young org, and the link between players and the marketing, content and service partners around them.",
    meta: [
      ["Year", "2022"],
      ["Client", "Lionne Esports"],
      ["Role", "COO & Team Manager"],
      ["Check", "(fill: numbers) — roster size and events entered"],
    ],
    lead: leadFor("lionne-73_03856.jpg"),
    sections: [
      {
        n: "01",
        h: "Three months is still a season",
        p: [
          "A short tenure is not a small one. The job was the whole operating layer: schedule, logistics, player needs, and the partner conversations that keep a roster visible between matches.",
        ],
      },
      {
        n: "02",
        h: "The hand-off",
        p: [
          "What carried forward was the shape of the work: written scope, one point of contact, and a roster that knows what is happening next week.",
          "(fill: numbers) — roster size and events entered belong here when the record is counted.",
        ],
      },
    ],
    gallery: [
      frame("lionne-wacky-poster.jpg", "Lionne Esports WACKY poster · 2022"),
      frame("lionne-73_02560.jpg", "Lionne Esports ID portrait · 2022"),
      frame("lionne-73_03032.jpg", "Lionne Esports dark jersey portrait · 2022"),
      frame("lionne-img_4795.jpg", "Lionne Esports close-up portrait · 2022"),
    ],
  },

  polaris: {
    slug: "polaris",
    disciplines: ["Video Edits", "Talent Management"],
    tags: ["Social Media", "Campaigns"],
    kicker: "Social Media Manager · Jan 2022 – Apr 2022",
    title: "Polaris Esports — the feed as the front door",
    standfirst:
      "Brand strategy and social campaigns for an esports org, built to grow audience engagement and to put team results where people already are.",
    meta: [
      ["Year", "2022"],
      ["Client", "Polaris Esports"],
      ["Role", "Social Media Manager"],
      ["Check", "(fill: numbers) — engagement and reach"],
    ],
    sections: [
      {
        n: "01",
        h: "Strategy first, then posts",
        p: [
          "The feed was planned as a calendar rather than a reaction: matchdays, roster news, campaign beats and the community posts in between, so a quiet week still had something to say.",
        ],
      },
      {
        n: "02",
        h: "What it produced",
        p: [
          "Campaign planning, copy, and the content pipeline that carried team results to the audience that follows them.",
          "(fill: numbers) — follower growth and engagement rate are his to supply.",
        ],
      },
    ],
  },

  "drippy-lab": {
    slug: "drippy-lab",
    disciplines: ["Talent Management"],
    tags: ["Team Management", "Talent"],
    kicker: "VALORANT Team Manager",
    title: "Drippy Lab — a VALORANT roster, managed",
    standfirst:
      "Team management for a VALORANT squad: the schedule, the scrim block, the player needs and the paperwork that keeps a five-man roster together.",
    meta: [
      ["Year", "—"],
      ["Client", "Drippy Lab"],
      ["Role", "VALORANT Team Manager"],
      ["Check", "(fill: numbers) — matches played and roster moves"],
    ],
    sections: [
      {
        n: "01",
        h: "The job",
        p: [
          "A VALORANT team manager owns the parts of the week nobody streams: scrim bookings, review times, availability, and the conversation when a player needs something changed.",
          "This entry has no dates on the record yet, so it carries none here rather than a guessed season.",
        ],
      },
      {
        n: "02",
        h: "Open items",
        p: [
          "(fill: numbers) — the season, the roster and the results belong here once Andy supplies them.",
        ],
      },
    ],
  },

  "glitch-agency": {
    slug: "glitch-agency",
    disciplines: ["Talent Management"],
    tags: ["Talent Sourcing", "Onboarding"],
    kicker: "Talent Acquisition Agent SEA · Dec 2026 – Present",
    title: "Glitch Agency — sourcing creators across SEA",
    standfirst:
      "Talent acquisition for the South-East Asia market: finding creators, screening them against the brief, and getting them from first message to signed and onboarded.",
    meta: [
      ["Year", "2026 – present"],
      ["Client", "Glitch Agency"],
      ["Role", "Talent Acquisition Agent SEA"],
      ["Check", "(fill: numbers) — creators signed"],
    ],
    verify: { label: "Visit Glitch Agency", href: "https://glitch.inc/" },
    sections: [
      {
        n: "01",
        h: "Sourcing is a filter, not a list",
        p: [
          "The work starts with the brief: what the brand needs, what the audience will accept, and what the creator can actually deliver on a schedule. A long list is easy; a short list that survives the first call is the job.",
        ],
      },
      {
        n: "02",
        h: "Onboarding",
        p: [
          "From yes to first deliverable: the paperwork, the expectations, the content calendar and the one person the creator messages when something is unclear.",
          "(fill: numbers) — creators signed and campaigns staffed belong here.",
        ],
      },
    ],
  },

  axa: {
    slug: "axa",
    disciplines: ["Talent Management"],
    tags: ["Team Leadership", "Recruitment"],
    kicker: "Agency Unit Head · Nov 2026 – Present",
    title: "AXA Philippines — running an agency unit",
    standfirst:
      "An agency unit to build and lead: recruitment, onboarding, and the daily discipline that turns a group of advisors into a unit with a number to hit.",
    meta: [
      ["Year", "2026 – present"],
      ["Client", "AXA Philippines"],
      ["Role", "Agency Unit Head"],
      ["Check", "(fill: numbers) — unit size and production"],
    ],
    verify: { label: "About AXA Philippines", href: "https://www.axa.com.ph/about-us" },
    sections: [
      {
        n: "01",
        h: "Recruit, then keep",
        p: [
          "The recruitment is the easy half. The unit holds when the onboarding is real, the coaching is weekly, and the person new to the work knows exactly what a good week looks like.",
        ],
      },
      {
        n: "02",
        h: "The same shape as a roster",
        p: [
          "An agency unit and an esports roster are managed the same way: named owners, a visible calendar, honest feedback and a number that is written down.",
          "(fill: numbers) — unit size and production are his to supply.",
        ],
      },
    ],
  },

  clipfarm: {
    slug: "clipfarm",
    disciplines: ["Video Edits"],
    tags: ["Rust", "Tauri", "Video"],
    kicker: "The clipping studio · built in the open",
    title: "clipfarm — a studio for clips that travel",
    standfirst:
      "A desktop tool for turning long streams into vertical clips: cut, caption, reframe and export, with the desk plugins that make it a studio rather than a trimmer.",
    meta: [
      ["Year", "2026"],
      ["Client", "Own build"],
      ["Role", "Design and code"],
      ["Check", "Rust core, Tauri shell, free tooling only"],
    ],
    sections: [
      {
        n: "01",
        h: "Why build it",
        p: [
          "Short-form work at volume is a pipeline problem: the same reframe, the same caption style, the same export set, done hundreds of times. A tool that holds the pipeline is the difference between a batch and an evening.",
        ],
      },
      {
        n: "02",
        h: "What it is not",
        p: [
          "It is a working tool, not a product page. The desktop plugins are queued work: the Rust side has no compiler in the environment this copy was written in, so the plugin surface is described and not claimed as shipped.",
          "(fill: numbers) — clips exported belong here once the counter runs.",
        ],
      },
    ],
  },

  "reels-shorts": {
    slug: "reels-shorts",
    disciplines: ["Video Edits"],
    tags: ["Short-Form", "On Camera", "Retention"],
    kicker: "Reels and Shorts · @shycodelix",
    title: "Reels and Shorts — the vertical habit",
    standfirst:
      "The personal feed: vertical cuts written for the first second, captioned, and posted across Instagram, TikTok and YouTube Shorts on a cadence rather than in bursts.",
    meta: [
      ["Year", "2024 – now"],
      ["Client", "@shycodelix"],
      ["Role", "Edit, on camera, publish"],
      ["Check", "(fill: numbers) — total views across the three platforms"],
    ],
    sections: [
      {
        n: "01",
        h: "The format is the discipline",
        p: [
          "A short is decided in the first frame: the hook is written before the edit starts, the caption carries the joke the audio cannot, and the cut length is whatever the platform rewards rather than whatever the source allows.",
        ],
      },
      {
        n: "02",
        h: "What the numbers say",
        p: [
          "The four verified Shorts on the home page carry the counts as last read — 1,257+, 1,177+, 1,052+ and 352+ views. They are read from the record, never typed as a total here.",
          "(fill: numbers) — the all-time total belongs here when the three platforms are counted in one place.",
        ],
      },
    ],
  },
};

export const moreStudyOrder = [
  "acadarena",
  "abaddon",
  "lionne",
  "polaris",
  "drippy-lab",
  "glitch-agency",
  "axa",
  "clipfarm",
  "reels-shorts",
];
