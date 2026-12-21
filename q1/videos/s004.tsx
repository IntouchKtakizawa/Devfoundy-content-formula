import React from "react";
import * as THREE from "three";
import { C, FONT_MONO, SCHOOL } from "../../components/brand/tokens";
import { easeOutBack, easeOutExpo, inv, lerp, mulberry32, smooth, win } from "../../components/core/math";
import { RoundedBoxGeometry } from "../../components/core/common";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance } from "../kit/types";
import { getTiming } from "../kit/timing";
import { glowSprite, motes } from "../kit/stage";
import { backdrop, fade, glowMat, lights, textPlane } from "../kit/props/film-a-common";
import { Pop } from "../kit/props/film-a-ui";
import script from "../scripts/s004.json";

const ACCENT = SCHOOL.ai; // #ae9de9
const sc = script as unknown as Script;
const timing = getTiming(sc);
const PAL = ["#ae9de9", "#9885e6", "#c9bcf5", "#8a76de", "#b8a8f0", "#a08fe8"];
const DARK = "#17122e";

type Spec = { text: string; w: number; x: number; z: number; id: number | null; pal: number };
// illustrative split; IDs are examples, not a real tokenizer's vocabulary
const COMMON: Spec[] = [
  { text: "The", w: 1.0, x: -1.1, z: -0.9, id: 17, pal: 0 },
  { text: "cat", w: 1.0, x: 0, z: -0.9, id: 204, pal: 2 },
  { text: "sat", w: 1.0, x: 1.1, z: -0.9, id: 931, pal: 4 },
];
const WIDE: Spec = { text: "unbelievably", w: 3.3, x: 0, z: 0.5, id: null, pal: 1 };
const PIECES: Spec[] = [
  { text: "un", w: 0.9, x: -1.2, z: 0.5, id: 58, pal: 3 },
  { text: "believ", w: 1.35, x: 0.0, z: 0.5, id: 7742, pal: 5 },
  { text: "ably", w: 0.95, x: 1.2, z: 0.5, id: 305, pal: 1 },
];

function brickMat(i: number) {
  return new THREE.MeshPhysicalMaterial({ color: PAL[i % PAL.length], roughness: 0.32, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.25, transparent: true, emissive: PAL[i % PAL.length], emissiveIntensity: 0.06, envMapIntensity: 0.45 });
}
function makeBrick(w: number, pal: number, text: string) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, 0.34, 0.7, 3, 0.07), brickMat(pal)); m.position.y = 0.17; g.add(m);
  const t = textPlane(text, { h: 0.3, weight: 800 }); t.setText(text, DARK); t.mesh.rotation.x = -Math.PI / 2; t.mesh.position.set(0, 0.352, -0.1); g.add(t.mesh);
  const s = Math.min(1, (w * 0.92) / t.width); t.mesh.scale.setScalar(s);
  return { g, t };
}
function makePlate(id: number) {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.05, 0.26, 2, 0.02), new THREE.MeshStandardMaterial({ color: "#0d0c11", roughness: 0.4, metalness: 0.4, transparent: true }));
  p.position.y = 0.025; g.add(p);
  const t = textPlane(String(id), { h: 0.2, font: FONT_MONO, weight: 800, glow: ACCENT }); t.setText(String(id), "#e9e2ff"); t.mesh.rotation.x = -Math.PI / 2; t.mesh.position.y = 0.056; g.add(t.mesh);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.012, 0.02), glowMat(ACCENT, 2.6, 1)); edge.position.set(0, 0.052, 0.12); g.add(edge);
  return g;
}

function labBase(ctx: ShotCtx, g: THREE.Group, seed = 3) {
  g.add(backdrop("#0b0816", "#150f2c", "#0b0816", 80));
  lights(g, { key: "#f2edff", rim: ACCENT, fill: "#6e72ff", amb: 0.25, keyI: 1.7 });
  const m = motes(120, [14, 8, 14], ACCENT, seed, 0.05); m.points.position.y = 2; g.add(m.points);
  return m;
}
function slab(ctx: ShotCtx, w = 4.6, d = 6.0) {
  const g = new THREE.Group();
  const s = new THREE.Mesh(new RoundedBoxGeometry(w, 0.3, d, 4, 0.08), new THREE.MeshPhysicalMaterial({ color: "#120e26", roughness: 0.4, metalness: 0.1, clearcoat: 0.35, clearcoatRoughness: 0.3, envMap: ctx.env, envMapIntensity: 0.18 }));
  s.position.y = -0.15; g.add(s);
  const rim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, 0.3, d)), new THREE.LineBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.9 })); rim.position.y = -0.15; g.add(rim);
  return g;
}

/* ---------- Shots A-D share one slab state machine (pure function of absolute time) ---------- */
function slabShot(cam: ShotInstance["cam"]) {
  return (ctx: ShotCtx): ShotInstance => {
    const T = ctx.T; const g = new THREE.Group(); const m = labBase(ctx, g, 3);
    g.add(slab(ctx));
    const s1 = T.sentence(1), s2 = T.sentence(2), s3 = T.sentence(3), s4 = T.sentence(4), s5 = T.sentence(5);
    const wTok = T.find("tokens", 0), wChops = T.find("chops", 0), wCut = T.find("cut", 0), wSev = T.find("several", 0);
    const wThree = T.find("three", 0), wOne = T.find("costs one", 0);
    // engraved text (flat glowing letters on slab)
    const eng = [...COMMON, WIDE].map((sp) => { const t = textPlane(sp.text, { h: 0.34, weight: 800, glow: ACCENT }); t.setText(sp.text, "#cdbfff"); t.mesh.rotation.x = -Math.PI / 2; t.mesh.position.set(sp.x, 0.012, sp.z); const sc2 = Math.min(1, (sp.w * 0.9) / t.width); t.mesh.scale.setScalar(sc2); g.add(t.mesh); return t; });
    // bricks
    const specs = [...COMMON, WIDE, ...PIECES];
    const bricks = specs.map((sp, i) => { const b = makeBrick(sp.w, sp.pal, sp.text); g.add(b.g); return { b, sp, i }; });
    const plates = specs.map((sp) => { if (sp.id === null) return null; const p = makePlate(sp.id); g.add(p); return p; });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.05, 0.05), glowMat("#ffffff", 4, 1)); g.add(blade);
    const bladeGlow = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.02, 0.5), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(bladeGlow);
    // shards
    const rnd = mulberry32(9); const NS = 26;
    const shardGeo = new THREE.BoxGeometry(0.09, 0.05, 0.09);
    const shards = new THREE.InstancedMesh(shardGeo, glowMat(ACCENT, 1.5, 0.95), NS); g.add(shards);
    const sv = Array.from({ length: NS }, () => ({ vx: (rnd() - 0.5) * 3.4, vy: 1.5 + rnd() * 2.4, vz: (rnd() - 0.5) * 3.0, s: 0.5 + rnd() }));
    const dummy = new THREE.Object3D();
    // tally lamps
    const lampMat = () => glowMat("#ffffff", 3.2, 1);
    const lampsRare = [0, 1, 2].map((i) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), lampMat()); l.position.set(-0.45 + i * 0.45, 0.62, 1.2); g.add(l); return l; });
    const lampShort = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), lampMat()); lampShort.position.set(0, 0.62, -1.55); g.add(lampShort);
    const halo = glowSprite(ACCENT, 8, 0.12); halo.position.set(0, 0.5, 0); g.add(halo);
    const baseY = (rise: number) => (1 - rise) * -0.4;
    return {
      group: g, cam,
      update: (_l, abs) => {
        const bladeT = inv(wTok.s + 0.2, s2.s + 0.5, abs); // 0..1: blade sweeps z from -1.6 to +1.5
        const rise = (z: number) => easeOutBack(inv(wTok.s + 0.2 + (z < 0 ? 0 : 0.9), wTok.s + 0.9 + (z < 0 ? 0 : 0.9), abs), 1.4);
        const cutK = smooth(inv(wChops.s - 0.1, wChops.s + 0.7, abs));
        const shatter = smooth(inv(wCut.s - 0.15, wCut.s + 0.35, abs));
        // blade
        const bz = lerp(-1.6, 1.55, bladeT);
        blade.position.set(0, 0.45, bz); bladeGlow.position.set(0, 0.42, bz);
        const bladeOn = win(abs, wTok.s, wTok.s + 0.2, s2.s + 0.4, s2.s + 0.7);
        fade(blade, bladeOn); fade(bladeGlow, bladeOn);
        eng.forEach((t, i) => { const base = 0.55 + 0.45 * Math.sin(abs * 2 + i); fade(t.mesh, (i === 3 ? 1 - shatter : 1) * (abs < wTok.s ? base : 0.4) * (1 - 0.6 * rise(t.mesh.position.z)) ); });
        bricks.forEach(({ b, sp, i }) => {
          const isPiece = i >= 4; const isWide = i === 3;
          const r = isPiece ? shatter : rise(sp.z) * (isWide ? 1 - shatter : 1);
          const gapX = 1 + 0.14 * cutK, gapZ = 1 + 0.12 * cutK;
          let x = sp.x * gapX, z = sp.z * gapZ, y = baseY(Math.min(1, r)) + (isPiece ? Math.sin(Math.min(1, shatter) * Math.PI) * 0.35 : 0);
          if (isWide) { y += 0; }
          b.g.position.set(x, y, z); b.g.scale.set(1, Math.max(0.001, Math.min(1.1, r)), 1);
          fade(b.g, smooth(Math.min(1, r * 2.5)));
          if (isPiece) b.g.scale.set(Math.max(0.01, shatter), Math.max(0.01, shatter), Math.max(0.01, shatter));
        });
        // plates: common bricks at s3, pieces after "several"
        plates.forEach((p, i) => {
          if (!p) return;
          const sp = specs[i]; const isPiece = i >= 4; const k = isPiece ? (i - 4) : i;
          const t0 = isPiece ? wSev.s - 0.1 + k * 0.35 : s3.s + 0.3 + k * 0.38;
          const e = easeOutBack(inv(t0, t0 + 0.4, abs), 2.0);
          p.position.set(sp.x * (1 + 0.14 * cutK), 0.36 + Math.max(0, 1 - e) * 1.2, sp.z * (1 + 0.12 * cutK) + 0.2); p.scale.setScalar(Math.max(0.001, e));
          fade(p, smooth(inv(t0, t0 + 0.15, abs)));
        });
        // shards at shatter
        const st = abs - (wCut.s + 0.1);
        for (let k2 = 0; k2 < NS; k2++) { const q = sv[k2]; const tt = Math.max(0, st); dummy.position.set(q.vx * tt * 0.5, 0.2 + q.vy * tt - 3.5 * tt * tt, 0.5 + q.vz * tt * 0.5); dummy.rotation.set(tt * 6 * q.s, tt * 4, 0); const vis = st > 0 && st < 1.3 ? 1 : 0; dummy.scale.setScalar(vis * (1 - inv(0.6, 1.3, st)) * q.s + 0.0001); dummy.updateMatrix(); shards.setMatrixAt(k2, dummy.matrix); }
        shards.instanceMatrix.needsUpdate = true;
        // tally lamps
        const lt = [wThree.s, wThree.s + 0.45, wThree.s + 0.9];
        lampsRare.forEach((l, i) => { const o = smooth(inv(lt[i] - 0.1, lt[i] + 0.15, abs)); fade(l, o); l.scale.setScalar(1 + 0.4 * Math.sin(Math.min(1, inv(lt[i], lt[i] + 0.4, abs)) * Math.PI)); });
        const o1 = smooth(inv(wOne.e - 0.2, wOne.e + 0.1, abs)); fade(lampShort, o1);
        void s1; void s4; void s5;
        m.update(abs);
      },
    };
  };
}

const camA: ShotInstance["cam"] = [{ t: 0, p: [0.4, 15, 8.5], l: [0, 0, 1.0], fov: 32, v: 0.4 }, { t: 6, p: [-0.3, 12.5, 6.0], l: [0, 0, 0.5], fov: 32, v: 0.5 }];
const camB: ShotInstance["cam"] = [{ t: 0, p: [-0.5, 12.8, 6.2], l: [0, 0, 0.5], fov: 32, v: 0.5 }, { t: 4.4, p: [0.6, 11.0, 5.0], l: [0, 0, 0.4], fov: 32, v: 0.3 }];
const camC: ShotInstance["cam"] = [{ t: 0, p: [0.6, 10.2, 4.8], l: [0, 0, 0.2], fov: 30, v: 0.5 }, { t: 2.6, p: [-0.4, 9.2, 4.0], l: [-0.2, 0, 0.1], fov: 30, v: 0 }];
const camD: ShotInstance["cam"] = [{ t: 0, p: [-0.4, 10.6, 5.2], l: [0, 0, 0.3], fov: 32, v: 0.5 }, { t: 4, p: [0.4, 10.0, 5.0], l: [0.2, 0, 0.5], fov: 32, v: 0.4 }, { t: 9.5, p: [1.4, 9.6, 6.8], l: [0, 0, 0.3], fov: 32, v: 0 }];

/* ---------- E: conveyor, letters dissolve, numbers remain ---------- */
function shotE(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); const m = labBase(ctx, g, 6);
  const s6 = T.sentence(6); const wNever = T.find("never", 0), wOnly = T.find("only", 0);
  const belt = new THREE.Mesh(new RoundedBoxGeometry(16, 0.22, 1.5, 3, 0.05), new THREE.MeshPhysicalMaterial({ color: "#120e26", roughness: 0.4, metalness: 0.2, clearcoat: 0.4, envMap: ctx.env, envMapIntensity: 0.25 })); belt.position.y = -0.11; g.add(belt);
  const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.03, 1.4), glowMat(ACCENT, 1.0, 0.7), 60); g.add(slats);
  const sp6: Spec[] = [COMMON[0], COMMON[1], COMMON[2], PIECES[0], PIECES[1], PIECES[2]];
  const items = sp6.map((sp, i) => { const b = makeBrick(0.9, sp.pal, sp.text); const p = makePlate(sp.id!); g.add(b.g, p); return { b, p, sp, i }; });
  const gate = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.2, 1.7), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false })); gate.position.set(0.6, 0.5, 0); g.add(gate);
  const dummy = new THREE.Object3D(); const fov = 32;
  return {
    group: g,
    cam: [{ t: 0, p: [0.6, 5.0, 7.0], l: [0.2, -0.3, 0], fov, v: 0.5 }, { t: 6, p: [-0.4, 4.6, 6.4], l: [0.2, -0.3, 0], fov, v: 0 }],
    update: (_l, abs) => {
      const tt = abs - s6.s; const speed = 0.9;
      for (let i = 0; i < 60; i++) { const x = ((i * 0.3 + tt * speed * 0.5) % 18) - 9; dummy.position.set(x, 0.01, 0); dummy.updateMatrix(); slats.setMatrixAt(i, dummy.matrix); }
      slats.instanceMatrix.needsUpdate = true;
      items.forEach(({ b, p, i }) => {
        const x = -4.9 + i * 1.12 + tt * speed - 0.9; const px = ((x + 3.2) % 20) - 3.2 + 0.0; void px;
        const xx = -3.4 + i * 0.95 + tt * 0.85; const dis = smooth(inv(0.2, 0.7, xx - 0.6));
        b.g.position.set(xx, 0, 0); b.g.scale.setScalar(0.8);
        b.t.mesh.visible = true; fade(b.t.mesh, 1 - dis);
        const brickMesh = b.g.children[0] as THREE.Mesh; (brickMesh.material as THREE.Material).opacity = 1 - dis; brickMesh.scale.set(1 - 0.0, 1 - dis * 0.9, 1);
        p.position.set(xx, 0.24 + dis * 0.55, 0.16); p.scale.setScalar(0.8 + dis * 0.35); fade(p, smooth(inv(-4.5, -3.0, xx)) * 1);
      });
      fade(gate, 0.7 * (0.7 + 0.3 * Math.sin(abs * 4)));
      void wNever; void wOnly; m.update(abs);
    },
  };
}

/* ---------- F: two slabs, different brick counts, different tally lights ---------- */
function shotF(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); const m = labBase(ctx, g, 8);
  const s7 = T.sentence(7); const wDont = T.find("don't", 0), wLang = T.find("languages", 0);
  const rowOf = (n: number, z: number, hexs: number[]) => {
    const grp = new THREE.Group(); const sl = slab(ctx, 4.4, 1.9); grp.add(sl);
    const bricks: THREE.Group[] = []; const lamps: THREE.Mesh[] = [];
    const w = 3.9 / n - 0.1;
    for (let i = 0; i < n; i++) { const b = makeBrick(w, hexs[i % hexs.length], ""); b.g.position.set(-1.95 + (i + 0.5) * (3.9 / n), 0, 0); grp.add(b.g); bricks.push(b.g); const l = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), glowMat("#ffffff", 3, 1)); l.position.set(-1.95 + (i + 0.5) * (3.9 / n), 0.7, 0.9); grp.add(l); lamps.push(l); }
    grp.position.set(0, 0, z); g.add(grp); return { grp, bricks, lamps, n };
  };
  const A = rowOf(3, -1.4, [0, 2, 4]), B = rowOf(7, 1.5, [1, 3, 5, 0, 2]);
  const fov = 32;
  return {
    group: g,
    cam: [{ t: 0, p: [0.4, 9.8, 7.2], l: [0, 0, 0.6], fov, v: 0.4 }, { t: 5, p: [-0.5, 9.2, 5.8], l: [0, 0, 0.3], fov, v: 0 }],
    update: (_l, abs) => {
      [A, B].forEach((R, ri) => {
        const t0 = s7.s + 0.1 + ri * 1.6;
        R.bricks.forEach((b, i) => { const e = easeOutBack(inv(t0 + i * 0.1, t0 + i * 0.1 + 0.5, abs), 1.6); b.position.y = (1 - Math.min(1, e)) * 2.2; b.scale.y = Math.max(0.01, e); fade(b, smooth(inv(t0 + i * 0.1, t0 + i * 0.1 + 0.2, abs))); });
        R.lamps.forEach((l, i) => fade(l, smooth(inv(t0 + 0.6 + i * 0.12, t0 + 0.8 + i * 0.12, abs))));
      });
      void wDont; void wLang; m.update(abs);
    },
  };
}

/* ---------- G: bricks feed a glowing core, token gauge rises toward its limit ---------- */
function shotG(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); const m = labBase(ctx, g, 10);
  const s8 = T.sentence(8); const wLimits = T.find("limits", 0);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 3), new THREE.MeshStandardMaterial({ color: "#c9bcf5", emissive: ACCENT, emissiveIntensity: 0.9, roughness: 0.3, transparent: true })); core.position.set(0, 1.6, 0); g.add(core);
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 1), new THREE.MeshBasicMaterial({ color: ACCENT, wireframe: true, transparent: true, opacity: 0.4 })); shell.position.copy(core.position); g.add(shell);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.025, 8, 96), glowMat("#ffffff", 2.2, 0.9)); ring.position.copy(core.position); ring.rotation.x = Math.PI / 2.4; g.add(ring);
  const halo = glowSprite(ACCENT, 5, 0.3); halo.position.copy(core.position); g.add(halo);
  // gauge: vertical glass tube with fill and limit line, to the right
  const GX = 1.75; const GH = 3.2;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, GH, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: "#ddd4ff", transparent: true, opacity: 0.18, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide })); tube.position.set(GX, GH / 2 - 0.1, 0); g.add(tube);
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1, 24), glowMat(ACCENT, 2.4, 0.95)); g.add(fill);
  const limit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.05), glowMat("#ffffff", 3, 1)); limit.position.set(GX, GH - 0.35, 0); g.add(limit);
  const limLabel = textPlane("limit", { h: 0.26, font: FONT_MONO, weight: 800, glow: "#ffffff" }); limLabel.setText("limit", "#ffffff"); limLabel.mesh.position.set(GX - 0.15, GH - 0.05, 0.2); g.add(limLabel.mesh);
  const bricks = Array.from({ length: 6 }, (_, i) => { const sp = [...COMMON, ...PIECES][i]; const b = makeBrick(0.8, sp.pal, ""); b.g.rotation.x = 0; g.add(b.g); return b.g; });
  const baseY = -0.1;
  const floorDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.05, 64), new THREE.MeshPhysicalMaterial({ color: "#120e26", roughness: 0.4, metalness: 0.2, clearcoat: 0.4, envMap: ctx.env, envMapIntensity: 0.25 })); floorDisc.position.y = baseY; g.add(floorDisc);
  const fov = 32;
  return {
    group: g,
    cam: [{ t: 0, p: [3.2, 4.0, 10.5], l: [0.3, 1.8, 0], fov, v: 0.4 }, { t: 7.5, p: [0.9, 3.4, 11.5], l: [0.5, 1.6, 0], fov, v: 0 }],
    update: (_l, abs) => {
      const feed = (i: number) => s8.s + 0.3 + i * 0.55;
      bricks.forEach((b, i) => {
        const a = inv(feed(i), feed(i) + 0.9, abs); const ang = -2.4 + i * 0.5;
        const sx = Math.sin(ang) * 3.0, sz = Math.cos(ang) * 1.6 - 0.8;
        const e = smooth(a);
        b.position.set(lerp(sx, 0, e), lerp(0, 1.6, e) + Math.sin(e * Math.PI) * 0.6, lerp(sz, 0, e));
        b.scale.setScalar(lerp(1, 0.1, e)); b.rotation.y = e * 3; fade(b, 1 - smooth(inv(0.8, 1, a)) * 1);
        if (abs < feed(i) - 0.5) b.visible = true;
      });
      const total = 6; const level = bricks.reduce((s, _b, i) => s + smooth(inv(feed(i) + 0.6, feed(i) + 1.0, abs)), 0) / total;
      const h = Math.max(0.02, level * (GH - 0.6)); fill.scale.set(1, h, 1); fill.position.set(GX, h / 2 - 0.1, 0);
      core.scale.setScalar(1 + 0.12 * level + 0.05 * Math.sin(abs * 6)); shell.rotation.y = abs * 0.6; shell.rotation.x = abs * 0.3; ring.rotation.z = abs * 0.8;
      fade(halo, 0.2 + 0.25 * level);
      void wLimits; m.update(abs);
    },
  };
}

export const film: FilmDef = {
  id: "s004", date: "2027-01-04", slug: "What-Is-A-Token", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => [
    { id: "slab", start: 0, end: T.start(2), build: slabShot(camA) },
    { id: "cut", start: T.start(2), end: T.start(3), trans: "pulse", build: slabShot(camB) },
    { id: "ids", start: T.start(3), end: T.start(4), trans: "whip", build: slabShot(camC) },
    { id: "shatter", start: T.start(4), end: T.start(6), trans: "flash", build: slabShot(camD) },
    { id: "belt", start: T.start(6), end: T.start(7), trans: "whip", build: shotE },
    { id: "compare", start: T.start(7), end: T.start(8), trans: "pulse", build: shotF },
    { id: "core", start: T.start(8), end: T.total, trans: "dip", build: shotG },
  ],
  overlay: ({ t, T, fmt }) => {
    const s0 = T.sentence(0), s1 = T.sentence(1), s2 = T.sentence(2), s3 = T.sentence(3), s5 = T.sentence(5), s6 = T.sentence(6), s7 = T.sentence(7), s8 = T.sentence(8);
    const top = 190; const wWord = T.find("word", 0), wTok = T.find("tokens", 0), wThree = T.find("three", 0), wCostsOne = T.find("costs one", 0), wLet = T.find("letters", 0);
    return <>
      <Pop t={t} a={s0.s + 0.1} b={wWord.s + 0.3} top={top} size={134}>Not <span style={{ color: ACCENT }}>words</span></Pop>
      <Pop t={t} a={wTok.s - 0.1} b={s2.s - 0.2} top={top} size={150}><span style={{ color: ACCENT }}>Tokens</span></Pop>
      <Pop t={t} a={s2.s + 0.3} b={s3.s - 0.15} top={top} size={120}>Chop</Pop>
      <Pop t={t} a={s3.s + 0.2} b={T.sentence(4).s - 0.1} top={top} size={116}>Chunk <span style={{ color: ACCENT }}>→ number</span></Pop>
      <Pop t={t} a={T.find("several", 0).s - 0.2} b={s5.s - 0.1} top={top} size={116}>Rare word<br /><span style={{ color: ACCENT }}>= more pieces</span></Pop>
      <Pop t={t} a={wThree.s - 0.15} b={wCostsOne.s - 0.2} top={top} size={150}><span style={{ color: ACCENT }}>3</span> tokens</Pop>
      <Pop t={t} a={wCostsOne.s - 0.2} b={s6.s - 0.15} top={top} size={150}><span style={{ color: ACCENT }}>1</span> token</Pop>
      <Pop t={t} a={wLet.s - 0.2} b={s6.e + 0.1} top={top} size={110}>Only <span style={{ color: ACCENT }}>numbers</span></Pop>
      <Pop t={t} a={s7.s + 0.2} b={s8.s - 0.15} top={top} size={110}>Tokens <span style={{ color: ACCENT }}>≠</span> words</Pop>
      <Pop t={t} a={s8.s + 0.4} b={T.total - 1.8} top={top} size={110}>Context limits<br /><span style={{ color: ACCENT }}>count tokens</span></Pop>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: fmt.h * 0.10, textAlign: "center", fontSize: 28, fontFamily: FONT_MONO, color: "rgba(247,242,228,.55)", opacity: win(t, T.sentence(3).s + 0.6, T.sentence(3).s + 1.0, T.sentence(5).e, T.sentence(5).e + 0.4) }}>illustrative split · example IDs</div>
    </>;
  },
};
