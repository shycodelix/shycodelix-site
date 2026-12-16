/* ---------------------------------------------------------------------------
   The deploy manifest's checks, in a plain module so they run without a build.

   `checkManifest` takes the filesystem as an argument (exists, size, readdir),
   so the tests can describe a broken tree in a few lines and the checker can
   read the real one. It reports every problem it finds, not only the first,
   and notes what a publish will carry.
   --------------------------------------------------------------------------- */

export const REQUIRED_FIELDS = ["entrypoint", "compatibilityDate", "modules", "assetsDirectory"];

export const LIMITS = {
  // A budget this checker enforces on the entrypoint, set well under the
  // publisher's own ceiling so a near miss fails here, in a CI run, not there.
  workerBytes: 10 * 1024 * 1024,
};

const MODULE_TYPES = new Set(["esm", "text", "wasm"]);
const SECRET_NAME = /^\.env(\.|$)|\.(pem|key)$/;
const SOURCE_MAP = /\.map$/;

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function checkManifest(manifest, fs) {
  const problems = [];
  const notes = [];

  if (!isObject(manifest)) {
    problems.push("the manifest is not an object");
    return { problems, notes };
  }

  for (const field of REQUIRED_FIELDS) {
    if (manifest[field] === undefined) problems.push(`no ${field}`);
  }

  const modules = Array.isArray(manifest.modules) ? manifest.modules : [];
  notes.push(`${modules.length} modules`);

  const names = new Set();
  const paths = new Map();
  modules.forEach((module, index) => {
    const at = `modules[${index}]`;
    if (!isObject(module)) {
      problems.push(`${at} is not an object`);
      return;
    }
    if (names.has(module.name)) problems.push(`${at} repeats the name ${module.name}`);
    names.add(module.name);

    if (!MODULE_TYPES.has(module.type)) {
      problems.push(`${at} type ${JSON.stringify(module.type)} is not esm, text or wasm`);
    }

    const path = module.path;
    if (
      typeof path !== "string" ||
      !path.startsWith("./") ||
      /^[A-Za-z]:/.test(path) ||
      path.split("/").includes("..")
    ) {
      problems.push(`${at}.path must be relative to the project under ./, not ${JSON.stringify(path)}`);
      return;
    }

    if (!fs.exists(path)) {
      problems.push(`${at} ${module.name}: ${path} is not in the project`);
      return;
    }
    paths.set(module.name, path);
  });

  if (typeof manifest.entrypoint === "string") {
    if (!names.has(manifest.entrypoint)) {
      problems.push(`entrypoint ${manifest.entrypoint} is not one of the modules`);
    } else if (paths.has(manifest.entrypoint)) {
      const size = fs.size(paths.get(manifest.entrypoint));
      if (size > LIMITS.workerBytes) {
        problems.push(`entrypoint is ${size} bytes, over the worker limit of ${LIMITS.workerBytes}`);
      }
    }
  }

  if (typeof manifest.assetsDirectory === "string") {
    const assets = manifest.assetsDirectory;
    if (!fs.exists(assets)) {
      problems.push(`assetsDirectory is not there: ${assets} (build it before the check)`);
    } else {
      const entries = fs.readdir(assets).filter((name) => name !== "." && name !== "..");
      if (!entries.includes("index.html")) {
        problems.push(`${assets} has no index.html, so the site would deploy a 404`);
      }
      for (const name of entries) {
        if (SECRET_NAME.test(name)) {
          problems.push(`${assets}/${name} looks like a secret and must not be uploaded`);
        } else if (SOURCE_MAP.test(name)) {
          notes.push(`${assets}/${name} is a source map and will be published`);
        }
      }
    }
  }

  if (manifest.compatibilityDate !== undefined) {
    const date = manifest.compatibilityDate;
    if (
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(Date.parse(date))
    ) {
      problems.push(`compatibilityDate ${JSON.stringify(date)} is not a YYYY-MM-DD date`);
    }
  }

  return { problems, notes };
}
