import { SCENES, WORDS } from "./config";

export type Cue = { a: number; b: number; words: { w: string; s: number; e: number; em: boolean }[]; scene: string };
const EMPH = new Set(["internet", "global", "wifi", "nowhere", "cash", "cant", "quiet", "harder", "friction", "simpler", "cost", "never", "invisible", "imagine", "without", "disappeared", "offline", "local", "slower"]);
const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const ends = /[.!?…]$|\.\.\.$/;
const soft = /[,;:]$/;

/** Short phrases (≤ 7 words, split at sentence/clause ends), timed to the real word timings. Pure + deterministic. */
export function buildCues(): Cue[] {
  const cues: Cue[] = [];
  for (const sc of SCENES) {
    const ws = WORDS[sc.id];
    let cur: Cue["words"] = [];
    const flush = () => {
      if (!cur.length) return;
      cues.push({ a: cur[0].s - 0.04, b: cur[cur.length - 1].e + 0.28, words: cur, scene: sc.id });
      cur = [];
    };
    for (const [w, s, e] of ws) {
      cur.push({ w, s, e, em: EMPH.has(norm(w)) });
      const n = cur.length;
      if (ends.test(w) || (soft.test(w) && n >= 4) || n >= 7) flush();
    }
    flush();
  }
  // never overlap: a cue ends when the next begins
  for (let i = 0; i < cues.length - 1; i++) cues[i].b = Math.min(cues[i].b, cues[i + 1].a - 0.01);
  return cues;
}
export const CUES = buildCues();
