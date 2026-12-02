"use client";
import { useEffect, useState } from "react";
import { all, subscribe } from "./achievements";

/* ---------------------------------------------------------------------------
   The moment a secret is found, wherever it was found.

   It is mounted once in the root layout, so a secret unlocked in the desktop or
   in the reader says so in the same place. The toast is also the live region:
   an achievement is otherwise only a small pixel banner moving on screen, which
   a screen reader would not hear at all.

   The count is read once, at the unlock, so the banner can say which of the
   thirteen this was without a storage read on every render.
   --------------------------------------------------------------------------- */

export default function AchievementToast() {
  const [item, setItem] = useState(null);

  useEffect(() => {
    let timer = 0;
    const stop = subscribe((def) => {
      const record = all();
      setItem({
        ...def,
        found: record.filter((entry) => entry.at).length,
        total: record.length,
      });
      clearTimeout(timer);
      timer = window.setTimeout(() => setItem(null), 3600);
    });
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, []);

  return (
    <div
      className="px-achievement"
      data-on={item ? "true" : "false"}
      role="status"
      aria-live="polite"
    >
      {item && (
        <>
          <span className="px-achievement-kicker">
            {item.found >= item.total
              ? "Every secret found"
              : `Secret unlocked · ${item.found} / ${item.total}`}
          </span>
          <b>{item.title}</b>
          <em>{item.note}</em>
        </>
      )}
    </div>
  );
}
