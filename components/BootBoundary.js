"use client";
import { Component } from "react";

/* ---------------------------------------------------------------------------
   The boot screen's own boundary.

   The boot is a splash: if it cannot start, the desk behind it still works, so
   its failure must never take the desktop down with it — which is exactly what
   an uncaught throw at Boot mount did. This catches it, hands the desk back by
   calling `onSkip` (the same path the Skip button and Escape take), and leaves
   the message on `window.__shyBootError` so a check can name what broke instead
   of reporting a button that never appeared.
   --------------------------------------------------------------------------- */
export default class BootBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    const message = String((error && error.message) || error);
    try { window.__shyBootError = message; } catch {}
    if (typeof console !== "undefined" && console.warn) console.warn("shycodelix OS boot skipped:", message);
    this.props.onSkip?.();
    // The desk appears either way. The difference is worth one line to the
    // visitor: a machine that skipped its startup screen is not a machine that
    // booted, and the desktop says which one this was.
    this.props.onFailed?.(message);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
