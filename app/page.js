import SmoothScroll from "../components/SmoothScroll";
import HomeView from "../components/HomeView";
/* The home's measured layer, after the shared editorial sheet. It sets the
   numbers read off yanxinzhang.com in refs/yxz-measured-1440.json. The reader
   stays mounted at /reader-mode/; `/` is the full editorial home with the
   hero, statement, play, featured work, what i do, clients and closing. */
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
  return (
    <SmoothScroll>
      <HomeView />
    </SmoothScroll>
  );
}
