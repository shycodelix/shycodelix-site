"use client";

/* ---------------------------------------------------------------------------
   LicencesPanel — the one screen that answers "what is in this, and who owns it".

   One component, two houses: it is a sheet over the frozen world when the pause
   menu opens it, and a pane inside the desktop OS Settings window. Same rows,
   same wording, same order, because the grouping comes from the engine
   (`licences.js`) and the data from `licenses.json` at build time.

   No network call, no canvas: the list is a literal in the bundle, so it opens
   at the same speed the first time as the hundredth.
   --------------------------------------------------------------------------- */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  LICENCE_STATEMENT,
  EMPTY_STATE,
  allText,
  badgeFor,
  filterLicences,
  groupLicences,
  rowText,
} from "../packages/avante-engine/src/licences.js";
import licences from "../licenses.json";
import styles from "./LicencesPanel.module.css";

const ENTRIES = Array.isArray(licences?.entries) ? licences.entries : [];

export default function LicencesPanel({ onClose, onBack, title = "Licences", compact = false, autoFocus = true }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [copied, setCopied] = useState(null);
  const sheet = useRef(null);

  const shown = useMemo(() => filterLicences(ENTRIES, query), [query]);
  const groups = useMemo(() => groupLicences(shown), [shown]);

  useEffect(() => {
    if (autoFocus) sheet.current?.focus();
  }, [autoFocus]);

  const copy = useCallback(async (text, what) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      setCopied("blocked");
    }
  }, []);

  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      event.preventDefault();
      if (onBack) onBack();
      else onClose?.();
      return;
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "c" && selected) {
      const entry = ENTRIES.find((item) => item.id === selected);
      if (entry) {
        event.preventDefault();
        copy(rowText(entry, window.location.origin), entry.id);
      }
    }
  };

  const download = () => {
    const blob = new Blob([JSON.stringify(licences, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "licenses.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section
      className={`${styles.panel} ${compact ? styles.compact : ""}`}
      ref={sheet}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      aria-label={title}
      data-licences-root
    >
      <header className={styles.head}>
        <div>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.statement}>{licences ? LICENCE_STATEMENT : EMPTY_STATE}</p>
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.action} onClick={() => copy(allText(ENTRIES, window.location.origin), "all")}>
            {copied === "all" ? "Copied" : "Copy all"}
          </button>
          <button type="button" className={styles.action} onClick={download}>
            Download
          </button>
          {onClose ? (
            <button type="button" className={styles.close} onClick={onClose} aria-label="Close licences">
              ×
            </button>
          ) : null}
        </div>
      </header>

      <div className={styles.searchRow}>
        <input
          className={styles.search}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter by name or licence"
          aria-label="Filter the licence list"
        />
        <span className={styles.count} aria-live="polite">
          {shown.length} of {ENTRIES.length}
        </span>
      </div>

      <div className={styles.list}>
        {groups.length === 0 ? <p className={styles.empty}>{ENTRIES.length ? "Nothing matches that filter." : EMPTY_STATE}</p> : null}
        {groups.map((group) => (
          <div key={group.kind} className={styles.group}>
            <h3 className={styles.groupTitle}>{group.label}</h3>
            <ul className={styles.rows}>
              {group.entries.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    className={`${styles.row} ${selected === entry.id ? styles.rowOn : ""}`}
                    onClick={() => setSelected(entry.id)}
                    onDoubleClick={() => copy(rowText(entry, window.location.origin), entry.id)}
                  >
                    <span className={styles.name}>
                      {entry.name}
                      {copied === entry.id ? <em className={styles.copied}> copied</em> : null}
                    </span>
                    <span className={styles.badge} data-licence={entry.licence}>
                      {entry.licence} · {badgeFor(entry.licence)}
                    </span>
                    <span className={styles.copyright}>{entry.copyright}</span>
                    <span className={styles.meta}>
                      {entry.modified ? "modified · " : ""}
                      added {entry.added}
                    </span>
                  </button>
                  <a className={styles.link} href={entry.source} target="_blank" rel="noopener noreferrer">
                    source
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <p className={styles.hint}>
        {copied === "blocked" ? "The clipboard is blocked in this browser." : "Esc closes · click a row, then Cmd/Ctrl+C copies its source"}
      </p>
    </section>
  );
}
