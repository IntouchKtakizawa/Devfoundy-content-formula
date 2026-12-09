# Content templates

Reusable formulas for each content type. **Honest status first** — only one template is runnable today.

| Template | Format | Length | Status | Runs with |
|---|---|---|---|---|
| [`product-launch`](../templates/product-launch/README.md) | 16:9 1920×1080 @ 60 | 15 s (config: `4 + featureSeconds + 5`) | **Implemented; stills reviewed; ranged render of the original verified the same render path** | `npm run still:launch / studio:launch / render:launch` |
| [`feature-announcement`](../templates/feature-announcement/README.md) | 16:9 | 12–20 s | **Spec only** | — (derive from `product-launch`) |
| [`project-trailer`](../templates/project-trailer/README.md) | 16:9 | 20–40 s | **Spec only** (S4 patterns still live inside the original `world.ts`, not in `components/`) | — |
| [`educational-video`](../templates/educational-video/README.md) | 16:9 | 60–180 s | **Spec only** | — |
| [`youtube-short`](../templates/youtube-short/README.md) | 9:16 | 20–45 s | **Spec only — vertical not implemented** | — |
| [`instagram-reel`](../templates/instagram-reel/README.md) | 9:16 | 15–30 s | **Spec only — vertical not implemented** | — |

TikTok and Academy announcements reuse `youtube-short`/`instagram-reel` (vertical) and `feature-announcement` (16:9) respectively.

## What stays constant across every format **[recommendation grounded in the original]**

* The mark reveal opens (or, in ≤ 15 s cuts, a ≤ 1.5 s mark sting) and the mark + wordmark + URL closes.
* One camera rail, no cuts; transitions are physical events + flash/aberration on a beat.
* Cream text on near-black; one bold-sans line with one *italic serif* accent word; orange for energy, light blue for knowledge.
* Real data, real UI, no invented claims (`CLAUDE.md`).
* 60 fps, 180° shutter, K = 8 for delivery.

## What may vary

Hook line, the middle set piece (floating UI, card sphere, project tunnel, concept visuals), tempo (keep boundaries on beats),
accent colours from the `SCHOOL` palette for topic-specific films, and the CTA (URL pill, or "Start learning" for Academy pieces).

## Beat sheets

### Product launch (implemented, 15 s default)
`0–4` mark assembles → iris split · `4–10` flight past floating panels, one word per beat · `10–15` mark finale: assemble → flash → wordmark →
tagline → URL (hold ≥ 1 s) · fade-out last 0.4 s.

### Feature announcement (spec, 12–20 s)
`0–2` mark sting + flash · `2–4` "New" / feature name as kinetic type · `4–11` camera pushes into **one hero panel** painted by a
feature-specific painter (typing/progress driven by `tProg`), with 2–3 chips orbiting for depth · `11–14` three benefit words (one per
beat, ≤ 3 words each) · `14–end` wordmark + URL. Needs: a new painter in `components/scene/ui.ts` (or a sibling file), a copy of `product-launch`.

### Project trailer (spec, 20–40 s)
Hook mark → tunnel of gates with the project's screens passing at alternating sides (the S4 recipe: 12 gates, 10 screens, node
network, wireframe terrain) → one outcome line → finale. Needs: extract the S4 tunnel from `examples/original-devfoundy-promo/src/world.ts` into a new
module under `components/scene/` first, and rights-cleared screenshots.

### Educational video (spec, 60–180 s)
Chapters with `Chapter` tags (`01 — …`), each: a concept visualised as a 3D diagram (nodes + `makeNet`, painted panels), one kinetic key
term, a short recap. Course-card meshes (`makeCardMesh` + `drawCourseCard`) for "what to learn next". Needs: narration and
captions (not covered by this repo — there is no TTS/subtitle tooling here), pacing for longer runtimes (reuse of the single camera rail
still applies; add keys per chapter).

### Vertical short (YouTube Short / Instagram Reel / TikTok) (spec, 15–45 s)
Hook within the first 1–1.5 s (mark sting + a bold claim), 3–5 beats of one word/phrase each over a faster camera path,
CTA at the end with URL. **Engine work required** (see below). Platform specifications (resolution, maximum length, safe areas, loudness)
change over time — **verify the current requirements before building**; none are encoded in this repo.

## Making the engine vertical (9:16) — what the code actually requires **[derived from reading the code; not attempted]**

1. `EngineConfig.width/height` already accept 1080×1920 (`Pipeline`, render targets, shader `uRes` all use them).
2. The original `World` builds its camera with aspect `16/9` and positions panels at ±5–7 world units. three.js `fov` is **vertical**, so a
   portrait frame sees only ~0.56× the horizontal span: pull panels toward the centre, lower the lateral offsets, or raise fov.
3. `makeNet(..., { resolution: [w, h] })` must be passed the real size (parameter added in this repo; default 1920×1080).
4. `makeDust` has a `uRes` uniform defaulting to 1080 that scales point size; set it to the frame height.
5. All overlay pixel positions/sizes (`top: 835`, `size: 250` …) are 1920×1080 values; vertical layouts need their own offsets and smaller
   type, and a larger scrim. `UrlPill` accepts `top`.
6. Re-check every composition with stills at the new size before promising anything.
