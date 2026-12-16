# Deploys: the world apart from the pages

One repository, two Vercel projects. The world (3D, heavy, experimental) cannot
take the pages down, and a broken `Hero.glb` cannot take the front door with it.

## What each project builds

| project | command | owns |
| :--- | :--- | :--- |
| the current site | `npm run build:pages` | `/`, `/links/`, `/work/**`, `/os/desktop/` |
| the world | `npm run build:world` | `/os`, `/room` |

Both build the same export. After the build, every route the other surface owns
is replaced with a small redirect page (meta refresh, canonical, script) that
sends the reader to the project that owns it. The world build also writes
`out/surface.json`, so a deploy can be read back: its surface, the routes it
owns and the routes it redirects.

## What you must create in Vercel, once

1. A second project from this same repository. Name it for the world.
2. On the world project: `AVANTE_SURFACE=world`, `AVANTE_MAIN_SITE_URL=https://shycodelix.vercel.app`,
   build command `npm run build:world`.
3. On the current project: `AVANTE_SURFACE=pages`,
   `AVANTE_WORLD_SITE_URL=https://<the world project's production URL>`,
   build command `npm run build:pages`.
4. Point the world's domain (or path) at the world project. The site keeps
   `shycodelix.vercel.app`.

A missing URL variable stops the build with its name, rather than shipping a
redirect to nowhere.
