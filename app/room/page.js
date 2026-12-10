import CreatorRoom3D from "../../components/CreatorRoom3D";
import "./room.css";

export const metadata = {
  title: "The creator room — shy penthouse",
  description:
    "One room, first person, at eye height: real proportions, PBR surfaces, a window onto the shy district, a door you can push and five props that open work, about, lab, links and games.",
  alternates: { canonical: "/room" },
  openGraph: {
    title: "The creator room — shy penthouse",
    description: "The penthouse studio, walked in first person. Five props, five ways out of the room.",
    url: "/room",
    siteName: "shycodelix",
    type: "article",
    locale: "en_PH",
  },
};

export default function RoomPage() {
  return <CreatorRoom3D />;
}
