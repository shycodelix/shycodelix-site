"use client";
/* ---------------------------------------------------------------------------
   One tip, anywhere on the page.

   The desk layout has an action row; the phone layout has touch chips and no
   row at all. A tip that only exists next to one of them is a tip half the
   app never shows, so this watches the whole document for a button that says
   what it is — `data-tip-label`, or its own `aria-label` — and draws the one
   open tip on `document.body`, above everything.

   Two rules, still: one at a time, inside the safe area.
   --------------------------------------------------------------------------- */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { nextTip, placeTip, readInsets } from "./tooltips";

const SELECTOR = "button[data-tip], button[aria-label], [role='button'][aria-label]";
const nameOf = (el) => el.dataset?.tipLabel || el.getAttribute?.("aria-label") || "";
const idOf = (el) => el.dataset?.tip || nameOf(el);

export default function TipLayer() {
  const [tip, setTip] = useState(null);
  const [size, setSize] = useState({ width: 200, height: 30 });
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const tipRef = useRef(null);
  const probeRef = useRef(null);

  useEffect(() => {
    const open = (event) => {
      const el = event.target?.closest?.(SELECTOR);
      if (!el || el.disabled) return;
      const label = nameOf(el);
      if (!label) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      setTip((current) => {
        const next = nextTip(current?.id || null, idOf(el));
        return next ? { id: next, label, rect } : null;
      });
    };
    const close = (event) => {
      const el = event.target?.closest?.(SELECTOR);
      if (!el) return;
      setTip((current) => (current && current.id === idOf(el) ? null : current));
    };
    document.addEventListener("pointerover", open);
    document.addEventListener("focusin", open);
    document.addEventListener("pointerout", close);
    document.addEventListener("focusout", close);
    return () => {
      document.removeEventListener("pointerover", open);
      document.removeEventListener("focusin", open);
      document.removeEventListener("pointerout", close);
      document.removeEventListener("focusout", close);
    };
  }, []);

  useLayoutEffect(() => {
    if (!tip || !tipRef.current) return;
    const box = tipRef.current.getBoundingClientRect();
    if (Math.abs(box.width - size.width) > 1 || Math.abs(box.height - size.height) > 1) {
      setSize({ width: box.width, height: box.height });
    }
    // Same arrangement as the BEANBAG prompt, which paints: an absolutely
    // positioned child of this container, no portal, no z-index of its own. The
    // frame is the offset parent, so the numbers are the ones that paint.
    const host = tipRef.current.offsetParent || document.body;
    const frame = host.getBoundingClientRect();
    const safe = readInsets(probeRef.current ? getComputedStyle(probeRef.current) : null);
    const anchor = { x: tip.rect.x - frame.x, y: tip.rect.y - frame.y, width: tip.rect.width, height: tip.rect.height };
    const at = placeTip(anchor, { width: box.width, height: box.height }, { width: frame.width, height: frame.height }, safe);
    setPos((current) => (current.x === at.x && current.y === at.y ? current : { x: at.x, y: at.y }));
  }, [tip, size.width, size.height]);

  if (typeof document === "undefined") return null;

  return (
    <>
      <i className="rw-safe-probe" aria-hidden="true" ref={probeRef} />
      {tip && (
        <p
          className="rw-tip"
          role="tooltip"
          ref={tipRef}
          style={{ left: pos.x, top: pos.y }}
        >
          {tip.label}
        </p>
      )}
    </>
  );
}
