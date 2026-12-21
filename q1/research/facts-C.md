# Facts C — FoundyTask, FoundyCuts, FoundyFlow (verified 2026-12-21)

Method: read shallow clones of GitHub `main` in /Users/epikkenta/DevFoundy-jan-mar/research/{FoundyTask,FoundyCuts,FoundyFlow}; compared local checkouts in /Users/epikkenta/Claude code/; probed live URLs with curl and `gh`. Every feature below cites the file that proves it. Paths are relative to each repo root. Nothing here is invented; unverifiable items are listed under DO-NOT-CLAIM.

GLOBAL RULES FOR SCRIPTWRITERS
- All three: no user counts, downloads, awards, reviews, pricing, partnerships or "launch" claims exist in the repos. Do not state any.
- All three are local-first browser apps (static sites, data in browser IndexedDB). Say "on your device", never "secure cloud" or "bank-grade".
- GitHub org/user is `IntouchKtakizawa` (public repos). Say "by DevFoundy" in narration; do not read the GitHub username aloud.
- Live URL status (probed today): FoundyFlow LIVE; FoundyTask NOT live; FoundyCuts NOT live (see each section).

======================================================================
## 1. FOUNDYTASK
======================================================================
Repo: github.com/IntouchKtakizawa/FoundyTask · main HEAD fe115e6 · package.json v1.0.0 · CHANGELOG `[1.0.0] — 2026-12-21` ("First complete release").
Exact name/casing: **FoundyTask** (one word, capital F and T). Page title: "FoundyTask — DevFoundy" (index.html). Tagline in package.json/README: "a local-first, intelligent task manager by DevFoundy" / "A calm, local-first task manager by DevFoundy."

### What it is
A calm, local-first task manager. You type tasks the way you say them ("Practice guitar every Friday", "Work on FoundyOS at 7 PM") and an on-device deterministic parser turns them into dated, repeating, organised work. Everything saves to the browser's IndexedDB first; a Google account for cloud sync is optional and the app is guest-only by default. (README.md, src/lib/nlp.ts)

### Verified features (file proof)
1. Natural-language quick add, fully on device: dates (today, tomorrow, tonight, next Monday, in 3 days, Dec 25), times (at 7 PM, 19:30, noon, midnight), repeats, `#Project`, `@tag`; live preview before Enter. No AI, no API key, no network. — src/lib/nlp.ts, src/lib/nlp.test.ts (15 tests), ARCHITECTURE.md "Natural-language quick add", src/components/QuickAdd.tsx, src/components/modals/QuickAddModal.tsx
2. Recurring tasks: daily, weekdays (Mon–Fri), weekly, monthly, yearly; "every 2 weeks on Friday"; "every Monday and Wednesday". Completing creates exactly ONE next occurrence (linked via `nextOccurrenceId`, shared `seriesId`); reopen/re-complete never duplicates. — src/lib/date.ts, src/lib/tasks.ts, src/constants.ts (RECURRENCE_FREQUENCIES), ARCHITECTURE.md "Recurrence"
3. Views: Today, Upcoming, Inbox, Projects, project detail, Board (To do / In progress / Completed), Calendar (month + week), Completed, Statistics, global Search. — src/components/views/{BoardView,CalendarView,CompletedView,GlobalSearchView,InboxView,ProjectDetailView,ProjectsView,StatsView}.tsx
4. Honest statistics: completed today, 7/30 days, completion rate, streaks, focus minutes — computed only from real completions/focus sessions; "zero is shown as zero", nothing seeded or estimated. — src/components/views/StatsView.tsx, src/lib/selectors.ts, CHANGELOG.md
5. Focus timer 15/25/45/60 min; minimise to a top-bar pill; countdown survives reload (stored as `endsAtMs`, mirrored to `localStorage['foundytask:focus']`). Finish records planned minutes; ending early records actual elapsed (sessions under 1 minute discarded); cancel records nothing. — src/components/modals/FocusModal.tsx, src/hooks/useCountdown.ts, ARCHITECTURE.md "Focus timer"
6. Undo: last 30 actions, via button, toast action, or Cmd/Ctrl+Z; rapid edits to the same field coalesce into one step within a 5-second window. — src/state/AppContext.tsx (`coalesceKey`), ARCHITECTURE.md "State and persistence"
7. Atomic persistence: one IndexedDB read-write transaction replaces all four stores (tasks, projects, templates, meta), so a crash cannot leave tasks and projects out of step. On boot, malformed records are dropped and tasks whose project vanished move to Inbox. If storage fails, app keeps working in memory with an "Export backup" banner. — src/db/database.ts, src/db/database.test.ts, ARCHITECTURE.md
8. JSON export/import with validation first, then choice of merge or replace; a bad file is rejected before anything changes. — src/lib/validation.ts (+ test), src/components/modals/SettingsModal.tsx
9. Optional cloud sync: bring-your-own Firebase project, Google sign-in, MANUAL "Sync now", last-write-wins per record by `updatedAt`, tombstones for deletions, one doc `users/{uid}/workspaces/main`. Firebase SDK loaded via dynamic `import()` only on sign-in/sync; guests never download it. Turns on only if all six `VITE_FIREBASE_*` vars exist. — src/services/firebase.ts, firestore.rules, firebase.json, ARCHITECTURE.md "Cloud sync", docs/DEPLOYMENT.md
10. Firestore rules: document readable/writable only when `request.auth.uid == userId`. — firestore.rules
11. Projects (icons, 10 colours, favourites), tags, 5 priorities (Urgent/High/Medium/Low/None, P1–P4), notes, subtasks, links, due date + optional time, manual drag-and-drop ordering (@dnd-kit), autosaving detail panel. — src/constants.ts, src/components/TaskDetailPanel.tsx, src/lib/ordering.ts, package.json (@dnd-kit/*)
12. Built-in and personal task templates. — src/lib/templates.ts, src/components/modals/{TemplatesModal,SaveTemplateModal}.tsx
13. Browser notifications: opt-in; while a tab is open the app checks once a minute, each task notifies once. No background worker. — src/services/notifications.ts, README "Notifications"
14. Keyboard shortcuts: N new task, / or Cmd/Ctrl+K search, T Today, Cmd/Ctrl+Z undo, ? shortcuts, Esc close; ignored while typing. Focus-trapped dialogs; keyboard "move" actions for drag-sortable items. — src/components/modals/ShortcutsModal.tsx, src/components/Modal.tsx, README
15. Dark by default, light theme available; layouts for desktop and phone (mobile nav). — src/index.css, src/components/layout/{Sidebar,Topbar,MobileNav}.tsx, docs/screenshots/{today,today-light,mobile-today}.png
16. Test suite: README says 48 Vitest tests; grep of test files finds 15+6+11+6+3+7 = 48 `it(` calls. — src/lib/*.test.ts, src/db/database.test.ts, src/test/app.test.tsx

### Tech stack (package.json)
React 19.3, TypeScript ~5.9, Vite 8, Tailwind CSS 4 (@tailwindcss/vite), idb 8 (IndexedDB), @dnd-kit core/sortable, lucide-react icons, Firebase 13 (optional), Vitest 5 + Testing Library + fake-indexeddb. Hash routing (`#/today`, `#/projects/abc`) via src/hooks/useHashRoute.ts. Build base `/FoundyTask/`. Deploy: GitHub Actions to Pages (.github/workflows/deploy.yml; runs typecheck, lint, test, build).

### Live URL status
Expected URL `https://intouchktakizawa.github.io/FoundyTask/` returns HTTP 404 today. `gh api .../pages` = 404 (Pages not enabled). Last two "Deploy to GitHub Pages" runs on 2026-12-21 FAILED; latest commit message says an admin must enable Pages once. => FoundyTask is NOT publicly live. Say "open source on GitHub" at most; do not say "try it now at a URL".

### DO-NOT-CLAIM-AS-LIVE / not built
- Local branch `feat/ui-overhaul` (commit fe67320 "professional UI/UX overhaul", ~48 files, large src/index.css rewrite) exists ONLY in /Users/epikkenta/Claude code/FoundyTask; no remote branch. Anything visual from it is unreleased. The main-branch look (orange accent, dark, glassy) is the verified one.
- Integrations with FoundyFocus, FoundyDesk, FoundyOS are MOCK in-memory preview adapters only (src/services/integrations/mockAdapters.ts; README: "Nothing is transmitted... no live endpoints exist"). NEVER say FoundyTask syncs with FoundyDesk/FoundyOS. Can say "adapter interfaces designed for them, preview only". Plug-in point: `registerFoundyBridge()` in src/services/integrations/index.ts; contracts in types.ts.
- No service worker / PWA install (ARCHITECTURE "Deliberate trade-offs"). Do not say "installable" or "works offline after install". README: static site, load once per session then works against local data.
- No background sync, no real-time collaboration, no AI. Notifications/focus recording need the tab open.
- Cloud workspace is one Firestore doc (<1 MiB limit, "thousands of tasks").
- No Firebase project is configured in the repo (config via env vars only), so cloud sync is "bring your own Firebase", not a hosted DevFoundy service.

### Visual identity (code)
- Brand orange `#FF7A00` (BRAND_ORANGE in src/constants.ts; `--accent`). Hover `#f06f00` light / `#ff8a1f` dark; accent-ink `#a54800` light / `#ffb066` dark; accent-soft rgba(255,122,0,.12–.14). (src/index.css)
- Dark theme-color `#0E0D0C` (index.html). Favicon: dark rounded square `#171412`, inner orange gradient `#FF9A3D`→`#FF6A00`, dark check-mark `#1B130D` (public/favicon.svg).
- Fonts: `Inter` body, `Inter Tight` display, fallback SF Pro/system stack (src/index.css `--font-sans`, `--font-display`); body 15px. Feature settings cv02/cv03/cv04/cv11.
- Priority colours: Urgent #FF5C5C, High #FF9A3D, Medium #E8C547, Low #64B5F6, None #8E8983. Project palette: #FF7A00 #FF5C5C #E8C547 #5BC98B #3DB8C4 #5B9CFF #9B7BFF #F06BA8 #C7A17A #8E9AAF. (src/constants.ts)
- Look per README: "rounded, glassy interface with an orange accent, smooth motion". Screenshots for reference: docs/screenshots/*.png (11 files; today, board, calendar, quick-add, focus-timer, statistics, task-details, mobile-*).
- Icons: lucide-react + emoji project icons.

### Engineering/story angles (grounded)
1. "A task parser with zero AI": one deterministic file (src/lib/nlp.ts) removes only recognised phrases and leaves your sentence intact; type "Standup every weekday at 09:15" and see the live preview. Hook: no model, no key, no network.
2. "Completing a repeating task must not clone itself": exactly one next occurrence, reuse if it exists, series id + nextOccurrenceId (date.ts/tasks.ts). Idempotency story.
3. "Undo with 30 steps and a 5-second coalescing window": why typing a title is one undo step, not 40 (AppContext.tsx).
4. "Crash-proof saves": replace all four IndexedDB stores in one transaction (database.ts); fallback banner when storage fails.
5. "Stats that refuse to lie": zero shows as zero; completion events recorded per completion so reopening a task does not rewrite history.
6. "Sync without a server we run": manual Sync now, last-write-wins + tombstones, rules `request.auth.uid == userId`, Firebase loaded via dynamic import only when needed (guests ship less code).
7. "A timer that survives reload": store the end timestamp, not a countdown; finish vs end-early vs cancel record different minutes.
8. "Honest integrations": adapters for FoundyFocus/FoundyDesk/FoundyOS deliberately labelled as previews (good "no fake features" values story).

======================================================================
## 2. FOUNDYCUTS
======================================================================
Repo: github.com/IntouchKtakizawa/FoundyCuts · main HEAD c9ea009 "Release FoundyCuts v0.3 public beta" (2026-12-21) · package.json v0.3.0 · LICENSE: GNU GPL v3 (LICENSE file; note FoundyFlow is MIT, FoundyTask has no LICENSE file in repo listing). Repo is SMALL but real: ~1,027 lines of src TypeScript across 14 files, README (60 lines), HANDOFF.md (37 lines), 2 unit-test files, 1 Playwright e2e. No local checkout exists in /Users/epikkenta/Claude code/ (none found at that path).
Exact name: **FoundyCuts**. Page title: "FoundyCuts — Video Editor"; meta description "FoundyCuts — local-first video editor". Official label in README: "v0.3.0 — public beta". It is NOT a production-grade NLE (README says so).

### What it is
A local-first, browser-based video editing workspace by DevFoundy. Import local video/audio/images, arrange them on up to 16 tracks, trim/split/keyframe, and export 720p or 1080p WebM, all in the browser with no media uploads. (README.md)

### Verified features (file proof)
1. Import local video, audio, image; drag onto up to 16 editing tracks — enforced by `if(s.tracks.length>=16)return s;` (src/store.ts:60), src/media.ts, README.
2. Thumbnails and audio waveform previews generated automatically and cached. — src/previews.ts (uses AudioContext), `.waveform` styles in src/styles.css
3. Non-destructive trimming, splitting (S key), moving, snapping, playhead scrubbing, zoom, undo/redo. — src/model.ts (`splitClip`, `snapTime`), src/store.ts, README shortcuts table
4. Source-time keyframes for position (x,y ±100), scale (0.1–5), rotation (±360), opacity (0–1); preview and export use the SAME transform evaluator. — src/model.ts (`transformLimits`, `transformAt`, `upsertKeyframe`), HANDOFF.md rule "avoid separate, conflicting preview and export time models"
5. Colour: brightness, contrast, saturation per clip; per-clip volume; fade in/out (overlap layers to dissolve); duplicate; ripple-delete (Shift+Delete). — src/inspector.tsx, src/model.ts (`fadeAt`, `visualAt`, `gainAt`), README
6. Transparent PNG title cards rendered locally, animatable with keyframes; no external font requests. — src/title.tsx, README
7. Layered program monitor with opacity and per-clip volume; track visibility and mute. — src/preview.tsx, src/model.ts (`sceneAt`)
8. Export: real-time canvas compositor + Web Audio mixer (`createMediaStreamDestination`) + MediaRecorder; 720p or 1080p WebM; 8,000,000 bps at width>=1920 else 4,500,000 bps; progress and cancellation. — src/export.ts
9. MP4 offered ONLY if the browser reports H.264/AAC support via `MediaRecorder.isTypeSupported` and `canPlayType`; output checked for a valid video stream before download. — src/export.ts (isTypeSupported lines 6/35), README
10. IndexedDB autosave of workspace AND source media bytes; debounced, serialized writes; recovery after reload. — src/workspace.ts, src/projects.ts (`indexedDB`)
11. Portable `.foundycuts` project file containing edit data AND original media bytes (binary encoding with TextEncoder/DataView, version check `version !== 1`, validated on open). — src/projects.ts, src/projects.test.ts
12. Shortcuts: Space play/pause, S split, Delete, Shift+Delete ripple, Cmd/Ctrl+D duplicate, Cmd/Ctrl+Z / +Shift+Z undo/redo, Cmd/Ctrl+S download project, Left/Right step frame, Esc pause. — README
13. Tests: unit (timeline maths, layer ordering, keyframe interpolation, fades, portable-project validation: src/model.test.ts, src/projects.test.ts) and Chromium e2e (tests/editor.e2e.ts, playwright.config.ts). README says smoke tests cover import, trim, restore, portable reopen, mixed-media WebM export, title generation.
14. Timebase: project fps is 30 (src/model.ts `fps = 30`; src/projects.ts rejects `fps !== 30`). Timecode formatting `mm:ss:ff`.

### Tech stack (package.json)
React 19, TypeScript ~5.7, Vite 6, Zustand 5 (state), lucide-react icons, Vitest 2, Playwright. Browser APIs: Canvas `captureStream`, MediaRecorder, Web Audio API, IndexedDB. Vite base `/FoundyCuts/`. Workflows: .github/workflows/check.yml (passes) and deploy.yml.

### Live URL status
README names Pages base `/FoundyCuts/`. GitHub Pages is configured (`gh api .../pages` returns html_url https://intouchktakizawa.github.io/FoundyCuts/) BUT that URL returns HTTP 404 today and the latest "Deploy FoundyCuts" run (2026-12-21 07:48Z) FAILED while "Check FoundyCuts" passed. => NOT publicly live. Do not say "try it in your browser" with a URL.

### DO-NOT-CLAIM
- Not a pro NLE; Chromium is the only tested browser; Firefox/Safari "still need independent compatibility checks" (README).
- Export is real-time (~1x), tab must stay visible; not reliably frame-accurate; audio/video sync NOT yet guaranteed. HANDOFF priority #1 is replacing this with a deterministic frame scheduler. Never say "frame-accurate", "pro-grade", "4K", "60fps", "GPU accelerated", "AI features".
- Native MP4 export is conditional on browser; WebM is the dependable output.
- Roadmap-only (HANDOFF.md priorities): bounded decoder/cache + deterministic frame scheduler, source relinking, long-project timeline performance, extended ripple/keyboard/track ops, motion curves, editable text layers, advanced transitions, worker-based MP4 muxer, content-addressed asset storage, multi-project workspace, quota feedback, cross-tab conflict control.
- Autosave is "best effort", one workspace per browser origin, no tab/device sync; portable files are not encrypted (README truncated line; do not claim encryption). Tell viewers to download a backup.
- No collaboration, cloud, accounts, effects library, or transitions beyond fade/overlap dissolve.
- Repo has only one commit in the clone; no history/story of earlier versions is verifiable.

### Visual identity (code)
- Dark editor chrome: root background `#121317`, text `#eeeef1`, panels ~`#202126`, borders `#40424a`, inputs `#2c2d33` (src/styles.css). theme-color `#111216` (index.html).
- Accent: warm orange/peach — `#ff914f` (export progress/accent-color), hover `#f58c4a`/`#fc965b`, light `#ffad77`, `#ffe0c5`; waveform green `#8bd7b9`; drop-target `#423329`.
- Font: `system-ui, -apple-system, sans-serif` (no webfont); monospace for keyframe readouts. Small dense UI (10–12px labels), 4–9px radii, min-width 720px (desktop-only).
- No logo asset in repo. Do not invent one; show UI via the real app/screens recreated faithfully, or abstract timeline visuals.

### Engineering/story angles (grounded)
1. "One time model for preview and export": same `transformAt`/`fadeAt`/`gainAt` evaluators feed both screen and render — avoids "looks right, exports wrong" (model.ts, HANDOFF rule).
2. "Exporting video with no server": canvas -> captureStream + Web Audio destination -> MediaRecorder, with abort/cleanup (export.ts).
3. "Keyframes in source time, not timeline time": move or trim a clip and its animation stays glued to the footage (model.ts `upsertKeyframe`).
4. "A project file that carries your footage": `.foundycuts` embeds original media bytes with a versioned binary header and validation (projects.ts) — and the honest trade-off (big files, not encrypted).
5. "Capability detection over assumptions": MP4 only offered if the browser proves H.264/AAC record + playback, then output verified before download (export.ts).
6. "Honest beta": README + HANDOFF openly list limits and next milestones; ethos "do not advertise a feature until it works" (HANDOFF engineering rules). Strong values/story short.
7. "Titles without fonts from the internet": transparent PNG title cards drawn locally (title.tsx), zero external font requests — privacy angle.
8. "Crash recovery for editors": debounced, serialized autosave of workspace + media so a reload does not lose an edit (workspace.ts).

======================================================================
## 3. FOUNDYFLOW (formerly FoundyLedger)
======================================================================
Repo: github.com/IntouchKtakizawa/FoundyFlow (public) · main HEAD 22c0d33 (2026-12-17) · LICENSE MIT.
NAME TRAP: The repo is named FoundyFlow, but on `main` EVERYTHING in code still says **FoundyLedger** (README title, package.json `foundyledger` v0.1.0, index.html `<title>FoundyLedger</title>`, CHANGELOG, docs; the live site title is "FoundyLedger"). The rename to **FoundyFlow** (v0.2.0) exists only on unmerged branch `feat/v0.2.0-calendar` (pushed to origin, HEAD 8c14f53). Product name chosen by DevFoundy for the series is FoundyFlow; accurate phrasing: "FoundyFlow, formerly FoundyLedger". Do not show on-screen UI text/logo from main labelled "FoundyFlow", and do not show the v0.2.0 logo as a shipped product. Two docs on main (SECURITY.md, README privacy paragraph) already say "FoundyFlow uses Open Domains for page analytics" - inconsistent naming inside main; treat as rename in progress.
Exact casing: FoundyFlow (capital F, F). Old: FoundyLedger.
Tagline (main): "Know where your money goes." Described as "a personal finance and auditing app by DevFoundy" (README.md). Defaults: English, Thai baht (THB), Asia/Bangkok.

### What it is
A personal record-keeping and auditing app: you record income, expenses, transfers, refunds across bank accounts, cash and e-wallets; it derives every balance from your records, reconciles against your real balances, and flags entries that look inconsistent. It NEVER connects to a bank or asks for banking credentials. Works locally in the browser (IndexedDB via Dexie) with optional Google sign-in and Firestore sync. (README.md, docs/ROADMAP.md "Not planned")

### Verified features (file proof, all on main)
1. Accounts: bank, cash, savings, wallet, other; Thai bank presets (SCB, KBank, Krungthai, Bangkok Bank); balances ALWAYS derived from the ledger; accounts with history can only be archived. — CHANGELOG.md 0.1.0, src/domain/ledger.ts, src/domain/defaults.ts, src/features/accounts
2. Five transaction types: income, expense, transfer, refund, labelled balance adjustment; stored as integer minor units; sums throw if they leave the safe-integer range. — docs/FINANCIAL_CALCULATIONS.md, src/lib/money.ts, tests/unit/money.test.ts
3. Balance formula: opening balance + effects of transactions dated on/after opening date; transfers: -amount at source, +(`toAmountMinor` ?? amount) at destination. — docs/FINANCIAL_CALCULATIONS.md, src/domain/ledger.ts
4. Audit Centre with TEN consistency checks (duplicate within 15 min, missing category, uncategorised income, unusually large transaction, inconsistent transfer, inconsistent refund, unresolved discrepancy, date needs checking, possibly missed recurring, unexpected negative balance), each with severity (Information/Warning/Critical), explanation, recommended action, review state. — docs/AUDIT_ENGINE.md, src/domain/audit.ts, src/domain/duplicates.ts, tests/unit/engines.test.ts (23 tests)
5. Deterministic finding IDs: type + hash of related record IDs, so the same problem keeps the same ID across runs and devices. — docs/AUDIT_ENGINE.md
6. Large-transaction detector: compares an expense to its category history (>=10 expenses; fallback account, then currency); flags if above max(4 x median, median + 8 x MAD). Recurring-linked expenses skipped. Example in doc: ฿6,500 lunch instead of ฿65.00 (misplaced decimal). — docs/AUDIT_ENGINE.md "Large transactions"
7. Reconciliation: enter your actual balance; zero difference = matched, else a saved discrepancy (creates finding 7); resolving never auto-creates transactions; optional explicit labelled `adjustment`, excluded from analytics. — docs/AUDIT_ENGINE.md, src/domain/reconciliation.ts
8. Change history with before/after values per transaction. — CHANGELOG.md, docs/AUDIT_ENGINE.md "Change history"
9. Rule-based merchant categorisation, explicitly NOT AI (e.g. Sukiya -> Food, BTS -> Transport). — README.md, src/domain/categorize.ts
10. Analytics: spending by category/merchant, income by source, daily/weekly/monthly series, net cash flow (= income - net spending; net spending = expenses - refunds), average daily spending, largest expenses, recurring vs one-off, like-for-like previous-period comparison. — docs/FINANCIAL_CALCULATIONS.md, src/domain/analytics.ts
11. Budgets (overall, category, custom period, warning thresholds) and recurring items (weekly, monthly, quarterly, annual, custom); occurrences recorded ONLY after you confirm. — src/domain/budgets.ts, src/domain/recurring.ts, CHANGELOG.md
12. Reports: 8 types, CSV export and print/PDF layout. — README.md, src/features/reports, src/lib/csv.ts
13. Data safety: versioned schema with migrations; JSON backup/restore; AES-GCM encrypted backups with PBKDF2-SHA-256 at 600,000 iterations, random 16-byte salt, random 12-byte IV per file, "no custom cryptography" (Web Crypto). — src/lib/crypto.ts, src/lib/backup.ts, README.md
14. CSV import with preview and duplicate prevention; supports header aliases and DD/MM/YYYY dates. — src/lib/csv.ts, docs/ROADMAP.md
15. Date arithmetic: half-open ranges [start,end) in UTC from user-timezone day keys; weeks start Monday; month-end clamping (31 Jan schedule -> 28/29 Feb -> 31 Mar). Currencies never converted; totals per currency. — docs/FINANCIAL_CALCULATIONS.md, src/lib/dates.ts, tests/unit/dates.test.ts
16. Installable PWA with update prompt (`registerType: 'prompt'`), offline support; `runtimeCaching: []` so financial data is never put in a public cache. — vite.config.ts, src/components/UpdatePrompt.tsx
17. Demo mode with synthetic data kept apart from real records; onboarding; light and dark themes. — src/demo/demoData.ts, src/features/onboarding, CHANGELOG.md
18. Firestore sync with per-user security rules, offline-capable, sync status, conflict handling; rules tested on emulators. — firestore.rules, src/db/firestore.ts, tests/rules/, `npm run test:rules` (needs Java 21)
19. Privacy statement is explicit: cloud data is NOT end-to-end encrypted; Google and the Firebase project owner can technically access it. Export-everything and permanently-delete-everything available. — README.md "Privacy in one paragraph", docs/SECURITY.md
20. Quick add (N) and search (/), filters, sorting, pagination, bulk categorisation, duplicate warnings, confirmed delete with undo. — CHANGELOG.md, src/features/transactions
21. Tests: unit files total 8+18+2+23+16+7 = 74 `it(` calls in tests/unit; e2e via Playwright (desktop + Pixel 7); emulator rules tests. — tests/, playwright.config.ts, README

### Tech stack (package.json, README)
React + TypeScript + Vite, Tailwind CSS 4 (@tailwindcss/vite), Dexie (IndexedDB; src/db/dexie.ts), Firebase Auth + Firestore (+ App Check mentioned in vite.config.ts comment), vite-plugin-pwa, Vitest, Playwright 1.66, @firebase/rules-unit-testing, Node >=20.19. Node scripts: icons generated from public/mark.svg (`npm run icons`). Domain logic isolated in src/domain, src/services/ledgerService.ts; storage adapters (`DataStore`/`CloudStore`) per docs/ROADMAP.md. Analytics: Open Domains page analytics script only; ledger records are not sent (docs/SECURITY.md).

### Live URL status
https://foundflow.is-a-fullstack.dev/ — fetched today, HTTP/2 200, served `<title>FoundyLedger</title>` and description "FoundyLedger by DevFoundy — know where your money goes. Track accounts, reconcile balances and audit your personal finances." (i.e. main build, old name). `https://intouchktakizawa.github.io/FoundyFlow/` 301-redirects to http://foundflow.is-a-fullstack.dev/ (GitHub Pages custom domain; `gh api` homepage shows same). Note spelling "foundflow" (no "y") in the domain: read as written, do NOT "correct" it. Deploy workflow publishes only manually or when repo variable PAGES_PUBLISH is true (README). Real-device Firebase sync acceptance test is ROADMAP item #1 (not yet done); do not claim cross-device sync is production-proven.

### DO-NOT-CLAIM-AS-LIVE
- v0.2.0 on unmerged `feat/v0.2.0-calendar` (origin and local, HEAD 8c14f53): Overview month calendar (income/expense/transaction markers per day, arrow/PageUp/Down nav), Daily breakdown dialog/bottom sheet, "+ Add Transaction" prefilled with selected date, explanation for entries dated before an account's opening date, the FoundyFlow rename, new logo (rounded "F" with forward-leaning top arm and arrow-shaped middle arm; assets in public/brand/ on that branch), dialog fade/bottom-sheet slide animations. None of this is on main/live. (Source: local CHANGELOG.md in /Users/epikkenta/Claude code/FoundyFlow on that branch.)
- Compatibility note on branch: internal IDs keep `foundyledger-*` names (backup format `foundyledger-backup`, DB names, Firestore) on purpose.
- docs/ROADMAP.md says "Nothing in this list is built yet": real-Firebase sync verification, bank-statement CSV presets, credit-card/liability accounts, split transactions, receipt attachments, Thai-language UI (UI is English only; only formatting is Intl-based), multi-currency totals with exchange rates, goals/savings, shared household ledgers, end-to-end-encrypted cloud copy, hash-chained tamper-evident audit log, scheduled reports, native apps.
- "Not planned": bank connections/scraping, investment/trading/tax advice. Never imply it moves money, gives financial advice, or auto-imports from banks.
- Not AI, not E2E-encrypted in cloud, no multi-currency conversion, no credit cards yet. Local encrypted BACKUP files are AES-GCM; synced data is not E2E.
- No user numbers/testimonials anywhere.

### Visual identity (main code; src/index.css, vite.config.ts)
- Light theme "paper" look: `--paper #faf8f1`, surface `#fffdf6`, surface-2 `#f3f0e6`, ink `#212023`, muted `#5c585b`, rule `#cbc7bc`. PWA theme_color/background `#faf8f1`.
- Brand accents: blue `#3339a9` (hover `#293093`), orange `#fb633e` (text-safe `#c4502f`), wash `#e6e5f8`. Status: ok `#246b43`, warn `#8a5a00`, bad `#a8261c` each with wash tints. Charts: #3339a9 #c4502f #7a68c9 #b8456a #5f7a1f #292e93. Dark theme paper `#1a191e`.
- Fonts: display 'Helvetica Neue'/Helvetica/Arial; serif 'Iowan Old Style'/Palatino/Georgia; mono ui-monospace/SFMono/Menlo. Editorial, ledger-paper feel; hard `--rule-strong` ink borders.
- Main-branch mark: public/mark.svg (generated PWA icons). Branch v0.2.0 logo is different (unreleased).

### Engineering/story angles (grounded)
1. "Money as integers": all amounts in minor units, sums throw if they exceed safe-integer range, currencies never silently converted (money.ts, FINANCIAL_CALCULATIONS.md). Why floats break finance.
2. "Balances are never stored": always recomputed from the ledger (opening + effects), so they cannot drift (ledger.ts).
3. "Catching the 65-baht lunch typed as 6,500": category-aware median + MAD outlier test (AUDIT_ENGINE.md). Explain MAD in 40s.
4. "Same problem, same ID": deterministic finding IDs (type + hash of record IDs) so audits are stable across devices and runs.
5. "Reconcile without cheating": discrepancies are recorded, never auto-fixed; an adjustment must be explicit, labelled and excluded from analytics.
6. "Encrypted backups with no custom crypto": PBKDF2-SHA-256 600k iterations + AES-GCM, fresh salt and IV per file (crypto.ts).
7. "The 31st-of-the-month bug": 31 Jan schedule -> 28/29 Feb -> back to 31 Mar via anchor day + clamp (dates.ts, FINANCIAL_CALCULATIONS.md).
8. "A finance PWA that refuses to cache your money": `runtimeCaching: []`, prompt-style updates (vite.config.ts); plus honest "not E2E encrypted" disclosure (SECURITY.md).
9. (Branch only, label as in development) rename story FoundyLedger -> FoundyFlow keeping internal IDs so old backups still restore.

======================================================================
## CROSS-PRODUCT NOTES
======================================================================
- Shared DNA: React 19 + TypeScript + Vite + Tailwind(FoundyTask/Flow) + IndexedDB local-first + optional Firebase + Playwright/Vitest. Shared values line: "local-first, no lock-in, honest labelling of previews."
- Distinct palettes (give each its own video identity): FoundyTask = dark warm-black + orange #FF7A00, Inter; FoundyCuts = cool dark editor greys #121317 + peach-orange #ff914f, system UI; FoundyFlow (main) = warm paper #faf8f1 + indigo #3339a9 + coral #fb633e, Helvetica Neue/Iowan serif.
- Only FoundyFlow has a verified public URL. For FoundyTask/FoundyCuts CTA use "open source on GitHub" and do not show URLs for Pages.
- Release dates in repo: FoundyTask 1.0.0 = 2026-12-21; FoundyCuts v0.3.0 public beta commit 2026-12-21; FoundyFlow main last commit 2026-12-17 (v0.1.0). Videos recorded in Jan-Mar 2027 should re-check live status before publishing; statuses above are as of 2026-12-21.
- Re-verify before final scripts: gh run status for FoundyTask/FoundyCuts Pages deploys (both failing today; may be fixed by an admin enabling Pages).
