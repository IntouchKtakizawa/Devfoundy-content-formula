# Q1 2027 authoring guide (read before writing a film)

Reuse, do not rebuild. A film = `q1/scripts/<id>.json` (narration + music) + `q1/videos/<id>.tsx` (3D shots + overlay).
Shorts are `sNNN` (1080x1920, 60 fps, 25-60 s). Long-form are `lNN` (1920x1080, 60 fps, 5-10 min).
Pilot to copy from: `q1/videos/s001.tsx` (+ `q1/scripts/s001.json`). Engine docs: `CLAUDE.md`, `docs/TECHNICAL_IMPLEMENTATION.md`,
`docs/ANIMATION_SYSTEM.md`, `docs/LESSONS_LEARNED.md`.

## 0. Work in your own worktree (parallel agents share nothing)
```bash
WT=$(q1/scripts/new-worktree.sh <your-name>)     # ~/DevFoundy-jan-mar/wt/<name>, branch q1/<name>, node_modules+.venv symlinked
cd $WT
```
Only touch your own files: `q1/scripts/<id>.json`, `q1/videos/<id>*.tsx|ts`, optional new props `q1/kit/props/<name>.ts`.
Do NOT edit shared kit files (`q1/kit/{types,FilmWorld,FilmHost,Captions,stage,timing}.ts*`) - ask the orchestrator via your final report.
Commit your own files on your branch when a film passes your self-check. Never push. Never run `render.mjs` (single render owner: orchestrator).

## 1. Script JSON (`q1/scripts/<id>.json`)
```json
{ "id": "s002", "title": "...", "fileName": "2027-01-02_Slug.mp4",
  "sentences": ["Hook sentence.", "..."],         // narration, one sentence/short paragraph per entry; spoken text ONLY
  "sections": [12, 24],                             // long-form only: sentence indices starting a new TTS chunk (<= ~2500 chars each)
  "music": { "bpm": 96, "root": 38, "mode": "dorian", "seed": 11, "hitSentences": [2, 6] },
  "sources": ["facts-B.md §FoundyChess ...", "https://..."] }   // where each factual claim comes from
```
- Shorts: 70-125 words (-> ~28-50 s). Hook within the first 2 seconds (<= 8 words, concrete/surprising). Plain spoken English, contractions ok,
  numerals spelled as spoken ("sixty-four squares"), avoid hard-to-pronounce symbols; write "DevFoundy" exactly. No stage directions.
- Verify claims. Product facts ONLY from `q1/research/facts-*.md` (respect DO-NOT-CLAIM). General facts only if you are certain; otherwise rephrase.
  Academy spelling `devfoundyacadamy.is-cool.dev` is intentional (use `ACADEMY_URL` from `components/brand/tokens.ts` for on-screen text).
- `mix.mjs`/`narration.mjs` read this JSON; timing comes from the real narration once generated (`q1/audio/<id>.timing.json`).
  Before narration exists the film uses an ESTIMATED timing - your film must anchor to the narration via `Timeline` helpers, never hard-coded seconds.

## 2. Film module (`q1/videos/<id>.tsx`) - exports `film: FilmDef`
```ts
const sc = script as unknown as Script; const timing = getTiming(sc);
export const film: FilmDef = { id, date, slug, title, format: "short"|"long", accent: "#hex", script: sc, timing,
  music: () => ({...}),                                     // ignored (kept for type); real music params live in the script JSON
  shots: (T) => [ { id, start: 0, end: T.start(3), build }, { id, start: T.start(3), end: ..., trans: "whip", build }, ... ],
  overlay: ({ t, T, fmt }) => <>...DOM kinetic text / diagrams, pure function of t...</> };
```
- Timeline: `T.sentence(i)` -> {s,e}; `T.word(i)`; `T.find("exact phrase", nth)` -> {s,e,index}; `T.start(i)`/`T.end(i)` shot boundaries at sentence starts; `T.total`.
- Shots must tile the whole film: first starts 0, each next starts where the previous ends, last ends at `T.total`.
- `build(ctx: ShotCtx): ShotInstance` returns `{ group, cam: CamKey[] (SHOT-LOCAL seconds), update?(local, abs) }`. Annotate the return type `ShotInstance`.
  Shots are built lazily and released when far from the playhead, so keep a shot self-contained (own lights via `addLights`, floor, props).
- `trans`: "cut" | "flash" | "dip" | "whip" | "pulse" (applied around the shot start). Use varied transitions, but only where narration changes beat.
- Helpers: `q1/kit/stage.ts` (`addLights, floor, glowSprite, motes, panel, gridTexture, col`), `components/scene/ui.ts` painters (`drawEditor, drawTerminal, drawTokens,
  drawComponents, drawGraphPanel, drawMark, rr, txt, wrapLines`), `components/core/{math,camera,common,network}.ts` (easing `smooth/easeOutExpo/inv/win`, `makeNet`, `RoundedBoxGeometry`).
  Write NEW procedural props for your video's own hero object in `q1/kit/props/<yourname>-<thing>.ts` (instanced meshes, extruded shapes, tubes, text via canvas textures...).
  Each video must have its own distinct hero object/environment (see `q1/calendar.json` `visual`). Do NOT reuse the pilot's grid-floor + panel look as the main idea.
- Determinism: no `Math.random` (use `mulberry32(seed)` from `components/core/math`), no `Date.now`, no CSS animation/transition, no RAF. Every frame = pure function of time.
- No external images/models/fonts. Never fabricate product UI: paint UIs with canvas painters, label them honestly.

## 3. Format rules
- **Short (portrait 9:16)**: three.js `fov` is vertical. Visible half-width at distance d = d*tan(fov/2)*0.5625. Keep hero content in the upper ~60% of the frame:
  captions occupy y = 66-80% (`Captions`, override via `film.captions = {y,size}`); overlay text must stay inside x 6%-94% and avoid y 62-84% unless you move captions.
  Use `fmt.portrait` to pick distances/layouts. Typical: object width 3 -> camera distance ~9-12 at fov 30-34.
- **Long (landscape 16:9)**: lower-third subtitles at y=82%. Maintain visual engagement: a new shot/camera idea at least every 6-10 s, chapter title cards via `overlay`, animated diagrams, no static hold longer than 4 s.
- End card (DevFoundy wordmark) is automatic over the last ~1.7 s; leave the last shot calm. Captions are automatic from aligned narration.
- Brand: `components/brand/tokens.ts` `C` (orange `#fb633e`, blue `#3339a9`, night `#0d0c11`, cream `#f7f2e4`, SCHOOL colours). Fonts via `FONT_SANS/SERIF/MONO`.

## 4. Self-check loop (stills are ~1-2 s each after bundling)
```bash
node q1/scripts/gen-registry.mjs                       # in YOUR worktree (generated/ is gitignored)
npx tsc --noEmit -p q1/tsconfig.json                   # must be clean
node q1/scripts/still.mjs <id> 1 4 8 12 16 20 24 28    # seconds; add --k=8 for blur check
.venv/bin/python q1/scripts/sheet.py <id>              # contact sheet -> q1/work/stills/<id>/sheet.png ; LOOK at it with the Read tool
```
Check every sampled frame: hero object visible and well framed, nothing clipped, no text overlapping captions, no empty black frames, camera not inside geometry,
variety across shots. Iterate until it looks like a premium Apple-keynote / cinematic motion-graphics piece (lit, reflective, depth, parallax), not a slideshow.
Typecheck, view the sheet, fix, repeat. Report what you did NOT verify.

## 5. Handoff
Final message: list of ids completed, branch/commit, anything the orchestrator must do (e.g. shared-kit change requests), known weaknesses. Keep under 12 lines.
