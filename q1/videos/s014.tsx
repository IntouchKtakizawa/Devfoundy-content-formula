import React from "react";
import * as THREE from "three";
import { C } from "../../components/brand/tokens";
import { easeOutExpo, inv, smooth } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance } from "../kit/types";
import { getTiming } from "../kit/timing";
import { backdrop, beam, ck, drift, fade, fw, ground, halo, Kin, label, lights, mono, Note, pbr, ramp, TAU, col } from "../kit/props/film-g-kit";
import { burst, chessBoard, curveRig, evalBar, piece, POS_EQUAL, sig } from "../kit/props/film-g-chess";
import script from "../scripts/s014.json";

const ACC = "#ff8c32"; // Forge orange (scene), DevFoundy frame accent stays brand orange
const sc = script as unknown as Script;
const timing = getTiming(sc);
const BG = ["#06040a", "#140a0b", "#2a1307"];

function stage(ctx: ShotCtx, g: THREE.Group, gy = -0.6) {
  g.add(backdrop(BG, { x: 0.5, y: 0.9, hex: "#ff7a2a", a: 0.35 }));
  lights(g, { rim: ACC, fill: "#5a6cff", keyI: 2.1, amb: 0.28 });
  g.add(ground(ctx.env, gy, "#0b090e", ACC));
}
function emissivePiece(p: THREE.Group) {
  const mats: THREE.MeshPhysicalMaterial[] = [];
  p.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { const c = (m.material as THREE.MeshPhysicalMaterial).clone(); c.emissive = col(ACC); c.emissiveIntensity = 0; m.material = c; mats.push(c); } });
  return mats;
}

/** A: glass board, eval bar, a pawn glows and vanishes (nothing), another vanishes and the bar crashes (everything). */
function shotA(ctx: ShotCtx, st: number): ShotInstance {
  const { env, T } = ctx; const g = new THREE.Group(); stage(ctx, g);
  const b = chessBoard(env, 0.44, POS_EQUAL); g.add(b.group);
  const bar = evalBar(env, 3.0, ACC); bar.group.position.set(2.45, 1.0, 0); g.add(bar.group);
  const h = halo(ACC, 11, 0.3); h.position.set(0, 1.2, -2.5); g.add(h);
  const m = drift(110, [10, 6, 10], ACC, 3, 0.06); m.points.position.y = 1.4; g.add(m.points);
  const bu1 = burst(40, 5, ACC), bu2 = burst(40, 6, "#ffd2a0"); g.add(bu1.points, bu2.points);
  const p1 = b.pieces["wp5"], p2 = b.pieces["wp7"]; const m1 = emissivePiece(p1), m2 = emissivePiece(p2);
  const tPawn = fw(T, "pawn", 0, { sent: 0, f: 0.3 }).s, tNo = fw(T, "nothing", 0, { sent: 0, f: 0.6 }).s, tEv = fw(T, "everything", 0, { sent: 0, f: 0.85 }).s;
  const base1 = p1.scale.x, base2 = p2.scale.x;
  const o1 = b.pos(2, 2), o2 = b.pos(6, 1);
  return {
    group: g,
    cam: [ck(0, [-3.0, 4.4, 14.2], [0.5, 0.6, 0], 32, 0.8), ck(1.9, [-1.6, 4.6, 13.6], [0.6, 0.7, 0], 32, 0.7), ck(T.sentence(1).s - st, [0.6, 4.6, 13.0], [0.75, 0.6, 0], 32, 0)],
    update: (l, abs) => {
      const e = (x: number, a: number, d: number) => easeOutExpo(inv(a, a + d, x));
      const k1 = inv(tNo, tNo + 0.7, abs), k2 = inv(tEv, tEv + 0.7, abs);
      const pulse = 1.2 + Math.sin(abs * 9) * 0.5; const g1 = ramp(abs, tPawn - 0.1, tPawn + 0.35) * (k1 < 1 ? 1 : 0), g2 = ramp(abs, tEv - 0.4, tEv + 0.05) * (k2 < 1 ? 1 : 0);
      m1.forEach((x) => (x.emissiveIntensity = g1 * (pulse + 1))); m2.forEach((x) => (x.emissiveIntensity = g2 * (pulse + 1)));
      p1.visible = k1 < 1; p1.scale.setScalar(base1 * (1 - smooth(k1))); p1.position.y = smooth(k1) * 0.9; p1.rotation.y = k1 * 4;
      p2.visible = k2 < 1; p2.scale.setScalar(base2 * (1 - smooth(k2))); p2.position.y = smooth(k2) * 0.9; p2.rotation.y = k2 * 4;
      bu1.set(new THREE.Vector3(o1.x, 0.3, o1.z), abs - tNo - 0.35); bu2.set(new THREE.Vector3(o2.x, 0.3, o2.z), abs - tEv - 0.35);
      bar.set(0.5 - 0.04 * e(abs, tNo, 0.5) - 0.34 * e(abs, tEv, 0.45)); bar.setTicks(abs, 0.18 + 0.5 * ramp(abs, tEv, tEv + 0.2) * (1 - ramp(abs, tEv + 0.8, tEv + 1.6)));
      m.update(abs); void l;
    },
  };
}

/** B: macro on the eval bar's edge - one pawn is a hundred centipawn ticks. */
function shotB(ctx: ShotCtx, st: number): ShotInstance {
  const { env, T } = ctx; const g = new THREE.Group(); stage(ctx, g, -3.3);
  const bar = evalBar(env, 6.4, ACC); bar.group.position.set(0, 0, 0); g.add(bar.group); bar.set(0.62);
  const seg = 1.2; const y0 = 0.1; const N = 101; const gx = 0.23 + 0.05;
  const fine = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.01, 0.04), new THREE.MeshBasicMaterial({ color: col(ACC), toneMapped: false }), N); fine.frustumCulled = false; g.add(fine);
  const Mx = new THREE.Matrix4(), Cc = new THREE.Color();
  const br = new THREE.Group(); const bm = beam("#fff1da", 0.95, false);
  const bt = (w: number, hh: number, x: number, y: number) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, hh, 0.03), bm); q.position.set(x, y, 0.12); br.add(q); };
  bt(0.03, seg, -0.5, y0 + seg / 2); bt(0.16, 0.03, -0.43, y0); bt(0.16, 0.03, -0.43, y0 + seg);
  g.add(br);
  const l1 = label("1 pawn", 0.28, { color: "#fff1da", weight: 900 }); l1.position.set(-1.0, y0 + seg / 2, 0.12); g.add(l1);
  const l2 = label("100 cp", 0.26, { color: ACC, weight: 800, font: mono }); l2.position.set(0.95, y0 + seg / 2 + 0.1, 0.12); g.add(l2);
  const l3 = label("1 cp = 1/100 pawn", 0.11, { color: "#cfc7d6", weight: 600, font: mono }); l3.position.set(1.0, y0 + seg / 2 - 0.22, 0.12); g.add(l3);
  const m = drift(100, [8, 7, 6], ACC, 4, 0.05); m.points.position.y = 1; g.add(m.points);
  const tCp = fw(T, "centipawns", 0, { sent: 1, f: 0.5 }).s, tHu = fw(T, "hundredths", 0, { sent: 1, f: 0.8 }).s;
  return {
    group: g,
    cam: [ck(0, [3.5, 2.4, 10.5], [0, 0.6, 0], 30, 0.7, 0.08), ck(tCp - st + 0.4, [1.6, 1.0, 8.6], [0.15, 0.6, 0], 30, 0.7, 0.08), ck(tHu - st - 0.1, [0.6, 0.9, 8.0], [0.1, 0.7, 0], 30, 0.4, 0.08), ck(T.sentence(2).s - st, [0.7, 0.8, 8.2], [0.15, 0.7, 0], 30, 0, 0.08)],
    update: (l, abs) => {
      const u = ramp(abs, tCp - 0.2, tHu); bar.setTicks(abs, 0.1);
      for (let i = 0; i < N; i++) { const y = y0 + (seg * i) / (N - 1); const on = ramp(abs, tHu - 0.3 + i * 0.006, tHu + 0.1 + i * 0.006); const w = 0.5 + 0.5 * Math.sin(abs * 6 - i * 0.35); const big = i % 10 === 0; Mx.makeScale((big ? 2.2 : 1) * on, 1, 1); Mx.setPosition(gx + (big ? 0.06 : 0.0), y, 0.1); fine.setMatrixAt(i, Mx); Cc.set(ACC).multiplyScalar((0.35 + 1.5 * w * 0.5) * on + 0.01); fine.setColorAt(i, Cc); }
      fine.instanceMatrix.needsUpdate = true; if (fine.instanceColor) fine.instanceColor.needsUpdate = true;
      br.visible = u > 0.01; br.scale.y = 0.001 + u; br.position.y = (1 - u) * (y0 + seg / 2); fade(l1, ramp(abs, tHu - 0.5, tHu - 0.2)); fade(l2, ramp(abs, tHu + 0.1, tHu + 0.5)); fade(l3, ramp(abs, tHu + 0.5, tHu + 0.9));
      m.update(abs); void l;
    },
  };
}

function pawnPair(ctx: ShotCtx) {
  const { env } = ctx; const g = new THREE.Group();
  const mk = (x: number, mat: THREE.Material) => { const pd = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.2, 48), pbr(env, "#1a1620", { m: 0.7, r: 0.2, cc: 1 })); pd.position.set(x, -0.1, 0); g.add(pd); const p = piece("p", mat); p.scale.setScalar(1.3); p.position.set(x, 0, 0); g.add(p); return { p, pd }; };
  const mat = () => pbr(env, "#efe6d2", { m: 0.1, r: 0.22, cc: 1, envI: 1.2, e: ACC, ei: 0.05 });
  const A = mk(-0.8, mat()), B = mk(0.8, mat());
  return { g, A, B };
}

/** C: two identical pawns, one heavy one light; then the curve and the bead: equal game steep, queen-up flat. */
function shotC(ctx: ShotCtx, st: number): ShotInstance {
  const { env, T } = ctx; const g = new THREE.Group(); stage(ctx, g, -0.45);
  const pr = pawnPair(ctx); g.add(pr.g);
  const cv = curveRig(env, { w: 3.6, h: 3.2, accent: ACC }); cv.group.position.set(0, 0, 0); g.add(cv.group);
  const ghost = piece("p", pbr(env, "#efe6d2", { m: 0.1, r: 0.22, e: ACC, ei: 0.9 })); ghost.scale.setScalar(0.5); g.add(ghost);
  const bu = burst(30, 9, ACC, 0.08, 1.1), bu2 = burst(30, 10, "#ffd2a0", 0.08, 1.1); g.add(bu.points, bu2.points);
  const lab = (t: string, hh: number, o: Parameters<typeof label>[2], x: number, y: number) => { const m = label(t, hh, o); m.position.set(x, y, 0.1); g.add(m); return m; };
  const lEq = lab("EQUAL GAME", 0.17, { color: "#fff1da", font: mono, weight: 800, bg: "rgba(255,140,50,.22)", border: ACC }, cv.X(0), -0.55);
  const lQ = lab("QUEEN UP", 0.17, { color: "#fff1da", font: mono, weight: 800, bg: "rgba(255,140,50,.22)", border: ACC }, cv.X(9) - 0.15, -0.55);
  const lA = lab("0", 0.2, { color: "#cfc7d6", weight: 700 }, -2.45, 0), lB = lab("1", 0.2, { color: "#cfc7d6", weight: 700 }, -2.45, 3.2), lM = lab("0.5", 0.17, { color: "#8a8296", weight: 700 }, -2.5, 1.6);
  const lX = lab("raw score in pawns", 0.15, { color: "#8a8296", font: mono, weight: 600 }, 0, -1.05);
  const lY = lab("chance", 0.17, { color: ACC, font: mono, weight: 700 }, -2.38, 3.62);
  const d1 = lab("-0.09", 0.22, { color: "#fff1da", weight: 900, bg: "rgba(13,12,17,.7)", border: ACC }, 0, 0), d2 = lab("-0.02", 0.22, { color: "#fff1da", weight: 900, bg: "rgba(13,12,17,.7)", border: ACC }, 0, 0);
  const hvy = lab("HEAVY", 0.14, { color: ACC, font: mono, weight: 800 }, -0.8, 2.0), lgt = lab("LIGHT", 0.14, { color: "#cfc7d6", font: mono, weight: 800 }, 0.8, 2.9);
  const tS2 = T.sentence(2).s, tS3 = T.sentence(3).s, tS4 = T.sentence(4).s;
  const tIn = tS3 - 0.7; const tM = fw(T, "matters", 0, { sent: 3, f: 0.6 }).s, tB = fw(T, "barely", 0, { sent: 4, f: 0.4 }).s;
  const xb = (a: number) => -1 * ramp(a, tM + 0.15, tM + 0.6) + 10 * ramp(a, tS4 + 0.05, tS4 + 1.15) - 1 * ramp(a, tB + 0.15, tB + 0.5);
  return {
    group: g,
    cam: [ck(0, [-2.6, 0.8, 11.5], [0, 0.8, 0], 32, 0.7, 0.1), ck(tIn - st - 0.5, [1.4, 1.2, 10.5], [0, 0.9, 0], 32, 0.5, 0.1), ck(tIn - st + 1.2, [0, 1.9, 16.2], [0, 1.65, 0], 32, 0.4, 0.1), ck(tS4 - st + 0.3, [-0.6, 2.0, 15.4], [0, 1.7, 0], 32, 0.3, 0.1), ck(tS4 - st + 2.2, [1.0, 2.5, 14.6], [0.7, 2.4, 0], 32, 0.3, 0.1), ck(T.sentence(5).s - st, [0.9, 2.7, 14.2], [0.8, 2.5, 0], 32, 0, 0.1)],
    update: (l, abs) => {
      const pk = ramp(abs, tS2 + 0.2, tS2 + 1.0), out = ramp(abs, tIn, tIn + 0.7);
      pr.g.visible = out < 0.999; pr.g.scale.setScalar(1 - out * 0.4); pr.g.position.y = -out * 1.0;
      pr.A.p.position.y = -0.12 * pk; pr.A.pd.scale.y = 1 - 0.35 * pk; pr.A.p.scale.setScalar(1.3 * (1 + 0.05 * pk));
      pr.B.p.position.y = 0.45 * pk + Math.sin(abs * 1.8) * 0.06 * pk; pr.B.pd.scale.y = 1 + 0.1 * pk; pr.B.p.scale.setScalar(1.3 * (1 - 0.06 * pk));
      fade(hvy, pk * (1 - out)); fade(lgt, pk * (1 - out)); lgt.position.y = 2.6 + 0.12 * Math.sin(abs * 1.8);
      const grow = ramp(abs, tIn + 0.1, tIn + 1.5); cv.grow(grow); cv.group.visible = grow > 0.002; cv.group.position.set(0, 0, 0);
      const x = xb(abs); cv.setBead(x); cv.bead.visible = grow > 0.9; fade(cv.bead, ramp(abs, tIn + 1.3, tIn + 1.6));
      [lEq, lQ, lA, lB, lM, lX, lY].forEach((o) => fade(o, ramp(abs, tIn + 0.9, tIn + 1.6))); fade(lEq, ramp(abs, tS3 - 0.1, tS3 + 0.3)); fade(lQ, ramp(abs, tS4 + 0.1, tS4 + 0.5));
      // ghost pawn hovering above the bead; vanishes at "matters" / "barely"
      const v1 = inv(tM, tM + 0.5, abs), v2 = inv(tB, tB + 0.5, abs); const gs = abs < tS4 ? 1 - smooth(v1) : abs < tB ? 1 : 1 - smooth(v2);
      const showG = ramp(abs, tS3 + 0.2, tS3 + 0.6) * (abs < tS4 - 0.05 ? 1 : ramp(abs, tS4 + 1.0, tS4 + 1.3));
      ghost.visible = showG > 0.01 && gs > 0.01; ghost.scale.setScalar(0.5 * gs); ghost.position.set(cv.X(x) , cv.Y(x) + 0.55 + smooth(abs < tS4 ? v1 : v2) * 0.4, 0.05);
      bu.set(new THREE.Vector3(cv.X(-0.4), cv.Y(0) + 0.6, 0.1), abs - tM - 0.1); bu2.set(new THREE.Vector3(cv.X(8.5), cv.Y(8.5) + 0.6, 0.1), abs - tB - 0.1);
      fade(d1, ramp(abs, tM + 0.5, tM + 0.8) * (1 - ramp(abs, tS4 - 0.1, tS4 + 0.4))); d1.position.set(cv.X(-1) - 0.85, (cv.Y(0) + cv.Y(-1)) / 2, 0.1);
      fade(d2, ramp(abs, tB + 0.45, tB + 0.75)); d2.position.set(cv.X(8) - 0.95, cv.Y(8) + 0.05, 0.1);
      void l;
    },
  };
}

/** D: the engine score feeds in, the S-curve rises out of the board, the score comes out as 0 to 1. */
function shotD(ctx: ShotCtx, st: number): ShotInstance {
  const { env, T } = ctx; const g = new THREE.Group(); stage(ctx, g, -0.6);
  const b = chessBoard(env, 0.3, POS_EQUAL); b.group.position.set(0, 0, 1.4); g.add(b.group);
  const cv = curveRig(env, { w: 3.8, h: 3.3, accent: ACC }); cv.group.position.set(0, 0, -1.2); g.add(cv.group); cv.bead.visible = false;
  const h = halo(ACC, 9, 0.28); h.position.set(0, 1.8, -3); g.add(h);
  const m = drift(100, [9, 7, 9], ACC, 12, 0.06); m.points.position.y = 1.5; g.add(m.points);
  const tS5 = T.sentence(5).s, tSc = fw(T, "score", 1, { sent: 5, f: 0.35 }).s, tCu = fw(T, "curve", 0, { sent: 5, f: 0.55 }).s, tZe = fw(T, "zero", 0, { sent: 5, f: 0.8 }).s;
  const chips = [{ s: -2, t: "-200 cp" }, { s: 1, t: "+100 cp" }, { s: 4, t: "+400 cp" }].map((c, i) => {
    const a = label(c.t, 0.22, { color: "#1a0e08", weight: 900, font: mono, bg: ACC }); const o = label(sig(c.s).toFixed(2), 0.24, { color: "#fff1da", weight: 900, bg: "rgba(13,12,17,.75)", border: ACC });
    g.add(a, o); return { ...c, a, o, i };
  });
  const orbs = chips.map(() => { const hh = halo("#ffb060", 0.9, 0.9); g.add(hh); return hh; });
  const zin = cv.group.position.z;
  return {
    group: g,
    cam: [ck(0, [-3.8, 3.4, 13.4], [0, 1.2, -0.2], 32, 0.8, 0.12), ck(2.6, [-1.4, 3.4, 14.4], [0.1, 1.6, -0.5], 32, 0.5, 0.12), ck(T.sentence(6).s - st, [1.2, 3.2, 15.0], [0.2, 1.8, -0.6], 32, 0, 0.12)],
    update: (l, abs) => {
      const rise = ramp(abs, tS5 + 0.2, tS5 + 2.2); cv.grow(rise); cv.group.scale.set(1, 0.05 + 0.95 * rise, 1); cv.group.visible = rise > 0.003;
      cv.group.position.set(0, 0, zin);
      chips.forEach((c, i) => {
        const t0 = tSc + 0.2 + i * 1.5, u1 = inv(t0, t0 + 0.9, abs), u2 = inv(t0 + 0.9, t0 + 1.7, abs), u3 = inv(t0 + 1.7, t0 + 2.6, abs);
        const xw = cv.X(c.s * 1.0) , yw = cv.Y(c.s) * (0.05 + 0.95 * rise);
        const start = new THREE.Vector3(b.pos(6, 0).x, 0.6, 1.4 + b.pos(6, 0).z);
        const p = new THREE.Vector3();
        if (u2 <= 0) { const k = smooth(u1); p.set(start.x + (xw - start.x) * k, 0.2 + Math.sin(k * Math.PI) * 1.2, start.z + (zin - start.z) * k); }
        else if (u3 <= 0) { p.set(xw, yw * smooth(u2), zin); } else { p.set(xw + (-cv.w / 2 - 0.25 - xw) * smooth(u3), yw, zin); }
        const showA = u1 > 0 ? 1 - ramp(abs, t0 + 1.7, t0 + 2.0) : 0; const showO = ramp(abs, t0 + 1.9, t0 + 2.3);
        c.a.position.copy(p).add(new THREE.Vector3(0, 0.3, 0.1)); c.o.position.set(-cv.w / 2 - 0.55, yw, zin + 0.1);
        fade(c.a, showA); fade(c.o, showO); orbs[i].position.copy(p); fade(orbs[i], (u1 > 0 ? 1 : 0) * (1 - ramp(abs, t0 + 2.3, t0 + 2.7)));
        if (u3 > 0) c.o.position.set(p.x - 0.0 - 0.6 * (1 - ramp(abs, t0 + 2.2, t0 + 2.6)), yw, zin + 0.1); if (u3 >= 1) c.o.position.set(-cv.w / 2 - 0.65, yw, zin + 0.1);
      });
      m.update(abs); void l; void tCu; void tZe;
    },
  };
}

/** E: the bead walks the curve to the marked points; the top shelf flattens. */
function shotE(ctx: ShotCtx, st: number): ShotInstance {
  const { env, T } = ctx; const g = new THREE.Group(); stage(ctx, g, -0.5);
  const cv = curveRig(env, { w: 3.6, h: 3.2, accent: ACC }); g.add(cv.group);
  const m = drift(90, [8, 6, 8], ACC, 17, 0.05); m.points.position.y = 1.6; g.add(m.points);
  const mk = (t: string, x: number) => { const l = label(t, 0.2, { color: "#fff1da", weight: 900, bg: "rgba(13,12,17,.72)", border: ACC }); l.position.set(cv.X(x) - 0.62, cv.Y(x) + 0.5, 0.12); g.add(l); return l; };
  const p1 = mk("1 pawn", 1), p3 = mk("3 pawns", 3), p9 = mk("9 pawns", 9); p9.position.x = cv.X(9) - 0.7;
  const tA = fw(T, "one pawn", 1, { sent: 6, f: 0.1 }).s, tB = fw(T, "three pawns", 0, { sent: 6, f: 0.6 }).s, tN = fw(T, "nine pawns", 0, { sent: 7, f: 0.1 }).s, tF = fw(T, "flattened", 0, { sent: 7, f: 0.6 }).s;
  const spark = halo("#fff1da", 0.8, 0.9); g.add(spark);
  const xb = (a: number) => 1 * ramp(a, tA + 0.1, tA + 0.8) + 2 * ramp(a, tB + 0.1, tB + 0.8) + 6 * ramp(a, tN + 0.0, tN + 1.1);
  const sh = cv.shelf.material as THREE.MeshBasicMaterial;
  return {
    group: g,
    cam: [ck(0, [-1.8, 1.4, 9.8], [-0.1, 1.5, 0], 30, 0.6, 0.1), ck(tB - st, [-0.4, 1.9, 9.2], [0.1, 1.9, 0], 30, 0.5, 0.1), ck(tN - st + 0.4, [0.6, 2.8, 8.8], [0.7, 2.7, 0], 30, 0.5, 0.1), ck(tF - st + 1.2, [0.7, 2.9, 9.8], [0.55, 2.7, 0], 30, 0.3, 0.1), ck(T.sentence(8).s - st, [0.4, 2.7, 10.8], [0.4, 2.5, 0], 30, 0, 0.1)],
    update: (l, abs) => {
      const x = xb(abs); cv.setBead(x); cv.grow(ramp(abs, 0, 0.5) * 0 + 1);
      fade(p1, ramp(abs, tA + 0.5, tA + 0.9)); fade(p3, ramp(abs, tB + 0.5, tB + 0.9)); fade(p9, ramp(abs, tN + 0.8, tN + 1.2));
      const fl = ramp(abs, tF - 0.1, tF + 0.8); sh.opacity = 0.35 + 0.65 * fl; const sx = cv.X(3) + (cv.X(10) - cv.X(3)) * ramp(abs, tF, tF + 1.6);
      spark.position.set(sx, cv.h, 0.05); fade(spark, fl * (1 - ramp(abs, tF + 1.4, tF + 2.0)));
      m.update(abs); void l;
    },
  };
}

/** F: side-on - raw material stack vs the curve, then a calm hold. */
function shotF(ctx: ShotCtx, st: number): ShotInstance {
  const { env, T } = ctx; const g = new THREE.Group(); stage(ctx, g, -0.55);
  const cv = curveRig(env, { w: 2.7, h: 3.2, accent: ACC }); cv.group.position.set(0.85, 0, 0); g.add(cv.group); cv.setBead(9);
  const stack: THREE.Group[] = []; const sm = pbr(env, "#aab4ff", { m: 0.2, r: 0.25, cc: 1, e: "#4a55d0", ei: 0.5 });
  for (let i = 0; i < 9; i++) { const p = piece("p", sm); p.scale.setScalar(0.62); p.position.set(-1.75, i * 0.4, 0); g.add(p); stack.push(p); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.8, 10), beam("#aab4ff", 0.35)); pole.position.set(-1.1, 1.75, 0); g.add(pole);
  const lm = new THREE.Group();
  const lc = new THREE.Group();
  const m = drift(90, [8, 6, 8], ACC, 19, 0.05); m.points.position.y = 1.6; g.add(m.points);
  const tR = fw(T, "raw number", 0, { sent: 8, f: 0.1 }).s, tC = fw(T, "the curve measures", 0, { sent: 8, f: 0.55 }).s, tS9 = T.sentence(9).s;
  const sh = cv.shelf.material as THREE.MeshBasicMaterial; const hl = halo(ACC, 3.2, 0.5); g.add(hl);
  return {
    group: g,
    cam: [ck(0, [-2.0, 2.0, 15.6], [0, 1.7, 0], 32, 0.5, 0.1), ck(tC - st, [0.2, 2.3, 15.0], [0, 1.8, 0], 32, 0.3, 0.1), ck(tS9 - st, [0.9, 2.6, 14.4], [0, 1.9, 0], 32, 0.1, 0.1), ck(T.total - st, [0.7, 2.5, 13.8], [0, 1.9, 0], 32, 0, 0.1)],
    update: (l, abs) => {
      stack.forEach((p, i) => { const k = easeOutExpo(inv(tR + i * 0.22, tR + i * 0.22 + 0.5, abs)); p.visible = k > 0.01; p.position.y = i * 0.4 + (1 - k) * 1.6; p.scale.setScalar(0.62 * (0.3 + 0.7 * k)); });
      const dim = 1 - 0.65 * ramp(abs, tS9, tS9 + 1.4); sm.emissiveIntensity = 0.5 * dim; sm.opacity = 1; stack.forEach((p) => (p.visible = p.visible && true));
      fade(lm, ramp(abs, tR, tR + 0.4) * (0.4 + 0.6 * dim)); fade(lc, ramp(abs, tC, tC + 0.4));
      const br = 0.6 + 0.4 * ramp(abs, tC, tC + 0.8); sh.opacity = 0.6 * br; hl.position.set(cv.X(9) + 0.85, cv.Y(9), 0.1); fade(hl, 0.5 + 0.2 * Math.sin(abs * 1.5));
      cv.tube.scale.setScalar(1); m.update(abs); void l;
    },
  };
}

export const film: FilmDef = {
  id: "s014", date: "2027-01-14", slug: "Why-Centipawns-Lie", title: sc.title, format: "short", accent: C.orange, script: sc, timing,
  music: () => ({ bpm: 92, root: 36, mode: "minor", seed: 14, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => {
    const S = (i: number) => T.start(i);
    return [
      { id: "board", start: 0, end: S(1), build: (c) => shotA(c, 0) },
      { id: "ticks", start: S(1), end: S(2), trans: "pulse", build: (c) => shotB(c, S(1)) },
      { id: "pawns-curve", start: S(2), end: S(5), trans: "whip", build: (c) => shotC(c, S(2)) },
      { id: "feed", start: S(5), end: S(6), trans: "flash", build: (c) => shotD(c, S(5)) },
      { id: "bead", start: S(6), end: S(8), trans: "dip", build: (c) => shotE(c, S(6)) },
      { id: "side", start: S(8), end: T.total, trans: "whip", build: (c) => shotF(c, S(8)) },
    ];
  },
  overlay: ({ t, T, fmt }) => {
    const k = (a: number, b: number, text: string, o: Partial<Parameters<typeof Kin>[0]> = {}) => <Kin key={text + a} t={t} a={a} b={b} text={text} top={150} size={fmt.portrait ? 128 : 96} accent={C.orange} {...o} />;
    const w = (n: string, nth = 0, sent = 0, f = 0.5) => fw(T, n, nth, { sent, f });
    const s = (i: number) => T.sentence(i);
    return <>
      <Note t={t} text="Simplified illustration" from={0.6} to={3.3} />
      <Note t={t} text="Simplified illustration" from={s(5).s + 0.2} to={s(6).s - 0.3} />
      {k(w("nothing").s - 0.05, w("or").e + 0.1, "Nothing", { color: "#cfc7d6" })}
      {k(w("everything").s - 0.05, s(0).e + 0.5, "Everything")}
      {k(w("centipawns").s - 0.05, w("which").s, "Centipawns", { size: 112 })}
      {k(w("hundredths").s - 0.1, s(1).e + 0.3, "1/100 pawn", { size: 104, mono: true, spacing: 0 })}
      {k(w("always").s - 0.1, s(2).e + 0.4, "Not equal", { color: "#cfc7d6", size: 118, dot: false })}
      {k(w("matters", 0, 3).s - 0.7, w("matters", 0, 3).e + 0.7, "Steep")}
      {k(w("barely").s - 0.1, s(4).e + 0.6, "Flat")}
      {k(w("s-shaped", 0, 5, 0.45).s - 0.05, w("s-shaped", 0, 5, 0.45).e + 1.0, "S-curve")}
      {k(w("zero", 0, 5, 0.85).s - 0.1, s(5).e + 0.3, "0 to 1", { size: 118, accent: ACC })}
      {k(w("one pawn", 1, 6, 0.1).s - 0.05, w("three pawns", 0, 6, 0.6).s - 0.1, "0.59")}
      {k(w("three pawns", 0, 6, 0.6).s - 0.05, s(6).e + 0.3, "0.74")}
      {k(w("nine pawns", 0, 7, 0.1).s - 0.05, s(7).e + 0.5, "0.96", { size: 150 })}
      {k(w("raw number", 0, 8, 0.1).s - 0.05, w("the curve measures", 0, 8, 0.55).s - 0.1, "Material", { left: 70, align: "left", right: undefined, size: 104, color: "#aab4ff", dot: false } as never)}
      {k(w("the curve measures", 0, 8, 0.55).s - 0.05, s(8).e + 0.4, "Chances", { size: 120 })}
    </>;
  },
};
void TAU;
