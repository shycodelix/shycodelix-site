import { caseStudyCard } from "../og-card";

export const alt =
  "lilith case study — personality-led creator edits across cosplay, stream highlights and gameplay";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

export default function Image() {
  return caseStudyCard({
    label: "lilith",
    kicker: "Creator and streamer edits",
    title: "Creator edits, in her voice",
    stat: "Range",
    statLabel: "Cosplay · highlights · gameplay",
    meta: ["Personality-led cuts", "Clove cosplay · Valorant", "The frame stays on the creator"],
  });
}
