import Creator from "./creator";
import { FEED_TYPES } from "../lib/feed";

export const metadata = {
  title: { absolute: "shycodelix — creator & ops lead" },
  description:
    "Short-form content that travels, esports rosters and tournaments run end to end, and the shows around them. Reels, portraits, services and a direct booking desk — plus the Desktop OS sandbox.",
  alternates: { canonical: "/", types: FEED_TYPES },
};

export default function Home() {
  return <Creator />;
}
