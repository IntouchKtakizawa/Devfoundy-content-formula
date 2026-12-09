# Creative direction

The brief: *Apple-keynote meets startup-launch trailer* — premium, dynamic, 3D camera movement, parallax, floating UI,
kinetic type, reflections, motion blur, premium easing. Explicitly **not** slideshow animation, cheap transitions,
excessive gradients, static screenshots or template-like visuals.
Sections are marked **[verified]** (what the original film does, read from its code/renders) or **[recommendation]**.

## The one idea **[verified]**

*One continuous camera moves through one persistent 3D world.* There are no cuts. Scenes are places along a single
camera rail (`CAM_KEYS`), and transitions are physical events — an iris split of the logo, flying through a window,
a whip past a card cloud — each punctuated by a light flash and a brief chromatic-aberration pulse on the beat.
This single decision is what separates the film from a slideshow, and what makes every future film feel related.

## Look **[verified]**

* **Stage.** Near-black `#0d0c11` with exponential fog in the same colour so objects dissolve into depth, drifting
  dust motes with depth-based twinkle, a faint perspective floor grid, and a reflective floor under the mark.
* **Hero object.** The orange DevFoundy mark, lit like a product shot: a warm key, an indigo rim light, a travelling
  sweep light, a halo sprite, soft light shafts, and a mirrored copy under it as a cheap reflection.
* **Colour discipline.** Orange = the brand's energy and always the hero accent. Indigo/blue = the technology world.
  Cream text on dark. The S4 background and fog tint toward indigo (`#0b0c26`) to give the "vision" scene its own
  atmosphere without changing the palette.
* **One bright event.** The Academy window is rendered in the *light* theme (paper `#faf8f1`) — the only large bright
  object in the film. It reads as the destination. During the dive through it the screen is tinted down so the
  pass-through doesn't white-out (see lessons).
* **Light on glass.** Floating UI windows are canvas textures on thin metallic slabs with a soft additive back-glow,
  so they feel like physical objects catching light rather than flat screenshots.
* **Camera character.** Long dollies, gentle weaving and a little roll (≤ 0.03 rad), low-amplitude handheld drift
  (deterministic noise), field of view that opens up (30° → 42°) when the camera accelerates and tightens for hero shots.
* **Finish.** Neutral (Khronos PBR) tone map, mild contrast curve, bloom, chromatic aberration (0.008 baseline,
  ~0.058 at hit points), vignette 0.4, film grain 0.014 + dither, 0.5 s fade-in and 0.4 s fade-out.

## Typography in motion **[verified]**

Type is part of the 3D world's language: letters rise out of a 3D tilt (`rotateX` ≈ −62° → 0, `translateZ` −140 px → 0)
with blur, staggered per letter, and exit upward. See [`ANIMATION_SYSTEM.md`](ANIMATION_SYSTEM.md#kinetic-typography).
Text sits on soft radial **scrims** (dark vignette behind the line) so it stays legible over bright geometry without
adding a visible box. Layout is centred for statements (S1, S2, S4, S5) and bottom-left for information (S3's count +
list), with a mono "chapter" tag at the bottom-right (`02 — Build`, …).

## Composition rules the original converged on **[verified from fixes]**

* Keep the centre third clear for the line of type; put floating windows to the left/right of the flight path and let
  them overlap the frame edges (depth, not clutter).
* Never let a text line collide with UI chrome of an on-screen panel. The chapter tag was moved to a dark pill at the
  bottom-right after it collided with the Academy window's navigation.
* Don't stack many small elements in the first second of a scene; the early S2 frames were too dense until panel
  placement was spread out in depth (z ≈ −11 … −50).
* Panels should be at least ~9 units *ahead* of the camera to be legible — they vanish quickly once the camera passes
  them (this bit the `product-launch` starter and is why `PANEL_DZ` exists).

## Decisions and why **[verified]**

| Decision | Why |
|---|---|
| Raw three.js inside Remotion, own pipeline (not React Three Fiber) | Needs N-sub-sample accumulation for true motion blur and full control over a deterministic synchronous per-frame render. `@react-three/fiber`, `@remotion/three` and `@remotion/media-utils` were listed in the original `package.json` but never imported; they are not dependencies of this repo. |
| Academy interface painted on canvas from real published-course data | Honest (real titles, real count), crisp at any camera distance, and animatable (typing, count-up) frame by frame. |
| Fake mirror floor (mirrored logo clone) instead of a real reflection | A physical reflection pass costs more and a point-light specular on the floor produced an ugly blue/orange blob; a mirrored clone + unlit floor with an alpha mask is cheap and clean. |
| Flash = radial cubic falloff, low amplitude | A uniform cream flash looked like a grey wash. |
| Dark glossy decor bars removed from S2 | They read as glitchy notches. |
| Depth of field implemented but off | Not needed for the shipped look; enabling it needs a per-shot focus plan. |

## Recommendations for future films **[recommendation]**

* Keep the hook (first 4 s) as the mark reveal — it is the brand's signature — and vary the *middle*.
* Spend the "bright event" on the product the film is about (a feature UI, a project), not on decoration.
* Give every film one idiosyncratic 3D set piece (the original's was the sphere of 54 cards). Make it data-driven
  from something real.
* Review at ±8 frames around every scene boundary; most flaws live in transitions.
