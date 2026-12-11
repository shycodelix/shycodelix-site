/* ---------------------------------------------------------------------------
   balance — is there money, and may the engine spend any of it?

   Andy's rule, in one place: Paid Mode turns on only when the flag is set AND
   the provider reports a real remaining balance above a reserve. A balance that
   is `null` is not "zero" and not "plenty": it is "the provider does not report
   it", which is not a reason to spend. Any 402 or 403 budget error drops to Free
   Mode at once, on this isolate, with the reason kept for `/status`.

   The probe is cached for 60 s: one `GET /api/v1/key` per minute, not one per
   chat message. Nothing here charges a card; the engine only reads.
   --------------------------------------------------------------------------- */

/** How long one balance read is good for. */
export const BALANCE_TTL_MS = 60_000;

/** Default reserve: below this many dollars, paid lanes are not used. */
export const MIN_CREDIT_RESERVE_USD = 0.25;

export const BALANCE_ENDPOINT = "https://openrouter.ai/api/v1/key";

let memo = null;

/** Forget the cached read. Tests need this; production never calls it. */
export function resetBalanceCache() {
  memo = null;
}

/**
 * Read the key's money state, cached for 60 s.
 *
 * Returns `{ ok: false, reason }` when the provider cannot be asked. A failed
 * read is never "free" and never "funded": it is unknown, and Paid Mode stays
 * off, because guessing in the user's favour spends their money.
 */
export async function readBalance(env = {}, fetchImpl = fetch, now = Date.now()) {
  const key = env.OPENROUTER_API_KEY;
  if (!key) return { ok: false, reason: "no-key", at: now };
  if (memo && memo.key === key && now - memo.at < BALANCE_TTL_MS) return memo.balance;
  try {
    const res = await fetchImpl(BALANCE_ENDPOINT, {
      method: "GET",
      headers: { authorization: `Bearer ${key}` },
    });
    if (!res.ok) {
      const balance = { ok: false, reason: res.status === 401 ? "bad-key" : `http-${res.status}`, at: now };
      memo = { key, at: now, balance };
      return balance;
    }
    const body = await res.json();
    const data = body?.data || {};
    const balance = {
      ok: true,
      at: now,
      // `null` means the provider does not report a limit, not "unlimited".
      limitRemaining: numberOrNull(data.limit_remaining),
      limit: numberOrNull(data.limit),
      resetAt: data.limit_reset || null,
      effectiveBudget: numberOrNull(data.effective_budget),
      usageMonthly: numberOrNull(data.usage_monthly),
    };
    memo = { key, at: now, balance };
    return balance;
  } catch (error) {
    const balance = { ok: false, reason: "unreachable", detail: error.message, at: now };
    memo = { key, at: now, balance };
    return balance;
  }
}

function numberOrNull(value) {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * May the engine use a paid lane? Every clause must hold, and the reason is one
 * word so `/status` can print it beside "Free Mode".
 */
export function paidMode(env = {}, balance) {
  const reserve = Number.isFinite(Number(env.AVANTE_MIN_CREDIT_RESERVE_USD))
    ? Number(env.AVANTE_MIN_CREDIT_RESERVE_USD)
    : MIN_CREDIT_RESERVE_USD;
  if (String(env.AVANTE_PAID_LANES_ENABLED || "").toLowerCase() !== "true") {
    return { on: false, reason: "flag-off", reserve };
  }
  if (!balance || balance.ok !== true) {
    return { on: false, reason: balance?.reason || "no-balance", reserve };
  }
  if (balance.limitRemaining === null) {
    // The provider reports no limit, so it reports no money. That is not a
    // funded key: it is an unknown, and unknown does not spend.
    return { on: false, reason: "no-limit", reserve };
  }
  if (balance.limitRemaining <= reserve) {
    return { on: false, reason: "below-reserve", reserve };
  }
  return { on: true, reason: "funded", reserve };
}

/** The money line a person reads: a real balance, or the honest free tier. */
export function moneyLabel(balance) {
  if (balance && balance.ok === true && balance.limitRemaining !== null) {
    return `$${balance.limitRemaining.toFixed(2)} left`;
  }
  return "Free $0 tier";
}

/**
 * A 402 or a budget 403 is the provider saying "no money". Record it on the
 * circuit so every paid lane is skipped for the rest of this isolate's life,
 * and so `/status` can name the reason. No retry: asking again spends the same
 * money that was just refused.
 */
export function noteBudgetRefusal(circuit, lane, status, now = Date.now()) {
  if (!circuit) return null;
  if (status !== 402 && status !== 403) return null;
  const reason = status === 402 ? "credits" : "budget";
  const record = { at: now, lane: lane?.id || lane, status, reason };
  circuit.paidBlocked = record;
  if (memo) memo = null;
  return record;
}

/** Does this circuit still allow paid lanes? */
export function paidBlocked(circuit) {
  return circuit?.paidBlocked || null;
}
