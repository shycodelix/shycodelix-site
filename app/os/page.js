import { WORLD_TITLE } from "../../lib/penthouse/identity";
import WorldRedirect from "./WorldRedirect";
import { SITE_URL } from "../../lib/site/canonical";
import "../creator-room.css";
import "../shy.css";

/* The world route used to boot the game. It boots nothing now: it sends the
   visitor to the desktop, where the game lives in the Library, and the
   canonical says so, so a crawler indexes the desk and not a dead scene. */

export const metadata = {
  title: "Desktop — shycodelix OS",
  description:
    `The shycodelix desktop. Open ${WORLD_TITLE} from the Library to visit Kanda Skyhouse.`,
  alternates: { canonical: "/os" },
  robots: { index: false, follow: true },
  openGraph: {
    title: "Desktop — shycodelix OS",
    description: `Explore Kanda Skyhouse in ${WORLD_TITLE} from the desktop Library.`,
    url: "/os",
    siteName: "shycodelix",
    type: "website",
    images: [{ url: "/og/os-desktop.png", width: 1200, height: 630, alt: "shycodelix OS — the desktop" }],
  },
};

// The trail a crawler reads here is the one a visitor walks: the reader, then
// the desk the world's window lives on.
const breadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Reader mode", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: "Desktop", item: `${SITE_URL}/os/desktop` },
  ],
};

export default function Lab() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <WorldRedirect />
    </>
  );
}
