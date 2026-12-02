import CaseStudy from "../CaseStudy";

const title = "PUBG Mobile Esports — global social campaign";
const description =
  "Short-form editing for PUBG Mobile Esports across TikTok, Reels and Shorts, working with Tencent Games and VNG Corporation from March 2023 to March 2024.";
const path = "/work/pubg-mobile";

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
    images: [{ url: "/og/pubg-mobile.png", width: 1200, height: 630, alt: "PUBG Mobile Esports — short-form editing across TikTok, Reels and Shorts, 2023 to 2024" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} — case study`,
    description,
    images: ["/og/pubg-mobile.png"],
  },
};

export default function Page() {
  return <CaseStudy slug="pubg-mobile" />;
}
