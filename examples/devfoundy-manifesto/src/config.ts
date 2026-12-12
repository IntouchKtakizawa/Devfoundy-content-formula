import tl from "./timeline.json";

export const FPS = tl.fps;
export const DURATION_S = tl.duration;
export const DURATION = FPS * DURATION_S; // 9600 frames
export const BPM = tl.bpm;
export const BEAT = 60 / BPM; // 0.625 s
export const BAR = BEAT * 4; // 2.5 s: every chapter boundary falls on a bar line

export type Line = { id: string; ch: number; style: string; text: string; in: number; out: number };
export const TL = tl as typeof tl & { lines: Line[] };
export const CH = tl.chapters;
export const IMPACTS = tl.impacts;
export const HITS = tl.hits;

/** seconds -> beat index on the 96 BPM grid */
export const beat = (n: number) => n * BEAT;
export const bar = (n: number) => n * BAR;
export const chapterAt = (t: number) => {
  for (let i = CH.length - 1; i >= 0; i--) if (t >= CH[i].a) return i;
  return 0;
};
/** Global fade: from black at the start, to black at the end. */
export const globalFade = (t: number) =>
  Math.min(1, t / tl.fade.in) * Math.min(1, Math.max(0, (DURATION_S - t) / tl.fade.out));
