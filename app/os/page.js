import RoomGate from "../../components/RoomGate";
import "../creator-room.css";

export const metadata = {
  title: "Avante Open World",
  description:
    "Avante Open World: walk the shy district — a penthouse studio, a coastal boulevard and a neon city block — on the Avante Engine, with four seeded procedural districts around you, street contracts, heat, and a save that remembers the seed.",
  alternates: { canonical: "/os" },
  openGraph: {
    title: "Avante Open World — shy district",
    description:
      "Walk the district on Avante Engine: the studio, the boulevard and the block, a drivable coupe, two protagonists and a pause menu with a settings window.",
    url: "/os",
    siteName: "shycodelix",
    type: "article",
    locale: "en_PH",
    images: [{ url: "/og/os.png", width: 1200, height: 630, alt: "Avante Open World — the district at golden hour" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Avante Open World — shy district",
    description: "The studio, the boulevard and the block, walked in first person.",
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
        { "@type": "ListItem", position: 2, name: "Avante Open World", item: "https://shy-jble.freemilk.app/os" },
      ],
    },
    {
      // The four seeded districts are the thing this page is about; naming them
      // in the structured data is the difference between "a game" and "a place
      // with a penthouse, a boulevard and a block".
      "@type": "Place",
      name: "Avante Open World — the shy district",
      description: "Four seeded procedural districts around a walkable penthouse studio, coastal boulevard and neon city block.",
      url: "https://shy-jble.freemilk.app/os",
      containsPlace: [
        { "@type": "Place", name: "Penthouse studio", description: "The creator's desk, the radio and the rig." },
        { "@type": "Place", name: "Coastal boulevard", description: "Wet asphalt, palms, ambient traffic and the promenade." },
        { "@type": "Place", name: "Neon city block", description: "The strip, the kiosk and the mod bay." },
        { "@type": "Place", name: "Stunt ramp", description: "The north end launch, counted by the air contract." },
      ],
    },
  ],
};

export default function Lab() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <RoomGate />
    </>
  );
}
