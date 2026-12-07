/**
 * The deploy manifest, tested as the gate it is.
 *
 * These tests describe broken trees instead of building them: `checkManifest`
 * takes every filesystem answer as an argument, so a missing module or an
 * unbuilt `out/` is three lines of fixture rather than a build.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { checkManifest, LIMITS, REQUIRED_FIELDS } from "../lib/deploy-manifest.js";

/** A tree with only the paths named, so "missing" is the default. */
function tree(paths, dirs = {}) {
  const files = new Map(Object.entries(paths));
  return {
    exists: (path) => files.has(path) || path in dirs,
    size: (path) => files.get(path) || 0,
    readdir: (path) => dirs[path] || [],
  };
}

const manifest = () => ({
  entrypoint: "worker/serve.js",
  compatibilityDate: "2026-10-13",
  modules: [
    { name: "worker/serve.js", type: "esm", path: "./worker/serve.js" },
    { name: "lib/router.js", type: "esm", path: "./lib/router.js" },
  ],
  assetsDirectory: "./out",
});

const healthy = () =>
  tree(
    { "./worker/serve.js": 900, "./lib/router.js": 400, "./out/index.html": 1200 },
    { "./out": [".", "..", "index.html", "_next", "os"], "./worker": ["serve.js"] },
  );

test("a healthy manifest resolves", () => {
  const { problems, notes } = checkManifest(manifest(), healthy());
  assert.deepEqual(problems, []);
  assert.match(notes.join(" "), /2 modules/);
});

test("the required fields are required", () => {
  for (const field of REQUIRED_FIELDS) {
    const partial = manifest();
    delete partial[field];
    const { problems } = checkManifest(partial, healthy());
    assert.ok(problems.some((line) => line.includes(`no ${field}`)), `${field} must be reported missing`);
  }
});

test("a module that is not in the project is named", () => {
  const { problems } = checkManifest(manifest(), tree({ "./worker/serve.js": 900, "./out/index.html": 1 }, { "./out": ["index.html"] }));
  assert.ok(problems.some((line) => line.includes("lib/router.js")), problems.join(" | "));
});

test("an entrypoint outside the module list is refused", () => {
  const broken = manifest();
  broken.modules = broken.modules.filter((module) => module.name !== "worker/serve.js");
  const { problems } = checkManifest(broken, healthy());
  assert.ok(problems.some((line) => line.includes("is not one of the modules")), problems.join(" | "));
});

test("an unbuilt asset directory is a build problem, not a publish one", () => {
  const { problems } = checkManifest(manifest(), tree({ "./worker/serve.js": 900, "./lib/router.js": 400 }));
  assert.ok(problems.some((line) => line.includes("assetsDirectory is not there")), problems.join(" | "));
});

test("an asset directory with no index.html deploys a 404", () => {
  const files = { "./worker/serve.js": 900, "./lib/router.js": 400 };
  const { problems } = checkManifest(manifest(), tree(files, { "./out": ["_next", "os"] }));
  assert.ok(problems.some((line) => line.includes("no index.html")), problems.join(" | "));
});

test("an absolute path or a path escaping the project is refused", () => {
  for (const bad of ["/etc/passwd", "../secrets.js", "C:/windows/x.js"]) {
    const broken = manifest();
    broken.modules = [...broken.modules, { name: "bad", type: "esm", path: bad }];
    const { problems } = checkManifest(broken, healthy());
    assert.ok(
      problems.some((line) => line.includes("modules[2].path")),
      `${bad} must be refused: ${problems.join(" | ")}`,
    );
  }
});

test("a module type the publisher does not know is refused", () => {
  const broken = manifest();
  broken.modules[1].type = "commonjs";
  const { problems } = checkManifest(broken, healthy());
  assert.ok(problems.some((line) => line.includes("not esm, text or wasm")), problems.join(" | "));
});

test("a duplicate module name is refused", () => {
  const broken = manifest();
  broken.modules[1].name = broken.modules[0].name;
  const { problems } = checkManifest(broken, healthy());
  assert.ok(problems.some((line) => line.includes("repeats the name")), problems.join(" | "));
});

test("a secret inside the asset directory is refused, and a source map is only noted", () => {
  const dirty = tree(
    { "./worker/serve.js": 1, "./lib/router.js": 1, "./out/index.html": 1 },
    { "./out": [".", "..", "index.html", ".env.production", "app.js.map"] },
  );
  const { problems, notes } = checkManifest(manifest(), dirty);
  assert.ok(problems.some((line) => line.includes(".env.production")), problems.join(" | "));
  assert.ok(notes.some((line) => line.includes("app.js.map")), "a source map is published, so it is called out");
});

test("the date is a date, and the worker has a size limit", () => {
  const broken = manifest();
  broken.compatibilityDate = "13 October";
  const { problems } = checkManifest(broken, healthy());
  assert.ok(problems.some((line) => line.includes("not a YYYY-MM-DD date")), problems.join(" | "));

  const huge = tree({ "./worker/serve.js": LIMITS.workerBytes + 1, "./lib/router.js": 1, "./out/index.html": 1 }, { "./out": ["index.html"] });
  const second = checkManifest(manifest(), huge);
  assert.ok(second.problems.some((line) => line.includes("worker limit")), second.problems.join(" | "));
});

test("a manifest that is not an object is reported, not thrown on", () => {
  for (const value of [null, [], "deploy.json", 42]) {
    const { problems } = checkManifest(value, healthy());
    assert.equal(problems.length, 1, `${JSON.stringify(value)} is reported once`);
  }
});
