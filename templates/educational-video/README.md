# educational-video — SPEC ONLY (not implemented, not rendered)

16:9, 60–180 s. Teach one idea with the DevFoundy look.

Structure: mark sting → for each chapter: `Chapter` tag (`01 — Topic`) → the concept as a 3D diagram (node graph via `makeNet`,
painted panels, kinetic key term) → one-line recap → "what to learn next" with course cards (`makeCardMesh` + `drawCourseCard`) → finale + URL.

**Gaps:** no narration/TTS or caption tooling exists in this repo; runtimes beyond 30 s need more camera keys and a longer score
(`scripts/music.py` is a fixed 30 s arrangement). Only claims the owner can verify; never imply outcomes.
