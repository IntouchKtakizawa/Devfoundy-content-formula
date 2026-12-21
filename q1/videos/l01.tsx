import React from "react";
import { C, FONT_MONO, FONT_SANS } from "../../components/brand/tokens";
import { easeOutCubic, inv, win } from "../../components/core/math";
import { FilmDef, Script, ShotDef, Timeline, Transition } from "../kit/types";
import { getTiming } from "../kit/timing";
import script from "../scripts/l01.json";
import { Fac, Info } from "../kit/props/film-l01-base";
import * as ch0 from "../kit/props/film-l01-ch0";
import * as ch1 from "../kit/props/film-l01-ch1";
import * as ch2 from "../kit/props/film-l01-ch2";
import * as ch3 from "../kit/props/film-l01-ch3";
import * as ch4 from "../kit/props/film-l01-ch4";
import * as ch5 from "../kit/props/film-l01-ch5";

const EMBER = "#ff8c32", GOLD = "#ffad59";
const sc = script as unknown as Script;
const meta = script as unknown as { chapters: { title: string; firstSentence: number }[] };
const timing = getTiming(sc);

type Row = { at: number | [number, number]; f: Fac; o?: Info["o"]; trans?: Transition };
const ROWS: Row[] = [
  { at: 0, f: ch0.coldOpen },
  { at: [0, 2.0], f: ch0.ghosts, o: { mode: "multiply" }, trans: "pulse" },
  { at: 1, f: ch0.ghosts, o: { mode: "collapse" } },
  { at: 2, f: ch0.matchRoom, o: { phase: "wide" }, trans: "dip" },
  { at: [2, 4.4], f: ch0.matchRoom, o: { phase: "tiles" } },
  { at: 3, f: ch0.scoreBars },
  { at: 4, f: ch0.prevScore, trans: "flash" },
  { at: 5, f: ch0.matchRoom, o: { phase: "q" }, trans: "dip" },
  { at: 6, f: ch0.threadNumber, o: { phase: "thread" } },
  { at: 7, f: ch0.threadNumber, o: { phase: "verdict" } },
  { at: 8, f: ch1.legalArcs, trans: "dip" },
  { at: 9, f: ch1.miniBoards },
  { at: 10, f: ch1.treeGrow, o: { phase: "trunk", l1a: 1.2, l1b: 3.2, l2a: 3.4, l2b: 5.0 }, trans: "pulse" },
  { at: 11, f: ch1.treeGrow, o: { phase: "count", l1a: 0.5, l1b: 1.9, l2a: 2.5, l2b: 4.4 } },
  { at: 12, f: ch1.treeGrow, o: { phase: "canopy" } },
  { at: 13, f: ch1.shannonPage, trans: "dip" },
  { at: 14, f: ch1.depthPlane },
  { at: 15, f: ch1.minimax, o: { phase: "max", sent: 15 }, trans: "pulse" },
  { at: 16, f: ch1.minimax, o: { phase: "min", sent: 16 } },
  { at: 17, f: ch1.minimax, o: { phase: "root", sent: 17 } },
  { at: 18, f: ch1.explosion, trans: "flash" },
  { at: 19, f: ch2.forestTop, trans: "dip" },
  { at: 20, f: ch2.alphaDemo, o: { phase: "safe" }, trans: "pulse" },
  { at: [20, 4.0], f: ch2.alphaDemo, o: { phase: "red" } },
  { at: 21, f: ch2.alphaDemo, o: { phase: "stop" } },
  { at: 22, f: ch2.alphaDemo, o: { phase: "dust" }, trans: "pulse" },
  { at: 23, f: ch2.twoTrees },
  { at: 24, f: ch2.ordering },
  { at: 25, f: ch2.timeBar },
  { at: 26, f: ch2.heuristics, trans: "pulse" },
  { at: 27, f: ch2.badge },
  { at: 28, f: ch3.evalLeaf, trans: "dip" },
  { at: 29, f: ch3.materialScale, o: { phase: "a" } },
  { at: [29, 4.0], f: ch3.materialScale, o: { phase: "b" } },
  { at: 30, f: ch3.highlights, trans: "pulse" },
  { at: 31, f: ch3.rulesToNet, o: { phase: "rules" } },
  { at: 32, f: ch3.rulesToNet, o: { phase: "net" }, trans: "whip" },
  { at: 33, f: ch3.gaugeShot },
  { at: 34, f: ch3.pawnSlice, trans: "pulse" },
  { at: 35, f: ch3.pawnBoards },
  { at: 36, f: ch3.scales2, o: { phase: "l" } },
  { at: [36, 4.8], f: ch3.scales2, o: { phase: "r" } },
  { at: 37, f: ch3.twoEngines },
  { at: 38, f: ch3.sigmoidStage, o: { phase: "ruler", sent: 38 }, trans: "whip" },
  { at: 39, f: ch3.sigmoidStage, o: { phase: "ribbon", sent: 39 } },
  { at: 40, f: ch3.sigmoidStage, o: { phase: "formula", sent: 40 } },
  { at: 41, f: ch3.sigmoidStage, o: { phase: "marker", sent: 41 } },
  { at: 42, f: ch3.sigmoidStage, o: { phase: "dropA", sent: 42 } },
  { at: [42, 4.2], f: ch3.sigmoidStage, o: { phase: "dropB", sent: 42 } },
  { at: 43, f: ch4.lossRibbons, o: { phase: "ribbons" }, trans: "dip" },
  { at: 44, f: ch4.lossRibbons, o: { phase: "gap" } },
  { at: 45, f: ch4.ladder, trans: "pulse" },
  { at: 46, f: ch4.accuracy, o: { phase: "decay" } },
  { at: 47, f: ch4.accuracy, o: { phase: "marks" } },
  { at: 48, f: ch4.sacrifice, trans: "pulse" },
  { at: 49, f: ch4.corridor, o: { phase: "a" } },
  { at: 50, f: ch4.corridor, o: { phase: "b" } },
  { at: 51, f: ch4.reproduce, o: { phase: "stop" }, trans: "pulse" },
  { at: 52, f: ch4.reproduce, o: { phase: "depth" } },
  { at: 53, f: ch4.devices },
  { at: 54, f: ch4.commentary, o: { phase: "write" }, trans: "pulse" },
  { at: [54, 4.4], f: ch4.commentary, o: { phase: "gate" } },
  { at: 55, f: ch4.commentary, o: { phase: "link" } },
  { at: 56, f: ch5.beginner, trans: "dip" },
  { at: 57, f: ch5.staircase, o: { phase: "steps" } },
  { at: 58, f: ch5.staircase, o: { phase: "trees" }, trans: "pulse" },
  { at: 59, f: ch5.staircase, o: { phase: "elo" } },
  { at: 60, f: ch5.localOnly },
  { at: 61, f: ch5.browserFrame, trans: "pulse" },
  { at: 62, f: ch5.gplSeal },
  { at: 63, f: ch5.emblem, o: { phase: "emblem" }, trans: "flash" },
  { at: 64, f: ch5.emblem, o: { phase: "futures" } },
  { at: 65, f: ch5.emblem, o: { phase: "split" } },
  { at: 66, f: ch5.emblem, o: { phase: "notes" } },
  { at: 67, f: ch5.resolveForest, trans: "dip" },
  { at: 68, f: ch5.foundyScreen },
  { at: 69, f: ch5.finale, trans: "dip" },
];

type Term = { a: number; d: number; text: string; sub?: string; top?: number; size?: number };
const termCache = new WeakMap<Timeline, Term[]>();
function getTerms(T: Timeline): Term[] {
  const hit = termCache.get(T); if (hit) return hit;
  const out: Term[] = []; const sent = (i: number, off: number) => T.sentence(i).s + off;
  const add = (phrase: string | null, i: number, text: string, sub?: string, d = 2.8, extra: Partial<Term> = {}) => { let a = sent(i, 0.3); if (phrase) { try { a = T.find(phrase, 0).s - 0.1; } catch { /* keep fallback */ } } out.push({ a, d, text, sub, ...extra }); };
  out.push({ a: sent(11, 0.5), d: 2.0, text: "20", sub: "White's moves", top: 560 }, { a: sent(11, 2.6), d: 2.4, text: "20 × 20 = 400", sub: "positions after one move each", top: 560 });
  add("minimax", 17, "minimax", "each side plays its best", 3.6);
  add("alpha-beta pruning", 22, "alpha-beta pruning", "cut what cannot matter", 3.6, { size: 72 });
  add("move ordering", 24, "move ordering", "best moves first", 3.0);
  add("evaluation", 28, "evaluation", "a number for every leaf", 3.0);
  add("centipawn", 34, "centipawn", "1/100 of a pawn", 3.0);
  add("sigmoid", 39, "sigmoid", "centipawns to expected score", 3.2);
  add("accuracy", 46, "accuracy", "100 x exp(-4 x loss)", 3.2, { size: 72 });
  add("Brilliant", 48, "Brilliant", "the hardest label to earn", 3.0);
  add("fixed depth", 51, "fixed depth", "not fixed time", 3.0);
  add("rules, not a language model", 54, "rules, not a model", "commentary that can be checked", 3.2, { size: 64 });
  add("GPL", 62, "GPL", "so the site is open source too", 2.2);
  out.push({ a: T.sentence(63).s + 1.2, d: 6.8, text: "Search + judgement", sub: "what an engine is", top: 120, size: 92 });
  termCache.set(T, out); return out;
}
const startOf = (T: Timeline, a: Row["at"]) => (typeof a === "number" ? T.start(a) : T.sentence(a[0]).s + a[1] - 0.12);

export const film: FilmDef = {
  id: "l01", date: "2027-01-07", slug: "How-A-Chess-Engine-Thinks", title: sc.title, format: "long", accent: EMBER, script: sc, timing,
  music: () => ({ bpm: 84, root: 38, mode: "dorian", seed: 107, hits: [], ticks: [] }),
  grade: { bloom: 0.5, vignette: 0.42 },
  shots: (T): ShotDef[] => ROWS.map((r, i) => {
    const start = i === 0 ? 0 : startOf(T, r.at); const end = i === ROWS.length - 1 ? T.total : startOf(T, ROWS[i + 1].at);
    const S: Info = { T, start, end, dur: end - start, o: r.o ?? {} };
    return { id: `s${String(i).padStart(2, "0")}`, start, end, trans: r.trans, build: (ctx) => r.f(ctx, S) };
  }),
  overlay: ({ t, T }) => {
    const out: React.ReactNode[] = [];
    getTerms(T).forEach((tm, i) => {
      const k = win(t, tm.a, tm.a + 0.35, tm.a + tm.d - 0.3, tm.a + tm.d); if (k <= 0) return;
      out.push(<div key={"t" + i} style={{ position: "absolute", right: 110, top: tm.top ?? 130, textAlign: "right", opacity: k, transform: `translateY(${(1 - easeOutCubic(inv(tm.a, tm.a + 0.5, t))) * 24}px)` }}>
        <div style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: tm.size ?? 84, letterSpacing: -2, color: C.cream, textShadow: "0 6px 34px rgba(0,0,0,.8)", lineHeight: 1 }}>{tm.text}<span style={{ color: EMBER }}>.</span></div>
        {tm.sub ? <div style={{ marginTop: 10, fontFamily: FONT_MONO, fontSize: 28, letterSpacing: 4, color: GOLD, textTransform: "uppercase" }}>{tm.sub}</div> : null}
      </div>);
    });
    meta.chapters.forEach((ch, i) => {
      const a = i === 0 ? T.sentence(0).s + 2.3 : T.sentence(ch.firstSentence).s + 0.05; const k = win(t, a, a + 0.5, a + 3.4, a + 4.0); if (k <= 0) return;
      out.push(
        <div key={"ch" + i} style={{ position: "absolute", left: 110, top: 118, opacity: k, transform: `translateX(${(1 - easeOutCubic(inv(a, a + 0.6, t))) * -60}px)` }}>
          <div style={{ fontFamily: FONT_MONO, fontSize: 26, letterSpacing: 8, color: GOLD, textTransform: "uppercase" }}>{i === 0 ? "Prologue" : `Chapter ${i}`}</div>
          <div style={{ marginTop: 10, fontFamily: FONT_SANS, fontWeight: 900, fontSize: 78, letterSpacing: -2, color: C.cream, textShadow: "0 6px 34px rgba(0,0,0,.75)", maxWidth: 1100, lineHeight: 1.04 }}>{ch.title}<span style={{ color: EMBER }}>.</span></div>
          <div style={{ marginTop: 18, height: 5, width: 280 * easeOutCubic(inv(a + 0.2, a + 1.1, t)), background: `linear-gradient(90deg, ${EMBER}, ${GOLD})`, borderRadius: 3 }} />
        </div>,
      );
    });
    return <>{out}</>;
  },
};
