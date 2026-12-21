import type { Script, Sentence, Timing, Word } from "./types";
import { ALIGNED } from "../generated/aligned";

export const LEAD = 0.55; // seconds of picture before the first word
export const TAIL = 2.0; // seconds after last word (outro + end card)

export function syllables(word: string) {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 1;
  const m = w.replace(/e$/, "").match(/[aeiouy]+/g);
  return Math.max(1, m ? m.length : 1);
}

/** Pre-narration estimate (~2.5 words/s, pauses at punctuation). Replaced by measured timing once narration exists. */
export function estimateTiming(script: Script): Timing {
  const words: Word[] = [];
  const sentences: Sentence[] = [];
  let t = LEAD;
  script.sentences.forEach((text, si) => {
    const toks = text.split(/\s+/).filter(Boolean);
    const first = words.length;
    const s0 = t;
    toks.forEach((tok) => {
      const d = 0.09 + 0.115 * syllables(tok);
      words.push({ w: tok, s: t, e: t + d, sent: si });
      t += d + (/[,;:—–]$/.test(tok) ? 0.18 : 0.012);
    });
    sentences.push({ text, s: s0, e: t, first, last: words.length - 1 });
    t += 0.32;
  });
  const speechEnd = words[words.length - 1].e;
  return { id: script.id, source: "estimated", lead: LEAD, speechEnd, total: speechEnd + TAIL, words, sentences };
}

/** Aligned timing if narration has been generated and aligned, else the estimate. */
export function getTiming(script: Script): Timing {
  return (ALIGNED as Record<string, Timing>)[script.id] ?? estimateTiming(script);
}
