"use client";
import { editorialSections } from "../lib/editorial-index.js";
import HomeLedgerTrace from "./HomeLedgerTrace";

const SECTIONS = editorialSections();

/**
 * A compact editorial chapter ledger, pattern only from the reference
 * site. It lists local section anchors in order with original labels and
 * markers. Motion stays on and uses the shared tokens.
 */
export default function HomeChapterLedger() {
  return (
    <section className="ho-ledger" aria-label="Section ledger">
      <div className="ho-ledger-head">
        <span>Contents</span>
        <span>{SECTIONS.length} sections</span>
      </div>
      <ol className="ho-ledger-list">
        {SECTIONS.map((section) => (
          <li key={section.id}>
            <a href={`#${section.id}`} aria-label={`Jump to ${section.label}`}>
              <span className="ho-ledger-n" aria-hidden="true">{section.marker}</span>
              <span className="ho-ledger-label">{section.label}</span>
              <span className="ho-ledger-go" aria-hidden="true">↓</span>
            </a>
          </li>
        ))}
      </ol>
      <HomeLedgerTrace />
    </section>
  );
}
