# Lessons learned

Chronological-ish record of what went wrong, how it was found, and the fix. **Read before debugging** — most of these will
bite again. All entries are from the original build unless tagged *(transfer)* (found while moving it into this repo).

## Rendering / engine

| Problem | Cause | Fix |
|---|---|---|
| **Dark notches / holes cut into the Academy window at ≈ 10 s** (found only in frames extracted from the final MP4; a 9-frame sheet had hidden it) | Satellite and featured cards sat *behind* the window plane at that moment. Their transparent materials were at opacity 0 but still **wrote depth**, so the window failed the depth test where their slabs were. | `group.visible = opacity > 0.003` for every transparent group; hide them outside their scene. Bisected by hiding the suspects and re-rendering one frame. `UIPanel.setOpacity` already did this — new object types must too. |
| Unpainted panels flashed as black rectangles with a glow | Panel drawn before its first canvas paint | `UIPanel` group starts invisible; `setOpacity` only shows it once painted |
| Cards faced away from the sphere centre | Wrong `lookAt` argument order | `Matrix4.lookAt(origin, end, up)` then take the quaternion |
| Gate bars formed giant X beams | Bars rotated 90° off | Rotate `+ π/2`; make gates larger; ring is a thin torus |
| Floor produced a blue/orange blob | Point-light specular on a standard-material floor | Unlit `MeshBasicMaterial` floor with an alpha-mask radial fade, a faint additive grid, a bounce-glow sprite, and a mirrored logo clone for the reflection |
| Uniform cream "flash" turned frames into grey washes | Full-frame additive | Radial cubic falloff, lower amplitude (1.1–1.8) |
| Oversized blurry dust | Point-size formula | `clamp(size·(0.4+r)·14/max(d,2)·(res/1080), 1.2, 22)` |
| Over-exposed tile and bloom | Lights and bloom threshold too hot | Lower lights; bloom threshold 1.1; reduce halo and sweep light |
| Tile colour wrong | First pass `250/104/84` (too blue-ish); after cutting clearcoat/env it dropped to `232/67/26` (too dark) *(measured this session)* | Emissive 0.12 → 0.6 on the tile ⇒ `246/91/62` vs target `251/99/62`. **Measure pixels; don't trust the eye** |
| Window white-out during pass-through | Bright light surface filling the frame | `setTint` ramps the screen to 8 % brightness over 11.55–12.15 s while the camera dives |
| Camera aspect fixed at 16/9 | Hard-coded in `World` | *(transfer)* the starter derives it from config; the original is unchanged |

## Motion and timing

* **Blank Academy hero at arrival.** The window faded in from 8.7 s but its headline typed from 10.15 s, so it sat empty for a
  second. Moved the typing windows 0.8 s earlier (head 9.35–10.4, sub 9.7–10.8, cover 9.55–10.6, count 10.1–11.9).
* **Dense, cluttered S2 opening** at 4.4–5.0 s: spread panels in depth (z −11 … −50), staggered `appear` by camera arrival.
* **Decor bars read as glitches.** Dark glossy bars among the floating primitives looked like rendering errors; removed, and
  primitives fade 8.8–9.6 s.
* *(transfer)* **Starter template had empty frames** once the camera passed the last panel (panels ~5 units from the path
  are only visible when ≥ ~9 units ahead). Added `PANEL_DZ` spacing and a camera that stops 13 units short of the last panel.

## Typography

* Kinetic lines were off-centre inside flex containers with absolutely-positioned children → give the wrapper
  `left: 0; right: 0; text-align: center`.
* "Find your next course." lost its space (letter-spaced segments) → measure the first segment's width in the painter.
* The chapter tag collided with the Academy window's nav → bottom-right dark pill.
* Light-theme Academy replaced the first dark version, which had too little contrast against the dark stage.

## Data / tooling

* `drawCourseCard` crashed for 14 courses with `track: null` → type `track: string | null` and fall back to the school name.
* `ffmpeg` is not on PATH (use `npx remotion ffmpeg`); its build has no `xstack`, so the original `sheet.sh` helper (which used it; not shipped)
  was dropped in favour of `scripts/contact-sheet.py`; `select=eq(n\,N)` failed to parse → seek with `-ss`.
* System Python is externally managed (PEP 668) and lacks Pillow → use a venv.
* `@react-three/fiber`, `@remotion/three`, `@remotion/media-utils` and `playwright-core` were in the original `package.json`
  but unused by the film; dropped *(transfer)*.
* The original `loadAssets` hard-failed if a screenshot was missing → *(transfer)* placeholder fallback in `assets.ts`.

## What worked well

* **One persistent world + one camera rail** instead of scenes: transitions come for free and always feel physical.
* **`inv(a,b,t)` windows for everything** — trivial to retime, trivial to reason about.
* **Stills-first review** (≈ 1 s/frame) with contact sheets, then re-checking frames from the encoded MP4.
* **Pixel measurements and byte comparisons** for colour and for refactor safety.
* **Canvas-painted UI from real data** — honest, sharp, and animatable.
* **Synthesising the score** — nothing to license, and the beat grid could be matched to the cuts.

## Known weaknesses of the shipped film (honest list)

* Frames ≈ 12.1–12.2 s (just after the pass-through flash) are a flat grey haze for a few frames.
* S1's floor/haze, the S4 look and the S5 composition were never polished beyond "good" — candidates for a future pass.
* Depth of field exists but was never enabled; no shot uses a focus pull.
* The score was never auditioned by a person.
* Only 16:9 @ 60 fps was rendered.

## Recommendations **[recommendation]**

1. Bundle a licensed brand font so renders don't depend on macOS system fonts.
2. Add a committed pixel-hash manifest and a CI job (`typecheck` + `check:docs` + a handful of still hashes).
3. Make `World`'s camera aspect and overlay layout driven by the composition size, then build real 9:16 variants.
4. Move the remaining hard-coded colours (`#8e92ff`, `#0b0c26`, `#9ea2ff`, `#6f73f0`) into `tokens.ts`.
5. Split `components/scene/ui.ts` (≈ 590 lines) into painter-per-file as it grows.
6. Replace `drawAcademy`'s hard-wired copy with a parameter object so Academy announcements need no code changes.
