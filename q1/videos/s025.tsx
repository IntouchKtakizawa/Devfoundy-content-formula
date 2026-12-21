import React from "react";
import * as THREE from "three";
import { C, SCHOOL } from "../../components/brand/tokens";
import { easeOutBack, easeOutCubic, easeOutExpo, inv, smooth } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { addLights, glowSprite, motes, col } from "../kit/stage";
import { backdrop, labelSprite, track, Kin } from "../kit/props/film-e-common";
import { AMP, DEPTH, SIG, crowd, gauss, mountain, person, shadeSlices } from "../kit/props/film-e-curves";
import script from "../scripts/s025.json";

const ACCENT = SCHOOL.education; // #7fd1b9
const COOL = "#8fb7ef";
const sc = script as unknown as Script;
const timing = getTiming(sc);
const MU_L0 = -0.8, MU_R0 = MU_L0 + 2 * SIG;

const muL = (T: Timeline, t: number) => MU_L0 + track(t, [[0, 0], [T.sentence(8).s, 0], [T.sentence(9).e, 0.45]]);
const muR = (T: Timeline, t: number) => MU_R0 + track(t, [[0, 0], [T.start(5) - 0.02, 0], [T.start(5), -2 * SIG], [T.sentence(5).s + 0.35, -2 * SIG], [T.sentence(5).s + 2.3, 0], [T.sentence(9).s, 0], [T.sentence(9).e, -0.35]]);

function stage(ctx: ShotCtx, g: THREE.Group) {
  addLights(g, ACCENT);
  const back = backdrop("#0c3636", "#030a0b", "#7fd1b9", 0.42, 140, 80, 0.5); back.position.set(0, 14, -36); g.add(back);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(15, 96), new THREE.MeshStandardMaterial({ color: "#0a2325", metalness: 1, roughness: 0.28, envMap: ctx.env, envMapIntensity: 0.3 }));
  fl.rotation.x = -Math.PI / 2; g.add(fl);
  const rim = new THREE.Mesh(new THREE.RingGeometry(14.8, 15, 128), new THREE.MeshBasicMaterial({ color: col(ACCENT), transparent: true, opacity: 0.4, toneMapped: false })); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.01; g.add(rim);
}

function curves(ctx: ShotCtx, cam: ShotInstance["cam"], o: { rays?: boolean } = {}): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); stage(ctx, g);
  const s = (i: number) => T.sentence(i);
  const L = mountain(COOL, 0.42), R = mountain(ACCENT, 0.55); g.add(L.group, R.group);
  // class (left)
  const cr = crowd(46, "#bcd4f5", 7, 0.24); L.group.add(cr.group);
  const lblL = labelSprite("Regular class", 1.45, [512, 150], { size: 70, color: C.cream, bg: "rgba(6,26,28,.8)", border: COOL, borderW: 5 }); lblL.position.set(-0.45, AMP + 0.45, 0.2); L.group.add(lblL);
  const lblR = labelSprite("One-to-one", 1.3, [512, 150], { size: 70, color: C.cream, bg: "rgba(6,26,28,.8)", border: ACCENT, borderW: 5 }); lblR.position.set(0.45, AMP + 1.2, 0.2); R.group.add(lblR);
  // hero figure on the right peak
  const hero = person(0.42, "#eafff8", 0.9); hero.position.set(0, AMP, 0); R.group.add(hero);
  const hg = glowSprite(ACCENT, 1.4, 0.7); hg.position.set(0, AMP + 0.25, 0.1); R.group.add(hg);
  // tutor + student pair
  const tutor = person(0.34, "#ffffff", 0.9), stu = person(0.24, ACCENT, 0.6); tutor.position.set(-0.2, 0, DEPTH / 2 + 0.45); stu.position.set(0.12, 0, DEPTH / 2 + 0.45); R.group.add(tutor, stu);
  const pairGlow = glowSprite(ACCENT, 1.2, 0.55); pairGlow.position.set(-0.04, 0.2, DEPTH / 2 + 0.5); R.group.add(pairGlow);
  // mastery staircase on the left slope of the right curve
  const steps: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const x = -1.6 * SIG + i * 0.33 * SIG * 1.6; const top = gauss(x);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.4), new THREE.MeshStandardMaterial({ color: "#d9fff3", emissive: col(ACCENT), emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.2 }));
    b.position.set(x, top + 0.05, DEPTH / 2 + 0.22); b.visible = false; R.group.add(b); steps.push(b);
  }
  // 98% shading + marker
  const sh = shadeSlices(ACCENT, 2 * SIG); L.group.add(sh.group);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.04, AMP + 0.5, 0.04), new THREE.MeshBasicMaterial({ color: "#eafff8", toneMapped: false })); beam.position.set(0, (AMP + 0.5) / 2, DEPTH / 2 + 0.05); R.group.add(beam);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 20), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })); dot.position.set(2 * SIG, gauss(2 * SIG), DEPTH / 2 + 0.06); L.group.add(dot);
  const dg = glowSprite("#ffffff", 0.8, 0.8); dg.position.copy(dot.position); L.group.add(dg);
  const pct = labelSprite("≈ 98%", 1.6, [480, 190], { size: 96, color: "#eafff8", bg: "rgba(6,26,28,.82)", border: ACCENT, borderW: 6, sub: "of the regular group", subSize: 34, subColor: ACCENT }); pct.position.set(0, AMP + 0.7, DEPTH / 2 + 0.3); L.group.add(pct);
  // 2 sigma bracket
  const brMat = new THREE.MeshBasicMaterial({ color: "#eafff8", toneMapped: false });
  const brLine = new THREE.Mesh(new THREE.BoxGeometry(1, 0.045, 0.045), brMat); const brA = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.045), brMat), brB = brA.clone();
  const brGlow = glowSprite(ACCENT, 3.2, 0.5); const brLabel = labelSprite("2σ", 1.0, [300, 170], { size: 120, color: "#eafff8", glow: ACCENT }); brLabel.position.y = 0.5;
  const br = new THREE.Group(); br.add(brLine, brA, brB, brGlow, brLabel); br.position.set(0, AMP + 0.45, DEPTH / 2 + 0.2); br.visible = false; g.add(br);
  const ghost = new THREE.Mesh(new THREE.BoxGeometry(0.05, AMP, 0.05), new THREE.MeshBasicMaterial({ color: col(ACCENT), transparent: true, opacity: 0.4, toneMapped: false })); g.add(ghost);
  // question mark + rays
  const q = labelSprite("?", 1.6, [300, 400], { size: 340, color: "#eafff8", glow: ACCENT }); q.visible = false; g.add(q);
  const qg = glowSprite(ACCENT, 4, 0.55); qg.visible = false; g.add(qg);
  const rays: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.06), new THREE.MeshBasicMaterial({ color: col(ACCENT), transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); r.visible = false; g.add(r); rays.push(r); }
  const m = motes(160, [16, 9, 12], "#bff5e3", 25, 0.07); m.points.position.y = 3; g.add(m.points);

  return {
    group: g, cam,
    update: (_l, abs) => {
      const xl = muL(T, abs), xr = muR(T, abs); L.group.position.x = xl; R.group.position.x = xr;
      const o2 = easeOutCubic(inv(s(2).s, s(2).s + 0.7, abs)); const lab = easeOutCubic(inv(s(2).s + 0.1, s(2).s + 0.6, abs));
      cr.group.scale.set(1, o2, 1); (lblL.material as THREE.SpriteMaterial).opacity = lab; (lblR.material as THREE.SpriteMaterial).opacity = lab;
      tutor.scale.setScalar(easeOutBack(inv(s(2).s + 0.6, s(2).s + 1.2, abs))); stu.scale.copy(tutor.scale); pairGlow.visible = abs > s(2).s + 0.6;
      lblL.visible = lblR.visible = abs > s(2).s && abs < T.start(4);
      const hv = 1 - 0.0; hero.position.y = AMP + 0.0 + Math.sin(abs * 1.6) * 0.03; hg.scale.setScalar(1.4 + 0.15 * Math.sin(abs * 2.4)); void hv;
      steps.forEach((b, i) => { const e = easeOutBack(inv(s(3).s + 0.2 + i * 0.42, s(3).s + 0.7 + i * 0.42, abs)); b.visible = e > 0.01; b.scale.setScalar(Math.max(0.001, e)); });
      const in4 = abs >= T.start(4) && abs < T.start(5);
      sh.setProgress(in4 ? inv(s(4).s + 0.3, s(4).s + 2.2, abs) : 0);
      beam.visible = in4 && abs > s(4).s + 0.1; dot.visible = dg.visible = in4 && abs > s(4).s + 0.1; dot.position.x = dg.position.x = xr - xl;
      pct.visible = in4 && abs > s(4).s + 1.8; (pct.material as THREE.SpriteMaterial).opacity = easeOutCubic(inv(s(4).s + 1.8, s(4).s + 2.3, abs));
      // gap bracket (sentence 5) follows the sliding curve
      const brOn = abs >= T.start(5) && abs < T.start(6); br.visible = ghost.visible = brOn;
      if (brOn) {
        const gap = xr - xl; br.position.x = (xl + xr) / 2; brLine.scale.x = Math.max(0.001, gap); brA.position.x = -gap / 2; brB.position.x = gap / 2;
        brLabel.visible = gap > 0.5; (brGlow.material as THREE.SpriteMaterial).opacity = 0.2 + 0.4 * smooth(inv(0, 2 * SIG, gap));
        ghost.position.set(xl, AMP / 2, DEPTH / 2 + 0.05);
      }
      const q7 = abs >= T.start(7);
      q.visible = qg.visible = q7; if (q7) {
        const k = easeOutBack(inv(s(7).s + 0.5, s(7).s + 1.1, abs)); q.scale.set(1.2 * k, 1.6 * k, 1); q.position.set((xl + xr) / 2, AMP + 1.2 + Math.sin(abs * 1.8) * 0.06, 0.3); qg.position.copy(q.position);
        const target = new THREE.Vector3(xr, AMP, 0.4);
        rays.forEach((r, i) => {
          r.visible = true; const a = (i - 3) * 0.1; const dir = target.clone().sub(q.position); const ang = Math.atan2(dir.y, dir.x) + a * 0.9;
          const len = dir.length(); r.scale.x = len / 2.4; r.position.set(q.position.x + Math.cos(ang) * len / 2, q.position.y + Math.sin(ang) * len / 2, q.position.z); r.rotation.z = ang;
          (r.material as THREE.MeshBasicMaterial).opacity = 0.32 * easeOutCubic(inv(s(7).s + 0.8, s(7).s + 1.4, abs)) * (0.5 + 0.5 * Math.sin(abs * 3 - i * 0.7));
        });
      }
      m.update(abs);
    },
  };
}

function queue(ctx: ShotCtx, dur: number): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); stage(ctx, g);
  const s6 = T.sentence(6);
  const tutor = person(1.25, "#a8e8d2", 0.25); tutor.position.set(-1.1, 0, 0.9); tutor.rotation.y = -0.5; g.add(tutor);
  const tg = glowSprite(ACCENT, 2.0, 0.3); tg.position.set(-1.1, 0.8, 0.9); g.add(tg);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.78, 64), new THREE.MeshBasicMaterial({ color: col(ACCENT), toneMapped: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(-1.1, 0.02, 0.8); g.add(ring);
  const kids: THREE.Group[] = [];
  for (let i = 0; i < 16; i++) { const k = person(0.95, i === 0 ? ACCENT : "#7fa7b0", i === 0 ? 0.8 : 0.12); k.position.set(0.5 + i * 0.12, 0, -i * 1.0 + 0.2); k.rotation.y = 0.35; g.add(k); kids.push(k); }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 12), new THREE.MeshBasicMaterial({ color: "#eafff8", toneMapped: false })); g.add(beam);
  const a = new THREE.Vector3(-1.1, 1.2, 0.8), b = new THREE.Vector3(0.5, 0.95, 0.2);
  beam.position.copy(a).add(b).multiplyScalar(0.5); beam.scale.y = a.distanceTo(b); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  const m = motes(120, [12, 8, 16], "#bff5e3", 26, 0.06); m.points.position.set(0, 3, -4); g.add(m.points);
  return {
    group: g,
    cam: [{ t: 0, p: [-3.6, 2.1, 7.0], l: [0.2, -0.55, -3.0], fov: 32 }, { t: dur, p: [-3.0, 1.9, 6.0], l: [0.2, -0.65, -4.0], fov: 32, v: 0.5 }],
    update: (l, abs) => {
      kids.forEach((k, i) => { const e = easeOutCubic(inv(i * 0.12, i * 0.12 + 0.5, l)); k.scale.setScalar(Math.max(0.001, e)); if (i > 0) k.position.y = Math.sin(abs * 2 + i) * 0.015; });
      const pulse = 0.5 + 0.5 * Math.sin((abs - s6.s) * 4); (beam.material as THREE.MeshBasicMaterial).opacity = 1; beam.scale.x = beam.scale.z = 0.8 + 0.5 * pulse;
      ring.scale.setScalar(1 + 0.08 * pulse); m.update(abs);
    },
  };
}

export const film: FilmDef = {
  id: "s025", date: "2027-01-25", slug: "The-Two-Sigma-Problem", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  music: () => ({ bpm: 90, root: 41, mode: "dorian", seed: 2501, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => {
    const d = (a: number, b: number) => T.end(b) - T.start(a);
    const w = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
    const cs = (cam: (d: number) => ShotInstance["cam"], dd: number, rays = false) => (c: ShotCtx) => curves(c, cam(dd), { rays });
    return [
      { id: "peak", start: 0, end: T.start(2), build: cs((dd) => [{ t: 0, p: w(2.8, 1.8, 7.5), l: [0.7, 2.0, 0], fov: 32 }, { t: dd * 0.5, p: w(0.6, 2.0, 11), l: [0.1, 1.0, 0], fov: 32, v: 0.7 }, { t: dd, p: w(-1.8, 2.0, 14.5), l: [-0.2, 0.55, 0], fov: 32, v: 0.4 }], d(0, 1)) },
      { id: "classes", start: T.start(2), end: T.start(3), trans: "whip", build: cs((dd) => [{ t: 0, p: w(3.4, 1.8, 12.5), l: [0.4, 0.8, 0], fov: 32 }, { t: dd, p: w(-3.2, 2.2, 13), l: [-0.2, 0.8, 0], fov: 32, v: 0.5 }], d(2, 2)) },
      { id: "steps", start: T.start(3), end: T.start(4), trans: "pulse", build: cs((dd) => [{ t: 0, p: w(-1.6, 0.9, 8.4), l: [0.5, 1.0, 0.3], fov: 32 }, { t: dd, p: w(1.8, 1.4, 7.4), l: [0.8, 1.1, 0.3], fov: 32, v: 0.4 }], d(3, 3)) },
      { id: "avg", start: T.start(4), end: T.start(5), trans: "pulse", build: cs((dd) => [{ t: 0, p: w(0.2, 1.8, 10), l: [-0.1, 0.7, 0], fov: 32 }, { t: dd, p: w(0, 2.2, 15), l: [0, 0.45, 0], fov: 32, v: 0.3 }], d(4, 4)) },
      { id: "slide", start: T.start(5), end: T.start(6), trans: "flash", build: cs((dd) => [{ t: 0, p: w(0, 2.6, 15.5), l: [0, 0.5, 0], fov: 32 }, { t: dd, p: w(0.6, 2.2, 14), l: [0, 0.6, 0], fov: 32, v: 0.4 }], d(5, 5)) },
      { id: "queue", start: T.start(6), end: T.start(7), trans: "whip", build: (c) => queue(c, d(6, 6)) },
      { id: "close", start: T.start(7), end: T.total, trans: "dip", build: cs((dd) => [{ t: 0, p: w(0, 2.6, 15.5), l: [0, 0.5, 0], fov: 32 }, { t: dd, p: w(0, 2.3, 13.2), l: [0, 0.6, 0], fov: 32, v: 0 }], T.total - T.start(7), true) },
    ];
  },
  overlay: ({ t, T, fmt }) => {
    const k = (a: number, b: number, text: string, hi?: string, sub?: string, size?: number, top?: number, raw?: boolean) => <Kin t={t} a={a} b={b} text={text} hi={hi} sub={sub} fmt={fmt} accent={ACCENT} size={size} top={top} raw={raw} />;
    const s = (i: number) => T.sentence(i);
    return <>
      {k(s(0).s + 0.7, s(0).e + 0.2, "+2σ", "σ", "standard deviations", 190, 90, true)}
      {k(T.find("Bloom").s - 0.1, s(1).e + 0.1, "Benjamin Bloom", undefined, "reported in 1984", 104)}
      {k(s(2).s + 0.15, s(2).e + 0.1, "One to one", "one", "vs regular classroom", 120)}
      {k(T.find("mastery").s - 0.1, s(3).e + 0.1, "Mastery", undefined, "move on once you understand", 128)}
      {k(T.find("ninety-eight").s - 0.1, s(4).e + 0.2, "≈ 98%", "98%", undefined, 150)}
      {k(T.find("two sigma").s - 0.05, s(5).e + 0.2, "The 2σ problem", "2σ", undefined, 104, undefined, true)}
      {k(T.find("expensive").s - 0.3, s(6).e + 0.1, "Too expensive", "expensive", undefined, 112)}
      {k(s(7).s + 0.15, s(7).e + 0.1, "Get close?", "close", undefined, 130)}
      {k(s(8).s + 0.15, s(8).e + 0.1, "Learning technology", undefined, undefined, 84)}
      {k(T.find("adapts").s - 0.2, T.total - 1.9, "Adaptive practice", "Adaptive", undefined, 100)}
    </>;
  },
};
