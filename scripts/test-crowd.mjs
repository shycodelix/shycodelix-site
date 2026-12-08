/* The crowd check has to be able to fail, or it is decoration. These run it over
   the real file and over copies broken in the two ways that matter: a crowd that
   draws primitives, and a crowd that forgets its mixer. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inspectCrowd } from "./check-crowd.mjs";

const source = readFileSync("components/openworld/district3d.js", "utf8");

test("the district crowd is rigged, capped and cross-faded", () => {
  const { problems, stats } = inspectCrowd(source);
  assert.deepEqual(problems, []);
  assert.equal(stats.crossFade, "0.18");
  assert.ok(Number(stats.cap) > 0 && Number(stats.cap) <= 64, `cap ${stats.cap} should bound the rig count`);
});

test("a crowd that draws primitives is refused", () => {
  const broken = source.replace(
    "const body = cloneSkeleton(rig.scene);",
    "const body = new THREE.Group(); body.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.6), giant));",
  );
  const { problems } = inspectCrowd(broken);
  assert.ok(problems.some((problem) => problem.includes("primitive geometry")), "primitives must be named as the problem");
});

test("a crowd that builds no mixer is refused", () => {
  const broken = source.replace(/new THREE\.AnimationMixer\(body\)/g, "null");
  const { problems } = inspectCrowd(broken);
  assert.ok(problems.some((problem) => problem.includes("AnimationMixer")));
});

test("a crowd with no mixer update is refused", () => {
  const broken = source.replace("if (near) walker.mixer.update(dt);", "if (near) walker.holder.rotation.y += dt;");
  const { problems } = inspectCrowd(broken);
  assert.ok(problems.some((problem) => problem.includes("never updates a mixer")));
});
