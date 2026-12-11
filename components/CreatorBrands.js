"use client";
/* ---------------------------------------------------------------------------
   CreatorBrands — the brand partner wall with a filter row.

   A typographic wall on purpose: most of these partnerships have no logo asset
   in the repo, and a wall of eight logos next to thirteen names reads worse
   than twenty-one names set well.
   --------------------------------------------------------------------------- */
import { useState } from "react";

const GROUPS = [
  { id: "esports", label: "Esports & games" },
  { id: "production", label: "Production & community" },
  { id: "corporate", label: "Corporate & ops" },
];

export default function CreatorBrands({ brands }) {
  const [group, setGroup] = useState("all");
  const shown = group === "all" ? brands : brands.filter((brand) => brand.group === group);
  const countFor = (id) => brands.filter((brand) => brand.group === id).length;
  return (
    <div className="cr-brands">
      <div className="cr-brand-filter" role="group" aria-label="Filter the brand wall">
        <button
          type="button"
          className="shy-btn press"
          data-tone={group === "all" ? "primary" : "quiet"}
          aria-pressed={group === "all"}
          onClick={() => setGroup("all")}
        >
          All · {brands.length}
        </button>
        {GROUPS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            className="shy-btn press"
            data-tone={group === entry.id ? "primary" : "quiet"}
            aria-pressed={group === entry.id}
            onClick={() => setGroup(entry.id)}
          >
            {entry.label} · {countFor(entry.id)}
          </button>
        ))}
      </div>
      <ul className="cr-brand-wall">
        {shown.map((brand) => (
          <li key={brand.name}>{brand.name}</li>
        ))}
      </ul>
    </div>
  );
}
