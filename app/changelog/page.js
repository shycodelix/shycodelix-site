import MotionField from "../../components/MotionField";
import Link from "next/link";
import { CHANGELOG } from "../../data/changelog";
import { SITE_URL } from "../../lib/site/canonical";
import "./changelog.css";

const description = "The public changelog for shycodelix: every feature, fix and absorbed piece, generated from the commits of the engine and site work.";

const structured = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      name: "Changelog — shycodelix",
      description,
      url: `${SITE_URL}/changelog`,
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Changelog", item: `${SITE_URL}/changelog` },
      ],
    },
  ],
};

export const metadata = {
  title: "Changelog",
  description,
  alternates: { canonical: "/changelog" },
  openGraph: {
    title: "Changelog — shycodelix",
    description,
    url: "/changelog",
    siteName: "shycodelix",
    type: "article",
    locale: "en_PH",
    images: [{ url: "/og/changelog.png", width: 1200, height: 630, alt: "Changelog — shycodelix" }],
  },
  twitter: { card: "summary_large_image", title: "Changelog — shycodelix", description, images: ["/og/changelog.png"] },
};

export default function ChangelogPage() {
  return (
    <main id="content" data-skip-target tabIndex={-1} className="cl-wrap">
        <MotionField scene="record" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured) }} />
      <div className="cl-in">
        <p className="cl-kicker">shycodelix / record</p>
        <h1>Changelog</h1>
        <p className="cl-lede">Every release note comes from the commits, not from memory. The same list the engine ships.</p>
        <p className="cl-cta">
          <a data-cta="primary" href="mailto:adam@glitch.inc?subject=Let%27s%20work%20together">start a project — adam@glitch.inc</a>
        </p>
        {CHANGELOG.map((release) => (
          <section key={release.name} className="cl-release">
            <h2>{release.name}</h2>
            {release.groups.map((group) => (
              <div key={group.title} className="cl-group">
                <h3>{group.title}</h3>
                <ul>
                  {group.items.map((item) => (
                    <li key={`${item.hash}-${item.text}`}><span>{item.text}</span> <code>{item.hash}</code></li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))}
        <footer className="cl-foot">
          <Link href="/">Reader mode</Link>
          <Link href="/work">Work</Link>
          <Link href="/os/desktop">Desktop</Link>
        </footer>
      </div>
    </main>
  );
}
