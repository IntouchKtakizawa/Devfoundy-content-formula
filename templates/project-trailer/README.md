# project-trailer — SPEC ONLY (not implemented, not rendered)

16:9, 20–40 s. Showcase one or more real DevFoundy projects.

Beat sheet: mark hook (0–4 s) → **tunnel** of gates with the project's screens passing alternately left/right (the original S4 recipe) →
one outcome line in kinetic type → finale (mark, wordmark, URL).

**Prerequisite:** the tunnel (12 gates, 10 screens, 190-node network, wireframe terrain, dust) currently lives inside
`examples/original-devfoundy-promo/src/world.ts` (`buildTunnel`). Extract it to a new module under `components/scene/` with a parameter object
(screens, z-range, colours) and re-verify the original by byte-comparing stills before using it here.
**Assets:** rights-cleared screenshots only (see `docs/ASSET_LIBRARY.md`); use `drawBrowser` / `drawPhone` frames.
