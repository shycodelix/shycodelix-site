"use client";
import { useEffect, useState } from "react";
import { editorialSections } from "../lib/editorial-index.js";

const SECTIONS = editorialSections();

/**
 * A quiet fixed section folio for the editorial home, adapted from the
 * reference chapter-index pattern (pattern only, no reference text, media,
 * code or link). It lists local anchors only and uses the active
 * section to show one marker at a time. Motion stays on and uses shared tokens.
 */
export default function HomeSectionFolio() {
  const [active, setActive] = useState(SECTIONS[0]?.id || "intro");

  useEffect(() => {
    const nodes = SECTIONS.map((section) => document.getElementById(section.id)).filter(Boolean);
    if (!nodes.length || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0 },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <nav className="ho-folio" aria-label="Section progress">
      <ol>
        {SECTIONS.map((section) => {
          const current = active === section.id;
          return (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                aria-label={section.label}
                aria-current={current ? "location" : undefined}
                data-active={current ? "true" : undefined}
              >
                <span className="ho-folio-n" aria-hidden="true">{section.marker}</span>
                <span className="ho-folio-label">{section.label}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
