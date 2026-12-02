import { caseStudyCard } from "../og-card";

export const alt =
  "Red Bull Wings Cup 2026 case study — University of Cebu qualifier, league operations and live production";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

export default function Image() {
  return caseStudyCard({
    label: "Wings Cup",
    kicker: "Red Bull — University of Cebu",
    title: "A campus qualifier, built to run",
    stat: "2026",
    statLabel: "League operations · live production",
    meta: ["University of Cebu", "Mineski · Red Bull · Webmasters", "Operations, logistics and floor"],
  });
}
