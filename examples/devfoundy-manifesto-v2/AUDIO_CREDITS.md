# V2 audio: sources, licensing, limitations

## Narration
- **Generator:** ElevenLabs text-to-speech, model `eleven_v4`, through the ElevenLabs connector available to this workspace (generated 2026-12-12, one take per line, 9 clips, about 540 credits).
- **Voice:** "Henry - Dark and Grizzly" (voice id `bUIk5f5Psl7xDfeYppSR`), a **synthetic library voice** described by its publisher as built for action-trailer narration. It is not a clone of, or an imitation of, any named person.
- **Script:** original, written for this film (adapted from the brief's suggested direction); it does not read the on-screen text aloud. Lines, in order: "Everyone talks about the future. They predict it. They debate it. They wait for it." / "But progress has never belonged to those who wait. It belongs to the curious. The ones who ask impossible questions. The ones who see opportunity... where others see limits." / "Every breakthrough begins with an idea. Every failure becomes a lesson. And every lesson... becomes another reason to try." / "We question. We experiment. We create. Not because the answers are easy... but because the possibilities are endless." / "Technology is more than code. Education is more than information. Creativity is more than imagination. They are the foundations... of what comes next." / "And tomorrow?" / "The future isn't something we wait for." / "It's something... we build." / "DevFoundy."
- **Licensing:** use is governed by the owner's ElevenLabs plan and its terms for library voices; **check that plan's commercial-use and attribution terms before publishing**. This was not verified here. The source MP3s are kept in `public/audio/vo/` for provenance (re-download or regenerate if absent: they are not committed).
- **Processing:** high-pass 70 Hz, +low-shelf weight and a presence lift, soft saturation, short plate reverb. No pitch/time manipulation.

## Music and effects
- 100% original and procedural (`scripts/score.py`, numpy/scipy synthesis): no samples, no loops, no third-party audio, no AI music generation. The "strings" and "brass" are synthesised (filtered detuned saw stacks) and read as orchestral-electronic, not as real orchestral recordings.

## Mix
- Sidechain ducking from the narration envelope (30 ms attack, 380 ms release): music -8.4 dB and effects -3 dB under speech.
- Soft limiter, then scaled to a 4x-oversampled true peak of about -1.2 dBFS; no sample reaches full scale.

## Limitations
- The mix was verified by measurement (levels, ducking depth, peaks, sync to punches), **not auditioned by a person**.
- Delivered narration quality, pronunciation and emotional read depend on the model's take; one take per line was generated and kept. Regenerating any line costs credits (a cheaper re-take of any clip is a re-run of that line, then `vo_map.json` must be rebuilt: see below).
- To rebuild `vo_map.json` after replacing a clip, re-run the silence-map step (10 ms RMS, 0.22 s gap): `scripts/vo_map.py`.
