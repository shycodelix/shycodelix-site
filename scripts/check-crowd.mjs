#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check:crowd — a street of people has to be people.

   The crowd used to be five instanced primitives per walker (capsule torso,
   sphere head, boxes for limbs). That is the thing this check exists to stop
   coming back: it reads `components/openworld/district3d.js` as text, isolates
   the `crowd()` function, and refuses a body that builds primitive geometry,
   forgets the skeleton clone, or drops the cross-fade.

   The primitive fallback is allowed to exist — a manifest that failed to load
   must not empty the street — but only inside `crowdFallback()`, which is
   inspected separately and must be reachable only through `crowd()`'s guard.
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";

const FILE = "components/openworld/district3d.js";

/** The source between `start` and the next `stop` marker, or null. */
function slice(source, start, stop) {
  const from = source.indexOf(start);
  if (from < 0) return null;
  const to = source.indexOf(stop, from + start.length);
  return source.slice(from, to < 0 ? undefined : to);
}

/**
 * Everything worth failing on, as a list a terminal can print. Pure so the test
 * suite can run it over this file and over a deliberately broken copy.
 */
export function inspectCrowd(source) {
  const problems = [];
  const crowd = slice(source, "function crowd(npcs,", "/**\n   * The instanced silhouette");
  const fallback = slice(source, "function crowdFallback(npcs,", "/**\n   * Vehicles, from population data");

  if (!crowd) {
    problems.push("crowd() is not in the district kit — the check cannot see what it is meant to be checking");
    return { problems, stats: { walkers: "unknown" } };
  }
  if (!fallback) problems.push("crowdFallback() is missing: the fallback must be named, not inlined");

  // 1. A person is a skeleton clone, updated by a mixer.
  if (!/cloneSkeleton\(/.test(crowd)) problems.push("crowd() never calls cloneSkeleton(): the crowd is not cloning rigs");
  if (!/new THREE\.AnimationMixer\(/.test(crowd)) problems.push("crowd() builds no AnimationMixer: the clones would stand frozen");
  if (!/\.mixer\.update\(/.test(crowd)) problems.push("crowd() never updates a mixer: nothing would animate");

  // 2. The cross-fade is the brief's 0.18 s, named rather than magic. The two
  //    tuning constants sit beside the function rather than inside it, so they
  //    are read from the kit as a whole.
  if (!/WALK_FADE\s*=\s*0\.18/.test(source)) problems.push("the walk/idle cross-fade is not 0.18 s");

  // 2b. A body without a Walk clip still has to walk: Run retimed, never frozen.
  if (!/run/i.test(crowd) || !/timeScale\s*=\s*0\.6/.test(crowd)) {
    problems.push("no retimed Run fallback for a body that ships only Idle/Run");
  }

  // 3. Sole alignment: a rig lifted to the floor, not left at its author origin.
  if (!/min\.y|box\.min\.y/.test(crowd)) problems.push("crowd() does not put soles on y = 0");

  // 4. A hard cap, so a hundred walkers cannot walk into the frame budget.
  if (!/RIGGED_CAP\s*=\s*\d+/.test(source)) problems.push("the kit has no rig cap");

  // 5. No primitive geometry may stand in for a person in the rigged path.
  const primitives = [...crowd.matchAll(/new THREE\.(Box|Capsule|Sphere|Cone|Cylinder|Plane|Torus)Geometry/g)].map((match) => match[0]);
  if (primitives.length) {
    problems.push(`crowd() builds primitive geometry (${[...new Set(primitives)].join(", ")}) — a walker must be a rig`);
  }

  // 6. And the fallback is the only place those primitives are allowed.
  if (fallback && !/CapsuleGeometry|SphereGeometry/.test(fallback)) {
    problems.push("crowdFallback() no longer draws a silhouette — check it still works when no rig loads");
  }

  // 7. The rigged path must be guarded, so a failed manifest cannot throw.
  if (!/rigs\.length|Array\.isArray\(rigs\)/.test(crowd)) problems.push("crowd() does not guard an empty rig list before cloning");

  const stats = {
    crossFade: source.match(/WALK_FADE\s*=\s*([\d.]+)/)?.[1] ?? "missing",
    cap: source.match(/RIGGED_CAP\s*=\s*(\d+)/)?.[1] ?? "missing",
    detail: source.match(/RIG_DETAIL\s*=\s*(\d+)/)?.[1] ?? "missing",
    mixers: (crowd.match(/new THREE\.AnimationMixer\(/g) || []).length,
    clips: (crowd.match(/idle|walk/gi) || []).length,
  };
  return { problems, stats };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { problems, stats } = inspectCrowd(readFileSync(FILE, "utf8"));
  if (problems.length) {
    console.error(`check:crowd — ${problems.length} problem${problems.length === 1 ? "" : "s"}:`);
    for (const problem of problems) console.error(`  ✖ ${problem}`);
    process.exit(1);
  }
  console.log(
    `check:crowd ok: rigged clones, one mixer per walker, ${stats.crossFade}s cross-fade, cap ${stats.cap}, LOD ${stats.detail} m`,
  );
}
