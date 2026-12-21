# facts-A: DevFoundy, Academy, StageWrite, FoundyCanvas, Foundy Flashcards

Verified 2026-12-21 against GitHub `main` shallow clones in `/Users/epikkenta/DevFoundy-jan-mar/research/*` (paths below are relative to each repo) plus live fetches. Tag `[F]` = proven in code at that path. `[D]` = stated in docs/README only. `[L]` = observed on live site. Nothing here is invented; if it is not here, do not say it.

## 0. Read first: traps and conflicts

1. **Academy course count is 73 published, NOT 54 and NOT 14.** Live catalog (`https://devfoundyacadamy.is-cool.dev/src/data/catalog.generated.js`) = 89 entries: 73 `published`, 16 `draft` [L]. `docs/BRAND_GUIDELINES.md` says 54 (stale: the local academy checkout on branch `feat/google-auth-sync` also has 54). Academy `README.md` on main says "14 published courses" (stale). Trust the catalog. Say "73 published courses" only if re-verified on render day; safer: "dozens of free courses" or "more than 70".
2. **MusicXML**: devfoundy `index.html`/`projects.html` claim StageWrite exports "MIDI or MusicXML". Not in stagewrite-ai `src/` and not in the live bundle (0 hits) [F/L]. Say MIDI only.
3. **Product naming**: website calls it **StageWrite Studio**; app title/README call it **StageWrite** ("StageWrite 2" = version 2.0.0). PWA name "StageWrite — Songwriting Studio". Use "StageWrite Studio" for the product, "StageWrite 2" for the app version.
4. **Website stack mismatch**: `projects.html` lists StageWrite as "JavaScript · Web Audio · HTML & CSS"; repo is React 19 + TypeScript + Vite (`package.json`). Use the repo.
5. **FoundyCanvas test counts conflict** (README 37 vs `docs/TESTING.md` 35/35). Do not quote test counts.
6. **Academy README live URL** (`devfoundy.github.io/academy`) is stale; `CNAME` = `devfoundyacadamy.is-cool.dev` (spelling intentional) [F].
7. No user counts, awards, pricing, partnerships or testimonials exist in any source. Everything is free; Academy README states "No fabricated student numbers, reviews, testimonials, partnerships or accreditation."
8. Stack-version numbers in READMEs drift (Flashcards README says React 18). Avoid quoting framework versions on screen.

## 1. DevFoundy (studio)

**What it is**: independent developer portfolio / studio site. Built and run by one person, Kenta Takizawa, a student developer based in Bangkok [F: `index.html`, `my-story.html`]. Owner-supplied brand copy: "an independent technology and education initiative focused on building software, creating accessible learning opportunities and turning ambitious ideas into meaningful digital experiences" [D: `Devfoundy-content-formula/docs/BRAND_GUIDELINES.md`].
- Hero line: "Built out of curiosity." Tagline: "Building ideas. Creating opportunities." [F index.html; brand doc]
- Site sections: Products, Projects, Journal, About, Academy, Get in touch; EN/JA language toggle [F index.html].
- Also offers custom website work and co-founded a tutoring website [F my-story.html]. Do not elaborate on it.
- Ecosystem grid on home (8 cards): Academy (Live), StageWrite Studio (Live, flagship), FoundyCanvas (Live v0.1), Foundy Flashcards (Live), FoundyFit (Beta), Sleeve (Live 1.1), KineticForm (Live), Human-AI Romantic Attraction (In development, "no findings reported yet") [F index.html]. `projects.html` lists 19 projects/resources incl. FoundyChess, FoundyLedger/FoundyFlow, Thumbnail Studio, JARVIS, Midpoint, DebateAI, Little World/AI Town, KineticPeak, FoundyPortable (early-stage, "feature set is not yet documented") [F].
- Journal: ~dozens of static blog HTML articles in `blog/` about process and decisions (e.g. "A README is my first conversation with a project") [F ls].
- Official one-minute trailer "made in code with Remotion" for StageWrite Studio is hosted on the site (`assets/trailer/`) [F index.html].
- Site URL: https://devfoundy.devfoundy.workers.dev/ = HTTP 200 [L]. Static HTML/CSS/JS, no build step, Cloudflare-hosted [F README.md, WEBSITE.md].
- Publishing rule from `WEBSITE.md`: "avoid implying that planned features or offerings are already available." Follow it.
- Brand: orange `#fb633e` (tile), `#ffb482`, brand blue `#3339a9`, light blue `#c0bbff`, night `#0d0c11`, cream `#f7f2e4`. Fonts: Helvetica Neue 800 + Iowan Old Style italic accent word + system mono [D brand doc; also `academy/assets/css/tokens.css`: `--orange:#fb633e`, same font stacks [F]]. Mark = orange 48x48 tile with eight-spoke asterisk. Wordmark "DevFoundy" + orange full stop.

**Story angles (DevFoundy)**
1. One student, ~19 projects: how a single dev keeps a portfolio coherent (shared tokens/fonts across Academy, Canvas, Flashcards: same orange/blue lineage) [F tokens.css in three repos].
2. "Honesty by design": Academy and site explicitly forbid fake stats; draft courses show as "in development" with outlines only [F academy README, WEBSITE.md].
3. Local-first as a philosophy: Canvas, Flashcards, StageWrite all store in the browser, no tracking [F READMEs].
4. A one-minute trailer "made in code" (meta: our own videos are code) [F index.html].

## 2. DevFoundy Academy

**What it is**: free learning platform "Learn the technology. Build the future." Courses in AI, programming, computer science, creative technology, professional practice, and education and learning design, each with interactive exercises, assessments with explanations and a capstone project [D README]. Static site: native ES modules, no build step, no npm runtime dependencies [F README, `package.json`].
- Live URL: https://devfoundyacadamy.is-cool.dev/ = 200; title "DevFoundy Academy — Learn the technology. Build the future." [L]. Repo `DevFoundy/academy` (git remote), live catalog identical in counts to `origin/main` (bec13a9, 2026-12-20).
- Local checkout `/Users/epikkenta/Claude code/academy` is on `feat/google-auth-sync` (80a321e, 0 commits ahead of main) but its catalog is OLDER (54 published) than origin/main (73). I used `origin/main` + live site for numbers.

**Verified numbers (catalog, `src/data/catalog.generated.js`, live)**: 89 entries; 73 published, 16 draft. Published lessons total 1,411; "hours" field total 1,050 (estimated from content, include capstones; say "estimated"). Published by school: Education & Learning Design 40, Programming & Software Development 11, AI 10, Computer Science & Engineering 9, Creative Technology 2, Professional Development 1. Course codes `DFA-0xxx`.
- Flagship: "AI-Assisted Software Development", 22 lessons, ~16 h (catalog).
- Examples of published titles [L]: Model Context Protocol (MCP); AI Agent Engineering; Retrieval-Augmented Generation (RAG); LLM Evaluation and Observability; Neural Networks and Deep Learning; Applied Cryptography Fundamentals; Digital Forensics and Incident Response; Clean Architecture and Maintainable Code; Refactoring and Legacy Code; TypeScript for Professional Development; Advanced React and State Management; Web Accessibility and Performance Engineering; Spaced Practice Planning; Misconception Diagnosis.
- Still `draft` (outline only; DO NOT say live): Generative AI Fundamentals, Advanced Prompt Engineering, Building Applications with AI APIs, AI Safety/Ethics, Intermediate Python, Backend Development and APIs, Software Testing and Debugging, Computer Science Fundamentals, Computer Networks, Cloud Computing and Deployment, Building Websites from Scratch, Game Development Fundamentals, Digital Product Design, Software Engineering Career Foundations, Building and Launching Real Software Products, Open-Source Development and Collaboration.

**Verified features (all on origin/main)**
1. Three-pane lesson reader, bookmarks, notes, resume [D README; `src/views/learn.js`].
2. Eight question types: multiple choice, multi-select, scenario, fill-in-blank, code completion, find-the-bug, ordering, self-assessed short answer; every wrong option has feedback, unlimited retries [D README; `src/core/scoring.js`, `src/components/`].
3. In-browser code runners: JS in a disposable Web Worker with fetch/XHR/WebSocket removed, killed after 3 s [F `src/runners/js-runner.js`, `docs/ARCHITECTURE.md`].
4. Python via Pyodide 0.27.7 (CPython compiled to WebAssembly) in a Worker, `input()` disabled [F `src/runners/python-runner.js`].
5. SQL via sql.js 1.13.0; each run uses a fresh copy of the sample database so learners can even `DROP TABLE` safely [F `src/runners/sql-runner.js`].
6. HTML/CSS/JS preview in a sandboxed iframe (`allow-scripts allow-modals`, opaque origin, restrictive CSP meta) [F `src/runners/web-runner.js`, ARCHITECTURE.md].
7. Labs: Code, Prompt, AI Concepts (tokens, context, temperature, neural nets, RAG), SQL, Algorithms, Debugging, Architecture [F `src/labs/*.js`]. Prompt Lab analysis is a local checklist, not an AI model [D README honesty list].
8. Optional Google sign-in + Firestore sync, live: Firebase project `devfoundy-acadamy` configured on the live site [L `src/config/firebase-config.js`]; guest mode default [F `src/services/account.js`].
9. Cross-device merge (`mergeStates`): completions union (earliest time), best assessment score with attempts added, notes/bookmarks newest wins, certificates earliest issue wins; commutative and idempotent [F `src/core/state.js`, `src/core/sync-engine.js` header].
10. Sync writes are Firestore transactions (read remote, merge, write rev+1), retried with backoff, on reconnect and tab focus [F `src/core/sync-engine.js`].
11. Certificates: self-issued completion records with IDs `DFA-XXXXX-XXXXX-XXXXX` in Crockford base32 (no I, L, O, U), SHA-256 fingerprint. They detect accidental edits, "not forgery"; clearly not qualifications. "Verified" tier is designed (server-only writes) but not claimed live [F `src/core/certificate.js`, `docs/ACCOUNTS_AND_CERTIFICATES.md`].
12. Content validator executes every code exercise (JS in `vm`, Python in `python3`, SQL in `node:sqlite`) so a course fails CI if a solution fails its own tests [D README Checks; `scripts/validate-content.mjs`].
13. Learning pathways, search, dashboard, light/dark theme [F `src/data/pathways.js`, `src/core/search.js`, `src/views/dashboard.js`].
14. Legacy v1 save migrated into the rebuilt flagship via each lesson's `legacyId`; v1 key never deleted [D ARCHITECTURE.md].

**Tech**: vanilla JS ES modules, hash routing (`#/course/...`), pure data courses in `content/courses/*.js`, generated catalog (`scripts/build-catalog.mjs`), Firebase Auth + Firestore (optional), Pyodide, sql.js; tests `node --test`. Hosted on GitHub Pages with custom domain (CNAME).
**Visual identity**: DevFoundy tokens; school colours AI `#ae9de9`, Programming `#c7db7b`, CS `#8fb7ef`, Creative `#f398aa`, Professional `#f2c36b`, Education `#7fd1b9` [F `src/data/schools.js`]. Fonts Helvetica Neue / Iowan Old Style / ui-monospace [F `assets/css/tokens.css`]. Paper `#faf8f1`, ink `#212023`.
**DO-NOT-CLAIM-AS-LIVE**: mascot companion, profile page, study helper (branch `feat/mascot-profiles`, 5 ahead, "WIP before browser QA"); audit-remediation work (`fix/audit-remediation`, hundreds of commits ahead); unmerged course branches (`courses/backend-cloud-expansion`, `core-computer-science-expansion`, `devops-expansion`, `game-development-expansion`, `mathematics-expansion`, `learning-community-leadership`, `teaching-facilitation`); server-verified certificates and AI feedback in Prompt Lab (`docs/ROADMAP.md` follow-ups); Playwright E2E suite (follow-up); no declared licence yet.
**Names**: "DevFoundy Academy" (never "DevFoundry Academy"; the live domain spelling `devfoundyacadamy` is deliberate and appears only in the URL).

**Story angles (Academy)**
1. Code that grades itself: the validator runs every exercise's reference solution in Node/Python/SQLite before a course can ship.
2. Run Python in a browser tab: Pyodide = CPython compiled to WebAssembly, ~10 MB downloaded once, worker killed on timeout.
3. Sandboxing learner code: delete `fetch`, `XMLHttpRequest`, `WebSocket`, `Worker` etc. from the worker before user code runs; 3 s kill timer.
4. Two devices, one progress bar: the commutative, idempotent merge (union / max / newest) that cannot loop.
5. Certificate IDs without confusing characters: Crockford base32 skips I, L, O, U.
6. Fresh SQL database per query so `DROP TABLE` is a lesson not a disaster.
7. Honest empty states: 16 outline-only drafts shown as "in development", never placeholder lessons.
8. Scale: catalog grew far past the README's old "14 courses" figure; no source states how or how fast, so do not tell a growth-speed story.

## 3. StageWrite Studio (repo `stagewrite-ai`, app "StageWrite 2")

**What it is**: mobile-first songwriting studio. Generate chord progressions, tap any chord to hear it, swap or lock it, build a backing band, all in the browser, installable and offline after first visit [D README]. v2 is a ground-up rewrite of V1.6 in React + TypeScript; v1 kept on `v1` branch/tag `v1.6` [D README]. Single commit in shallow clone; `package.json` name `stagewrite`, version 2.0.0.
- Live URL: https://stagewrite.is-local.org/ = 200, title "StageWrite — chord progressions & songwriting studio" [L]. Legacy host `stagewrite-studio.devfoundy.workers.dev` 301-redirects to the new domain [F `cloudflare/worker.js`].
- License: code MIT; bundled samples have separate terms [F `SAMPLE-LICENSES.md`].

**Verified features**
1. 10 genres: Pop, Rock, Indie, R&B, Jazz, Lo-fi, EDM, Folk, Blues, Cinematic; each with its own progression templates (e.g. pop major `I V vi IV`, `vi IV I V`) and default BPM [F `src/music/theory.ts` GENRES].
2. 9 moods, each mapped to a mode: Happy/Uplifting/Chill = major, Dreamy = Lydian, Bittersweet = Dorian, Sad = minor, Dark = Phrygian, Tense = harmonic minor, Gritty = Mixolydian [F theory.ts MOODS].
3. Generate 4 or 8 chords at three complexity levels; locked chords survive regeneration; sections with repeats; type chords directly (`F#m7b5`, `G/B`); drag reorder; transpose; undo/redo [D README; F `parseChordSymbol`, `transposeChord`, `src/state/project.ts`, `src/views/WriteView.tsx`].
4. Chord editor with ranked "try instead" ideas: diatonic swaps, borrowed chords, secondary dominants, tritone subs, passing diminished [D README; F `suggestReplacements` theory.ts:402].
5. Guitar/ukulele chord shapes computed for any chord (not a lookup table), with alternates; voice-led piano voicings [F `src/music/voicings.ts` `findShapes`].
6. Sampled band: piano, five guitar tones (nylon, clean, jazz, overdrive, distortion), ukulele, bass, drum kit; chord rhythms (pads, pulse, strum, arpeggio, skank), bass styles (roots, drive, fifths, walking), 16-step drum sequencer with presets, swing, humanise, count-in, metronome, 4-channel mixer [D README; F `src/audio/engine.ts`, `public/samples/*`].
7. Learn tab: harmonic function of every chord (tonic, subdominant, dominant, borrowed, applied, chromatic), tension curve, key and cadence detection, plain-language tips [F `chordFunction`, `chordTension`, `detectKey`, `detectCadence`, `src/views/LearnView.tsx`].
8. Tuner: guitar (standard, drop D, DADGAD, half-step down), bass, ukulele, chromatic, reference tones; mic audio never leaves the device [D README; F `src/audio/tuner.ts`, `src/views/TuneView.tsx`].
9. Songs library: local save, share as a link, export MIDI (chords, bass, drums), chord chart copy/download, JSON backup/import, light and dark themes [D README; F `src/audio/midi.ts`, `src/state/project.ts` `encodeShare`].
10. Offline PWA: service worker network-first for shell, cache-first for samples [F `public/sw.js`]; manifest standalone portrait [F `public/manifest.webmanifest`].
11. No accounts, servers or AI APIs; progression ideas come from deterministic music-theory rules on-device [D README].
12. Privacy: the app itself makes no AI calls (README). The site calls it "intelligent creative tools" in marketing copy; avoid claiming AI generation.

**Tech**: React 19, TypeScript, Vite 8, Web Audio API, oxlint; hand-written audio engine, no audio library in `package.json` dependencies [F]. Samples: FluidR3 GM soundfont via midi-js-soundfonts (CC BY 3.0 US) for piano/bass/guitars; ukulele from FreePats `ukulele1` (CC0) [F SAMPLE-LICENSES.md]. Drum samples bundled in `public/samples/drums`.
**Visual identity**: warm paper `--bg #ece4d3`, `--paper #f6f1e5`, ink `#1c1814`, accent vermilion `#d9431e`, accent-2 `#f08a3c`, dark stage `#17130f`; harmonic-function colours tonic `#1f7a6a`, subdominant `#b7811a`, dominant `#b3123b`, borrowed `#5b4bb7`, secondary `#c23c86`, chromatic `#2463b0` [F `src/index.css`]. Fonts: Fraunces (display), Instrument Sans (UI), DM Mono (mono) [F index.css]. Note: this is a different look from the DevFoundy orange/Helvetica system; film should show StageWrite in its own palette inside DevFoundy framing.
**DO-NOT-CLAIM**: MusicXML export; "AI" songwriting; accounts/cloud sync; anything beyond README for backing "tracks". Remotion trailer on the DevFoundy site is a separate asset, not an app feature.

**Story angles (StageWrite)**
1. Detect the key of any progression by brute force: score all 12 tonics x major/minor by how many chord tones fit the scale, with bonuses for tonic roots at start/end (`detectKey`, ~20 lines).
2. Chord shapes without a lookup table: `findShapes` searches fretboard windows, scores by root-in-bass, tones present, few fingers, low position, open strings; relaxes muting for rare chords on ukulele.
3. YIN pitch detection for the tuner: autocorrelation difference function over a 1024-sample window, clarity gate > 0.85, smoothing by cents; all on-device [F tuner.ts].
4. The 25 ms lookahead scheduler: `setInterval(tick, 25)` schedules audio slightly ahead of the Web Audio clock so timing stays tight even if the JS thread hiccups [F engine.ts:381].
5. Swing and humanise as maths: delay off-beats by `swing x sixteenth x 0.66`; random +/-7 ms timing and 0.85-1.0 velocity jitter [F engine.ts:262-264].
6. Why a chord feels tense: the app assigns each function a number (tonic 0.15 ... dominant 0.8) and draws a tension curve [F `chordTension`].
7. Songs as links: a whole song encoded into URL-safe base64 in `#s=...`; no server needed [F `encodeShare`].
8. Moods are modes: "Dark" = Phrygian, "Dreamy" = Lydian: music theory as a lookup of feeling [F MOODS].

## 4. FoundyCanvas (repo `Foundy-Canvas`)

**Exact casing**: FoundyCanvas (one word). Repo is hyphenated `Foundy-Canvas`. Tagline "From thought to action." Made by DevFoundy; MIT.
**What it is**: free, open-source, local-first visual workspace for ideas, mind maps and project plans: brainstorm on an infinite canvas, branch with the keyboard, convert ideas into tasks, plan on Kanban or a list; three views share one data model [D README]. No account, no server, no analytics, no AI dependency; data in the browser (IndexedDB) [D README Privacy].
- Status: **v0.1.0 "Foundation"** ("unreleased" heading in CHANGELOG; site labels "Live v0.1") [D CHANGELOG, README].
- Live URLs: app https://foundycanvas.is-a-fullstack.dev/app/ = 200 (title "FoundyCanvas"); landing https://foundycanvas.is-a-fullstack.dev/ = 200 ("FoundyCanvas — From thought to action") [L]. Static build, hash routing, GitHub Pages deploy script.

**Verified features**
1. Infinite pan/zoom canvas (mouse, trackpad, touch), rubber-band select, minimap, snap to grid, align/distribute [F `src/canvas/CanvasView.tsx`, `CanvasControls.tsx`; README].
2. Node types: idea, task, sticky note (resizable), text label [F `src/nodes/nodeTypes.tsx`].
3. Mind mapping: `Tab` = child, `Enter` = sibling, collapse/expand, focus on branch [F `src/canvas/useCanvasKeyboard.ts`, `src/domain/tree.ts`].
4. Auto layout horizontal / vertical / radial applied as one undoable step; tidy-tree algorithm returns only changed positions [F `src/domain/layout.ts`].
5. Connections: curved/straight/elbow, arrows, dashed, labels, semantic relationships (related, depends on, leads to, part of, blocks, references, custom) [F `src/edges/FCEdge.tsx`].
6. Dependency tracking with cycle refusal: a depth-first search checks whether the prerequisite already depends (transitively) on the dependent before a connection is accepted; "waiting on" indicator is separate from manual Blocked status [F `src/domain/dependencies.ts` `wouldCreateDependencyCycle`].
7. Idea <-> task conversion without data loss, including a whole branch; statuses (Backlog to Blocked), priorities, start/due dates, subtasks, progress manual or derived from subtasks [F `src/domain/tasks.ts`, `factories.ts`].
8. Views: canvas, Kanban (drag-and-drop with mouse, touch and keyboard), sortable task list with inline editing and bulk actions [F `src/kanban/KanbanView.tsx`, `src/planner/ListView.tsx`].
9. Command palette `Cmd/Ctrl+K` with fuzzy search across projects, nodes, commands, templates [F `src/features/command-palette`, `src/domain/fuzzy.ts`].
10. 16 built-in templates (Product roadmap, Feature planning, Bug investigation, Release checklist, Application architecture, IGCSE revision planner, Essay planning, Research paper outline, Examination preparation, Game development roadmap, Story planning, Worldbuilding, Weekly planning, Goal setting, Decision making, Brainstorming) [F `src/templates/builtins.ts`].
11. Persistence: Dexie/IndexedDB with debounced diff-based autosave, visible save status, undo/redo, reload recovery, backup/restore [F `src/storage/autosave.ts`, `repository.ts`].
12. Export: versioned `.foundycanvas` file (Zod-validated, `FILE_SCHEMA_VERSION = 1`), JSON, Markdown, CSV (formula-injection safe), PNG, SVG [F `src/services/projectFile.ts`, `src/canvas/exportImage.ts`].
13. Light/dark/system theme, five accent colours, density, reduced motion, installable PWA with update prompt never forced [D README; F `src/themes/tokens.css`].

**Tech**: React 19, TypeScript strict, Vite, Tailwind, React Flow (`@xyflow/react`), Zustand, Dexie, Radix UI, dnd-kit, Motion, Zod, Vitest, Playwright [F `package.json`].
**Visual identity**: accent orange `#EA580C` (light) / `#F97316` (dark); dark bg `rgb(16 16 16)` (`#101010`), light bg `#FAFAFA`; favicon = orange rounded tile with white branching-node glyph; font Inter Variable [F `src/themes/tokens.css`, `public/favicon.svg`, `tailwind.config.js`].
**DO-NOT-CLAIM-AS-LIVE** (all unchecked in `ROADMAP.md`): calendar and timeline/Gantt views, milestone nodes, analytics, Quick Capture/Inbox, CSV task import (v0.2); frames, groups, freehand drawing, shapes, rich-text/image/code/decision/link nodes (v0.3); internal links/backlinks, knowledge graph, outline view, presentation mode (v0.4); PDF export, 1,000+ node performance work, accessibility audit with assistive tech (v0.5); optional AI assistance and collaboration/sync ("Later"). No cloud sync, no collaboration, no AI today. (If a calendar branch exists elsewhere it is not on `main`.)

**Story angles (Canvas)**
1. "Can I draw this arrow?": cycle prevention in dependencies, a short iterative DFS with a seen-set (`wouldCreateDependencyCycle`).
2. One data model, three views: edit on canvas, Kanban or list and all update, via a single Zustand document store.
3. Tidy-tree auto layout in horizontal, vertical and radial modes, applied as one undo step.
4. Autosave that only writes the diff, including deletes and undo, with an honest save-status indicator [F autosave.ts].
5. A fuzzy finder from scratch: subsequence match with bonuses for contiguous runs, word starts and prefixes, returning highlight indices [F fuzzy.ts].
6. Typing "i t n x" in a node must never trigger canvas shortcuts: a named e2e test guards it [D TESTING.md].
7. CSV export that is formula-injection safe (spreadsheets treat `=` cells as code) [D CHANGELOG].
8. Versioned file format with migrations: `.foundycanvas` carries a schema version and refuses malformed or future files [F projectFile.ts].

## 5. Foundy Flashcards (repo `Foundy-Flashcards`)

**Exact casing**: "Foundy Flashcards" (two words, no "Foundy" prefix merge). Tagline "Learn smarter. Remember longer." Free, privacy-first, MIT, by DevFoundy. package `foundy-flashcards` v1.1.0 (+ unreleased "cloud platform" section, which is live) [F `package.json`, `CHANGELOG.md`].
- Live URL: https://foundyflashcards.is-local.org/ = 200, title "Foundy Flashcards" [L]. Live JS bundle contains Firebase project `foundyflashcards` (`foundyflashcards.firebaseapp.com`), confirming cloud features are enabled in production [L]. README: Spark plan, Authentication + Firestore only, Storage and Analytics off [D].

**Verified features**
1. FSRS spaced repetition via `ts-fsrs` (FSRS v6): default request retention 0.9, fuzz on, short-term on, max interval 36,500 days; shows Again/Hard/Good/Easy with predicted next interval [F `src/lib/srs/fsrs.ts`].
2. Six study modes: Classic flip, Spaced repetition, Written answers, Multiple choice, Match (timed), Exam (question count, time limit, "revise missed cards") [D README; F `src/pages/study/`].
3. Foundy QuickImport: paste or drop TXT, Markdown, DOCX, PDF, CSV or Foundy JSON; `QUESTION:`/`ANSWER:` (also `Q:`/`A:`, numbered/bulleted/bold markers) plus HINT, EXPLANATION, TAGS, ALIASES; each card validated independently so 100 cards with 7 errors imports 93 and lists the 7 with line numbers; max 10,000 cards [F `src/lib/parser/quickImport.ts`, `validate.ts`; D README].
4. Deterministic state-machine parser: an ANSWER with no open question starts an orphan block so it can never attach to an earlier incomplete question; unparsed text is reported, never silently dropped [F quickImport.ts header].
5. Multiple-choice distractors drawn from the deck, de-duplicated by normalised text, preferring answers of similar length [F `src/lib/study/multipleChoice.ts`].
6. Written answers: normalisation, aliases, lenient typo tolerance, similarity score, always manual override [F `src/lib/study/answerCompare.ts`].
7. Card editor: Markdown + KaTeX maths with live preview, hint, explanation, tags, alternative answers, optional images [D README; F `src/lib/markdown/render.ts`, `src/pages/CardEditor.tsx`].
8. Progress/statistics: streaks, accuracy trend, mastery distribution, difficult cards, upcoming workload, revision calendar, all from real study history [F `src/lib/analytics/stats.ts`, `src/pages/Statistics.tsx`].
9. Backups: deck/all/complete JSON, CSV, TXT; restore validated first, merge or replace; safety snapshots before destructive actions [F `src/lib/backup/*`].
10. Optional Google sign-in: offline-first sync of decks, cards, FSRS progress, history, settings; per-account local databases; first-sign-in import of local cards with duplicate detection [D README/CHANGELOG; F `src/cloud/*`, `src/sync/*`].
11. Sharing: Private / Anyone with the link / Public; viewers study or save a copy with independent progress; shared decks are snapshots without study progress; revocable, link stays the same [D README; F `src/lib/sharing/`, `src/cloud/sharingService.ts`].
12. Explore: public library with search, subject/tag filters, featured, preview; reports auto-hide a deck after 3 reports pending moderator review [D README/CHANGELOG].
13. Offline installable PWA (vite-plugin-pwa/Workbox); phones 320px to desktop 1920px, 44px touch targets, safe-area support, reduced motion, light/dark/system and seven accent colours [D README].
14. Security: Markdown through DOMPurify, strict CSP injected in production, schema-checked imports, Firestore rules with emulator tests (`npm run test:rules`) [F `firestore.rules`, `rules-tests/`].

**Tech**: React (README says 18), TypeScript strict, Vite, Tailwind, Framer Motion, Dexie (IndexedDB), Firebase Auth/Firestore (lazy-loaded; not even downloaded when signed out [D]), ts-fsrs, Recharts, Mammoth.js, PDF.js, Papa Parse, marked, DOMPurify, KaTeX, docx [D README].
**Visual identity**: warm paper bg `rgb(250 248 241)` = `#FAF8F1`, ink `#212023`, accent brand blue `rgb(51 57 169)` = `#3339A9`, PWA theme `#ec6741` (DevFoundy orange family), PWA background `#0b0b10`; font Inter [F `src/index.css`, `tailwind.config.js`, `vite.config.ts`].
**DO-NOT-CLAIM**: optional AI card generation, classrooms, audio cards, image occlusion (listed as "room left" in README architecture note, not built); OCR for scanned PDFs (explicitly not supported); legacy `.doc`; "share with a specific person" (not supported; link/public only); automated content moderation (report-based only); cloud Storage for images (Storage is off in production per README, so do not claim cloud image sync as live); any user or deck counts.

**Story angles (Flashcards)**
1. Why spaced repetition works: FSRS predicts when you will forget; the same card shows four different "next intervals" on its buttons.
2. A parser that never gives up: 100 cards, 7 mistakes, 93 imported and 7 explained with line numbers.
3. The orphan-answer rule: how a state machine avoids pairing an answer with the wrong question.
4. Fair multiple-choice distractors: de-dupe by normalised text, prefer similar-length answers.
5. Two phones, one deck: newer edit wins, deletes are versions, losing local edits go to a `conflicts` table instead of vanishing [F `src/sync/merge.ts` header].
6. Privacy architecture: signed out = Firebase SDK isn't downloaded at all [D README].
7. Sharing without leaking: shared decks are snapshots; progress and private decks never included; email never shown.
8. Typo tolerance in written answers: similarity score 0..1, `close` vs `different`, and always a human override because text comparison cannot judge meaning.

## 6. Source index (for scriptwriters)
- Brand: `/Users/epikkenta/DevFoundy-jan-mar/Devfoundy-content-formula/docs/BRAND_GUIDELINES.md` (its "54 courses" is stale).
- Repos read: `research/devfoundy` (adb1d6d, 2026-12-20), `research/stagewrite-ai` (e2381ea, 2026-12-12), `research/Foundy-Canvas` (94138c3, 2026-12-12), `research/Foundy-Flashcards` (2c54d82, 2026-12-21); Academy `origin/main` bec13a9 (2026-12-20) via `/Users/epikkenta/Claude code/academy`.
- Live checks (HTTP 200, 2026-12-21): devfoundy workers.dev, devfoundyacadamy.is-cool.dev, stagewrite.is-local.org, foundycanvas.is-a-fullstack.dev (/ and /app/), foundyflashcards.is-local.org.
- Not covered here (other fact sheets): FoundyChess, FoundyOS, FoundyDesk, FoundyTask, FoundyCuts, FoundyFlow.
