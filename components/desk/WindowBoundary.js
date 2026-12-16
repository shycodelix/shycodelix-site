"use client";

import { Component, Fragment } from "react";

/* ---------------------------------------------------------------------------
   WindowBoundary — one app's fault is not the desk's fault.

   The crash this exists for was a missing sprite key: SKULLMUG_TV.EXE opened
   and the title bar's <Sprite> threw on undefined, which unmounted the whole
   route and left the reader with "This page stopped responding" instead of a
   desktop. The sprite is fixed, but the class of failure is not: a window is a
   program, and a program that fails should close its own frame.

   A boundary per window means the taskbar, the icons and every other open app
   survive. "Reload this app" remounts just this body (the key bumps), and
   "Reset desktop session" is the recovery path for saved state that has gone
   bad — it clears the one thing the desk persists.
   --------------------------------------------------------------------------- */

export default class WindowBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false, attempt: 0 };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    this.props.onFault?.(error);
  }

  reset = () => {
    // A body whose fault came from the address cannot recover while the address
    // still asks for it, so the reload gives it a clean one.
    this.props.onReload?.();
    this.setState((state) => ({ failed: false, attempt: state.attempt + 1 }));
  };

  render() {
    if (this.state.failed) {
      return (
        <div className="win-fault" role="alert">
          <p>
            <b>{this.props.title || "This window"} stopped.</b> The desktop is fine — the window is what failed.
          </p>
          <div className="win-fault-actions">
            <button type="button" onClick={this.reset}>Reload this app</button>
            <button type="button" onClick={this.props.onResetSession}>Reset desktop session</button>
          </div>
        </div>
      );
    }
    // The attempt is part of the key, so a reload really remounts the body
    // instead of handing React the same broken tree again. A fragment, not a
    // div: the window's CSS expects the app to be the window's own child.
    return <Fragment key={this.state.attempt}>{this.props.children}</Fragment>;
  }
}
