import React from "react";
import * as THREE from "three";
import { C, FONT_MONO } from "../../components/brand/tokens";
import { RoundedBoxGeometry } from "../../components/core/common";
import { clamp, inv, lerp, mulberry32, smooth, win } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { glowSprite, col } from "../kit/stage";
import { F, darkFloor, kin } from "../kit/props/film-f-common";
import script from "../scripts/s031.json";

const ORANGE = C.orange;
const BLUE = "#a9a4ff";
const ALERT = "#ff2a2a";
const sc = script as unknown as Script;
const timing = getTiming(sc);
const T = new Timeline(timing);
const S = (i: number) => T.sentence(i);
const V = 3.4; // track speed, units/s

type Train = { n: number; ta: number[]; d: number[]; g: number[]; mis: boolean[]; off: number };
function mk(t0: number, n: number, gap: number, d: (j: number) => number, P: number, off: number): Train {
  const ta: number[] = [], dd: number[] = [], g: number[] = [], mis: boolean[] = []; let t = t0;
  for (let j = 0; j < n; j++) {
    dd[j] = d(j); g[j] = j === 0 ? dd[0] : dd[j - 1]; mis[j] = g[j] !== dd[j];
    if (j > 0) t += gap + (mis[j - 1] ? P : 0);
    ta[j] = t;
  }
  return { n, ta, d: dd, g, mis, off };
}
const tSorted0 = S(4).s - 0.12, tRand0 = S(5).s - 0.12, tFinal0 = S(6).s - 0.12;
const rr = mulberry32(3131);
const randSeq = Array.from({ length: 40 }, () => (rr() > 0.5 ? 1 : 0));
const gapT = 0.5;
const trainA = mk(-3, 78, gapT, (j) => (j < 60 ? 0 : 1), 1.0, 0);
const trainB = mk(tRand0 + 0.2, 16, gapT, (j) => randSeq[j], 0.95, 78);
const trainC = mk(S(6).s + 0.9, 12, gapT, () => 0, 1.0, 94);
const TRAINS = [trainA, trainB, trainC];
// cars of A arriving after shot 6 begins and of B after shot 7 begins are hidden (train hand-off)
const hideAfter = [tRand0 + 0.1, tFinal0 + 0.1, 1e9];
const NCAR = 106;
type EventCar = { ta: number; g: number; d: number; mis: boolean };
const ALL: EventCar[] = [];
TRAINS.forEach((tr, k) => tr.ta.forEach((ta, j) => { if (ta < hideAfter[k]) ALL.push({ ta, g: tr.g[j], d: tr.d[j], mis: tr.mis[j] }); }));
ALL.sort((a, b) => a.ta - b.ta);
const MISSES = ALL.filter((e) => e.mis && e.ta > 1);
const NW = MISSES.length * 3;

// right-guess ticks for overlay (sorted train in shot 5, random train in shot 6)
const shot5 = [S(4).s - 0.12, S(5).s - 0.12], shot6 = [S(5).s - 0.12, S(6).s - 0.12];
export const marksIn = (a: number, b: number) => ALL.filter((e) => e.ta >= a && e.ta < b);
void marksIn; void shot5; void shot6;

function curveOf(d: number) {
  const s = d === 0 ? -1 : 1;
  return new THREE.CatmullRomCurve3([[0, 0, 0], [s * 0.1, 0, -1.5], [s * 0.7, 0, -3.6], [s * 1.7, 0, -6.2], [s * 2.3, 0, -8.6], [s * 2.4, 0, -12], [s * 2.4, 0, -22]].map((a) => new THREE.Vector3(...(a as [number, number, number]))));
}

function yard(ctx: ShotCtx): { group: THREE.Group; update: (abs: number) => void } {
  const g = new THREE.Group();
  g.add(new THREE.AmbientLight(0x6a78b8, 0.38));
  const moon = new THREE.DirectionalLight(0x8c9cff, 1.4); moon.position.set(-6, 10, 4); g.add(moon);
  const spot = new THREE.PointLight(col(ORANGE), 28, 22, 1.6); spot.position.set(0, 3.2, 1); g.add(spot);
  const spot2 = new THREE.PointLight(col("#ffb482"), 14, 24, 1.6); spot2.position.set(0, 4, 9); g.add(spot2);
  const alertL = new THREE.PointLight(col(ALERT), 0, 14, 1.6); alertL.position.set(0, 1.2, 0); g.add(alertL);
  g.add(darkFloor(ctx.env, -0.02, 120, "#17130f", 0.3, 0.7));

  const mainC = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 30), new THREE.Vector3(0, 0, 0)]);
  const curves = [mainC, curveOf(0), curveOf(1)];
  const steel = new THREE.MeshStandardMaterial({ color: "#c9ced8", metalness: 1, roughness: 0.2, envMap: ctx.env, envMapIntensity: 1.6 });
  const wood = new THREE.MeshStandardMaterial({ color: "#2a221a", roughness: 0.8, metalness: 0.1 });
  const sleeperG = new THREE.BoxGeometry(1.05, 0.07, 0.2);
  let nS = 0; const sl: THREE.Matrix4[] = []; const dm = new THREE.Object3D();
  const addTrack = (c: THREE.CatmullRomCurve3, step = 0.6) => {
    const len = c.getLength(); const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= len; s += step) { const u = s / len; const p = c.getPointAt(u), t = c.getTangentAt(u); dm.position.set(p.x, 0.035, p.z); dm.rotation.set(0, Math.atan2(t.x, t.z), 0); dm.updateMatrix(); sl.push(dm.matrix.clone()); nS++; pts.push(p); }
    for (const sgn of [-1, 1]) {
      const rp: THREE.Vector3[] = []; for (let i = 0; i <= 60; i++) { const u = i / 60; const p = c.getPointAt(u), t = c.getTangentAt(u); rp.push(new THREE.Vector3(p.x + t.z * 0.36 * sgn, 0.1, p.z - t.x * 0.36 * sgn)); }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), 120, 0.035, 6), steel));
    }
  };
  curves.forEach((c) => addTrack(c));
  // dim sidings
  for (const x of [-6, -3.8, 3.8, 6]) addTrack(new THREE.CatmullRomCurve3([new THREE.Vector3(x, 0, 26), new THREE.Vector3(x, 0, -24)]), 0.8);
  const sleepers = new THREE.InstancedMesh(sleeperG, wood, nS); sl.forEach((m, i) => sleepers.setMatrixAt(i, m)); g.add(sleepers);

  // gates (pipeline stages) on the main line
  const GZ = [11.5, 9, 6.5, 4];
  const gateMats: THREE.MeshBasicMaterial[] = [];
  GZ.forEach((z) => {
    const m = new THREE.MeshBasicMaterial({ color: col(ORANGE), toneMapped: false, transparent: true });
    gateMats.push(m);
    for (const sx of [-0.7, 0.7]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 0.06), m); p.position.set(sx, 0.5, z); g.add(p); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.06, 0.06), m); top.position.set(0, 1.0, z); g.add(top);
  });

  // gantry with signal heads over the branches
  const dark = new THREE.MeshStandardMaterial({ color: "#232834", metalness: 0.9, roughness: 0.4, envMap: ctx.env });
  for (const x of [-3, 3]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.6, 0.14), dark); p.position.set(x, 1.8, -1.5); g.add(p); }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.14, 0.14), dark); bar.position.set(0, 3.6, -1.5); g.add(bar);
  const heads: THREE.Mesh[] = [], headGlow: THREE.Sprite[] = [];
  for (const x of [-1.1, 1.1]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), new THREE.MeshStandardMaterial({ color: "#222", emissive: col(ORANGE), emissiveIntensity: 2, envMap: ctx.env })); m.position.set(x, 3.2, -1.5); g.add(m); heads.push(m);
    const sp = glowSprite(ORANGE, 2.2, 0.6); sp.position.copy(m.position); g.add(sp); headGlow.push(sp);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.16), dark); hood.position.set(x, 3.2, -1.6); g.add(hood);
  }
  // yard lamps (sodium) with glow
  const rnd = mulberry32(31);
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1; const z = 20 - Math.floor(i / 2) * 5.2; const x = side * (8 + (i % 3));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 6, 8), dark); pole.position.set(x, 3, z); g.add(pole);
    const bulb = glowSprite("#ffb060", 2.6, 0.9); bulb.position.set(x - side * 0.3, 6.1, z); g.add(bulb);
  }
  for (let i = 0; i < 50; i++) { const s = glowSprite(rnd() > 0.3 ? "#ff9a4a" : "#ffd9a0", 0.9 + rnd() * 1.2, 0.45); s.position.set((rnd() - 0.5) * 70, 1 + rnd() * 5, -26 - rnd() * 18); g.add(s); }
  const horizon = glowSprite("#ff7a3a", 60, 0.12); horizon.position.set(0, 3, -40); g.add(horizon);

  // cars (instanced)
  const body = new THREE.InstancedMesh(new RoundedBoxGeometry(0.52, 0.4, 1.05, 3, 0.06), new THREE.MeshStandardMaterial({ color: "#ffffff", metalness: 0.55, roughness: 0.3, envMap: ctx.env, envMapIntensity: 1.3 }), NCAR);
  const stripe = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.03, 0.85), new THREE.MeshBasicMaterial({ toneMapped: false }), NCAR);
  const ghost = new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 0.44, 1.1), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 }), NCAR);
  const waste = new THREE.InstancedMesh(new THREE.BoxGeometry(0.52, 0.4, 1.05), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), Math.max(1, NW));
  [body, stripe, ghost, waste].forEach((m) => { m.frustumCulled = false; g.add(m); });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 0.95, 48), new THREE.MeshBasicMaterial({ color: col(ALERT).multiplyScalar(2), transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15; g.add(ring);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 1.1), new THREE.MeshBasicMaterial({ color: col("#ffe0c0").multiplyScalar(1.6), toneMapped: false })); blade.position.set(0, 0.14, -0.5); g.add(blade);
  const bGlow = glowSprite(ORANGE, 2.2, 0.5); bGlow.position.set(0, 0.3, 0); g.add(bGlow);
  const tmp = new THREE.Color(), cO = col(ORANGE), cB = col(BLUE), cA = col(ALERT);
  const pv = new THREE.Vector3(), tv = new THREE.Vector3();
  const blades = [new THREE.Vector3(), new THREE.Vector3()];
  void blades;

  const place = (inst: THREE.InstancedMesh, i: number, x: number, y: number, z: number, yaw: number, roll: number, sc = 1) => {
    dm.position.set(x, y, z); dm.rotation.set(0, yaw, roll); dm.scale.setScalar(sc); dm.updateMatrix(); inst.setMatrixAt(i, dm.matrix);
  };
  const hide = (inst: THREE.InstancedMesh, i: number) => { dm.position.set(0, -50, 0); dm.scale.setScalar(0.0001); dm.rotation.set(0, 0, 0); dm.updateMatrix(); inst.setMatrixAt(i, dm.matrix); };

  const update = (abs: number) => {
    const gate = [0, 0, 0, 0];
    const guessOn = smooth(inv(S(1).s - 0.1, S(1).s + 0.6, abs));
    TRAINS.forEach((tr, k) => {
      for (let j = 0; j < tr.n; j++) {
        const idx = tr.off + j; const ta = tr.ta[j];
        const vis = ta < hideAfter[k] && (k !== 0 || abs < hideAfter[0] + 3);
        let ok = false;
        if (vis) {
          const dt = abs - ta;
          const base = tr.d[j] === 0 ? cO : cB;
          let flash = 0, roll = 0, jit = 0;
          if (dt < 0) {
            const z = -dt * V;
            if (z < 26) {
              ok = true; place(body, idx, 0, 0.3, z, 0, 0); place(stripe, idx, 0, 0.52, z, 0, 0);
              for (let q = 0; q < 4; q++) gate[q] += Math.exp(-Math.pow((z - GZ[q]) / 0.55, 2));
            }
          } else {
            const s = dt * V;
            if (s < 24) {
              ok = true; const c = curves[1 + tr.d[j]]; const len = c.getLength(); const u = Math.min(1, s / len);
              c.getPointAt(u, pv); c.getTangentAt(u, tv);
              if (tr.mis[j] && dt < 0.9) { flash = Math.exp(-dt * 3.2); roll = 0.55 * Math.exp(-dt * 3) * Math.sin(dt * 22); jit = 0.1 * flash * Math.sin(dt * 50); }
              place(body, idx, pv.x + jit, 0.3, pv.z, Math.atan2(tv.x, tv.z), roll); place(stripe, idx, pv.x + jit, 0.52, pv.z, Math.atan2(tv.x, tv.z), roll);
            }
          }
          if (ok) {
            tmp.copy(base).lerp(cA, flash); body.setColorAt(idx, tmp.clone().multiplyScalar(0.38));
            stripe.setColorAt(idx, tmp.clone().multiplyScalar(1.0 + 1.6 * flash));
          }
          // ghost of the guess, running ahead on the guessed branch
          const tg = ta - 1.7; let gok = false;
          if (guessOn > 0.01 && abs >= tg && abs < ta) {
            const s = (abs - tg) * V * 0.8; const c = curves[1 + tr.g[j]]; c.getPointAt(Math.min(1, s / c.getLength()), pv); c.getTangentAt(Math.min(1, s / c.getLength()), tv);
            place(ghost, idx, pv.x, 0.32, pv.z, Math.atan2(tv.x, tv.z), 0); const fl = 0.45 + 0.4 * Math.sin(abs * 38 + j); ghost.setColorAt(idx, (tr.g[j] === 0 ? cO : cB).clone().multiplyScalar(1.3 * fl * guessOn)); gok = true;
          }
          if (!gok) hide(ghost, idx);
        }
        if (!ok) { hide(body, idx); hide(stripe, idx); hide(ghost, idx); }
      }
    });
    for (let i = 0; i < NCAR; i++) if (i >= 78 + 16 + 12) { hide(body, i); hide(stripe, i); hide(ghost, i); }
    body.instanceMatrix.needsUpdate = stripe.instanceMatrix.needsUpdate = ghost.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true; if (stripe.instanceColor) stripe.instanceColor.needsUpdate = true; if (ghost.instanceColor) ghost.instanceColor.needsUpdate = true;
    gateMats.forEach((m, q) => { const o = Math.min(1, gate[q]); m.color.copy(cO).multiplyScalar(0.2 + 1.1 * o); });
    // wasted speculative work: thrown off the track
    let ringK = 0, alertK = 0;
    MISSES.forEach((e, ei) => {
      const tau = abs - e.ta; const a = clamp(tau / 0.6);
      for (let m = 0; m < 3; m++) {
        const wi = ei * 3 + m;
        if (guessOn > 0.01 && tau >= 0 && tau < 0.6) {
          const side = (m + ei) % 2 ? 1 : -1;
          place(waste, wi, side * tau * (3 + m), 0.3 + tau * 2.4 - 4.9 * tau * tau * 0.5 + 0.2, (m + 1) * 1.7 + tau * 1.5, tau * 6 * side, tau * 5 * side, 1 - a * 0.7);
          waste.setColorAt(wi, cA.clone().multiplyScalar(1.5 * (1 - a)));
        } else hide(waste, wi);
      }
      if (tau >= 0 && tau < 0.7 && guessOn > 0.01) { ringK = Math.max(ringK, 1 - tau / 0.7); alertK = Math.max(alertK, Math.exp(-tau * 3)); }
    });
    waste.instanceMatrix.needsUpdate = true; if (waste.instanceColor) waste.instanceColor.needsUpdate = true;
    ring.visible = ringK > 0.01; const rs = 1 + (1 - ringK) * 3; ring.scale.set(rs, rs, rs); (ring.material as THREE.MeshBasicMaterial).opacity = ringK;
    alertL.intensity = 40 * alertK;
    // switch blade + signal heads follow the guess for the next car
    let k = ALL.findIndex((e) => e.ta > abs - 0.1); if (k < 0) k = ALL.length - 1;
    const cur = ALL[k], prev = ALL[Math.max(0, k - 1)];
    const w = smooth(inv(prev.ta, prev.ta + 0.25, abs));
    const gv = lerp(prev.g, cur.g, w) * guessOn + 0.5 * (1 - guessOn);
    blade.rotation.y = (gv - 0.5) * -0.5; blade.position.x = (gv - 0.5) * 0.28;
    heads.forEach((h, i) => { const on = i === 0 ? 1 - gv : gv; const m = h.material as THREE.MeshStandardMaterial; m.emissive.copy(cO).lerp(cA, alertK); m.emissiveIntensity = 0.3 + 3.2 * on * (0.8 + 0.2 * Math.sin(abs * 6)) + 2 * alertK; (headGlow[i].material as THREE.SpriteMaterial).opacity = 0.2 + 0.6 * on; headGlow[i].material.color.copy(m.emissive); });
    (bGlow.material as THREE.SpriteMaterial).opacity = 0.2 + 0.5 * guessOn * (0.6 + 0.4 * Math.sin(abs * 5));
  };
  return { group: g, update };
}

const shot = (cam: (D: number) => ShotInstance["cam"], D: number) => (ctx: ShotCtx): ShotInstance => { const w = yard(ctx); return { group: w.group, cam: cam(D), update: (_l: number, abs: number) => w.update(abs) }; };
const v = (x: number, y: number, z: number): [number, number, number] => [x, y, z];

export const film: FilmDef = {
  id: "s031", date: "2027-01-31", slug: "Why-Sorted-Data-Runs-Faster", title: sc.title, format: "short", accent: ORANGE, script: sc, timing,
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  grade: { bloom: 0.5 },
  shots: (TT): ShotDef[] => {
    const d = (a: number, b: number) => TT.start(b) - TT.start(a);
    return [
      { id: "aerial", start: 0, end: TT.start(1), build: shot((D) => [
        { t: 0, p: v(1.5, 14, 14), l: v(0, 0, -1), fov: 34, v: 0.6 },
        { t: D, p: v(0.4, 9.5, 11), l: v(0, 0, -2), fov: 34, v: 0 }], TT.start(1)) },
      { id: "guess", start: TT.start(1), end: TT.start(2), trans: "pulse", build: shot((D) => [
        { t: 0, p: v(2.8, 3.0, 5.4), l: v(0, 0.3, -2.2), fov: 36, v: 0.5 },
        { t: D, p: v(-1.6, 3.6, 6.2), l: v(0, 0.2, -2.6), fov: 36, v: 0 }], d(1, 2)) },
      { id: "line", start: TT.start(2), end: TT.start(3), trans: "whip", build: shot((D) => [
        { t: 0, p: v(2.0, 1.0, 16), l: v(0, 0.2, 6), fov: 34, v: 0.5 },
        { t: D, p: v(1.2, 1.3, 12.5), l: v(0, 0.2, 3.5), fov: 34, v: 0 }], d(2, 3)) },
      { id: "fork", start: TT.start(3), end: TT.start(4), trans: "cut", build: shot((D) => [
        { t: 0, p: v(-3.2, 1.8, 5.6), l: v(0, 0.2, -1), fov: 36, v: 0.5 },
        { t: D, p: v(1.8, 2.4, 6.4), l: v(0, 0.2, -2), fov: 36, v: 0 }], d(3, 4)) },
      { id: "sorted", start: TT.start(4), end: TT.start(5), trans: "dip", build: shot((D) => [
        { t: 0, p: v(-1.0, 9.5, 11), l: v(0, 0, -2.5), fov: 34, v: 0.4 },
        { t: D, p: v(1.8, 7.0, 8.5), l: v(0, 0, -3), fov: 34, v: 0 }], d(4, 5)) },
      { id: "random", start: TT.start(5), end: TT.start(6), trans: "whip", build: shot((D) => [
        { t: 0, p: v(3.4, 1.9, 6.0), l: v(0, 0.3, -1.5), fov: 36, v: 0.6 },
        { t: D, p: v(-3.0, 2.8, 6.4), l: v(0, 0.3, -2.2), fov: 36, v: 0 }], d(5, 6)) },
      { id: "calm", start: TT.start(6), end: TT.total, trans: "dip", build: shot((D) => [
        { t: 0, p: v(0, 6.5, 10.5), l: v(0, 0, -2.5), fov: 34, v: 0.3 },
        { t: D, p: v(0, 10.5, 15.5), l: v(0, 0, -3), fov: 34, v: 0 }], TT.total - TT.start(6)) },
    ];
  },
  overlay: ({ t }) => {
    const top = 200;
    // tick row for sorted + random shots
    const row = (key: string, a: number, b: number, evs: EventCar[]) => {
      const k = win(t, a, a + 0.4, b - 0.3, b); if (k < 0.01) return null;
      const list = evs.slice(-14);
      return <div key={key} style={{ position: "absolute", left: 0, right: 0, top: 1110, textAlign: "center", opacity: k, fontFamily: FONT_MONO, fontWeight: 900, fontSize: 84, letterSpacing: 4 }}>
        {list.map((e, i) => (e.ta <= t ? <span key={i} style={{ color: e.mis ? "#ff4a4a" : "#9dff9a", textShadow: "0 4px 18px rgba(0,0,0,.7)" }}>{e.mis ? "✗" : "✓"}</span> : null))}
      </div>;
    };
    const sortedEvs = ALL.filter((e) => e.ta >= shot5[0] + 0.2 && e.ta < shot5[1]).filter((e) => e.ta >= shot5[0] + 0.2);
    const randEvs = ALL.filter((e) => e.ta >= shot6[0] + 0.2 && e.ta < shot6[1]);
    return <>
      {kin("a", t, F(T, "same code").s - 0.1, F(T, "faster").s - 0.1, <>Same code</>, { top, size: 150 })}
      {kin("b", t, F(T, "faster").s - 0.1, S(0).e + 0.2, <>on <span style={{ color: ORANGE }}>sorted</span> data</>, { top, size: 124 })}
      {kin("c", t, F(T, "guess").s - 0.1, S(1).e + 0.1, <>a <span style={{ color: ORANGE }}>guess</span></>, { top, size: 170 })}
      {kin("c2", t, F(T, "processor").s - 0.1, S(1).e + 0.1, <>your CPU makes</>, { top: 400, size: 72, weight: 800 })}
      {kin("d", t, F(T, "assembly line").s - 0.1, S(2).e, <>Assembly line</>, { top, size: 124, color: ORANGE })}
      {kin("d2", t, F(T, "starting").s - 0.1, S(2).e, <>next starts early</>, { top: 350, size: 76 })}
      {kin("e", t, F(T, "if statement").s - 0.1, F(T, "guess", 1).s - 0.15, <>if = a <span style={{ color: ORANGE }}>fork</span></>, { top, size: 140 })}
      {kin("f", t, F(T, "guess", 1).s - 0.1, S(3).e + 0.2, <>guess <span style={{ color: ORANGE }}>first</span></>, { top, size: 140 })}
      {kin("g", t, S(4).s + 0.2, S(4).e - 0.1, <>Sorted: <span style={{ color: "#9dff9a" }}>right</span></>, { top, size: 130 })}
      {row("r1", shot5[0] + 0.2, shot5[1], sortedEvs)}
      {kin("h", t, S(5).s + 0.1, S(5).e - 0.1, <>Random: <span style={{ color: "#ff4a4a" }}>wrong</span></>, { top, size: 124 })}
      {kin("h2", t, F(T, "throws away").s - 0.1, S(5).e - 0.05, <>work thrown away</>, { top: 350, size: 76 })}
      {row("r2", shot6[0] + 0.2, shot6[1], randEvs)}
      {kin("i", t, S(6).s + 0.2, F(T, "hardware").s + 0.3, <>Code + <span style={{ color: ORANGE }}>hardware</span></>, { top, size: 120 })}
      {kin("j", t, F(T, "predict you").s - 0.1, S(6).e + 0.1, <>how well it can <span style={{ color: ORANGE }}>predict you</span></>, { top: 350, size: 76 })}
      {kin("k", t, S(7).s + 0.1, S(7).e - 0.1, <>Predictable<br /><span style={{ color: ORANGE }}>= fast</span></>, { top: 190, size: 130 })}
    </>;
  },
};
void lerp;
