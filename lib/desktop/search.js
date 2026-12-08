/* Spotlight search: a subsequence match with a score, over the app registry and
   over the settings inside each app. Small enough to reason about, and pure, so
   the gate can ask it for every app name and expect a hit. */

import { APPS } from "./apps.js";

const SETTINGS = [
  { id: "settings:theme", title: "Theme", appId: "settings", blurb: "Paper or light", keywords: ["dark", "light", "appearance"] },
  { id: "settings:accent", title: "Accent colour", appId: "settings", blurb: "Mint, amber or red", keywords: ["signal", "colour", "color"] },
  { id: "settings:motion", title: "Reduce motion", appId: "settings", blurb: "Stop the dock bounce and the window fades", keywords: ["animation", "accessibility"] },
  { id: "settings:glass", title: "Reduce transparency", appId: "settings", blurb: "Opaque windows", keywords: ["glass", "blur", "opacity"] },
];

export const SEARCHABLE = [
  ...APPS.map((app) => ({ id: app.id, title: app.title, appId: app.id, blurb: app.blurb, keywords: app.keywords, kind: "app" })),
  ...SETTINGS.map((item) => ({ ...item, kind: "setting" })),
];

export function score(haystack, query) {
  const target = haystack.toLowerCase();
  const needle = query.toLowerCase().trim();
  if (!needle) return 0;
  if (target === needle) return 1000;
  if (target.startsWith(needle)) return 700 - target.length;
  if (target.includes(needle)) return 500 - target.indexOf(needle);
  // Subsequence: every character of the query in order, with a penalty for gaps.
  let index = 0;
  let gaps = 0;
  for (const char of needle) {
    const next = target.indexOf(char, index);
    if (next === -1) return 0;
    gaps += next - index;
    index = next + 1;
  }
  return Math.max(1, 200 - gaps);
}

export function searchApps(query, items = SEARCHABLE) {
  const value = query.trim();
  if (!value) return items.slice(0, 8);
  const scored = items
    .map((item) => {
      const best = Math.max(
        score(item.title, value) * 2,
        score(item.blurb || "", value),
        ...(item.keywords || []).map((keyword) => score(keyword, value) * 1.5),
        score(item.id, value),
      );
      return { item, best };
    })
    .filter((entry) => entry.best > 0)
    .sort((a, b) => b.best - a.best);
  const seen = new Set();
  const out = [];
  for (const { item } of scored) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out.slice(0, 8);
}
