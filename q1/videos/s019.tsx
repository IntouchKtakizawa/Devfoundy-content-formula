import React from "react";
import * as THREE from "three";
import { C } from "../../components/brand/tokens";
import { easeOutExpo, inv, mulberry32 } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance } from "../kit/types";
import { getTiming } from "../kit/timing";
import { beam, ck, drift, fade, fw, halo, Kin, label, mono, ramp, col } from "../kit/props/film-g-kit";
import { card, levelWall, tealStudio, treeRig, TEAL, TEAL_D, VAL } from "../kit/props/film-g-merge";
import script from "../scripts/s019.json";

const sc = script as unknown as Script;
const timing = getTiming(sc);
const lbl = (g: THREE.Object3D, t: string, h: number, o: Parameters<typeof label>[2], x: number, y: number, z = 0.2) => { const l = label(t, h, o); l.position.set(x, y, z); g.add(l); return l; };

/** A: one glowing card alone in macro, a million faint tiles behind. */
function shotA(ctx: ShotCtx, st: number): ShotInstance {
  const { env, T } = ctx; const g = new THREE.Group(); tealStudio(env, g, -2.0);
  const c = card(env, 5, 2.2); c.group.position.set(0, 0.6, 0); g.add(c.group); const h = halo(TEAL, 6, 0.4); h.position.set(0, 0.6, -0.5); g.add(h);
  const wall = levelWall(env); wall.position.set(0, -2, -14); wall.scale.setScalar(3.0); g.add(wall);
  const m = drift(110, [10, 6, 8], TEAL, 22, 0.05); m.points.position.y = 0.8; g.add(m.points);
  const tM = fw(T, "million", 0, { sent: 0, f: 0.4 }).s, tO = fw(T, "one", 0, { sent: 0, f: 0.9 }).s;
  return {
    group: g,
    cam: [ck(0, [-1.2, 0.9, 9.0], [0, 0.6, 0], 32, 0.6, 0.1), ck(tO - st, [0.4, 0.7, 5.6], [0, 0.6, 0], 30, 0.5, 0.1), ck(T.start(1) - st, [0, 0.7, 5.0], [0, 0.6, 0], 30, 0, 0.1)],
    update: (l, abs) => { c.group.rotation.y = Math.sin(abs * 0.8) * 0.3; c.group.position.y = 0.6 + Math.sin(abs * 1.2) * 0.05; wall.visible = true; (wall.material as THREE.MeshBasicMaterial).opacity = 1; wall.position.y = -2 + ramp(abs, tM - 0.3, tM + 1.5) * 0 - (1 - ramp(abs, tM, tM + 2)) * 0; c.mat.emissiveIntensity = 0.06 + 0.35 * ramp(abs, tO - 0.2, tO + 0.5); m.update(abs); void l; },
  };
}
/** B: the deck splits in half, again and again, into a tree down to single cards. */
function shotB(ctx: ShotCtx, st: number): ShotInstance {
  const { env, T } = ctx; const g = new THREE.Group(); tealStudio(env, g); const tr = treeRig(env); g.add(tr.group);
  const m = drift(100, [12, 8, 8], TEAL, 23, 0.05); m.points.position.y = 0.8; g.add(m.points);
  const t1 = fw(T, "half", 0, { sent: 1, f: 0.3 }).s, t2 = fw(T, "again", 0, { sent: 1, f: 0.55 }).s, t3 = fw(T, "single", 0, { sent: 1, f: 0.9 }).s;
  return {
    group: g,
    cam: [ck(0, [-0.6, 3.0, 11.0], [0, 2.3, 0], 32, 0.5, 0.1), ck(t1 - st, [-1.4, 1.8, 14.0], [0, 1.3, 0], 32, 0.4, 0.1), ck(t3 - st, [1.2, 1.0, 15.4], [0, 0.8, 0], 32, 0.3, 0.1), ck(T.start(2) - st, [0.6, 0.9, 15.0], [0, 0.7, 0], 32, 0, 0.1)],
    update: (l, abs) => { tr.update({ a: [1, ramp(abs, t1, t1 + 1.0), ramp(abs, t2, t2 + 1.0), ramp(abs, t3, t3 + 1.0)], m: () => 0 }); m.update(abs); void l; },
  };
}
/** C: one card is already sorted (macro); then pairs merge upward. */
function shotC(ctx: ShotCtx, st: number): ShotInstance {
  const { env, T } = ctx; const g = new THREE.Group(); tealStudio(env, g); const tr = treeRig(env); g.add(tr.group);
  const m = drift(100, [12, 8, 8], TEAL, 24, 0.05); m.points.position.y = 0.8; g.add(m.points);
  const tS3 = T.sentence(3).s, tSo = fw(T, "sorted", 0, { sent: 2, f: 0.4 }).s; const lx = tr.xs(3, 3, 0), ly = tr.yk(3);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.025, 10, 48), beam(TEAL, 0.9)); ring.position.set(lx, ly, 0.05); g.add(ring); const bd = lbl(g, "sorted", 0.2, { color: TEAL_D, font: mono, weight: 900, bg: TEAL, pad: 0.4 }, lx, ly + 0.85);
  return {
    group: g,
    cam: [ck(0, [lx + 1.2, ly + 0.6, 6.4], [lx, ly + 0.2, 0], 30, 0.5, 0.1), ck(tSo - st, [lx + 0.2, ly + 0.3, 3.4], [lx, ly + 0.1, 0], 28, 0.4, 0.1), ck(tS3 - st - 0.3, [lx + 0.2, ly + 0.4, 3.6], [lx, ly + 0.1, 0], 28, 0.3, 0.1), ck(tS3 - st + 1.4, [0, 0.4, 15.5], [0, 0.4, 0], 32, 0.3, 0.1), ck(T.start(4) - st, [0.3, 0.3, 14.8], [0, 0.4, 0], 32, 0, 0.1)],
    update: (l, abs) => {
      tr.update({ a: [1, 1, 1, 1], m: (k, i) => (k === 2 ? ramp(abs, tS3 + 0.5 + (i >> 1) * 0.18, tS3 + 1.4 + (i >> 1) * 0.18) : 0), glow: (k, i) => (k === 3 ? 0.9 : k === 2 ? ramp(abs, tS3 + 0.5 + (i >> 1) * 0.18, tS3 + 1.4 + (i >> 1) * 0.18) : 0) });
      const rg = ramp(abs, tSo - 0.1, tSo + 0.3); ring.scale.setScalar(0.8 + 0.2 * Math.sin(abs * 4)); fade(ring, rg * (1 - ramp(abs, tS3 - 0.3, tS3 + 0.1))); fade(bd, rg * (1 - ramp(abs, tS3 - 0.3, tS3 + 0.1))); m.update(abs); void l;
    },
  };
}
/** D: two sorted decks, a beam compares front cards, the smaller lifts off; they zip into one deck. */
function shotD(ctx: ShotCtx, st: number): ShotInstance {
  const { env, T } = ctx; const g = new THREE.Group(); tealStudio(env, g, -1.6);
  const Ld = [1, 2, 5, 7], Rd = [3, 4, 6, 8]; const cards = new Map<number, ReturnType<typeof card>>(); for (let v = 1; v <= 8; v++) { const c = card(env, v, 1.0); g.add(c.group); cards.set(v, c); }
  const tS4 = T.sentence(4).s, tS5 = T.sentence(5).s; const ti = (i: number) => tS4 + 0.9 + i * 0.8;
  const steps = [["1", "3"], ["2", "3"], ["5", "3"], ["5", "4"], ["5", "6"], ["7", "6"], ["7", "8"]]; const cmp = steps.map(([a, b], i) => lbl(g, `${a} vs ${b}`, 0.26, { color: "#fff", weight: 900, font: mono, bg: "rgba(13,58,51,.85)", border: TEAL, pad: 0.4 }, 0, 2.6, 0.3));
  const bm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.03), beam("#bffff0", 0.95)); bm.position.set(0, 1.8, 0.2); g.add(bm);
  const lL = lbl(g, "sorted", 0.17, { color: TEAL, font: mono, weight: 800 }, -1.0, 2.4), lR = lbl(g, "sorted", 0.17, { color: TEAL, font: mono, weight: 800 }, 1.0, 2.4);
  const sl = halo("#bffff0", 1.6, 0.9); g.add(sl); const m = drift(90, [8, 6, 5], TEAL, 25, 0.045); m.points.position.y = 1.4; g.add(m.points);
  const side = (v: number) => (Ld.includes(v) ? -1 : 1); const idxIn = (v: number) => (Ld.includes(v) ? Ld.indexOf(v) : Rd.indexOf(v));
  // time each value leaves its deck
  const tv = (v: number) => (v <= 7 ? ti(v - 1) : tS5 + 0.1);
  const outY = (v: number) => 1.8 - (v - 1) * 0.38;
  return {
    group: g,
    cam: [ck(0, [0.3, 0.9, 10.4], [0, 0.7, 0], 30, 0.5, 0.0), ck(tS5 - st, [0, 0.7, 9.6], [0, 0.5, 0], 30, 0.4, 0.0), ck(T.start(6) - st, [0, 0.5, 10.4], [0, 0.4, 0], 30, 0, 0.0)],
    update: (l, abs) => {
      const takenSm = (sd: number) => { let s = 0; for (let v = 1; v <= 8; v++) if (side(v) === sd) s += ramp(abs, tv(v) + 0.25, tv(v) + 0.75); return s; };
      const tL = takenSm(-1), tR = takenSm(1);
      for (let v = 1; v <= 8; v++) {
        const c = cards.get(v)!; const sd = side(v); const j = idxIn(v); const tk = sd < 0 ? tL : tR; const dx = sd * 1.0; const dy = 1.8 - (j - tk) * 0.5;
        const u = easeOutExpo(inv(tv(v), tv(v) + 0.7, abs)); const zs = 1 - ramp(abs, tS5 + 0.2 + (v - 1) * 0.12, tS5 + 0.7 + (v - 1) * 0.12); const ox = sd * 0.15 * zs; const oy = outY(v);
        const px = dx + (ox - dx) * u, py = dy + (oy - dy) * u + Math.sin(u * Math.PI) * 0.35; c.group.position.set(px, py, 0.02 * v); c.group.rotation.z = sd * 0.25 * Math.sin(u * Math.PI); c.group.scale.setScalar(0.95);
        const ph = Math.exp(-Math.pow((abs - tv(v) - 0.2) / 0.5, 2)); c.mat.emissiveIntensity = 0.05 + 0.5 * ph + 0.25 * ramp(abs, tS5 + 0.3 + (v - 1) * 0.12, tS5 + 0.9 + (v - 1) * 0.12);
      }
      steps.forEach((_, i) => fade(cmp[i], ramp(abs, ti(i) - 0.7, ti(i) - 0.55) * (1 - ramp(abs, ti(i) - 0.05, ti(i) + 0.1))));
      const act = steps.some((_, i) => abs > ti(i) - 0.7 && abs < ti(i)); bm.visible = act; (bm.material as THREE.MeshBasicMaterial).opacity = 0.95;
      fade(lL, ramp(abs, tS4 + 0.2, tS4 + 0.6)); fade(lR, ramp(abs, tS4 + 0.2, tS4 + 0.6));
      const sp = ramp(abs, tS5 + 0.1, tS5 + 2.4); sl.position.set(0, 1.8 - 0.38 * 7 * sp, 0.0); fade(sl, sp > 0 && sp < 1 ? 1 : 0);
      m.update(abs); void l;
    },
  };
}
/** E: von Neumann plate over the tree, then a pull-back to ~twenty levels. */
function shotE(ctx: ShotCtx, st: number): ShotInstance {
  const { env, T } = ctx; const g = new THREE.Group(); tealStudio(env, g, -2.6); const tr = treeRig(env); g.add(tr.group);
  const wall = levelWall(env); wall.position.set(0, -2.4, -7); g.add(wall);
  const m = drift(110, [14, 10, 8], TEAL, 26, 0.05); m.points.position.y = 1; g.add(m.points);
  const tS6 = T.sentence(6).s, tS7 = T.sentence(7).s, tV = fw(T, "von neumann", 0, { sent: 6, f: 0.05 }).s, tTw = fw(T, "twenty", 0, { sent: 7, f: 0.6 }).s;
  const plate = new THREE.Group(); const p1 = lbl(plate, "John von Neumann", 0.3, { color: "#eafff9", weight: 900, bg: "rgba(10,52,56,.88)", border: TEAL, pad: 0.45 }, 0, 0.2, 0), p2 = lbl(plate, "1945", 0.5, { color: TEAL, weight: 900, bg: "rgba(10,52,56,.88)", border: TEAL, pad: 0.8 }, 0, -0.35, 0); plate.position.set(0, 3.95, 0.5); g.add(plate);
  const br = new THREE.Mesh(new THREE.BoxGeometry(0.04, 3.2, 0.04), beam(TEAL, 0.8)); br.position.set(-2.9, 0.9, 0); g.add(br); const bl = lbl(g, "about 20 levels", 0.3, { color: TEAL, weight: 900, font: mono }, -2.9, 2.8); bl.rotation.z = 0; bl.scale.setScalar(1);
  return {
    group: g,
    cam: [ck(0, [0.6, 1.0, 14.8], [0, 1.0, 0], 32, 0.4, 0.1), ck(tV - st + 1.2, [0, 1.3, 15.4], [0, 1.2, 0], 32, 0.3, 0.1), ck(tS7 - st + 0.3, [0, 1.8, 17.0], [0, 1.6, 0], 32, 0.3, 0.1), ck(tTw - st, [0, 3.6, 27.0], [0, 3.0, 0], 34, 0.3, 0.1), ck(T.start(8) - st, [0, 3.4, 26.0], [0, 2.8, 0], 34, 0, 0.1)],
    update: (l, abs) => {
      tr.update({ a: [1, 1, 1, 1], m: (k) => (k >= 1 ? 1 : 0), glow: (k) => (k >= 1 ? 0.6 : 0.1) });
      const pi = easeOutExpo(inv(tV - 0.3, tV + 0.6, abs)); plate.position.x = (1 - pi) * 5; fade(plate, ramp(abs, tV - 0.3, tV + 0.1) * (1 - ramp(abs, tS7 - 0.2, tS7 + 0.4)));
      const wv = ramp(abs, tS7 + 0.2, tTw + 0.3); wall.visible = wv > 0.01; wall.scale.setScalar(1); wall.position.y = -5 + 3 * 0;
      (wall.material as THREE.MeshBasicMaterial).transparent = true; (wall.material as THREE.MeshBasicMaterial).opacity = wv;
      fade(br, ramp(abs, tTw - 0.3, tTw + 0.2)); fade(bl, ramp(abs, tTw - 0.3, tTw + 0.2)); m.update(abs); void l; void tS6;
    },
  };
}
/** F: the final zip sweeps the whole array; calm hold. */
function shotF(ctx: ShotCtx, st: number): ShotInstance {
  const { env, T } = ctx; const g = new THREE.Group(); tealStudio(env, g); const tr = treeRig(env); g.add(tr.group);
  const m = drift(100, [12, 8, 8], TEAL, 27, 0.05); m.points.position.y = 0.8; g.add(m.points);
  const tS8 = T.sentence(8).s; const sw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), beam("#bffff0", 0.95)); sw.position.y = tr.yk(0); g.add(sw); const sh = halo("#bffff0", 1.6, 0.8); g.add(sh);
  const mm = (i: number, a: number) => ramp(a, tS8 + 0.5 + i * 0.2, tS8 + 1.3 + i * 0.2);
  return {
    group: g,
    cam: [ck(0, [0.4, 3.0, 24.0], [0, 2.6, 0], 34, 0.3, 0.1), ck(1.4, [0.2, 1.6, 16.0], [0, 1.6, 0], 32, 0.3, 0.1), ck(T.total - st, [0, 1.2, 14.2], [0, 1.2, 0], 32, 0, 0.1)],
    update: (l, abs) => {
      tr.update({ a: [1, 1, 1, 1], m: (k, i) => (k === 0 ? mm(i, abs) : 1), glow: (k, i) => (k === 0 ? mm(i, abs) : 0.5) });
      const sp = ramp(abs, tS8 + 0.4, tS8 + 0.4 + 8 * 0.2 + 0.8); const x = -2.0 + 4.0 * sp; sw.position.set(x, tr.yk(0), 0.1); sh.position.set(x, tr.yk(0), 0.1); const on = sp > 0 && sp < 1 ? 1 : 0; fade(sw, on); fade(sh, on);
      m.update(abs); void l;
    },
  };
}

export const film: FilmDef = {
  id: "s019", date: "2027-01-19", slug: "Merge-Sort-Divide-Then-Zip", title: sc.title, format: "short", accent: C.orange, script: sc, timing,
  music: () => ({ bpm: 108, root: 39, mode: "lydian", seed: 19, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => {
    const S = (i: number) => T.start(i);
    return [
      { id: "one", start: 0, end: S(1), build: (c) => shotA(c, 0) },
      { id: "split", start: S(1), end: S(2), trans: "pulse", build: (c) => shotB(c, S(1)) },
      { id: "merge-up", start: S(2), end: S(4), trans: "whip", build: (c) => shotC(c, S(2)) },
      { id: "zip", start: S(4), end: S(6), trans: "flash", build: (c) => shotD(c, S(4)) },
      { id: "levels", start: S(6), end: S(8), trans: "dip", build: (c) => shotE(c, S(6)) },
      { id: "final", start: S(8), end: T.total, trans: "whip", build: (c) => shotF(c, S(8)) },
    ];
  },
  overlay: ({ t, T, fmt }) => {
    const s = (i: number) => T.sentence(i); const w = (n: string, sent: number, f = 0.5, nth = 0) => fw(T, n, nth, { sent, f });
    const k = (a: number, b: number, text: string, o: Partial<Parameters<typeof Kin>[0]> = {}) => <Kin key={text} t={t} a={a} b={b} text={text} top={100} size={fmt.portrait ? 128 : 96} accent={C.orange} {...o} />;
    return <>
      {k(w("million", 0, 0.4).s - 0.1, w("one", 0, 0.9).s - 0.1, "A million")}
      {k(w("one", 0, 0.9).s - 0.1, s(0).e + 0.4, "Sort one")}
      {k(w("half", 1, 0.3).s - 0.05, w("again", 1, 0.55).s - 0.1, "Halve")}
      {k(w("again", 1, 0.55).s - 0.05, w("single", 1, 0.9).s - 0.1, "Again")}
      {k(w("single", 1, 0.9).s - 0.05, s(1).e + 0.3, "Single")}
      {k(w("sorted", 2, 0.4).s - 0.1, s(2).e + 0.3, "Already sorted", { size: 100 })}
      {k(w("merge back", 3, 0.2).s - 0.1, s(3).e + 0.3, "Merge up")}
      {k(w("zipper", 5, 0.4).s - 0.1, s(5).e + 0.3, "Zip")}
      {k(w("nineteen", 6, 0.8).s - 0.15, s(6).e + 0.3, "1945")}
      {k(w("twenty", 7, 0.6).s - 0.4, s(7).e + 0.4, "1,000,000 x 20", { size: 92, dot: false, mono: true, spacing: 0 })}
      {k(w("half", 8, 0.8, 1).s - 0.2, s(8).e + 0.3, "Cut it in half", { size: 104 })}
    </>;
  },
};
void mulberry32; void col; void VAL;
