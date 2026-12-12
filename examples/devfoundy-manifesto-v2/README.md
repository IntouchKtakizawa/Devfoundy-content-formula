# The Future Is Built, Not Predicted: V2 trailer (150 s)

V2 of the manifesto film, re-directed as a fast, blockbuster-style trailer with a narrated voiceover and a new score.
**V1 is preserved** untouched in `examples/devfoundy-manifesto/` (renders: `out/manifesto/final/V1_DevFoundy-Manifesto_{1080p,4K}.mp4`).

## What V2 changes

| | V1 | V2 |
|---|---|---|
| Length / pacing | 160 s, 1:1 time | 150 s, 3D world re-timed: speed ramps (to 3-4x), slow-motion holds, jump cuts every 0.4-5 s |
| Opening | 5 s of black and a lone particle | 4.5 s cold open: seven beat-locked flash cuts of the film's biggest moments, then silence |
| Middle | one development per chapter | new visual event every 2-5 s; narration-locked word slams (IDEA / FAIL / LEARN / QUESTION / EXPERIMENT / CREATE) |
| Final third | contemplative | 24 s accelerating montage (2 s cuts down to 0.4 s) into a hard stop, then near-silence, the reveal and the logo |
| Camera | V1 rigs | V1 rigs plus an impact kick (fov push, roll/pitch shake) and radial flash on every punch |
| Sound | procedural score, no voice | narration, new trailer score, SFX, automatic sidechain ducking |

The 3D engine, the six chapter modules, the real procedural logo and the brand tokens are V1's, copied unchanged. V2's direction lives in:

| Path | What |
|---|---|
| `scripts/build_timeline.py` | **Source of the whole edit**: output-time to world-time `map` segments (cuts, ramps, slow-mo), `punches` (flash + camera kick + score impact), narration placements, overlay lines. Writes `src/timeline.json`. |
| `src/timeline_v1_world.json` | V1's world-time chapter bounds (the 3D chapters still live in V1 time). |
| `src/config.ts`, `src/world.ts` | `worldTime(t)` remap, camera punches, flash grade. |
| `src/Overlay.tsx` | V1 typography plus `slam` (single beat word) and the DevFoundy wordmark end card. |
| `src/vo_map.json` | phrase timings of each narration clip (measured by silence detection). |
| `scripts/score.py` | trailer score + SFX + narration mix with sidechain ducking. |
| `public/audio/vo/` | the narration clips (mp3 as delivered + wav). Git-ignored? see below. |

## Commands (repo root)

```bash
python3 examples/devfoundy-manifesto-v2/scripts/build_timeline.py   # regenerate src/timeline.json after editing the edit
npm run music:manifesto-v2                                          # score + mix -> public/audio/devfoundy-manifesto-v2.wav (+ _music / _vo stems)
npm run studio:manifesto-v2
node examples/devfoundy-manifesto-v2/scripts/stills.mjs Manifesto out/manifesto-v2/stills 0.5 36 72.3 136.7 142.7
npm run render:manifesto-v2        # 1080p
npm run render:manifesto-v2-4k     # 3840x2160 (CONC=2 CHUNK=300 recommended)
```

Render env, determinism and the Remotion bundle clean-up are as in V1 (see `../devfoundy-manifesto/README.md`).

## Voice and audio sources, licensing

See `AUDIO_CREDITS.md`.
