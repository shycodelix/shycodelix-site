"use client";

import { useEffect, useRef, useState } from "react";

export default function BrandTicker({ brands }) {
  const rail = useRef(null);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(rail.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="ho-brand-strip" ref={rail} data-running={visible && !paused ? "yes" : "no"}>
      <div className="ho-brands-marquee" aria-hidden="true">
        <div className="ho-brands-track">
          {[0, 1].map((copy) => (
            <span className="ho-brands-group" key={copy}>
              {brands.map((brand) => <span className="ho-brands-name" key={brand}>{brand}<i>*</i></span>)}
            </span>
          ))}
        </div>
      </div>
      <button className="ho-brands-toggle" type="button" aria-pressed={paused} onClick={() => setPaused(!paused)}>
        Pause brand ticker
      </button>
    </div>
  );
}
