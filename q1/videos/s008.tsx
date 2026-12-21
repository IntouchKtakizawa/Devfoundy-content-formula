import React from "react";
import { C } from "../../components/brand/tokens";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { kin, orb } from "../kit/props/film-b-common";
import { TEAL, buildLab } from "../kit/props/film-b-lab";
import script from "../scripts/s008.json";

const sc = script as unknown as Script;
const timing = getTiming(sc);
const CEN: [number, number, number] = [0.35, 1.75, 0];
const PANE: [number, number, number] = [1.2, 1.85, -0.3];

/** every shot is the same lab seen from a different camera idea (state is a pure function of absolute time) */
const lab = (T: Timeline, from: number, cam: (L: (x: number) => number) => ShotInstance["cam"]) => (ctx: ShotCtx): ShotInstance => {
  const l = buildLab(ctx, T);
  return { group: l.group, cam: cam((x) => x - from), update: (_t, abs) => l.update(abs) };
};

export const film: FilmDef = {
  id: "s008", date: "2027-01-08", slug: "The-Program-That-Fooled-People", title: sc.title, format: "short", accent: TEAL, script: sc, timing,
  music: () => ({ bpm: 84, root: 38, mode: "dorian", seed: 808, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => {
    const s = (i: number) => T.start(i); const k = { eliza: T.find("eliza").s, nothing: T.find("nothing").s, felt: T.find("felt").s, swapped: T.find("swapped").s };
    return [
      { id: "type", start: 0, end: s(2), build: lab(T, 0, (L) => [
        orb([-0.6, 1.1, 0.3], 7.2, -0.55, 0.2, { t: 0, frac: 0.45, ly: -0.3 }),
        orb([-0.4, 1.6, 0], 8.6, -0.2, 0.14, { t: L(k.eliza) - 0.2, frac: 0.42, v: 0.4 }),
        orb(CEN, 11.5, 0.12, 0.1, { t: L(s(2)), frac: 0.4, v: 0.3 }),
      ]) },
      { id: "doctor", start: s(2), end: s(3), trans: "dip", build: lab(T, s(2), (L) => [
        orb([-0.6, 1.2, 0], 8.5, 0.25, 0.22, { t: 0, frac: 0.42 }),
        orb([-0.1, 2.0, 0], 10.5, -0.12, 0.1, { t: L(s(3)) * 0.6, frac: 0.4, v: 0.5 }),
        orb(CEN, 11.5, -0.3, 0.08, { t: L(s(3)), frac: 0.4, v: 0.3 }),
      ]) },
      { id: "reflect", start: s(3), end: s(4), trans: "whip", build: lab(T, s(3), (L) => [
        orb(CEN, 10.5, -0.5, 0.12, { t: 0, frac: 0.4 }),
        orb([0.6, 1.9, 0], 9.2, 0.15, 0.1, { t: L(s(4)), frac: 0.4, v: 0.3 }),
      ]) },
      { id: "swap", start: s(4), end: s(5), trans: "pulse", build: lab(T, s(4), (L) => [
        orb([0.9, 2.1, 0], 10.5, 0.7, 0.08, { t: 0, frac: 0.4 }),
        orb(PANE, 7.0, 0.35, 0.06, { t: L(k.swapped) + 0.5, frac: 0.4, v: 0.3 }),
        orb(PANE, 6.4, 0.05, 0.05, { t: L(s(5)), frac: 0.4, v: 0.2 }),
      ]) },
      { id: "hollow", start: s(5), end: s(6), trans: "cut", build: lab(T, s(5), (L) => [
        orb(PANE, 7.4, 0.2, 0.06, { t: 0, frac: 0.4 }),
        orb([1.2, 1.85, -0.3], 6.6, 1.25, 0.05, { t: L(k.nothing) + 0.2, frac: 0.4, v: 0.4 }),
        orb([1.0, 1.85, -0.3], 7.8, 1.5, 0.1, { t: L(s(6)), frac: 0.4, v: 0.2 }),
      ]) },
      { id: "heard", start: s(6), end: s(8), trans: "dip", build: lab(T, s(6), (L) => [
        orb([-0.3, 2.0, 0], 8.5, -0.1, 0.1, { t: 0, frac: 0.4 }),
        orb(CEN, 11.5, 0.3, 0.1, { t: L(s(7)), frac: 0.4, v: 0.4 }),
        orb([0.8, 1.9, -0.5], 10.0, 0.62, 0.08, { t: L(s(8)), frac: 0.4, v: 0.3 }),
      ]) },
      { id: "end", start: s(8), end: T.total, trans: "dip", build: lab(T, s(8), (L) => [
        orb(PANE, 8.0, 0.2, 0.08, { t: 0, frac: 0.4 }),
        orb([0.1, 1.8, 0], 15.5, 0.0, 0.16, { t: L(s(9)), frac: 0.38, v: 0.3 }),
        orb([-0.3, 1.2, 0.2], 11.5, -0.22, 0.12, { t: L(T.total), frac: 0.4, v: 0 }),
      ]) },
    ];
  },
  overlay: ({ t, T }) => {
    const s = (i: number) => T.sentence(i); const o = { accent: TEAL };
    return (
      <>
        {kin(t, "*1966*", s(0).s + 0.3, s(0).e + 0.2, { ...o, key: "a", size: 190 })}
        {kin(t, "Joseph\n*Weizenbaum*", s(1).s + 0.8, s(1).e + 0.1, { ...o, key: "b", size: 110 })}
        {kin(t, "Reflects your\n*own words*", s(2).s + 1.1, s(2).e - 0.4, { ...o, key: "c", size: 100 })}
        {kin(t, "Words in.\n*Question* out.", s(3).s + 0.3, s(3).e + 0.1, { ...o, key: "d", size: 100 })}
        {kin(t, "Match.\n*Swap.*", s(4).s + 0.2, s(4).e + 0.1, { ...o, key: "e", size: 150 })}
        {kin(t, "Understood\n*nothing*", s(5).s + 0.2, s(5).e + 0.1, { ...o, key: "f", size: 120 })}
        {kin(t, "People felt\n*heard*", s(6).s + 0.2, s(6).e + 0.1, { ...o, key: "g", size: 120 })}
        {kin(t, "The *ELIZA*\neffect", s(7).s + 0.2, s(7).e + 0.1, { ...o, key: "h", size: 130 })}
        {kin(t, "Smooth is not\n*proof*", s(8).s + 0.2, s(8).e + 0.1, { ...o, key: "i", size: 120 })}
        {kin(t, "*Worth*\nremembering", s(9).s + 0.2, s(9).e - 0.2, { ...o, key: "j", size: 110, color: C.cream })}
      </>
    );
  },
};
