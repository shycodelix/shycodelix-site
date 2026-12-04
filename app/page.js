import SmoothScroll from "../components/SmoothScroll";
import Reader from "./reader";
import { FEED_TYPES } from "../lib/feed";

export const metadata = {
  title: { absolute: "shycodelix — esports operations, production and content" },
  description:
    "Esports operations, production and content: nine years of customer-facing leadership, a Dota 2 squad through The International, and Avante Esports. Verified record, selected work and contact.",
  alternates: { canonical: "/", types: FEED_TYPES },
};

export default function Home() {
  return (
    <SmoothScroll>
      <Reader />
    </SmoothScroll>
  );
}
