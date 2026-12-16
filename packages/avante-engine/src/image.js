/* ---------------------------------------------------------------------------
   Image generation and editing for the bot (ported from the Avante SDK).

   The bot makes or edits an image only through a lane that is off until a free
   or local image model is installed. With no lane ready it says so in one line
   and makes nothing — no paid API, no silent failure, no half-made file. An
   edit keeps the original at full size: the world never downscales an asset,
   and an edit is an asset.

   The lane list is data (the `IMAGE_LANES` table below), read the same way by
   every surface. A `local` lane runs on the person's own computer and is ready
   when its endpoint env is set; a free `api` lane is ready only when its enable
   env is set, so it is off by default. This file is a plan, not a call: the
   caller posts the plan to the lane.
   --------------------------------------------------------------------------- */

/** The lane table. Data, not branches: a new lane is a row. */
export const IMAGE_LANES = [
  {
    id: "local-image",
    name: "Local image server (Stable-Diffusion-compatible)",
    type: "local",
    endpointEnv: "AVANTE_IMAGE_BASE_URL",
  },
  {
    id: "free-image",
    name: "Free image lane (no card)",
    type: "api",
    enableEnv: "AVANTE_IMAGE_FREE_LANE",
  },
];

/** The one line the bot says when no lane is ready. One line, no secret. */
export const NO_IMAGE_LANE_LINE =
  "Image generation is off: no free or local image model is installed. Set AVANTE_IMAGE_BASE_URL to a local image server, or AVANTE_IMAGE_FREE_LANE=1 for a free lane.";

/** The one line when an edit was asked for with nothing to edit. */
export const NO_SOURCE_LINE = "Image edit needs a link or a file to edit.";

/** A broken table is refused, never a quiet default. */
export function assertImageLanes(lanes = IMAGE_LANES) {
  if (!Array.isArray(lanes) || !lanes.length) throw new Error("image: the lane list is empty");
  const seen = new Set();
  for (const lane of lanes) {
    if (!lane.id) throw new Error("image: a lane has no id");
    if (seen.has(lane.id)) throw new Error(`image: two lanes share the id ${lane.id}`);
    seen.add(lane.id);
    if (lane.type !== "local" && lane.type !== "api") throw new Error(`image: ${lane.id} has an unknown type ${lane.type}`);
    if (lane.type === "local" && !lane.endpointEnv) throw new Error(`image: local lane ${lane.id} names no endpoint env`);
    if (lane.type === "api" && !lane.enableEnv) throw new Error(`image: api lane ${lane.id} names no enable env`);
  }
  return lanes;
}

/** Whether one lane is ready. Nothing is ready by default — a lane with no env is off. */
export function laneReady(lane, env = {}) {
  if (!lane) return false;
  if (lane.type === "local") return Boolean(env[lane.endpointEnv]);
  if (lane.type === "api") return Boolean(lane.enableEnv && env[lane.enableEnv]);
  return false;
}

/** The first ready lane in table order, or null. */
export function readyLane(env = {}, lanes = IMAGE_LANES) {
  return lanes.find((lane) => laneReady(lane, env)) || null;
}

const cleanPrompt = (prompt) => String(prompt || "").replace(/\s+/g, " ").trim();

/**
 * Plan an image. A ready lane → `{ ok: true, lane, type, request }`; no lane →
 * `{ ok: false, line }`, one honest line. Never throws, never a half file.
 */
export function planImage({ prompt, env = {}, lanes = IMAGE_LANES } = {}) {
  const text = cleanPrompt(prompt);
  if (!text) return { ok: false, line: "Image generation needs a prompt." };
  const lane = readyLane(env, lanes);
  if (!lane) return { ok: false, line: NO_IMAGE_LANE_LINE };
  return { ok: true, lane: lane.id, type: lane.type, request: { prompt: text } };
}

/**
 * Plan an image edit. The source is a link or a local file; the plan always
 * carries `keepOriginal: true` and never a width/height/scale/resize, so an
 * edit cannot downscale the original. No source is one line; no lane is one line.
 */
export function planImageEdit({ source, prompt, env = {}, lanes = IMAGE_LANES } = {}) {
  const from = String(source || "").trim();
  if (!from) return { ok: false, line: NO_SOURCE_LINE };
  const isLink = /^https?:\/\//i.test(from);
  if (!isLink && !/\S/.test(from)) return { ok: false, line: NO_SOURCE_LINE };
  const lane = readyLane(env, lanes);
  if (!lane) return { ok: false, line: NO_IMAGE_LANE_LINE };
  return {
    ok: true,
    lane: lane.id,
    type: lane.type,
    request: { source: from, sourceKind: isLink ? "link" : "file", prompt: cleanPrompt(prompt), keepOriginal: true },
  };
}

/** One-line status for a surface. */
export function imageStatus(env = {}, lanes = IMAGE_LANES) {
  const lane = readyLane(env, lanes);
  return lane ? `Image lane: ${lane.name} (${lane.type})` : NO_IMAGE_LANE_LINE;
}

/**
 * The `/image` reply for the bot. `arg` is the prompt, or `edit <link> <prompt>`.
 * It returns the plan's own words (what it would make, or why it is off), never
 * a secret and never a half-made file.
 */
export function imageCommand(arg = "", env = {}, lanes = IMAGE_LANES) {
  const text = String(arg || "").trim();
  if (!text || text.toLowerCase() === "status") return imageStatus(env, lanes);
  const edit = /^edit\s+/i.test(text);
  if (edit) {
    const rest = text.replace(/^edit\s+/i, "");
    const [source, ...promptParts] = rest.split(/\s+/);
    const plan = planImageEdit({ source, prompt: promptParts.join(" "), env, lanes });
    if (!plan.ok) return plan.line;
    return `Edit planned on ${plan.lane}, original kept at full size: ${plan.request.source}`;
  }
  const plan = planImage({ prompt: text, env, lanes });
  if (!plan.ok) return plan.line;
  return `Image planned on ${plan.lane}: "${plan.request.prompt}"`;
}
