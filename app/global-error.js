"use client";
import "./globals.css";

/* ---------------------------------------------------------------------------
   The last line of defence.

   A client component that throws while loading replaced the whole page with
   Next's cream "Application error" screen, which said nothing and offered
   nothing. This boundary keeps the shell's own file-window look and gives the
   reader two ways out, so a bad build is recoverable instead of a blank page.

   global-error replaces the root layout, so it owns <html> and <body> and has
   to bring its own stylesheet.
   --------------------------------------------------------------------------- */

export default function GlobalError({ error }) {
  return (
    <html lang="en">
      <body>
        <main className="lost">
          <div className="lost-win" role="alertdialog" aria-labelledby="ge-title">
            <div className="lost-bar">shycodelix OS</div>
            <div className="lost-body">
              <p className="lost-title" id="ge-title">
                A problem has been detected and the reader has been closed to
                prevent a blank page.
              </p>
              <p className="note">
                The page failed while loading. It is a static build, so nothing
                here is lost: reloading it is safe. If it keeps happening, the
                copy being served is older than the code that fixes it.
              </p>
              {error?.digest ? <p className="lost-code">Error {error.digest}</p> : null}
              <div className="lost-actions">
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => window.location.reload()}
                >
                  Reload the reader
                </button>
                <a className="btn" href="/links">Open the links page</a>
              </div>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
