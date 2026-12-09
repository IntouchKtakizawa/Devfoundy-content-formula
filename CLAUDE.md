# CLAUDE.md — DevFoundy content production

This repository is the **source of truth** for producing DevFoundy promotional video. Before you write a
single line of animation code, read this file, then the docs in the order below. **Reuse; do not rebuild.**

## Non-negotiables

1. **Visual standard: premium, dynamic, real 3D movement.** A moving camera through a lit three.js world,
   parallax, floating UI, kinetic typography, true motion blur, deliberate easing. No slideshows, no static
   screenshots pasted on a flat background, no stock-template transitions, no gratuitous gradients.
2. **Honesty.** Never invent user statistics, accreditation, partnerships, testimonials, awards or learning
   outcomes. Only claim what the owner supplied or what you can read from the real product (e.g. the Academy's
   published-course count comes from `examples/original-devfoundy-promo/public/data/courses.json`).
3. **Exact strings.** The Academy URL is `https://devfoundyacadamy.is-cool.dev/` — the spelling is intentional and
   comes from the brand owner. Use `ACADEMY_URL` from `components/brand/tokens.ts`; never retype it.
4. **Brand tokens live in one place:** `components/brand/tokens.ts`. Do not hard-code brand colours or fonts elsewhere.
5. **Determinism.** Every frame is a pure function of `(frame, subsample time)`. No `Date.now()`, no
   `Math.random()` (use `mulberry32(seed)`), no `requestAnimationFrame`, no CSS animations/transitions, no
   wall-clock anything. A frame must render identically every time and in any order.
6. **Verify before you claim.** Typecheck, render stills, *look at them*, and only then say something works. Say
   plainly what you did not verify. See `docs/QUALITY_CHECKLIST.md`.
7. **Do not commit** secrets, `node_modules`, `out/`, rendered MP4s, generated WAVs, fonts, third-party or
   private screenshots, or anything whose redistribution rights you cannot state. Do not push/publish without
   the owner's authorisation.
8. **Keep verified and unverified separate.** If you add docs, label what you ran vs. what you recommend.

## Read in this order

1. `README.md` — layout, quick start, licensing caveats.
2. `docs/VIDEO_FORMULA.md` — the 30-second structure and pacing rules.
3. `docs/CREATIVE_DIRECTION.md` + `docs/BRAND_GUIDELINES.md` — look, type, colour.
4. `docs/ANIMATION_SYSTEM.md` — easing, camera rig, transitions, kinetic text.
5. `docs/TECHNICAL_IMPLEMENTATION.md` — the engine, APIs, render settings, gotchas.
6. `docs/PRODUCTION_WORKFLOW.md` and `docs/QUALITY_CHECKLIST.md` — how to work and how to sign off.
7. `docs/LESSONS_LEARNED.md` — **read before debugging**; most past bugs are listed with fixes.
8. `docs/MASTER_GENERATION_PROMPT.md` — the original brief and a reusable prompt for new films.

## What to reuse (and where it lives)

| Need | Use | Notes |
|---|---|---|
| Render pipeline (motion blur, bloom, grade) | `components/core/pipeline.ts`, `components/core/engine.ts` | Implement `SceneWorld` (`scene`, `camera`, `update(t)`, `grade(t)`, `load()`, `dispose()`) and pass it to `Engine.create` |
| Camera moves | `components/core/camera.ts` (`CameraRig`, `CamKey`) | Keys have `t, p, l, fov, roll, v`; `v: 0` makes the camera come to rest |
| Easing / noise / seeded RNG | `components/core/math.ts` | `smooth`, `easeOutExpo`, `inv`, `win`, `wobble`, `mulberry32` … |
| Studio lighting + reflections, glow, dust, rounded geometry | `components/core/common.ts` | `buildEnvironment`, `glowTexture`, `makeDust`, `roundedPlane` |
| Glowing node graphs with pulses | `components/core/network.ts` | `makeNet(edges, opts)` — pass `resolution` if not 1920×1080 |
| The 3D DevFoundy mark + reflective stage | `components/scene/logo.ts`, `components/scene/markStage.ts` | `buildMarkStage(...).set(t, state)` drives assemble / iris-open / halo / shafts |
| Floating UI windows, course-card meshes | `components/scene/panels.ts` | `UIPanel` (canvas texture + metal body + glow), `makeCardMesh` |
| Painted UIs (editor, terminal, tokens, components, graph, browser, phone, Academy, course cards) | `components/scene/ui.ts` | Plain Canvas2D painters, `tProg` 0→1 drives typing/reveal |
| Kinetic typography, scrims, chapter tags, URL pill | `components/overlay/index.tsx` | Pass `t` (seconds); pure functions of time |
| Score | `scripts/music.py` | Tuned to the original's 120 BPM / 30 s structure; copy and re-time for new cuts |
| A film that already runs | `templates/product-launch/` | Edit `launch.config.ts` first |

## Starting a new film

1. Copy `templates/product-launch/` to `templates/<name>/` (or `examples/<name>/`), rename the composition id.
2. Add `scripts` to `package.json` modelled on `still:launch` / `render:launch` / `studio:launch`.
3. Change `launch.config.ts`; only then touch `src/world.ts`. Add new reusable pieces to `components/` (not into the film).
4. Loop: `npm run still:<name> -- <frames…>` → build a contact sheet (`scripts/contact-sheet.py`) → look → fix.
5. Final render with `subsamples: 8` (see `render:*` scripts), then `ffprobe`, then extract frames **from the MP4** and look again.

## Commands

```bash
npm install
npm run typecheck          # must be clean before any commit
npm run check:docs         # every repo path mentioned in docs/*.md must exist
npm run still:launch -- 90 255 450 700 880
npm run still:original -- 100 200 603 700 1000 1790   # stills need neither the score nor screenshots
npm run render:original    # regenerates the score first (needs the Python venv below)
```

Render needs `--gl=angle` (already in `remotion.config.ts` and the scripts). Python helpers need a venv:
`python3 -m venv .venv && .venv/bin/pip install numpy scipy pillow`.

## When you change `components/`

`components/` is shared by every film. After any change there, re-render a few frames of **both**
`still:original` and `still:launch` and confirm nothing shifted unintentionally. The original film is deterministic,
so a regression check is a byte comparison of PNGs rendered before and after (this is how the extraction from the
original project was verified).

## Known gaps — do not pretend otherwise

* Only 16:9 1920×1080 @ 60 fps has been rendered. Vertical (9:16) is **not implemented**: the original world builds its
  camera with a 16:9 aspect, overlay positions are pixel values, and three.js `fov` is vertical, so a portrait world
  needs its own framing. See `docs/CONTENT_TEMPLATES.md`.
* Depth-of-field exists in the grade shader (`aperture > 0`) but was never enabled in a render.
* The score is synthesised and was verified objectively (length, peak level, beat grid), not auditioned by a human.
* The project screenshots shown in the original film's S2/S4 are not in this repo.
