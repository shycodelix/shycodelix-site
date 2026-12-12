/**
 * `ask` in the terminal, as one service rather than a fetch inside a component.
 *
 * The shell's model is the only thing on this site that leaves the browser, so
 * it is the only thing that can be slow, refused, rate-limited, not wired into
 * a given build, or gone. Every one of those is a status here, never a throw:
 * a terminal has to say what happened in one line rather than hang or take its
 * window down with it.
 *
 * The answer is cached for this visit only, keyed by the question as typed.
 * Pressing ↑ then Enter is the most common way to ask something twice, and the
 * free lane behind the shell answers about once a minute.
 */

export const ASK_TIMEOUT_MS = 15000;
export const ASK_CACHE_LIMIT = 12;

// One sentence per status, because the terminal prints exactly one line for
// every answer: a failure with nothing to say would be a blank window.
const MESSAGES = {
  blank: "ask: what do you want to know? Try `ask who is this`.",
  timeout: "The model took too long to answer. Try a shorter question.",
  offline: "The shell can't reach the model from here. Everything else in this desktop still works.",
  notWired: "The model is not wired into this build. Everything else here still works.",
  limited: "The model is rate-limited. Even the shell gets a queue.",
  server: "The model answered with a server error. Try again in a moment.",
  malformed: "The model answered with something that isn't an answer. Try again.",
  empty: "The model returned nothing useful. Try a narrower question.",
};

const answers = new Map();

function failure(status, code) {
  return { status, code, reply: "", message: MESSAGES[status] };
}

// A dozen answers is enough to survive an up-arrow session, and small enough
// that a long visit cannot grow it without a bound.
function remember(question, reply, cachedAt = Date.now()) {
  if (!answers.has(question) && answers.size >= ASK_CACHE_LIMIT) {
    answers.delete(answers.keys().next().value);
  }
  answers.set(question, { reply, cachedAt });
}

export function clearAnswers() {
  answers.clear();
}

/**
 * Ask the shell's model one question.
 *
 * Resolves to `{ status, code, reply, message }` where `status` is one of
 * `ok`, `cached`, `blank`, `empty`, `timeout`, `offline`, `notWired`,
 * `limited`, `server` or `malformed`, and exactly one of `reply` and
 * `message` is non-empty. `options.fetchImpl` is the network (a test's fake),
 * `options.timeoutMs` the clock, `options.signal` the caller's own cancel.
 */
export async function askShell(rawQuestion, options = {}) {
  const question = String(rawQuestion ?? "").trim();
  if (!question) return failure("blank", 0);

  const key = question.toLowerCase().replace(/\s+/g, " ");
  if (answers.has(key)) {
    const answer = answers.get(key);
    return { status: "cached", code: 200, reply: answer.reply, cachedAt: answer.cachedAt, message: "" };
  }

  const fetchImpl = options.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== "function") return failure("offline", 0);

  const clock = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    clock.abort();
  }, options.timeoutMs ?? ASK_TIMEOUT_MS);

  // Closing the terminal should drop the question rather than leave it in
  // flight, so the caller's own cancel is folded into the same clock.
  const outer = options.signal;
  const cancel = () => clock.abort();
  if (outer) {
    if (outer.aborted) clock.abort();
    else outer.addEventListener("abort", cancel, { once: true });
  }

  try {
    const res = await fetchImpl("/api/shell", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question, ...(options.model ? { model: options.model } : {}) }),
      signal: clock.signal,
    });

    // 404 is the static export's own answer: the route is not in this build.
    if (res.status === 404) return failure("notWired", 404);
    if (res.status === 429) return failure("limited", 429);

    const data = await res.json().catch(() => null);
    if (!res.ok) return failure(res.status >= 500 ? "server" : "malformed", res.status);

    const reply = typeof data?.reply === "string" ? data.reply.trim() : "";
    if (!reply) return failure("empty", res.status);

    const cachedAt = Number.isFinite(data.cachedAt) ? data.cachedAt : Date.now();
    // The lane the answer came from, when the host says: a surface can report
    // which model actually produced a reply instead of implying a pool.
    const lane = typeof data.lane === "string" ? data.lane : "";
    const model = typeof data.model === "string" ? data.model : "";
    if (data.source === "facts") {
      return { status: "facts", code: res.status, reply, cachedAt: null, lane, model, message: "" };
    }
    if (data.source === "cache") {
      remember(key, reply, cachedAt);
      return { status: "lastKnownGood", code: res.status, reply, cachedAt, lane, model, message: "" };
    }

    remember(key, reply, cachedAt);
    return { status: "ok", code: res.status, reply, cachedAt, lane, model, message: "" };
  } catch {
    // A fetch that never answered is either the clock or a network that is
    // not there; the two are different sentences, so the clock is tracked.
    return timedOut ? failure("timeout", 0) : failure("offline", 0);
  } finally {
    clearTimeout(timer);
    if (outer) outer.removeEventListener("abort", cancel);
  }
}
