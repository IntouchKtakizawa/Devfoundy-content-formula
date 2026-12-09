# Quality checklist

Sign-off list for every film. Tick each item from evidence (a render, a number), not from memory.

## Honesty and brand
- [ ] Every number/claim is from owner-supplied copy or real product data; none invented (users, accreditation, partners, outcomes).
- [ ] Course/product counts come from data files and are asserted in code.
- [ ] URL is `ACADEMY_URL` (`https://devfoundyacadamy.is-cool.dev/`) — spelling untouched.
- [ ] Colours/fonts come from `components/brand/tokens.ts`; the mark's orange measured within a few units of `(251, 99, 62)` on a still.
- [ ] Copy follows the voice: short declaratives, full stops, ≤ 6 words per beat.

## Look (review on stills **and** frames extracted from the MP4)
- [ ] First frame is not a hard black cut: 0.5 s fade-in; last 0.4 s fade-out.
- [ ] No frame is empty/dead for > 0.5 s (check ±8 frames around every boundary).
- [ ] No text clipped by frame edge or colliding with panel chrome; centre third clear for the line of type.
- [ ] No white-outs / grey washes at flashes; flash amplitude and aberration look intentional.
- [ ] No black rectangles, notches or holes in panels (see depth-write lesson); no unpainted (blank) panel visible.
- [ ] No z-fighting/flicker on floor, grid, or overlapping planes.
- [ ] Highlights bloom softly; blacks are not crushed to flat banding (grain/dither on).
- [ ] Parallax is visible: at least three depth layers moving at different rates.
- [ ] Motion blur present on fast moves (rendered with K ≥ 6 for delivery).

## Motion
- [ ] Every entrance is eased (`easeOutExpo` family); nothing linear except deliberate dolly.
- [ ] Hit points (flash + aberration) land on beats; ≤ 4 in 30 s.
- [ ] Text stays ≥ 1.35 s on screen; exits ≥ 0.45 s.
- [ ] Camera roll within ±0.03 rad; no abrupt velocity changes between keys (the rail is C1 smooth).

## Technical
- [ ] `npm run typecheck` clean.
- [ ] Determinism: the same frame rendered twice is byte-identical (render a still twice, `cmp`).
- [ ] `ffprobe`: `h264`, 1920×1080, `60/1`, expected frame count, `yuv420p`; audio present with the right duration.
- [ ] A/V sync spot check at the first impact and the last beat.
- [ ] File size sane (≈ 58 MB for 30 s at CRF 16).

## Audio
- [ ] Original or properly licensed; provenance recorded in `docs/ASSET_LIBRARY.md`.
- [ ] Peak ≤ −1 dBFS; no clipping; boundaries on beats. A human listen has been done (say so if it has **not**).

## Repo hygiene
- [ ] Nothing committed from: `out/`, `node_modules/`, MP4/WAV, fonts, screenshots without rights, secrets.
- [ ] Docs updated; `npm run check:docs` passes; verified vs recommended is labelled.
- [ ] `components/` change ⇒ both `still:original` and `still:launch` re-checked.
