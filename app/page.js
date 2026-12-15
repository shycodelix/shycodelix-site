import HomeView from "../components/HomeView";
/* The home's measured layer, after the shared editorial sheet. `/` is the
   full editorial home: the kinetic collage hero, statement with inline media,
   play strip, featured work rows, orange what-i-do rows, black clients band
   and closing/footer. It scrolls natively — no Lenis/ScrollTrigger wrapper —
   so a wheel event goes straight to the browser and no animation ticker runs
   on the main thread when the page is at rest. */
import "./home.css";
import { FEED_TYPES } from "../lib/feed";

export const metadata = {
  title: { absolute: "shycodelix — esports operations, production and content" },
  description:
    "Esports operations, production and content: nine years of customer-facing leadership, a Dota 2 squad through The International, and Avante Esports. Verified record, selected work and contact.",
  alternates: { canonical: "/", types: FEED_TYPES },
  openGraph: {
    title: "shycodelix — esports operations, production and content",
    description:
      "Nine years of customer-facing leadership, a Dota 2 squad through The International, and Avante Esports. Verified record, selected work and contact.",
    url: "/",
    siteName: "shycodelix",
    type: "profile",
    images: [{ url: "/og/shycodelix-site.png", width: 1200, height: 630, alt: "shycodelix — esports operations, production and content" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "shycodelix — esports operations, production and content",
    description:
      "Nine years of customer-facing leadership, a Dota 2 squad through The International, and Avante Esports. Verified record, selected work and contact.",
    images: ["/og/shycodelix-site.png"],
  },
};

export default function Home() {
  return <HomeView />;
}
