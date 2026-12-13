"use client";
/* --------------------------------------------------------------------------- 
   CornerBars — four bare corner labels, one per corner, no bar, no background.
   Top left `shy*` goes home; top right `work` is the work experience page;
   bottom left `lab` opens the Desktop OS at /os/desktop; bottom right `mail`
   is the contact line. Fixed on every route, over the page, never on the h1.
   --------------------------------------------------------------------------- */
import { usePathname } from "next/navigation";
import Link from "next/link";

export default function CornerBars() {
  const pathname = usePathname() || "/";
  return (
    <>
      <Link href="/" className="cb cb-tl" aria-label="shy* — home" aria-current={pathname === "/" ? "page" : undefined}>shy*</Link>
      <Link href="/work" className="cb cb-tr" aria-current={pathname.startsWith("/work") ? "page" : undefined}>work</Link>
      <Link href="/os/desktop" className="cb cb-bl" aria-current={pathname.startsWith("/os") ? "page" : undefined}>lab</Link>
      <a href="mailto:shycodelix@gmail.com" className="cb cb-br" aria-label="mail — contact">mail</a>
    </>
  );
}
