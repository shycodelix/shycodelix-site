/* ---------------------------------------------------------------------------
   rows.js — the work index, as rows.

   Absorbed from the reference's `/work`: a row is the project name, the client
   under it, a small tag list, then `Case Study`. No images in the rows. The
   four filters are his, in his order; a row carries the lanes it belongs to.

   `code` is the small chip a case page shows — the reference's `(JM01)`. Ours
   are two letters for the client and `01` for the first project with them.
   --------------------------------------------------------------------------- */

import { newestWorkFirst } from "../../lib/work-chronology.js";

export const LANES = ["video edits", "talent management", "creator drops", "live / events"];

// The filter labels read as they are written in the reference, the filter keys
// are what a row carries and what `?lane=` holds.
export const FILTERS = [
  { key: "video edits", label: "Video Edits" },
  { key: "talent management", label: "Talent Management" },
  { key: "creator drops", label: "Creator Drops" },
  { key: "live / events", label: "Live / Events" },
];

export const WORK_ROWS = [
  {
    slug: "pubg-mobile",
    code: "PM01",
    name: "PUBG Mobile Esports short-form",
    client: "VNG / Tencent Games",
    tags: ["Short-Form Editing", "Pacing & Hooks", "Multi-Aspect Exports"],
    lanes: ["video edits"],
  },
  {
    slug: "acadarena",
    code: "AC01",
    name: "AcadArena event marshalling",
    client: "AcadArena",
    tags: ["Live Events", "Floor Ops", "Recap Cuts"],
    lanes: ["live / events"],
  },
  {
    slug: "abaddon",
    code: "AB01",
    name: "Abaddon Esports socials and ops",
    client: "Abaddon Esports",
    tags: ["Socials", "Operations", "Brand Systems"],
    lanes: ["talent management", "video edits"],
  },
  {
    slug: "ti11",
    code: "BM01",
    name: "BOOM Esports Dota 2",
    client: "BOOM Esports",
    tags: ["Team Management", "Content Cadence"],
    lanes: ["talent management", "live / events"],
  },
  {
    slug: "lionne",
    code: "LN01",
    name: "Lionne Esports",
    client: "Lionne Esports",
    tags: ["Team Ops", "Talent Management"],
    lanes: ["talent management"],
  },
  {
    slug: "polaris",
    code: "PL01",
    name: "Polaris Esports social media",
    client: "Polaris Esports",
    tags: ["Social Media", "Campaigns"],
    lanes: ["creator drops", "video edits"],
  },
  {
    slug: "avante",
    code: "AV01",
    name: "Avante Esports",
    client: "Avante Esports",
    tags: ["Founding", "Brand", "Talent"],
    lanes: ["talent management", "creator drops"],
  },
  {
    slug: "drippy-lab",
    code: "DR01",
    name: "Drippy Lab VALORANT",
    client: "Drippy Lab",
    tags: ["Team Management", "Talent"],
    lanes: ["talent management"],
  },
  {
    slug: "glitch-agency",
    code: "GL01",
    name: "Glitch Agency talent acquisition SEA",
    client: "Glitch Agency",
    tags: ["Talent Sourcing", "Onboarding"],
    lanes: ["talent management"],
  },
  {
    slug: "axa",
    code: "AX01",
    name: "AXA Philippines agency unit",
    client: "AXA Philippines",
    tags: ["Team Leadership", "Recruitment"],
    lanes: ["talent management"],
  },
  {
    slug: "shycodelix-site",
    code: "SR01",
    name: "Streamer Room and Desktop OS",
    client: "Own build",
    tags: ["Interactive", "3D", "Web"],
    lanes: ["creator drops"],
  },
  {
    slug: "clipfarm",
    code: "CF01",
    name: "clipfarm clipping studio",
    client: "Own build",
    tags: ["Rust", "Tauri", "Video"],
    lanes: ["video edits", "creator drops"],
  },
  {
    slug: "reels-shorts",
    code: "RS01",
    name: "Personal Reels and Shorts",
    client: "@shycodelix",
    tags: ["Short-Form", "On Camera", "Retention"],
    lanes: ["video edits", "creator drops"],
  },
  // The three the record already held. They keep a row so a page nobody links
  // to is not a page that exists: every study is reachable from the index.
  {
    slug: "vcl-ph",
    code: "VC01",
    name: "VCL Philippines — first to qualify",
    client: "Abaddon Esports",
    tags: ["Tournament Ops", "Qualification"],
    lanes: ["live / events"],
  },
  {
    slug: "red-bull-wings-cup",
    code: "RB01",
    name: "Red Bull Wings Cup",
    client: "Red Bull / University of Cebu",
    tags: ["League Operations", "Live Production"],
    lanes: ["live / events"],
  },
  {
    slug: "lilith",
    code: "LI01",
    name: "lilith — creator edits",
    client: "lilith",
    tags: ["Personality-Led Cuts", "Highlights"],
    lanes: ["video edits", "creator drops"],
  },
].sort((a, b) => newestWorkFirst(a.slug, b.slug));

export const rowOf = (slug) => WORK_ROWS.find((row) => row.slug === slug) || null;
