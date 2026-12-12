import Creator from "./creator";
import RouteEnter from "../components/RouteEnter";
import { FEED_TYPES } from "../lib/feed";

export const metadata = {
  title: { absolute: "shycodelix — video editing, talent management, creator" },
  description:
    "Short and long form that holds, creator rosters run end to end, and a live presence across five platforms. Featured work, the numbered capability matrix, the client roster and a direct line — plus the Desktop OS sandbox.",
  alternates: { canonical: "/", types: FEED_TYPES },
};

export default function Home() {
  return (
    <RouteEnter>
      <Creator />
    </RouteEnter>
  );
}
