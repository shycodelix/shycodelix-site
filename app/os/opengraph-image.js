import { caseStudyCard } from "../work/og-card";

export const alt = "Avante Open World — the shy district at golden hour, with the studio, the boulevard and the neon block";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

export default function Image() {
  return caseStudyCard({
    label: "Avante Open World",
    kicker: "In the room",
    title: "Avante Open World",
    stat: "03",
    statLabel: "scenes on the live monitor, plus a model that talks",
    meta: ["A desk, a chat rail", "An aim trainer"],
    eyebrow: "The lab / shycodelix",
    foot: "Enter the room",
  });
}
