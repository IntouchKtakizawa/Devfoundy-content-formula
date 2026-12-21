import * as THREE from "three";
import { clamp, easeOutBack, easeOutCubic, inv, mulberry32, smooth } from "../../components/core/math";
import { col, floor, glowSprite } from "../kit/stage";
import { Label, PAL, V, arc, cam, mkCable, mkDial, mkDigitCloud, mkLayered, mkNode, mkSurface, pulseAt, ramp, stageOf } from "../kit/props/film-l03-kit";
import { NEURON, fmt, W0, F0 } from "../kit/props/film-l03-math";
import { B, ENV, anch, mkRig } from "./l03.parts.common";

export const pop = (t: number, a: number, d = 0.45) => easeOutBack(inv(a, a + d, t), 1.6);

/* ---------------------------------------------------------------- chapter 0: cold open */
export const coldOpen: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.void);
  const net = mkLayered([3, 5, 1, 5, 3], 3.0, 1.5, 0.34, PAL.purple, 11); S.g.add(net.g);
  const hero = net.nodes[2][0]; hero.group.position.set(0, 0, 0);
  const rings = [0, 1].map(() => new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 96), new THREE.MeshBasicMaterial({ color: col(PAL.lav).multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
  rings.forEach((r) => S.g.add(r));
  const bigHalo = glowSprite(PAL.purple, 14, 0.5); S.g.add(bigHalo);
  const A = anch(ctx, a); const tTiny = A.w("tiny network"), tNum = A.w("every number");
  return {
    group: S.g,
    cam: [cam(0, [0.2, 0.1, 3.0], [0, 0, 0], 28, 0), cam(1.6, [1.6, 0.5, 6.5], [0, 0, 0], 30, 1), cam(tTiny + 0.4, [4.5, 1.6, 10.5], [0, 0, 0], 32, 1), cam(5.9, [-3.2, 1.0, 13.5], [0, 0, 0], 34, 0.4)],
    update: (t, abs) => {
      S.tick(abs);
      const ig = ramp(t, 0.05, 0.45); hero.glow(ig * (0.7 + 0.3 * Math.sin(t * 5)) + 0.3 * pulseAt(t, 0.3, 0.2)); hero.scale(ig * (1 + 0.5 * pulseAt(t, 0.2, 0.15)));
      bigHalo.material.opacity = 0.2 * ig; bigHalo.scale.setScalar(4 + 4 * pulseAt(t, 0.35, 0.3));
      rings.forEach((r, i) => { const u = inv(0.25 + i * 0.35, 1.8 + i * 0.35, t); r.scale.setScalar(0.3 + u * 9); r.visible = u > 0 && u < 1; (r.material as THREE.MeshBasicMaterial).opacity = (1 - u) ** 2; r.rotation.x = 1.2; });
      net.layerShow(1, ramp(t, tTiny - 1.4, tTiny - 0.2)); net.layerShow(3, ramp(t, tTiny - 1.4, tTiny - 0.2)); net.layerShow(0, ramp(t, tTiny - 0.9, tTiny + 0.3)); net.layerShow(4, ramp(t, tTiny - 0.9, tTiny + 0.3));
      net.nodes[2][0].scale(ig);
      net.cables.forEach((x) => x.c.show(ramp(t, tTiny - 0.6, tTiny + 0.7)));
      if (t > tNum - 0.8) net.sweep(((t - tNum + 0.8) * 0.7) % 4.6, ramp(t, tNum - 0.8, tNum)); else net.nodes.forEach((r, i) => r.forEach((n) => n.glow(i === 2 ? 0.5 : 0.25)));
    },
  };
};

/* ---------------------------------------------------------------- digits drift, pencil grid appears */
export const digits: B = (ctx) => {
  const S = stageOf(ctx, { ...ENV.task, floorY: -3.4, line: "#c9c2aa" });
  const fl = S.g.children.find((c) => (c as THREE.Mesh).isMesh && (c as THREE.Mesh).geometry instanceof THREE.PlaneGeometry) as THREE.Mesh;
  const fm = fl.material as THREE.MeshStandardMaterial; fm.transparent = true;
  const net = mkLayered([2, 4, 4, 2], 3.3, 1.5, 0.3, PAL.purple, 5); S.g.add(net.g);
  const dc = mkDigitCloud(110, [24, 11, 14], PAL.lav, 3, 80); S.g.add(dc.points);
  const dc2 = mkDigitCloud(40, [12, 6, 8], PAL.soft, 9, 90); S.g.add(dc2.points);
  return {
    group: S.g,
    cam: arc([0, 0, 0], 13, 1.2, -0.7, 0.55, 0, 6.5, 30, [0, -0.2, 0], 5),
    update: (t, abs) => { S.tick(abs); fm.opacity = ramp(t, 1.6, 4.2); fm.emissiveIntensity = 0.55 * fm.opacity; dc.update(abs, 1); dc2.update(abs * 1.3, ramp(t, 1, 2)); net.sweep(((t * 0.45) % 1) * 3, 0.9); net.all((n) => n.scale(ramp(t, 0, 0.6))); },
  };
};

/* ---------------------------------------------------------------- pull back to the full pulsing network */
export const pullback: B = (ctx) => {
  const S = stageOf(ctx, ENV.void);
  const net = mkLayered([3, 5, 5, 3], 3.6, 1.55, 0.34, PAL.purple, 21); S.g.add(net.g);
  const dc = mkDigitCloud(60, [30, 14, 18], PAL.lav, 13, 70); S.g.add(dc.points);
  return {
    group: S.g,
    cam: [cam(0, [3.5, 0.8, 8.5], [0.5, 0, 0], 30, 0), cam(3.4, [7.5, 3.2, 14], [0, 0, 0], 32, 1), cam(7.4, [-2.2, 3.8, 23], [0, 0, 0], 34, 0)],
    update: (t, abs) => {
      S.tick(abs); dc.update(abs, 0.8); net.sweep(((t * 0.36) % 1) * 3, 1);
      net.cables.forEach((x, i) => x.c.thick(1 + 0.8 * Math.max(0, Math.sin(t * 0.8 + i))));
    },
  };
};

/* ---------------------------------------------------------------- the task: 2 in, 3 out */
export const two3: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.task); const A = anch(ctx, a);
  const l2 = new Label("2", { h: 3.4, aspect: 1, color: PAL.lav, glow: 40 }).at(-5.2, 0.9, 0);
  const l3 = new Label("3", { h: 3.4, aspect: 1, color: PAL.orange, glow: 40 }).at(5.2, 0.9, 0);
  const q = new Label("?", { h: 1.6, aspect: 1, color: PAL.cream, glow: 20 }).at(0, 0.9, 0.2);
  S.g.add(l2.sprite, l3.sprite, q.sprite);
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 2.6), new THREE.MeshPhysicalMaterial({ color: "#1a1640", metalness: 0.4, roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.55, emissive: col(PAL.purple), emissiveIntensity: 0.2 }));
  box.position.set(0, 0.9, 0); S.g.add(box);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), new THREE.LineBasicMaterial({ color: col(PAL.lav), transparent: true, opacity: 0.8 })); edges.position.copy(box.position); S.g.add(edges);
  const ca = mkCable(V(-3.7, 0.9, 0), V(-1.35, 0.9, 0), 0.07, PAL.purple, 2), cb = mkCable(V(1.35, 0.9, 0), V(3.7, 0.9, 0), 0.07, PAL.orange, 2); S.g.add(ca.group, cb.group);
  const rg = [1, 2].map((k) => new THREE.Mesh(new THREE.TorusGeometry(0.9 + k * 0.55, 0.02, 8, 80), new THREE.MeshBasicMaterial({ color: col(PAL.orange).multiplyScalar(1.8), transparent: true, opacity: 0.8 }))); rg.forEach((r) => { r.position.set(5.2, 0.9, 0); S.g.add(r); });
  const tTwo = A.w("number two"), tThree = A.w("answer three");
  return {
    group: S.g,
    cam: [cam(0, [-1.2, 1.4, 15], [0, 0.9, 0], 30, 0), cam(2.4, [1.0, 1.1, 11.5], [0, 0.9, 0], 30, 1), cam(4.6, [0.4, 1.3, 9.8], [0, 0.9, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs);
      l2.show(pop(t, tTwo - 0.1), 0.8 + 0.2 * pop(t, tTwo - 0.1)); l2.sprite.position.y = 0.9 + Math.sin(t * 1.2) * 0.12;
      l3.show(pop(t, tThree - 0.1), 0.8 + 0.2 * pop(t, tThree - 0.1)); l3.sprite.position.y = 0.9 + Math.sin(t * 1.1 + 1) * 0.12;
      q.show(ramp(t, 0.2, 0.8)); box.rotation.y = t * 0.25; edges.rotation.y = t * 0.25; box.visible = edges.visible = true;
      ca.pulse(0, (t * 0.7) % 1, ramp(t, tTwo, tTwo + 0.4)); cb.pulse(0, ((t - tThree) * 0.9) % 1, ramp(t, tThree, tThree + 0.3));
      rg.forEach((r, i) => { r.rotation.x = Math.PI / 2 + Math.sin(t + i) * 0.1; r.scale.setScalar(ramp(t, tThree, tThree + 0.7) * (1 + 0.06 * Math.sin(t * 3 + i))); r.visible = t > tThree; });
    },
  };
};

/* ---------------------------------------------------------------- not told how, only how wrong */
export const wrongDial: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.task); const A = anch(ctx, a);
  const gauge = new THREE.Group(); gauge.position.set(0, 0.2, 0); S.g.add(gauge);
  const segs: [number, number, string][] = [[0, 0.34, PAL.purple], [0.34, 0.67, PAL.soft], [0.67, 1, PAL.orange]];
  segs.forEach(([u0, u1, hx]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.16, 16, 40, (u1 - u0) * Math.PI), new THREE.MeshStandardMaterial({ color: "#1b1740", emissive: col(hx), emissiveIntensity: 1.1, metalness: 0.4, roughness: 0.3 })); m.rotation.z = Math.PI * (1 - u1); gauge.add(m); });
  const needle = new THREE.Group(); const nb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 0.1).translate(0, 1.15, 0), new THREE.MeshBasicMaterial({ color: col(PAL.cream).multiplyScalar(2) })); needle.add(nb, new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshBasicMaterial({ color: col(PAL.cream).multiplyScalar(2) }))); gauge.add(needle);
  const wl = new Label("wrong", { h: 0.9, aspect: 3, color: PAL.orange, glow: 22 }).at(0, 1.5, 0.3); S.g.add(wl.sprite);
  const rnd = mulberry32(31); const qs = Array.from({ length: 9 }, (_, i) => ({ l: new Label("?", { h: 0.9, aspect: 1, color: PAL.lav, glow: 12 }), x: (rnd() - 0.5) * 11, y: 1 + rnd() * 3.4, z: (rnd() - 0.5) * 4, d: 2.2 + i * 0.28 })); qs.forEach((q) => S.g.add(q.l.sprite));
  const tWrong = A.w("how wrong"), tAdj = A.w("adjust");
  const knob = mkDial(0.55, PAL.purple); knob.group.position.set(4.6, -0.6, 0); S.g.add(knob.group);
  return {
    group: S.g,
    cam: [cam(0, [-2.5, 1.5, 12], [0, 0.8, 0], 30, 0), cam(3.5, [1.2, 1.2, 10.5], [0, 0.6, 0], 30, 1), cam(7, [3, 1.0, 9.2], [0.6, 0.4, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs);
      const g1 = ramp(t, 1.6, 3.2); gauge.scale.setScalar(0.3 + 0.7 * g1); gauge.visible = g1 > 0.01;
      const ang = -1.15 + 2.3 * (0.5 + 0.5 * Math.sin(1.4 * Math.max(0, t - tWrong)) * ramp(t, tWrong, tWrong + 0.3)) * ramp(t, tWrong, tWrong + 0.6) + (1 - ramp(t, tWrong, tWrong + 0.6)) * 0;
      needle.rotation.z = -(ang);
      wl.show(ramp(t, tWrong, tWrong + 0.5));
      qs.forEach((q, i) => { const k = ramp(t, q.d, q.d + 1.6); const dx = (1 - k) * q.x, dy = 0.4 + (1 - k) * q.y; q.l.at(dx, dy + Math.sin(t * 1.1 + i) * 0.15, (1 - k) * q.z); q.l.show(ramp(t, 0.1 + i * 0.1, 0.7 + i * 0.1) * (1 - k * k), 1 - 0.7 * k); });
      knob.scale(ramp(t, tAdj - 0.8, tAdj)); knob.angle(Math.max(0, t - tAdj) * 2.2); knob.glow(pulseAt(t, tAdj + 0.4, 0.5));
    },
  };
};

/* ---------------------------------------------------------------- three nodes in a row */
export const triNodes: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.task); const A = anch(ctx, a); const R = mkRig(); S.g.add(R.g);
  const tI = A.w("one input"), tH = A.w("one hidden"), tO = A.w("one output");
  return {
    group: S.g,
    cam: [cam(0, [-9, 2.4, 9.5], [-2, 0, 0], 30, 0), cam(2.2, [-3, 1.8, 12.2], [0, 0, 0], 30, 1), cam(4.4, [2, 1.2, 13.4], [0.5, 0, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs);
      [tI, tH, tO].forEach((tt, i) => { const k = pop(t, tt - 0.1); R.nodes[i].scale(k); R.nodes[i].glow(0.4 + 0.6 * pulseAt(t, tt + 0.2, 0.3)); R.names[i].show(ramp(t, tt + 0.1, tt + 0.5)); R.vals[i].show(0); });
      R.c1.show(ramp(t, tH - 0.3, tH + 0.3)); R.c2.show(ramp(t, tO - 0.3, tO + 0.3)); R.c1.glow(0.2); R.c2.glow(0.2);
      R.d1.scale(0); R.d2.scale(0); R.wl.forEach((l) => l.show(0));
    },
  };
};

/* ---------------------------------------------------------------- tubes light up, weights appear */
export const weightsLight: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.task); const A = anch(ctx, a); const R = mkRig(); S.g.add(R.g);
  const tCarry = A.w("each one"), tW = A.w("a number called"), tN = A.e("weight");
  return {
    group: S.g,
    cam: [cam(0, [-8.5, 0.5, 4.2], [-3, 0.2, 0], 32, 0), cam(2.5, [-2, 0.8, 5.5], [0, 0.2, 0], 32, 1), cam(5.4, [6.8, 1.2, 6.6], [3, 0.3, 0], 32, 0)],
    update: (t, abs) => {
      S.tick(abs);
      R.nodes.forEach((n) => { n.scale(1); n.glow(0.35); }); R.names.forEach((l) => l.show(0)); R.vals.forEach((l) => l.show(0)); R.d1.scale(0); R.d2.scale(0);
      const lit = ramp(t, 0.3, 1.0); R.c1.glow(lit * 0.9); R.c2.glow(lit * 0.9); R.c1.thick(1 + 0.5 * lit); R.c2.thick(1 + 0.5 * lit);
      [R.c1, R.c2].forEach((c, k) => { for (let i = 0; i < 3; i++) c.pulse(i, (((t * 0.5 + i / 3 + k * 0.17) % 1)), lit * 0.8); });
      R.wl[0].show(pop(t, tCarry + 0.6, 0.5), 1.2); R.wl[1].show(pop(t, tCarry + 1.1, 0.5), 1.2); R.wl.forEach((l) => (l.sprite.position.y = 0.7));
      void tW; void tN;
    },
  };
};

/* ---------------------------------------------------------------- the two dials spin like combination locks */
export const dials: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.task); const A = anch(ctx, a);
  const d1 = mkDial(1.35, PAL.purple), d2 = mkDial(1.35, PAL.purple); d1.group.position.set(-2.4, 0.6, 0); d2.group.position.set(2.4, 0.6, 0); S.g.add(d1.group, d2.group);
  const r1 = new Label("", { h: 0.9, aspect: 4, color: PAL.cream }).at(-2.4, 2.9, 0.3), r2 = new Label("", { h: 0.9, aspect: 4, color: PAL.cream }).at(2.4, 2.9, 0.3);
  S.g.add(r1.sprite, r2.sprite);
  const tFind = A.w("finding good"), tAll = A.w("everything");
  const rnd = mulberry32(5); const seq = Array.from({ length: 80 }, () => (rnd() * 4 - 1).toFixed(1));
  return {
    group: S.g,
    cam: arc([0, 0.6, 0], 12.5, 0.9, -0.55, 0.6, 0, 5.6, 30, [0, 0.6, 0], 4),
    update: (t, abs) => {
      S.tick(abs);
      const settle = ramp(t, tFind, tFind + 1.6), spin = (1 - settle);
      d1.angle(3 * Math.sin(t * 1.3) * spin + t * 2.2 * spin); d2.angle(-2.5 * Math.sin(t * 1.1 + 1) * spin - t * 1.7 * spin + 1 * settle);
      d1.glow(0.3 + 0.7 * ramp(t, tAll, tAll + 0.4)); d2.glow(0.3 + 0.7 * ramp(t, tAll, tAll + 0.4));
      const k = Math.floor(t * 9); r1.set(settle > 0.5 ? "w\u2081 = ?" : `w\u2081 = ${seq[k % 80]}`); r2.set(settle > 0.5 ? "w\u2082 = ?" : `w\u2082 = ${seq[(k * 3 + 7) % 80]}`);
      r1.show(ramp(t, 0.5, 1)); r2.show(ramp(t, 0.8, 1.3));
    },
  };
};

/* ---------------------------------------------------------------- chapter 2: one neuron */
const neuronParts = (S: ReturnType<typeof stageOf>) => {
  const nd = mkNode(1.15, PAL.purple); nd.place(2.6, 0, 0); S.g.add(nd.group);
  const in1 = mkNode(0.45, PAL.lav), in2 = mkNode(0.45, PAL.lav); in1.place(-4.2, 1.7, 0); in2.place(-4.2, -1.7, 0); S.g.add(in1.group, in2.group);
  const c1 = mkCable(in1.group.position, V(2.6, 0, 0).add(V(-1.0, 0.45, 0)), 0.16, PAL.purple, 3), c2 = mkCable(in2.group.position, V(2.6, 0, 0).add(V(-1.0, -0.45, 0)), 0.07, PAL.purple, 3); S.g.add(c1.group, c2.group);
  return { nd, in1, in2, c1, c2 };
};

export const neuronIn: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.lab); const A = anch(ctx, a); const N = neuronParts(S);
  const x1 = new Label("x\u2081", { h: 0.7, aspect: 2, color: PAL.cream }).at(-4.2, 2.5, 0), x2 = new Label("x\u2082", { h: 0.7, aspect: 2, color: PAL.cream }).at(-4.2, -2.5, 0);
  const m1 = new Label("\u00d7 w\u2081", { h: 0.7, aspect: 3, color: PAL.lav }).at(-0.9, 1.7, 0.3), m2 = new Label("\u00d7 w\u2082", { h: 0.7, aspect: 3, color: PAL.lav }).at(-0.9, -1.7, 0.3);
  const sig = new Label("\u03a3", { h: 2.0, aspect: 1, color: PAL.cream, glow: 30 }).at(2.6, 2.7, 0);
  S.g.add(x1.sprite, x2.sprite, m1.sprite, m2.sprite, sig.sprite);
  const tMul = A.w("multiplies"), tAdd = A.w("adds everything");
  return {
    group: S.g,
    cam: arc([-0.5, 0, 0], 12.5, 1.4, -0.5, 0.35, 0, 7.8, 30, [-0.5, 0.9, 0], 5),
    update: (t, abs) => {
      S.tick(abs); N.in1.glow(0.7); N.in2.glow(0.7); x1.show(ramp(t, 0.3, 0.8)); x2.show(ramp(t, 0.5, 1));
      const fl = ramp(t, 0.8, 1.4);
      [N.c1, N.c2].forEach((c, k) => { c.show(fl); c.glow(0.5); for (let i = 0; i < 3; i++) c.pulse(i, ((t * 0.55 + i / 3 + k * 0.2) % 1), fl * (k ? 0.5 : 0.95)); });
      m1.show(pop(t, tMul + 0.9, 0.5)); m2.show(pop(t, tMul + 1.2, 0.5));
      const sm = ramp(t, tAdd, tAdd + 0.6); N.nd.glow(0.25 + 0.75 * sm * (0.8 + 0.2 * Math.sin(t * 6))); sig.show(pop(t, tAdd + 0.1, 0.6)); sig.sprite.position.y = 2.7 + Math.sin(t * 2) * 0.1;
      N.nd.scale(ramp(t, 0, 0.5));
    },
  };
};

export const bias: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.lab); const A = anch(ctx, a); const N = neuronParts(S);
  const d = mkDial(0.8, PAL.orange); d.group.position.set(5.9, 1.3, 0.2); S.g.add(d.group);
  const bl = new Label("b", { h: 0.8, aspect: 2, color: PAL.orange, glow: 14 }).at(5.9, 2.6, 0.2); S.g.add(bl.sprite);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, 0.5), new THREE.MeshBasicMaterial({ color: col(PAL.lav).multiplyScalar(1.6) })); S.g.add(bar);
  const mark = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.6), new THREE.MeshBasicMaterial({ color: col(PAL.orange).multiplyScalar(1.5) })); S.g.add(mark);
  const tUp = A.w("shifts"), tUpDown = A.w("up or down"), tB = A.w("bias");
  const lblUp = new Label("shifts the answer", { h: 0.65, aspect: 6, color: PAL.cream, weight: 700, glow: 6 }).at(5.9, -0.3, 0.2); S.g.add(lblUp.sprite);
  return {
    group: S.g,
    cam: [cam(0, [5.4, 1.4, 10.5], [4.2, 0.9, 0], 30, 0), cam(2.6, [3.4, 0.8, 11.4], [3.8, 0.6, 0], 30, 1), cam(5.8, [1.4, 1.4, 12.6], [3.4, 0.4, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); N.in1.glow(0.4); N.in2.glow(0.4); N.c1.glow(0.3); N.c2.glow(0.3);
      const dd = ramp(t, tB - 0.2, tB + 0.4); d.scale(dd); bl.show(dd);
      // three clicks: up, down, up
      const clicks = [tUp - 0.3, tUp + 0.8, tUpDown + 1.2]; const dirs = [1, -1, 1];
      let ang = 0, off = 0; clicks.forEach((c, i) => { const k = easeOutBack(inv(c, c + 0.35, t), 2.2); ang += dirs[i] * 0.7 * k; off += dirs[i] * 0.55 * k; });
      d.angle(ang); d.glow(0.4 + 0.6 * clicks.reduce((s, c) => s + pulseAt(t, c + 0.1, 0.25), 0));
      const base = 0.1 + off; bar.scale.y = Math.max(0.1, 1.2 + base); bar.position.set(4.3, -1.8 + bar.scale.y / 2, 0.4); mark.position.set(4.3, -1.8 + 1.2, 0.4);
      bar.visible = mark.visible = dd > 0.5; N.nd.glow(0.5 + 0.2 * off); lblUp.show(ramp(t, tUp, tUp + 0.5) * (1 - ramp(t, tUpDown + 2.6, tUpDown + 3)));
    },
  };
};

export const numbers: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.lab); const A = anch(ctx, a); const N = neuronParts(S);
  const mk = (txt: string, c: string, h = 1.2) => new Label(txt, { h, aspect: 2, color: c, glow: 24 });
  const i1 = mk(fmt(NEURON.x[0]), PAL.cream, 1.7).at(-4.2, 1.7, 0.8), i2 = mk(fmt(NEURON.x[1]), PAL.cream, 1.7).at(-4.2, -1.7, 0.8);
  const w1 = mk(fmt(NEURON.w[0]), PAL.purple, 1.0).at(-1.4, 1.6, 0.6), w2 = mk(fmt(NEURON.w[1]), PAL.orange, 1.0).at(-1.4, -1.6, 0.6);
  const b = mk(fmt(NEURON.b), PAL.soft, 1.3).at(2.6, -2.35, 0.8); const bt = new Label("bias", { h: 0.5, aspect: 3, color: PAL.soft, weight: 600, glow: 0 }).at(2.6, -3.05, 0.8);
  [i1, i2, w1, w2, b, bt].forEach((l) => S.g.add(l.sprite));
  const tIn = A.w("inputs three"), tW = A.w("weights one half"), tB = A.w("bias one");
  return {
    group: S.g,
    cam: [cam(0, [-1.5, 2.4, 13.5], [-0.2, 0, 0], 30, 0), cam(2.7, [0.8, 1.2, 12.6], [0.4, -0.2, 0], 30, 1), cam(5.2, [2.0, 0.4, 12], [0.8, -0.4, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); N.in1.glow(0.6); N.in2.glow(0.6); N.nd.glow(0.4); N.c1.glow(0.45); N.c2.glow(0.45);
      [N.c1, N.c2].forEach((c, k) => { for (let i = 0; i < 3; i++) c.pulse(i, ((t * 0.5 + i / 3 + k * 0.2) % 1), 0.6); });
      i1.show(pop(t, tIn)); i2.show(pop(t, tIn + 0.5)); w1.show(pop(t, tW)); w2.show(pop(t, tW + 0.9)); b.show(pop(t, tB)); bt.show(ramp(t, tB + 0.2, tB + 0.6));
    },
  };
};

export const products: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.lab); const A = anch(ctx, a); const N = neuronParts(S);
  const p1 = new Label(fmt(NEURON.p[0]), { h: 1.7, aspect: 2, color: PAL.purple, glow: 30 }), p2 = new Label(fmt(NEURON.p[1]), { h: 1.7, aspect: 2, color: PAL.orange, glow: 30 });
  const pb = new Label(fmt(NEURON.b), { h: 1.5, aspect: 2, color: PAL.soft, glow: 24 }); const e1 = new Label(`${fmt(NEURON.x[0])} \u00d7 ${fmt(NEURON.w[0])}`, { h: 0.6, aspect: 5, color: PAL.cream, weight: 600, glow: 0 }), e2 = new Label(`${fmt(NEURON.x[1])} \u00d7 ${fmt(NEURON.w[1])}`, { h: 0.6, aspect: 5, color: PAL.cream, weight: 600, glow: 0 });
  const sum = new Label(fmt(NEURON.sum), { h: 3.0, aspect: 1.6, color: PAL.cream, glow: 44 }).at(2.6, 0.2, 1.4); S.g.add(p1.sprite, p2.sprite, pb.sprite, e1.sprite, e2.sprite, sum.sprite);
  const t1 = A.w("one and a half"), t2 = A.w("negative two"), tAdd = A.w("add those"), tGet = A.w("you get");
  const m1 = N.c1.at(0.55), m2 = N.c2.at(0.55);
  return {
    group: S.g,
    cam: [cam(0, [-0.5, 2.0, 12.5], [-0.5, 0, 0], 30, 0), cam(4.4, [1.2, 1.0, 11.2], [0.5, 0.1, 0], 30, 1), cam(7.4, [2.6, 0.5, 8.8], [2.6, 0.1, 0], 30, 1), cam(9.2, [2.6, 0.3, 7.2], [2.6, 0.2, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); N.in1.glow(0.5); N.in2.glow(0.5); N.c1.glow(0.4); N.c2.glow(0.4);
      [N.c1, N.c2].forEach((c, k) => { for (let i = 0; i < 2; i++) c.pulse(i, ((t * 0.5 + i / 2 + k * 0.2) % 1), 0.5); });
      const k1 = pop(t, t1 - 0.1, 0.55), k2 = pop(t, t2 - 0.5, 0.55);
      const slide = ramp(t, tAdd, tAdd + 1.2);
      const place = (l: Label, from: THREE.Vector3, k: number, end: THREE.Vector3, rise: number) => { const hx = from.x + (end.x - from.x) * slide, hy = from.y + rise * k * (1 - slide) + (end.y - from.y) * slide, hz = from.z + 1 + (end.z - from.z) * slide; l.at(hx, hy, hz); };
      place(p1, m1, easeOutCubic(inv(t1 - 0.1, t1 + 0.6, t)), V(2.6, 0.1, 0.6), 1.8); place(p2, m2, easeOutCubic(inv(t2 - 0.5, t2 + 0.4, t)), V(2.6, -0.2, 0.6), -1.8);
      p1.show(k1 * (1 - ramp(t, tAdd + 0.9, tAdd + 1.3)), 1); p2.show(k2 * (1 - ramp(t, tAdd + 0.9, tAdd + 1.3)), 1);
      e1.at(m1.x, m1.y + 3.2, m1.z + 1).show(ramp(t, t1, t1 + 0.4) * (1 - slide)); e2.at(m2.x, m2.y - 3.2, m2.z + 1).show(ramp(t, t2 - 0.4, t2 + 0.1) * (1 - slide));
      pb.at(2.6 + (1 - slide) * 0, -2.4 + slide * 2.2, 1).show(ramp(t, tAdd - 0.2, tAdd + 0.3) * (1 - ramp(t, tAdd + 0.9, tAdd + 1.3)));
      N.nd.glow(0.35 + 0.9 * ramp(t, tAdd + 1, tAdd + 1.6) + 0.1 * Math.sin(t * 6) * ramp(t, tGet, tGet + 0.4)); sum.show(pop(t, tGet - 0.4, 0.7));
    },
  };
};

/* ---------------------------------------------------------------- activation: the hinge */
export const hingeCurve = (xs: number[], fn: (x: number) => number, r: number, hex: string, glowK = 1.4) => {
  const pts = xs.map((x) => V(x, fn(x), 0)); const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, r, 10, false), new THREE.MeshStandardMaterial({ color: "#251f4d", emissive: col(hex), emissiveIntensity: glowK, metalness: 0.4, roughness: 0.3 }));
  return m;
};
export const axes = (g: THREE.Group, w: number, h: number, hex: string) => {
  const mat = new THREE.MeshBasicMaterial({ color: col(hex), transparent: true, opacity: 0.55 });
  const ax = new THREE.Mesh(new THREE.BoxGeometry(w * 2, 0.025, 0.025), mat), ay = new THREE.Mesh(new THREE.BoxGeometry(0.025, h + 1.4, 0.025), mat); ay.position.y = (h - 1.4) / 2 + 0.2; g.add(ax, ay);
  for (let i = -Math.floor(w); i <= Math.floor(w); i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.18, 0.02), mat); t.position.x = i; g.add(t); }
};

export const hinge: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.lab); const A = anch(ctx, a);
  const gr = new THREE.Group(); gr.position.y = 0.1; S.g.add(gr); axes(gr, 3.4, 3.2, PAL.lav);
  const curve = hingeCurve([-3.2, -2, -1, 0, 1, 2, 3.2], (x) => Math.max(0, x), 0.075, PAL.orange); gr.add(curve);
  const ball = mkNode(0.2, PAL.cream); gr.add(ball.group);
  const t0 = new Label("0", { h: 0.5, aspect: 2, color: PAL.cream, weight: 600, glow: 0 }).at(-0.3, -0.45, 0), tl = new Label("activation", { h: 0.8, aspect: 4, color: PAL.cream, glow: 14 }).at(0, 3.9, 0);
  const lp = new Label("positives pass", { h: 0.55, aspect: 6, color: PAL.green, weight: 700, glow: 10 }).at(2.0, 2.6, 0.3), ln = new Label("negatives \u2192 zero", { h: 0.55, aspect: 6, color: PAL.orange, weight: 700, glow: 10 }).at(-2.0, 0.7, 0.3);
  gr.add(t0.sprite, tl.sprite, lp.sprite, ln.sprite);
  const tAct = A.w("activation"), tPos = A.w("positives"), tNeg = A.w("negatives");
  return {
    group: S.g,
    cam: [cam(0, [-6, 1.2, 9], [0, 1.2, 0], 30, 0), cam(3.6, [-1.5, 1.6, 10.5], [0, 1.2, 0], 30, 1), cam(7.4, [4.5, 2.4, 9], [0, 1.2, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); const rise = ramp(t, 0.2, 1.6); gr.scale.set(1, 0.001 + rise, 1); gr.visible = rise > 0.01;
      const x = t < tNeg ? -3 + 5 * ramp(t, tPos - 0.3, tPos + 0.8) : -3 + (t - tNeg) * 0; // marker rides
      const mx = t < tNeg - 0.2 ? Math.max(-3, Math.min(2.4, x)) : -3 + 2 * ramp(t, tNeg, tNeg + 1.2);
      ball.place(mx, Math.max(0, mx), 0.1); ball.glow(0.9); tl.show(pop(t, tAct, 0.5)); t0.show(rise);
      lp.show(pop(t, tPos, 0.5)); ln.show(pop(t, tNeg, 0.5));
    },
  };
};

export const hingePass: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.lab); const A = anch(ctx, a);
  const gr = new THREE.Group(); gr.position.y = -0.2; S.g.add(gr); axes(gr, 3.4, 3.2, PAL.lav);
  gr.add(hingeCurve([-3.2, -2, -1, 0, 1, 2, 3.2], (x) => Math.max(0, x), 0.075, PAL.orange));
  const sx = NEURON.sum; const ball = mkNode(0.24, PAL.cream); ball.place(sx, Math.max(0, sx), 0.1); gr.add(ball.group);
  const gl = new THREE.Mesh(new THREE.BoxGeometry(0.03, Math.max(0, sx), 0.03), new THREE.MeshBasicMaterial({ color: col(PAL.cream).multiplyScalar(1.3), transparent: true, opacity: 0.7 })); gl.position.set(sx, Math.max(0, sx) / 2, 0.1); gr.add(gl);
  const lab = new Label(`${fmt(sx)} \u2192 ${fmt(NEURON.out)}`, { h: 0.9, aspect: 4, color: PAL.cream, glow: 20 }).at(sx + 1.4, Math.max(0, sx) + 1.0, 0.3); gr.add(lab.sprite);
  // stacked hinges -> curving surface
  const surf = mkSurface({ seg: 64, x0: -4, x1: 4, z0: -4, z1: 4, f: (x, z) => 0.35 * (Math.max(0, x + 0.4 * z + 1) + Math.max(0, -1.2 * x + 0.5 * z) + Math.max(0, 0.9 * z - 0.5 * x - 1) + Math.max(0, -z - 0.6 * x + 0.5)) - 0.4, color: (y) => [0.35 + 0.12 * y, 0.28 + 0.12 * y, 0.7 + 0.08 * y], wire: 0.3 });
  surf.group.position.set(0, -0.4, 0); S.g.add(surf.group);
  const hs = [0, 1, 2, 3].map((i) => { const c = hingeCurve([-3.2, -1, 1, 3.2], (x) => 0.45 * Math.max(0, (i % 2 ? -1 : 1) * x + (i - 1) * 0.6), 0.04, [PAL.orange, PAL.purple, PAL.lav, PAL.soft][i], 1.1); c.position.z = -1 - i * 0.9; S.g.add(c); return c; });
  const tPass = A.w("passes"), tBend = A.w("that bend");
  return {
    group: S.g,
    cam: [cam(0, [3.2, 1.0, 8.6], [0.8, 0.7, 0], 30, 0), cam(tBend - 0.2, [-0.6, 1.5, 10], [0.3, 0.8, 0], 30, 0.5), cam(tBend + 2.6, [-6.4, 4.8, 8.4], [0, -0.2, 0], 32, 1), cam(8, [-3.6, 6.4, 9.4], [0, -0.4, 0], 32, 0)],
    update: (t, abs) => {
      S.tick(abs); const gOut = 1 - ramp(t, tBend - 0.2, tBend + 0.5); gr.visible = gOut > 0.02; gr.scale.setScalar(Math.max(0.001, gOut));
      ball.glow(0.9 + 0.4 * pulseAt(t, tPass + 0.4, 0.4)); lab.show(pop(t, tPass - 0.4, 0.5));
      hs.forEach((h, i) => { const k = ramp(t, tBend + 0.1 + i * 0.25, tBend + 0.8 + i * 0.25) * (1 - ramp(t, tBend + 2.4, tBend + 3.4)); h.visible = k > 0.01; h.scale.set(1, Math.max(0.001, k), 1); });
      const sk = ramp(t, tBend + 2.2, tBend + 4.2); surf.group.scale.set(1, Math.max(0.001, sk), 1); surf.group.visible = sk > 0.01;
    },
  };
};

/* ---------------------------------------------------------------- a layer: neurons side by side */
export const column: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.lab); const A = anch(ctx, a);
  const net = mkLayered([3, 5], 6.2, 1.5, 0.4, PAL.purple, 17); S.g.add(net.g);
  const lb = new Label("a layer", { h: 0.9, aspect: 4, color: PAL.cream, glow: 16 }).at(3.1, 3.2, 0); S.g.add(lb.sprite);
  const tSide = A.w("side by side"), tSame = A.w("same inputs");
  return {
    group: S.g,
    cam: [cam(0, [-8, 1.0, 6.5], [0, 0, 0], 30, 0), cam(2.7, [-1.5, 2.2, 11.5], [0.5, 0, 0], 30, 1), cam(5.2, [7.5, 0.8, 8.5], [1.0, 0, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); net.nodes[0].forEach((n) => { n.scale(ramp(t, 0, 0.5)); n.glow(0.5); });
      net.nodes[1].forEach((n, j) => { n.scale(pop(t, tSide - 0.3 + j * 0.28, 0.5)); n.glow(0.3 + 0.7 * pulseAt(t, tSame + j * 0.12, 0.5)); });
      net.cables.forEach((x, i) => { x.c.show(ramp(t, tSame - 1, tSame)); x.c.glow(0.35); x.c.pulse(0, ((t * 0.5 + i * 0.07) % 1), ramp(t, tSame, tSame + 0.4) * 0.8); });
      lb.show(pop(t, tSide + 1.4, 0.5));
    },
  };
};

export const layers: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.lab); const A = anch(ctx, a);
  const net = mkLayered([3, 5, 5, 3], 4.2, 1.5, 0.34, PAL.purple, 29); S.g.add(net.g);
  const tStack = A.w("stack layers"), tNet = A.w("that is a network");
  return {
    group: S.g,
    cam: [cam(0, [-14, 1.5, 8], [-3, 0, 0], 30, 0), cam(2.8, [-2, 2.2, 16.5], [0, 0, 0], 30, 1), cam(5.8, [9, 3.0, 15], [1, 0, 0], 32, 0)],
    update: (t, abs) => {
      S.tick(abs);
      for (let i = 0; i < 4; i++) { const k = pop(t, tStack - 0.2 + i * 0.5, 0.7); net.layerShow(i, k); net.nodes[i].forEach((n) => { n.group.position.x = (i - 1.5) * 4.2 + (1 - k) * -6; }); }
      net.cables.forEach((x) => x.c.show(ramp(t, tStack + 1.8, tStack + 2.4)));
      const p = clamp((t - (tStack + 2)) * 0.9, 0, 3) , go = t > tStack + 2;
      if (go) net.sweep(((t - tStack - 2) * 0.7) % 3.8, 1); else net.all((n) => n.glow(0.25));
      void tNet;
    },
  };
};
