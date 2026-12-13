# QA report (only what was actually run)

| Check | Result |
|---|---|
| `npx tsc --noEmit` | clean after the final scene edits (last run before the s6 closing-camera tweak; the 1080p render bundled and ran without errors) |
| Assets load / no per-frame exceptions | Full 7,684-frame preview render and full 1080p render completed with no errors |
| Contact-sheet review (64 frames, one per 4 s, all 9 scenes + title + outro) | done; findings below |
| Foot-plant checks | agents rendered 3-frame triplets for s1 corridor, s3 street, s4 aisle: no sliding seen. s2 walk (Alex behind Okafor) and s7 triplet not confirmed |
| Output probe, 1080p MP4 | H.264 1920×1080, 30 fps, 7,684 frames, 256.13 s; AAC 48 kHz stereo |
| Output probe, preview MP4 | 960×540, 30 fps, 7,684 frames, AAC, 256.13 s |
| Master audio loudness (`docs/loudness.json`, ffmpeg loudnorm 2-pass) | −13.99 LUFS integrated, −1.5 dBTP, LRA 3.2 |
| Frames extracted from the final MP4 | title card (28.8 s), outro (254.6, 256.0), s5 (118 s), s4 1080p slice: all as designed |
| Render cost | 1080p, SUB=8, CONC=2: 853 s for the film (M1 Pro 16 GB); preview 603 s |

**Not done / cannot claim**
- I cannot hear audio. Levels were checked numerically only: voice/music/SFX RMS per scene, ducking from exact word timings. Mix balance, voice quality and SFX taste are unreviewed by ear.
- Subtitle/narration sync is by construction (word timings from the ElevenLabs output) and spot-checked on frames; no full viewing pass.
- Loudness was measured on the master WAV, not re-measured on the AAC in the MP4.
- No domain expert fact-check beyond `RESEARCH.md`.
- Footsteps are not sound-designed; SFX are ambience beds plus keyed hits.

**Known visual weaknesses (from stills)**
- s1: Alex's head fills the frame in the desk/mistake shots (17–23 s) and the chat-failed phone is not shown at the "chat" cue.
- s5: seabed is simple/flat-shaded; the "UPLINK" panel is out of frame; technician proportions odd.
- s6: closing wide shows ~3 of 5 rooms at the end; some shots show profile views of the cast.
- s3: dark cab blob in the foreground at ~83.8 s; s8: sun disc hidden behind skyline.
- Kit: hair strands on some NPCs, stiff stock hand poses, jagged beanie band.
- Not in the brief's list but absent: SSAO; true cloth/hair simulation.
