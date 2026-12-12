"use client";
import { resetDesktopSession } from "../../../lib/storage";

/* ---------------------------------------------------------------------------
   The desktop's last line.

   Each window has its own boundary, so this is only reached when the shell
   itself cannot render. The usual cause of that is saved state, so the way out
   is not just "try again": it can also forget the saved windows and display
   choices and start the desk from scratch. Scores and secrets are kept.
   --------------------------------------------------------------------------- */

export default function DesktopError({ error, reset }) {
  const restart = () => {
    resetDesktopSession();
    // A full load rather than reset(): whatever broke may live in module state
    // the segment re-render would keep.
    window.location.assign("/os/desktop/");
  };

  return (
    <main className="lost">
      <div className="lost-win" role="alertdialog" aria-labelledby="desk-error">
        <div className="lost-bar">shycodelix OS</div>
        <div className="lost-body">
          <p className="lost-title" id="desk-error">The desktop could not start.</p>
          <p className="note">
            Something in the saved desktop state or a program failed while loading. Trying again is
            safe. If it keeps happening, reset the session: saved windows and display settings are
            forgotten, high scores and secrets are kept.
          </p>
          {error?.digest ? <p className="lost-code">Error {error.digest}</p> : null}
          <div className="lost-actions">
            <button type="button" className="btn primary" onClick={() => reset()}>Try again</button>
            <button type="button" className="btn" onClick={restart}>Reset desktop session</button>
            <a className="btn" href="/os/desktop">Desktop</a>
            <a className="btn" href="/">Back to the reader</a>
          </div>
        </div>
      </div>
    </main>
  );
}
