import * as THREE from "three";
import { staticFile } from "remotion";
import { C, FONT_MONO, FONT_SANS, SCHOOL, SchoolId } from "../../../../components/brand/tokens";
import { CameraRig, CamKey } from "../../../../components/core/camera";
import { makeDust } from "../../../../components/core/common";
import { clamp, easeOutCubic, easeOutExpo, inv, lerp, mulberry32, smooth } from "../../../../components/core/math";
import { makeNet } from "../../../../components/core/network";
import { loadImage, UIPanel } from "../../../../components/scene/panels";
import { CARD_H, CARD_W, Course, drawAcademy, drawComponents, drawCourseCard, drawCover, drawEditor, drawGraphPanel, drawMark, drawTerminal, drawTokens, rr, txt } from "../../../../components/scene/ui";
import { CH } from "../config";
import { Chapter, Ctx, disposeGroup, makeBurst, ringTexture } from "./shared";

/**
 * 04 · CREATION (80–110 s). The debris from chapter 3 is swept into a vast atrium: nine lattice rings, columns and
 * braces assemble, 24 real DevFoundy interfaces (code, the Academy and its courses, design tokens, StageWrite
 * Studio) dock on its walls, and a network of light wires them to a central core. At 100 s the core fires; the
 * camera rises with it, clears the roof and pulls back to the whole thing.
 */
const RINGS = 9, RING_H = 6.5, R = 20;
const T_ASM = 80.3;

const CODE_BUILD = `export async function build(idea) {
  const prototype = await sketch(idea);
  const result = await test(prototype);

  if (!result.ok) {
    // not every attempt succeeds
    return build(learn(idea, result));
  }
  return ship(prototype);
}`;
const CODE_CATALOG = `import { courses } from "./catalog";

export const bySchool = (id: string) =>
  courses.filter((c) => c.school === id);

export const next = (done: Set<string>) =>
  courses.find((c) => !done.has(c.id));`;

function paintRoll(g: CanvasRenderingContext2D, w: number, h: number, t: number) {
  g.fillStyle = C.night2;
  rr(g, 0, 0, w, h, 28);
  g.fill();
  g.save();
  rr(g, 0, 0, w, h, 28);
  g.clip();
  g.fillStyle = "#121116";
  g.fillRect(0, 0, w, 84);
  txt(g, "Piano roll", 44, 56, `700 30px ${FONT_SANS}`, C.cream);
  const x0 = 170, rows = 14, rh = (h - 84 - 30) / rows;
  const cols = 32, cw = (w - x0 - 30) / cols;
  for (let r = 0; r < rows; r++) {
    g.fillStyle = [1, 3, 6, 8, 10, 13].includes(r) ? "#18171c" : "#1d1c22";
    g.fillRect(x0, 84 + r * rh, w - x0 - 30, rh - 1);
  }
  for (let c = 0; c <= cols; c++) {
    g.fillStyle = c % 4 === 0 ? "#4a4750" : "#2a2830";
    g.fillRect(x0 + c * cw, 84, c % 4 === 0 ? 2 : 1, h - 114);
  }
  const notes: [number, number, number, string][] = [
    [0, 9, 4, SCHOOL.programming], [4, 11, 4, SCHOOL.creative], [8, 6, 4, SCHOOL.cs], [12, 8, 4, SCHOOL.professional],
    [16, 9, 2, SCHOOL.programming], [18, 4, 2, SCHOOL.ai], [20, 6, 4, SCHOOL.cs], [24, 3, 4, SCHOOL.education], [28, 5, 4, SCHOOL.creative],
    [0, 2, 8, SCHOOL.ai], [8, 1, 8, SCHOOL.ai], [16, 0, 8, SCHOOL.ai], [24, 1, 8, SCHOOL.ai],
  ];
  for (const [c, r, len, col] of notes) {
    g.fillStyle = col;
    rr(g, x0 + c * cw + 2, 84 + r * rh + 3, len * cw - 4, rh - 7, 8);
    g.fill();
  }
  for (let r = 0; r < rows; r++) txt(g, ["B", "A", "G", "F", "E", "D", "C", "B", "A", "G", "F", "E", "D", "C"][r], 60, 84 + r * rh + rh * 0.68, `500 22px ${FONT_MONO}`, "#8d8993");
  const px = x0 + ((t * 3.2) % cols) * cw;
  g.fillStyle = C.orange;
  g.fillRect(px, 84, 4, h - 114);
  g.restore();
}

export function buildC4(ctx: Ctx): Chapter {
  const { Q } = ctx;
  const a = CH[3].a, b = CH[3].b;
  const group = new THREE.Group();
  const rnd = mulberry32(404);
  const Y = (k: number) => k * RING_H;
  const MID = Y(RINGS - 1) / 2;

  // ── structure: rings, columns, braces (instanced beams that assemble from debris) ───
  type Beam = { to: THREE.Vector3; toQ: THREE.Quaternion; from: THREE.Vector3; fromQ: THREE.Quaternion; len: number; w: number; start: number; dur: number; spin: THREE.Vector3 };
  const beams: Beam[] = [];
  const e = new THREE.Euler();
  const upY = new THREE.Vector3(0, 1, 0), fwd = new THREE.Vector3(0, 0, 1);
  const addBeam = (p0: THREE.Vector3, p1: THREE.Vector3, w: number, lvl: number) => {
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const d = p1.clone().sub(p0);
    const len = d.length();
    // box long axis = local X; orient X along d
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize());
    const u = rnd() * 2 - 1, th = rnd() * 6.283, s = Math.sqrt(1 - u * u), rr2 = 34 + rnd() * 90;
    beams.push({
      to: mid, toQ: q, from: new THREE.Vector3(s * Math.cos(th) * rr2, MID + u * rr2 * 0.8, s * Math.sin(th) * rr2 + 30),
      fromQ: new THREE.Quaternion().setFromEuler(e.set(rnd() * 6, rnd() * 6, rnd() * 6)), len, w,
      start: T_ASM + (lvl / (RINGS - 1)) * 9 + rnd() * 2.4, dur: 4.2 + rnd() * 1.5, spin: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(),
    });
  };
  const SEG = 48;
  for (let k = 0; k < RINGS; k++)
    for (let j = 0; j < SEG; j++) {
      const a0 = (j / SEG) * Math.PI * 2, a1 = ((j + 1) / SEG) * Math.PI * 2;
      addBeam(new THREE.Vector3(Math.cos(a0) * R, Y(k), Math.sin(a0) * R), new THREE.Vector3(Math.cos(a1) * R, Y(k), Math.sin(a1) * R), 0.34, k);
    }
  const COLS = 16;
  for (let k = 0; k < RINGS - 1; k++)
    for (let j = 0; j < COLS; j++) {
      const an = (j / COLS) * Math.PI * 2, an2 = ((j + 0.5) / COLS) * Math.PI * 2;
      addBeam(new THREE.Vector3(Math.cos(an) * R, Y(k), Math.sin(an) * R), new THREE.Vector3(Math.cos(an) * R, Y(k + 1), Math.sin(an) * R), 0.42, k);
      addBeam(new THREE.Vector3(Math.cos(an) * R, Y(k), Math.sin(an) * R), new THREE.Vector3(Math.cos(an2) * R, Y(k + 1), Math.sin(an2) * R), 0.2, k);
    }
  const beamMat = new THREE.MeshStandardMaterial({ color: 0xb4b1bd, roughness: 0.3, metalness: 0.85, envMap: ctx.env, envMapIntensity: 0.95, emissive: new THREE.Color(C.blue), emissiveIntensity: 0.05 });
  const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), beamMat, beams.length);
  bm.frustumCulled = false;
  const tint = [new THREE.Color(C.cream), new THREE.Color(C.blueLight), new THREE.Color(C.orangeSoft), new THREE.Color("#c9c6d6")];
  beams.forEach((_, i) => bm.setColorAt(i, tint[i % 4 === 0 ? 2 : i % 7 === 0 ? 1 : i % 3 === 0 ? 0 : 3]));
  group.add(bm);

  // floor discs: thin glass plates at each ring so the atrium reads as levels
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x15141c, roughness: 0.2, metalness: 0.9, envMap: ctx.env, envMapIntensity: 0.9, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  const plates: THREE.Mesh[] = [];
  for (let k = 0; k < RINGS; k += 2) {
    const p = new THREE.Mesh(new THREE.RingGeometry(5.4, R - 0.3, 96, 1), plateMat);
    p.rotation.x = -Math.PI / 2;
    p.position.y = Y(k) - 0.15;
    group.add(p);
    plates.push(p);
  }

  // ── panels (24 real interfaces) ─────────────────────────────────────────────
  const courses: Course[] = [];
  const imgs: Record<string, HTMLImageElement | null> = {};
  type P4 = { panel: UIPanel; slot: THREE.Vector3; face: THREE.Quaternion; from: THREE.Vector3; fromQ: THREE.Quaternion; arrive: number; dur: number; animated: boolean; local: (t: number) => number; spin: THREE.Vector3 };
  const panels: P4[] = [];
  const lookQ = (pos: THREE.Vector3, target: THREE.Vector3) => {
    const o = new THREE.Object3D();
    o.position.copy(pos);
    o.lookAt(target);
    return o.quaternion.clone();
  };
  const imgPaint = (key: string, label: string) => (g: CanvasRenderingContext2D, w: number, h: number) => {
    g.clearRect(0, 0, w, h);
    g.save();
    rr(g, 0, 0, w, h, 26);
    g.clip();
    const im = imgs[key];
    if (im) g.drawImage(im, 0, 0, w, h);
    else {
      g.fillStyle = C.night2;
      g.fillRect(0, 0, w, h);
      txt(g, label, 60, 120, `800 54px ${FONT_SANS}`, C.cream);
    }
    g.restore();
  };

  function addPanel(spec: { s: number; row: number; j: number; w: number; px: [number, number]; draw: (g: CanvasRenderingContext2D, local: number, t: number) => void; animated?: boolean; glow?: string; arrive: number; dur?: number; local?: (t: number) => number }) {
    const ang = spec.s * (Math.PI / 2) + Math.PI / 4 + (spec.j - 1) * 0.54;
    const y = Y(spec.row === 0 ? 2 : 5) + 3.6;
    const slot = new THREE.Vector3(Math.cos(ang) * (R - 1.0), y, Math.sin(ang) * (R - 1.0));
    const face = lookQ(slot, new THREE.Vector3(0, y, 0));
    const panel = new UIPanel({ w: spec.w * 1.18, px: spec.px, animated: !!spec.animated, glow: spec.glow, env: ctx.env, fog: false, radius: 26, draw: (g, lt) => spec.draw(g, lt, lt) });
    const u = rnd() * 2 - 1, th = rnd() * 6.283, sn = Math.sqrt(1 - u * u), rr2 = 40 + rnd() * 50;
    panels.push({
      panel, slot, face, from: new THREE.Vector3(sn * Math.cos(th) * rr2, MID + u * rr2, sn * Math.sin(th) * rr2 + 20),
      fromQ: new THREE.Quaternion().setFromEuler(e.set(rnd() * 3, rnd() * 3, rnd() * 3)), arrive: spec.arrive, dur: spec.dur ?? 3.4, animated: !!spec.animated,
      local: spec.local ?? ((t) => t), spin: new THREE.Vector3(rnd(), rnd(), rnd()),
    });
    group.add(panel.group);
  }
  const typed = (a0: number, d: number) => (t: number) => clamp((t - a0) / d);
  let ac = 83.4;
  const A = (extra = 0) => (ac += 0.5 + extra);

  const build = (ctx2: { courses: Course[] }) => {
    const cs = ctx2.courses;
    const pick = (school: SchoolId, n: number) => cs.filter((c) => c.school === school)[n] ?? cs[n];
    // sector 0 — software engineering
    let t0 = A();
    addPanel({ s: 0, row: 0, j: 0, w: 9, px: [1600, 1000], animated: true, glow: C.orange, arrive: t0, draw: (g, lt) => drawEditor(g, 1600, 1000, CODE_BUILD, "build.ts", typed(1, 3)(lt)) });
    t0 = A();
    addPanel({ s: 0, row: 0, j: 1, w: 9, px: [1600, 1000], animated: true, arrive: t0, draw: (g, lt) => drawTerminal(g, 1600, 1000, typed(1, 3.5)(lt)) });
    t0 = A();
    addPanel({ s: 0, row: 0, j: 2, w: 9, px: [1600, 1000], animated: true, glow: "#8e92ff", arrive: t0, draw: (g, lt) => drawGraphPanel(g, 1600, 1000, lt) });
    t0 = A();
    addPanel({ s: 0, row: 1, j: 0, w: 9, px: [1600, 1000], animated: true, arrive: t0, draw: (g, lt) => drawEditor(g, 1600, 1000, CODE_CATALOG, "catalog.ts", typed(1, 3.2)(lt)) });
    t0 = A();
    addPanel({ s: 0, row: 1, j: 1, w: 9, px: [1600, 1000], animated: true, glow: C.orange, arrive: t0, draw: (g, lt) => drawComponents(g, 1600, 1000, typed(0.8, 2.4)(lt)) });
    t0 = A();
    addPanel({ s: 0, row: 1, j: 2, w: 9, px: [1600, 1000], animated: true, arrive: t0, draw: (g, lt) => drawTerminal(g, 1600, 1000, typed(2, 4)(lt)) });
    // sector 1 — education: the Academy and real courses
    const card = (row: number, j: number, c: Course, arr: number) =>
      addPanel({ s: 1, row, j, w: 6.2, px: [CARD_W, CARD_H], arrive: arr, draw: (g) => drawCourseCard(g, c, true) });
    t0 = A();
    card(0, 0, pick("programming", 0), t0);
    t0 = A();
    addPanel({ s: 1, row: 0, j: 1, w: 9.4, px: [1920, 1200], animated: true, glow: C.blue, arrive: t0, draw: (g, lt) => drawAcademy(g, 1920, 1200, { head: typed(0.8, 1.2)(lt), sub: typed(1.4, 1.2)(lt), count: typed(1.2, 1.8)(lt), cover: typed(1.2, 1.4)(lt) }) });
    t0 = A();
    card(0, 2, pick("ai", 0), t0);
    t0 = A();
    card(1, 0, pick("education", 0), t0);
    t0 = A();
    card(1, 1, pick("creative", 0), t0);
    t0 = A();
    card(1, 2, pick("cs", 0), t0);
    // sector 2 — creativity and design
    t0 = A();
    addPanel({ s: 2, row: 0, j: 0, w: 9, px: [1600, 1000], animated: true, glow: "#8e92ff", arrive: t0, draw: (g, lt) => drawTokens(g, 1600, 1000, typed(0.8, 2.2)(lt)) });
    t0 = A();
    addPanel({ s: 2, row: 0, j: 1, w: 9, px: [1600, 1000], animated: true, arrive: t0, draw: (g, lt) => drawComponents(g, 1600, 1000, typed(0.8, 2.6)(lt)) });
    t0 = A();
    addPanel({ s: 2, row: 0, j: 2, w: 6.2, px: [CARD_W, CARD_H], arrive: t0, draw: (g, _lt) => { g.clearRect(0, 0, CARD_W, CARD_H); drawCover(g, "creative-a", "creative", 0, 0, CARD_W, CARD_H, ""); } });
    t0 = A();
    addPanel({ s: 2, row: 1, j: 0, w: 6.2, px: [CARD_W, CARD_H], arrive: t0, draw: (g) => { g.clearRect(0, 0, CARD_W, CARD_H); drawCover(g, "ai-a", "ai", 0, 0, CARD_W, CARD_H, ""); } });
    t0 = A();
    addPanel({ s: 2, row: 1, j: 1, w: 6, px: [800, 800], glow: C.orange, arrive: t0, draw: (g) => { g.clearRect(0, 0, 800, 800); g.fillStyle = C.night2; rr(g, 0, 0, 800, 800, 36); g.fill(); drawMark(g, 400, 400, 400, true); } });
    t0 = A();
    addPanel({ s: 2, row: 1, j: 2, w: 6.2, px: [CARD_W, CARD_H], arrive: t0, draw: (g) => { g.clearRect(0, 0, CARD_W, CARD_H); drawCover(g, "pro-a", "professional", 0, 0, CARD_W, CARD_H, ""); } });
    // sector 3 — music (StageWrite Studio, DevFoundy's own app)
    t0 = A();
    addPanel({ s: 3, row: 0, j: 0, w: 9, px: [1600, 1000], glow: C.orange, arrive: t0, draw: (g) => imgPaint("write", "StageWrite Studio")(g, 1600, 1000) });
    t0 = A();
    addPanel({ s: 3, row: 0, j: 1, w: 9, px: [1600, 1000], arrive: t0, draw: (g) => imgPaint("band", "StageWrite Studio")(g, 1600, 1000) });
    t0 = A();
    addPanel({ s: 3, row: 0, j: 2, w: 9, px: [1600, 1000], glow: C.orange, arrive: t0, draw: (g) => imgPaint("learn", "StageWrite Studio")(g, 1600, 1000) });
    t0 = A();
    addPanel({ s: 3, row: 1, j: 0, w: 9, px: [1600, 1000], animated: true, arrive: t0, draw: (g, lt) => paintRoll(g, 1600, 1000, lt) });
    t0 = A();
    addPanel({ s: 3, row: 1, j: 1, w: 9, px: [1600, 1000], arrive: t0, draw: (g) => imgPaint("editor", "StageWrite Studio")(g, 1600, 1000) });
    t0 = A();
    addPanel({ s: 3, row: 1, j: 2, w: 9, px: [1600, 1000], arrive: t0, draw: (g) => imgPaint("songs", "StageWrite Studio")(g, 1600, 1000) });
  };

  // ── light network: panel -> core, core spine, panel -> neighbour ────────────
  const core = new THREE.Group();
  group.add(core);
  const beamLight = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 130, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(C.cream).multiplyScalar(2.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }),
  );
  beamLight.position.y = MID + 30;
  core.add(beamLight);
  const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.glow, color: new THREE.Color(C.orangeSoft), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }));
  coreGlow.position.set(0, MID, 0);
  coreGlow.scale.setScalar(20);
  core.add(coreGlow);
  let net: ReturnType<typeof makeNet> | null = null;

  const ringMat = new THREE.SpriteMaterial({ map: ringTexture(), color: new THREE.Color(C.orangeSoft), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
  const waves: THREE.Sprite[] = [0, 1, 2].map(() => {
    const s = new THREE.Sprite(ringMat.clone());
    s.material.rotation = 0;
    group.add(s);
    return s;
  });
  const sparks = makeBurst({ count: 3000, speed: 36, size: 3, colA: C.orange, colB: C.cream, seed: 41, Q, drag: 1.1, grav: 0, life: 4 });
  sparks.u.uOrigin.value.set(0, MID, 0);
  group.add(sparks.points);

  const key = new THREE.DirectionalLight(0xfff1e6, 1.8);
  key.position.set(40, 80, 60);
  const inner = new THREE.PointLight(0xffb48a, 420, 80, 1.5);
  inner.position.set(0, 14, 0);
  const inner2 = new THREE.PointLight(0x9a9eff, 300, 90, 1.5);
  inner2.position.set(0, 42, 0);
  group.add(key, inner, inner2, new THREE.AmbientLight(0x23233f, 0.6));
  const dust = makeDust({ count: 2200, box: [-70, 70, -5, 70, -70, 70], size: 5, seed: 91, color: "#d8d4ff", drift: 0.8 });
  (dust.material as THREE.ShaderMaterial).uniforms.uRes.value = ctx.H;
  group.add(dust);

  // inside the atrium the camera spirals up along the walls at radius 9, looking ahead at the panels (radius R)
  const spiral = (t: number, phi: number, y: number, roll: number): CamKey => ({
    t,
    p: [Math.cos(phi) * 9, y, Math.sin(phi) * 9],
    l: [Math.cos(phi + 0.95) * (R - 1), y + 0.6, Math.sin(phi + 0.95) * (R - 1)],
    fov: 54,
    roll,
  });
  const keys: CamKey[] = [
    { t: 80, p: [0, 30, 70], l: [0, 26, 0], fov: 36, v: 0 },
    { t: 83, p: [-24, 30, 66], l: [0, 26, 0], fov: 34 },
    { t: 87, p: [46, 24, 64], l: [0, 25, 0], fov: 33, roll: -0.03 },
    { t: 91, p: [60, 26, 22], l: [0, 25, 0], fov: 34, roll: 0.02 },
    { t: 93.2, p: [26, 20, -2], l: [0, 20, 0], fov: 40 },
    spiral(94.6, -0.1, 16.3, 0.03),
    spiral(95.8, 1.0, 16.6, -0.03),
    spiral(97.0, 2.1, 17.2, 0.03),
    spiral(98.2, 3.3, 29, -0.03),
    spiral(99.2, 4.5, 35.6, 0.02),
    { t: 100.1, p: [4, 37, -2], l: [0, 50, 0], fov: 56, roll: 0 },
    { t: 102.5, p: [5, 56, 3], l: [0, 74, 0], fov: 58, roll: 0.05 },
    { t: 104.4, p: [0, 82, 34], l: [0, 40, 0], fov: 46, roll: 0 },
    { t: 107, p: [36, 66, 100], l: [0, 32, 0], fov: 38 },
    { t: 109.95, p: [18, 48, 150], l: [0, 30, 0], fov: 34, v: 0 },
  ];
  const rig = new CameraRig(keys);
  const m4 = new THREE.Matrix4(), sc = new THREE.Vector3(), tp = new THREE.Vector3(), tq = new THREE.Quaternion(), tq2 = new THREE.Quaternion();
  let lastKey = -1;

  const update = (t: number) => {
    // beams assemble
    beams.forEach((bm0, i) => {
      const u = clamp((t - bm0.start) / bm0.dur);
      const k = easeOutCubic(u);
      tp.lerpVectors(bm0.from, bm0.to, k);
      tq.slerpQuaternions(bm0.fromQ, bm0.toQ, k);
      tq2.setFromAxisAngle(bm0.spin, (1 - k) * 4);
      tq.premultiply(tq2);
      const s = 1;
      m4.compose(tp, tq, sc.set(Math.max(0.0001, bm0.len * s), Math.max(0.0001, bm0.w * s), Math.max(0.0001, bm0.w * s)));
      bm.setMatrixAt(i, m4);
    });
    bm.instanceMatrix.needsUpdate = true;
    plates.forEach((p, i) => {
      const o = smooth(inv(92 + i, 96 + i, t));
      p.visible = o > 0.003;
      plateMat.opacity = 0.55;
      p.scale.setScalar(Math.max(0.001, o));
    });

    // panels dock (paint at 30 Hz keys so 8 motion-blur sub-samples share one repaint)
    const key30 = Math.floor(t * 30);
    const repaint = key30 !== lastKey;
    lastKey = key30;
    for (const p of panels) {
      const u = easeOutExpo(inv(p.arrive, p.arrive + p.dur, t));
      const o = smooth(inv(p.arrive, p.arrive + 0.9, t));
      const g = p.panel.group;
      tp.lerpVectors(p.from, p.slot, u);
      tq.slerpQuaternions(p.fromQ, p.face, u);
      g.position.copy(tp);
      g.quaternion.copy(tq);
      if (o > 0.003) {
        if (p.animated) {
          if (repaint) p.panel.paint(t - p.arrive, true);
        } else p.panel.paint(0);
      }
      p.panel.setOpacity(o * (t > b - 0.05 ? 0 : 1));
      // living breathe once docked
      if (u > 0.999) g.position.addScaledVector(tp.set(0, 1, 0), Math.sin(t * 0.8 + p.arrive) * 0.04);
    }

    // network
    if (net) {
      net.setReveal(smooth(inv(88, 99, t)));
      net.setTime(t);
      net.setOpacity(smooth(inv(88, 90, t)) * (1 - 0.0));
    }
    // core event at 100.0
    const f = Math.max(0, t - 100);
    const fire = t >= 100 ? 1 : 0;
    (beamLight.material as THREE.MeshBasicMaterial).opacity = smooth(inv(98.8, 100.1, t)) * (0.22 + 0.4 * Math.exp(-f * 0.9)) * (1 - smooth(inv(107, 110, t)));
    beamLight.scale.set(1 + 0.8 * Math.exp(-f * 3), 1, 1 + 0.8 * Math.exp(-f * 3));
    coreGlow.material.opacity = (0.1 * smooth(inv(95, 99.8, t)) + 0.55 * Math.exp(-f * 2.2) * fire) * (1 - smooth(inv(106, 109.8, t)));
    coreGlow.scale.setScalar(14 + 50 * Math.exp(-f * 2.6) * fire);
    sparks.u.uT.value = t - 100;
    waves.forEach((w, i) => {
      const wt = (t - 100 - i * 0.45) / 2.6;
      w.visible = wt > 0 && wt < 1;
      w.position.set(0, lerp(2, 62, easeOutExpo(clamp(wt))) , 0);
      w.scale.setScalar(R * 3.4 * (0.6 + 0.4 * easeOutCubic(clamp(wt))));
      w.material.opacity = Math.max(0, 1 - wt) * 0.9;
    });
    // the atrium wakes: lights climb with the core
    inner.intensity = 420 + 1200 * smooth(inv(98, 100, t)) * (1 - 0.6 * smooth(inv(103, 108, t)));
    inner2.intensity = 300 + 500 * smooth(inv(99, 102, t));
    inner.position.y = 12 + 30 * easeOutCubic(inv(100, 104, t));

    rig.apply(ctx.camera, t);
    const shake = 0.7 * Math.exp(-f * 3.2) * fire;
    if (shake > 0.002) {
      ctx.camera.position.x += Math.sin(t * 63) * shake;
      ctx.camera.position.y += Math.sin(t * 51 + 1) * shake * 0.8;
    }
  };

  return {
    a,
    b,
    group,
    update,
    async load() {
      const [cj, w, bd, ln, ed, sg] = await Promise.all([
        fetch(staticFile("data/courses.json")).then((r) => r.json() as Promise<Course[]>),
        ...["win_write_1", "win_band", "win_learn", "win_editor", "win_songs"].map((n) => loadImage(staticFile(`img/${n}.png`)).catch(() => null)),
      ]) as [Course[], HTMLImageElement | null, HTMLImageElement | null, HTMLImageElement | null, HTMLImageElement | null, HTMLImageElement | null];
      courses.push(...cj);
      imgs.write = w; imgs.band = bd; imgs.learn = ln; imgs.editor = ed; imgs.songs = sg;
      build({ courses });
      // connect each panel to the core spine and to its neighbour
      const edges: [THREE.Vector3, THREE.Vector3][] = [];
      panels.forEach((p, i) => {
        edges.push([p.slot.clone(), new THREE.Vector3(0, p.slot.y, 0)]);
        edges.push([new THREE.Vector3(0, p.slot.y, 0), new THREE.Vector3(0, p.slot.y < MID ? 0 : Y(RINGS - 1), 0)]);
        const nb = panels[(i + 1) % panels.length];
        if (i % 6 !== 5) edges.push([p.slot.clone(), nb.slot.clone()]);
      });
      for (let k = 0; k < RINGS - 1; k++) edges.push([new THREE.Vector3(0, Y(k), 0), new THREE.Vector3(0, Y(k + 1), 0)]);
      net = makeNet(edges, { color: C.blueLight, width: 1.4 * Q, opacity: 0.7, pulseColor: C.orange, pulseSize: 0.6 * Q, pulseEvery: 1.6, seed: 12, resolution: [ctx.W, ctx.H] });
      group.add(net.group);
      net.setOpacity(0);
      for (const p of panels) p.panel.paint(0.001, true);
    },
    grade(t, g) {
      g.bloom = 0.42 + 0.3 * Math.exp(-Math.max(0, t - 100) * 1.8) * (t >= 100 ? 1 : 0);
      g.vignette = 0.38;
      g.aberr = 0.008 + 0.014 * Math.exp(-Math.max(0, t - 100) * 3) * (t >= 100 ? 1 : 0);
    },
    dispose() {
      disposeGroup(group);
    },
  };
}

