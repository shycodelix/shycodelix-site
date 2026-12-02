import { caseStudyCard } from "../og-card";

export const alt =
  "PUBG Mobile Esports case study — short-form editing across TikTok, Reels and Shorts, 2023 to 2024";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

export default function Image() {
  return caseStudyCard({
    label: "PUBG Mobile",
    kicker: "Tencent Games · VNG Corporation",
    title: "Short-form for the global feed",
    stat: "1 year",
    statLabel: "TikTok · Reels · Shorts",
    meta: ["Mar 2023 – Mar 2024", "PMGC and PMWI archive", "Vertical, phone-first"],
  });
}
