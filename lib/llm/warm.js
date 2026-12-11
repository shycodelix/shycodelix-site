/* ---------------------------------------------------------------------------
   Warming the circuit from a health check.

   A health check that reports nothing until someone else has warmed a lane will
   always say zero. Vercel may answer `/api/health` in an isolate that no chat
   request has touched, so its circuit is empty, every lane is `unknown`, and the
   monitor reads `ready 0 of 5` while the same deployment answers questions.

   So a cold health request asks one lane, once per isolate, and then reports what
   it learned. One small request is cheaper than a monitor that always lies.
   --------------------------------------------------------------------------- */

import { healthSnapshot } from "./router.js";

/** The one warm per isolate, shared by every request that arrives while it runs. */
let inflight = null;

/** Tests only: forget that this isolate was warmed. */
export function resetWarm() {
  inflight = null;
}

/**
 * Ask one lane, if and only if nothing is known yet.
 *
 * Returns what it did, so a caller can log it: `ready` and `cooling` mean the
 * circuit already had something to say, `no-lanes` means there is no key to warm
 * with, and `shared` means another request's warm was already running.
 */
export async function warmIfCold({ env = {}, circuit, runChat, now = Date.now(), timeoutMs = 4000 }) {
  const snapshot = healthSnapshot(env, circuit, now);
  if (!snapshot.providers?.length) return { warmed: false, reason: "no-lanes" };
  if (snapshot.ready?.length) return { warmed: false, reason: "ready" };
  if (snapshot.providers.some((provider) => provider.retryInMs > 0)) return { warmed: false, reason: "cooling" };
  if (inflight) {
    await inflight;
    return { warmed: false, reason: "shared" };
  }
  inflight = (async () => {
    try {
      await runChat({
        env,
        circuit,
        messages: [{ role: "user", content: "ping" }],
        timeoutMs,
        // The answer is thrown away: this is a measurement, not a reply. A lane
        // that fails here is cooled by the router like any other failure.
        fallback: () => "",
      });
    } catch {
      /* a failed warm is still information: it cooled a lane for the next caller */
    }
  })();
  await inflight;
  return { warmed: true };
}
