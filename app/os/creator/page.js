import DesktopShell from "../../../components/desktop/DesktopShell";
import { SITE_URL } from "../../../lib/site/canonical";
import "../../creator-room.css";
import "../../pixel-os.css";
import "../../desktop.css";
import "../../editorial.css";

/* The creator room, on its own address so a desktop window can hold it and a
   visitor can still open it directly. The window frames it; the page is the
   room. */
export const metadata = {
  title: "Creator room — shycodelix",
  description: "The studio: the desk, the setup and the room the stream runs from.",
  alternates: { canonical: "/os/creator" },
  robots: { index: false, follow: true },
  openGraph: {
    title: "Creator room — shycodelix",
    description: "The studio: the desk, the setup and the room the stream runs from.",
    url: "/os/creator",
    siteName: "shycodelix",
    type: "website",
    images: [{ url: "/og/os-desktop.png", width: 1200, height: 630, alt: "shycodelix OS — the creator room" }],
  },
};

// The trail a crawler reads here is the one a visitor walks.
const breadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "shycodelix", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: "Desktop", item: `${SITE_URL}/os/desktop` },
    { "@type": "ListItem", position: 3, name: "Creator room", item: `${SITE_URL}/os/creator` },
  ],
};

export default function CreatorPage() {
  // The same shell as /os/desktop, opened on the creator window. The menu bar,
  // the dock and the window manager are one component; neither page copies the
  // other.
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <DesktopShell initialApp="creator" />
    </>
  );
}
