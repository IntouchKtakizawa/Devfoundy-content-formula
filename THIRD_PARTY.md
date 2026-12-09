# Third-party software and attribution

This list is informational. Check each package's own license file (`node_modules/<pkg>/LICENSE*`) — it is the authority.

| Package | Version | License (as published) | Note |
|---|---|---|---|
| remotion, @remotion/cli, @remotion/bundler, @remotion/renderer | 4.0.549 | **Remotion License** (free for individuals, for-profit organisations with ≤ 3 employees, non-profits; company license required for larger for-profit organisations — read `node_modules/remotion/LICENSE.md`) | Confirm DevFoundy's eligibility before commercial use |
| three | 0.187.0 | MIT | Also provides `three/examples/jsm/*` used here (`UnrealBloomPass`, `LineSegments2`, `LineMaterial`, `RoundedBoxGeometry`) |
| react, react-dom | 19.3.1 | MIT | |
| typescript, @types/* | see lockfile | Apache-2.0 / MIT | dev only |
| numpy, scipy, pillow | see `docs/TECHNICAL_IMPLEMENTATION.md` | BSD-style / HPND | optional Python helpers, not vendored |

Algorithms referenced in code comments: Khronos PBR Neutral tone mapping (`neutral()` in `pipeline.ts`), Catmull-Rom splines,
golden-angle disc sampling, Fibonacci sphere distribution. The GLSL and TypeScript here are original implementations.

No fonts, stock media, third-party music, 3D models or AI-generated media are included.
