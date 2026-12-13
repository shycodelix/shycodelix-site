import SmoothScroll from "../components/SmoothScroll";
import Reader from "./reader";
import { FEED_TYPES } from "../lib/feed";

/* The home is the reader. It was the home before 4680770 took it off `/`, it
   stayed at `/reader-mode/` afterwards, and the two addresses are one page
   again: this file mounts it at `/`, and `/reader-mode/` renders the same page
   under a canonical pointing here. (It cannot redirect: the site builds a
   static export, where `redirect()` is not reliable — see that file.) */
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
      <Reader />
    </SmoothScroll>
  );
}
