# Assets & licensing

| Asset | Origin | Notes |
|---|---|---|
| All 3D scenes, characters, props, textures, Earth | Procedurally generated in code (three.js primitives); original designs | no imported models, no stock |
| Fonts | `FONT_SANS` / `FONT_MONO` from `components/brand/tokens.ts` (system/brand fonts) | check brand font licence before public release if web-embedded |
| DevFoundy mark | `carousel/assets/mark.svg` geometry, redrawn in `Overlay.tsx` | owner's own brand |
| Music | Original, synthesised by `scripts/audio.py` (numpy additive/FM synthesis) | no samples, no third-party loops |
| SFX | Original, synthesised by `scripts/audio.py` | no samples |
| Narration | ElevenLabs text-to-speech, voice "David – Deep, Cinematic, Documentary" (`rSLmFOTRq9g87aTxSUr6`), model `eleven_v4` | Commercial/YouTube use depends on the owner's ElevenLabs plan and the voice's licence terms — **confirm before publishing**. Synthetic voice should be disclosed per YouTube's altered/synthetic-content policy. Takes in `audio-src/vo/`, per-scene and individually regenerable. |
| three.js, Remotion | MIT / Remotion licence | Remotion has company-licence terms for larger teams; owner to confirm |
