import React from "react";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { Overlay, ledgerWindows } from "./l03.parts.overlay";
import * as A from "./l03.parts.a";
import * as Bb from "./l03.parts.b";
import * as Cc from "./l03.parts.c";
import script from "../scripts/l03.json";

const sc = script as unknown as Script;
const timing = getTiming(sc);
const ACCENT = "#ae9de9";


export const film: FilmDef = {
  id: "l03", date: "2027-01-27", slug: "How-A-Neural-Network-Learns-By-Hand", title: sc.title, format: "long", accent: ACCENT, script: sc, timing,
  music: () => ({ bpm: 84, root: 45, mode: "dorian", seed: 3, hits: [], ticks: [] }),
  grade: { exposure: 1.0, vignette: 0.42, bloom: 0.5, grain: 0.012 },
  shots: (T: Timeline): ShotDef[] => {
    const st = (i: number) => T.start(i);
    const at = (p: string, n = 0) => T.find(p, n).s - 0.1;
    type Row = [string, number, number, (ctx: ShotCtx, a: number, b: number) => ShotInstance, ShotDef["trans"]?];
    const rows: Row[] = [
      ["cold", 0, st(1), A.coldOpen],
      ["digits", st(1), st(2), A.digits, "pulse"],
      ["pullback", st(2), st(3), A.pullback, "dip"],
      ["two3", st(3), st(4), A.two3, "flash"],
      ["wrong", st(4), st(5), A.wrongDial, "pulse"],
      ["tri", st(5), st(6), A.triNodes, "cut"],
      ["weights", st(6), st(7), A.weightsLight, "whip"],
      ["dials", st(7), st(8), A.dials, "pulse"],
      ["neuron", st(8), st(9), A.neuronIn, "flash"],
      ["bias", st(9), st(10), A.bias, "pulse"],
      ["numbers", st(10), st(11), A.numbers, "cut"],
      ["products", st(11), st(13), A.products, "pulse"],
      ["hinge", st(13), st(14), A.hinge, "whip"],
      ["hingepass", st(14), st(15), A.hingePass, "pulse"],
      ["column", st(15), st(16), A.column, "cut"],
      ["layers", st(16), st(17), A.layers, "pulse"],
      ["dialsdim", st(17), st(18), Bb.dialsDim, "dip"],
      ["biasfade", st(18), st(19), Bb.biasFade, "cut"],
      ["hidden", st(19), st(20), Bb.hiddenBloom, "pulse"],
      ["outpulse", st(20), st(21), Bb.outputPulse, "whip"],
      ["gap", st(21), st(22), Bb.gap, "flash"],
      ["ribbon", st(22), st(23), Bb.ribbon, "dip"],
      ["square4", st(23), st(24), Bb.squareFour, "pulse"],
      ["squares", st(24), st(25), Bb.squares, "whip"],
      ["landscape", st(25), st(26), Bb.landscape, "dip"],
      ["hill", st(26), st(27), Bb.hill, "cut"],
      ["feel", st(27), st(28), Bb.feelSlope, "pulse"],
      ["gradarrows", st(28), st(29), Bb.gradientArrows, "cut"],
      ["stepdown", st(29), st(30), Bb.stepDown, "pulse"],
      ["lr", st(30), st(31), Bb.learningRate, "whip"],
      ["dial005", st(31), st(32), Bb.dial005, "pulse"],
      ["blame", st(32), st(33), Cc.blameFlow, "flash"],
      ["outslope", st(33), st(34), Cc.outputSlope, "pulse"],
      ["slopelabel", st(34), st(35), Cc.slopeLabel, "cut"],
      ["weight2", st(35), st(36), Cc.weight2, "pulse"],
      ["chain", st(36), st(37), Cc.chain, "whip"],
      ["minus8", st(37), st(38), Cc.minus8, "pulse"],
      ["dialsturn", st(38), st(39), Cc.dialsTurn, "cut"],
      ["dialsnew", st(39), st(40), Cc.dialsNew, "pulse"],
      ["fwdagain", st(40), st(41), Cc.forwardAgain, "dip"],
      ["lossshrink", st(41), st(42), Cc.lossShrinks, "pulse"],
      ["second", st(42), st(43), Cc.secondStep, "cut"],
      ["loop", st(43), st(44), Cc.loopRing, "flash"],
      ["names", st(44), st(45), Cc.names, "dip"],
      ["lattice", st(45), st(46), Cc.lattice, "pulse"],
      ["examples", st(46), st(47), Cc.examples, "whip"],
      ["mnist", st(47), at("networks can"), Cc.mnistWall, "dip"],
      ["sharpen", at("networks can"), st(48), Cc.digitSharpen, "pulse"],
      ["overfit", st(48), st(49), Cc.overfit, "whip"],
      ["heldout", st(49), st(50), Cc.heldout, "pulse"],
      ["dip", st(50), st(51), Cc.dip, "dip"],
      ["rise", st(51), st(52), Cc.rise, "cut"],
      ["wordmark", st(52), st(53), Cc.wordmark, "pulse"],
      ["finale", st(53), T.total, Cc.finale, "dip"],
    ];
    const LW = ledgerWindows(T);
    /** vertical lift for shots whose formula labels would otherwise sit in the caption band */
    const lift: Record<string, number> = { hidden: -0.8, outpulse: -0.6, fwdagain: -0.7, products: -0.5 };
    /** shots under the right-hand ledger: slide the picture left and pull back a little so the hero stays clear of it */
    const frame = (inst: ShotInstance, onLedger: boolean, dy: number): ShotInstance => {
      for (const k of inst.cam) {
        let p = [...k.p] as [number, number, number], l = [...k.l] as [number, number, number];
        if (onLedger) { const v = [p[0] - l[0], p[1] - l[1], p[2] - l[2]]; const z = 1.07; p = [l[0] + v[0] * z, l[1] + v[1] * z, l[2] + v[2] * z]; const sh = 0.15 * Math.hypot(v[0], v[1], v[2]) * z; p[0] += sh; l[0] += sh; }
        p[1] += dy; l[1] += dy; k.p = p; k.l = l;
      }
      return inst;
    };
    return rows.map(([id, s, e, b, tr]) => { const on = LW.some(([x, y]) => s < y - 0.5 && e > x + 0.5); return { id, start: s, end: e, trans: tr, build: (c) => frame(b(c, s, e), on, lift[id] ?? 0) }; });
  },
  overlay: (o) => <Overlay {...o} />,
};
