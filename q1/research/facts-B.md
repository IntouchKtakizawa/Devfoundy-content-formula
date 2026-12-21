# Facts B: FoundyChess, FoundyOS, FoundyDesk

Verified 2026-12-21 against shallow clones of GitHub main in /Users/epikkenta/DevFoundy-jan-mar/research/. Paths are relative to each repo root. Every claim below was read in source/docs. "README says" = docs only, not independently proven in code.

Cross-cutting rules for scriptwriters:
- Owner/credit line (FoundyChess README): "By DevFoundy. Developed by Intouch Kenta Takizawa." GitHub owner is IntouchKtakizawa (repos IntouchKtakizawa/FoundyChess, /FoundyOS, /FoundyDesk; all public).
- None of the three has accounts-required, a backend, ads, analytics or any pricing in the repos. Do not mention pricing, user counts, ratings, awards, partnerships. None exist in the sources.
- All three are static web apps, local-first (data in the browser).

---------------------------------------------------------------------
## 1. FoundyChess  (exact name: "FoundyChess", one word, capital C)
---------------------------------------------------------------------
Tagline (README.md, index title): "Analyze your games, see where they were decided, and practice exactly that." Page title live: "FoundyChess: analyze, learn, improve".

**What it is.** A chess analysis, puzzle and training site that runs entirely in the browser. No account needed (guest mode), data stays on the device in IndexedDB; optional Google sign-in + Firebase sync exists in code but is OFF unless the owner configures Firebase (README.md "Accounts (optional)"; docs/ARCHITECTURE.md). Engine is Stockfish 19 (lite, single-threaded WebAssembly) via the npm `stockfish` package. Play is casual only: README says "there is no online play and no rating".

**Version/state:** package.json 0.1.0 (private), CHANGELOG "Unreleased" + "0.1.0 (unreleased)". GitHub main HEAD 217f923 (Dec 21 2026). Local checkout /Users/epikkenta/Claude code/FoundyChess is on main at the SAME 217f923, clean. Local /Users/epikkenta/Claude code/FoundyChess-analysis is on feat/analysis-overhaul 74a24cf, which is already an ancestor of local main (merged); nothing extra there.

### Live URL
- https://intouchktakizawa.github.io/FoundyChess/ returns 301 to http://foundychess.is-local.org/ which returns HTTP 200 with title "FoundyChess: analyze, learn, improve" (curl-confirmed). GitHub Pages API: custom domain cname foundychess.is-local.org. Note it is served over plain http by that redirect. Say "live in the browser", do not quote a URL on screen without checking again.
- Stockfish GPL: CONFIRMED. LICENSE is GPL v3 text; package.json `"license": "GPL-3.0-or-later"`; README "License: GPL-3.0-or-later, because the Stockfish engine that ships with the app uses the GPL"; THIRD_PARTY_NOTICES.md line 5 lists Stockfish.js 19.0.2 (GPL-3.0) "shipped unmodified with its license in engine/"; scripts/copy-engine.mjs copies stockfish-19-lite-single.js/.wasm + COPYING.txt + NOTICE.txt into public/engine (not committed).

### VERIFIED features (file proof)
1. Live Stockfish 19 analysis with multiple lines (MultiPV), variations, position editor, FEN/PGN: README.md; src/features/engine/service.ts; src/features/chess/pgn.ts, tree.ts (immutable variation tree); src/components/board/PositionEditor.tsx.
2. Game review: every move classified, accuracy 0-100, documented method: docs/ANALYSIS.md; src/features/analysis/judge.ts, method.ts, config.ts, review.ts.
3. Move classes: Book, Brilliant, Great, Best, Excellent, Good, Inaccuracy, Mistake, Blunder, plus Missed Opportunity and forced-mate rules: docs/ANALYSIS.md section 4; method.ts. Review depths Quick 10 / Standard 13 / Deep 16, MultiPV 2 (ANALYSIS.md section 1).
4. Expected-score loss model: `expected = 1 / (1 + exp(-0.0035 x centipawns))`; one pawn = 0.59, three pawns = 0.74 (ANALYSIS.md section 2). Loss thresholds: Best <=0.005, Excellent <=0.02, Good <=0.05, Inaccuracy <=0.10, Mistake <=0.20, Blunder >0.20 (ANALYSIS.md section 4; config.ts).
5. Per-move accuracy `100 x exp(-4 x loss)`; game accuracy is a weighted mean, balanced positions weigh more (ANALYSIS.md section 5).
6. Steady live evaluation bar: shows White's share, keeps last reliable eval dimmed until depth 10, updates at most every 1.5 s, late engine answers checked against the position they were asked for (ANALYSIS.md section 6; src/features/analysis/session.ts).
7. Rule-based commentary after each move, grounded only in engine output and legal-move checks; "uses no language model, no server and no paid service": docs/COACH.md; src/features/analysis/commentary.ts, boardFacts.ts; src/features/coach/engineCoach.ts, grounding.ts.
8. Play: two players on one device or computer at SEVEN levels (First steps, Casual, Improver, Club, Strong club, Expert, Full strength), with clocks; levels use Stockfish Skill Level + depth limits and "deliberately carry no Elo claim": src/features/engine/strength.ts; README.md.
9. Puzzles: 9,441 puzzles (computed from public/data/puzzles/index.json band counts), 10 themes (Forks, Pins, Skewers, Checkmate, Discovered attacks, Deflection, Sacrifices, Endgames, Hanging pieces, Defensive tactics), 13 rating bands 400-2800, daily puzzle, hints, Skip button; data source Lichess puzzle database (CC0): src/features/puzzles/data.ts; public/data/puzzles/index.json. "Puzzle level is a practice number, not a rating" (README).
10. Openings: 3,865 named lines (public/data/openings.json `entries` length 3865, 7,983 positions), explorer with Lichess master/player stats or own games, repertoire with spaced practice: src/features/openings/{book,explorer,repertoire}.ts; docs/ARCHITECTURE.md.
11. Training: 21 endgame lessons in groups mates/pawns/rooks/queens/defence (e.g. Lucena, Philidor, Wrong bishop, Reti's idea), calculation, opening drills, own-mistakes trainer: src/features/training/endgames.ts (21 entries), calculation.ts, mistakes.ts. Lessons checked against the Lichess tablebase by `npm run check:endgames` (package.json; scripts/check-endgames.mjs; src/features/training/tablebase.ts).
12. Import from Lichess (OAuth PKCE, no permissions asked), Chess.com public API, PGN, FEN: src/features/imports/{lichess,lichessAuth,chesscom}.ts; docs/ARCHITECTURE.md "Outside services".
13. Statistics/Reports with tabs (Overview, Blunders, Tactics, Conversion, Time management, Openings); metrics without data show "unavailable": CHANGELOG.md UI overhaul; src/features/stats/*.ts; src/pages/StatisticsPage.tsx.
14. Local-first storage in IndexedDB (stores: games, reviews, attempts, repertoire, sessions, meta), one DB per profile; backup files: docs/ARCHITECTURE.md "Data"; src/services/.
15. Own piece set "Foundry": original SVG castings on a plinth: src/components/board/pieces.tsx (comment "Original DevFoundy artwork: flat castings standing on a plinth"); default board theme "Ember" (parchment and burnt orange): docs/DESIGN.md.

### DO-NOT-CLAIM-AS-LIVE (exists in code/docs but disabled, optional or not shipped)
- Cloud accounts and sync: code exists (src/services/sync.ts, firestore.rules, tests/rules) but needs the owner to create a Firebase project and set four VITE_FIREBASE_ vars. Memory note says no Firebase project yet. Say "optional, off by default" or omit. Do NOT say "sign in with Google to sync" as a live feature.
- LLM coach: optional via VITE_COACH_ENDPOINT to the user's own server; "nothing is connected by default" (docs/COACH.md). Not live. Do not say "AI coach".
- Online play, ratings, multiplayer, Elo for the bots: explicitly absent (README, strength.ts).
- Offline/PWA: ARCHITECTURE.md says "There is no service worker", first load needs a connection. Do not claim offline.
- Average centipawn loss display: removed (CHANGELOG), do not claim.
- Chess.com import: public API only; per memory Chess.com blocks headless browsers (test-only), not a product limit. Skip.
- Version is 0.1.0 and "unreleased" in the CHANGELOG; avoid "v1" / "launch" wording.

### Tech stack
React 19, TypeScript 7, Vite 8, Tailwind CSS 4, react-router 8, chess.js 1.4 (legality), react-chessboard 5 (drawing/drag), Stockfish.js 19.0.2 lite single-thread WASM, idb (IndexedDB), recharts, lucide-react, Firebase 13 (optional), Vitest 5, Playwright + axe-core, oxlint. Node >= 22. Source: package.json.

### Visual identity ("Forge", docs/DESIGN.md, src/styles/index.css)
- Dark tokens: bg #141414, sidebar #101010, surface #1e1e1e, raised #292929, well #101010. Accent orange #ff8c32, highlight #ffad59, accent-deep (hard bottom edge on buttons) #c85b12. Positive #45bf89, negative #e66b70. Light theme exists; orange text on light = #a84300.
- Section accent hues: play orange, analysis blue, training green, puzzles gold, openings tan, reports violet.
- Fonts: Archivo Variable (titles "display" at 118% width, weight 680; big numbers `stat-num` width 125%, 800, tabular); JetBrains Mono only for notation/FEN/engine output.
- Look: tactile buttons (lit top edge, hard dark bottom edge, sink 3 px when pressed), ember-lit hero panels with lattice, recessed wells, shimmer skeletons. Motion 120-340 ms, transform/opacity only, off under reduced motion. Radii 10/12/16/20.
- Board theme Ember: parchment + burnt orange squares.

### Story / engineering angles (all present in code)
1. "Why centipawns lie": FoundyChess converts eval to a 0-1 expected score with a sigmoid, so losing a pawn matters in equal positions and barely when a queen up (ANALYSIS.md s2-3). Show formula animating over a curve.
2. "What makes a move Brilliant": five tests (engine's choice, >=2 pawns of material offered, hard to find, still >=0.50, needed because 2nd best <0.90). Sacrifice alone is never brilliant (ANALYSIS.md s4).
3. "Same game, same score, any laptop": fixed depth not fixed time + cleared hash so results are identical on fast and slow devices (ANALYSIS.md s1).
4. Accuracy formula: 100 x exp(-4 x loss); loss 0.05 -> 82, 0.10 -> 67, 0.25 -> 37; weighted toward balanced positions (ANALYSIS.md s5).
5. Bots that are weaker on purpose: Stockfish Skill Level 0-16 + depth cap 1-12 for levels 1-6, full strength at depth 18 (strength.ts). Honest note: no Elo claim.
6. A chess engine inside a web page: one Stockfish WASM worker for the whole app, newest request wins, stale searches stopped, worker released after 90 s idle, single-thread because GitHub Pages cannot send SharedArrayBuffer headers (docs/ARCHITECTURE.md "Engine").
7. Late-answer protection: every engine result is checked against the position it was requested for, so a slow reply can fill the cache but never show on the wrong board (ANALYSIS.md s6).
8. Rule-based "coach" with a grounding check: replies naming a move the engine did not supply are dropped (COACH.md; grounding.ts). "A coach that cannot hallucinate a move."
9. Tablebase-checked lessons: endgame lessons verified against Lichess 7-piece tablebase by a script (package.json check:endgames; tablebase.ts).
10. Identity: original SVG "Foundry" piece castings, built so the board is the hero (DESIGN.md principle 1).

Local-only vs main: no differences (see Version/state).

---------------------------------------------------------------------
## 2. FoundyOS  (exact name: "FoundyOS"; release name: "FoundyOS 2.0 'Glasswave'")
---------------------------------------------------------------------
**What it is.** A local-first browser desktop environment: glass-style desktop shell, dock, Command Center, a real working window manager, a virtual filesystem (FoundyFS) with Trash and backups, eight apps, installable PWA. "FoundyOS is a browser app, not an operating system" (README.md "What is real and what is not"). No accounts, backend, paid APIs, analytics or external requests at runtime (docs/privacy.md).

**Version/state:** package.json 2.0.0; CHANGELOG dates 1.0.0 = 2026-12-20, 2.0.0 = 2026-12-21. GitHub main HEAD 77ccd47 ("ci: build and deploy to GitHub Pages"). Local /Users/epikkenta/Claude code/FoundyOS is on main at a91219f ("FoundyOS 2.0 Glasswave major overhaul"), clean, one commit BEHIND GitHub (lacks the Pages deploy workflow commit). No unmerged branch content. Note HANDOFF.md still says 2.0 is "uncommitted working-tree changes on top of 6bb279d"; that is stale, 2.0 is committed.

### Live URL
- https://intouchktakizawa.github.io/FoundyOS/ -> 301 -> http://foundyos.is-local.org/ -> HTTP 200, title "FoundyOS" (curl-confirmed). Pages API cname foundyos.is-local.org.

### VERIFIED features (file proof)
1. Window manager: drag, eight-edge resize, minimise, maximise/restore, focus/z-order, geometry clamped to work area: src/store/useOS.ts (moveWindow, resizeWindow, focusWindow, minimizeWindow, toggleMaximize, syncWorkArea); src/components/WindowFrame.tsx, WindowLayer.tsx. One window per app (`id === appId`, docs/architecture.md).
2. Window snapping: drag within 16 px of left/right edge shows preview then snaps to half; drag to top maximises; too-narrow areas fill instead of splitting; restoreRect survives repeated snaps: WindowFrame.tsx (`SNAP_EDGE = 16`); useOS.ts `snapWindow`; docs/architecture.md.
3. Keyboard window management: Ctrl/Cmd+Alt+arrows snap/maximise/restore, Ctrl/Cmd+Alt+Tab cycles windows skipping minimised: README.md; src/App.tsx; docs/keyboard-shortcuts.md.
4. Opt-in session restore (off by default) re-opens windows with position/size/snapped state clamped to work area: README; useOS.ts persist snapshot `session`.
5. FoundyFS virtual filesystem: folders/files, Trash with restore (auto-rename on collision) and permanent delete, copy/move/duplicate with cycle protection (`isDescendant`), search, favorites, byte accounting: src/lib/vfs.ts (line ~345, 489, 527); docs/filesystem.md; tests/vfs.test.ts, trash.test.ts.
6. Eight apps: Files, Terminal, Text Editor, Calculator, System Monitor, Settings, Snake, Tasks: src/apps/*.tsx; src/config/apps.ts. (Files app is branded "Foundy Explorer" in CHANGELOG/HANDOFF; dock label is "Files".)
7. Terminal "foundysh": up to 6 tabs, commands incl. help, ls, cd, pwd, mkdir, touch, echo >/>>, cat, cp, mv, rm, rmdir, grep, find, head, tail, wc, tree, history, sysinfo, whoami, date, neofetch, theme: src/lib/terminal.ts (846 lines); tests/terminal*.test.ts.
8. Calculator uses a hand-written tokenizer + recursive-descent parser (parseExpression/parseTerm/parseUnary/parsePower), supports + - x / ^ % and parentheses, friendly errors; no eval: src/lib/calculator.ts.
9. System Monitor shows REAL metrics only (open windows with close/restart, FoundyFS stats, session uptime, browser-reported viewport, online state, CPU cores, device memory, storage estimate, navigation timing, in-app error log); the simulated charts of 1.0 were removed: CHANGELOG 2.0.0; src/apps/SystemMonitor.tsx; src/lib/errorLog.ts.
10. Command Center (Start menu, Ctrl/Cmd+K): searches apps, files, settings pages and actions (toggle theme, next wallpaper, DND, minimise all): src/components/StartMenu.tsx; HANDOFF.md.
11. Themes/personalisation: dark/light/system; accent presets violet, blue, teal, rose, amber (src/types.ts AccentId) plus custom #rrggbb accent (src/lib/color.ts); four animated wallpapers Aurora, Sunset, Ocean, Forest (src/styles/shell.css, defaultData.ts) plus custom upload (<=1.1 MB data URL); accessibility toggles (reduce motion, high contrast, larger text, reduce transparency), 90-125% scaling.
12. PWA: manifest, SVG/PNG/maskable icons, hand-written service worker (cache `foundyos-v2.0.0`, network-first navigations, cache-first assets, update banner with "Reload to update"): public/manifest.webmanifest, public/sw.js, src/lib/pwa.ts. Registered in production builds only.
13. Versioned JSON backup export/import with preview + confirmation, 2 MB limit, full re-validation: src/lib/backup.ts; tests/backup.test.ts.
14. Notifications with unread badge and real Do Not Disturb; real online/offline indicator: README; src/components/NotificationCenter.tsx, TopBar.tsx.
15. Tests: HANDOFF.md reports 262 unit tests (10 files) and 60 Playwright E2E tests passing at 2.0 time (self-reported; the E2E count is not re-run here). 1.0 baseline reported 197 unit + 46 E2E (CHANGELOG).

### DO-NOT-CLAIM-AS-LIVE (docs/roadmap.md, HANDOFF.md "Not implemented")
Foundy Notes, Foundy Code, Foundy Paint/Photos/Media, Foundy Calendar, Foundy Browser, Foundy App Center, desktop widgets, draggable/persisted desktop icons, virtual desktops, lock screen, boot animation, onboarding, quick-settings panel, local user profiles, accounts/sync, IndexedDB storage (still localStorage key `foundyos.state.v1`), lazy-loaded apps / code splitting (single ~443 kB JS chunk), multi-select and drag-drop upload in Files. Also: it cannot touch the host's real files, processes or hardware, and must never be described as a real operating system. No terminal command runs real shell commands; foundysh only operates on FoundyFS.
Do not present the Terminal's list as a full Unix shell; do not claim apps beyond the eight.

### Tech stack
React 19, TypeScript 5.9 strict, Vite 8, Zustand 5 (single store src/store/useOS.ts, 806 lines), lucide-react, plain CSS with design tokens, Vitest + jsdom, Playwright, ESLint 9 flat config. Only runtime deps: React, Zustand, lucide-react. Build `base: './'` for GitHub Pages. Source: package.json, vite.config.ts, README.

### Visual identity (src/styles/base.css, src/config/apps.ts)
- Dark theme: default accent violet #8b5cf6 (hover #7c3aed), text #f3f5ff, surface-solid #171b35, mono-bg #070b17, page bg #050713. Brand gradient `linear-gradient(135deg, #8b5cf6 0%, #4f7cf7 52%, #22d3ee 100%)`. Status colours: danger #f87171, success #34d399, warning #fbbf24, info #38bdf8. Light theme text #0f172a.
- Glass surfaces, per-app gradient tiles (Files amber-orange `#ffd36e -> #f59e0b -> #ea7a0c`; Terminal charcoal; Text Editor sky-to-indigo), glow shadows.
- Font stack: Inter / SF Pro first, then system fonts; JetBrains Mono / SF Mono for mono. No font files are bundled (privacy.md: "no font download"), so actual rendering depends on the device.
- Brand string in UI: "FoundyOS . Glasswave 2.0"; BrandMark component src/components/BrandMark.tsx.

### Story / engineering angles
1. How a web "OS" manages windows: a window is a plain object {x, y, width, height, z, minimized, maximized, snapped, restoreRect}; focus = bump `nextZ`; geometry clamped to the work area (useOS.ts; docs/architecture.md).
2. Window snapping logic: 16 px edge zone, preview portal, half-width only when the area is at least 2x the window's min width, otherwise fill; saved restoreRect lets repeated snaps un-snap to the original size (architecture.md; WindowFrame.tsx).
3. A filesystem in localStorage: nodes with parent ids; moving a folder into its own descendant is blocked by `isDescendant`; Trash is a state not a delete, with auto-rename on restore collision (vfs.ts; filesystem.md).
4. Corrupt-data resilience: each persisted slice is validated separately, so a damaged slice falls back to default without losing the others; storage failure shows a banner instead of failing silently (docs/architecture.md "Persistence").
5. Calculator without eval: tokenizer + recursive-descent parser, operator precedence encoded as function call depth (calculator.ts). Great whiteboard animation.
6. "Truthful monitor": 1.0 had fake CPU charts, 2.0 deleted them and shows only what the browser reports (CHANGELOG). Honesty as a product principle.
7. Offline service worker in ~one file: precache shell, network-first navigation, cache-first assets, SKIP_WAITING update flow (public/sw.js, pwa.ts).
8. Privacy by construction: zero network requests, zero fonts/scripts from outside, backups are local Blob downloads (docs/privacy.md).
9. Accent system: one hex in, derived CSS variables out (`accentFromHex`, color.ts).

---------------------------------------------------------------------
## 3. FoundyDesk  (exact name: "FoundyDesk", one word)
---------------------------------------------------------------------
Tagline (README.md): "Your workspace, your way."

**What it is.** A fully customizable browser workspace, dashboard and application launcher: a start page where you place buttons and widgets on a 12-column free-placement grid, with pages, templates, wallpapers and a command palette, all saved locally in IndexedDB. No account, no backend, no telemetry (README "Highlights"; ARCHITECTURE.md "no backend and no router"). It is part of the DevFoundy ecosystem (README "About DevFoundy").

**Version/state:** package.json 1.0.0; CHANGELOG "1.0.0 2026-12-21" plus an "Unreleased" UI/UX redesign section (already on GitHub main HEAD d0e4535, Dec 21 2026). No local FoundyDesk checkout was provided in the task list; not compared.

### Live URL: NOT LIVE
- Repo is public (IntouchKtakizawa/FoundyDesk) but GitHub Pages is not enabled (gh api .../pages -> 404; https://intouchktakizawa.github.io/FoundyDesk/ -> 404; foundydesk.is-local.org is an unregistered domain). README itself says Pages needs a one-time admin step. So: DO NOT say "try it now at a URL". Say "open source, runs in your browser" at most, and treat it as repo-only until a URL is confirmed.

### VERIFIED features (file proof)
1. Free-placement 12-column grid canvas (row height 64, gap 12) with drag-move, handle resize, arrow-key nudge, snap to cells: src/lib/constants.ts (GRID_COLUMNS=12, GRID_ROW_HEIGHT=64, GRID_GAP=12); src/lib/grid.ts; src/components/canvas/Canvas.tsx.
2. Drag-and-drop with @dnd-kit including keyboard pickup (Space, arrows, Space/Enter to drop, Esc to cancel): package.json @dnd-kit/core, modifiers, sortable, utilities; README "Canvas gestures"; ARCHITECTURE.md section 2.
3. Custom buttons with a four-tab editor (General, Appearance, Action, Advanced), live preview, Save/Cancel on a draft: CHANGELOG 1.0.0; src/components/editor/ButtonEditor.tsx.
4. Six typed button actions only (open-url, open-page, launch-app, copy-text, start-timer, open-panel); no script field: src/lib/actions.ts (ACTION_DEFINITIONS). URL policy accepts only http/https and rejects javascript:, data: etc.: src/lib/url.ts (sanitizeUrl); README "Security".
5. Eleven widgets: Clock, Date, Search, Notes, Quick Links, To-Do, Timer, Bookmarks, Calendar, Focus, Task Summary: src/widgets/catalog.ts; src/components/widgets/*Widget.tsx.
6. Pages and seven templates: Home, Minimal, Student, Developer, Creator, Entertainment, Blank: src/lib/templates.ts.
7. Undo/redo history up to 60 steps; autosave debounced 450 ms; Ctrl/Cmd+S flushes: src/lib/constants.ts (MAX_HISTORY=60, AUTOSAVE_DELAY_MS=450); src/state/workspaceReducer.ts, WorkspaceContext.tsx.
8. Command palette Ctrl/Cmd+K searching pages, buttons, widget links, apps and commands: src/components/shell/CommandPalette.tsx; README shortcuts table.
9. Wallpapers: nine presets in code (Ember Dusk, Midnight Aurora, Deep Ocean, Velvet Sky, Solar Flare, Northern Lights, Graphite, Paper, Warm Sand), plus solid/custom gradients and image upload with blur/dim: src/lib/wallpapers.ts. (README says "eight built-in gradient presets"; code lists nine entries, two being neutral Graphite/Paper. Prefer "a set of wallpaper presets".)
10. DevFoundy Apps launcher registry: FoundyTask, FoundyFocus, FoundyFlow, FoundyCanvas, DevFoundy Academy, StageWrite Studio, FoundyOS; NO URLs hard-coded, user pastes their own (or build-time VITE_*_URL): src/lib/apps.ts; .env.example; README. Not in the registry: FoundyChess, Foundy Flashcards, FoundyCuts.
11. Backup/restore as one JSON file with validation; uploads limited (images 8 MB wallpapers, 1.5 MB icons; PNG/JPEG/WebP/GIF only; SVG refused): README "Backup" and "Security"; src/lib/validation.ts; src/state/AssetContext.tsx.
12. Persistence in IndexedDB via idb; whole dashboard is one JSON-serialisable `WorkspaceDoc`: ARCHITECTURE.md section 1/4; src/db/database.ts; src/types/workspace.ts.
13. Phones: below 560 px page reflows as reading-order stack; edit mode keeps the grid: CHANGELOG Unreleased.
14. Tests: ~109 unit/integration test cases counted in src (grep, approximate) plus Playwright smoke e2e/smoke.spec.ts. Do not quote a number on screen.

### DO-NOT-CLAIM-AS-LIVE
- Any hosted URL (see above). Any cloud sync, accounts, multi-device (data is per-browser; only manual backup export/import).
- Real integrations: widgets use local data only ("nothing pretends to be connected to a service"); Search widget opens a provider's results page (Google, DuckDuckGo, Bing, Brave, YouTube, Wikipedia), it does not embed results.
- Pre-wired DevFoundy app links: none; each app must be configured by the user.
- Favicon lookup sends a request to DuckDuckGo's icon service (the only third-party request, optional): do not say "zero network requests" for FoundyDesk (README says the production build makes no requests of its own).

### Tech stack
React 19, TypeScript 5.7 strict, Vite 6, Tailwind CSS v4 (@tailwindcss/vite), @dnd-kit, idb (IndexedDB), lucide-react, Vitest 2 + Testing Library + fake-indexeddb, Playwright. No router, no state library. Fonts Manrope Variable + JetBrains Mono, bundled locally via fontsource. Source: package.json, ARCHITECTURE.md section 2.

### Visual identity (src/index.css, ARCHITECTURE.md)
- Accent orange #ff7a00, on-accent text #1a0d00. Dark: card #141417, card-hover #1a1a1e, ink #ededf0. Light: card #ffffff, ink #1b1a1d. Semantic tokens --card, --raised, --overlay, --ink/--ink-2/--muted, four-step radius scale, two elevations; blur only on overlays.
- Fonts: Manrope Variable (sans), JetBrains Mono (mono). Default look after redesign: neutral graphite wallpaper, 48 px top bar, collapsible icon rail sidebar, tile-style buttons with faint tint and coloured icon chip, orange limited to focus/selection/primary action. Description in README: "dark, glassy, orange-accented".
- Logotype: flat 2x2 grid glyph in the accent colour (src/components/shell/BrandMark.tsx).

### Story / engineering angles
1. A whole dashboard as one JSON document: every page, button, widget and setting is a plain object; undo/redo is a history of document snapshots (max 60) (ARCHITECTURE.md s1; workspaceReducer.ts).
2. Why there is no "run my script" button: six typed actions only, so a tampered backup cannot add new behaviour; imports re-validated on every load (README Security; src/lib/actions.ts, validation.ts).
3. URL sanitising: bare `github.com/x` becomes https://, `javascript:` and `data:` are rejected, links open with noopener,noreferrer (url.ts; README).
4. Grid maths: 12 columns, 64 px rows, tile positions stored in cells, converted to pixels per viewport (grid.ts; constants.ts).
5. Dropping a tile on another brings the one underneath (and its group) along instead of refusing the drop (CHANGELOG 1.0.0).
6. Debounced autosave at 450 ms with a visible save-status indicator and flush on Ctrl/Cmd+S (constants.ts; WorkspaceContext.tsx).
7. Accessible drag-and-drop: keyboard pickup with Space, arrows, drop, cancel (README gestures; dnd-kit keyboard sensor).
8. Designing a calm UI: the Unreleased redesign removed saturated gradients and blur from cards, kept orange for focus and primary actions only (CHANGELOG Unreleased).

---------------------------------------------------------------------
## Quick naming/consistency cheat sheet
- "FoundyChess", "FoundyOS" (not "Foundy OS"), "FoundyDesk", "FoundyFS" (the filesystem inside FoundyOS), "foundysh" (its shell), "Glasswave" (FoundyOS 2.0 codename), "Forge" (FoundyChess design system), "Foundry" (FoundyChess piece set), "Ember" (FoundyChess default board theme).
- Developer credit seen in repo: "Developed by Intouch Kenta Takizawa" (FoundyChess README). Only use if the series wants it.
- Safe superlatives: none are supported by sources. Avoid "fastest", "best", "most", user counts.
- Safe numbers: FoundyChess 9,441 puzzles / 3,865 openings / 21 endgame lessons / 7 bot levels / 10 puzzle themes / Stockfish 19; FoundyOS 8 apps / 4 animated wallpapers / 5 accent presets / 6 terminal tabs / 16 px snap zone; FoundyDesk 11 widgets / 7 templates / 6 action types / 12-column grid / 60 undo steps / 450 ms autosave.
