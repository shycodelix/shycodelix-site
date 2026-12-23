"use client";

/**
 * A short ledger trace: three thin bars that pulse on the shared motion
 * tokens. It sits on the ledger edge and does not take space in the flow.
 * Motion stays on; no reduced-motion downgrade.
 */
export default function HomeLedgerTrace() {
  return (
    <div className="ho-trace" aria-hidden="true">
      <span className="ho-trace-bar" />
      <span className="ho-trace-bar" />
      <span className="ho-trace-bar" />
    </div>
  );
}
