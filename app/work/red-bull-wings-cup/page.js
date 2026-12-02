import CaseStudy from "../CaseStudy";

const title = "Red Bull Wings Cup 2026";
const description =
  "League operations, logistics and live event production for the Red Bull Wings Cup university qualifier at the University of Cebu, with event credits to Mineski Philippines, Red Bull and Webmasters Esports.";
const path = "/work/red-bull-wings-cup";

export const metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: {
    title: `${title} — case study`,
    description,
    url: path,
    siteName: "shycodelix",
    type: "article",
    locale: "en_PH",
    images: [{ url: "/og/red-bull-wings-cup.png", width: 1200, height: 630, alt: "Red Bull Wings Cup 2026 — University of Cebu qualifier, league operations and live production" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} — case study`,
    description,
    images: ["/og/red-bull-wings-cup.png"],
  },
};

export default function Page() {
  return <CaseStudy slug="red-bull-wings-cup" />;
}
