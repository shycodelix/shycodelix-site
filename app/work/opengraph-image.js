import { caseStudyCard } from "./og-card";

export const alt = "Selected work — seven case studies in reading order, from live events to creator campaigns";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

export default function Image() {
  return caseStudyCard({
    label: "The index",
    kicker: "Selected work",
    title: "Seven case studies",
    stat: "07",
    statLabel: "In reading order",
    meta: ["Live events", "Esports operations", "Creator campaigns"],
    eyebrow: "Work / the index",
    foot: "Read the work index",
  });
}
