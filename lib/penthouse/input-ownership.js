/**
 * Track each physical input source separately and derive one boolean per action.
 * Sources are namespaced by the caller, e.g. keyboard:KeyW, pointer:7, control:up.
 * `onClear` resets an analog source on every path that drops held input.
 */
export function createInputOwnership(onClear) {
  const owned = new Map();
  return {
    press(source, action) {
      if (!source || !action) return false;
      owned.set(String(source), String(action));
      return true;
    },
    release(source) {
      if (!source) return false;
      return owned.delete(String(source));
    },
    clear() {
      owned.clear();
      onClear?.();
    },
    active(action) {
      for (const current of owned.values()) {
        if (current === action) return true;
      }
      return false;
    },
    actions() {
      return new Set(owned.values());
    },
    size() {
      return owned.size;
    },
  };
}

/** True for a browser auto-repeat keydown, not a fresh press. */
export function isKeyRepeat(event) {
  return event?.repeat === true;
}
