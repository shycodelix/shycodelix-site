"use client";
import { Component, Fragment } from "react";

/* ---------------------------------------------------------------------------
   One window's own safety net.

   Every program on the desktop mounts inside this, so a window that throws —
   a bad render, a chunk that failed to load, a game reading a corrupted
   score — becomes a small notice inside its own frame instead of an uncaught
   error that unmounts the whole shell and puts the route's error page where
   the desk was. The rest of the desktop keeps running; the visitor can try the
   window again or close it.
   --------------------------------------------------------------------------- */
export default class WindowBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false, attempt: 0 };
    this.retry = this.retry.bind(this);
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    const message = String((error && error.message) || error);
    try {
      const faults = (window.__shyWindowFaults = window.__shyWindowFaults || []);
      faults.push({ window: this.props.title, message });
    } catch {}
    if (typeof console !== "undefined" && console.warn) {
      console.warn(`shycodelix OS: ${this.props.title} stopped:`, message);
    }
  }

  retry() {
    this.setState((state) => ({ failed: false, attempt: state.attempt + 1 }));
  }

  render() {
    if (!this.state.failed) {
      // Keyed by the attempt, so a retry mounts the window fresh rather than
      // re-rendering the tree that just threw.
      return <Fragment key={this.state.attempt}>{this.props.children}</Fragment>;
    }
    return (
      <div className="stack win-fault" role="alert">
        <p className="pixel px-note">{this.props.title} stopped responding.</p>
        <p className="note">This window hit an error. The rest of the desktop is fine.</p>
        <div className="row2">
          <button type="button" className="btn primary" onClick={this.retry}>Try again</button>
          <button type="button" className="btn" onClick={() => this.props.onClose?.()}>Close window</button>
        </div>
      </div>
    );
  }
}
