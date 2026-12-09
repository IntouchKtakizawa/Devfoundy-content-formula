# Original DevFoundy promo (30 s, 1920×1080 @ 60 fps)

The film this toolkit was extracted from. `src/world.ts` (≈ 820 lines) is the film-specific scene; everything reusable is imported from
`../../components/`.

```bash
python3 -m venv .venv && .venv/bin/pip install numpy scipy pillow
npm run still:original -- 100 200 603 700 1000 1790      # out/stills (no score needed)
npm run studio:original                                  # preview is silent: the audio prop defaults to false
PATH="$PWD/.venv/bin:$PATH" npm run render:original      # first runs music:original (writes public/audio/devfoundy-theme.wav,
                                                         # git-ignored, byte-identical each run), then renders with audio, K=8, CRF 16
```

* Composition id `DevFoundyLaunch`, props `{ subsamples: number; overlay: boolean; audio: boolean }` (`audio` mounts the score; the render script sets it).
* `public/data/courses.json` — the 54 published courses (committed). `public/img/` — project screenshots (**not** committed; placeholders render; see its README).
* `reference-frames/` — six 960×540 stills of the film (no third-party imagery).
* Scene map and timings: [`docs/VIDEO_FORMULA.md`](../../docs/VIDEO_FORMULA.md); camera rail: [`docs/ANIMATION_SYSTEM.md`](../../docs/ANIMATION_SYSTEM.md).
* Differences from the pre-transfer project: imports re-pointed to `components/`; `Engine` takes a `SceneWorld` + config; `loadAssets` moved to `src/assets.ts`
  with screenshot placeholders; `network.ts` takes an optional resolution. Rendered pixels are identical (verified on 8 frames with the screenshots present).
