import Desktop from "../../../components/Desktop";
import "../../pixel-os.css";

export const metadata = {
  title: "Desktop",
  description:
    "shycodelix OS: an 8-bit desktop with pixel windows, a working terminal, Minesweeper, Snake, brick breaker and a chiptune player.",
  alternates: { canonical: "/os/desktop" },
  openGraph: {
    title: "Desktop — shycodelix OS",
    description: "shycodelix OS: an 8-bit desktop with pixel windows, a working terminal, Minesweeper, Snake, brick breaker and a chiptune player.",
    url: "/os/desktop",
    siteName: "shycodelix",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Desktop — shycodelix OS",
    description: "shycodelix OS: an 8-bit desktop with pixel windows, a working terminal, Minesweeper, Snake, brick breaker and a chiptune player.",
  },
};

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
