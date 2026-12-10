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
    images: [{ url: "/og/os.png", width: 1200, height: 630, alt: "The penthouse studio, walked in first person" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "The creator room — shy penthouse",
    description: "The penthouse studio, walked in first person. Five props, five ways out of the room.",
    images: ["/og/os.png"],
  },
};

// The room is one stop past the reader, and this says so to a crawler: the same
// trail the rail draws, in the same order.
const breadcrumb = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Reader mode", item: "https://shy-jble.freemilk.app/" },
        { "@type": "ListItem", position: 2, name: "The creator room", item: "https://shy-jble.freemilk.app/room" },
      ],
    },
    {
      // The room is a place, so it is described as one: a penthouse studio at
      // real proportions, with the district outside its window.
      "@type": "Place",
      name: "The creator room — shy penthouse",
      description:
        "A penthouse studio walked in first person: PBR surfaces, a window onto the shy district, and five props that open the rest of the site.",
      url: "https://shy-jble.freemilk.app/room",
    },
  ],
};

export default function RoomPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <CreatorRoom3D />
    </>
  );
}
