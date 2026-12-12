import DesktopShell from "../../../components/desktop/DesktopShell";
// The ported room-desktop windows (aim trainer, achievements, minesweeper) keep
// their own sheet; it is loaded before the desk's so the desk still wins.
import "../../creator-room.css";
import "../../pixel-os.css";
import "../../desktop.css";
import "../../editorial.css";

const description =
  "shycodelix OS: a macOS-shaped desktop on the site's own tokens — draggable windows, a dock, spotlight, a terminal, and a tool set that runs locally.";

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
    images: [{ url: "/og/os-desktop.png", width: 1200, height: 630, alt: "shycodelix OS — the desktop" }],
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
    "@id": "https://shy-jble.freemilk.app/os/desktop#app",
    name: "shycodelix OS",
    description: "An interactive desktop with real window management, local tools and a terminal.",
    applicationCategory: "EntertainmentApplication",
    operatingSystem: "Any",
    browserRequirements: "JavaScript enabled",
    url: "https://shy-jble.freemilk.app/os/desktop",
  },
  {
    // The desk's own deep link: `?app=` opens an app directly, so a share can
    // point at the tool rather than at the whole desktop.
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "shycodelix desk",
    description:
      "A macOS-shaped desktop drawn with the site's own design tokens: draggable windows, a menu bar, a dock, spotlight search, and seven apps that run locally — Files, Notes, Tools, Terminal, Activity, Studio and Settings.",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    browserRequirements: "JavaScript enabled",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    url: "https://shy-jble.freemilk.app/os/desktop",
    isPartOf: { "@id": "https://shy-jble.freemilk.app/os/desktop#app" },
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Reader mode", item: "https://shy-jble.freemilk.app/" },
      { "@type": "ListItem", position: 2, name: "Avante Open World", item: "https://shy-jble.freemilk.app/os" },
      { "@type": "ListItem", position: 3, name: "Desktop", item: "https://shy-jble.freemilk.app/os/desktop" },
    ],
  },
];

export default function OldDesktop() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <DesktopShell />
    </>
  );
}
