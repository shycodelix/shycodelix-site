/* What the lobby guide says, and where the walker is. Pure, so it is tested
   without a browser. Korean first, English after it. */
const PLACES = {
  "sidewalk:inner-s": ["남쪽", "South side"], "sidewalk:inner-sw": ["남서쪽 모퉁이", "South-west corner"], "sidewalk:inner-w": ["서쪽", "West side"], "sidewalk:inner-nw": ["북서쪽 모퉁이", "North-west corner"],
  "sidewalk:inner-n": ["북쪽", "North side"], "sidewalk:inner-ne": ["북동쪽 모퉁이", "North-east corner"], "sidewalk:inner-e": ["동쪽", "East side"], "sidewalk:inner-se": ["남동쪽 모퉁이", "South-east corner"],
};

export function guideLine(layout, hint) {
  if (!hint) return "";
  const names = PLACES[hint.to];
  if (!names || !layout.destinations.includes(hint.to)) return "";
  return `${names[0]}, ${hint.metres}미터 · ${names[1]}, ${hint.metres} m on foot`;
}

/** The one line under the view. The guide's answer goes along to the street, but
    in the lift the way home comes first. */
export function streetNote({ place, phase, to, line }) {
  if (phase === "closing" || (phase === "riding" && to === "home")) return "Going up to Level 07…";
  if (phase === "riding") return "Going down to the lobby…";
  if (place === "lift") return "Walk out to the lobby, or ride back up.";
  return line || (place === "street" ? "Walk the block. The shops are closed; the tower is open." : "The street is straight ahead. The guide can point the way.");
}

export function streetPlace(layout, { x, z }) {
  const [tx0, tz0, tx1, tz1] = layout.tower;
  if (z < layout.lobby[1]) return x > layout.cab.bounds[0] - 1 && x < layout.cab.bounds[2] + 1 && z > layout.cab.bounds[1] - 1 ? "lift" : "street";
  return x > tx0 && x < tx1 && z > tz0 && z < tz1 ? "lobby" : "street";
}
