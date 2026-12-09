# Animation system

Everything here is **[verified]** against source unless tagged **[recommendation]**. All motion is a pure function of
time `t` (seconds): `t = frame / fps`. Nothing keeps state between frames, so any frame renders identically in any order.

## Easing and helpers — `components/core/math.ts`

| Function | Definition | Used for |
|---|---|---|
| `inv(a, b, v)` | `clamp((v − a)/(b − a))` | Turn a time window `[a,b]` into progress 0→1 — **the workhorse**; every animation is `f(inv(start, end, t))` |
| `smooth(x)` | `x²(3 − 2x)` | Fades, opacity ramps |
| `smoother(x)` | `x³(x(6x − 15) + 10)` | Very soft starts/stops |
| `easeOutExpo(x)` | `1 − 2^(−10x)` | **Entrances**: fast arrival, long settle (panels, letters, cards, camera-adjacent props) |
| `easeOutCubic/Quart` | `1 − (1−x)^3 / ^4` | Count-ups, gentle settles |
| `easeInCubic/Quart` | `x³ / x⁴` | Exits (letters leaving) |
| `easeInOutCubic/Quart` | classic | Travel between two rest states (card sphere, ghost spiral, network reveal) |
| `easeOutBack(x, s=1.4)` | overshoot | Available, not used in the shipped film |
| `win(t, a, b, c, d)` | `smooth(inv(a,b,t)) · (1 − smooth(inv(c,d,t)))` | In-hold-out envelopes |
| `lerp`, `clamp` | | |
| `mulberry32(seed)` | seeded PRNG | All "randomness" (scatter, node positions, card jitter) |
| `wobble(t, seed)` | three incommensurate sines, ≈ ±1 | Handheld drift, floating bob — deterministic noise |
| `hashString(s)` | FNV-1a 32-bit | Stable per-object phases |

**Rule of thumb that produced the premium feel:** entrances use `easeOutExpo` (fast in, long settle), exits use
`easeIn*` (accelerate away), travel between two states uses `easeInOut*`, opacity uses `smooth`.

## Camera — `components/core/camera.ts`

`CameraRig(keys).apply(camera, t)` samples a **non-uniform Catmull-Rom spline** through keyframes
`{ t, p, l, fov?, roll?, v? }` (position, look-at target, vertical fov in degrees, roll in radians, tangent scale).

* Tangents are `(P[i+1] − P[i−1]) / (t[i+1] − t[i−1])`, scaled per key by `v` (default 1). **`v: 0` makes the camera
  come to rest on that key** — the last key of the film uses it for the final glide-to-stop.
* Position, look-at, fov and roll are sampled independently with the same spline.
* **Handheld drift** is added on top: amplitude 0.035 world units on position and look-at (three different `wobble`
  seeds/frequencies per axis) and ±0.0035 rad on roll.
* The camera is built with fov 30 and aspect 16/9 and near/far 0.1/600 in the original `World` (aspect is **hard-coded** there; the
  `product-launch` starter derives it from its config).
* `viewDepth(camera, point)` gives the view-axis distance used for focus pulls (only relevant if DOF is enabled).

### The original film's camera rail

| Scene | t (s) | position `p` | look-at `l` | fov | roll (rad) | tangent scale `v` |
|---|---|---|---|---|---|---|
| S1 · the mark | 0.0 | `[6.2, 1.3, 23]` | `[0, -0.4, 0]` | 30 | 0.03 | 1 (default) |
| S1 · the mark | 1.6 | `[3.2, 0.9, 18.5]` | `[0, -0.4, 0]` | 30 | 0.012 | 1 (default) |
| S1 · the mark | 3.0 | `[0.8, 0.5, 14.2]` | `[0, -0.3, 0]` | 30 | 0 | 1 (default) |
| S1 · the mark | 3.6 | `[0.0, 0.35, 7.2]` | `[0, 0.2, -2]` | 33 | 0 | 1 (default) |
| S1 · the mark | 4.0 | `[0, 0.3, -0.8]` | `[0, 0.3, -10]` | 40 | 0 | 1 (default) |
| S2 · floating software | 5.0 | `[-1.4, 0.2, -10]` | `[-0.6, 0, -22]` | 34 | -0.025 | 1 (default) |
| S2 · floating software | 6.5 | `[1.8, 0.9, -21]` | `[1.0, 0.3, -33]` | 34 | 0.03 | 1 (default) |
| S2 · floating software | 8.0 | `[-1.5, -0.2, -33]` | `[-0.6, 0.0, -45]` | 34 | -0.02 | 1 (default) |
| S2 · floating software | 9.4 | `[0.4, 0.15, -44]` | `[0, 0, -58]` | 32 | 0 | 1 (default) |
| S3 · the Academy | 10.0 | `[0, 0.1, -50.5]` | `[0, 0, -66]` | 30 | 0 | 1 (default) |
| S3 · the Academy | 11.2 | `[-0.5, 0.2, -54.5]` | `[0.3, 0, -66]` | 30 | 0.01 | 1 (default) |
| S3 · the Academy | 11.9 | `[0, 0, -61]` | `[0, 0, -72]` | 34 | 0 | 1 (default) |
| S3 · the Academy | 12.5 | `[0, 0, -70]` | `[0.5, 0.1, -86]` | 42 | 0 | 1 (default) |
| S3 · the Academy | 13.5 | `[0.3, 0.1, -80]` | `[-2, 0.4, -92]` | 38 | -0.02 | 1 (default) |
| S3 · the Academy | 14.7 | `[1.4, 0.5, -91]` | `[-3, 0.0, -98]` | 36 | 0.03 | 1 (default) |
| S3 · the Academy | 15.8 | `[2.2, 0.7, -105]` | `[0, 0, -90]` | 36 | -0.02 | 1 (default) |
| S3 · the Academy | 17.0 | `[4, 1.2, -113]` | `[0, 0, -90]` | 36 | 0.02 | 1 (default) |
| S3 · the Academy | 17.65 | `[2.5, 0.6, -117]` | `[0, 0, -100]` | 36 | 0 | 1 (default) |
| S4 · the vision | 18.0 | `[0, 0, -121]` | `[0, 0, -135]` | 34 | 0 | 1 (default) |
| S4 · the vision | 20.0 | `[0.8, 0.6, -135]` | `[0.4, 0.2, -150]` | 34 | 0.03 | 1 (default) |
| S4 · the vision | 22.0 | `[-0.8, -0.2, -152]` | `[-0.3, 0, -168]` | 34 | -0.03 | 1 (default) |
| S4 · the vision | 24.0 | `[0.4, 0.4, -170]` | `[0.1, 0.2, -188]` | 34 | 0.01 | 1 (default) |
| S5 · finale | 25.0 | `[0.2, 0.7, -178]` | `[0, 0.0, -200]` | 34 | 0 | 1 (default) |
| S5 · finale | 27.0 | `[0, 0.9, -188]` | `[0, -0.2, -216]` | 31 | 0 | 1 (default) |
| S5 · finale | 30.0 | `[0, 0.95, -196.5]` | `[0, -0.4, -216]` | 30 | 0 | 0 |

Observations: S1 ends *inside* the mark (z −0.8, fov 40) so the iris-split reads as flying through it; S3's pass-through
is a straight push (z −61 → −70 across the window plane at −66) with fov rising to 42; the S3 interior orbit uses
roll ±0.02–0.03; the last S3 key (17.65) is a pull-back before the whip into S4; roll alternates sign key to key in S2 to
create the weave.

## Transitions (all on the camera rail + grade, no cuts) **[verified]**

| At | Transition | Mechanism |
|---|---|---|
| 3.45–4.1 s | Logo **iris split** | `MarkState.open` 0→1: quadrants spread (`easeInOutCubic`) and rotate, bars slide perpendicular and rotate past the camera; camera is already inside the mark; flash **1.6** @ 4.0 (σ 0.06 s) |
| ≈ 11.5–12.55 s | **Pass-through** the Academy window | window `setTint` darkens (11.55–12.15) to avoid a white-out; opacity 1→0 over 12.1–12.55; flash 1.1 @ 12.1 (σ 0.06 s); cards launch from behind the window face from 11.72 s |
| 17.65–18.0 s | **Whip** into S4 | camera key at 17.65 then 18.0; cards fade 17.6–18.5; flash 1.2 @ 18.0 (σ 0.05 s) |
| 25.0–26.95 s | **Convergence** | ghost cards/screens spiral inward on a logarithmic path (`easeInOutQuart`) and end exactly on the mark; flash 1.8 @ 26.95 (σ 0.07 s) |

Flash shader: `col += uFlash · (1, .9, .78) · f³` where `f = 1 − smoothstep(0, .55, |uv − ½|)` (aspect-corrected) —
a radial falloff. Chromatic aberration `uAberr = 0.008 + 0.05 · Σ pulse` with Gaussian pulses σ 0.18–0.25 s at the
same moments. A uniform full-frame flash looked like a grey wash and was replaced (see lessons).

## Entrances of floating UI **[verified]** — `World.floatPanels` (original) / `LaunchWorld.update` (template)

For a panel with `appear` time `a` and side `dir = ±1`:

```
k   = easeOutExpo(inv(a, a + 1.2, t));   out = 1 − k
pos = base + (dir·out·4.2,  −out·1.5 + sin(0.8t + φ)·0.12,  −out·14)      // arrives from deep, off to the side, rising
rot = (pitch + sin(0.6t+φ)·0.015,  yaw + dir·out·0.9 + sin(0.45t+φ)·0.02,  sin(0.35t+φ)·0.012)
opacity = smooth(inv(a, a + 0.55, t)) · fadeOut
```

`appear = max(3.65, arrivalOf(z) − 2.1)` where `arrivalOf(z)` is the first time the camera is within 9 units of depth `z`;
i.e. each panel is timed to materialise ~2 s before the camera reaches it. `φ` is a stable per-panel phase from `hashString`.
Painters take progress from `appear` (e.g. typing: `clamp((t − a − 0.3)/2.2)`).

## Kinetic typography — `components/overlay/index.tsx`

`<Kinetic t at out segs size … />` renders each letter as an inline-block in a `perspective: 1100px` container:

```
e = easeOutExpo(clamp((t − at − i·stagger)/dur))              // dur 0.95 s, stagger 0.022 s/letter (defaults)
x = easeInCubic(clamp((t − out − (n − i)·stagger·0.5)/outDur)) // outDur 0.5 s
translate3d(0, ±(1 − e)·0.62·size − x·0.45·size px,  (1 − e)·−140 px)  rotateX(∓(1 − e)·62° + x·38°)
blur = (1 − e)·11 + x·9 px;   opacity = smooth(clamp(2.2e))·(1 − x)
```

Letters rise out of a tilt toward the viewer with blur, finish, and exit upward in reverse order. Segments can mix
sans (800), serif italic (500) and mono (600) with per-segment colour. `Scrim` adds a radial dark vignette
(`rgba(11,10,15, .72 → .42 → 0)`) behind a line; `Chapter` fades a mono tag in/out over 0.5 s; `UrlPill` eases in over
0.8 s with a 22 px rise and 6 px blur. Because the overlay is DOM, `overlay: false` renders a clean 3D plate.

## The mark — `components/scene/logo.ts`, `markStage.ts`

`pose(assemble, open, t, {shimmer})`: four bars start scattered (seeded: ±4.5 × ±3 × z 4–13, random rotation, 0–0.18 delay)
and converge with `easeOutExpo`; four quadrant slabs fly in from `z −9` (spread 6.5 → 0). `open` drives the iris (see
above). `shimmer` adds a slow yaw/pitch "breathing" (±0.1 / ±0.05 rad) so specular highlights move.

`MarkStage.set(t, state)` also drives: sweep light (a point light travelling x −7 → 7 with intensity `40·sin(π·s)`),
`halo` sprite (opacity and scale), three additive light **shafts** that pulse slowly, floor and grid opacity, and an
orange bounce-glow on the floor. Stage 1 timings (in `World.buildS1S5Logic`): assemble 0.25–2.3, shimmer 1.8–2.6,
sweep 1.7–3.3, open 3.45–4.1, shafts fade 3.2–3.9. Stage 2: assemble 26.0–26.95, sweep 27.2–29.2, halo peak at 27.0.

## Set pieces

* **Card sphere (S3).** 54 `makeCardMesh` cards on a Fibonacci sphere (radius 12–16.5) centred (0, 0, −92), with a corridor
  (`|d.z| > cos 0.5` and `x²+y² < 0.5`) kept clear for the camera. Each card starts "tucked behind the window face", launches at
  `11.72 + (1 − (z+1)/2)·0.55 + rand·0.35`, flies for 1.25 s with `easeOutExpo`, a sideways swirl `sin(πe)·3.2`, slerped
  orientation and scale 0.35→1. The network connects each card to its 3 nearest neighbours; its reveal sweeps
  `easeInOutCubic` over 12.6–15.0 s. The whole sphere rotates slowly (0.075 rad/s after 12.2 s).
* **Gates + tunnel (S4).** 12 gates 8 units apart, alternating four-bar square frames (26 units wide, a nod to the tile) and thin
  tori (radius 0.28 × 30 = 8.4), each spinning slowly, in unlit bright `MeshBasicMaterial` (colour × 1.6, `toneMapped: false`); 190 instanced glowing nodes with 2 nearest links;
  a 64×56 `LineSegments2` wireframe valley (height field of sines, flat in the middle, rising at the sides); 1800 dust points.
* **Ghosts (S5).** 14 course-card textures + 5 browser textures spiral in 25.0–26.95 s.
* **Network pulses.** `makeNet` fat lines (screen-space `LineMaterial`, additive) reveal progressively by `setReveal(0..1)`
  (instance count), with travelling pulse points (`setTime`).
* **Dust.** `makeDust` — shader points with per-particle drift, twinkle, depth-attenuated size clamped 1.2–22 px.

## Lighting and materials **[verified]**

* `buildEnvironment` builds a PMREM studio: a dark 40×24×40 room with brand softboxes (white top strip ×9, orange side ×14,
  indigo side ×12, white back strip ×4, soft-orange front ×5 — HDR multipliers). Scene `environmentIntensity` 0.35.
* Mark stage lights: warm key directional (2.6), indigo rim point (50), sweep point (travelling).
* Hemisphere light indigo/near-black (0.35). Fog `FogExp2` in the background colour, density 0.016 (lower in S3/S4).
* Panel screens are `MeshBasicMaterial` with `toneMapped: false` so painted UI keeps its colours; bodies are metallic slabs
  (`roughness .28`, `metalness .85`).

## Motion blur and finish **[verified]** — see [`TECHNICAL_IMPLEMENTATION.md`](TECHNICAL_IMPLEMENTATION.md)

180° shutter: each frame renders K sub-frames across ±0.25/fps around the frame time and accumulates them additively before
bloom/grade. The final render used K = 8 (stills use K = 1 for speed).

## Recommendations **[recommendation]**

* Put the hit points (flash + aberration pulse) on beats and keep them ≤ 4 per 30 s.
* When adding a new object, give it an `appear` time tied to the camera's arrival, not a fixed time.
* Any object that is transparent *must* be hidden (`visible = false`) when its opacity is ~0 — see lessons (depth-write).
