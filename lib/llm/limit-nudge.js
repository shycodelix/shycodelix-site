/**
 * R-199: apply the absorbed Freebuff limit nudge (Apache-2.0, kept whole in
 * vendor/freebuff) to the site's free-model health view.
 *
 * The vendor helper owns the verdict ("near" at 80% of a pool, "wall" at the
 * limit). This adapter only turns the site's provider rows into the one pool it
 * understands: free lanes are sessions, and a lane on cooldown is one spent.
 */
import { resolveFreebuffLimitNudge } from "../../vendor/freebuff/common/src/util/freebuff-limit-nudge.ts";

export function freeLaneNudge(providers = []) {
  const free = providers.filter((provider) => !provider.paid);
  if (free.length === 0) return null;
  const cooling = free.filter((provider) => Number(provider.retryInMs) > 0).length;
  return resolveFreebuffLimitNudge({
    rateLimits: {
      free: { recentCount: cooling, limit: free.length, poolLabel: "Free model" },
    },
  });
}
