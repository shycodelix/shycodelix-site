import Link from "next/link";
import Sprite from "../components/Sprite";
import { icons } from "./sprites";
import { caseStudies, caseStudyOrder } from "./work/case-studies";

export const metadata = {
  title: "This page escaped the taskbar",
  // A 404 is not a page to index, but its links are worth following.
  robots: { index: false, follow: true },
};

export default function NotFound() {
  // Three stories and the two other surfaces: a broken link is a detour, not a
  // wall, and the dialog still says exactly what happened.
  const picks = caseStudyOrder.slice(0, 3).map((slug) => ({
    slug,
    title: caseStudies[slug]?.title || slug,
  }));

  return (
    <main className="lost">
      <div className="lost-win" role="dialog" aria-label="Page not found">
        <div className="lost-bar">
          <Sprite art={icons.danger} size={16} />
          <span>Shycodelix.exe — Application Error</span>
        </div>
        <div className="lost-body">
          <h1 className="lost-title">This page escaped the taskbar.</h1>
          <p className="note">
            Either the link is wrong, or I deleted the file and forgot to tell anyone. Both are plausible.
          </p>
          <p className="lost-code">ERROR 404 — FILE_NOT_FOUND</p>
          <div className="lost-actions">
            <Link className="btn primary" href="/">Back to the reader</Link>
            <Link className="btn" href="/work">See the work</Link>
          </div>
          {picks.length > 0 && (
            <>
              <p className="lost-hint" id="lost-picks">Or pick up one of these:</p>
              <ul className="lost-list" aria-labelledby="lost-picks">
                {picks.map((study) => (
                  <li key={study.slug}>
                    <Link href={`/work/${study.slug}`}>{study.title}</Link>
                  </li>
                ))}
                <li><Link href="/os/desktop/">Desktop OS</Link></li>
                <li><Link href="/links">Links</Link></li>
              </ul>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
