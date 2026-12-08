import DesktopShell from "../../../components/desktop/DesktopShell";
import "../../desktop.css";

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
    // The chat window is the one piece of the desk that is a tool rather than a
    // toy, so it says so where a crawler reads it: free, no account, and the
    // address that opens it directly. `?win=freemilk` is the desk's own deep
    // link, not a second route.
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "FREEMILK_AI.EXE",
    description:
      "A free chat window in shycodelix OS: five personas over a rotating pool of free model endpoints, with a built-in responder that answers when no lane is reachable.",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Any",
    browserRequirements: "JavaScript enabled",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    url: "https://shy-jble.freemilk.app/os/desktop/?win=freemilk",
    // The two tools are parts of the desk, not three separate things a crawler
    // has to guess are related.
    isPartOf: { "@id": "https://shy-jble.freemilk.app/os/desktop#app" },
  },
  {
    // The arcade is the desk's other free interactive thing, and the one a
    // visitor is most likely to be sent a link to (`?win=snake` opens it), so it
    // is described the same way the chat window is rather than left as prose.
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "SNAKE_032.EXE",
    description:
      "A pixel Snake played on the desk's own grid, with a high-score wall that stays in the browser and never leaves it.",
    applicationCategory: "GameApplication",
    operatingSystem: "Any",
    browserRequirements: "JavaScript enabled",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    url: "https://shy-jble.freemilk.app/os/desktop/?win=snake",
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
