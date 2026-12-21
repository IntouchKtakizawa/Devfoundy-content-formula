import React from "react";
import * as THREE from "three";
import { C } from "../../components/brand/tokens";
import { easeOutExpo, inv } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance } from "../kit/types";
import { getTiming } from "../kit/timing";
import { beam, ck, drift, fade, fw, halo, Kin, label, mono, ramp, col, pbr } from "../kit/props/film-g-kit";
import { dipoleLines, fieldStage, flatLabel, GOLD, ironField, magnet } from "../kit/props/film-g-field";
import script from "../scripts/s016.json";

const sc = script as unknown as Script;
const timing = getTiming(sc);
const OFF = -1.6; // field centre pushed away from camera so the hero sits in the upper frame

function world(ctx: ShotCtx) {
  const g = new THREE.Group(); fieldStage(ctx, g);
  const root = new THREE.Group(); root.position.z = OFF; g.add(root);
  const f = ironField(ctx.env); root.add(f.group);
  const m = drift(90, [12, 6, 14], GOLD, 16, 0.14); m.points.position.y = 1.5; g.add(m.points);
  return { g, root, f, m };
}
function makeMagnet(ctx: ShotCtx, root: THREE.Group) { const mg = magnet(ctx.env); root.add(mg); return mg; }
function makeLines(root: THREE.Group, ctx: ShotCtx) {
  const ls = dipoleLines([1.5, 2.6, 4.0, 5.6]); const grp = new THREE.Group(); const mats: THREE.MeshBasicMaterial[] = [];
  ls.forEach((pts) => { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.025, 6, false), beam(GOLD, 0)); mats.push(t.material as THREE.MeshBasicMaterial); grp.add(t); });
  root.add(grp);
  const N = 140; const geo = new THREE.BufferGeometry(); const pos = new Float32Array(N * 3); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pm = new THREE.PointsMaterial({ color: col("#fff1c8"), size: 0.12, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const pts = new THREE.Points(geo, pm); pts.frustumCulled = false; root.add(pts);
  const upd = (abs: number, k: number) => {
    mats.forEach((m) => (m.opacity = 0.75 * k)); pm.opacity = k;
    for (let i = 0; i < N; i++) { const li = i % ls.length; const ph = (i * 0.6180339) % 1; const u = (((abs * 0.22 + ph) % 1) + 1) % 1; const arr = ls[li]; const f = u * (arr.length - 1); const a = arr[Math.floor(f)], b = arr[Math.min(arr.length - 1, Math.floor(f) + 1)]; const w = f - Math.floor(f); const dir = li % 4 < 2 ? 1 : 1; void dir; pos[i * 3] = a.x + (b.x - a.x) * w; pos[i * 3 + 1] = 0.12; pos[i * 3 + 2] = a.z + (b.z - a.z) * w; }
    geo.attributes.position.needsUpdate = true; grp.visible = k > 0.01; pts.visible = k > 0.01;
  };
  void ctx; return upd;
}

/** 1: chaos - iron filings point every which way. */
function shot1(ctx: ShotCtx, st: number): ShotInstance {
  const { g, f, m } = world(ctx); const { T } = ctx;
  return {
    group: g,
    cam: [ck(0, [-1.5, 10, 9.5], [0, 0, -1.8], 36, 0.6, 0.14), ck(T.start(1) - st, [1.4, 9.0, 8.6], [0, 0, -1.8], 36, 0, 0.14)],
    update: (l, abs) => { f.set({ alpha: () => 0, mag: 0 }, abs); m.update(abs); void l; },
  };
}
/** 2: title plate over the field. */
function shot2(ctx: ShotCtx, st: number): ShotInstance {
  const { g, f, m } = world(ctx); const { T } = ctx;
  const plate = new THREE.Group(); const l1 = label("THE ONLY THING", 0.5, { color: "#fff1c8", weight: 900 }), l2 = label("THAT MATTERS", 0.5, { color: GOLD, weight: 900 }), l3 = label("2007", 0.3, { color: "#cfc7d6", weight: 700, font: mono });
  l1.position.y = 0.45; l2.position.y = -0.2; l3.position.y = -0.8; plate.add(l1, l2, l3, halo(GOLD, 6, 0.25)); plate.position.set(0, 2.6, -2.8); plate.rotation.x = -0.28; plate.scale.setScalar(0.62); g.add(plate);
  const tT = fw(T, "only thing", 0, { sent: 1, f: 0.45 }).s;
  return {
    group: g,
    cam: [ck(0, [1.4, 9.0, 8.6], [0, 0.6, -1.8], 36, 0.4, 0.14), ck(2.5, [0.2, 6.8, 9.2], [0, 1.4, -2.2], 34, 0.4, 0.14), ck(T.start(2) - st, [-0.8, 6.2, 9.0], [0, 1.4, -2.2], 34, 0, 0.14)],
    update: (l, abs) => { f.set({ alpha: () => 0, mag: 0 }, abs); fade(plate, ramp(abs, tT - 0.4, tT + 0.2) * (1 - ramp(abs, T.end(1) - 0.9, T.end(1) - 0.2))); plate.position.y = 2.6 + Math.sin(abs * 0.9) * 0.08; m.update(abs); void l; },
  };
}
/** 3: a hidden magnet glows beneath; market label, team and product cubes. */
function shot3(ctx: ShotCtx, st: number): ShotInstance {
  const { g, root, f, m } = world(ctx); const { T } = ctx; const mg = makeMagnet(ctx, root);
  const tM = fw(T, "market", 0, { sent: 2, f: 0.3 }).s, tTe = fw(T, "team", 0, { sent: 2, f: 0.7 }).s, tPr = fw(T, "product", 0, { sent: 2, f: 0.9 }).s;
  const cube = (x: number, z: number, t: string, c: string) => { const q = new THREE.Group(); q.add(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), pbr(ctx.env, c, { m: 0.4, r: 0.25, cc: 1 }))); const lb = flatLabel(t, 0.13, { color: "#14101f", weight: 900, font: mono }, 0, 0.29, 0); lb.rotation.x = -Math.PI / 2; q.add(lb); q.position.set(x, 0.3, z); root.add(q); return q; };
  const team = cube(-2.3, 1.9, "team", "#8fb0ff"), prod = cube(2.3, 1.9, "product", "#c9a6ff");
  const lm = flatLabel("market", 0.22, { color: "#2a1a05", weight: 900, font: mono, bg: GOLD }, 0, 0.55, 0.9);
  root.add(lm);
  return {
    group: g,
    cam: [ck(0, [-0.8, 6.2, 9.0], [0, 1.4, -2.2], 34, 0.4, 0.14), ck(3, [1.6, 5.4, 6.8], [0, 0.2, -1.8], 34, 0.5, 0.14), ck(T.start(3) - st, [0.4, 5.4, 7.4], [0, 0.2, -1.8], 34, 0, 0.14)],
    update: (l, abs) => {
      const rise = ramp(abs, T.sentence(2).s, tM + 0.9); mg.position.y = -2.6 + 2.35 * easeOutExpo(inv(T.sentence(2).s, tM + 1.2, abs)); mg.visible = rise > 0.01;
      f.set({ alpha: (r, a) => 0.22 * rise * Math.exp(-r * 0.25) * ramp(a, tM, tM + 2), mag: rise }, abs);
      fade(lm, ramp(abs, tM - 0.1, tM + 0.3)); fade(team, ramp(abs, tTe - 0.2, tTe + 0.2)); fade(prod, ramp(abs, tPr - 0.2, tPr + 0.2)); team.position.y = 0.3 + Math.sin(abs * 1.5) * 0.04; prod.position.y = 0.3 + Math.sin(abs * 1.5 + 1) * 0.04;
      m.update(abs); void l;
    },
  };
}
/** 4: the field curls toward the magnet, then snaps into one direction and streams. Signature. */
function shot4(ctx: ShotCtx, st: number): ShotInstance {
  const { g, root, f, m } = world(ctx); const { T } = ctx; const mg = makeMagnet(ctx, root); mg.position.y = -0.3;
  const lines = makeLines(root, ctx); const tS3 = T.sentence(3).s, tS4 = T.sentence(4).s, tC = fw(T, "customers", 0, { sent: 4, f: 0.4 }).s;
  const lm = flatLabel("good market", 0.2, { color: "#2a1a05", weight: 900, font: mono, bg: GOLD }, 0, 0.5, 0.95); root.add(lm);
  return {
    group: g,
    cam: [ck(0, [0.4, 5.4, 7.4], [0, 0.2, -1.8], 34, 0.4, 0.14), ck(tS4 - st, [-1.2, 6.4, 8.8], [0, 0.2, -1.8], 34, 0.3, 0.14), ck(tS4 - st + 2.0, [-3.8, 4.6, 7.0], [0, 0.1, -1.8], 34, 0.4, 0.14), ck(T.start(5) - st, [-4.4, 5.4, 6.6], [0, 0.1, -1.8], 34, 0, 0.14)],
    update: (l, abs) => {
      f.set({ alpha: (r, a) => 0.3 * ramp(a, tS3, tS3 + 3) * Math.exp(-r * 0.12) + (1 - 0.3 * ramp(a, tS3, tS3 + 3) * Math.exp(-r * 0.12)) * ramp(a, tS4 + r * 0.07, tS4 + r * 0.07 + 0.5), mag: 1 }, abs);
      lines(abs, ramp(abs, tS4 + 0.5, tS4 + 1.5)); fade(lm, ramp(abs, tS3, tS3 + 0.3) * (1 - ramp(abs, tS4 + 1.0, tS4 + 1.4)));
      mg.scale.setScalar(1 + 0.08 * Math.sin(abs * 3) * ramp(abs, tS4, tS4 + 0.4)); m.update(abs); void l; void tC;
    },
  };
}
/** 5: polishing a few filings while the field stays chaotic, then a probe sweeps and finds no alignment. */
function shot5(ctx: ShotCtx, st: number): ShotInstance {
  const { g, root, f, m } = world(ctx); const { T } = ctx;
  const tS5 = T.sentence(5).s, tS6 = T.sentence(6).s, tPo = fw(T, "polishing", 0, { sent: 5, f: 0.3 }).s;
  const pp = f.polishPos(); const tags = ["logo", "pitch", "code"].map((t, i) => { const q = flatLabel(t, 0.2, { color: "#fff1c8", weight: 900, font: mono, bg: "rgba(20,16,32,.8)", border: GOLD }, pp[i * 2].x, 0.7, pp[i * 2].z - 0.2); root.add(q); return q; });
  const probe = new THREE.Mesh(new THREE.BoxGeometry(11, 0.05, 0.06), beam("#fff1c8", 0.9)); probe.position.y = 0.15; root.add(probe); const ph = halo("#fff1c8", 3, 0.5); root.add(ph);
  const pz = (a: number) => -5.8 + 11.6 * ramp(a, tS6 + 1.0, tS6 + 3.6);
  return {
    group: g,
    cam: [ck(0, [-4.4, 5.4, 6.6], [0, 0.1, -1.8], 34, 0.3, 0.14), ck(tS6 - st - 0.3, [-1.0, 7.0, 7.4], [0, 0.1, -1.8], 34, 0.4, 0.14), ck(tS6 - st + 2.6, [0.6, 2.2, 5.0], [0, 0.2, -3.0], 34, 0.5, 0.14), ck(T.start(7) - st, [0, 1.8, 3.8], [0, 0.2, -4.2], 34, 0, 0.14)],
    update: (l, abs) => {
      const po = ramp(abs, tPo - 0.2, tPo + 0.8); const z = pz(abs) + OFF;
      f.set({ alpha: () => 0, mag: 0, polish: po * (0.7 + 0.3 * Math.sin(abs * 5)), flash: (x, zz, a) => { const d = Math.abs(zz - pz(a)); return d < 0.5 && a > tS6 + 0.9 ? (1 - d / 0.5) : 0; } }, abs);
      tags.forEach((q, i) => fade(q, ramp(abs, tPo + i * 0.3, tPo + i * 0.3 + 0.3) * (1 - ramp(abs, tS6 - 0.3, tS6 + 0.2))));
      probe.position.z = pz(abs); probe.visible = abs > tS6 + 0.7; ph.position.set(0, 0.2, pz(abs)); ph.visible = probe.visible; void z;
      m.update(abs); void l;
    },
  };
}
/** 6: the aligned field brightens, a polish sheen sweeps, calm hold with the magnet resting beneath. */
function shot6(ctx: ShotCtx, st: number): ShotInstance {
  const { g, root, f, m } = world(ctx); const { T } = ctx; const mg = makeMagnet(ctx, root); mg.position.y = -0.3; const lines = makeLines(root, ctx);
  const tS7 = T.sentence(7).s, tS8 = T.sentence(8).s;
  return {
    group: g,
    cam: [ck(0, [0, 1.8, 3.8], [0, 0.2, -4.2], 34, 0.3, 0.14), ck(1.4, [2.6, 6.0, 8.2], [0, 0.1, -2.0], 34, 0.3, 0.14), ck(tS8 - st, [1.4, 8.4, 9.6], [0, 0.0, -1.8], 34, 0.1, 0.14), ck(T.total - st, [0.6, 8.8, 9.8], [0, 0.0, -1.8], 34, 0, 0.14)],
    update: (l, abs) => {
      f.set({ alpha: (r, a) => ramp(a, tS7 - 0.2 + r * 0.05, tS7 + 0.5 + r * 0.05), mag: 1, sheen: -8 + 16 * ramp(abs, tS7 + 0.3, tS7 + 2.6) }, abs);
      lines(abs, ramp(abs, tS7 + 0.2, tS7 + 1.0)); mg.scale.setScalar(1 + 0.04 * Math.sin(abs * 2)); m.update(abs); void l;
    },
  };
}

export const film: FilmDef = {
  id: "s016", date: "2027-01-16", slug: "The-Only-Thing-That-Matters", title: sc.title, format: "short", accent: C.orange, script: sc, timing,
  music: () => ({ bpm: 88, root: 38, mode: "lydian", seed: 16, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => {
    const S = (i: number) => T.start(i);
    return [
      { id: "chaos", start: 0, end: S(1), build: (c) => shot1(c, 0) },
      { id: "essay", start: S(1), end: S(2), trans: "pulse", build: (c) => shot2(c, S(1)) },
      { id: "magnet", start: S(2), end: S(3), trans: "whip", build: (c) => shot3(c, S(2)) },
      { id: "snap", start: S(3), end: S(5), trans: "flash", build: (c) => shot4(c, S(3)) },
      { id: "polish", start: S(5), end: S(7), trans: "dip", build: (c) => shot5(c, S(5)) },
      { id: "protect", start: S(7), end: T.total, trans: "whip", build: (c) => shot6(c, S(7)) },
    ];
  },
  overlay: ({ t, T, fmt }) => {
    const s = (i: number) => T.sentence(i); const w = (n: string, sent: number, f = 0.5) => fw(T, n, 0, { sent, f });
    const k = (a: number, b: number, text: string, o: Partial<Parameters<typeof Kin>[0]> = {}) => <Kin key={text} t={t} a={a} b={b} text={text} top={150} size={fmt.portrait ? 132 : 96} accent={C.orange} {...o} />;
    return <>
      {k(w("one", 0, 0.1).s, s(0).e + 0.3, "One idea")}
      {k(w("market", 2, 0.3).s - 0.05, w("team", 2, 0.7).s - 0.1, "Market")}
      {k(w("team", 2, 0.7).s - 0.05, s(2).e + 0.3, "Market first", { size: 108 })}
      {k(w("fit", 3, 0.3).s - 0.05, s(3).e + 0.2, "Fit")}
      {k(w("customers", 4, 0.4).s - 0.15, s(4).e + 0.3, "Customers")}
      {k(w("wrong", 5, 0.7).s - 0.2, s(5).e + 0.2, "Wrong place", { size: 112 })}
      {k(w("anyone", 6, 0.3).s - 0.1, s(6).e + 0.2, "Need first", { size: 118 })}
      {k(w("beautiful", 7, 0.7).s - 0.2, s(7).e + 0.4, "Beautiful")}
      {k(w("protect", 8, 0.8).s - 0.2, s(8).e + 0.2, "Notice, protect", { size: 100, dot: false })}
    </>;
  },
};
