/**
 * Fetch, verify and record the free assets Avante Open World may use.
 *
 * Nothing here runs during a build. A drop is optional by design: the district
 * is procedural, and an asset is an upgrade that a person asks for. So the modes
 * are split by what they are allowed to do:
 *
 *   --check      (default) no network. Validate the catalogue, run the licence
 *                gate, and report which drops are on disk and which are falling
 *                back. A missing drop is not a failure; a checksum that does not
 *                match is, because that means the bytes changed under a pin.
 *   --fetch      network. Ask the kit's API for the file, download it into a
 *                gitignored cache with bounded concurrency, and verify the md5
 *                of what landed against what the API said.
 *   --write      with --fetch: copy verified bytes into public/ so a local run
 *                can see them. Never committed.
 *   --pin        with --fetch: write the resolved url/md5/bytes back into
 *                data/open-world-drops.json, so the next --check can verify
 *                without the network.
 *   --notices    regenerate THIRD_PARTY_NOTICES.md from the catalogue.
 *
 * Usage:  node scripts/sync-openworld-assets.mjs [--check|--fetch] [--write] [--pin] [--notices]
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, copyFile, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { assertLicenses, splitDrops, kitOf, noticesMarkdown } from "../lib/openworld/drops.js";
import { CATALOG, CATALOG_ERRORS, DROPS, KITS } from "../lib/openworld/drops-fs.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CATALOG_PATH = join(ROOT, "data", "open-world-drops.json");
const CACHE = join(ROOT, ".cache", "openworld");
const PUBLIC = join(ROOT, "public");
const NOTICES = join(ROOT, "THIRD_PARTY_NOTICES.md");

const args = new Set(process.argv.slice(2));
if (CATALOG_ERRORS.length) {
  console.error("the shipped catalogue does not validate:");
  for (const error of CATALOG_ERRORS) console.error(`  ✗ ${error}`);
  process.exitCode = 1;
}

const flag = (...names) => names.some((name) => args.has(name));
const mode = flag("--fetch") ? "fetch" : "check";
const write = flag("--write");
const pin = flag("--pin");
const notices = flag("--notices");
const concurrency = Math.max(1, Number(process.env.ASSET_CONCURRENCY || 3));

/** Poly Haven's file index, fetched once per asset and reused for its slots. */
const fileIndex = new Map();

async function json(url, attempt = 1) {
  try {
    const response = await fetch(url, { headers: { "user-agent": "shycodelix-site-asset-sync" } });
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    return await response.json();
  } catch (error) {
    // Two retries, then the drop is reported as unavailable. A flaky network is
    // not a reason to fail a pass that has a procedural fallback for this file.
    if (attempt >= 3) throw error;
    await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
    return json(url, attempt + 1);
  }
}

async function bytes(url, attempt = 1) {
  try {
    const response = await fetch(url, { headers: { "user-agent": "shycodelix-site-asset-sync" } });
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  } catch (error) {
    if (attempt >= 3) throw error;
    await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
    return bytes(url, attempt + 1);
  }
}

const md5 = (buffer) => createHash("md5").update(buffer).digest("hex");

/** The `url`/`md5`/`size` a kit's index reports for one drop, or null. */
async function resolve(drop) {
  const kit = kitOf(drop, KITS);
  if (!kit || kit.dropMethod !== "api") return null;
  const cacheKey = drop.asset;
  if (!fileIndex.has(cacheKey)) {
    fileIndex.set(cacheKey, await json(`https://api.polyhaven.com/files/${encodeURIComponent(drop.asset)}`));
  }
  const index = fileIndex.get(cacheKey);
  const entry = index?.[drop.slot]?.[drop.resolution]?.[drop.format];
  if (!entry?.url) return null;
  return { url: entry.url, md5: entry.md5 || null, bytes: entry.size || null, authors: index.authors || null };
}

/** Run `work` over `items`, at most `limit` at a time, in a stable order. */
async function pool(items, limit, work) {
  const results = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await work(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

async function present(target) {
  try {
    const info = await stat(join(PUBLIC, target));
    return info.isFile() ? info.size : 0;
  } catch {
    return 0;
  }
}

async function check() {
  // The gate first, and on its own: a catalogue with a GPL row must not reach
  // the loop below, which is the part that would have fetched it.
  assertLicenses(CATALOG);
  const onDisk = [];
  for (const drop of DROPS) {
    const size = await present(drop.target);
    if (!size) continue;
    if (drop.bytes && size !== drop.bytes) {
      console.error(`✗ ${drop.id}: ${size} bytes on disk, ${drop.bytes} pinned — the file is not the pinned one`);
      process.exitCode = 1;
      continue;
    }
    if (drop.md5) {
      const digest = md5(await readFile(join(PUBLIC, drop.target)));
      if (digest !== drop.md5) {
        console.error(`✗ ${drop.id}: md5 ${digest} on disk, ${drop.md5} pinned`);
        process.exitCode = 1;
        continue;
      }
    }
    onDisk.push(drop);
  }
  const { present: have, missing } = splitDrops(DROPS, (target) => onDisk.some((drop) => drop.target === target));
  const pinned = DROPS.filter((drop) => drop.md5).length;
  console.log(
    `open-world assets: ${DROPS.length} drops, ${pinned} pinned, ${have.length} on disk, ${missing.length} falling back to procedural`,
  );
  for (const drop of have) console.log(`  ✓ ${drop.id} → ${drop.target}${drop.md5 ? " (md5 matches)" : " (unpinned)"}`);
  for (const drop of missing) console.log(`  · ${drop.id} → procedural fallback (${kitOf(drop, KITS)?.label || drop.kit})`);
  if (notices) await writeNotices();
  return { have, missing };
}

async function fetchDrops() {
  assertLicenses(CATALOG);
  await mkdir(CACHE, { recursive: true });
  const pinned = [];
  const failed = [];
  const results = await pool(DROPS, concurrency, async (drop) => {
    try {
      const meta = await resolve(drop);
      if (!meta) {
        failed.push(`${drop.id}: ${kitOf(drop, KITS)?.label || drop.kit} offers no ${drop.slot} ${drop.resolution} ${drop.format}`);
        return null;
      }
      if (drop.md5 && meta.md5 && meta.md5 !== drop.md5) {
        throw new Error(`the kit now serves ${meta.md5}, the catalogue pins ${drop.md5} — the asset was re-cut upstream`);
      }
      const data = await bytes(meta.url);
      const digest = md5(data);
      if (meta.md5 && digest !== meta.md5) throw new Error(`downloaded ${digest}, the kit promised ${meta.md5}`);
      const cachePath = join(CACHE, `${drop.id}.${drop.format}`);
      await writeFile(cachePath, data);
      if (write) {
        const target = join(PUBLIC, drop.target);
        await mkdir(dirname(target), { recursive: true });
        await copyFile(cachePath, target);
      }
      pinned.push({ id: drop.id, url: meta.url, md5: digest, bytes: data.length });
      console.log(`  ↓ ${drop.id} ${data.length} bytes md5 ${digest}${write ? " → public/" : " → cache"}`);
      return { drop, meta, digest, bytes: data.length };
    } catch (error) {
      failed.push(`${drop.id}: ${error.message}`);
      return null;
    }
  });

  if (pin) {
    const source = JSON.parse(await readFile(CATALOG_PATH, "utf8"));
    let changed = 0;
    for (const row of source.drops) {
      const hit = results.find((result) => result?.drop.id === row.id);
      // Only a verified download re-pins. A failed fetch leaves the old pin in
      // place, so a bad network never turns into a lost checksum.
      if (!hit) continue;
      if (row.url !== hit.meta.url || row.md5 !== hit.digest || row.bytes !== hit.bytes) {
        row.url = hit.meta.url;
        row.md5 = hit.digest;
        row.bytes = hit.bytes;
        changed += 1;
      }
    }
    if (changed) {
      await writeFile(CATALOG_PATH, `${JSON.stringify(source, null, 2)}\n`, "utf8");
      console.log(`pinned ${changed} drop${changed === 1 ? "" : "s"} in data/open-world-drops.json`);
    } else {
      console.log("catalogue pins are already what the kits serve");
    }
  }

  if (notices) await writeNotices();
  console.log(`fetched ${pinned.length}/${DROPS.length} drops`);
  if (failed.length) {
    console.log("not fetched (each one is a procedural fallback, not a build failure):");
    for (const line of failed) console.log(`  · ${line}`);
  }
}

async function writeNotices() {
  const markdown = noticesMarkdown(CATALOG);
  await writeFile(NOTICES, markdown, "utf8");
  console.log(`wrote THIRD_PARTY_NOTICES.md (${markdown.length} bytes, ${KITS.length} kits, ${DROPS.length} drops)`);
}

if (mode === "fetch") {
  await fetchDrops();
} else {
  await check();
}
