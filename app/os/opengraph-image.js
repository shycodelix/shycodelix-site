import { caseStudyCard } from "../work/og-card";

export const alt = "The creator room — a desk, a live monitor running the Pixels-3 stream package, a chat rail and an aim trainer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

export default function Image() {
  return caseStudyCard({
    label: "Creator room",
    kicker: "In the room",
    title: "Creator room",
    stat: "03",
    statLabel: "scenes on the live monitor, plus a model that talks",
    meta: ["A desk, a chat rail", "An aim trainer"],
    eyebrow: "The lab / shycodelix",
    foot: "Enter the room",
  });
}
