# Project screenshots (not committed)

The original film shows five product screenshots inside floating browser/phone frames (S2, S4, S5). They are not stored in
this public repository (redistribution rights and any personal data in them were not established).

To render the film exactly as shipped, add your own files here with these names (any size ≥ 1440×900 recommended):

| File | Used as | Crop used |
|---|---|---|
| `openbridge.png` | S2 browser, S4 screens, S5 ghost | `[0, 0, 1440, 900]` |
| `stagewrite-ai.png` | S2 browser, S4 screens, S5 ghost | `[0, 0, 1440, 900]` |
| `debateai.png` | S4 screens, S5 ghost | `[0, 0, 1440, 900]` |
| `jarvis-ai.jpg` | S4 screens, S5 ghost | `[0, 0, 1280, 720]` |
| `kineticform.png` | S2 phone (crop `[366, 0, 708, 900]`), S4 screens, S5 ghost | `[0, 0, 1440, 900]` |

If a file is missing, `src/assets.ts` draws a 1440×900 labelled placeholder instead and the browser logs a harmless 404.
Everything in this folder except this README is git-ignored.
