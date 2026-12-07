// Build-time card renderer. Produces public/og/<slug>.png for every entry in
// lib/cards.js, so the app never has to import next/og (which ships resvg,
// yoga and a font as Worker modules the Sites deployer rejects).
//
// Run directly:   node scripts/draw-cards.mjs
// Run via og-sync: node scripts/og-sync.mjs  (which calls this first)
import { writeFileSync, mkdirSync } from "node:fs";
import { caseStudyCard, desktopCard } from "./og-card.mjs";

// Card props, kept here (and only here) so the app's routes can stay tiny:
// they just serve the committed PNG. If a card's copy changes, change it here
// and run `node scripts/og-sync.mjs --write`.
const CARDS = {
  links: () => caseStudyCard({
    label: "Links", kicker: "One page for every link", title: "Links",
    stat: "12", statLabel: "streams, socials, tips and the team, in one place",
    meta: ["Verified profiles", "Avante Esports"], eyebrow: "Links / shycodelix",
    foot: "Open the page",
  }),
  os: () => caseStudyCard({
    label: "Avante Open World", kicker: "In the room", title: "Avante Open World",
    stat: "03", statLabel: "scenes on the live monitor, plus a model that talks",
    meta: ["A desk, a chat rail", "An aim trainer"], eyebrow: "The lab / shycodelix",
    foot: "Enter the room",
  }),
  "os-desktop": () => desktopCard(),
  work: () => caseStudyCard({
    label: "The index", kicker: "Selected work", title: "Seven case studies",
    stat: "07", statLabel: "In reading order",
    meta: ["Live events", "Esports operations", "Creator campaigns"],
    eyebrow: "Work / the index", foot: "Read the work index",
  }),
  avante: () => caseStudyCard({
    label: "AVANTE", kicker: "Founded 2020 — rebooted 2026", title: "Avante, twice",
    stat: "6 yrs", statLabel: "Built, absorbed into The Lootbox Agency, then rebuilt",
    meta: ["Cebu, Philippines", "Media & production", "Founder & CEO"],
  }),
  lilith: () => caseStudyCard({
    label: "lilith", kicker: "Creator and streamer edits", title: "Creator edits, in her voice",
    stat: "Range", statLabel: "Cosplay · highlights · gameplay",
    meta: ["Personality-led cuts", "Clove cosplay · Valorant", "The frame stays on the creator"],
  }),
  "pubg-mobile": () => caseStudyCard({
    label: "PUBG Mobile", kicker: "Tencent Games · VNG Corporation",
    title: "Short-form for the global feed", stat: "1 year",
    statLabel: "TikTok · Reels · Shorts",
    meta: ["Mar 2023 – Mar 2024", "PMGC and PMWI archive", "Vertical, phone-first"],
  }),
  "red-bull-wings-cup": () => caseStudyCard({
    label: "Wings Cup", kicker: "Red Bull — University of Cebu",
    title: "A campus qualifier, built to run", stat: "2026",
    statLabel: "League operations · live production",
    meta: ["University of Cebu", "Mineski · Red Bull · Webmasters", "Operations, logistics and floor"],
  }),
  "shycodelix-site": () => caseStudyCard({
    label: "This site", kicker: "Built in the open", title: "The portfolio is the case study",
    stat: "Two", statLabel: "One person, two voices",
    meta: ["Reader and desktop", "Export, contrast and motion", "Checked on every push"],
  }),
  ti11: () => caseStudyCard({
    label: "TI11", kicker: "BOOM Esports — Assistant Manager",
    title: "The International 2022", stat: "9–12th",
    statLabel: "Dota 2 world championship · $378,612",
    meta: ["Singapore", "Aug 2022 – Jan 2023", "Visas, travel, bootcamp"],
  }),
  "vcl-ph": () => caseStudyCard({
    label: "VCL-PH", kicker: "Abaddon Esports — Operations Director",
    title: "VCL Philippines", stat: "1st",
    statLabel: "Split 2 Open Qualifier, after a mid-season rebuild",
    meta: ["Valorant", "2024 season", "Head of Socials"],
  }),
};

// links stat: profile.links.length — read from data module at runtime.
try {
  const { profile } = await import("../app/data.js");
  if (profile?.links?.length) CARDS.links = () => caseStudyCard({
    label: "Links", kicker: "One page for every link", title: "Links",
    stat: String(profile.links.length), statLabel: "streams, socials, tips and the team, in one place",
    meta: ["Verified profiles", "Avante Esports"], eyebrow: "Links / shycodelix",
    foot: "Open the page",
  });
} catch (e) {
  // fall back to hardcoded 12 above
}

mkdirSync("public/og", { recursive: true });
let n = 0;
for (const [slug, render] of Object.entries(CARDS)) {
  const res = render();
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(`public/og/${slug}.png`, buf);
  n++;
  console.log(`draw-cards: ${slug}.png (${buf.length}b)`);
}
console.log(`draw-cards: ${n} cards written`);
