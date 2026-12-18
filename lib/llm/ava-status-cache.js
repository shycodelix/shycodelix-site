// A transient outage should not take Ava down or make an old status look fresh.
const FRESH_MS = 60_000;
const STALE_MS = 5 * 60_000;

function validStatus(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return typeof value.version === "string" || typeof value.engine?.head === "string" ||
    typeof value.run?.last === "string" ||
    ["queue", "orders", "tasks", "jobs"].some((key) => Array.isArray(value[key]));
}

export function createStatusReader(load, now = Date.now) {
  let cached = null;
  let checkedAt = 0;
  let pending = null;
  return async function read() {
    if (cached && now() - checkedAt < FRESH_MS) return { body: cached, stale: false };
    if (!pending) {
      pending = Promise.resolve().then(load).then((body) => {
        if (!validStatus(body)) return false;
        cached = body;
        checkedAt = now();
        return true;
      }).catch(() => false).finally(() => { pending = null; });
    }
    const valid = await pending;
    if (!cached || now() - checkedAt >= STALE_MS) return { body: null, stale: false };
    return { body: cached, stale: !valid };
  };
}
