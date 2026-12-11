import SmoothScroll from "../../components/SmoothScroll";
import Reader from "../reader";
import { FEED_TYPES } from "../../lib/feed";

// The long-form reader keeps its own address now that the creator home leads
// the site. Every content gate still reads app/reader.js where it lives.
export const metadata = {
  title: { absolute: "shycodelix — esports operations, production and content" },
  description:
    "Esports operations, production and content: nine years of customer-facing leadership, a Dota 2 squad through The International, and Avante Esports. Verified record, selected work and contact.",
  alternates: { canonical: "/reader-mode", types: FEED_TYPES },
};

export default function ReaderMode() {
  return (
    <SmoothScroll>
      <Reader />
    </SmoothScroll>
  );
}
