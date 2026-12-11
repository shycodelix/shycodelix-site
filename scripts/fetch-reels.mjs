#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   fetch-reels — keep the reels showcase fed.

   Three ways in:

     1. The Graph API sync (needs INSTAGRAM_ACCESS_TOKEN in the environment):

          node scripts/fetch-reels.mjs

        Pulls the account's recent Reels, writes data/reels.generated.json,
        which app/creator.js merges under the pinned slots at build time.

     2. Hand pinning, no token needed:

          node scripts/fetch-reels.mjs \
            --add "https://www.instagram.com/reel/Cxyz123/ | The title | 12,400+ views"

        Repeatable. Writes the same generated file, so a pin survives the next
        API sync.

     3. --clear empties the generated file. The pinned array in data/reels.js
        is hand-edited source and never touched here.

   The token is read from the environment and never printed, logged or written.
   --------------------------------------------------------------------------- */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const OUT = resolve(root, "data", "reels.generated.json");

function readGenerated() {
  try {
    const parsed = JSON.parse(readFileSync(OUT, "utf8"));
    return {
      pinned: Array.isArray(parsed.pinned) ? parsed.pinned : [],
      synced: Array.isArray(parsed.synced) ? parsed.synced : [],
    };
  } catch {
    return { pinned: [], synced: [] };
  }
}

function shortcodeOf(permalink) {
  const match = /\/reel\/([^/?#]+)/.exec(permalink || "");
  return match ? match[1] : "";
}

async function syncInstagram() {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!token) {
    console.error("fetch-reels: INSTAGRAM_ACCESS_TOKEN is not set — nothing to sync. Pin by hand with --add instead.");
    process.exit(1);
  }
  const url = new URL("https://graph.instagram.com/v21.0/me/media");
  url.searchParams.set("fields", "id,caption,media_product_type,permalink,thumbnail_url");
  url.searchParams.set("limit", "100");
  url.searchParams.set("access_token", token);
  const response = await fetch(url);
  if (!response.ok) {
    console.error(`fetch-reels: the Graph API answered ${response.status} — the token may be expired or limited.`);
    process.exit(1);
  }
  const payload = await response.json();
  const reels = (payload.data || [])
    .filter((media) => media.media_product_type === "REELS")
    .map((media) => {
      const id = shortcodeOf(media.permalink);
      return {
        platform: "instagram",
        id,
        title: (media.caption || "").split("\n")[0].slice(0, 90),
        views: "",
        url: media.permalink || (id ? `https://www.instagram.com/reel/${id}/` : ""),
      };
    })
    .filter((reel) => reel.id);
  const generated = readGenerated();
  generated.synced = reels;
  writeFileSync(OUT, `${JSON.stringify(generated, null, 2)}\n`);
  console.log(`fetch-reels: ${reels.length} reel(s) synced into data/reels.generated.json`);
}

function addPins(raw) {
  const parts = raw.split("|").map((part) => part.trim());
  if (parts.length < 2 || !parts[0]) {
    console.error(`fetch-reels: --add expects "URL | Title | views" — got: ${raw}`);
    process.exit(1);
  }
  const id = shortcodeOf(parts[0]);
  if (!id) {
    console.error(`fetch-reels: --add needs an instagram.com/reel/<id>/ URL — got: ${parts[0]}`);
    process.exit(1);
  }
  return { platform: "instagram", id, title: parts[1], views: parts[2] || "", url: parts[0] };
}

const args = process.argv.slice(2);
if (args.includes("--clear")) {
  writeFileSync(OUT, `${JSON.stringify({ pinned: [], synced: [] }, null, 2)}\n`);
  console.log("fetch-reels: the generated file is empty. Hand pins in data/reels.js are untouched.");
  process.exit(0);
}

const adds = [];
for (let index = 0; index < args.length; index += 1) {
  if (args[index] === "--add") adds.push(args[index + 1]);
}
if (adds.length) {
  const generated = readGenerated();
  const known = new Set(generated.pinned.map((pin) => pin.id));
  for (const raw of adds) {
    const pin = addPins(raw);
    if (known.has(pin.id)) continue;
    generated.pinned.push(pin);
    known.add(pin.id);
  }
  writeFileSync(OUT, `${JSON.stringify(generated, null, 2)}\n`);
  console.log(`fetch-reels: ${generated.pinned.length} pin(s) in data/reels.generated.json.`);
  process.exit(0);
}

await syncInstagram();
