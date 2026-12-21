import React from "react";
import { C, FONT_MONO, FONT_SANS } from "../../components/brand/tokens";
import { easeOutCubic, inv, win } from "../../components/core/math";
import type { CamKey } from "../../components/core/camera";
import { FilmDef, OverlayCtx, Script, ShotDef, Timeline, Transition } from "../kit/types";
import { getTiming } from "../kit/timing";
import { PAL, SceneFn, camLine, camPath, shotOf, at, S } from "../kit/props/film-l02-kit";
import * as A from "../kit/props/film-l02-scenes-a";
import * as B from "../kit/props/film-l02-scenes-b";
import * as C1 from "../kit/props/film-l02-scenes-c1";
import * as C2 from "../kit/props/film-l02-scenes-c2";
import * as C3 from "../kit/props/film-l02-scenes-c3";
import script from "../scripts/l02.json";

const ACCENT = C.orange;
const sc = script as unknown as Script;
const chapters = (script as unknown as { chapters: { title: string; firstSentence: number }[] }).chapters;
const timing = getTiming(sc);

type CamFn = (D: number) => CamKey[];
const P = camPath;
/** expand one scene into several shots: bounds are absolute seconds (n+1 values), one camera + transition per shot */
function seq(id: string, scene: SceneFn, bounds: number[], cams: CamFn[], trans: (Transition | undefined)[] = [], fog = 0.02): ShotDef[] {
  return cams.map((cam, i) => ({ id: `${id}-${i}`, start: bounds[i], end: bounds[i + 1], trans: trans[i], build: shotOf(scene, cam, bounds[i + 1] - bounds[i], fog) }));
}

export const film: FilmDef = {
  id: "l02", date: "2027-01-17", slug: "The-Computer-Inside-Your-Browser-Tab", title: sc.title, format: "long", accent: ACCENT, script: sc, timing,
  music: () => ({ bpm: 84, root: 40, mode: "dorian", seed: 17, hits: [], ticks: [] }),
  shots: (T: Timeline): ShotDef[] => {
    const st = (i: number) => T.start(i); const w = (p: string, i: number, n = 0) => at(T, p, i, n) - 0.1;
    const out: ShotDef[] = [];
    // ---- intro
    out.push(...seq("tab", A.sceneTab, [0, st(1), st(3), st(4)], [
      (D) => P(D, { a: 0.7, r: 3.4, h: 0.1, look: [0, -0.1, 0], fov: 24 }, { a: 0.15, r: 10.5, h: 0.7, look: [0, -0.4, 0], fov: 30 }),
      (D) => P(D, { a: -0.6, r: 10, h: 0.9, look: [0, -0.4, 0] }, { a: 0.35, r: 9, h: 0.5, look: [0, -0.4, 0] }),
      (D) => P(D, { a: 0.6, r: 7.0, h: 0.3, look: [0, -0.2, -0.5] }, { a: -0.2, r: 12, h: 1.4, look: [0, -0.2, -0.8], fov: 34, roll: 0.04 }),
    ], [undefined, "pulse", "whip"], 0.02));
    out.push(...seq("desk", A.sceneDesk, [st(4), w("file manager", 4), w("trash can", 4), st(5), st(6), st(7)], [
      (D) => camLine(D, [-8.5, 0.5, 7.5], [-6, 0.4, 0], [-2, 0.2, 7], [-2.5, 0, 0], 30),
      (D) => camLine(D, [-1, 0.4, 7], [0.5, 0.2, 0], [4, 0.3, 7], [4.5, 0.2, 0], 30),
      (D) => camLine(D, [3, 0.5, 7], [5, 0.3, 0], [9, 0.8, 6.5], [7.4, 0.3, 0], 30),
      (D) => camLine(D, [3, 1.2, 7], [0, 0, -5], [5.5, 2.8, 17], [0, 0, -9], 34, 38),
      (D) => camLine(D, [3.5, 2, 13], [0, 0, 0], [0, 0.1, 9.4], [0, 0.1, 0], 32, 34),
    ], ["whip", "whip", "cut", "dip", "pulse"], 0.03));
    // ---- chapter 1: what counts as an OS
    out.push(...seq("chip", A.sceneChipVoid, [st(7), w("sits between", 8), w("everything else", 8), st(9)], [
      (D) => P(D, { a: 0.5, r: 7, h: 1.8, look: [0, -0.7, 0] , fov: 30 }, { a: 0.15, r: 5.8, h: 1.2, look: [0, -0.6, 0] }),
      (D) => P(D, { a: -0.5, r: 9, h: 2.5, look: [0, 0.1, 0] }, { a: 0.4, r: 8.5, h: 3, look: [0, 0.1, 0] }),
      (D) => P(D, { a: 0.3, r: 10, h: 4, look: [0, 1.0, 0], fov: 34 }, { a: -0.3, r: 9, h: 5.5, look: [0, 1.0, 0], fov: 34 }),
    ], ["dip", "cut", "pulse"], 0.025));
    out.push(...seq("share", A.sceneShare, [st(9), st(10), w("dozens of programs", 10), st(11), st(12), w("read what", 12), st(13), st(14)], [
      (D) => P(D, { a: 0.6, r: 11, h: 5, look: [0, 0, 0] }, { a: 0.2, r: 9, h: 4, look: [0, 0.2, 0] }),
      (D) => P(D, { a: -0.4, r: 8, h: 3.2, look: [0, 0.3, 0] }, { a: 0.4, r: 6.5, h: 2.2, look: [0, 0.3, 0] }),
      (D) => P(D, { a: 0.9, r: 9, h: 2.5, look: [0, 0.4, 0] }, { a: 1.5, r: 8, h: 1.5, look: [0, 0.4, 0] }),
      (D) => P(D, { a: 0.2, r: 12, h: 11, look: [0, 0, 0] }, { a: 0.6, r: 11, h: 8.5, look: [0, 0, 0] }),
      (D) => P(D, { a: 0.0, r: 9.5, h: 2.0, look: [-1, 0.8, 0] }, { a: 0.3, r: 8.5, h: 2.2, look: [-1, 0.8, 0] }),
      (D) => P(D, { a: -0.7, r: 9, h: 3, look: [1, 0.8, 0] }, { a: -0.2, r: 8, h: 2.4, look: [1, 0.8, 0] }),
      (D) => P(D, { a: 0, r: 9, h: 1.5, look: [0, 0.4, 0] }, { a: 0, r: 7.6, h: 0.9, look: [0, 0.3, 0], fov: 30 }),
    ], ["cut", "whip", "cut", "pulse", "cut", "whip", "pulse"], 0.025));
    out.push(...seq("kernel", A.sceneKernel, [st(14), st(15), st(16), st(18), w("inside a sandbox", 18), st(19)], [
      (D) => P(D, { a: 0.5, r: 11, h: -0.3, look: [0, -1.0, 0], fov: 34 }, { a: -0.3, r: 10, h: 0.8, look: [0, -0.8, 0], fov: 34 }),
      (D) => P(D, { a: 0.1, r: 11, h: 0.0, look: [0, 0.5, 0], fov: 34 }, { a: 0.1, r: 12, h: 3.5, look: [0, 2.6, 0], fov: 34 }),
      (D) => P(D, { a: 0.3, r: 14, h: 3, look: [0, 0.5, 0], fov: 36 }, { a: 0.0, r: 15, h: 3.5, look: [0, 0.8, 0], fov: 36 }),
      (D) => P(D, { a: -0.5, r: 13, h: 5, look: [0, 1, 0], fov: 34 }, { a: -0.9, r: 11, h: 3, look: [0, 1.8, 0], fov: 34 }),
      (D) => P(D, { a: 0.8, r: 12, h: 2, look: [0, 0.5, 0], fov: 34 }, { a: 0.1, r: 15, h: 4, look: [0, 0.5, 0], fov: 34 }),
    ], ["pulse", "cut", "flash", "whip", "cut"], 0.02));
    out.push(...seq("imit", A.sceneImitation, [st(19), st(20), st(21)], [
      (D) => P(D, { a: 0, r: 12, h: 1.2, look: [0, 0.3, 0] }, { a: 0.12, r: 10.5, h: 1.0, look: [0, 0.3, 0] }),
      (D) => P(D, { a: -0.5, r: 10, h: 1.5, look: [0, 0.3, 0] }, { a: 0.3, r: 11, h: 1.8, look: [0, 0.3, 0] }),
    ], ["whip", "cut"], 0.025));
    // ---- chapter 2: windows, processes and scheduling
    out.push(...seq("concepts", B.sceneConcepts, [st(21), st(22), st(24)], [
      (D) => P(D, { a: 0.2, r: 11, h: 1.2, look: [0, 0.2, 0] }, { a: -0.1, r: 9.2, h: 1.0, look: [0, 0.2, 0] }),
      (D) => P(D, { a: -0.3, r: 10, h: 1.8, look: [0, 0.1, 0] }, { a: 0.35, r: 7.5, h: 1.0, look: [0, 0, 0] }),
    ], ["dip", "whip"], 0.025));
    out.push(...seq("sched", B.sceneScheduler, [st(24), w("hands out", 25), st(26), st(27)], [
      (D) => P(D, { a: 0.3, r: 11, h: 5, look: [0, 0, 0] }, { a: 0.9, r: 10, h: 4, look: [0, 0, 0] }),
      (D) => P(D, { a: 1.4, r: 9, h: 2, look: [0, 0.2, 0] }, { a: 2.2, r: 9, h: 2.5, look: [0, 0.2, 0] }),
      (D) => P(D, { a: 0.0, r: 12, h: 6.5, look: [0, 0, 0] }, { a: 0.6, r: 8.5, h: 9, look: [0, 0, 0] }),
    ], ["cut", "whip", "pulse"], 0.02));
    out.push(...seq("anat", B.sceneAnatomy, [st(27), st(28), st(29)], [
      (D) => P(D, { a: 0.0, r: 8.5, h: 0.8, look: [0, 0.15, 0] }, { a: 0.2, r: 7.5, h: 0.5, look: [0, 0.15, 0] }),
      (D) => P(D, { a: -0.35, r: 10.5, h: 0.8, look: [0, 0.3, -0.5], fov: 34 }, { a: 0.35, r: 9.8, h: 1.0, look: [0, 0.3, -0.5], fov: 34 }),
    ], ["whip", "cut"], 0.025));
    out.push(...seq("zorder", B.sceneZOrder, [st(29), st(30), st(31)], [
      (D) => P(D, { a: 0.45, r: 9, h: 1.5, look: [0.5, 0.3, -0.3] }, { a: 0.2, r: 8, h: 1.2, look: [0.5, 0.3, -0.3] }),
      (D) => P(D, { a: 0.1, r: 9, h: 2.2, look: [0.5, 0.3, -0.3] }, { a: 0.6, r: 8.5, h: 1.4, look: [0.5, 0.3, -0.3] }),
    ], ["whip", "cut"], 0.025));
    out.push(...seq("ledger", B.sceneLedger, [st(31), st(32), st(33)], [
      (D) => P(D, { a: 0, r: 11.8, h: 0.6, look: [-0.3, 0.2, 0] }, { a: 0.1, r: 11, h: 0.6, look: [-0.3, 0.2, 0] }),
      (D) => P(D, { a: 0.2, r: 10.5, h: 0.4, look: [0, 0.2, 0] }, { a: -0.2, r: 9.2, h: 0.8, look: [0, 0.2, 0] }),
    ], ["cut", "pulse"], 0.025));
    // ---- chapter 3: a desktop inside a tab
    out.push(...seq("dwin", B.sceneDataWindow, [st(33), st(34), st(35), st(36), st(37), st(38)], [
      (D) => P(D, { a: 0.3, r: 10.5, h: 0.8, look: [0, 0.1, 0] }, { a: 0.05, r: 9.5, h: 0.6, look: [0, 0.1, 0] }),
      (D) => P(D, { a: -0.2, r: 7.5, h: 0.5, look: [-1, 0.1, 0] }, { a: 0.3, r: 6.6, h: 0.5, look: [-1.2, 0.2, 0] }),
      (D) => P(D, { a: 0.1, r: 10.5, h: 0.8, look: [0.6, 0.1, 0] }, { a: -0.25, r: 9.6, h: 0.9, look: [0.8, 0.1, 0] }),
      (D) => camLine(D, [-3, 0.4, 9], [-0.5, 0.1, 0], [1.5, 0.4, 8.6], [0.6, 0.1, 0], 32),
      (D) => P(D, { a: 0.3, r: 9, h: 1.0, look: [0.5, 0.1, 0] }, { a: 0.6, r: 8, h: 1.3, look: [0.5, 0.1, 0] }),
    ], ["dip", "cut", "whip", "cut", "pulse"], 0.025));
    out.push(...seq("zst", B.sceneZStack, [st(38), w("focus a window", 39), st(40), st(41), st(42)], [
      (D) => P(D, { a: 0.15, r: 11.5, h: 1.4, look: [0, 0.2, 0] }, { a: -0.2, r: 10.5, h: 1.2, look: [0, 0.2, 0] }),
      (D) => P(D, { a: -0.15, r: 8, h: 0.9, look: [-2, 0.5, 0.3] }, { a: 0.2, r: 7, h: 0.8, look: [-2, 0.5, 0.3] }),
      (D) => P(D, { a: 0.9, r: 10, h: 1.5, look: [0, 0, 0.5] }, { a: 1.25, r: 10, h: 1.2, look: [0, 0, 0.5] }),
      (D) => P(D, { a: 1.25, r: 10, h: 1.2, look: [0, 0, 0.5] }, { a: 2.3, r: 10, h: 2.2, look: [0, 0, 0.5] }),
    ], ["whip", "cut", "pulse", "cut"], 0.025));
    const snapL = B.makeSnap({ events: (TT) => [{ t: TT.sentence(43).s + 2.9, side: "right" }, { t: TT.sentence(44).s + 1.6, side: "free" }, { t: at(TT, "on release", 44), side: "left" }], startAbs: (TT) => TT.sentence(42).s });
    out.push(...seq("snap", snapL, [st(42), st(43), st(44), w("on release", 44), st(45)], [
      (D) => P(D, { a: 0.3, r: 15, h: 1.2, look: [1.5, 0, 0] }, { a: 0.1, r: 13.5, h: 0.9, look: [1.5, 0, 0] }),
      (D) => P(D, { a: -0.3, r: 15, h: 1.2, look: [1.5, 0, 0] }, { a: -0.05, r: 13.5, h: 0.7, look: [1.5, 0, 0] }),
      (D) => P(D, { a: 0.5, r: 9, h: 0.5, look: [-1.5, 0, 0] }, { a: 0.25, r: 8.3, h: 0.4, look: [-1.8, 0, 0] }),
      (D) => P(D, { a: -0.2, r: 14.5, h: 1.5, look: [1.2, 0, 0] }, { a: 0.1, r: 13, h: 1.2, look: [1.2, 0, 0] }),
    ], ["dip", "whip", "cut", "pulse"], 0.025));
    // ---- chapter 4: a filesystem in storage
    out.push(...seq("store", C1.sceneStorage, [st(45), st(46), st(48), st(49), st(50), st(51)], [
      (D) => P(D, { a: 0.2, r: 9.5, h: 0.8, look: [0, 0.1, 0] }, { a: -0.1, r: 8.2, h: 0.6, look: [0, 0.1, 0] }),
      (D) => camLine(D, [-5, 0.8, 9], [-3.8, 0.2, 0], [2.5, 0.6, 9.5], [1.5, 0, -1], 32),
      (D) => P(D, { a: 0.3, r: 8, h: 0.6, look: [0, -0.1, 0] }, { a: -0.2, r: 7, h: 0.3, look: [0, -0.1, 0] }),
      (D) => P(D, { a: -0.4, r: 6.5, h: 0.4, look: [0, 0, 0] }, { a: 0.3, r: 6.2, h: 0.4, look: [0, 0, 0] }),
      (D) => P(D, { a: 0.1, r: 8.5, h: 0.5, look: [0, 0, 0] }, { a: 0.0, r: 7.5, h: 0.4, look: [0, 0, 0] }),
    ], ["dip", "whip", "pulse", "cut", "whip"], 0.025));
    const fsGen = C1.makeFS({ tint: PAL.violet, accent: PAL.cyan, bin: true, backups: false, ev: (TT) => ({ grow: TT.sentence(51).s, pulse: TT.sentence(53).s + 0.2, move: at(TT, "change one parent", 55) - 0.3, loop: at(TT, "inside itself", 57) - 0.2, block: TT.sentence(58).s + 0.5, trash: TT.sentence(59).s + 1.4, restore: 1e9 }) });
    out.push(...seq("fs", fsGen, [st(51), st(52), st(54), st(56), st(58), st(59), st(61)], [
      (D) => P(D, { a: 0, r: 12, h: 0.5, look: [0, 0.6, 0] }, { a: 0.1, r: 13.5, h: 1.0, look: [0, 0.6, 0] }),
      (D) => camLine(D, [-3, 1.2, 10.5], [-2, 0.5, 0], [3, 1.0, 10.5], [2.5, 0.5, 0], 32),
      (D) => P(D, { a: -0.1, r: 10, h: 0.8, look: [-0.5, 0.4, 0] }, { a: 0.2, r: 9, h: 0.6, look: [-0.5, 0.4, 0] }),
      (D) => P(D, { a: 0.2, r: 9, h: 0.4, look: [-3.5, 0.3, 0] }, { a: -0.1, r: 8, h: 0.3, look: [-3.8, 0.3, 0] }),
      (D) => P(D, { a: -0.3, r: 8, h: 0.3, look: [-4.5, -0.4, 0] }, { a: 0.1, r: 7.5, h: 0.2, look: [-4.5, -0.4, 0] }),
      (D) => camLine(D, [1, 0.5, 12], [1, 0, 0], [4, -0.2, 9], [4.5, -1.4, 0], 32),
    ], ["cut", "whip", "pulse", "whip", "cut", "pulse"], 0.025));
    out.push(...seq("scan", C1.makeScan({ start: (TT) => TT.sentence(61).s, scan: (TT) => TT.sentence(61).s + 1.2, labels: ["a", "b", "c", "d", "e", "f"], replace: false, broken: 3 }), [st(61), st(62)], [
      (D) => P(D, { a: 0.2, r: 10.5, h: 0.6, look: [0, 0.2, 0] }, { a: -0.2, r: 9.5, h: 0.5, look: [0, 0.2, 0] }),
    ], ["pulse"], 0.025));
    // ---- chapter 5: how FoundyOS does it (an honest illustration)
    out.push(...seq("fhero", C2.sceneFoundyHero, [st(62), st(63), st(64), st(65)], [
      (D) => P(D, { a: 0.5, r: 11, h: 1.0, look: [0, 0, 0] }, { a: 0.15, r: 10, h: 0.7, look: [0, 0, 0] }),
      (D) => P(D, { a: -0.3, r: 11, h: 1.2, look: [0, 0, 0] }, { a: 0.1, r: 9.8, h: 0.8, look: [0, 0, 0] }),
      (D) => P(D, { a: 0.2, r: 10, h: 0.8, look: [0.4, 0, 0] }, { a: -0.1, r: 9, h: 0.6, look: [0.4, 0, 0] }),
    ], ["dip", "cut", "pulse"], 0.025));
    out.push(...seq("ffield", C2.sceneFoundyFields, [st(65), w("stacking number", 65), st(66)], [
      (D) => P(D, { a: 0.3, r: 11, h: 0.8, look: [0.2, 0.1, 0] }, { a: 0, r: 10, h: 0.6, look: [0.2, 0.1, 0] }),
      (D) => P(D, { a: -0.3, r: 9, h: 0.6, look: [1, 0, 0] }, { a: 0.2, r: 8, h: 0.5, look: [1, 0, 0] }),
    ], ["whip", "cut"], 0.025));
    out.push(...seq("ffocus", C2.sceneFoundyFocus, [st(66), w("so the newest", 66), st(67)], [
      (D) => P(D, { a: 0.5, r: 9, h: 1.5, look: [0.5, 0, 0] }, { a: 0.1, r: 8, h: 0.8, look: [0.5, 0, 0] }),
      (D) => P(D, { a: -0.3, r: 8, h: 0.8, look: [0.8, 0, 0] }, { a: 0.3, r: 7.5, h: 0.9, look: [0.8, 0, 0] }),
    ], ["whip", "cut"], 0.025));
    const snapF = B.makeSnap({ events: (TT) => [{ t: TT.sentence(67).s + 4.2, side: "left" }, { t: TT.sentence(68).s + 2.6, side: "right" }, { t: TT.sentence(68).s + 5.6, side: "free" }], startAbs: (TT) => TT.sentence(67).s, band: true, restore: true, tint: PAL.cyan });
    out.push(...seq("fsnap", snapF, [st(67), w("a preview shows", 67), st(68), w("snapping again", 68), st(69)], [
      (D) => P(D, { a: 0.3, r: 15, h: 1.2, look: [1.5, 0, 0] }, { a: 0.1, r: 13.5, h: 0.9, look: [1.5, 0, 0] }),
      (D) => P(D, { a: 0.55, r: 9.5, h: 0.5, look: [-2.5, 0, 0] }, { a: 0.3, r: 8.5, h: 0.4, look: [-2.8, 0, 0] }),
      (D) => P(D, { a: -0.3, r: 15, h: 1.2, look: [1.5, 0, 0] }, { a: -0.05, r: 13.5, h: 0.7, look: [1.5, 0, 0] }),
      (D) => P(D, { a: -0.2, r: 14.5, h: 1.5, look: [1.2, 0, 0] }, { a: 0.1, r: 13, h: 1.2, look: [1.2, 0, 0] }),
    ], ["dip", "cut", "whip", "pulse"], 0.025));
    const fsF = C1.makeFS({ tint: PAL.cyan, accent: PAL.cyan, bin: true, backups: true, ev: (TT) => { const tr = TT.sentence(70).s + 2.6; return { grow: TT.sentence(69).s, pulse: TT.sentence(69).s + 2.6, move: 1e9, loop: TT.sentence(70).s + 0.0, block: TT.sentence(70).s + 1.6, trash: tr, restore: Math.max(at(TT, "restoring something", 70), tr + 2.0) }; } });
    out.push(...seq("ffs", fsF, [st(69), S(T, 69) + 3.3, st(70), at(T, "restoring something", 70) - 0.1, st(71)], [
      (D) => P(D, { a: 0, r: 12.5, h: 0.8, look: [0, 0.4, 0] }, { a: 0.1, r: 13.5, h: 1.0, look: [0, 0.4, 0] }),
      (D) => camLine(D, [-6, 0.5, 9], [-5, -1.5, 0], [0, 0.6, 11], [0, 0.4, 0], 32),
      (D) => P(D, { a: 0.2, r: 9, h: 0.4, look: [-3.5, 0.3, 0] }, { a: -0.1, r: 8, h: 0.3, look: [-4.2, -0.3, 0] }),
      (D) => camLine(D, [1, 0.5, 12], [1, 0, 0], [4, -0.2, 9], [4.5, -1.4, 0], 32),
    ], ["cut", "whip", "pulse", "cut"], 0.025));
    const scanF = C1.makeScan({ start: (TT) => TT.sentence(71).s, scan: (TT) => at(TT, "checked separately", 71) - 0.4, labels: ["part A", "part B", "part C", "part D", "part E", "part F"], replace: true, broken: 3 });
    out.push(...seq("fscan", scanF, [st(71), w("checked separately", 71), w("one damaged part", 71), st(72)], [
      (D) => P(D, { a: 0.2, r: 10.5, h: 0.6, look: [0, 0.2, 0] }, { a: -0.1, r: 9.5, h: 0.5, look: [0, 0.2, 0] }),
      (D) => P(D, { a: -0.3, r: 9.5, h: 0.5, look: [0, 0.2, 0] }, { a: 0.3, r: 8.5, h: 0.5, look: [0.5, 0.2, 0] }),
      (D) => P(D, { a: 0.1, r: 11, h: 1.2, look: [0, 0.2, 0] }, { a: 0.0, r: 9.5, h: 0.8, look: [0, 0.2, 0] }),
    ], ["dip", "whip", "cut"], 0.025));
    out.push(...seq("calc", C2.sceneCalc, [st(72), st(73), w("recursive parser", 73), st(74)], [
      (D) => P(D, { a: 0.1, r: 9, h: 0.8, look: [0, 0.4, 0] }, { a: -0.2, r: 8, h: 0.6, look: [0, 0.4, 0] }),
      (D) => P(D, { a: 0, r: 13.5, h: 0.8, look: [-0.3, 0.3, 0] }, { a: 0.2, r: 12.5, h: 0.8, look: [-0.3, 0.3, 0] }),
      (D) => P(D, { a: -0.2, r: 13.5, h: 1.2, look: [-0.2, 0.4, 0] }, { a: 0.2, r: 12, h: 1.0, look: [-0.2, 0.4, 0] }),
    ], ["whip", "cut", "pulse"], 0.025));
    out.push(...seq("mon", C2.sceneMonitor, [st(74), w("earlier version", 74), st(75)], [
      (D) => P(D, { a: 0.3, r: 10, h: 0.8, look: [1, 0, 0] }, { a: 0, r: 9, h: 0.6, look: [1, 0, 0] }),
      (D) => P(D, { a: -0.2, r: 11.5, h: 0.8, look: [-0.5, 0, 0] }, { a: 0.1, r: 10.5, h: 0.6, look: [-0.5, 0, 0] }),
    ], ["whip", "cut"], 0.025));
    out.push(...seq("off", C2.sceneOffline, [st(75), w("offline", 75), w("no accounts", 75), st(76)], [
      (D) => P(D, { a: 0.3, r: 11, h: 1, look: [1, 0, 0] }, { a: 0, r: 10, h: 0.8, look: [1, 0, 0] }),
      (D) => P(D, { a: -0.3, r: 10.5, h: 0.8, look: [1.5, 0, 0] }, { a: 0.2, r: 9.5, h: 0.8, look: [1.5, 0, 0] }),
      (D) => P(D, { a: 0.1, r: 11, h: 1.2, look: [1, 0, 0] }, { a: 0.0, r: 10, h: 0.8, look: [1, 0, 0] }),
    ], ["whip", "cut", "pulse"], 0.025));
    // ---- chapter 6: what it cannot do
    out.push(...seq("wall", C3.sceneWall, [st(76), w("cannot touch", 77), st(78), st(79), w("eight small", 79), st(80)], [
      (D) => P(D, { a: 0.3, r: 13, h: 1.5, look: [0, 0.3, -1] }, { a: 0, r: 12, h: 1.3, look: [0, 0.3, -1] }),
      (D) => camLine(D, [-1, 0.8, 9], [0.8, 0, -2], [2, 0.5, 5], [3.5, -0.5, -4], 32),
      (D) => camLine(D, [-4, 1.8, 8], [-1, 0.3, -5], [2, 1.2, 6], [-0.5, 0.3, -5], 32),
      (D) => P(D, { a: 0.15, r: 8, h: 0.8, look: [-0.4, 0.5, 2.2] }, { a: -0.15, r: 7.2, h: 0.7, look: [-0.4, 0.5, 2.2] }),
      (D) => P(D, { a: 0, r: 8, h: 0.4, look: [0, -0.6, 2.2] }, { a: 0.1, r: 7.4, h: 0.3, look: [0, -0.6, 2.2] }),
    ], ["dip", "cut", "whip", "pulse", "cut"], 0.02));
    out.push(...seq("model", C3.sceneModel, [st(80), st(81), st(82)], [
      (D) => P(D, { a: 0.4, r: 9, h: 2.5, look: [0, 0.4, 0] }, { a: 1.2, r: 8, h: 1.6, look: [0, 0.4, 0] }),
      (D) => P(D, { a: 1.6, r: 8, h: 1.2, look: [0, 0.4, 0] }, { a: 2.6, r: 7.2, h: 1.0, look: [0, 0.4, 0] }),
    ], ["pulse", "whip"], 0.025));
    out.push(...seq("small", C3.sceneMakeSmall, [st(82), st(83), st(84), st(85), st(86)], [
      (D) => camLine(D, [0, 2, 6], [0, 1.5, -8], [0, 3, 16], [0, 1.5, -8], 34),
      (D) => P(D, { a: 0, r: 10, h: 0.6, look: [0, 0.2, 0] }, { a: 0.1, r: 9.5, h: 0.6, look: [0, 0.2, 0] }),
      (D) => camLine(D, [0, 0.6, 9], [0, 0.2, 0], [0.5, 0.4, 6.5], [0, 0.2, 0], 30),
      (D) => P(D, { a: 0.3, r: 6.5, h: 0.5, look: [0, 0.2, 0] }, { a: -0.4, r: 5.5, h: 0.4, look: [0, 0.2, 0] }),
    ], ["dip", "whip", "cut", "pulse"], 0.02));
    out.push(...seq("final", C3.sceneFinal, [st(86), st(87), st(88)], [
      (D) => camLine(D, [0.5, 0.4, 4.0], [0, 0.1, 0], [0, 1.2, 16], [0, 0.1, 0], 32, 34),
      (D) => P(D, { a: 0.3, r: 13, h: 1.4, look: [0, 0.2, 0] }, { a: -0.3, r: 11.5, h: 1.0, look: [0, 0.2, 0] }),
    ], ["dip", "cut"], 0.02));
    out.push(...seq("end", C3.sceneEnd, [st(88), T.total], [
      (D) => camLine(D, [0, 0.2, 10], [0, 0, 0], [0, 0.15, 7.6], [0, 0, 0], 30),
    ], ["dip"], 0.02));
    return out;
  },
  overlay: (c) => <Overlay {...c} />,
};

/* ---------- overlay: kinetic text + chapter cards (kept above y = 0.78 h so the lower-third captions stay clear) ---------- */
const Kin: React.FC<{ t: number; a: number; b: number; text: string; fmt: OverlayCtx["fmt"]; y?: number; size?: number; color?: string; sub?: string }> = ({ t, a, b, text, fmt, y = 0.045, size = 84, color = C.cream, sub }) => {
  const k = win(t, a, a + 0.28, b - 0.25, b); if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: fmt.h * y, textAlign: "center", fontFamily: FONT_SANS, fontWeight: 900, fontSize: size, letterSpacing: -size * 0.03, color, opacity: k, transform: `translateY(${(1 - easeOutCubic(k)) * 26}px)`, textShadow: "0 6px 34px rgba(0,0,0,.7)" }}>
      {text}<span style={{ color: ACCENT }}>.</span>
      {sub ? <div style={{ fontSize: size * 0.3, fontWeight: 700, letterSpacing: 0, color: PAL.cyan, marginTop: 6 }}>{sub}</div> : null}
    </div>
  );
};

const ChapterCard: React.FC<{ t: number; T: Timeline; fmt: OverlayCtx["fmt"] }> = ({ t, T, fmt }) => {
  const cards = chapters.map((ch, i) => ({ ch, i, s: T.sentence(ch.firstSentence).s + 0.15 }));
  const hit = cards.find((x) => t >= x.s && t < x.s + 3.4); if (!hit) return null;
  const u = t - hit.s; const k = win(u, 0, 0.5, 2.8, 3.4);
  return (
    <div style={{ position: "absolute", left: fmt.w * 0.06, top: fmt.h * 0.075, opacity: k, transform: `translateX(${(1 - easeOutCubic(Math.min(1, u / 0.6))) * -60}px)`, fontFamily: FONT_SANS, color: C.cream, textShadow: "0 4px 24px rgba(0,0,0,.75)" }}>
      <div style={{ fontFamily: FONT_MONO, fontSize: 26, letterSpacing: 5, color: ACCENT, fontWeight: 700 }}>CHAPTER {hit.i + 1} OF {chapters.length}</div>
      <div style={{ width: 70 + 220 * Math.min(1, u / 0.9), height: 4, background: `linear-gradient(90deg, ${PAL.violet}, ${PAL.cyan})`, margin: "10px 0 12px", borderRadius: 2 }} />
      <div style={{ fontSize: 58, fontWeight: 900, letterSpacing: -1.5, maxWidth: fmt.w * 0.62, lineHeight: 1.05 }}>{hit.ch.title}</div>
    </div>
  );
};

const Overlay: React.FC<OverlayCtx> = ({ t, T, fmt }) => {
  const s = (i: number) => T.sentence(i);
  const f = (p: string, i: number) => at(T, p, i);
  return (
    <>
      <Kin t={t} a={f("web page", 0) - 0.1} b={s(0).e + 0.2} text="A web page" fmt={fmt} size={96} />
      <Kin t={t} a={s(1).s} b={s(1).e + 0.15} text="No installer" fmt={fmt} />
      <Kin t={t} a={s(2).s} b={s(2).e + 0.15} text="No download" fmt={fmt} />
      <Kin t={t} a={s(3).s} b={s(3).e + 0.3} text="Just a tab" fmt={fmt} />
      <Kin t={t} a={s(6).s - 3.2} b={s(7).s - 0.2} text={sc.title} fmt={fmt} y={0.045} size={72} sub="Operating systems, windows and a desktop in a tab" />
      <Kin t={t} a={s(9).s + 0.3} b={s(10).e - 0.1} text="Job one: sharing" fmt={fmt} size={64} color={PAL.cyan} />
      <Kin t={t} a={s(11).s + 0.3} b={s(12).e} text="Job two: protection" fmt={fmt} size={64} color={PAL.cyan} />
      <Kin t={t} a={s(13).s + 0.2} b={s(13).e} text="Job three: something usable" fmt={fmt} size={64} color={PAL.cyan} />
      <Kin t={t} a={s(17).s} b={s(17).e + 0.9} text="Not a kernel" fmt={fmt} size={78} color={PAL.red} />
      <Kin t={t} a={s(21).s + 0.2} b={s(21).e} text="Three ideas" fmt={fmt} size={64} color={PAL.cyan} />
      <Kin t={t} a={s(25).s} b={s(26).e - 0.3} text="Short turns" fmt={fmt} size={64} color={PAL.cyan} />
      <Kin t={t} a={s(29).s + 0.2} b={s(29).e + 0.2} text="Who is on top?" fmt={fmt} size={64} color={PAL.cyan} />
      <Kin t={t} a={s(32).s + 0.2} b={s(32).e} text="Bookkeeping" fmt={fmt} size={64} color={PAL.cyan} />
      <Kin t={t} a={s(38).s + 0.2} b={s(38).e + 0.4} text="A counter" fmt={fmt} size={64} color={PAL.cyan} />
      <Kin t={t} a={s(43).s + 0.3} b={s(43).e} text="Only geometry" fmt={fmt} size={64} color={PAL.cyan} />
      <Kin t={t} a={s(46).s + 0.2} b={s(47).e} text="Not your real disk" fmt={fmt} size={64} color={PAL.cyan} />
      <Kin t={t} a={s(51).s + 0.2} b={s(51).e} text="A filesystem, kept as text" fmt={fmt} size={64} color={PAL.cyan} />
      <Kin t={t} a={s(55).s} b={s(55).e + 0.3} text="Change one parent" fmt={fmt} size={64} color={PAL.cyan} />
      <Kin t={t} a={s(60).s + 0.3} b={s(60).e} text="Trash is a state" fmt={fmt} size={64} color={PAL.cyan} />
      <Kin t={t} a={s(61).s + 0.3} b={s(61).e} text="Check before trusting" fmt={fmt} size={64} color={PAL.cyan} />
      <Kin t={t} a={s(64).s} b={s(64).e + 0.4} text="A browser app, not an operating system" fmt={fmt} size={58} color={PAL.cream} />
      <Kin t={t} a={s(67).s + 0.2} b={s(67).e} text="Sixteen pixels from the edge" fmt={fmt} size={56} color={PAL.cyan} />
      <Kin t={t} a={s(72).s + 0.3} b={s(72).e} text="No eval" fmt={fmt} size={64} color={PAL.cyan} />
      <Kin t={t} a={s(74).s + 0.3} b={s(74).e} text="Only numbers the browser reports" fmt={fmt} size={56} color={PAL.cyan} />
      <Kin t={t} a={s(75).s + 0.3} b={s(75).e} text="Works offline" fmt={fmt} size={64} color={PAL.cyan} />
      <Kin t={t} a={s(77).s + 0.2} b={s(78).e} text="It cannot touch your real files" fmt={fmt} size={58} color={PAL.red} />
      <Kin t={t} a={s(80).s + 0.2} b={s(80).e} text="A small model" fmt={fmt} size={64} color={PAL.cream} />
      <Kin t={t} a={s(85).s + 0.2} b={s(85).e + 0.5} text="Small enough to hold" fmt={fmt} size={64} color={PAL.cream} />
      <ChapterCard t={t} T={T} fmt={fmt} />
    </>
  );
};
