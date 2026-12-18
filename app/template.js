"use client";
/* A route change fades the page in with a small upward move.
   The links are ordinary anchors, so the scroll position stays honest —
   a new document starts at the top and Back restores what the browser saved.
   Prefetch on hover/focus makes the move start before the click lands. */

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

export default function Template({ children }) {
  const path = usePathname();
  const router = useRouter();
  const node = useRef(null);

  useEffect(() => {
    const el = node.current;
    // These pages choreograph their own entry. A second document fade
    // on hydration used to blank out already visible text.
    if (!el || path === "/" || /^\/work\/?$/.test(path)) return;
    el.animate(
      [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }],
      { duration: 380, easing: "ease-out" },
    );
  }, [path]);

  useEffect(() => {
    const warm = (event) => {
      const a = event.target.closest?.("a[href]");
      if (!a || a.hasAttribute("download") || a.target === "_blank" || a.origin !== window.location.origin) return;
      const url = a.pathname + a.search;
      if (url !== window.location.pathname + window.location.search) router.prefetch(url);
    };
    document.addEventListener("pointerenter", warm, true);
    document.addEventListener("focusin", warm, true);
    return () => {
      document.removeEventListener("pointerenter", warm, true);
      document.removeEventListener("focusin", warm, true);
    };
  }, [router]);

  return <div ref={node} className="rt" key={path}>{children}</div>;
}
