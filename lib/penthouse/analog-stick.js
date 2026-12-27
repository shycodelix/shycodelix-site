/**
 * A fixed virtual stick. One pointer owns it from touch-down to release; the
 * centre never moves. Axes leave the dead zone at 0 and reach 1 at full travel,
 * so the room solver keeps deciding speed, collision and pace.
 */
export const STICK = Object.freeze({ dead: 0.16, travel: 0.32 });

/** Offset from the centre in pixels → thumb offset in pixels and unit axes. */
export function stickVector(dx, dy, reach) {
  const length = Math.hypot(dx, dy);
  if (!(reach > 0) || !Number.isFinite(length) || length === 0) return { x: 0, y: 0, right: 0, forward: 0 };
  const pull = Math.min(1, length / reach);
  const x = (dx / length) * pull * reach, y = (dy / length) * pull * reach;
  const power = Math.max(0, (pull - STICK.dead) / (1 - STICK.dead));
  if (!power) return { x, y, right: 0, forward: 0 };
  return { x, y, right: (dx / length) * power, forward: -(dy / length) * power };
}

export function createAnalogStick() {
  let owner = null, centre = null, now = stickVector(0, 0, 1), watcher = null;
  const set = (next) => { now = next; watcher?.(now, owner !== null); };
  const aim = (x, y) => set(stickVector(x - centre.x, y - centre.y, centre.reach));
  return {
    /** Take the stick. A second finger is refused while the first holds it. */
    grab(id, x, y, box) {
      if (owner !== null) return false;
      owner = id;
      centre = { x: box.left + box.width / 2, y: box.top + box.height / 2, reach: box.width * STICK.travel };
      aim(x, y);
      return true;
    },
    move(id, x, y) {
      if (owner === null || id !== owner) return false;
      aim(x, y);
      return true;
    },
    release(id) {
      if (owner === null || id !== owner) return false;
      owner = null;
      set(stickVector(0, 0, 1));
      return true;
    },
    /** Blur, hidden page, modal or route change: the finger must touch down again. */
    clear() { if (owner !== null) this.release(owner); },
    watch(fn) { watcher = fn; return () => { if (watcher === fn) watcher = null; }; },
    get right() { return now.right; },
    get forward() { return now.forward; },
    get owner() { return owner; },
  };
}
