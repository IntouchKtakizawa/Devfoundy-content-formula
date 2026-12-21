import React from "react";
import * as THREE from "three";
import { FONT_MONO, FONT_SANS } from "../../components/brand/tokens";
import { RoundedBoxGeometry } from "../../components/core/common";
import { clamp, inv, lerp, mulberry32, smooth, win } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { glow, glowSprite, motes, col } from "../kit/stage";
import { F, canvasTex, darkFloor, kin, labelPlane } from "../kit/props/film-f-common";
import script from "../scripts/s030.json";

const LIME = "#c7db7b";
const RED = "#ff4a4a";
const sc = script as unknown as Script;
const timing = getTiming(sc);
const T = new Timeline(timing);
const S = (i: number) => T.sentence(i);
const tBest = F(T, "best").s;
const tFailT = F(T, "failing test").s;
const tGuess = F(T, "guessing").s;
const tNone = F(T, "leaves none").s;
const tFirst = F(T, "test first").s;
const tFail = F(T, "fail").s;
const tMake = F(T, "make it pass").s;
const tMould = F(T, "mould").s;
const tFit = F(T, "fit").s;
const tGreen = F(T, "green").s;
const tRed = F(T, "red").s;
const tSpec = F(T, "specifications").s;
const tPour = S(4).s + 0.9;
const tFillA = tPour + 0.9, tFillB = tPour + 2.7, tFillC = tPour + 4.5, tFillEnd = tPour + 6.4;
const tPourEnd = tFillEnd + 0.2;
const tCool0 = S(6).s - 0.3, tCool1 = S(6).s + 3.2;

/** Brace-like glyph outline from a centre line (unit height ~4). mirror=true gives "}". */
function braceShape(mirror: boolean, k = 0.68, w = 0.17) {
  const pts = [[0.55, 2.0], [0.2, 1.85], [0.1, 1.35], [0.1, 0.7], [-0.38, 0.0], [0.1, -0.7], [0.1, -1.35], [0.2, -1.85], [0.55, -2.0]].map(([x, y]) => new THREE.Vector3(mirror ? -x : x, y, 0));
  const cur = new THREE.CatmullRomCurve3(pts, false, "centripetal"); const n = 48; const L: THREE.Vector2[] = [], R: THREE.Vector2[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n; const p = cur.getPoint(u), t = cur.getTangent(u); const nx = -t.y, ny = t.x; const l = Math.hypot(nx, ny) || 1; const wd = w * (0.8 + 0.4 * Math.sin(Math.PI * u)); L.push(new THREE.Vector2((p.x + (nx / l) * wd) * k, (p.y + (ny / l) * wd) * k)); R.push(new THREE.Vector2((p.x - (nx / l) * wd) * k, (p.y - (ny / l) * wd) * k)); }
  const s = new THREE.Shape(); s.moveTo(L[0].x, L[0].y); L.forEach((p) => s.lineTo(p.x, p.y)); R.reverse().forEach((p) => s.lineTo(p.x, p.y)); s.closePath();
  return s;
}
function slashShape() { const s = new THREE.Shape(); const k = 0.68; const pts = [[-0.3, -0.9], [-0.1, -0.9], [0.32, 0.9], [0.12, 0.9]]; pts.forEach(([x, y], i) => (i ? s.lineTo(x * k * 1.2, y * k * 1.15) : s.moveTo(x * k * 1.2, y * k * 1.15))); s.closePath(); return s; }

const GLYPHS: { shape: () => THREE.Shape; x: number }[] = [
  { shape: () => braceShape(false), x: -1.25 },
  { shape: () => slashShape(), x: 0 },
  { shape: () => braceShape(true), x: 1.25 },
];
const GX = GLYPHS.map((g) => g.x);
const MW = 4.2, MD = 3.3, MH = 0.55;

function foundry(ctx: ShotCtx): { group: THREE.Group; update: (abs: number) => void } {
  const g = new THREE.Group();
  g.add(new THREE.AmbientLight(0x8fa08a, 0.3));
  const spot = new THREE.SpotLight(0xf0ffd8, 90, 40, 0.5, 0.9, 1.2); spot.position.set(0.5, 10, 3); spot.target.position.set(0, 0, 0); g.add(spot, spot.target);
  const rim = new THREE.PointLight(col(LIME), 22, 30, 1.6); rim.position.set(-5, 3, -3); g.add(rim);
  const cool = new THREE.PointLight(0x58a0c8, 14, 30, 1.6); cool.position.set(5.5, 2.5, 4); g.add(cool);
  const molten = new THREE.PointLight(col("#e6ff8a"), 0, 9, 1.6); molten.position.set(0, 1.6, 0.2); g.add(molten);
  const failL = new THREE.PointLight(col(RED), 0, 10, 1.7); failL.position.set(0, 0.9, 0); g.add(failL);

  g.add(darkFloor(ctx.env, 0, 80, "#0b0e0b", 0.3, 0.85));
  // background industrial hall
  const steel = new THREE.MeshStandardMaterial({ color: "#1b1f1d", metalness: 0.9, roughness: 0.5, envMap: ctx.env, envMapIntensity: 0.7 });
  const stripM = new THREE.MeshBasicMaterial({ color: col(LIME).multiplyScalar(0.9), toneMapped: false });
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 3.4; const c = new THREE.Mesh(new THREE.BoxGeometry(1.1, 12, 1.1), steel); c.position.set(x, 6, -8); g.add(c);
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.05, 9, 0.05), stripM); s.position.set(x + 0.58, 5.5, -7.42); g.add(s);
  }
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(40, 0.35, 0.8), steel); b.position.set(0, 7.2 + i * 0.01, -2 - i * 2.2); g.add(b); }
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 40, 20), steel); pipe.rotation.z = Math.PI / 2; pipe.position.set(0, 4.2, -6.2); g.add(pipe);
  const furn = glowSprite("#d6ff7a", 16, 0.07); furn.position.set(0, 2.5, -7.4); g.add(furn);
  const furn2 = glowSprite("#9fe0a0", 12, 0.05); furn2.position.set(-6, 1.5, -5); g.add(furn2);
  const embers = motes(120, [14, 7, 10], "#e6ff8a", 30, 0.05); embers.points.position.set(0, 3, 0); g.add(embers.points);

  // mould
  const iron = new THREE.MeshStandardMaterial({ color: "#2c3034", metalness: 0.95, roughness: 0.42, envMap: ctx.env, envMapIntensity: 1.3 });
  const ironD = new THREE.MeshStandardMaterial({ color: "#16191b", metalness: 0.9, roughness: 0.5, envMap: ctx.env, envMapIntensity: 1.0 });
  const outer = new THREE.Shape(); outer.moveTo(-MW / 2, -MD / 2); outer.lineTo(MW / 2, -MD / 2); outer.lineTo(MW / 2, MD / 2); outer.lineTo(-MW / 2, MD / 2); outer.closePath();
  GLYPHS.forEach((gl) => { const sh = gl.shape(); const h = new THREE.Path(sh.getPoints(24).map((p) => new THREE.Vector2(p.x + gl.x, p.y))); outer.holes.push(h); });
  const topGeo = new THREE.ExtrudeGeometry(outer, { depth: MH, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); topGeo.rotateX(-Math.PI / 2);
  const top = new THREE.Mesh(topGeo, iron); top.position.y = 0.2; g.add(top);
  const base = new THREE.Mesh(new RoundedBoxGeometry(MW + 0.3, 0.3, MD + 0.3, 3, 0.05), ironD); base.position.y = 0.05; g.add(base);
  const foot = new THREE.Mesh(new RoundedBoxGeometry(MW + 0.8, 0.12, MD + 0.8, 2, 0.04), ironD); foot.position.y = -0.0; g.add(foot);
  // cavity floor glow (fail red -> pass green) + fills + stencil lines
  const floorMats: THREE.MeshBasicMaterial[] = []; const fills: THREE.Mesh[] = []; const fillMats: THREE.MeshStandardMaterial[] = []; const lines: THREE.LineLoop[] = []; const outlinePts: THREE.Vector3[][] = [];
  GLYPHS.forEach((gl) => {
    const sh = gl.shape();
    const fg = new THREE.ShapeGeometry(sh, 16); fg.rotateX(-Math.PI / 2);
    const fm = new THREE.MeshBasicMaterial({ color: col(RED).multiplyScalar(1.4), toneMapped: false, transparent: true }); floorMats.push(fm);
    const f = new THREE.Mesh(fg, fm); f.position.set(gl.x, 0.215, 0); g.add(f);
    const eg = new THREE.ExtrudeGeometry(sh, { depth: MH - 0.04, bevelEnabled: false }); eg.rotateX(-Math.PI / 2);
    const mm = new THREE.MeshStandardMaterial({ color: "#c7db7b", emissive: col("#e8ff8c"), emissiveIntensity: 2.6, metalness: 0.4, roughness: 0.35, envMap: ctx.env }); fillMats.push(mm);
    const fl = new THREE.Mesh(eg, mm); fl.position.set(gl.x, 0.225, 0); fl.scale.set(0.97, 0.001, 0.97); g.add(fl); fills.push(fl);
    const pts = sh.getPoints(28).map((p) => new THREE.Vector3(p.x + gl.x, 1.55, -p.y)); outlinePts.push(pts);
    const lg = new THREE.BufferGeometry().setFromPoints(pts); const ll = new THREE.LineLoop(lg, new THREE.LineBasicMaterial({ color: col(LIME).multiplyScalar(2), transparent: true, opacity: 0, toneMapped: false })); g.add(ll); lines.push(ll);
  });
  // mist particles: drifting -> snap to stencil outline
  const NP = 520; const rnd = mulberry32(3030);
  const base0 = new Float32Array(NP * 3), tgt = new Float32Array(NP * 3), pos = new Float32Array(NP * 3), ph = new Float32Array(NP);
  const flat = outlinePts.flat();
  for (let i = 0; i < NP; i++) {
    base0[i * 3] = (rnd() - 0.5) * 3.8; base0[i * 3 + 1] = 0.9 + rnd() * 2.2; base0[i * 3 + 2] = (rnd() - 0.5) * 2.8;
    const q = flat[Math.floor(rnd() * flat.length)]; tgt[i * 3] = q.x + (rnd() - 0.5) * 0.03; tgt[i * 3 + 1] = q.y + (rnd() - 0.5) * 0.03; tgt[i * 3 + 2] = q.z; ph[i] = rnd();
  }
  const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mist = new THREE.Points(mg, new THREE.PointsMaterial({ color: col(LIME), size: 0.1, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, map: glow() })); mist.frustumCulled = false; g.add(mist);
  const mistHalo = glowSprite(LIME, 5.5, 0); mistHalo.position.set(0, 1.9, 0); g.add(mistHalo);

  // test indicator post
  const post = new THREE.Group(); post.position.set(0, 0, -2.7); g.add(post);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.7, 16), ironD); pole.position.y = 0.85; post.add(pole);
  const lampM = new THREE.MeshStandardMaterial({ color: "#222", emissive: col(RED), emissiveIntensity: 3, roughness: 0.3, envMap: ctx.env }); const lampMesh = new THREE.Mesh(new THREE.SphereGeometry(0.3, 28, 20), lampM); lampMesh.position.y = 2.0; post.add(lampMesh);
  const lampGlow = glowSprite(RED, 3.2, 0.7); lampGlow.position.y = 2.0; post.add(lampGlow);
  const labF = labelPlane("FAIL", 1.1, 0.38, { color: RED, font: FONT_MONO, bg: "#0c0d0c", px: 384 }); labF.position.set(0, 1.45, 0.1); post.add(labF);
  const labP = labelPlane("PASS", 1.1, 0.38, { color: "#8dff9a", font: FONT_MONO, bg: "#0c0d0c", px: 384 }); labP.position.set(0, 1.45, 0.11); post.add(labP);
  const lamp2 = new THREE.PointLight(col(RED), 0, 9, 1.6); lamp2.position.set(0, 2.1, -1.6); g.add(lamp2);

  // crucible on crane chain
  const cg = new THREE.Group(); g.add(cg);
  const prof = [[0, 0], [0.26, 0], [0.42, 0.18], [0.5, 0.55], [0.46, 0.72], [0.42, 0.74], [0.4, 0.68], [0.44, 0.52], [0.36, 0.2], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y));
  const cruc = new THREE.Mesh(new THREE.LatheGeometry(prof, 36), new THREE.MeshStandardMaterial({ color: "#3a3f40", metalness: 1, roughness: 0.38, envMap: ctx.env, envMapIntensity: 1.4, side: THREE.DoubleSide })); cruc.position.y = -0.4; cg.add(cruc);
  const surf = new THREE.Mesh(new THREE.CircleGeometry(0.4, 28), new THREE.MeshBasicMaterial({ color: col("#e8ff8c").multiplyScalar(2.2), toneMapped: false })); surf.rotation.x = -Math.PI / 2; surf.position.y = 0.2; cg.add(surf);
  const chainM = new THREE.MeshStandardMaterial({ color: "#555a58", metalness: 1, roughness: 0.4, envMap: ctx.env });
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 8), chainM); g.add(chain);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 20), chainM); g.add(hook);
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 12), new THREE.MeshBasicMaterial({ color: col("#f2ffb0").multiplyScalar(2.4), toneMapped: false })); g.add(stream);
  const drops = motes(40, [0.5, 0.5, 0.5], "#eaff9a", 31, 0.07); g.add(drops.points);
  const crGlow = glowSprite("#e6ff8a", 2.0, 0); g.add(crGlow);

  const tmpC = new THREE.Color(); const hot = col("#e8ff8c"), cold = col("#2e3b2a"), green = col("#7cf29a"), redC = col(RED);
  const update = (abs: number) => {
    // phases
    const mistK = smooth(inv(S(1).s + 0.2, S(1).s + 1.5, abs)) * (1 - smooth(inv(tPour - 1.8, tPour - 0.6, abs)));
    const snap = smooth(inv(tNone - 0.2, tNone + 1.3, abs));
    mist.visible = mistK > 0.01; (mist.material as THREE.PointsMaterial).opacity = 0.85 * mistK; (mist.material as THREE.PointsMaterial).size = lerp(0.12, 0.06, snap);
    for (let i = 0; i < NP; i++) {
      const bx = base0[i * 3] + Math.sin(abs * 0.5 + ph[i] * 9) * 0.45, by = base0[i * 3 + 1] + Math.sin(abs * 0.7 + ph[i] * 6) * 0.35, bz = base0[i * 3 + 2] + Math.cos(abs * 0.45 + ph[i] * 7) * 0.4;
      const e = smooth(clamp(snap * 1.4 - ph[i] * 0.4));
      pos[i * 3] = lerp(bx, tgt[i * 3], e); pos[i * 3 + 1] = lerp(by, tgt[i * 3 + 1], e); pos[i * 3 + 2] = lerp(bz, tgt[i * 3 + 2], e);
    }
    mg.attributes.position.needsUpdate = true;
    (mistHalo.material as THREE.SpriteMaterial).opacity = 0.18 * mistK * (1 - snap * 0.6);
    const lineK = smooth(inv(tNone + 0.5, tNone + 1.6, abs)) * (1 - smooth(inv(tPour - 1.6, tPour - 0.5, abs)));
    lines.forEach((l) => { (l.material as THREE.LineBasicMaterial).opacity = lineK; l.visible = lineK > 0.01; });
    // indicator
    const greenK = smooth(inv(tGreen - 0.05, tGreen + 0.25, abs));
    const redBlink = win(abs, tRed - 0.05, tRed + 0.1, tRed + 0.75, tRed + 0.95);
    const failK = Math.max(1 - greenK, redBlink);
    lampM.emissive.copy(tmpC.copy(green).lerp(redC, failK)); lampM.emissiveIntensity = 2.6 + 0.8 * Math.sin(abs * (failK > 0.5 ? 9 : 2));
    (lampGlow.material as THREE.SpriteMaterial).color.copy(lampM.emissive); (lampGlow.material as THREE.SpriteMaterial).opacity = 0.6;
    lamp2.color.copy(lampM.emissive); lamp2.intensity = 8;
    (labF.material as THREE.MeshBasicMaterial).opacity = failK; (labP.material as THREE.MeshBasicMaterial).opacity = 1 - failK;
    // cavity floor glow
    const fl = [smooth(inv(tFillA, tFillB, abs)), smooth(inv(tFillB, tFillC, abs)), smooth(inv(tFillC, tFillEnd, abs))];
    floorMats.forEach((m, i) => { const hotK = fl[i] > 0.01 ? 0.15 : 1; m.color.copy(redC).lerp(green, greenK).multiplyScalar(1.1 * hotK * (0.75 + 0.25 * Math.sin(abs * 3 + i)) + (fl[i] > 0.01 ? 0 : 0.2)); m.opacity = 1 - fl[i]; });
    failL.color.copy(redC).lerp(green, greenK); failL.intensity = 7 * (1 - fl[0] * 0.9) * (1 - greenK * 0.3) + 4 * greenK;
    // fills
    const coolK = smooth(inv(tCool0, tCool1, abs));
    fills.forEach((f, i) => {
      f.scale.y = Math.max(0.001, fl[i]); f.visible = fl[i] > 0.002;
      const mm = fillMats[i]; mm.emissive.copy(hot).lerp(cold, coolK * 0.85).lerp(green, greenK * 0.25 * (1 - coolK * 0.2)); mm.emissiveIntensity = lerp(2.0, 0.35 + 0.2 * greenK, coolK); mm.color.copy(col("#c7db7b")).lerp(cold, coolK);
    });
    molten.intensity = 14 * Math.max(fl[0], 0) * (1 - coolK * 0.85) * (abs < tFillEnd + 8 ? 1 : 0.5);
    // crucible
    const th = 0.95 * smooth(inv(tPour - 0.7, tPour + 0.7, abs)) * (1 - smooth(inv(tPourEnd, tPourEnd + 1.1, abs)));
    const phase = fl[1] > 0.001 ? (fl[2] > 0.001 ? 2 : 1) : 0; const tx = GX[phase];
    const slide = (1 - smooth(inv(tPour - 2.4, tPour - 0.6, abs))); const lift = smooth(inv(tPourEnd + 0.4, tPourEnd + 2.0, abs));
    const lipX = -0.42, lipY = 0.38; const c = Math.cos(th), s = Math.sin(th);
    const cx = tx - (c * lipX - s * lipY) + slide * -5 + lift * 4, cy = 2.7 + lift * 5 - slide * 0.6;
    const show = abs > tPour - 2.6 && lift < 0.99;
    cg.visible = show; cg.position.set(cx, cy, 0); cg.rotation.z = th;
    chain.visible = show; hook.visible = show; stream.visible = show && th > 0.7 && abs < tPourEnd; crGlow.visible = show;
    const topY = cy + 0.9; chain.scale.set(1, 12 - topY, 1); chain.position.set(cx, topY + (12 - topY) / 2, 0); hook.position.set(cx, topY - 0.02, 0);
    (crGlow.material as THREE.SpriteMaterial).opacity = 0.6; crGlow.position.set(cx, cy + 0.3, 0);
    const lx = cx + (c * lipX - s * lipY) ; const ly = cy + (s * lipX + c * lipY) - 0.4 * 0 - 0.4 * 0;
    const lipWorldY = cy + (s * lipX + c * lipY) - 0.4;
    const level = Math.max(fl[phase], 0) * MH + 0.25;
    const len = Math.max(0.05, lipWorldY - level); stream.scale.set(1 + 0.2 * Math.sin(abs * 40), len, 1); stream.position.set(lx, level + len / 2, 0);
    drops.points.visible = stream.visible; drops.points.position.set(lx, level + 0.3, 0); drops.update(abs * 3);
    embers.update(abs);
  };
  return { group: g, update };
}

const shot = (cam: (D: number) => ShotInstance["cam"], D: number, f = 1.6) => (ctx: ShotCtx): ShotInstance => { const w = foundry(ctx); const keys = cam(D).map((k) => ({ ...k, p: [k.l[0] + (k.p[0] - k.l[0]) * f, k.l[1] + (k.p[1] - k.l[1]) * f, k.l[2] + (k.p[2] - k.l[2]) * f] as [number, number, number] })); return { group: w.group, cam: keys, update: (_l: number, abs: number) => w.update(abs) }; };
const v = (x: number, y: number, z: number): [number, number, number] => [x, y, z];

export const film: FilmDef = {
  id: "s030", date: "2027-01-30", slug: "The-Test-Is-The-Prompt", title: sc.title, format: "short", accent: LIME, script: sc, timing,
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  grade: { bloom: 0.55 },
  shots: (TT): ShotDef[] => {
    const d = (a: number, b: number) => TT.start(b) - TT.start(a);
    return [
      { id: "crane", start: 0, end: TT.start(1), build: shot((D) => [
        { t: 0, p: v(0.2, 12.5, 3.6), l: v(0, 0.2, 1.2), fov: 34, v: 0.6 },
        { t: D, p: v(0.3, 6.8, 8.2), l: v(0, 0.2, 0.2), fov: 34, v: 0 }], TT.start(1), 1.35) },
      { id: "mist", start: TT.start(1), end: TT.start(2), trans: "dip", build: shot((D) => [
        { t: 0, p: v(-2.8, 3.2, 8.4), l: v(0, 0.9, 0.2), fov: 34, v: 0.4 },
        { t: D, p: v(2.2, 3.8, 8.0), l: v(0, 1.0, 0.2), fov: 34, v: 0 }], d(1, 2)) },
      { id: "snap", start: TT.start(2), end: TT.start(3), trans: "pulse", build: shot((D) => [
        { t: 0, p: v(0.0, 4.6, 8.4), l: v(0, 0.7, 0.2), fov: 34, v: 0.3 },
        { t: D, p: v(0.0, 3.0, 6.2), l: v(0, 0.9, 0.2), fov: 34, v: 0 }], d(2, 3)) },
      { id: "fail", start: TT.start(3), end: TT.start(4), trans: "cut", build: shot((D) => [
        { t: 0, p: v(3.2, 1.5, 6.0), l: v(1.3, 0.9, -0.3), fov: 34, v: 0.5 },
        { t: D, p: v(1.2, 1.9, 7.6), l: v(0.9, 0.9, -0.2), fov: 34, v: 0 }], d(3, 4)) },
      { id: "pour", start: TT.start(4), end: TT.start(6), trans: "whip", build: shot((D) => [
        { t: 0, p: v(-3.4, 3.4, 7.6), l: v(-0.6, 1.3, 0), fov: 34, v: 0.5 },
        { t: D * 0.55, p: v(1.0, 3.2, 7.0), l: v(0, 0.8, 0), fov: 34, v: 0.5 },
        { t: D, p: v(0.3, 6.6, 5.6), l: v(0, 0.3, 0.2), fov: 34, v: 0 }], d(4, 6)) },
      { id: "cool", start: TT.start(6), end: TT.start(8), trans: "flash", build: shot((D) => [
        { t: 0, p: v(3.8, 2.6, 6.2), l: v(0.6, 0.9, -0.2), fov: 34, v: 0.4 },
        { t: D, p: v(-2.4, 2.8, 7.2), l: v(0.4, 0.9, -0.2), fov: 34, v: 0 }], d(6, 8)) },
      { id: "calm", start: TT.start(8), end: TT.total, trans: "dip", build: shot((D) => [
        { t: 0, p: v(0.3, 3.0, 8.4), l: v(0.4, 0.8, -0.2), fov: 34, v: 0.3 },
        { t: D, p: v(0.4, 5.4, 11.6), l: v(0.4, 0.4, -0.2), fov: 34, v: 0 }], TT.total - TT.start(8)) },
    ];
  },
  overlay: ({ t }) => {
    const top = 210;
    return <>
      {kin("a", t, tBest - 0.1, tFailT - 0.15, <>Best prompt?</>, { top, size: 130 })}
      {kin("b", t, tFailT - 0.1, S(0).e + 0.3, <>a failing <span style={{ color: LIME }}>test</span></>, { top, size: 124 })}
      {kin("c", t, F(T, "words").s - 0.1, tGuess - 0.1, <>Words</>, { top, size: 150 })}
      {kin("d", t, tGuess - 0.1, S(1).e + 0.1, <>room to <span style={{ color: LIME }}>guess</span></>, { top, size: 128 })}
      {kin("e", t, tNone - 0.15, F(T, "given this input").s - 0.1, <>A test leaves none</>, { top, size: 108, color: LIME })}
      {kin("f", t, F(T, "given this input").s - 0.1, S(2).e + 0.1, <>input <span style={{ color: LIME }}>→</span> exactly this</>, { top, size: 92, font: FONT_MONO, weight: 800, spacing: -2 })}
      {kin("g", t, tFirst - 0.15, tFail - 0.1, <>Test first</>, { top, size: 150 })}
      {kin("h", t, tFail - 0.1, S(3).e + 0.1, <span style={{ color: RED }}>watch it fail</span>, { top, size: 124 })}
      {kin("i", t, tMake - 0.1, S(4).e + 0.4, <>make it <span style={{ color: LIME }}>pass</span></>, { top, size: 150 })}
      {kin("j", t, tMould - 0.1, tFit - 0.2, <>a mould</>, { top, size: 170 })}
      {kin("k", t, tFit - 0.15, S(5).e + 0.1, <>fit the <span style={{ color: LIME }}>shape</span></>, { top, size: 138 })}
      {kin("l", t, tGreen - 0.1, tRed - 0.15, <span style={{ color: "#8dff9a" }}>Green = fits</span>, { top, size: 134 })}
      {kin("m", t, tRed - 0.1, S(6).e + 0.1, <span style={{ color: RED }}>Red = try again</span>, { top, size: 124 })}
      {kin("n", t, tSpec - 0.15, S(7).e + 0.1, <>Specs that<br /><span style={{ color: LIME }}>run themselves</span></>, { top, size: 118 })}
      {kin("o", t, S(8).s + 0.1, S(8).e - 0.2, <>What <span style={{ color: LIME }}>done</span> looks like</>, { top: 170, size: 98 })}
    </>;
  },
};
void FONT_SANS;
