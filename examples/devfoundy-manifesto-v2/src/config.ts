import tl from "./timeline.json";

export const FPS = tl.fps;
export const DURATION_S = tl.duration;
export const DURATION = FPS * DURATION_S; // 9000 frames
export const BPM = tl.bpm;
export const BEAT = 60 / BPM; // 0.625 s
export const BAR = BEAT * 4; // 2.5 s: every chapter boundary falls on a bar line

export type Line = { id: string; style: string; text: string; in: number; out: number; size?: number; group?: string };
export const TL = tl as typeof tl & { lines: Line[] };
/** WORLD chapters (V1 time): the 3D chapter modules live in world time. */
export const CH = tl.chapters;
/** Overlay chapter tags, in output time. */
export const TAGS = tl.tags;
export const PUNCHES = tl.punches as [number, number][];
export const VO = tl.vo as [string, number][];
type Seg = [number, number, number, number];
const MAP = tl.map as Seg[];
/** Output time -> world time (V1 time). Piecewise linear; a negative result means black (no world). */
export const worldTime = (t: number): number => {
  let lo = 0, hi = MAP.length - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (MAP[m][0] <= t) lo = m; else hi = m - 1;
  }
  const [t0, t1, w0, w1] = MAP[lo];
  if (w0 < 0) return -1;
  const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
  return w0 + (w1 - w0) * u;
};

/** seconds -> beat index on the 96 BPM grid */
export const beat = (n: number) => n * BEAT;
export const bar = (n: number) => n * BAR;
export const chapterAt = (t: number) => {
  for (let i = TAGS.length - 1; i >= 0; i--) if (t >= TAGS[i].a) return i;
  return 0;
};
/** Global fade: from black at the start, to black at the end. */
export const globalFade = (t: number) =>
  (tl.fade.in > 0 ? Math.min(1, t / tl.fade.in) : 1) * Math.min(1, Math.max(0, (DURATION_S - t) / tl.fade.out));
