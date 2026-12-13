"use client";
/* --------------------------------------------------------------------------- 
   CornerBars — four bare corner labels, one per corner, no bar, no background.
   Top left `shy*` goes home; top right `work` opens the work tabs; bottom
   left `lab` opens the Desktop OS at /os (instant route); bottom right
   `mail` is the contact line. Tabular type sitting over the page.
   --------------------------------------------------------------------------- */
import { usePathname } from "next/navigation";
import Link from "next/link";

export default function CornerBars() {
  const pathname = usePathname() || "/";
  const onDesk = pathname.startsWith("/os/desktop");
  // The home is the reader, and the reader carries its own rail — the
  // wordmark, `01 work / 02 about / 03 lab` and `selected work`. A second set
  // of corner labels over that rail is two navigations for one page.
  const onReader = pathname.startsWith("/reader-mode") || pathname === "/";
  if (onDesk || onReader) return null;
  return (
    <>
      <Link href="/" className="cb cb-tl" aria-label="shy* — home" aria-current={pathname === "/" ? "page" : undefined}>shy*</Link>
      <Link href="/work" className="cb cb-tr" aria-current={pathname.startsWith("/work") ? "page" : undefined}>work</Link>
      <Link href="/os" className="cb cb-bl" aria-current={pathname.startsWith("/os") ? "page" : undefined}>lab</Link>
      <a href="mailto:shycodelix@gmail.com" className="cb cb-br" aria-label="mail — contact">mail</a>
    </>
  );
}
