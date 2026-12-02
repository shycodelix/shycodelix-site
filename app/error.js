"use client";

/* ---------------------------------------------------------------------------
   Any other route's last line.

   This one renders inside the root layout, so the rail and the typefaces are
   already there; it only has to say what happened and offer the way back.
   --------------------------------------------------------------------------- */

export default function Error({ error, reset }) {
  return (
    <main className="lost">
      <div className="lost-win" role="alertdialog" aria-labelledby="route-error">
        <div className="lost-bar">shycodelix OS</div>
        <div className="lost-body">
          <p className="lost-title" id="route-error">This page stopped responding.</p>
          <p className="note">
            Something in this route failed while loading. Trying again is safe;
            the record lives in the files, not in this page.
          </p>
          {error?.digest ? <p className="lost-code">Error {error.digest}</p> : null}
          <div className="lost-actions">
            <button type="button" className="btn primary" onClick={() => reset()}>Try again</button>
            <a className="btn" href="/">Back to the reader</a>
          </div>
        </div>
      </div>
    </main>
  );
}
