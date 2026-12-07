/* ---------------------------------------------------------------------------
   Avante Engine — the input buffer.

   A jump pressed one frame before landing has to jump, and a jump pressed just
   after walking off a ledge has to jump too. Both are the same idea: remember a
   press for a moment, remember the ground for a moment, and let the pairing
   happen inside the window instead of exactly on the frame.

   The buffer is also the one place a keyboard, a touch control and a gamepad
   meet: each caller reports `press`/`release` per action, and the simulation
   reads actions, never devices.
   --------------------------------------------------------------------------- */

export const ACTIONS = Object.freeze(["left", "right", "up", "down", "jump", "dash", "use"]);

export function createInputBuffer({
  bufferTime = 0.12,
  coyoteTime = 0.1,
  deadzone = 0.15,
  size = ACTIONS.length,
} = {}) {
  const buffer = new Map();
  const held = new Map();
  const pressWindow = Math.max(0, Number(bufferTime) || 0);
  const coyoteWindow = Math.max(0, Number(coyoteTime) || 0);
  const axisDeadzone = Math.min(0.9, Math.max(0, Number(deadzone) || 0));
  let grounded = false;
  let coyote = 0;

  const remaining = (action) => buffer.get(action) || 0;

  const api = {
    /** A press this frame: remembered for `bufferTime` seconds. */
    press(action, value = 1) {
      if (typeof action !== "string" || !action) return api;
      held.set(action, clamp(value, -1, 1));
      buffer.set(action, pressWindow);
      return api;
    },

    /** Release: the action stops counting as held, the press keeps its window. */
    release(action) {
      held.set(action, 0);
      return api;
    },

    /** The value a held action reports, -1 to 1. */
    value(action) {
      return held.get(action) || 0;
    },

    /**
     * Two actions as one axis, with a deadzone that snaps to zero. The value is
     * signed by direction: holding the positive action gives +1, the negative
     * one gives -1, whichever sign its own reported value used.
     */
    axis(negative, positive) {
      const value = Math.abs(held.get(positive) || 0) - Math.abs(held.get(negative) || 0);
      return Math.abs(value) < axisDeadzone ? 0 : clamp(value, -1, 1);
    },

    /** Whether `action` is still inside its buffer window. */
    buffered(action) {
      return remaining(action) > 0;
    },

    /** Spend a buffered press. True once per press. */
    consume(action) {
      if (remaining(action) <= 0) return false;
      buffer.delete(action);
      return true;
    },

    /**
     * The ground changed. Leaving it starts the coyote window; landing ends it,
     * so a jump on the same frame as the landing is a ground jump.
     */
    setGrounded(next) {
      const on = Boolean(next);
      if (grounded && !on) coyote = coyoteWindow;
      if (on) coyote = 0;
      grounded = on;
      return api;
    },

    /** Whether a jump is allowed right now, without spending the press. */
    canJump() {
      return (grounded || coyote > 0) && remaining("jump") > 0;
    },

    /**
     * Take the jump if the buffer and the ground/coyote window overlap. True
     * once per press, and never twice from one press.
     */
    jump() {
      if (!api.canJump()) return false;
      buffer.delete("jump");
      coyote = 0;
      return true;
    },

    /** Age every window. Call once per simulation step, never per render. */
    tick(dt) {
      const step = Math.max(0, Number(dt) || 0);
      if (!step) return api;
      for (const [action, left] of buffer) {
        const next = left - step;
        if (next <= 0) buffer.delete(action);
        else buffer.set(action, next);
      }
      if (coyote > 0) coyote = Math.max(0, coyote - step);
      return api;
    },

    get grounded() { return grounded; },
    get coyote() { return coyote; },
    /** The buffer's size, for a test or a debug overlay. */
    get size() { return Math.max(size, buffer.size + held.size); },
    clear() {
      buffer.clear();
      held.clear();
      coyote = 0;
    },
  };

  return api;
}

function clamp(value, low, high) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.min(high, Math.max(low, number));
}
