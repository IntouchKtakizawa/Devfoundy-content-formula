# StageWrite Studio trailer — assets, sources and licences

Every asset that appears or is heard in the trailer is listed here. Nothing comes from stock libraries or third-party footage.

## Picture

| Asset | Source | Licence / rights |
|---|---|---|
| StageWrite Studio interface (desktop dark, desktop light, mobile) | Captured by `examples/stagewrite-trailer/scripts/capture-stagewrite.mjs` from the live app at https://intouchktakizawa.github.io/stagewrite-ai/ (`origin/main` build, 10 December 2026) | The app belongs to the trailer's owner. Captures are git-ignored and regenerated |
| StageWrite mark (vermilion tile, staff, quarter note) | Redrawn in canvas from the app's `favicon.svg` paths | Owner's own brand asset |
| DevFoundy mark (orange tile, four bars) | `components/brand` in this repo | Owner's own brand asset |
| Everything else (notation, piano roll, tunnel, particles, lighting, materials) | Built procedurally in `src/world.ts` | Original to this project |

## Typography

All three typefaces are StageWrite's own UI fonts, fetched from github.com/google/fonts by `examples/stagewrite-trailer/scripts/fetch-fonts.sh`.

| Font | Use | Licence |
|---|---|---|
| Fraunces (roman and italic, variable) | Supers, wordmark | SIL Open Font License 1.1 |
| Instrument Sans (variable) | End-card text | SIL Open Font License 1.1 |
| DM Mono Medium | Feature tags, URL | SIL Open Font License 1.1 |

## Sound

Generated with ElevenLabs on the account owner's **Pro** plan, 10 December 2026. ElevenLabs grants paid subscribers commercial use of their generated output, subject to its Terms of Service at the time of generation. Eleven Music has extra conditions for some uses (for example broadcast, film and television); a web trailer and social posts are standard uses, but check the current music terms before any broadcast or paid-media placement.

| Element | Model | Details |
|---|---|---|
| Narration | `eleven_v4` text to speech | Voice "David — Deep, Cinematic, Documentary" (`rSLmFOTRq9g87aTxSUr6`), a voice from the ElevenLabs library. Take A used; lines cut on the returned word timestamps |
| Score | `eleven_music_v2_5` | 60 s instrumental, cinematic electronic, 120 BPM. Take B used, re-edited in `examples/stagewrite-trailer/scripts/mix.py` (hard drop at 45 s, re-entry at 56.5 s) |
| Sub drops, impacts, risers, whooshes | `eleven_text_to_sound_v3` | Two takes of each; the mixer places specific takes on the beat grid |
| Piano notes (0–8 s and 45 s) | StageWrite's own `public/samples/piano` (FluidR3 GM SoundFont, Frank Wen) | Creative Commons Attribution 3.0 US. Re-pitched by resampling in the mixer |

**Required credit:** FluidR3 GM piano samples by Frank Wen, licensed under CC BY 3.0 US. Put this credit in the description wherever the trailer is published.

The source audio is kept in `audio-src/`, which is git-ignored. Generated audio is not committed, in line with the repo's asset policy (`docs/ASSET_LIBRARY.md`).

## Claims checked against source

The trailer shows only features present in the StageWrite `origin/main` source at the time of production: genre and mood generation, chord locking, sections, the chord editor with guitar, ukulele and piano diagrams, "try instead" ideas, the band (instruments, rhythms, 16-step drums, mixer), the Learn view (chord functions, tension curve), and offline use. It does not claim AI generation, MusicXML export, or any feature that is not in the code.
