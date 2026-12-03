import { caseStudyCard } from "../work/og-card";
import { profile } from "../data";

export const alt = "shycodelix — every link in one place: streams, socials, tips and Avante Esports";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

export default function Image() {
  return caseStudyCard({
    label: "Links",
    kicker: "One page for every link",
    title: "Links",
    stat: String(profile.links.length),
    statLabel: "streams, socials, tips and the team, in one place",
    meta: ["Verified profiles", "Avante Esports"],
    eyebrow: "Links / shycodelix",
    foot: "Open the page",
  });
}
