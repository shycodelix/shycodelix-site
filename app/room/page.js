import SandboxRoom from "../../components/sandbox/SandboxRoom";
import { SITE_URL } from "../../lib/site/canonical";
import "./room.css";

export const metadata = {
  title: "Room 07 — Streamer Room and Kanda Street sandbox",
  description:
    "The Streamer Room finished on MengTo Room 07's five skills: readable books, real cartridges and retro consoles, a moving station sign, working hotspots, and one exit door into the Kanda Street sandbox with a phone, a mission and a saved world.",
  alternates: { canonical: "/room" },
  openGraph: {
    title: "Room 07 — Streamer Room and Kanda Street sandbox",
    description: "Step out of Room 07 into Kanda Street: phone, mission, car and saved world.",
    url: "/room",
    siteName: "shycodelix",
    type: "article",
    locale: "en_PH",
    images: [{ url: "/og/os.png", width: 1200, height: 630, alt: "Room 07 and the Kanda Street sandbox" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Room 07 — Streamer Room and Kanda Street sandbox",
    description: "Step out of Room 07 into Kanda Street: phone, mission, car and saved world.",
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
        { "@type": "ListItem", position: 1, name: "Reader mode", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Room 07 — Streamer Room", item: `${SITE_URL}/room` },
      ],
    },
    {
      // The room is a place, so it is described as one: the streamer room and
      // the first street of the Kanda sandbox it opens into.
      "@type": "Place",
      name: "Room 07 — Streamer Room and Kanda Street sandbox",
      description:
        "A streamer room built on MengTo Room 07's five skills, with one exit door into a small saved open-world sandbox: Kanda Street, Meridian Plaza, Dock Market and Radio Row.",
      url: `${SITE_URL}/room`,
    },
  ],
};

export default function RoomPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <SandboxRoom />
    </>
  );
}
