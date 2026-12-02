import CaseStudy from "../CaseStudy";

const title = "lilith — creator and streamer edits";
const description =
  "Personality-led short-form editing for streamer and creator lilith, spanning stream highlights, cosplay features and gameplay clips.";
const path = "/work/lilith";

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
    images: [{ url: "/og/lilith.png", width: 1200, height: 630, alt: "lilith — personality-led creator edits across cosplay, stream highlights and gameplay" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} — case study`,
    description,
    images: ["/og/lilith.png"],
  },
};

export default function Page() {
  return <CaseStudy slug="lilith" />;
}
