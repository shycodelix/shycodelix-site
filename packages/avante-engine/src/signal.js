/* ---------------------------------------------------------------------------
   Avante Engine — signals.

   Roblox services talk in events: a sector finishes streaming, a prefab is
   spawned, the lighting preset changes. This is that event bus, and nothing
   more: a `Set` of listeners per named signal, a handle that disconnects
   itself, and a `fire` that survives a listener throwing.

   Why not `EventTarget`: it allocates a `CustomEvent` per emit, and a sector
   load fires a signal per entity. Why not a `Map<string, Function[]>`: removing
   a listener during dispatch would shift the array under the loop, which is
   exactly when a "despawn on spawn" hook runs. A `Set` with a snapshot copy is
   the small, correct version.

   A listener that throws must not stop the others — one broken HUD hook cannot
   be allowed to swallow a spawn event. The error is reported to the caller's
   `onError` (or re-thrown asynchronously so it still reaches the console).
   --------------------------------------------------------------------------- */

/** A handle is the only way to unsubscribe, so nobody has to keep the function. */
let nextConnection = 1;

/**
 * One named signal.
 * @template T
 * @param {string} name
 * @param {{ onError?: (error: unknown, name: string) => void }} [options]
 */
export function createSignal(name = "signal", { onError } = {}) {
  /** @type {Set<(payload: T) => void>} */
  const listeners = new Set();
  let fired = 0;
  let last;

  /** @param {(payload: T) => void} listener */
  function connect(listener) {
    if (typeof listener !== "function") {
      throw new TypeError(`signal "${name}": a listener is a function`);
    }
    listeners.add(listener);
    const id = nextConnection++;
    let live = true;
    return {
      id,
      get connected() {
        return live;
      },
      disconnect() {
        if (!live) return false;
        live = false;
        return listeners.delete(listener);
      },
    };
  }

  /** Connect for exactly one emit. */
  function once(listener) {
    const handle = connect((payload) => {
      handle.disconnect();
      listener(payload);
    });
    return handle;
  }

  /**
   * Emit. The listener set is snapshotted so a listener may disconnect itself
   * (or another) during dispatch without the loop skipping one.
   */
  function fire(payload) {
    fired += 1;
    last = payload;
    for (const listener of [...listeners]) {
      if (!listeners.has(listener)) continue;
      try {
        listener(payload);
      } catch (error) {
        if (onError) onError(error, name);
        // Re-throw out of band: the emit itself has to finish for everyone else.
        else setTimeout(() => {
          throw error;
        }, 0);
      }
    }
    return listeners.size;
  }

  /** Drop every listener. Called by `dispose`, never by a normal frame. */
  function clear() {
    listeners.clear();
  }

  return {
    name,
    connect,
    once,
    fire,
    clear,
    get listenerCount() {
      return listeners.size;
    },
    get fired() {
      return fired;
    },
    get last() {
      return last;
    },
  };
}

/**
 * A named bag of signals: `createSignalBag("workspace", ["Spawned", ...])`.
 * Services expose one of these instead of a dozen loose functions, and a test
 * can assert that every documented event exists.
 * @param {string} prefix
 * @param {readonly string[]} names
 */
export function createSignalBag(prefix, names) {
  /** @type {Record<string, ReturnType<typeof createSignal>>} */
  const signals = {};
  for (const name of names) signals[name] = createSignal(`${prefix}.${name}`);
  return {
    names: Object.freeze([...names]),
    /** @param {string} name */
    at(name) {
      return signals[name] || null;
    },
    /** Fire one named signal; an unknown name is a caller bug, not a crash. */
    fire(name, payload) {
      const signal = signals[name];
      if (!signal) return 0;
      return signal.fire(payload);
    },
    clear() {
      for (const signal of Object.values(signals)) signal.clear();
    },
  };
}

/**
 * The lifecycle phases every service runs in, in order. Roblox has
 * `RunService.Heartbeat`; Unity has `FixedUpdate` then `Update` then a render
 * pass. Both are here, because a 120 Hz vehicle solver and a per-frame HUD are
 * different jobs and running them in the same loop is how physics becomes
 * frame-rate dependent.
 */
export const LIFECYCLE = Object.freeze(["Init", "FixedUpdate", "Update", "Render", "Dispose"]);

/**
 * A tiny ordered hook list per phase. `run(phase, ...args)` calls every hook in
 * registration order and keeps going when one throws, for the same reason a
 * signal does.
 */
export function createLifecycle({ onError } = {}) {
  /** @type {Map<string, Set<Function>>} */
  const hooks = new Map(LIFECYCLE.map((phase) => [phase, new Set()]));

  /** @param {"Init"|"FixedUpdate"|"Update"|"Render"|"Dispose"} phase */
  function on(phase, hook) {
    const set = hooks.get(phase);
    if (!set) throw new TypeError(`unknown lifecycle phase: ${phase}`);
    if (typeof hook !== "function") throw new TypeError(`${phase}: a hook is a function`);
    set.add(hook);
    return () => set.delete(hook);
  }

  function run(phase, ...args) {
    const set = hooks.get(phase);
    if (!set) return 0;
    let ran = 0;
    for (const hook of [...set]) {
      if (!set.has(hook)) continue;
      ran += 1;
      try {
        hook(...args);
      } catch (error) {
        if (onError) onError(error, phase);
        else setTimeout(() => {
          throw error;
        }, 0);
      }
    }
    return ran;
  }

  /** Hook counts, for the debug snapshot and for tests. */
  function stats() {
    const out = {};
    for (const [phase, set] of hooks) out[phase] = set.size;
    return out;
  }

  return { on, run, stats, phases: LIFECYCLE };
}
