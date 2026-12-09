# Master generation prompt

Two parts: (1) the **original brief, verbatim** — the standard every film is measured against; (2) a **reusable prompt**
for briefing a future Claude agent to produce the next film from this repository.

## 1. The original brief (verbatim, as supplied by the owner)

````text
Create a premium, dynamic DevFoundy promotional video with 3D movements, cinematic transitions, sophisticated motion graphics, and exceptional visual quality.
The video should feel like a professional Apple product announcement combined with a modern technology startup launch trailer.
Creative Direction

* Premium, dynamic with 3D movements.
* Cinematic camera movements.
* Smooth 3D perspective transformations.
* Floating interface elements.
* Layered parallax effects.
* Kinetic typography.
* Seamless transitions between scenes.
* Subtle lighting, reflections, shadows and depth.
* Carefully synchronized music and animation.
* Professional motion blur and easing.
* Minimalistic yet visually impressive composition.

Avoid generic slideshow animations, cheap transitions, excessive gradients, static screenshots and template-like visuals.
About DevFoundy
DevFoundy is an independent technology and education initiative focused on building software, creating accessible learning opportunities and turning ambitious ideas into meaningful digital experiences.
DevFoundy Academy currently offers 54 published courses covering technology, programming, artificial intelligence, education and learning design.
Inspect the existing DevFoundy website, Academy, branding, logos and available project assets before beginning production.
Video Structure
Scene 1 — Opening (0–4 seconds)
Begin in a dark cinematic environment. Reveal the DevFoundy logo through a sophisticated 3D animation with subtle lighting and atmospheric depth.
Text: "Ideas deserve to become reality."
Scene 2 — Innovation (4–10 seconds)
Show floating software interfaces, code editors and digital products moving through a three-dimensional environment.
Text: "Build. Learn. Innovate."
Scene 3 — DevFoundy Academy (10–18 seconds)
Reveal the Academy interface through a cinematic camera movement. Course cards emerge in 3D space, forming an interconnected educational ecosystem.
Text:

* 54 published courses.
* Technology and programming.
* Education and learning design.
* Accessible learning.

Scene 4 — The Vision (18–25 seconds)
Transition through interconnected digital projects, animated interfaces and abstract technological environments.
Text: "Technology with purpose. Education without barriers."
Scene 5 — Brand Finale (25–30 seconds)
Bring all visual elements together into a premium DevFoundy logo reveal.
Text:
"DevFoundy"
"Building ideas. Creating opportunities."
Display the Academy URL:
https://devfoundyacadamy.is-cool.dev/
Technical Requirements

* Use Remotion, React and TypeScript.
* Use Three.js or React Three Fiber where genuine 3D rendering improves the result.
* Resolution: 1920 × 1080.
* Frame rate: 60 FPS.
* Duration: approximately 30 seconds.
* Aspect ratio: 16:9.
* Output: MP4.
* Use appropriately licensed or original instrumental music.
* Maintain consistent DevFoundy branding.
* Use deterministic, frame-based animations.
* Ensure every scene is visually polished and professionally composed.

Production Instructions
Act as an elite creative director, senior motion graphics designer, 3D animator and video production engineer.
Do not simply write a storyboard or explain how to create the video. Implement the complete video, render it, inspect the rendered output, identify visual weaknesses and refine it.
Review individual frames and transitions throughout the video. Fix clipping, awkward typography, poor timing, inconsistent lighting and rendering artifacts.
The final result must feel expensive, intentional, cinematic, premium, dynamic with 3D movements, and suitable for an official DevFoundy brand launch.
Prioritize visual excellence over implementation simplicity.
Do not invent user statistics, accreditation, partnerships or educational outcomes.
Begin production immediately.
````

(The brief was accompanied by the orange eight-spoke-asterisk logo image; it is not stored in this repo — the mark is reproduced
procedurally, see `docs/BRAND_GUIDELINES.md`.)

## 2. Reusable prompt for the next film

Copy, fill the `‹…›`, and give it to a Claude agent that has cloned this repo.

````text
You are producing a new DevFoundy promotional video using the repository at ‹path to Devfoundy-content-formula›.
Read CLAUDE.md first and follow it. This repository is the source of truth: reuse components/, the tokens, the animation system and the
product-launch template instead of rebuilding anything.

Film: ‹name› — ‹purpose: launch / feature announcement / Academy announcement / educational / trailer›
Format: ‹16:9 1920×1080 @ 60 fps, ~‹N› s›  (only this format is implemented; anything else needs engine work — say so)
Exact on-screen text (do not reword):
  ‹line 1›
  ‹line 2› …
Call to action / URL: ‹use ACADEMY_URL unless told otherwise›
Facts you may state (owner-verified; nothing else): ‹facts›
Real data / assets to use: ‹files, screenshots (with rights), data›
Music: ‹generate with scripts/music.py retimed to the beat map below | licensed track + licence›
Beat map: ‹scene boundaries and 3–4 hit points on a 120 BPM grid›

Standard: premium, dynamic, real 3D camera movement through a lit world; kinetic typography; true motion blur (render with subsamples 8);
no slideshows, no static screenshots, no template-looking gradients; every frame deterministic.

Process: (1) inspect the real product and data; (2) copy templates/product-launch and edit launch.config.ts, then world.ts; put new reusable
pieces into components/; (3) render stills, build contact sheets, LOOK at them, fix; review ±8 frames around every scene boundary;
(4) final render, ffprobe, then extract frames FROM THE MP4 and review again; (5) docs/QUALITY_CHECKLIST.md sign-off;
(6) update docs (verified vs recommended), commit on a branch, and do not push/publish without my authorisation.

Never invent user statistics, accreditation, partnerships, testimonials or educational outcomes.
Final report: what changed, verification results (commands + numbers), remaining issues / what you could not verify.
````
