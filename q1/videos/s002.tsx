import React from "react";
import * as THREE from "three";
import { C, FONT_MONO, FONT_SANS, SCHOOL } from "../../components/brand/tokens";
import { easeOutBack, easeOutCubic, easeOutExpo, inv, lerp, mulberry32, smooth, win } from "../../components/core/math";
import { RoundedBoxGeometry } from "../../components/core/common";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance } from "../kit/types";
import { getTiming } from "../kit/timing";
import { glowSprite, motes } from "../kit/stage";
import { backdrop, fade, glassMat, glossFloor, glowMat, lights, solidMat, textPlane } from "../kit/props/film-a-common";
import { Pop } from "../kit/props/film-a-ui";
import script from "../scripts/s002.json";

const ACCENT = SCHOOL.cs; // #8fb7ef
const ORANGE = C.orange;
const DEEP = "#3b4fd0";
const sc = script as unknown as Script;
const timing = getTiming(sc);
const lift = (d: number, fov: number, f = 0.14) => 2 * f * d * Math.tan((fov * Math.PI) / 360);

/** Lit lab: cyclorama gradient, glossy dark floor, key + coloured rims, dust. */
function lab(ctx: ShotCtx, g: THREE.Group, seed = 3) {
  g.add(backdrop("#162a55", "#5f8fcf", "#3d6aa8"));
  g.add(glossFloor(ctx.env, -0.32, "#2a4a80", 0.12, 0.45));
  lights(g, { key: "#ffffff", rim: ACCENT, fill: "#ffd9c9", amb: 0.65, keyI: 2.8 });
  const m = motes(150, [16, 7, 16], "#ffffff", seed, 0.05); m.points.position.set(1.5, 2, 0); g.add(m.points);
  return m;
}

/** Glass number line (slab + ticks every 0.1). len in value units, S = world units per 1.0 */
function numberLine(S: number, from = -0.1, to = 1.1) {
  const g = new THREE.Group();
  const w = (to - from) * S;
  const slab = new THREE.Mesh(new RoundedBoxGeometry(w, 0.1, 1.5, 4, 0.04), glassMat("#cfe3ff", 0.5, 0.25));
  slab.position.set(((from + to) / 2) * S, -0.2, 0); g.add(slab);
  for (let i = Math.ceil(from * 10); i <= Math.floor(to * 10); i++) {
    const big = i % 5 === 0;
    const tk = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, big ? 0.55 : 0.32), glowMat("#ffffff", 1.4, 0.95));
    tk.position.set((i / 10) * S, -0.14, 0.45); g.add(tk);
  }
  return g;
}

/** Unit-width glass tile (scale.x = width). */
function unitTile(h: number, d: number, hex: string, op = 0.7, emis = 0.55) {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry(1, h, d);
  g.add(new THREE.Mesh(geo, glassMat(hex, op, emis)));
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9 })));
  return g;
}
const frame = (w: number, h: number, d: number, hex: string, op = 0.9) => {
  const geo = new THREE.BoxGeometry(w, h, d);
  return new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: op }));
};
const label = (s: string, h = 0.34, color = "#ffffff", glow?: string) => { const p = textPlane(s, { h, weight: 800, glow }); p.setText(s, color); return p; };

/* ---------------- Shot A: 0.1 + 0.2 slide into the 0.3 slot, stray four ---------------- */
function shotA(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); const m = lab(ctx, g, 3);
  const S = 6; g.add(numberLine(S, -0.15, 0.55));
  const slotW = 0.3 * S; const H = 0.5, D = 1.0;
  const slot = frame(slotW, 0.62, D + 0.1, "#ffffff"); slot.position.set(slotW / 2, 0.06, 0); g.add(slot);
  const t1 = unitTile(H, D, ORANGE, 0.78, 0.5); t1.scale.x = 0.6; g.add(t1);
  const t2 = unitTile(H, D, DEEP, 0.78, 0.55); t2.scale.x = 1.2; g.add(t2);
  const l1 = label("0.1", 0.36); const l2 = label("0.2", 0.36); const l3 = label("0.3", 0.42);
  [l1.mesh, l2.mesh, l3.mesh].forEach((x) => g.add(x));
  const stray = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.5, D), glowMat(ACCENT, 3.2, 1)); g.add(stray);
  const halo = glowSprite(ACCENT, 1.6, 0.9); g.add(halo);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.26, 48), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); g.add(ring);
  const wOne = T.find("one", 0), wTwo = T.find("two", 0), wIsnt = T.find("isn't", 0), wFour = T.find("four", 0), wZeros = T.find("zeros", 0);
  const P = ctx.fmt.portrait; const fov = 32;
  return {
    group: g,
    cam: [
      { t: 0, p: [-2.4, 2.6, 12.5], l: [1.6, 0.2 - lift(12.5, fov), 0], fov, v: 0.4 },
      { t: 3.0, p: [0.2, 1.7, 9.2], l: [1.5, 0.15 - lift(9.2, fov), 0], fov, v: 0.8 },
      { t: 5.2, p: [1.4, 1.1, 6.6], l: [1.7, 0.1 - lift(6.6, fov), 0], fov: 30, v: 0.5 },
      { t: 9.6, p: [1.9, 0.9, 5.3], l: [1.82, 0.12 - lift(5.3, 30), 0], fov: 30, v: 0 },
    ],
    update: (_l, abs) => {
      const a1 = easeOutExpo(inv(wOne.s - 0.5, wOne.s + 0.35, abs));
      const a2 = easeOutExpo(inv(wTwo.s - 0.5, wTwo.s + 0.4, abs));
      t1.position.set(lerp(-3.4, 0.3, a1), H / 2 - 0.15 + (1 - a1) * 0.6, 0); t1.scale.x = 0.6;
      t2.position.set(lerp(6.6, 0.6 + 0.6, a2), H / 2 - 0.15 + (1 - a2) * 0.6, 0);
      fade(t1, smooth(inv(wOne.s - 0.5, wOne.s - 0.1, abs))); fade(t2, smooth(inv(wTwo.s - 0.5, wTwo.s - 0.1, abs)));
      l1.mesh.position.set(0.3, 0.78, 0.2); l2.mesh.position.set(1.2, 0.78, 0.2); l3.mesh.position.set(0.9, 1.38, 0.2);
      fade(l1.mesh, win(abs, wOne.s - 0.2, wOne.s + 0.1, wIsnt.s, wIsnt.s + 0.3));
      fade(l2.mesh, win(abs, wTwo.s - 0.2, wTwo.s + 0.1, wIsnt.s, wIsnt.s + 0.3));
      fade(l3.mesh, smooth(inv(wIsnt.s, wIsnt.e + 0.3, abs)));
      const miss = smooth(inv(wIsnt.s, wIsnt.e + 0.5, abs));
      slot.material.opacity = 0.7 + 0.3 * Math.sin(abs * 9) * miss; (slot.material as THREE.LineBasicMaterial).color.set(miss > 0.1 ? ACCENT : "#ffffff");
      const sp = easeOutBack(inv(wFour.s - 0.15, wFour.s + 0.3, abs), 2.2);
      stray.position.set(slotW + 0.07 + (1 - Math.min(1, sp)) * 0.6, 0.1 + (1 - Math.min(1, sp)) * 0.7, 0); stray.scale.setScalar(Math.max(0.001, sp)); fade(stray, inv(wFour.s - 0.15, wFour.s + 0.05, abs));
      halo.position.set(slotW + 0.1, 0.2, 0.6); fade(halo, inv(wFour.s - 0.1, wFour.s + 0.3, abs) * (0.7 + 0.3 * Math.sin(abs * 7)));
      const rg = inv(wFour.s, wFour.s + 0.9, abs); ring.position.set(slotW + 0.1, 0.15, 0.6); ring.scale.setScalar(1 + rg * 7); (ring.material as THREE.MeshBasicMaterial).opacity = (1 - rg) * 0.9 * (rg > 0 ? 1 : 0);
      void wZeros; m.update(abs);
    },
  };
}

/* ---------------- Shot B: binary halves click into place, 0.5 locks ---------------- */
function shotB(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); const m = lab(ctx, g, 5);
  const S = 3.8; g.add(numberLine(S, -0.12, 1.1));
  const H = 0.5, D = 1.0;
  const defs = [{ v: 0.5, hex: DEEP, lab: "1/2", w: T.find("halves", 0) }, { v: 0.25, hex: "#5a79e6", lab: "1/4", w: T.find("quarters", 0) }, { v: 0.125, hex: "#7aa0f0", lab: "1/8", w: T.find("eighths", 0) }, { v: 0.0625, hex: "#a8c8ff", lab: "1/16", w: T.find("so on", 0) }];
  let acc = 0;
  const tiles = defs.map((d, i) => {
    const x0 = acc * S, w = d.v * S; acc += d.v;
    const t = unitTile(H, D, d.hex, 0.8, 0.5); t.scale.x = w - 0.04; g.add(t);
    const l = label(d.lab, i === 0 ? 0.42 : 0.3); g.add(l.mesh);
    return { t, l, x: x0 + w / 2, w, def: d };
  });
  const slot = frame(0.5 * S, 0.62, D + 0.1, "#ffffff"); slot.position.set(0.25 * S, 0.06, 0); g.add(slot);
  const lock = label("0.5", 0.5, "#ffffff", ACCENT); lock.mesh.position.set(0.25 * S, 1.45, 0.2); g.add(lock.mesh);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.27, 64), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; g.add(ring);
  const halo = glowSprite(ACCENT, 6, 0.0); halo.position.set(0.25 * S, 0.2, 0.5); g.add(halo);
  const s3 = T.sentence(3), wHalf = T.find("half", 0), wFits = T.find("fits", 0);
  const fov = 32;
  return {
    group: g,
    cam: [
      { t: 0, p: [-3.0, 2.4, 12.4], l: [1.7, 0.1 - lift(12.4, fov), 0], fov, v: 0.5 },
      { t: 4.5, p: [-0.4, 2.0, 11.2], l: [1.7, 0.1 - lift(11.2, fov), 0], fov, v: 0.7 },
      { t: 8.2, p: [0.9, 1.5, 9.8], l: [0.9, 0.15 - lift(9.8, fov), 0], fov: 28, v: 0.5 },
      { t: 10.6, p: [1.0, 1.3, 8.2], l: [1.0, 0.3 - lift(8.2, 26), 0], fov: 26, v: 0 },
    ],
    update: (_l, abs) => {
      const lk = easeOutBack(inv(wFits.s, wFits.s + 0.5, abs), 1.8);
      tiles.forEach((tt, i) => {
        const a = easeOutBack(inv(tt.def.w.s - 0.2, tt.def.w.s + 0.45, abs), 1.9);
        const drop = (1 - Math.min(1, a)) * 3.2;
        const away = i === 0 ? 0 : smooth(inv(s3.s, s3.s + 0.7, abs));
        tt.t.position.set(tt.x + away * 1.4 * i, H / 2 - 0.15 + drop + away * (1.2 + i * 0.5), -away * 1.8);
        fade(tt.t, smooth(inv(tt.def.w.s - 0.25, tt.def.w.s, abs)) * (1 - away));
        tt.l.mesh.position.set(tt.x, 0.85 + drop * 0.5 + (i === 0 ? 0 : 0), 0.3);
        fade(tt.l.mesh, smooth(inv(tt.def.w.s - 0.05, tt.def.w.s + 0.25, abs)) * (i === 0 ? 1 - lk * 0.0 : 1 - away));
      });
      tiles[0].l.mesh.position.y = 0.88; tiles[0].l.mesh.visible = abs < s3.s + 0.1;
      const t0 = tiles[0].t; const gl = inv(wFits.s, wFits.s + 0.3, abs);
      ((t0.children[0] as THREE.Mesh).material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.5 + gl * (1.7 - 1.7 * inv(wFits.s + 0.4, wFits.s + 1.6, abs));
      t0.position.y += -Math.sin(Math.min(1, inv(wFits.s, wFits.s + 0.35, abs)) * Math.PI) * 0.12;
      fade(lock.mesh, 0);
      slot.material.opacity = smooth(inv(s3.s - 0.1, s3.s + 0.4, abs));
      const r = inv(wFits.s + 0.1, wFits.s + 1.3, abs); ring.position.set(0.25 * S, -0.1, 0); ring.scale.setScalar(1 + r * 9); (ring.material as THREE.MeshBasicMaterial).opacity = r > 0 ? (1 - r) * 0.9 : 0;
      fade(halo, 0.6 * smooth(inv(wFits.s, wFits.s + 0.5, abs)) * (1 - inv(wHalf.e, wHalf.e + 1.5, abs)));
      m.update(abs);
    },
  };
}

/* ---------------- Shot C: tiling 0.1 - the sliver never closes, endless zoom, cutoff ---------------- */
// 0.1 in binary = 0.000110011001100... -> bits at 2^-4,2^-5, 2^-8,2^-9, ... (each level 1/16 of the one before)
function shotC(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); const m = lab(ctx, g, 8);
  const S = 6, END = 0.1 * S; // slot end = limit point
  const slab = new THREE.Mesh(new RoundedBoxGeometry(300, 0.1, 1.5, 2, 0.04), glassMat("#cfe3ff", 0.5, 0.25)); slab.position.set(END, -0.2, 0); g.add(slab);
  const zoomG = new THREE.Group(); g.add(zoomG); // x-scaled about END
  const ticks = new THREE.Group(); zoomG.add(ticks);
  for (let i = 0; i <= 12; i++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, i % 5 === 0 ? 0.5 : 0.3), glowMat("#ffffff", 1.4, 0.95)); tk.position.set(((i - 2) / 10) * 0.6 * 1.0 + 0.0, -0.14, 0.45); ticks.add(tk); }
  const H = 0.5, D = 1.0;
  const slot = frame(END, 0.62, D + 0.1, "#ffffff"); slot.position.set(END / 2, 0.06, 0); zoomG.add(slot);
  type Tile = { g: THREE.Group; x: number; w: number; lvl: number; ord: number };
  const tiles: Tile[] = []; const slivers: { m: THREE.Mesh; x: number; w: number }[] = [];
  let cum = 0;
  for (let k = 0; k < 4; k++) {
    const f = Math.pow(16, -k);
    for (const bit of [4, 5]) { const w = Math.pow(2, -bit) * S * f; const t = unitTile(H, D, k % 2 === 0 ? ORANGE : "#ff8d5e", 0.82, 0.55); zoomG.add(t); tiles.push({ g: t, x: cum + w / 2, w, lvl: k, ord: bit - 4 }); cum += w; }
    const gw = END - cum; const sl = new THREE.Mesh(new THREE.BoxGeometry(1, H + 0.14, D + 0.08), glowMat(ACCENT, 2.8, 0.95)); zoomG.add(sl); slivers.push({ m: sl, x: cum + gw / 2, w: gw });
  }
  const zoomEndGap = END - cum; void zoomEndGap;
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.0, 1.6), glassMat("#0d0c11", 0.9, 0.0)); g.add(shutter);
  const shutterEdge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 1.6), glowMat("#ffffff", 3, 1)); g.add(shutterEdge);
  const lab1 = label("0.1", 0.4); lab1.mesh.position.set(END / 2, 0.95, 0.3); zoomG.add(lab1.mesh); // not scaled visually (text) -> fade as zoom starts
  const halo = glowSprite(ACCENT, 3, 0.0); g.add(halo);
  const s4 = T.sentence(4), s5 = T.sentence(5);
  const wNever = T.find("never", 0), wCuts = T.find("cuts", 0), wThird = T.find("one third", 0), wKeeps = T.find("keeps", 0), wError = T.find("error", 0);
  const levelT = [wNever.s + 0.6, wThird.s - 0.1, wKeeps.s + 1.5, wCuts.s - 0.6];
  // zoom exponent z(abs): level k reached at levelT[k]  -> piecewise smooth
  const zOf = (abs: number) => {
    if (abs < levelT[0]) return 0;
    let z = 0;
    for (let k = 0; k < 3; k++) z += smooth(inv(levelT[k], levelT[k + 1], abs));
    return z + 0.55 * smooth(inv(wCuts.s - 0.2, wCuts.s + 1.2, abs));
  };
  const fov = 32; const d0 = 10.5;
  return {
    group: g,
    cam: [
      { t: 0, p: [-1.5, 2.6, 12.5], l: [0.8, 0.1 - lift(12.5, fov), 0], fov, v: 0.4 },
      { t: 5.0, p: [0.2, 1.6, 10.5], l: [END - 0.2, 0.1 - lift(10.5, fov), 0], fov, v: 0.7 },
      { t: 11.0, p: [END + 0.2, 1.1, 8.8], l: [END, 0.1 - lift(8.8, fov), 0], fov: 30, v: 0.3 },
      { t: 18.0, p: [END + 0.5, 0.8, 6.8], l: [END, 0.15 - lift(6.8, 28), 0], fov: 28, v: 0 },
    ],
    update: (_l, abs) => {
      const z = zOf(abs); const s = Math.pow(16, z);
      zoomG.scale.set(s, 1, 1); zoomG.position.set(END * (1 - s), 0, 0);
      fade(ticks, 1 - inv(0.25, 0.9, z));
      const base = s4.s + 0.15;
      tiles.forEach((t) => {
        const appear = t.lvl === 0 ? base + 0.45 * t.ord : lerp(levelT[t.lvl - 1] - 0.1, levelT[t.lvl - 1] + 0.1, 0) + (t.lvl > 0 ? 0 : 0);
        const lvlAt = t.lvl === 0 ? appear : levelT[t.lvl - 1] + 0.25 * t.ord + 0.1;
        const a = easeOutBack(inv(lvlAt, lvlAt + 0.5, abs), 1.7);
        t.g.position.set(t.x, H / 2 - 0.15 + (1 - Math.min(1, a)) * 1.5, 0); t.g.scale.set(t.w - (t.lvl === 0 ? 0.02 : t.w * 0.03), Math.max(0.001, a), 1);
        fade(t.g, smooth(inv(lvlAt - 0.05, lvlAt + 0.15, abs)) * (t.lvl > 3 ? 0 : 1));
      });
      slivers.forEach((sv, k) => {
        const on = k === 0 ? base + 0.9 : levelT[k - 1] + 0.7; const off = k < 3 ? levelT[k] - 0.05 : 1e9;
        const kk = win(abs, on, on + 0.35, off, off + 0.35);
        sv.m.position.set(sv.x, 0.02, 0); sv.m.scale.set(Math.max(1e-5, sv.w), 1, 1);
        fade(sv.m, kk * (0.8 + 0.2 * Math.sin(abs * 8)));
      });
      fade(lab1.mesh, win(abs, s4.s, s4.s + 0.5, wNever.s + 0.3, wNever.s + 0.8));
      lab1.mesh.scale.set(1 / s, 1, 1);
      // shutter: slices the endless repeat after the 4th level of tiles, leaving a hairline residue
      const cutX = END - slivers[3].w; const sx = END + (cutX - END) * s;
      const drop = easeOutExpo(inv(wCuts.s - 0.1, wCuts.s + 0.35, abs));
      shutter.position.set(sx, 3.2 - drop * 3.2 + 0.9, 0.0); shutterEdge.position.set(sx, 3.2 - drop * 3.2 - 0.1, 0.0);
      fade(shutter, inv(wCuts.s - 0.2, wCuts.s, abs)); fade(shutterEdge, inv(wCuts.s - 0.2, wCuts.s, abs));
      const sp = slivers[3]; const sliverX = END + (sp.x - END) * s;
      halo.position.set(sliverX, 0.1, 0.8); halo.scale.setScalar(2.2 + Math.sin(abs * 6) * 0.3); fade(halo, 0.85 * smooth(inv(wCuts.s + 0.3, wCuts.s + 1.0, abs)));
      void wError; void s5;
      m.update(abs);
    },
  };
}

/* ---------------- Shot D: two slightly-off pieces add, the stray four ---------------- */
function shotD(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); const m = lab(ctx, g, 11);
  const S = 6; g.add(numberLine(S, -0.15, 0.5));
  const H = 0.5, D = 1.0;
  const s6 = T.sentence(6); const wAdd = T.find("add", 0), wFour = T.find("four", 1);
  const a = unitTile(H, D, ORANGE, 0.8, 0.5); a.scale.x = 0.6 - 0.05; g.add(a);
  const b = unitTile(H, D, DEEP, 0.8, 0.55); b.scale.x = 1.2 - 0.05; g.add(b);
  const sa = new THREE.Mesh(new THREE.BoxGeometry(0.05, H + 0.1, D), glowMat(ACCENT, 3, 1)); g.add(sa);
  const sb = sa.clone(); g.add(sb);
  const spark = glowSprite(ACCENT, 1.3, 0.0); g.add(spark);
  const fov = 30;
  return {
    group: g,
    cam: [
      { t: 0, p: [0.3, 1.6, 8.0], l: [1.0, 0.1 - lift(8, fov), 0], fov, v: 0.6 },
      { t: 2.5, p: [1.4, 0.9, 4.8], l: [1.8, 0.15 - lift(4.8, fov), 0], fov: 28, v: 0 },
    ],
    update: (_l, abs) => {
      const k = easeOutCubic(inv(wAdd.s - 0.4, wAdd.e + 0.7, abs));
      a.position.set(lerp(-1.2, 0.275, k), H / 2 - 0.15, 0); b.position.set(lerp(4.2, 0.55 + 0.6 - 0.025 + 0.0, k) + 0.05, H / 2 - 0.15, 0);
      sa.position.set(0.6 - 0.0, 0.0, 0); sa.scale.set(1, 1, 1);
      fade(sa, k * 0.0); fade(sb, 0);
      const jn = 0.6 + 1.2 - 0.05 + 0.0;
      sb.position.set(jn + 0.06, 0.0, 0); sb.visible = k > 0.98;
      const pf = smooth(inv(wFour.s - 0.2, wFour.s + 0.2, abs)); fade(sb, pf * (0.75 + 0.25 * Math.sin(abs * 14)));
      spark.position.set(jn + 0.06, 0.2, 0.7); fade(spark, pf * (0.6 + 0.4 * Math.sin(abs * 14)));
      m.update(abs);
    },
  };
}

/* ---------------- Shot E: whole cents - gapless coins replace the decimal tiles ---------------- */
function shotE(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); lab(ctx, g, 14);
  const rnd = mulberry32(5);
  const coinMat = new THREE.MeshStandardMaterial({ color: SCHOOL.professional, metalness: 0.7, roughness: 0.38, envMapIntensity: 0.7, emissive: "#000000", emissiveIntensity: 0 });
  const cols = 8, rows = 6, r = 0.36;
  const geo = new THREE.CylinderGeometry(r, r, 0.12, 40);
  const inst = new THREE.InstancedMesh(geo, coinMat, cols * rows); g.add(inst);
  const rim = new THREE.InstancedMesh(new THREE.TorusGeometry(r * 0.88, 0.018, 8, 40), glowMat("#f2c36b", 0.5, 0.8), cols * rows); g.add(rim);
  const s7 = T.sentence(7); const wCents = T.find("whole cents", 0);
  const dummy = new THREE.Object3D(); const delays: number[] = [];
  for (let i = 0; i < cols * rows; i++) delays.push((i % cols) * 0.05 + Math.floor(i / cols) * 0.09 + rnd() * 0.06);
  const fov = 30;
  return {
    group: g,
    cam: [
      { t: 0, p: [-2.6, 4.2, 8.2], l: [0, 0.2 - lift(8.2, fov, 0.16), 0], fov, v: 0.5 },
      { t: 4.6, p: [1.4, 3.4, 7.0], l: [0, 0.2 - lift(7.0, fov, 0.16), 0], fov, v: 0 },
    ],
    update: (_l, abs) => {
      const w = cols * 2 * r, h = rows * 2 * r * 0.866;
      for (let i = 0; i < cols * rows; i++) {
        const cx = i % cols, cy = Math.floor(i / cols);
        const a = easeOutBack(inv(s7.s + delays[i], s7.s + delays[i] + 0.55, abs), 1.4);
        const x = cx * 2 * r + (cy % 2) * r - w / 2 + r, z = cy * 2 * r * 0.866 - h / 2 + 0.2;
        dummy.position.set(x, 0.0 + (1 - Math.min(1, a)) * 4, z); dummy.rotation.set(Math.PI * (1 - Math.min(1, a)), 0, 0); dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
        dummy.rotation.set(Math.PI / 2 + Math.PI * (1 - Math.min(1, a)), 0, 0); dummy.position.y += 0.07; dummy.updateMatrix(); rim.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true; rim.instanceMatrix.needsUpdate = true;
      void wCents;
    },
  };
}

/* ---------------- Shot F: pull back, the faint sliver remains ---------------- */
function shotF(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); const m = lab(ctx, g, 17);
  const S = 3.8; g.add(numberLine(S, -0.12, 1.12));
  const H = 0.4, D = 1.0;
  const t1 = unitTile(H, D, ORANGE, 0.7, 0.4); t1.scale.x = 0.1 * S - 0.01; t1.position.set(0.05 * S, H / 2 - 0.15, 0); g.add(t1);
  const t2 = unitTile(H, D, DEEP, 0.7, 0.4); t2.scale.x = 0.2 * S - 0.01; t2.position.set(0.2 * S, H / 2 - 0.15, 0); g.add(t2);
  const sl = new THREE.Mesh(new THREE.BoxGeometry(0.035, H, D), glowMat(ACCENT, 2.6, 1)); sl.position.set(0.3 * S + 0.02, H / 2 - 0.15, 0); g.add(sl);
  const halo = glowSprite(ACCENT, 1.2, 0.5); halo.position.set(0.3 * S + 0.02, 0.2, 0.6); g.add(halo);
  const s8 = T.sentence(8); const fov = 30;
  return {
    group: g,
    cam: [
      { t: 0, p: [0.8, 1.2, 4.6], l: [0.9, 0.1 - lift(4.6, fov), 0], fov, v: 0.4 },
      { t: 3.0, p: [1.4, 2.2, 8.5], l: [1.9, 0.1 - lift(8.5, fov), 0], fov, v: 0.5 },
      { t: 8.0, p: [2.2, 2.9, 13.0], l: [2.0, 0.1 - lift(13, fov), 0], fov, v: 0 },
    ],
    update: (_l, abs) => { fade(halo, 0.45 + 0.2 * Math.sin(abs * 3)); void s8; m.update(abs); },
  };
}

/** raise cameras for a more 3D, downward-looking view (floor reflections, depth) */
const hi = (b: (c: ShotCtx) => ShotInstance) => (c: ShotCtx): ShotInstance => { const i = b(c); i.cam = i.cam.map((k) => ({ ...k, p: [k.p[0], k.p[1] * 1.5 + 1.2, k.p[2] * 1.35] as [number, number, number] })); return i; };
export const film: FilmDef = {
  id: "s002", date: "2027-01-02", slug: "Why-0.1-Plus-0.2-Isnt-0.3", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => [
    { id: "slot", start: 0, end: T.start(2), build: hi(shotA) },
    { id: "halves", start: T.start(2), end: T.start(4), trans: "pulse", build: hi(shotB) },
    { id: "sliver", start: T.start(4), end: T.start(6), trans: "whip", build: hi(shotC) },
    { id: "sum", start: T.start(6), end: T.start(7), trans: "flash", build: hi(shotD) },
    { id: "cents", start: T.start(7), end: T.start(8), trans: "dip", build: hi(shotE) },
    { id: "pull", start: T.start(8), end: T.total, trans: "dip", build: hi(shotF) },
  ],
  overlay: ({ t, T, fmt }) => {
    const s0 = T.sentence(0), wFour = T.find("four", 0), wZeros = T.find("zeros", 0), wThree = T.find("three", 1);
    const digits = "0.30000000000000004"; const nZ = Math.round(lerp(3, 18, inv(wThree.e + 0.1, wFour.s - 0.05, t)));
    const shown = t < wFour.s - 0.05 ? digits.slice(0, nZ) : digits;
    const pill = (a: number, b: number, key: string) => {
      const k = win(t, a, a + 0.25, b - 0.2, b); if (k <= 0) return null;
      const four = t >= wFour.s - 0.05; const main = shown.slice(0, 18); const last = shown.slice(18);
      const pulse = 1 + 0.18 * Math.sin(t * 12) * (four ? 1 : 0);
      return <div key={key} style={{ position: "absolute", left: 0, right: 0, top: 168, display: "flex", justifyContent: "center", opacity: k }}>
        <div style={{ background: "rgba(13,12,17,.82)", border: `2px solid ${ACCENT}66`, borderRadius: 28, padding: "20px 34px", fontFamily: FONT_MONO, fontWeight: 700, fontSize: 62, letterSpacing: -1, color: "#ffffff", boxShadow: `0 0 60px ${ACCENT}44`, whiteSpace: "nowrap" }}>
          {main}<span style={{ color: ACCENT, display: "inline-block", transform: `scale(${pulse})`, textShadow: `0 0 28px ${ACCENT}, 0 0 60px ${ACCENT}` }}>{last}</span>
        </div></div>;
    };
    const s4 = T.sentence(4), wFif = T.find("fifteen", 0), wSev = T.find("seventeen", 0);
    return <>
      <Pop t={t} a={s0.s + 0.05} b={s0.e + 0.2} top={fmt.portrait ? 190 : 100} size={150} color={C.cream}>0.1 + 0.2 <span style={{ color: ORANGE }}>≠</span> 0.3</Pop>
      {pill(wThree.s - 0.15, T.sentence(1).e + 0.2, "p")}
      <Pop t={t} a={T.find("binary", 0).s - 0.1} b={T.find("binary", 0).e + 1.0} top={200} size={130}>Binary</Pop>
      <Pop t={t} a={T.sentence(3).s + 0.5} b={T.sentence(3).e + 0.2} top={200} size={150}>0.5 = <span style={{ color: ACCENT }}>½</span></Pop>
      <Pop t={t} a={s4.s + 0.3} b={T.find("never", 0).e + 3.6} top={200} size={96} font={FONT_MONO} weight={700}>0.1 = 0.0<span style={{ color: ORANGE }}>0011</span><span style={{ color: ORANGE }}>0011</span>…</Pop>
      <Pop t={t} a={wFif.s - 0.2} b={wSev.e + 1.2} top={190} size={118}>15–17 <span style={{ color: ACCENT }}>digits</span></Pop>
      <Pop t={t} a={T.sentence(7).s + 0.3} b={T.sentence(7).e + 0.1} top={190} size={130}>Whole <span style={{ color: SCHOOL.professional }}>cents</span></Pop>
      <Pop t={t} a={T.find("honest", 0).s - 0.1} b={T.total - 1.8} top={190} size={118}>Honest about<br /><span style={{ color: ACCENT }}>their limits</span></Pop>
      {void wZeros}
    </>;
  },
};
