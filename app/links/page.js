import MotionField from "../../components/MotionField";
import Link from "next/link";
import Sprite from "../../components/Sprite";
import { icons, mascot } from "../sprites";
import { profile, avante, lookingFor } from "../data";
import { Button, Hairline } from "../../components/ShyUI";
import { SITE_URL } from "../../lib/site/canonical";
import "../shy.css";

export const metadata = {
  title: "Links",
  description: "Every shycodelix link in one place: streams, socials, tips and Avante Esports.",
  alternates: { canonical: "/links" },
  // A page-level `openGraph` replaces the layout's object rather than extending
  // it, so a page that names its own title and URL also has to name the card.
  openGraph: {
    title: "Links — shycodelix",
    description: "Every shycodelix link in one place: streams, socials, tips and Avante Esports.",
    url: "/links",
    siteName: "shycodelix",
    type: "website",
    images: [{ url: "/og/links.png", width: 1200, height: 630, alt: "shycodelix — every link in one place" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Links — shycodelix",
    description: "Every shycodelix link in one place: streams, socials, tips and Avante Esports.",
    images: ["/og/links.png"],
  },
};

const ext = { target: "_blank", rel: "noreferrer" };
const L = (g) => profile.links.filter((l) => l.group === g);
const mail = `mailto:${profile.email}`;

// The link page is the shortest address for this person, and this says so to a
// crawler: one stop from the reader, in the same shape as every study's trail.
const breadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Reader mode", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: "Links", item: `${SITE_URL}/links` },
  ],
};

export default function Links() {
  const tip = L("support").find((l) => l.label === "Tip me");

  return (
    <main id="content" data-skip-target tabIndex={-1} className="lb">
        <MotionField scene="links" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <div className="lb-card">
        <div className="lb-top">
          <span className="lb-chip">{profile.status}</span>
          <span className="lb-chip ghost">{profile.country}</span>
        </div>

        <div className="lb-id">
          <img className="lb-avatar" src="/photos/main.jpg" alt="shycodelix" width="96" height="96" />
          <div>
            <h1>{profile.name}</h1>
            <p>{profile.bio}</p>
          </div>
        </div>

        <Button href={`mailto:${profile.email}?subject=Let%27s%20work%20together`} tone="primary" size="block" data-cta="primary">
          <b>Open to work</b>
          <span>{lookingFor.role}</span>
        </Button>

        <p className="lb-lab">Live on all four, at the same time</p>
        <div className="lb-grid">
          {L("stream").map((l) => (
            <Button key={l.href} href={l.href}>
              <i className="lb-live-dot" aria-hidden="true" />{l.label}
            </Button>
          ))}
        </div>

        {tip && (
          <Button href={tip.href} tone="ghost" size="block">
            <span className="lb-tip-tag">Tip jar</span>
            <b>Send a tip</b>
            <span className="lb-tip-sub">One-off, no account needed. It pays for the next edit.</span>
          </Button>
        )}

        <p className="lb-lab">Follow</p>
        <div className="lb-grid two">
          {L("social").map((l) => (
            <Button key={l.href} href={l.href}>{l.label}</Button>
          ))}
        </div>

        <p className="lb-lab">Avante Esports</p>
        <Button href={avante.links[0].href} size="row">
          <Sprite art={icons.star} size={18} />
          Avante Esports
        </Button>
        <div className="lb-chips">
          {avante.links.map((l) => <a key={l.href} href={l.href} {...ext}>{l.label === "Discord" ? "Discord" : l.label}</a>)}
        </div>

        <p className="lb-lab">Verified profiles</p>
        <div className="lb-chips">
          {L("verified").map((l) => <a key={l.href} href={l.href} {...ext}>{l.label}</a>)}
        </div>
        <div className="lb-chips solid">
          {L("other").map((l) => <a key={l.href} href={l.href} {...ext}>{l.label}</a>)}
        </div>

        <Hairline className="lb-rule" />
        <div className="lb-foot">
          <Link href="/os/desktop">Desktop &rarr;</Link>
          <Link href="/">Reader mode &rarr;</Link>
          <a href={mail}>{profile.email}</a>
        </div>
        <p className="lb-also">also at <a href="mailto:shycodelix@gmail.com">shycodelix@gmail.com</a></p>

        <div className="lb-mark" aria-hidden="true">
          <Sprite art={mascot} size={40} />
          <span>shycodelix OS</span>
        </div>
      </div>
    </main>
  );
}
