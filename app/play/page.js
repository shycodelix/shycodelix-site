import DesktopShell from "../../components/desktop/DesktopShell";
import { SITE_URL } from "../../lib/site/canonical";
// The editorial shell and the desk share one sheet order so the fourth corner
// label, `play`, lands on the same site, not a different product.
import "../creator-room.css";
import "../pixel-os.css";
import "../desktop.css";
import "../editorial.css";

const description =
  "shycodelix OS: the play surface. A glass desktop on the site's own tokens — draggable windows, a dock, spotlight, a terminal, and tools that run locally.";

export const metadata = {
  title: "Play — shycodelix OS",
  description,
  alternates: { canonical: "/play" },
  openGraph: {
    title: "Play — shycodelix OS",
    description,
    url: "/play",
    siteName: "shycodelix",
    type: "website",
    images: [{ url: "/og/os-desktop.png", width: 1200, height: 630, alt: "shycodelix OS — the desktop" }],
  },
  twitter: { card: "summary_large_image", title: "Play — shycodelix OS", description, images: ["/og/os-desktop.png"] },
};

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "shycodelix OS",
    description: "An interactive desktop with real window management, local tools and a terminal.",
    applicationCategory: "EntertainmentApplication",
    operatingSystem: "Any",
    url: `${SITE_URL}/play`,
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Play", item: `${SITE_URL}/play` },
    ],
  },
];

export default function PlayPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <DesktopShell initialLab />
    </>
  );
}
