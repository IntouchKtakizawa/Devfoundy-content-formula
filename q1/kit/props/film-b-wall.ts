import * as THREE from "three";
import { inv, smooth, lerp } from "../../../components/core/math";
import type { Timeline } from "../types";

export const COLS = 32, ROWS = 32, N = COLS * ROWS, PX = 0.3, PY = 0.36, TARGET = 693;
export const FLOOR_Y = -6.7;
export const slabX = (i: number) => ((i % COLS) - 15.5) * PX;
export const slabY = (i: number) => (15.5 - Math.floor(i / COLS)) * PY;

/** halving chain on the sorted wall: which step removes each slab, how far from that step's seam (0..1), seam index per step */
export function chain() {
  const death = new Int8Array(N), dist = new Float32Array(N); const mids: number[] = [0]; const lens: number[] = [N];
  let lo = 0, hi = N;
  for (let k = 1; k <= 10; k++) {
    const mid = (lo + hi) / 2; mids.push(mid); lens.push(hi - lo);
    const keepUpper = TARGET >= mid;
    for (let i = lo; i < hi; i++) { const inKeep = keepUpper ? i >= mid : i < mid; if (!inKeep) { death[i] = k; dist[i] = Math.abs(i + 0.5 - mid) / ((hi - lo) / 2); } }
    if (keepUpper) lo = mid; else hi = mid;
  }
  return { death, dist, mids, lens };
}
export const CHAIN = chain();

/** all moments of the halving story, anchored to the narration */
export function wallTimes(T: Timeline) {
  const halv = T.find("halvings").s;
  const step = (k: number) => {
    if (k === 1) return T.find("gone").s - 0.15;
    if (k === 2) return T.find("again").s + 0.15;
    if (k === 3) return T.find("disappears").s - 0.4;
    if (k <= 10) return halv + (k - 4) * 0.16;
    return halv + 6 * 0.16 + 0.7 + (k - 11) * 0.16;
  };
  const dive = halv + 6 * 0.16 + 0.55;
  return {
    step, dive,
    middle: T.find("middle").s, earlier: T.find("earlier").s,
    scan0: T.sentence(2).s + 0.2, scan1: T.start(3),
    million: T.find("million", 3).s, thousand: T.find("thousand").s, hundred: T.find("hundred").s, plateEnd: T.sentence(6).e,
    sortedWord: T.find("sorted", 1).s, binary: T.find("binary").s,
    count: (abs: number) => { let c = 0; for (let k = 1; k <= 20; k++) if (abs >= step(k)) c = k; return c; },
  };
}
export type WallTimes = ReturnType<typeof wallTimes>;

export function accentRGB(hex: string) { const c = new THREE.Color(hex); return [c.r, c.g, c.b] as const; }

/** brightness 0..1.6 of slab i at time abs */
export function slabBrightness(i: number, abs: number, W: WallTimes): number {
  const sorted = 0.4 + 0.5 * (i / (N - 1));
  const d = CHAIN.death[i];
  const phase = abs >= W.dive ? 1 : 0;
  let b = sorted;
  if (d > 0) {
    const td = W.step(d + 10 * phase) + 0.3 * CHAIN.dist[i];
    b = sorted * lerp(1, 0.07 / sorted, smooth(inv(td, td + 0.32, abs)));
  }
  if (phase === 1) b *= 0.55 + 0.45 * smooth(inv(W.dive, W.dive + 0.3, abs));
  // reveal in shot 1 (one lit slab, then the wall wakes up from it)
  const dt = Math.hypot(slabX(i) - slabX(TARGET), (slabY(i) - slabY(TARGET)) * 0.8) / 9;
  const rev = smooth(inv(0.9 + dt * 2.0, 1.7 + dt * 2.0, abs));
  b *= abs < 4 ? 0.06 + 0.94 * rev : 1;
  if (i === TARGET) b = 1.45 + 0.25 * Math.sin(abs * 5);
  return b;
}
