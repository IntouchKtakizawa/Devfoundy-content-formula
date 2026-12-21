# Q1 2027 production log (January delivered, February/March not started)

## State (2026-12-22)
- **January: 34/34 videos rendered** (31 shorts 1080x1920@60, 3 long-form 1920x1080@60), about 43 min total, 3.1 GB. February and March: calendar, no scripts yet.
- Calendar for all 99: `q1/calendar.json`, `q1/CALENDAR.md`. Per-video checklist: `q1/STATUS.md` (`node q1/scripts/status.mjs 2027-01`).
- Local output (gitignored): `contents-for-upload/january-2027/{shorts,long-form}/YYYY-MM-DD_Title.mp4`.
- ElevenLabs credits: 18,435 in `q1/audio/ledger/*.json` + 55 for the voice test = **18,490** (voice Tyler `FP5ozBegoElgI6fLjXDM`, `eleven_multilingual_v2`, one generation per script/chunk, no retries). No key in the repo; narration mp3s are committed so renders cost no credits.

## Pipeline
script JSON (`q1/scripts`) -> ElevenLabs mp3 (`q1/audio`) -> `narration.mjs` (alignment, timing JSON) -> `mix.mjs` (voice + generated score/SFX, ducking) -> film module (`q1/videos/<id>.tsx`, kit in `q1/kit`) -> `render.mjs` / `queue.sh` -> `qa.mjs`.
Render guide: `q1/README.md`. Authoring rules: `q1/AUTHORING.md`. Serial queue: `q1/scripts/queue.sh id...` (one job at a time; about 2 min per short, 15-18 min per long-form on 8 cores).

## QA (q1/scripts/qa.mjs; contact sheets in q1/out/qa, not committed)
- Technical checks (resolution, 60 fps, h264/yuv420p/bt709, aac, duration range, no clipping, audio present, black frames): 31 of 34 pass (failing only on the black-frame flags listed next: s027, l02, l03). Long-form needs `QA_LONG=1` when the filename has no `/long-form/` (qa.mjs only infers it from the path or an `lNN` name).
- Black-frame flags: s027 frame 0 is very dark (graph not yet drawn); l03 frame 0 is near-black with a single dot (weak cold open); l02 has two near-empty frames at about 195 s and 283 s (chapter starts show one tiny folder on black for 1-2 s). s021's dip at 36 s is an intentional transition.
- Every short and long contact sheet was viewed by the orchestrator; video was NOT watched in motion or listened to end to end.

## Known issues / not verified
- Writer-flagged claims written from memory, not web-verified: s021 (Ariane 5 report details), s028 (Knight Capital loss "more than four hundred million", reports differ 440M vs 460M), s031, s029 (Lovelace notes), s026, s008 (Weizenbaum), s010 (Karpathy paraphrase), s011 (Hoare), s012 (framing), s019 ("credited with" von Neumann 1945), s025 (Bloom two-sigma). l01 chess facts were partly web-checked (Stockfish 12 NNUE Sept 2020, Deep Blue 3.5-2.5).
- Word timing is approximate (RMS envelope + pause snapping, about +-100 ms per word); no Whisper model was used.
- Visual: s019 overlay text overlaps briefly at about 31 s; s017 is the flattest; s018 line numbers are labelled placeholders ("simplified illustration"); s001 pilot has the plainest look; some kinetic text and 3D labels touch the captions in places; l01 cold open is over-saturated; l02/l03 issues above.
- No motion-smoothness or loudness-in-context review was done by a human. Product claims follow `q1/research/facts-*.md` (FoundyTask, FoundyCuts and FoundyDesk are not live: only "open source" wording).
