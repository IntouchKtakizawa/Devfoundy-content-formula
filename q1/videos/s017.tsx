import React from "react";
import * as THREE from "three";
import { C } from "../../components/brand/tokens";
import { easeOutExpo, inv, smooth } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance } from "../kit/types";
import { getTiming } from "../kit/timing";
import { beam, ck, drift, fade, fw, halo, Kin, label, mono, ramp, col, pbr, TAU } from "../kit/props/film-g-kit";
import { AMB, bug, countBeam, duskStage, fence } from "../kit/props/film-g-fence";
import { burst } from "../kit/props/film-g-chess";
import script from "../scripts/s017.json";

const sc = script as unknown as Script;
const timing = getTiming(sc);
const TEAL = "#7fe0c0";

function world(ctx: ShotCtx) { const g = new THREE.Group(); duskStage(ctx.env, g); const m = drift(100, [16, 5, 14], AMB, 17, 0.05); m.points.position.y = 1.5; g.add(m.points); return { g, m }; }
const mk = (g: THREE.Object3D, t: string, h: number, color: string, extra: Partial<Parameters<typeof label>[2]> = {}) => { const l = label(t, h, { color, weight: 900, font: mono, ...extra }); g.add(l); return l; };
function follow(st: number, t0: number, t1: number, n: number, mkk: (t: number, a: number) => ReturnType<typeof ck>) { const o = []; for (let i = 0; i <= n; i++) { const a = t0 + ((t1 - t0) * i) / n; o.push(mkk(Math.max(0, a - st), a)); } return o; }

/** A: ten posts receding into fog; the beam counts them. */
function shotA(ctx: ShotCtx, st: number): ShotInstance {
  const { g, m } = world(ctx); const { T } = ctx;
  const f = fence(ctx.env, 10, 1.6, 1.5, 0.2); f.group.rotation.y = Math.PI / 2; f.group.position.set(0, 0, -5.2); g.add(f.group);
  const bm = countBeam(); g.add(bm); const nums = f.posts.map((_, i) => { const l = mk(g, String(i + 1), 0.4, "#fff1c8"); return l; });
  const tTen = fw(T, "ten", 0, { sent: 0, f: 0.05 }).s, tNine = fw(T, "nine", 0, { sent: 0, f: 0.7 }).s;
  const zAt = (i: number) => f.group.position.z - f.xp(i) * 1; // after rotation local x -> -z
  return {
    group: g,
    cam: [ck(0, [-1.4, 1.5, 8.6], [0.1, 1.0, -9], 38, 0.7, 0.1), ck(T.start(1) - st, [0.6, 1.9, 7.4], [0, 1.1, -9], 38, 0, 0.1)],
    update: (l, abs) => {
      f.posts.forEach((p, i) => { const u = ramp(abs, i * 0.05, i * 0.05 + 0.5); p.scale.y = 0.001 + u; });
      const c = (abs - tTen) / 0.2; const k = Math.max(0, Math.min(9, Math.floor(c))); const on = c > -0.3;
      const pos = new THREE.Vector3(0, 0, zAt(k) + 0 ); bm.position.set(0, 0, f.group.position.z - f.xp(k)); bm.visible = on && c < 11; void pos;
      f.caps.forEach((cp, i) => { const lit = c > i ? 1 : 0.0; (cp.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.4 + 2.4 * lit; });
      nums.forEach((q, i) => { q.position.set(0, ph(f) + 0.8, f.group.position.z - f.xp(i)); q.rotation.y = 0; fade(q, 0); });
      f.glows.forEach((gl, i) => { (gl.material as THREE.MeshBasicMaterial).opacity = 0.55 * ramp(abs, tNine + i * 0.12, tNine + i * 0.12 + 0.25); });
      m.update(abs); void l;
    },
  };
}
const ph = (f: ReturnType<typeof fence>) => f.ph;

/** B: lateral tracking; the fence is built, then the beam walks the rails labelling gaps. */
function shotB(ctx: ShotCtx, st: number): ShotInstance {
  const { g, m } = world(ctx); const { T } = ctx;
  const f = fence(ctx.env, 10, 1.2, 1.6, 0.2); f.group.position.z = 0; g.add(f.group);
  const bm = countBeam(); g.add(bm); const nums = f.glows.map((_, i) => mk(g, String(i + 1), 0.55, TEAL)); nums.forEach((q, i) => q.position.set(f.xg(i), f.ph + 0.9, 0.1));
  const tB = fw(T, "build", 0, { sent: 1, f: 0.05 }).s, tC = fw(T, "count", 0, { sent: 1, f: 0.65 }).s, dt = 0.34;
  const bx = (a: number) => { const c = (a - tC) / dt; return c < 0 ? f.xp(0) : f.xg(Math.min(8, Math.floor(c))); };
  const camX = (a: number) => { const b = bx(a); return a < tC ? -3.5 + 2 * ramp(a, tB, tC) : b; };
  return {
    group: g,
    cam: follow(st, T.start(1), T.start(2), 14, (t, a) => ck(t, [camX(a) + 0.9, 1.5, 8.2], [camX(a) + 0.2, 1.0, 0], 34, t === 0 ? 0.5 : 0.7, 0.1)),
    update: (l, abs) => {
      f.posts.forEach((p, i) => { p.scale.y = 0.001 + easeOutExpo(inv(tB + i * 0.12, tB + i * 0.12 + 0.5, abs)); p.visible = abs > tB + i * 0.12 - 0.01; });
      f.rails.forEach((r, i) => { const u = ramp(abs, tB + 0.5 + i * 0.12, tB + 0.9 + i * 0.12); r.scale.x = 0.001 + u; r.visible = u > 0.01; });
      const c = (abs - tC) / dt; bm.position.set(bx(abs), 0, 0.05); bm.visible = c > -0.5 && c < 9.6;
      f.glows.forEach((gl, i) => { (gl.material as THREE.MeshBasicMaterial).opacity = 0.5 * ramp(abs, tC + i * dt, tC + i * dt + 0.15); });
      nums.forEach((q, i) => fade(q, ramp(abs, tC + i * dt, tC + i * dt + 0.15)));
      m.update(abs); void l;
    },
  };
}

/** C: ten posts / nine gaps brackets, the extra post flashes, a bug trips on it. */
function shotC(ctx: ShotCtx, st: number): ShotInstance {
  const { g, m } = world(ctx); const { T } = ctx;
  const f = fence(ctx.env, 10, 0.5, 1.2, 0.14); g.add(f.group);
  const brk = (y: number, w: number, c: string) => { const q = new THREE.Group(); const a = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, 0.04), beam(c, 0.95, false)); q.add(a); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.04), beam(c, 0.95, false)); e.position.set((s * w) / 2, -0.11, 0); q.add(e); } q.position.set(0, y, 0.1); g.add(q); return q; };
  const bP = brk(1.9, f.xp(9) - f.xp(0) + 0.2, "#fff1c8"), bG = brk(-0.25, f.xg(8) - f.xg(0) + 0.3, TEAL); bG.rotation.z = Math.PI;
  const lP = mk(g, "10 posts", 0.4, "#fff1c8"); lP.position.set(0, 2.4, 0.1); const lG = mk(g, "9 gaps", 0.4, TEAL); lG.position.set(0, -0.8, 0.1);
  const bg = bug(ctx.env); g.add(bg); const lb = mk(g, "off-by-one error", 0.24, "#fff1f0", { bg: "rgba(255,70,50,.8)" }); lb.position.set(f.xp(9) - 0.2, 2.5, 0.2);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.02, 8, 40), beam("#fff1c8", 0.9)); ring.position.set(f.xp(9), f.ph + 0.2, 0.05); g.add(ring);
  const bu = burst(30, 3, "#ff6a4a", 0.07, 1.2); g.add(bu.points);
  const tP = fw(T, "posts", 0, { sent: 2, f: 0.9 }).s, tFew = fw(T, "fewer", 0, { sent: 2, f: 0.5 }).s, tS3 = T.sentence(3).s, tOff = fw(T, "off-by-one", 0, { sent: 3, f: 0.75 }).s, tBug = fw(T, "bug", 0, { sent: 3, f: 0.6 }).s;
  const x9 = f.xp(9);
  return {
    group: g,
    cam: [ck(0, [-0.6, 1.3, 15.6], [0, 0.7, 0], 32, 0.4, 0.1), ck(T.start(3) - st, [0.3, 1.2, 14.4], [0.6, 0.8, 0], 32, 0.4, 0.1), ck(tOff - st, [1.4, 1.0, 10.0], [x9 - 0.3, 1.0, 0], 32, 0.3, 0.1), ck(T.start(4) - st, [1.5, 0.9, 9.6], [x9 - 0.3, 1.0, 0], 32, 0, 0.1)],
    update: (l, abs) => {
      f.glows.forEach((gl, i) => { (gl.material as THREE.MeshBasicMaterial).opacity = 0.35 * ramp(abs, T.sentence(2).s + 0.9 + i * 0.05, T.sentence(2).s + 1.3 + i * 0.05); });
      fade(bP, ramp(abs, T.sentence(2).s + 0.7, T.sentence(2).s + 1.1)); fade(bG, ramp(abs, T.sentence(2).s + 1.1, T.sentence(2).s + 1.5)); fade(lP, ramp(abs, T.sentence(2).s + 0.7, T.sentence(2).s + 1.1)); fade(lG, ramp(abs, T.sentence(2).s + 1.1, T.sentence(2).s + 1.5));
      const fl = Math.exp(-Math.pow((abs - tFew - 0.2) / 0.45, 2)); (f.caps[9].material as THREE.MeshPhysicalMaterial).emissiveIntensity = 1.6 + 6 * fl; f.caps[9].scale.setScalar(1 + 0.9 * fl);
      ring.scale.setScalar(0.5 + 2.2 * inv(tFew, tFew + 1.0, abs)); fade(ring, abs > tFew && abs < tFew + 1.0 ? 1 - inv(tFew, tFew + 1.0, abs) : 0);
      const u = inv(tS3 + 0.2, tBug + 0.1, abs); const sx = x9 + 2.4 * (1 - u); const sy = f.ph + 0.5 + Math.sin(u * Math.PI) * 1.4 + (1 - u) * 1.4;
      bg.position.set(sx, abs < tS3 + 0.1 ? -9 : sy, 0.3); bg.rotation.y = -0.6 + u * 0.6; bg.visible = abs > tS3 + 0.1; bg.rotation.z = (1 - u) * 1.2;
      const hit = abs - (tBug + 0.1); f.posts[9].rotation.z = hit > 0 ? 0.28 * Math.exp(-hit * 1.5) * Math.cos(hit * 14) + 0.08 * ramp(abs, tBug, tBug + 0.3) : 0;
      bu.set(new THREE.Vector3(x9, f.ph + 0.3, 0.2), hit);
      fade(lb, ramp(abs, tOff - 0.1, tOff + 0.3)); m.update(abs); void l;
    },
  };
}

/** D: ten items, indices zero through nine. */
function items(ctx: ShotCtx, g: THREE.Group, n = 10) {
  const sp = 0.4; const xp = (i: number) => (i - 4.5) * sp; const tiles: THREE.Group[] = [], idx: THREE.Mesh[] = [];
  for (let i = 0; i < n; i++) {
    const t = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.5, 0.1), pbr(ctx.env, "#f2d9a0", { m: 0.2, r: 0.2, o: 0.78, e: "#ffb040", ei: 0.35, cc: 1, envI: 1.4 })); b.position.y = 0.25; t.add(b); t.position.x = xp(i); g.add(t); tiles.push(t);
    const l = mk(g, String(i), 0.28, TEAL); l.position.set(xp(i), -0.3, 0.1); idx.push(l);
  }
  return { tiles, idx, xp };
}
function shotD(ctx: ShotCtx, st: number): ShotInstance {
  const { g: g0, m } = world(ctx); const g = new THREE.Group(); g.position.y = 0.95; g0.add(g); const { T } = ctx; const it = items(ctx, g);
  const f = fence(ctx.env, 10, 0.5, 1.0, 0.1); f.group.position.set(0, 0, -1.2); g.add(f.group); f.group.scale.setScalar(1); f.posts.forEach((p) => (p.scale.y = 1));
  const tZ = fw(T, "zero", 0, { sent: 4, f: 0.5 }).s, tN = fw(T, "nine", 1, { sent: 4, f: 0.95 }).s, tTen = fw(T, "ten items", 0, { sent: 4, f: 0.7 }).s;
  const lT = mk(g, "10 items", 0.42, "#fff1c8"); lT.position.set(0, 1.0, 0.1); const lR = mk(g, "positions 0 to 9", 0.26, TEAL); lR.position.set(0, -0.8, 0.1);
  const dt = (tN - tZ) / 9;
  return {
    group: g0,
    cam: [ck(0, [-0.3, 0.9, 12.6], [0, 0.5, 0], 32, 0.4, 0.1), ck(T.start(5) - st, [0.2, 0.8, 11.6], [0, 0.4, 0], 32, 0, 0.1)],
    update: (l, abs) => {
      it.tiles.forEach((t, i) => { const u = easeOutExpo(inv(T.sentence(4).s + 0.3 + i * 0.07, T.sentence(4).s + 0.8 + i * 0.07, abs)); t.scale.y = 0.001 + u; t.visible = u > 0.01; const on = abs >= tZ + i * dt - 0.05 && abs < tZ + i * dt + 0.5 ? 1 : 0; t.position.y = 0.12 * on; });
      it.idx.forEach((q, i) => { fade(q, ramp(abs, tZ + i * dt - 0.1, tZ + i * dt + 0.1)); q.scale.setScalar(abs >= tZ + i * dt && abs < tZ + i * dt + 0.5 ? 1.35 : 1); });
      f.group.visible = false; fade(lT, ramp(abs, tTen - 0.3, tTen + 0.1) * (1 - ramp(abs, tN + 0.6, tN + 1.0))); fade(lR, ramp(abs, tN, tN + 0.4));
      m.update(abs); void l;
    },
  };
}
/** E: phantom index ten is rejected; half-open range bracket. */
function shotE(ctx: ShotCtx, st: number): ShotInstance {
  const { g: g0, m } = world(ctx); const g = new THREE.Group(); g.position.y = 0.95; g0.add(g); const { T } = ctx; const it = items(ctx, g);
  const ph10 = new THREE.Group(); const pb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.5, 0.1), pbr(ctx.env, "#ff6a4a", { m: 0.2, r: 0.3, o: 0.35, e: "#ff2a1a", ei: 1.2 })); pb.position.y = 0.25; ph10.add(pb); ph10.position.x = it.xp(9) + 0.4; g.add(ph10);
  const l10 = mk(g, "10", 0.34, "#ff8070"); l10.position.set(it.xp(9) + 0.4, -0.3, 0.1); const lx = mk(g, "no such position", 0.22, "#fff1f0", { bg: "rgba(255,70,50,.75)" }); lx.position.set(0.5, 0.95, 0.1);
  const bu = burst(36, 8, "#ff5a40", 0.08, 1.2); g.add(bu.points);
  const tP = fw(T, "position ten", 0, { sent: 5, f: 0.1 }).s, tEx = fw(T, "exist", 0, { sent: 5, f: 0.6 }).s, tS6 = T.sentence(6).s, tIn = fw(T, "included", 0, { sent: 6, f: 0.7 }).s, tNot = fw(T, "end is not", 0, { sent: 6, f: 0.9 }).s;
  const x0 = it.xp(0) - 0.25, x1 = it.xp(9) + 0.25; const bar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.04, 0.04), beam("#fff1c8", 0.95, false)); bar.position.set((x0 + x1) / 2, -0.75, 0.1); g.add(bar);
  const dotS = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), beam("#fff1c8", 1, false)); dotS.position.set(x0, -0.75, 0.1); g.add(dotS);
  const ringE = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 24), beam("#fff1c8", 1, false)); ringE.position.set(x1, -0.75, 0.1); g.add(ringE);
  const lS = mk(g, "start included", 0.2, "#fff1c8"); lS.position.set(x0 + 0.65, -1.15, 0.1); const lE = mk(g, "end excluded", 0.2, TEAL); lE.position.set(x1 - 0.6, -1.15, 0.1);
  const lB = mk(g, "[0, 10)", 0.42, AMB); lB.position.set(0, 1.05, 0.1);
  return {
    group: g0,
    cam: [ck(0, [0.2, 0.8, 11.6], [0, 0.4, 0], 32, 0.4, 0.1), ck(tS6 - st, [0.6, 0.8, 13.0], [0.2, 0.2, 0], 32, 0.3, 0.1), ck(T.start(7) - st, [0.2, 0.6, 12.4], [0, 0.0, 0], 32, 0, 0.1)],
    update: (l, abs) => {
      const fl = ramp(abs, tP, tP + 0.2) * (abs < tEx ? 0.5 + 0.5 * Math.sin(abs * 30) : Math.max(0, 1 - (abs - tEx) / 0.5));
      fade(ph10, ramp(abs, tP, tP + 0.3) * (1 - ramp(abs, tEx + 0.5, tEx + 0.9))); (pb.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 1 + 3 * fl; ph10.position.x = it.xp(9) + 0.4 + (abs > tEx ? Math.sin((abs - tEx) * 40) * 0.05 * Math.max(0, 1 - (abs - tEx) * 2) : 0);
      fade(l10, ramp(abs, tP, tP + 0.3) * (1 - ramp(abs, tEx + 0.5, tEx + 0.9))); fade(lx, ramp(abs, tEx, tEx + 0.25) * (1 - ramp(abs, tS6 - 0.4, tS6)));
      bu.set(new THREE.Vector3(it.xp(9) + 0.4, 0.4, 0.2), abs - tEx - 0.1);
      const u = ramp(abs, tIn - 0.5, tIn + 0.4); bar.scale.x = 0.001 + (x1 - x0) * u; bar.position.x = x0 + ((x1 - x0) * u) / 2; fade(dotS, ramp(abs, tIn - 0.5, tIn - 0.2)); fade(ringE, ramp(abs, tNot - 0.2, tNot + 0.2)); fade(lS, ramp(abs, tIn, tIn + 0.3)); fade(lE, ramp(abs, tNot, tNot + 0.3)); fade(lB, ramp(abs, tS6 + 0.3, tS6 + 0.8));
      it.tiles.forEach((t, i) => (t.position.y = 0.06 * ramp(abs, tIn, tIn + 0.5) * Math.sin(abs * 3 + i)));
      m.update(abs); void l;
    },
  };
}
/** F: posts or gaps? Calm hold. */
function shotF(ctx: ShotCtx, st: number): ShotInstance {
  const { g, m } = world(ctx); const { T } = ctx; const f = fence(ctx.env, 10, 0.5, 1.2, 0.14); g.add(f.group);
  const tS = T.sentence(7).s, tP = fw(T, "posts", 2, { sent: 7, f: 0.75 }).s, tG = fw(T, "gaps", 1, { sent: 7, f: 0.95 }).s;
  const cP = mk(g, "posts", 0.42, "#2a1a05", { bg: AMB }); cP.position.set(-1.0, 2.5, 0.1); const cG = mk(g, "gaps", 0.42, "#06201a", { bg: TEAL }); cG.position.set(1.0, 2.5, 0.1);
  const bm = countBeam(); g.add(bm);
  return {
    group: g,
    cam: [ck(0, [0.5, 1.2, 14.6], [0, 0.8, 0], 32, 0.3, 0.1), ck(T.total - st, [0, 1.1, 13.4], [0, 0.8, 0], 32, 0, 0.1)],
    update: (l, abs) => {
      const a = ramp(abs, tS, tS + 0.6); fade(cP, a); fade(cG, a);
      const pp = Math.exp(-Math.pow((abs - tP - 0.2) / 0.9, 2)), gg = Math.exp(-Math.pow((abs - tG - 0.2) / 0.9, 2));
      f.caps.forEach((c) => ((c.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 1 + 2.5 * pp)); f.glows.forEach((q) => ((q.material as THREE.MeshBasicMaterial).opacity = 0.1 + 0.5 * gg));
      cP.scale.setScalar(1 + 0.18 * pp); cG.scale.setScalar(1 + 0.18 * gg);
      bm.position.set(0, 0, 0.1); bm.visible = abs > tS + 0.2; bm.scale.y = 0.8 + 0.1 * Math.sin(abs * 2);
      m.update(abs); void l;
    },
  };
}

export const film: FilmDef = {
  id: "s017", date: "2027-01-17", slug: "The-Fencepost-Error", title: sc.title, format: "short", accent: C.orange, script: sc, timing,
  music: () => ({ bpm: 100, root: 41, mode: "major", seed: 17, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => {
    const S = (i: number) => T.start(i);
    return [
      { id: "count-posts", start: 0, end: S(1), build: (c) => shotA(c, 0) },
      { id: "track", start: S(1), end: S(2), trans: "pulse", build: (c) => shotB(c, S(1)) },
      { id: "one-fewer", start: S(2), end: S(4), trans: "whip", build: (c) => shotC(c, S(2)) },
      { id: "indices", start: S(4), end: S(5), trans: "flash", build: (c) => shotD(c, S(4)) },
      { id: "range", start: S(5), end: S(7), trans: "dip", build: (c) => shotE(c, S(5)) },
      { id: "ask", start: S(7), end: T.total, trans: "whip", build: (c) => shotF(c, S(7)) },
    ];
  },
  overlay: ({ t, T, fmt }) => {
    const s = (i: number) => T.sentence(i); const w = (n: string, sent: number, f = 0.5, nth = 0) => fw(T, n, nth, { sent, f });
    const k = (a: number, b: number, text: string, o: Partial<Parameters<typeof Kin>[0]> = {}) => <Kin key={text} t={t} a={a} b={b} text={text} top={100} size={fmt.portrait ? 124 : 96} accent={C.orange} {...o} />;
    return <>
      {k(w("ten", 0, 0.05).s - 0.05, w("nine", 0, 0.7).s - 0.05, "10 posts")}
      {k(w("nine", 0, 0.7).s - 0.05, s(0).e + 0.5, "9 gaps")}
      {k(w("count", 1, 0.65).s - 0.1, s(1).e + 0.3, "Count the gaps", { size: 108 })}
      {k(w("fewer", 2, 0.5).s - 0.15, s(2).e + 0.3, "One fewer")}
      {k(w("off-by-one", 3, 0.75).s - 0.1, s(3).e + 0.3, "Off-by-one", { size: 120 })}
      {k(w("zero-based", 4, 0.1).s - 0.05, w("zero", 4, 0.5, 0).s - 0.1, "Zero-based", { size: 120 })}
      {k(w("nine", 4, 0.95, 1).s - 0.8, s(4).e + 0.2, "0 to 9", { size: 130 })}
      {k(w("position ten", 5, 0.1).s - 0.05, s(5).e + 0.2, "Index 10?", { size: 124 })}
      {k(w("half-open", 6, 0.35).s - 0.1, s(6).e + 0.2, "Half-open", { size: 124 })}
      {k(w("posts", 7, 0.75, 2).s - 0.3, s(7).e + 0.4, "Posts or gaps?", { size: 108, dot: false })}
    </>;
  },
};
void TAU; void col; void smooth; void halo;
