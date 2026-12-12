"use client";
import { useEffect, useRef, useState } from "react";

/* ---------------------------------------------------------------------------
   The numbered discipline rows.

   Each row is a stateful surface rather than a static list item: the one under
   the hand takes the light, its index goes to the accent, a rule draws itself
   under it, and the heading steps in. The content never collapses — this is a
   CV, and a reader scrolling past should not have to open anything to read it.
   --------------------------------------------------------------------------- */

export default function ReaderDisciplines({ items }) {
  const wrap = useRef(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const host = wrap.current;
    if (!host) return;

    const rows = Array.from(host.querySelectorAll(".rd-cap-row"));
    if (!("IntersectionObserver" in window)) {
      rows.forEach((row) => row.classList.add("in"));
      return;
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.18 });

    rows.forEach((row) => io.observe(row));
    return () => io.disconnect();
  }, []);

  function track(event) {
    if (event.pointerType !== "mouse") return;
    const row = event.currentTarget;
    const box = row.getBoundingClientRect();
    row.style.setProperty("--mx", `${(((event.clientX - box.left) / box.width) * 100).toFixed(1)}%`);
    row.style.setProperty("--my", `${(((event.clientY - box.top) / box.height) * 100).toFixed(1)}%`);
  }

  return (
    <div className="rd-caps" ref={wrap} data-active={String(active + 1).padStart(2, "0")}>
      {items.map((capability, index) => (
        <article
          key={capability.k}
          className="rd-cap-row reveal"
          data-state={index === active ? "on" : "off"}
          style={{ "--d": `${index * 90}ms` }}
          onPointerEnter={() => setActive(index)}
          onPointerMove={track}
        >
          <header className="rd-cap-head">
            <span className="rd-cap-num">({String(index + 1).padStart(2, "0")} )</span>
            <h3>{capability.k}</h3>
          </header>
          <div className="rd-cap-details">
            <p>{capability.v}</p>
            <ol>
              {capability.services.map((service, serviceIndex) => (
                <li key={service}>
                  <span>
                    ({String(index + 1).padStart(2, "0")}.{String(serviceIndex + 1).padStart(2, "0")} )
                  </span>{" "}
                  {service}
                </li>
              ))}
            </ol>
          </div>
        </article>
      ))}
    </div>
  );
}
