import Desktop from "../../../components/Desktop";
import "../../pixel-os.css";

const description =
  "shycodelix OS: an 8-bit desktop with pixel windows, a working terminal, Minesweeper, Snake, brick breaker and a chiptune player.";

export const metadata = {
  title: "Desktop",
  description,
  alternates: { canonical: "/os/desktop" },
  openGraph: {
    title: "Desktop — shycodelix OS",
    description,
    url: "/os/desktop",
    siteName: "shycodelix",
    type: "website",
    images: [{ url: "/og/os-desktop.png", width: 1200, height: 630, alt: "shycodelix OS — the 8-bit desktop" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Desktop — shycodelix OS",
    description,
    images: ["/og/os-desktop.png"],
  },
};

// The desktop is the third stop in the trail the room's rail draws: reader,
// creator room, desktop. A crawler reads it from the page, not from the rail.
const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "shycodelix OS",
    description: "An interactive 8-bit desktop with local tools, games and a terminal.",
    applicationCategory: "EntertainmentApplication",
    operatingSystem: "Any",
    browserRequirements: "JavaScript enabled",
    url: "https://shy-jble.freemilk.app/os/desktop",
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Reader mode", item: "https://shy-jble.freemilk.app/" },
      { "@type": "ListItem", position: 2, name: "Creator room", item: "https://shy-jble.freemilk.app/os" },
      { "@type": "ListItem", position: 3, name: "Desktop", item: "https://shy-jble.freemilk.app/os/desktop" },
    ],
  },
];

export default function OldDesktop() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <Desktop />
    </>
  );
}
