import React from "react";
import { FONT_SANS, C } from "../../components/brand/tokens";
import { easeOutBack, inv } from "../../components/core/math";
import { FormatInfo, Timing, Word } from "./types";

/** Group words into caption chunks: break on sentence end, punctuation pauses, or max words/chars. */
export function chunkWords(words: Word[], maxWords: number, maxChars: number) {
  const chunks: Word[][] = [];
  let cur: Word[] = [];
  const flush = () => { if (cur.length) chunks.push(cur); cur = []; };
  words.forEach((w, i) => {
    const chars = cur.reduce((a, x) => a + x.w.length + 1, 0) + w.w.length;
    if (cur.length && (cur.length >= maxWords || chars > maxChars || w.sent !== cur[0].sent)) flush();
    cur.push(w);
    if (/[.!?;:,—–]$/.test(w.w) && cur.length >= 2) flush();
    else if (i === words.length - 1) flush();
  });
  flush();
  return chunks;
}

/** Karaoke captions from aligned word timings. Pure function of t. Portrait: big stacked chunk; landscape: lower third. */
export const Captions: React.FC<{ t: number; timing: Timing; fmt: FormatInfo; accent: string; y?: number; size?: number }> = ({ t, timing, fmt, accent, y, size }) => {
  const maxW = fmt.portrait ? 3 : 7;
  const chunks = React.useMemo(() => chunkWords(timing.words, maxW, fmt.portrait ? 18 : 52), [timing, maxW, fmt.portrait]);
  const idx = chunks.findIndex((c, i) => t >= c[0].s - 0.04 && t < (chunks[i + 1] ? chunks[i + 1][0].s - 0.04 : c[c.length - 1].e + 0.35));
  if (idx < 0) return null;
  const chunk = chunks[idx];
  const age = t - chunk[0].s;
  const pop = easeOutBack(inv(-0.04, 0.16, age), 1.8);
  const fs = size ?? (fmt.portrait ? 104 : 56);
  const top = y ?? (fmt.portrait ? fmt.h * 0.665 : fmt.h * 0.82);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", pointerEvents: "none", transform: `translateY(${(1 - pop) * 22}px) scale(${0.94 + 0.06 * pop})`, opacity: Math.min(1, pop * 1.4) }}>
      <div style={{ maxWidth: fmt.w * (fmt.portrait ? 0.88 : 0.72), textAlign: "center", fontFamily: FONT_SANS, fontWeight: 900, fontSize: fs, lineHeight: 1.08, letterSpacing: -fs * 0.015, textTransform: fmt.portrait ? "uppercase" : "none", textShadow: "0 4px 26px rgba(0,0,0,.65), 0 1px 3px rgba(0,0,0,.8)" }}>
        {chunk.map((w, i) => {
          const on = t >= w.s - 0.02 && t < w.e + 0.04;
          const done = t >= w.e;
          return (
            <span key={i} style={{ color: on ? accent : done ? C.cream : "rgba(247,242,228,0.55)", marginRight: "0.28em", display: "inline-block", transform: on ? "scale(1.07)" : "scale(1)" }}>
              {w.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};
