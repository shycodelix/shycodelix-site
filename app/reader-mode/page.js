import SmoothScroll from "../../components/SmoothScroll";
import Reader from "../reader";
import { FEED_TYPES } from "../../lib/feed";

/* One home, two addresses. `/` mounts this page and is its canonical; this
   route is kept because it is in the sitemap, in the reader's own footer and in
   every link anyone saved, and it renders the same page rather than a second
   one. The export is static, where `redirect()` is not available: a canonical
   plus `noindex` gives crawlers one place and the reader the URL they have. */
export const metadata = {
  title: { absolute: "shycodelix — esports operations, production and content" },
  description:
    "Esports operations, production and content: nine years of customer-facing leadership, a Dota 2 squad through The International, and Avante Esports. Verified record, selected work and contact.",
  alternates: { canonical: "/", types: FEED_TYPES },
  robots: { index: false, follow: true },
};

export default function ReaderMode() {
  return (
    <SmoothScroll>
      <Reader />
    </SmoothScroll>
  );
}
