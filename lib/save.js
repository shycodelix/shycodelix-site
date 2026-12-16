/* ---------------------------------------------------------------------------
 * Saving a blob the browser made.
 *
 * One function because every panel needs the same four lines, and because the
 * object URL has to be revoked after the click or the file stays in memory for
 * as long as the tab does.
 * --------------------------------------------------------------------------- */

export function saveBlob(blob, name) {
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}

/** A name a download can carry: the file's own, with a new extension. */
export function nameFor(original, extension) {
  const base = String(original || "file").replace(/\.[^.]+$/, "").replace(/[^a-z0-9-]+/gi, "-").toLowerCase();
  return `${base || "file"}.${extension}`;
}
