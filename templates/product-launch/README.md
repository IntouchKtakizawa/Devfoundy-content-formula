# product-launch — runnable starter (15 s, 16:9, 1920×1080 @ 60 fps)

Hook (mark assembles, iris split) → flight past floating panels with one kinetic word per beat → mark finale with wordmark, tagline, URL.
Built **only** from `components/`; it does not import the original film's `World`.

```bash
npm run still:launch -- 90 255 450 700 880      # out/launch-stills/
npm run studio:launch                           # live preview (Remotion Studio)
npm run render:launch                           # out/product-launch.mp4  (subsamples 8)
```

## Edit this file first: `launch.config.ts`

`hook` (line before/accent), `words` (one per beat; colour keys `cream | blueLight | orange | orangeSoft`), `panels` (`editor` with your code,
or `tokens | terminal | components | graph` painters), `featureSeconds` (also sets length = 4 + featureSeconds + 5), `finale`
(wordmark, two-part tagline, URL), `audio` (path inside `public/`, optional — there is no score by default).
The default copy re-uses the original film's wording as placeholder content; replace it with real, owner-approved copy.

## Files

* `src/timeline.ts` — durations, camera keys (hook = the original film's first five keys; features and finale generated), `PANEL_DZ`.
* `src/world.ts` — `LaunchWorld implements SceneWorld`: two `buildMarkStage` stages, panels with the original entrance formulas, chips, dust, grade pulses.
* `src/Overlay.tsx` — hook line, words, finale (uses `Kinetic`, `Scrim`, `UrlPill`).
* `src/Main.tsx`, `src/Root.tsx`, `src/index.ts` — Remotion host (same pattern as the original).

## Status (verified vs not)

* **Verified:** typechecks; stills at frames 90–899 rendered and reviewed (hook, panels, words, finale with URL).
* **Verified:** a 1 s ranged render of the finale (`--frames=840-899`, K = 2) encodes to 1920×1080 H.264 @ 60 fps.
* **Not verified:** a full-length render of this template, audio (none by default; the original film's audio render path was verified separately), other lengths/word counts beyond the defaults (3 words, 6 panels, 6 s).
* **Known rough edges:** about a second of empty floor between the last panel fading (≈ 8.8–9.8 s) and the mark assembling (≈ 10.4 s);
  no depth-of-field; chips are fixed positions (4 of them) so long panel lists have bare stretches; the camera path is generic, not art-directed.
  Use it as a starting point, then art-direct (see `docs/CREATIVE_DIRECTION.md`).
