# DevFoundy manifesto: the 60 s cut (hook + call to action)

A 60 s social cut derived from the V2 trailer (`../devfoundy-manifesto-v2`). Same 3D world, same chapters; only the **edit** and the **mix** differ. Read this first if you are learning how the series is made.

## The three projects

| Project | Length | Purpose |
|---|---|---|
| `../devfoundy-manifesto` | 160 s | V1 film. Reference, never modified. |
| `../devfoundy-manifesto-v2` | 150 s | Trailer: faster cuts, narration, score, SFX, reveal. |
| `devfoundy-manifesto-60` (this) | 60 s | Short cut: 3 s hook montage, slam words, 10 s montage, reveal, CTA. |

## How an edit works

The 3D world is a pure function of **world time W**. The edit is just a table that maps **output time T → W**:

- `scripts/build_timeline.py` is the **single source of the edit**: `seg(T0, T1, W0, W1)` cuts and speed ramps, `punch(T, amp)` flash + camera kick + score hit, `line(...)` on-screen words, `VO` narration placements. It writes `src/timeline.json`.
- `src/Overlay.tsx` draws the typography (slam words, closing card, CTA). `src/world.ts` applies punches.
- `scripts/score.py` is a fully procedural score (numpy/scipy, no samples) plus the narration mix.

## Narration

`public/audio/vo/` = Henry (v01-v09, original cut), `public/audio/vo_titan/` = Titan (t01-t09). Both are ElevenLabs `eleven_v4` generations (MP3 in git, WAV regenerated locally). Placement is per phrase: `[clip, startT, inSec, outSec]`.
**Check the account's ElevenLabs plan terms before commercial use**; they were not verified.

## Mix rules learned the hard way

1. Never run the voice through the master limiter or a saturator. That was the "cracky, too close to the mic" sound.
2. No presence boost on the voice; low-pass it at about 9.5 kHz.
3. No reverb on the voice; keep the music reverb small. That was the "echoey and deep" sound.
4. Limit the **music bed alone**, then add the voice on top, then peak-normalise (about -4 dBFS).
5. Sidechain-duck the music hard under the voice (-85%).
6. Check voice-over-bed per phrase (printed by `score.py`); aim for 4 dB or more.

## Commands (repo root)

```bash
python3 examples/devfoundy-manifesto-60/scripts/build_timeline.py          # after editing the edit
npm run music:manifesto-60                                                  # Titan mix (default)
VO_SET=henry python3 examples/devfoundy-manifesto-60/scripts/score.py examples/devfoundy-manifesto-60/public/audio/henry/devfoundy-manifesto-60.wav   # Henry mix
npm run studio:manifesto-60
npm run render:manifesto-60            # 1080p, about 8 min
npm run render:manifesto-60-4k         # CONC=2 CHUNK=300 SUB=8, about 10 min
```

Renders go to `out/` (git-ignored). Each Remotion bundle leaves about 550 MB in the temp dir; the render script removes it.

## Determinism rules

No `Date.now`, no `Math.random` (use `mulberry32`), no CSS animation, no 3D CSS transforms, no `will-change`, no CSS blur over WebGL.
