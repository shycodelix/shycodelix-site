/* Which surface owns which route, and the page served for the other one. */
export const ROUTE_MAP = {
  world: ["os", "room"],
  pages: ["", "links", "work", "work/avante", "work/lilith", "work/pubg-mobile", "work/red-bull-wings-cup", "work/shycodelix-site", "work/ti11", "work/vcl-ph", "os/desktop"],
};

export const SURFACES = Object.keys(ROUTE_MAP);

/** The URL a route's redirect sends the reader to. */
export function targetFor(route, otherUrl) {
  const path = route ? "/" + route + "/" : "/";
  return new URL(path, otherUrl).href;
}

/**
 * The page served in place of a route the other surface owns. A meta refresh,
 * a canonical link and a script: three ways, because one is blocked somewhere.
 */
export function redirectPage(url) {
  const safe = String(url).replace(/"/g, "&quot;");
  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta http-equiv="refresh" content="0; url=' + safe + '">',
    '<link rel="canonical" href="' + safe + '">',
    '<meta name="robots" content="noindex">',
    "<title>Moved</title>",
    "</head>",
    "<body>",
    '<p>This page lives on the other deployment: <a href="' + safe + '">' + safe + '</a>.</p>',
    '<script>location.replace("' + safe + '");</script>',
    "</body>",
    "</html>",
    "",
  ].join("\n");
}
