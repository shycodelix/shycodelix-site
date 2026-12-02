import { caseStudyCard } from "../og-card";

export const alt =
  "shycodelix-site case study — one portfolio in two voices, checked by its own CI on every push";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

export default function Image() {
  return caseStudyCard({
    label: "This site",
    kicker: "Built in the open",
    title: "The portfolio is the case study",
    stat: "Two",
    statLabel: "One person, two voices",
    meta: ["Reader and desktop", "Export, contrast and motion", "Checked on every push"],
  });
}
