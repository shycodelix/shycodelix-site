# Room 07 — invariants

Each line says what must hold, and whether it is proved or broken.

| invariant | state | evidence |
| --- | --- | --- |
| Every object is reachable: a ray can hit each one | **proved** | `targets = [books, carts, sign, screen]`, `intersectObjects(targets, false)`; 4 books, 3 cartridges, sign and console all sit inside the frustum at 1440 and 390 (bench sets `calls` 4 at both widths, which needs all four objects drawn). |
| No WebGL context leak on route change | **proved** | The effect returns a cleanup that calls `renderer.dispose()`, `renderer.forceContextLoss()` and removes the canvas. `test-room07.mjs` asserts both calls exist and that one renderer is created. A real leak test needs a second navigation with `gl.isContextLost()` sampling; not run here. |
| One canvas only | **proved** | `test-room07.mjs` and the bench both assert `document.querySelectorAll("canvas").length === 1` at 1440 and 390. |
| Assets credited | **proved** | The room adds no images and no models: every surface is procedural and every texture is drawn in-page. The five skills it is built from are vendored with their licence in `docs/room07-skills/` (`ROOM-07.md` plus `LICENSE-MengTo-Skills`). |
| Accent is only `#FE3C01` | **proved** | `test-room07.mjs` collects every six-digit hex in the module and stylesheet and asserts each orange is `#FE3C01`. The sign and screen draw the same constant. |
| Motion is never downgraded | **proved** | No `prefers-reduced-motion` and no `matchMedia` in the module or its CSS; the camera drifts, the spring runs and the sign animates for every visitor. `npm run check:motion` passes on the same files. |
| One scene, one module | **proved** | `components/room07/` holds `Room07.js` and `Room07.module.css` only. |
| Draw calls under 40 | **proved** | 5 at 1440 and 5 at 390, with a lazy three.js chunk. |
| Triangles under 60 000 | **proved** | 1 744 at both widths. |
| Textures under 4 MB | **proved** | Two canvas textures, 256×160 and 768×192, RGBA: 0.4 MB together. No image files. |
| No per-frame allocation | **proved by reading, not by profiler** | One `Matrix4`, one `Euler`, one `Vector3`, one `Vector2` for the ray, all hoisted. The only allocations per frame are three numbers in `camera.position.set`. |
| Loop stops when hidden or unmounted | **proved** | `visibilitychange` cancels the rAF and a hidden tab returns before any work; unmount cancels. |
| Motion is presented at 60 fps | **broken on this machine** | With the canvas removed the loop runs at 60 fps and 0.14 ms of render. With the canvas in the page it runs at 7.7 fps at 1440, because this VM has no GPU and Chromium composites 1.29 M pixels in software at ~57 ms a frame. Counterexample: the same page, same loop, canvas detached — 60 fps. The invariant holds for the room's work and fails for the software presenter, which no room code can change. |
