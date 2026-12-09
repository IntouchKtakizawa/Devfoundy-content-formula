# Technical implementation

**[verified]** unless tagged. Versions are pinned in `package.json` / `package-lock.json`.

## Stack

| Piece | Version | Role |
|---|---|---|
| Remotion (`remotion`, `@remotion/cli`, `@remotion/bundler`, `@remotion/renderer`) | 4.0.549 (all pinned equal) | Timeline, headless Chromium frame capture, ffmpeg encode, audio mux |
| React / ReactDOM | 19.3.1 | Host component + DOM overlay |
| three | 0.187.0 | Raw WebGL scene (not React Three Fiber) |
| TypeScript | ^7.0.2 | `tsc --noEmit` is the only static check; there is no test runner or linter |
| Node | developed on v26.12.1 (npm 11.20.0); `engines: >=20` is a **recommendation**, not tested on 20 | |
| Python (optional) | numpy 2.5.5, scipy 1.18.1, pillow 13.0.0 | `scripts/music.py`, `scripts/contact-sheet.py` |

## Architecture

```
Remotion Composition ── Main.tsx (host)
   │   canvas  ←── Engine<W>.renderFrame(frame)  (synchronous, in useLayoutEffect)
   │               └─ Pipeline.render(scene, camera, world.update, subTimes[], frame, world.grade)
   │   <Overlay/>  DOM kinetic type, pure function of useCurrentFrame()
   │   <Audio/>
SceneWorld  (your film)  = { scene, camera, update(t), grade(t), load(), dispose() }
   built from components/{core,scene,brand,overlay}
```

### Determinism contract

* `Engine.renderFrame(frame)` computes `t0 = frame / fps` and K sub-times spread over the shutter
  (`±shutterAngle/360/fps/2`, default 180° → ±0.25/60 s). `world.update(t)` is called once per sub-time and **must be
  a pure function of `t`** (it may cache work keyed by frame, e.g. canvas repaints).
* Grain/dither are seeded by `frame % 997`, never by time or `Math.random`.
* No wall-clock, no RAF, no CSS animation in the overlay. This is what makes byte-for-byte regression checks possible
  (used to validate the extraction of `components/`: 8 frames compared, all identical).

### The host component (`Main.tsx`) — pattern to copy

1. Create the canvas; in `useEffect` call `Engine.create(canvas, cfg, (renderer) => new World(renderer))`.
2. Hold the render with `useDelayRender().delayRender()` until assets are loaded (`world.load()` awaits fonts, JSON, images).
   The first frame is rendered inside the `.then` *before* `continueRender`.
3. `useLayoutEffect(() => engine.renderFrame(frame), [frame, ready])` — the canvas is drawn synchronously in the same commit
   as the DOM overlay so Remotion never captures a stale canvas.
4. `preserveDrawingBuffer: true` on the renderer is required so the capture can read the canvas.
5. The delay-render timeout is set generously to 120 s in `remotion.config.ts` to cover engine init, asset loading and texture builds.

### Render pipeline — `components/core/pipeline.ts`

Per output frame:

1. **K sub-frame scene renders** into a 4× MSAA `HalfFloatType` target with a depth texture (`NoToneMapping`, linear).
2. Each is added into an accumulation target with weight `1/K` (`CustomBlending`, `One + One`) → true shutter motion blur.
3. **`UnrealBloomPass`** (radius 0.6, threshold 1.1 in HDR units, strength = `grade.bloom`, 0.45 in the film) blended in place.
4. **Final shader** (`FINAL_FRAG`), in order: optional golden-angle disc DOF (22 taps, **off**: `aperture: 0`) → chromatic
   aberration → exposure → radial flash → **Khronos PBR Neutral tone map** → mild contrast curve (`mix(c, c²(3−2c), .22)`) →
   vignette → fade → manual sRGB encode → frame-seeded triangular grain (+1/255 dither).

`GradeParams = { fade, flash, exposure, aberr, vignette, grain, focus, aperture, bloom }` — what your `world.grade(t)` returns.
Film values: exposure 1, vignette 0.4, grain 0.014, bloom 0.45, aberration 0.008 baseline.

`THREE.WebGLRenderer`: `antialias: false` (MSAA is on the render target), `alpha: false`, pixel ratio 1,
`outputColorSpace = SRGB` but the final pass does its own encode. Materials meant to keep exact painted colours
(`UIPanel` screens, gates, nodes) set `toneMapped: false`.

## Module reference

| Module | Exports (main) |
|---|---|
| `components/brand/tokens.ts` | `C`, `SCHOOL`, `SchoolId`, `FONT_SANS/SERIF/MONO`, `ACADEMY_URL` |
| `components/core/math.ts` | easing + `inv`, `win`, `wobble`, `mulberry32`, `hashString` (see [`ANIMATION_SYSTEM.md`](ANIMATION_SYSTEM.md)) |
| `components/core/engine.ts` | `SceneWorld`, `EngineConfig`, `Engine.create / renderFrame / dispose` |
| `components/core/pipeline.ts` | `Pipeline`, `GradeParams` |
| `components/core/camera.ts` | `CameraRig`, `CamKey`, `viewDepth` |
| `components/core/common.ts` | `buildEnvironment`, `glowTexture`, `roundedPlane`, `roundedRectShape`, `RoundedBoxGeometry`, `makeDust` |
| `components/core/network.ts` | `makeNet(edges, {color,width,opacity,pulseColor,pulseSize,pulseEvery,seed,resolution})` → `{group,setReveal,setOpacity,setTime,…}`; `DEFAULT_RESOLUTION` |
| `components/scene/logo.ts` | `buildLogo(env)` → `{group, pose, mats}`; `TILE`, `S` |
| `components/scene/markStage.ts` | `buildMarkStage({env,glow,z,floorLen,seed})` → `{group, logo, dustMats, set(t, MarkState)}`; `FLOOR_Y`, `LOGO_Y` |
| `components/scene/panels.ts` | `UIPanel` (`paint`, `setOpacity`, `setTint`), `makeCardMesh`, `setGlowTexture`, `loadImage`, `ensureFonts` |
| `components/scene/ui.ts` | Canvas painters: `drawEditor`, `drawTerminal`, `drawTokens`, `drawComponents`, `drawGraphPanel`, `drawBrowser`, `drawPhone`, `drawAcademy`, `drawCourseCard`, `drawCover`, `drawMark`, helpers `rr`, `txt`, `wrapLines`; `CARD_W/H`; `Course` type |
| `components/overlay/index.tsx` | `Kinetic`, `Scrim`, `Chapter`, `UrlPill` |

`UIPanel` details: constructed with `{ w (world width), px:[w,h], draw(g,t), animated?, radius?, glow?, env?, basic?, thick?, fog? }`.
Its group is **invisible until it has been painted once and has opacity > 0.003**. Call `paint(t)` only while the panel
could be on screen (animated panels repaint each call; static ones paint once).

## Render commands

```bash
# stills: ~0.5–0.9 s/frame after the first bundle
npm run still:original -- 100 200 603
# full render exactly as shipped (original film); needs python3 + numpy + scipy because it first regenerates the score
npm run render:original
#  = npm run music:original && remotion render <entry> DevFoundyLaunch out/devfoundy-launch.mp4 --public-dir=<public>
#      --props='{"subsamples":8,"overlay":true,"audio":true}' --gl=angle --crf 16 --pixel-format yuv420p --concurrency=4
# a few seconds with audio (smoke test): add --frames=0-179 and --props='{"subsamples":2,"overlay":true,"audio":true}'
```

`remotion.config.ts`: PNG intermediate frames, overwrite on, ANGLE GL, 120 s delayRender timeout, `h264`, CRF 15 default (the
`render:*` scripts override to 16), `yuv420p`. Props: `subsamples` (1 = fast preview, 8 = delivery) and `overlay`
(`false` renders the 3D plate without text), and, in the original film, `audio` (`true` mounts the WAV; it **must** exist first — a missing
file makes the render fail with a 404, which is why it defaults to `false`).

### Measurements (from the original build, same machine, not a benchmark)

* ≈ 0.15 s/frame for a draft render; the sub-sample count barely moved cost (K = 6 ≈ K = 1) because bloom, canvas repaint and
  encode dominated. The final K = 8 render of 1800 frames completed in a few minutes (not timed precisely).
* Output: 1920×1080 @ 60 fps, 1800 frames, 30.000 s, H.264 `yuv420p`, ≈ 58 MB at CRF 16; AAC 48 kHz stereo (30.016 s).
* The ranged smoke render of this repo (`--frames=0-179`, K = 2) produced a 3.000 s H.264 + AAC file.

## Fonts

The painters and overlay use `"Helvetica Neue"`, `"Iowan Old Style"` and the system monospace. `ensureFonts()` triggers
`document.fonts.load` for them before the first draw. They exist on macOS; on other systems the fallback stacks in `tokens.ts`
apply and metrics change. **Fonts are not redistributed.** If a future film must render on Linux CI, bundle a licensed
brand font via Remotion's `staticFile` + `@font-face` — **[recommendation]**, not done.

## Gotchas (the short list — details in [`LESSONS_LEARNED.md`](LESSONS_LEARNED.md))

* A transparent mesh at opacity 0 still **writes depth** and can punch holes in whatever is drawn after it. Hide groups
  (`visible = false`) when opacity ≈ 0.
* Never use CSS `transition`/`animation`; derive everything from `t`.
* `ffmpeg` is not on `PATH`; use `npx remotion ffmpeg` / `npx remotion ffprobe`. Its build lacks the `xstack` filter, so
  build contact sheets with Pillow. `-vf select=eq(n\,N)` also failed to parse here; extract with `-ss <frame/60>` instead.
* Hard-coded 16:9 in `World` (camera aspect) and pixel offsets in overlays — see "Known gaps" in `CLAUDE.md`.
* Placeholder note: with screenshots missing the browser console shows 404s for `public/img/*`; this is expected and handled.

## Recommendations **[recommendation]**

* Add a CI job: `npm ci && npm run typecheck && npm run check:docs`. Not set up.
* Add a pixel-regression script that renders N frames and compares hashes against a committed manifest (the manual
  version of this is how the refactor was verified).
* If DOF is wanted, enable `aperture`, drive `focus` with `viewDepth(camera, heroPoint)` per shot, and review for halos.
