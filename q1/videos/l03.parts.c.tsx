import * as THREE from "three";
import { clamp, easeOutBack, easeOutCubic, inv, mulberry32, smooth } from "../../components/core/math";
import { col, glowSprite } from "../kit/stage";
import { Label, NodeP, PAL, V, arc, cam, mkArrow, mkBall, mkCable, mkDial, mkLandscape, mkLayered, mkNode, mkPixelDigit, mkSurface, mnistWallTexture, P3, heightColor, pulseAt, ramp, stageOf } from "../kit/props/film-l03-kit";
import { F0, F1, F2, G0, LR, TARGET, W0, W1, W2, X, descend, fmt, fwd } from "../kit/props/film-l03-math";
import { B, ENV, anch, mkRig } from "./l03.parts.common";
import { axes, hingeCurve, pop } from "./l03.parts.a";

const dAng = (w: number) => w * 1.15;
const OR = PAL.orange;
const blameRig = (S: ReturnType<typeof stageOf>) => { const R = mkRig(OR); S.g.add(R.g); R.c1.tint(OR); R.c2.tint(OR); R.nodes.forEach((n) => n.tint(OR)); R.d1.scale(1); R.d2.scale(1); return R; };
const baseRig = (R: ReturnType<typeof mkRig>, show = true) => { R.nodes.forEach((n, i) => { n.scale(1); R.names[i].show(show ? 0.5 : 0); R.vals[i].show(0); }); R.wl.forEach((l) => l.show(0)); R.c1.show(1); R.c2.show(1); };

/* ---------------------------------------------------------------- chapter 6: blame backwards */
export const blameFlow: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.blame); const A = anch(ctx, a); const R = blameRig(S);
  const tBP = A.w("backpropagation"), tBl = A.w("blame"); baseRig(R);
  R.d1.angle(dAng(W0[0])); R.d2.angle(dAng(W0[1])); R.d1.glow(0.3); R.d2.glow(0.3);
  const lb = new Label("blame", { h: 1.2, aspect: 3, color: "#fff0e8", glow: 36 }); S.g.add(lb.sprite);
  return {
    group: S.g,
    cam: [cam(0, [7.5, 1.8, 8], [4, 0.4, 0], 30, 0), cam(3.6, [1.5, 1.6, 11], [0, 0.4, 0], 30, 1), cam(6.8, [-6.5, 1.8, 9.5], [-3, 0.4, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); const f = clamp((t - (tBP + 0.2)) * 0.34, 0, 2.2); const ph = f % 2; void ph;
      const u2 = clamp(f, 0, 1), u1 = clamp(f - 1, 0, 1);
      for (let i = 0; i < 3; i++) { R.c2.pulse(i, 1 - (u2 - i * 0.1), f > 0 && f < 1.2 ? 1 - i * 0.25 : 0, 1.4); R.c1.pulse(i, 1 - (u1 - i * 0.1), f > 1 && f < 2.2 ? 1 - i * 0.25 : 0, 1.4); }
      R.nodes.forEach((n, i) => n.glow(0.2 + 0.9 * pulseAt(f, 2 - i, 0.35)));
      R.c2.glow(0.3 + 0.8 * pulseAt(f, 0.5, 0.5)); R.c1.glow(0.3 + 0.8 * pulseAt(f, 1.5, 0.5));
      lb.at(5 - 10 * clamp(f / 2, 0, 1), 1.9 + Math.sin(t * 3) * 0.08, 0.5).show(pop(t, tBl - 0.1, 0.5) * (1 - ramp(f, 1.9, 2.2)));
    },
  };
};

export const outputSlope: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.blame); const A = anch(ctx, a);
  const nd = mkNode(1.1, OR); nd.place(-4, 0.6, 0); nd.tint(OR); S.g.add(nd.group);
  const lbl = new Label("output", { h: 0.55, aspect: 3, color: PAL.lav, weight: 700, glow: 0 }).at(-4, -0.9, 0), lv = new Label(fmt(F0.o), { h: 1.4, aspect: 1.5, color: PAL.cream, glow: 28 }).at(-4, 0.6, 1.2); S.g.add(lbl.sprite, lv.sprite);
  const gr = new THREE.Group(); gr.position.set(2.6, -1.2, 0); S.g.add(gr);
  const px = (o: number) => (o - 2) * 1.5, py = (o: number) => 0.34 * (o - TARGET) ** 2;
  const pts = Array.from({ length: 36 }, (_, i) => { const o = -0.3 + (5.6 * i) / 35; return V(px(o), py(o), 0); });
  gr.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.06, 8, false), new THREE.MeshStandardMaterial({ color: "#2a1210", emissive: col(OR), emissiveIntensity: 1.3, metalness: 0.4, roughness: 0.3 })));
  const slope = 2 * (F0.o - TARGET), ang = Math.atan2(0.34 * slope, 1.5);
  const ball = mkBall(0.2, PAL.cream); ball.group.position.set(px(F0.o), py(F0.o) + 0.2, 0.1); gr.add(ball.group);
  const tan = mkArrow(OR, 0.045); gr.add(tan.group);
  const dx = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: col(PAL.green).multiplyScalar(1.6) })), dy = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1, 0.04), new THREE.MeshBasicMaterial({ color: col(PAL.green).multiplyScalar(1.6) })); gr.add(dx, dy);
  const sl = new Label(`slope = 2 \u00d7 error`, { h: 0.75, aspect: 5, color: OR, glow: 14 }).at(1.6, 3.4, 0), ax = new Label("loss", { h: 0.6, aspect: 3, color: PAL.soft, weight: 700, glow: 0 }).at(-0.6, 3.0, 0); S.g.add(sl.sprite, ax.sprite);
  const tStart = A.w("start at"), tRise = A.w("rises by"), tTwo = A.w("two times");
  return {
    group: S.g,
    cam: [cam(0, [-1.5, 2.5, 13], [-0.5, 0.8, 0], 30, 0), cam(3.4, [0.6, 2.2, 11.4], [0.4, 0.8, 0], 30, 1), cam(6.6, [2.2, 1.6, 10.4], [0.8, 0.8, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); nd.glow(0.5 + 0.4 * Math.sin(t * 3)); lv.show(pop(t, 0.2, 0.5)); lbl.show(0.7); gr.scale.setScalar(Math.max(0.001, pop(t, tStart, 0.7))); gr.visible = t > tStart - 0.05;
      const o = V(px(F0.o), py(F0.o) + 0.2, 0.1); const d = V(1, 0.34 * slope / 1.5, 0).normalize(); tan.set(o.clone().addScaledVector(d, -1.2), d, 2.4 * ramp(t, tRise - 0.6, tRise));
      const k = ramp(t, tRise, tRise + 0.8); dx.scale.x = Math.max(0.001, k); dx.position.set(o.x + 0.35 * k, o.y, 0.1); dy.scale.y = Math.max(0.001, k * Math.abs(0.34 * slope / 1.5) * 0.7); dy.position.set(o.x + 0.7 * k, o.y + 0.34 * slope / 1.5 * 0.7 * k / 2, 0.1);
      dx.visible = dy.visible = k > 0.01; sl.show(pop(t, tTwo, 0.5)); ax.show(ramp(t, tStart, tStart + 0.5)); void ang;
    },
  };
};

export const slopeLabel: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.blame); const A = anch(ctx, a);
  const nd = mkNode(1.35, OR); nd.place(-2.8, 0, 0); S.g.add(nd.group);
  const err = F0.err, dO = G0.dO;
  const e1 = new Label(`${fmt(F0.o)} \u2212 ${fmt(TARGET)} = ${fmt(err)}`, { h: 1.0, aspect: 4.2, color: PAL.cream, glow: 18 }).at(2.2, 1.5, 0.3), e2 = new Label(`2 \u00d7 (${fmt(err)}) = ${fmt(dO)}`, { h: 1.0, aspect: 4.6, color: OR, glow: 22 }).at(2.2, 0.1, 0.3);
  const big = new Label(fmt(dO), { h: 2.8, aspect: 1.5, color: "#fff0e8", glow: 44 }).at(-2.8, 0.2, 1.6); const low = new Label("too low", { h: 0.8, aspect: 3, color: PAL.soft, glow: 10 }).at(-2.8, -1.9, 0.3);
  const up = mkArrow(PAL.green, 0.07); S.g.add(e1.sprite, e2.sprite, big.sprite, low.sprite, up.group);
  const tMinus = A.w("one minus three"), tSlope = A.w("so that slope"), tLow = A.w("too low"), tRaise = A.w("raise it");
  return {
    group: S.g,
    cam: [cam(0, [-3.5, 2.4, 13], [0.2, 0.5, 0], 30, 0), cam(4.8, [0.6, 1.6, 11.8], [0.4, 0.4, 0], 30, 1), cam(7.6, [-1.8, 1.2, 9.8], [-1.6, 0.3, 0], 30, 0), cam(10, [-2.2, 1.0, 9.2], [-2.4, 0.3, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); nd.glow(0.5 + 0.2 * Math.sin(t * 3) + 0.8 * pulseAt(t, tSlope + 0.7, 0.4)); e1.show(pop(t, tMinus, 0.5)); e2.show(pop(t, tSlope, 0.5));
      big.show(pop(t, tSlope + 0.8, 0.7) * 0 + pop(t, tLow - 0.3, 0.7)); low.show(pop(t, tLow, 0.5)); const k = pop(t, tRaise - 0.3, 0.6); up.set(V(-0.8, -0.8, 0.8), V(0, 1, 0), 2.2 * k);
    },
  };
};

export const weight2: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.blame); const A = anch(ctx, a); const R = blameRig(S); baseRig(R); R.d1.angle(dAng(W0[0])); R.d2.angle(dAng(W0[1])); R.d1.glow(0.3);
  const tPush = A.w("push the blame"), tHid = A.w("hidden value"), tEq = A.w("negative four times one");
  const lo = new Label(fmt(G0.dO), { h: 1.3, aspect: 1.8, color: "#fff0e8", glow: 28 }).at(5, 1.3, 0.5), lh = new Label(fmt(F0.h), { h: 1.3, aspect: 1.8, color: PAL.lav, glow: 24 }).at(0, 1.3, 0.5);
  const lw = new Label(`${fmt(G0.dO)} \u00d7 ${fmt(F0.h)} = ${fmt(G0.g2)}`, { h: 1.0, aspect: 5.5, color: OR, glow: 22 }).at(2.5, 3.4, 0.5); S.g.add(lo.sprite, lh.sprite, lw.sprite);
  return {
    group: S.g,
    cam: [cam(0, [6.8, 1.4, 7.5], [4.6, 0.6, 0], 30, 0), cam(3.4, [3.6, 2.0, 8.6], [2.6, 1.4, 0], 30, 1), cam(7.6, [2.4, 2.4, 7.4], [2.5, 1.6, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); lo.show(pop(t, 0, 0.5)); const u = inv(tPush, tPush + 1.8, t); for (let i = 0; i < 3; i++) R.c2.pulse(i, 1 - (u - i * 0.1), u > 0 && u < 1.2 ? 1 - i * 0.25 : 0, 1.4);
      R.c2.glow(0.3 + 0.8 * pulseAt(t, tPush + 0.9, 0.7)); R.nodes[2].glow(0.8); R.nodes[1].glow(0.3 + 0.6 * ramp(t, tHid, tHid + 0.5)); R.d2.glow(0.3 + 0.9 * ramp(t, tPush + 1.8, tPush + 2.3));
      lh.show(pop(t, tHid, 0.5)); lw.show(pop(t, tEq - 0.2, 0.6));
    },
  };
};

export const chain: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.blame); const A = anch(ctx, a); const R = blameRig(S); baseRig(R); R.d1.angle(dAng(W0[0])); R.d2.angle(dAng(W0[1])); R.d1.glow(0.3);
  const tBack = A.w("further back"), tCh = A.w("chain rule"), tStep = A.w("step by step");
  const labs = [fmt(G0.dO), `\u00d7 ${fmt(1)}`, `\u00d7 ${fmt(G0.dz / G0.dh)}`, `\u00d7 ${fmt(X)}`]; const xs = [5, 2.5, 0, -5];
  const L = labs.map((s, i) => new Label(s, { h: 1.1, aspect: 2.2, color: i ? PAL.lav : "#fff0e8", glow: 22 }).at(xs[i], 2.8 + (i === 1 ? 0.4 : 0), 0.5)); L.forEach((l) => S.g.add(l.sprite));
  const links = xs.map((x) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.05, 10, 48), new THREE.MeshBasicMaterial({ color: col(OR).multiplyScalar(1.7), transparent: true })); m.position.set(x, 0, 0); m.rotation.y = Math.PI / 2; S.g.add(m); return m; });
  return {
    group: S.g,
    cam: [cam(0, [-2.5, 1.0, 9], [-2.5, 0.4, 0], 30, 0), cam(tCh, [-1.0, 2.2, 14.5], [0, 0.8, 0], 30, 1), cam(8.4, [3.6, 2.4, 13.4], [0.5, 0.9, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); const tt = tCh + 0.1;
      links.forEach((m, i) => { const k = ramp(t, tt + i * 0.9, tt + i * 0.9 + 0.5); m.scale.setScalar(0.4 + 0.6 * k); (m.material as THREE.MeshBasicMaterial).opacity = k * (0.55 + 0.45 * Math.sin(t * 4 + i)); m.visible = k > 0.01; L[i].show(pop(t, tt + i * 0.9, 0.5)); R.nodes[2 - Math.min(2, i)].glow(0.3 + 0.6 * k); });
      const f = ((t - tt) * 0.55) % 2; for (let i = 0; i < 2; i++) { R.c2.pulse(i, 1 - ((f * 1) - i * 0.1), f < 1.1 && t > tt ? 1 : 0, 1.3); R.c1.pulse(i, 1 - ((f - 1) - i * 0.1), f > 1 && t > tt ? 1 : 0, 1.3); }
      void tBack; void tStep;
    },
  };
};

export const minus8: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.blame); const A = anch(ctx, a); const R = blameRig(S); baseRig(R, false); R.d1.angle(dAng(W0[0])); R.d2.angle(dAng(W0[1])); R.d1.glow(0.6);
  const s0 = ctx.T.sentence(37).s - a, tLast = A.w("times the last weight"), tHinge = A.w("hinge slope"), tIn = A.w("input of two"), tG = A.w("gives negative eight");
  const f = [fmt(G0.dO), `\u00d7 ${fmt(1)}`, `\u00d7 ${fmt(1)}`, `\u00d7 ${fmt(X)}`]; const tf = [s0 + 0.05, tLast, tHinge, tIn];
  const L = f.map((s, i) => new Label(s, { h: 1.1, aspect: 2.2, color: i ? PAL.lav : "#fff0e8", glow: 22 })); L.forEach((l) => S.g.add(l.sprite));
  const res = new Label(fmt(G0.g1), { h: 3.0, aspect: 1.6, color: "#fff0e8", glow: 46 }).at(-2.5, 2.4, 1.0); const rl = new Label("slope of w\u2081", { h: 0.7, aspect: 4, color: OR, glow: 10 }).at(-2.5, 0.2, 1); S.g.add(res.sprite, rl.sprite);
  return {
    group: S.g,
    cam: [cam(0, [-2.5, 2.8, 11], [-2.5, 1.6, 0], 30, 0), cam(3.6, [-2.5, 2.2, 9.4], [-2.5, 1.8, 0], 30, 1), cam(6.9, [-2.5, 2.0, 7.8], [-2.5, 2.0, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); const m = ramp(t, tG - 0.5, tG + 0.3);
      L.forEach((l, i) => { const x = -2.5 + (i - 1.5) * 2.6 * (1 - m); l.at(x, 2.4 + 0.2 * Math.sin(t * 2 + i) * (1 - m), 0.8).show(pop(t, tf[i], 0.5) * (1 - m), 1); });
      res.show(pop(t, tG, 0.6)); rl.show(pop(t, tG + 0.6, 0.5)); R.d1.glow(0.5 + 0.8 * m); R.nodes[0].glow(0.3 + 0.7 * m);
    },
  };
};

export const dialsTurn: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.blame); const A = anch(ctx, a);
  const d1 = mkDial(1.5, OR), d2 = mkDial(1.5, OR); d1.group.position.set(-2.6, 0.2, 0); d2.group.position.set(2.6, 0.2, 0); S.g.add(d1.group, d2.group);
  const a1 = mkArrow(OR, 0.06), a2 = mkArrow(OR, 0.06); S.g.add(a1.group, a2.group);
  const s1 = new Label(`slope ${fmt(G0.g1)}`, { h: 0.85, aspect: 4, color: OR, glow: 14 }).at(-2.6, 2.7, 0.3), s2 = new Label(`slope ${fmt(G0.g2)}`, { h: 0.85, aspect: 4, color: OR, glow: 14 }).at(2.6, 2.7, 0.3); S.g.add(s1.sprite, s2.sprite);
  const tNeg = A.w("negative means"), tMove = A.w("so we move"), tFive = A.w("five hundredths", 1);
  return {
    group: S.g,
    cam: [...arc([0, 0.2, 0], 12, 0.8, -0.35, 0.4, 0, 8, 30, [0, 0.2, 0], 4)],
    update: (t, abs) => {
      S.tick(abs); const k = ramp(t, tNeg, tNeg + 0.7); a1.set(V(-4.5, 0.4, 0.5), V(0, -1, 0), 1.8 * k); a2.set(V(4.5, 0.4, 0.5), V(0, -1, 0), 1.2 * k);
      const turn = easeOutCubic(inv(tMove, tMove + 3.2, t)); d1.angle(dAng(W0[0]) + (dAng(W1[0]) - dAng(W0[0])) * turn); d2.angle(dAng(W0[1]) + (dAng(W1[1]) - dAng(W0[1])) * turn);
      d1.glow(0.3 + 0.8 * pulseAt(t, tMove + 1.4, 1.2)); d2.glow(0.3 + 0.8 * pulseAt(t, tMove + 1.4, 1.2)); s1.show(pop(t, tNeg + 0.3, 0.5)); s2.show(pop(t, tNeg + 0.6, 0.5)); void tFive;
    },
  };
};

export const dialsNew: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.paper); const A = anch(ctx, a);
  const d1 = mkDial(1.5, PAL.purple), d2 = mkDial(1.5, PAL.purple); d1.group.position.set(-2.8, 0.4, 0); d2.group.position.set(2.8, 0.4, 0); S.g.add(d1.group, d2.group);
  const l1 = new Label(`${fmt(W0[0])} \u2192 ${fmt(W1[0])}`, { h: 1.2, aspect: 3.2, color: PAL.cream, glow: 22 }).at(-2.8, 3.0, 0.3), l2 = new Label(`${fmt(W0[1])} \u2192 ${fmt(W1[1])}`, { h: 1.2, aspect: 3.2, color: PAL.cream, glow: 22 }).at(2.8, 3.0, 0.3);
  const n1 = new Label("w\u2081", { h: 0.8, aspect: 2, color: PAL.lav, glow: 8 }).at(-2.8, 1.95, 0.3), n2 = new Label("w\u2082", { h: 0.8, aspect: 2, color: PAL.lav, glow: 8 }).at(2.8, 1.95, 0.3); S.g.add(l1.sprite, l2.sprite, n1.sprite, n2.sprite);
  const t1 = A.w("nine tenths"), t2 = A.w("one point two");
  return {
    group: S.g,
    cam: [cam(0, [-1.5, 1.2, 13], [0, 0.2, 0], 30, 0), cam(3.2, [1.0, 0.8, 11.4], [0, 0.2, 0], 30, 1), cam(6.2, [2.4, 0.6, 10.8], [0, 0.2, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); const k1 = easeOutBack(inv(t1 - 0.3, t1 + 0.5, t), 2.4), k2 = easeOutBack(inv(t2 - 0.3, t2 + 0.5, t), 2.4);
      d1.angle(dAng(W0[0]) + (dAng(W1[0]) - dAng(W0[0])) * k1); d2.angle(dAng(W0[1]) + (dAng(W1[1]) - dAng(W0[1])) * k2); d1.glow(0.4 + 0.9 * pulseAt(t, t1 + 0.4, 0.3)); d2.glow(0.4 + 0.9 * pulseAt(t, t2 + 0.4, 0.3));
      l1.show(pop(t, 0.3, 0.5)); l2.show(pop(t, 0.5, 0.5)); n1.show(ramp(t, 0, 0.4)); n2.show(ramp(t, 0, 0.4));
    },
  };
};

export const forwardAgain: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.paper); const A = anch(ctx, a); const R = mkRig(); S.g.add(R.g); baseRig(R); R.d1.scale(1); R.d2.scale(1); R.d1.angle(dAng(W1[0])); R.d2.angle(dAng(W1[1])); R.d1.glow(0.5); R.d2.glow(0.5);
  const tRun = A.w("run the network"), tH = A.w("one point eight"), tO = A.w("two point one six");
  const li = new Label(fmt(X), { h: 1.7, aspect: 1.5, color: PAL.cream, glow: 30 }).at(-5, 1.35, 0.5), lh = new Label(fmt(F1.h), { h: 2.0, aspect: 1.5, color: PAL.cream, glow: 34 }).at(0, 1.4, 0.5), lo = new Label(fmt(F1.o), { h: 2.2, aspect: 1.6, color: PAL.cream, glow: 36 }).at(5, 1.5, 0.5);
  const eh = new Label(`${fmt(X)} \u00d7 ${fmt(W1[0])} = ${fmt(F1.h)}`, { h: 0.8, aspect: 5.5, color: PAL.lav, glow: 12 }).at(-2.5, -1.5, 0.4), eo = new Label(`${fmt(F1.h)} \u00d7 ${fmt(W1[1])} = ${fmt(F1.o)}`, { h: 0.8, aspect: 5.5, color: PAL.lav, glow: 12 }).at(2.5, -1.5, 0.4);
  S.g.add(li.sprite, lh.sprite, lo.sprite, eh.sprite, eo.sprite);
  return {
    group: S.g,
    cam: [cam(0, [-6, 1.8, 10], [-3, 0.6, 0], 30, 0), cam(3.8, [-1.2, 1.6, 11.5], [0.2, 0.6, 0], 30, 1), cam(8, [4.4, 1.8, 10.2], [3, 0.6, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); li.show(pop(t, tRun, 0.5)); R.nodes[0].glow(0.8);
      const u1 = inv(tRun + 0.2, tH, t), u2 = inv(tH + 0.4, tO, t); for (let i = 0; i < 2; i++) { R.c1.pulse(i, u1 * 1.1 - i * 0.12, u1 > 0 && u1 < 1 ? 1 : 0, 1.3); R.c2.pulse(i, u2 * 1.1 - i * 0.12, u2 > 0 && u2 < 1 ? 1 : 0, 1.3); }
      R.nodes[1].glow(0.25 + 0.9 * ramp(t, tH - 0.1, tH + 0.3)); R.nodes[2].glow(0.25 + 0.9 * ramp(t, tO - 0.1, tO + 0.3)); lh.show(pop(t, tH, 0.5)); lo.show(pop(t, tO, 0.5)); eh.show(pop(t, tH - 0.6, 0.5)); eo.show(pop(t, tO - 0.6, 0.5));
    },
  };
};

export const lossShrinks: B = (ctx, a) => {
  const S = stageOf(ctx, { ...ENV.land, fog: ["#0b0820", 10, 32] }); const A = anch(ctx, a); const L = mkLandscape(80); S.g.add(L.group);
  const ball = mkBall(0.3); S.g.add(ball.group);
  const sq = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 1), new THREE.MeshStandardMaterial({ color: "#2a1210", emissive: col(OR), emissiveIntensity: 1.2, transparent: true, opacity: 0.85, metalness: 0.3, roughness: 0.4 })); S.g.add(sq);
  const ghost = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 0.06, 1)), new THREE.LineBasicMaterial({ color: col(OR).multiplyScalar(1.4), transparent: true, opacity: 0.5 })); S.g.add(ghost);
  const lv = new Label(fmt(F1.loss), { h: 1.4, aspect: 2.4, color: "#fff0e8", glow: 28 }), lo = new Label(`was ${fmt(F0.loss)}`, { h: 0.8, aspect: 3, color: PAL.soft, glow: 10 }), le = new Label(`error ${fmt(Math.abs(F1.err), 2)}`, { h: 0.8, aspect: 3.5, color: PAL.cream, glow: 10 }); S.g.add(lv.sprite, lo.sprite, le.sprite);
  const tErr = A.w("the error is now"), tLoss = A.w("the loss is about"), tWas = A.w("it was four");
  const p0 = P3(W0[0], W0[1], 1, 0.24), p1 = P3(W1[0], W1[1], 1, 0.24); const e0 = Math.abs(F0.err), e1 = Math.abs(F1.err);
  return {
    group: S.g,
    cam: [cam(0, [-7.4, 5.4, 8], [p0.x + 0.6, p0.y + 0.5, p0.z], 30, 0), cam(4.0, [-6.2, 4.4, 6.2], [p0.x + 1.2, p0.y + 0.3, p0.z + 0.2], 30, 1), cam(7.2, [-5.4, 3.8, 6], [p1.x + 0.4, p1.y + 0.5, p1.z], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); const k = smooth(inv(0.2, tErr + 1.5, t)); const p = p0.clone().lerp(p1, k); ball.group.position.copy(p);
      const side = (e0 + (e1 - e0) * k) * 0.9; sq.scale.set(side, 1, side); sq.position.set(p.x, p.y + 1.6, p.z); ghost.scale.set(e0 * 0.9, 1, e0 * 0.9); ghost.position.set(p.x, p.y + 1.6, p.z); ghost.visible = k > 0.1 && k < 0.9 || t > tErr;
      lv.at(p.x, p.y + 3.4, p.z).set(fmt(Math.round((e0 + (e1 - e0) * k) ** 2 * 10000) / 10000)).show(pop(t, 0.3, 0.5)); lo.at(p.x - 2.4, p.y + 2.3, p.z).show(pop(t, tWas - 0.2, 0.5)); le.at(p.x - 2.4, p.y + 1.4, p.z).show(pop(t, tErr + 0.6, 0.5)); void tLoss;
    },
  };
};

export const secondStep: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.loss); const A = anch(ctx, a); const g = new THREE.Group(); S.g.add(g);
  const line = new THREE.Mesh(new THREE.BoxGeometry(0.05, 4.6, 0.05), new THREE.MeshBasicMaterial({ color: col(PAL.lav), transparent: true, opacity: 0.6 })); line.position.y = 2.2; g.add(line);
  for (let i = 0; i <= 4; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.04), line.material); t.position.y = i; g.add(t); const l = new Label(String(i), { h: 0.5, aspect: 1.5, color: PAL.cream, weight: 600, glow: 0 }).at(-0.7, i, 0); g.add(l.sprite); }
  const got = mkNode(0.3, PAL.purple), want = mkNode(0.3, OR); want.place(0, TARGET, 0.1); g.add(got.group, want.group);
  const trail = Array.from({ length: 3 }, () => { const n = mkNode(0.16, PAL.lav); g.add(n.group); return n; });
  const lg = new Label("", { h: 1.2, aspect: 2, color: PAL.cream, glow: 26 }), lw = new Label("target 3", { h: 0.8, aspect: 3.5, color: OR, glow: 12 }).at(2.3, TARGET + 0.25, 0.1); g.add(lg.sprite, lw.sprite);
  const sm = [F0.o, F1.o, F2.o]; const tOnce = A.w("once more"), tNear = A.w("two point nine eight"), tAlm = A.w("almost exactly");
  const gapL = new Label("", { h: 0.7, aspect: 4, color: PAL.soft, glow: 10 }); g.add(gapL.sprite);
  return {
    group: S.g,
    cam: [cam(0, [-4, 1.6, 9.5], [0.8, 2.0, 0], 30, 0), cam(4.5, [-0.6, 2.6, 9.6], [0.9, 2.3, 0], 30, 1), cam(7.4, [1.2, 3.0, 7.4], [0.9, 2.8, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); want.glow(0.9); want.scale(1); const k = smooth(inv(tOnce, tNear + 0.4, t)); const v = sm[1] + (sm[2] - sm[1]) * k; got.place(0, v, 0.1); got.glow(0.9); got.scale(1);
      trail.forEach((n, i) => { n.place(0, sm[i], 0.1); n.scale(i < 2 ? 0.8 : 0); n.glow(0.3); }); trail[0].scale(1); trail[1].scale(1); trail[2].scale(0);
      lg.at(2.3, v + (v > 2.7 ? -0.6 : 0), 0.1).set(fmt(v, 2)).show(1); gapL.at(2.5, (v + TARGET) / 2 + 0.75, 0.1).set(`gap ${fmt(TARGET - v, 2)}`).show(ramp(t, tAlm - 0.2, tAlm + 0.4)); lw.show(1);
    },
  };
};

export const loopRing: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.scale); const A = anch(ctx, a);
  const names = ["forward pass", "measure the loss", "blame backwards", "nudge weights"], cols = [PAL.purple, OR, PAL.soft, PAL.green];
  const tt = [A.w("forward pass"), A.w("measure the loss"), A.w("pass blame backwards"), A.w("nudge every weight")], tAgain = A.w("then do it again");
  const arcs = names.map((nm, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.2, 16, 40, Math.PI / 2 - 0.22), new THREE.MeshStandardMaterial({ color: "#1b1740", emissive: col(cols[i]), emissiveIntensity: 0.3, metalness: 0.4, roughness: 0.3 })); m.rotation.z = Math.PI / 2 - i * Math.PI / 2 - Math.PI / 2 + 0.11; S.g.add(m); const ang = Math.PI / 4 - i * Math.PI / 2; const l = new Label(nm, { h: 0.8, aspect: 4.2, color: cols[i], glow: 14 }).at(Math.cos(ang) * 5.3, Math.sin(ang) * 4.0, 0.2); S.g.add(l.sprite); return { m, l, ang }; });
  const orb = mkBall(0.3, PAL.cream); S.g.add(orb.group); const ctr = new Label("repeat", { h: 1.0, aspect: 3, color: PAL.cream, glow: 20 }).at(0, 0, 0); S.g.add(ctr.sprite);
  return {
    group: S.g,
    cam: [cam(0, [0, 0.6, 19], [0, 0, 0], 30, 0), cam(4.6, [-2.2, 1.6, 17.5], [0, 0, 0], 30, 1), cam(9.2, [1.6, -0.4, 18.4], [0, 0, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); let cur = -1; tt.forEach((x, i) => { if (t >= x - 0.2) cur = i; });
      arcs.forEach((r, i) => { const on = ramp(t, tt[i] - 0.2, tt[i] + 0.3); (r.m.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.3 + 1.6 * on * (cur === i || t > tAgain ? 1 : 0.5); r.l.show(0.35 + 0.65 * on, 1 + 0.12 * (cur === i ? 1 : 0)); });
      const ang = Math.PI / 4 - (cur < 0 ? 0 : cur) * Math.PI / 2 - (t > tAgain ? ((t - tAgain) * 1.1) : 0) + 0; orb.group.position.set(Math.cos(ang) * 3.2, Math.sin(ang) * 3.2, 0.1); ctr.show(ramp(t, tAgain - 0.4, tAgain + 0.2));
    },
  };
};

/* ---------------------------------------------------------------- chapter 7: toy to the real thing */
export const names: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.blame); const A = anch(ctx, a);
  const cb = mkCable(V(7, -2.2, 0), V(-7, -2.2, 0), 0.07, OR, 3); S.g.add(cb.group); cb.glow(0.6);
  const nm = ["Rumelhart", "Hinton", "Williams"].map((s, i) => new Label(s, { h: 1.1, aspect: 4, color: PAL.cream, glow: 20 }).at(-4.8 + i * 4.8, 0.9, 0)); nm.forEach((l) => S.g.add(l.sprite));
  const yr = new Label("1986", { h: 2.2, aspect: 2.4, color: OR, glow: 40 }).at(0, 3.4, 0); S.g.add(yr.sprite);
  const tY = A.w("1986"), tn = [A.w("rumelhart"), A.w("hinton"), A.w("williams")], tStill = A.w("still how");
  return {
    group: S.g,
    cam: [cam(0, [-6, 1.8, 16], [0, 0.8, 0], 30, 0), cam(3.4, [0, 1.8, 15.4], [0, 0.8, 0], 30, 1), cam(6.6, [5, 2.0, 15], [0, 0.8, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); yr.show(pop(t, tY - 0.2, 0.7)); nm.forEach((l, i) => { l.show(pop(t, tn[i] - 0.1, 0.5)); l.sprite.position.y = 0.9 + Math.sin(t * 1.4 + i) * 0.08; });
      for (let i = 0; i < 3; i++) cb.pulse(i, ((t * 0.3 + i / 3) % 1), 0.9, 1.2); void tStill;
    },
  };
};

export const lattice: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.scale); const A = anch(ctx, a);
  const R = mkRig(OR); S.g.add(R.g); baseRig(R, false); R.d1.scale(0); R.d2.scale(0);
  const Lr = 7, G = 7, N = Lr * G * G; const rnd = mulberry32(61);
  const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffffff" }), N); const lat = new THREE.Group(); lat.add(inst);
  const pos: THREE.Vector3[] = []; for (let l = 0; l < Lr; l++) for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) pos.push(V((l - 3) * 3.0, (i - 3) * 0.95, (j - 3) * 0.95));
  const seg: number[] = []; for (let l = 0; l < Lr - 1; l++) for (let i = 0; i < G * G; i++) for (let k = 0; k < 2; k++) { const p = pos[l * G * G + i], q = pos[(l + 1) * G * G + Math.floor(rnd() * G * G)]; seg.push(p.x, p.y, p.z, q.x, q.y, q.z); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(seg, 3)); const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: col(PAL.lav), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false })); lat.add(lines);
  S.g.add(lat); const d = new THREE.Object3D(); const c = new THREE.Color();
  const tMil = A.w("millions"), tEach = A.w("nudged by its own");
  const lb = new Label("millions \u2192 billions of weights", { h: 0.9, aspect: 7, color: PAL.cream, glow: 14 }); S.g.add(lb.sprite); const lb2 = new Label("same move: each weight nudged by its own slope", { h: 0.7, aspect: 9, color: OR, glow: 10 }); S.g.add(lb2.sprite);
  return {
    group: S.g,
    cam: [cam(0, [1.5, 1.2, 9.5], [0, 0, 0], 30, 0), cam(3.2, [6, 4, 22], [0, 0, 0], 32, 1), cam(6.6, [-8, 6, 30], [0, 0, 0], 34, 1), cam(8.2, [-12, 7, 34], [0, 0, 0], 34, 0)],
    update: (t, abs) => {
      S.tick(abs); const grow = ramp(t, tMil - 0.4, tMil + 2.4); lat.scale.setScalar(0.04 + 0.96 * easeOutCubic(grow)); lat.visible = grow > 0.002; lat.rotation.y = t * 0.04;
      for (let i = 0; i < N; i++) { const l = Math.floor(i / (G * G)); const p = (t * 0.9 - l * 0.55) ; const k = 0.25 + 0.75 * Math.max(0, Math.sin(p)) ** 3; d.position.copy(pos[i]); d.scale.setScalar(0.6 + 0.8 * k); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); c.set(l % 2 ? PAL.lav : PAL.purple).lerp(c.clone().set(OR), pulseAt((t * 0.9 - l * 0.55) % 6.28, 3.4, 0.8) * 0.8).multiplyScalar(0.4 + 1.4 * k); inst.setColorAt(i, c); }
      inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      R.g.scale.setScalar(1 - ramp(t, tMil - 0.2, tMil + 1.4)); R.g.visible = R.g.scale.x > 0.01; R.nodes.forEach((n) => n.glow(0.5)); R.c1.glow(0.4); R.c2.glow(0.4);
      lb.at(0, 9.5, 0).show(pop(t, tMil + 0.6, 0.6) * (1 - ramp(t, tEach - 0.4, tEach + 0.2))); lb2.at(0, -8.5, 0).show(pop(t, tEach, 0.6));
    },
  };
};

const paint = (draw: (g: CanvasRenderingContext2D, W: number) => void) => { const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d")!; g.fillStyle = "#0c0a20"; g.fillRect(0, 0, 512, 512); draw(g, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export const examples: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.scale); const A = anch(ctx, a);
  const rnd = mulberry32(8);
  const tex = [
    paint((g, W) => { g.strokeStyle = PAL.lav; g.lineWidth = 7; g.lineCap = "round"; for (let i = 0; i < 18; i++) { const x = rnd() * W, y = rnd() * W, an = Math.floor(rnd() * 4) * (Math.PI / 4), l = 40 + rnd() * 50; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); } }),
    paint((g, W) => { g.strokeStyle = PAL.purple; g.lineWidth = 9; for (let i = 0; i < 7; i++) { const x = 70 + rnd() * 370, y = 70 + rnd() * 370; g.beginPath(); if (i % 2) g.arc(x, y, 30 + rnd() * 40, rnd() * 3, rnd() * 3 + 3); else g.rect(x - 40, y - 30, 70 + rnd() * 40, 60); g.stroke(); } void W; }),
    paint((g, W) => { g.fillStyle = PAL.cream; g.font = `800 ${W * 0.8}px Helvetica, Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = OR; g.shadowBlur = 24; g.fillText("3", W / 2, W * 0.54); }),
  ];
  const names = ["edges", "shapes", "digit"]; const frames = tex.map((t, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(-2 + i * 6, 0.4, 0); S.g.add(m); const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: col(PAL.lav).multiplyScalar(1.6) })); e.position.copy(m.position); S.g.add(e); const l = new Label(names[i], { h: 0.6, aspect: 3, color: PAL.lav, weight: 700, glow: 0 }).at(-2 + i * 6, 2.4, 0); S.g.add(l.sprite); return { m, l }; });
  const cards = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.05), new THREE.MeshBasicMaterial({ color: col(PAL.cream).multiplyScalar(1.2) }), 26); S.g.add(cards); const d = new THREE.Object3D(); const cy = Array.from({ length: 26 }, () => rnd());
  const lm = new Label("more data", { h: 0.8, aspect: 4, color: PAL.cream, glow: 12 }).at(-6.5, 3.2, 0), ll = new Label("more layers", { h: 0.8, aspect: 4, color: PAL.cream, glow: 12 }).at(4, 3.2, 0); S.g.add(lm.sprite, ll.sprite);
  const tD = A.w("more data"), tL = A.w("more layers");
  return {
    group: S.g,
    cam: [cam(0, [-9, 1.4, 10], [-5, 0.4, 0], 30, 0), cam(3.8, [-3, 1.2, 12], [-1, 0.4, 0], 30, 1), cam(tL, [2, 1.4, 12], [3, 0.4, 0], 30, 1), cam(8.4, [6, 1.6, 11], [6, 0.4, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); for (let i = 0; i < 26; i++) { const u = (t * 0.22 * (0.7 + cy[i] * 0.5) + cy[i]) % 1; d.position.set(-12 + u * 11, (cy[(i * 7) % 26] - 0.5) * 3.2 + 0.4, 0.2 + (cy[(i * 3) % 26] - 0.5)); d.scale.setScalar(u < 0.9 ? 1 : 0.01); d.updateMatrix(); cards.setMatrixAt(i, d.matrix); }
      cards.instanceMatrix.needsUpdate = true; frames.forEach((f, i) => { const k = pop(t, 0.4 + i * 1.3 + (i > 1 ? tL - 3 : 0), 0.7); f.m.scale.setScalar(Math.max(0.001, k)); (f.m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, k); f.l.show(k); });
      lm.show(pop(t, tD, 0.5) * (1 - ramp(t, tL - 0.3, tL + 0.1))); ll.show(pop(t, tL, 0.5));
    },
  };
};

export const mnistWall: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.scale); const A = anch(ctx, a);
  const tex = mnistWallTexture(8, 4, 12); const wall = new THREE.Mesh(new THREE.PlaneGeometry(17.6, 8.8), new THREE.MeshBasicMaterial({ map: tex, color: col(PAL.lav).multiplyScalar(1.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); S.g.add(wall);
  const lines: number[] = []; for (let i = 0; i <= 8; i++) lines.push(-8.8 + i * 2.2, -4.4, 0, -8.8 + i * 2.2, 4.4, 0); for (let j = 0; j <= 4; j++) lines.push(-8.8, -4.4 + j * 2.2, 0, 8.8, -4.4 + j * 2.2, 0);
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3)); const gl = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: col(PAL.purple), transparent: true, opacity: 0.35 })); wall.add(gl);
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 8.8), new THREE.MeshBasicMaterial({ color: col(OR).multiplyScalar(1.3), transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false })); scan.position.z = 0.05; S.g.add(scan);
  const lb = new Label("MNIST", { h: 1.6, aspect: 3, color: PAL.cream, glow: 30 }).at(0, 5.6, 0.2), lb2 = new Label("handwritten digits \u00b7 Yann LeCun and colleagues", { h: 0.6, aspect: 10, color: PAL.lav, weight: 600, glow: 8 }).at(0, 4.7, 0.2); S.g.add(lb.sprite, lb2.sprite);
  const tM = A.w("mnist"), tL = A.w("lecun");
  return {
    group: S.g,
    cam: [cam(0, [-6, 1.0, 14], [0, 0.4, 0], 30, 0), cam(4.6, [2, 0.6, 12.2], [0, 0.4, 0], 30, 1), cam(9, [6, 1.4, 11.4], [1, 0.4, 0], 30, 0)],
    update: (t, abs) => { S.tick(abs); const k = ramp(t, 0, 0.9); wall.scale.setScalar(0.9 + 0.1 * k); (wall.material as THREE.MeshBasicMaterial).opacity = k; scan.position.x = -8.8 + ((t * 2.2) % 17.6); lb.show(pop(t, tM, 0.6)); lb2.show(pop(t, tL - 0.4, 0.6)); },
  };
};

export const digitSharpen: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.scale); const A = anch(ctx, a);
  const dg = mkPixelDigit(0.36, PAL.lav); S.g.add(dg.inst);
  const fx = [-3, 0.5, 4]; fx.forEach((x, i) => { const f = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 5.6)), new THREE.LineBasicMaterial({ color: col(i === 2 ? OR : PAL.lav).multiplyScalar(1.5), transparent: true, opacity: 0.8 })); f.position.set(x, 0, 0); f.rotation.y = Math.PI / 2; f.scale.set(5, 1, 1); S.g.add(f); const l = new Label(`layer ${i + 1}`, { h: 0.5, aspect: 3, color: PAL.lav, weight: 700, glow: 0 }).at(x, -3.2, 0); S.g.add(l.sprite); });
  const bars = Array.from({ length: 10 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1, 0.34), new THREE.MeshStandardMaterial({ color: "#241f4d", emissive: col(i === 3 ? OR : PAL.purple), emissiveIntensity: i === 3 ? 1.5 : 0.7 })); m.position.set(6.6, 0, (i - 4.5) * 0.55); S.g.add(m); return m; });
  const lbl = Array.from({ length: 10 }, (_, i) => { const l = new Label(String(i), { h: 0.4, aspect: 1.5, color: i === 3 ? OR : PAL.lav, weight: 700, glow: 0 }).at(6.6, -0.7, (i - 4.5) * 0.55); S.g.add(l.sprite); return l; });
  const pr = new Label("it reads: 3", { h: 0.8, aspect: 4, color: OR, glow: 20 }).at(6.6, 3.2, 0); S.g.add(pr.sprite);
  const tRead = A.w("read them");
  return {
    group: S.g,
    cam: [cam(0, [-9, 0.8, 7], [-5, 0, 0], 30, 0), cam(3.2, [-4, 1.2, 9.5], [-1, 0, 0], 30, 1), cam(6.4, [0.5, 1.6, 12.5], [2.5, 0.4, 0], 30, 1), cam(9.2, [4, 2.0, 14], [4.5, 0.4, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); const u = smooth(inv(0.6, tRead + 0.4, t)); const x = -7 + u * 6.5; dg.inst.position.set(x, 0, 0); dg.inst.scale.setScalar(1 - 0.35 * u); dg.set(smooth(inv(0.4, 1, u)));
      const sc = [0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05]; sc[3] = 0.9; const r = ramp(t, tRead, tRead + 1.6); bars.forEach((b, i) => { const h = 0.1 + (i === 3 ? 3.4 : 0.35 + 0.25 * Math.sin(i * 2.3 + t)) * r; void sc; b.scale.y = h; b.position.y = h / 2 - 0.4; b.visible = r > 0.01; lbl[i].show(r); }); pr.show(pop(t, tRead + 1.2, 0.6));
    },
  };
};

export const overfit: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.task); const A = anch(ctx, a); const rnd = mulberry32(44);
  const trend = (x: number) => 0.13 * x * x - 0.2; const xs = Array.from({ length: 11 }, (_, i) => -4.5 + i * 0.9); const ys = xs.map((x) => trend(x) + (rnd() - 0.5) * 1.8);
  const g = new THREE.Group(); g.position.y = -0.6; S.g.add(g); axes(g, 5.2, 3.4, PAL.lav);
  const dots = xs.map((x, i) => { const n = mkNode(0.13, PAL.cream); n.place(x, ys[i], 0); n.glow(0.9); g.add(n.group); return n; });
  const wig = new THREE.CatmullRomCurve3(xs.map((x, i) => V(x, ys[i], 0.05)), false, "catmullrom", 0.4); const tg = new THREE.TubeGeometry(wig, 240, 0.055, 8, false);
  const wm = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: "#2a1210", emissive: col(OR), emissiveIntensity: 1.5 })); g.add(wm); const total = tg.index!.count;
  const tr = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => { const x = -5 + i * 0.95; return V(x, trend(x), -0.1); })), 80, 0.045, 8, false), new THREE.MeshStandardMaterial({ color: "#13261d", emissive: col(PAL.green), emissiveIntensity: 1.1 })); g.add(tr);
  const l1 = new Label("training examples", { h: 0.6, aspect: 6, color: PAL.cream, weight: 700, glow: 6 }).at(0, -2.2, 0), l2 = new Label("the real trend", { h: 0.6, aspect: 5, color: PAL.green, weight: 700, glow: 8 }).at(3.4, 3.4, 0), l3 = new Label("memorised every dot", { h: 0.7, aspect: 6, color: OR, glow: 12 }).at(-3.3, 3.0, 0); g.add(l1.sprite, l2.sprite, l3.sprite);
  const tMem = A.w("memorise"), tOver = A.w("overfitting");
  return {
    group: S.g,
    cam: [cam(0, [-3, 1.2, 13], [0, 0.8, 0], 30, 0), cam(4.2, [1.6, 1.6, 12], [0, 0.8, 0], 30, 1), cam(8.2, [4.5, 2.2, 11], [0, 0.8, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); dots.forEach((n, i) => n.scale(pop(t, 0.2 + i * 0.08, 0.4))); l1.show(ramp(t, 0.8, 1.3)); tr.visible = t > 1.2; l2.show(pop(t, 1.4, 0.5)); tr.scale.set(1, 1, 1);
      const d = ramp(t, tMem, tOver - 0.2); tg.setDrawRange(0, Math.floor(total * d / 3) * 3); wm.visible = d > 0.005; l3.show(pop(t, tOver, 0.6));
    },
  };
};

export const heldout: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.scale); const A = anch(ctx, a);
  const net = mkLayered([3, 4, 3], 3.2, 1.2, 0.3, PAL.purple, 14); net.g.position.set(0, 0.2, 0); S.g.add(net.g);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 5.4), new THREE.MeshBasicMaterial({ color: col(OR), transparent: true, opacity: 0.35 })); wall.position.set(-4.6, 0, 0); S.g.add(wall);
  const cardsL = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.06), new THREE.MeshBasicMaterial({ color: col(PAL.lav).multiplyScalar(1.1) }), 14), cardsH = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.06), new THREE.MeshBasicMaterial({ color: col(OR).multiplyScalar(1.5) }), 8); S.g.add(cardsL, cardsH);
  const d = new THREE.Object3D(); const rnd = mulberry32(5); const ry = Array.from({ length: 22 }, () => (rnd() - 0.5) * 4);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 0.3), new THREE.MeshBasicMaterial({ color: col(PAL.green).multiplyScalar(1.5) })); S.g.add(bar); const bg = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.62, 0.2), new THREE.MeshBasicMaterial({ color: "#1d1838" })); bg.position.set(6.8, 0, -0.1); S.g.add(bg);
  const l1 = new Label("training examples", { h: 0.55, aspect: 6, color: PAL.lav, weight: 700, glow: 0 }).at(-7.4, 3.0, 0), l2 = new Label("held back", { h: 0.7, aspect: 4, color: OR, glow: 14 }).at(-4.6, 3.0, 0), l3 = new Label("score on unseen examples", { h: 0.6, aspect: 8, color: PAL.green, weight: 700, glow: 8 }).at(6.8, 1.2, 0); S.g.add(l1.sprite, l2.sprite, l3.sprite);
  const tH = A.w("hold back"), tS = A.w("its score");
  return {
    group: S.g,
    cam: [cam(0, [-3, 1.4, 17], [-1.4, 0.4, 0], 30, 0), cam(3.8, [0, 1.8, 18], [0, 0.2, 0], 32, 1), cam(7.8, [3, 1.6, 17], [1.4, 0.2, 0], 32, 0)],
    update: (t, abs) => {
      S.tick(abs); net.sweep(((t * 0.5) % 1) * 2, 0.9);
      for (let i = 0; i < 14; i++) { const u = (t * 0.1 + i / 14) % 1; d.position.set(-8.4 + u * 2.4, ry[i] * 0.7, 0); d.scale.setScalar(1); d.updateMatrix(); cardsL.setMatrixAt(i, d.matrix); } cardsL.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 8; i++) { const go = ramp(t, tH + 0.4 + i * 0.12, tH + 2.2 + i * 0.12); const x = -6.8 + 14.4 * go * 0.5 + (go > 0 ? 0 : 0); d.position.set(go < 0.001 ? -5.6 + (i % 2) * 0.7 : -5.6 + go * 11.4, ry[14 + i] * 0.45 * (1 - go) + 0.0, go < 0.001 ? 0 : 0.1); d.scale.setScalar(pop(t, tH + i * 0.07, 0.4) + 0.001); d.updateMatrix(); cardsH.setMatrixAt(i, d.matrix); void x; } cardsH.instanceMatrix.needsUpdate = true;
      const f = ramp(t, tS, tS + 2.6) * 0.8; bar.scale.x = Math.max(0.001, f * 3.4); bar.position.set(5.1 + f * 1.7, 0, 0.1); bar.visible = f > 0.002; l1.show(0.7); l2.show(pop(t, tH, 0.5)); l3.show(pop(t, tS, 0.5));
    },
  };
};

export const dip: B = (ctx, a) => {
  const S = stageOf(ctx, { ...ENV.land, fog: ["#0b0820", 14, 40] }); const A = anch(ctx, a);
  const f = (x: number, z: number) => 3.2 + 0.07 * (x * x + z * z) - 1.5 * Math.exp(-((x - 2.2) ** 2 + (z + 0.4) ** 2) / 1.0) - 3.2 * Math.exp(-((x + 2.8) ** 2 + (z - 0.6) ** 2) / 1.6) + 0.8 * Math.exp(-((x + 0.1) ** 2 + z * z) / 1.2);
  const L = mkSurface({ seg: 80, x0: -5, x1: 5, z0: -4.5, z1: 4.5, f, color: (y) => heightColor(y * 0.9 - 0.2) }); S.g.add(L.group);
  const ball = mkBall(0.24); const bp = V(2.2, f(2.2, -0.4) + 0.26, -0.4); ball.group.position.copy(bp); S.g.add(ball.group);
  const l1 = new Label("where it settles", { h: 0.7, aspect: 5, color: OR, glow: 12 }).at(bp.x + 0.4, bp.y + 1.9, bp.z), l2 = new Label("a deeper valley?", { h: 0.7, aspect: 5, color: PAL.lav, glow: 12 }).at(-2.8, f(-2.8, 0.6) + 3.2, 0.6); S.g.add(l1.sprite, l2.sprite);
  const tNo = A.w("no promise"), tOnly = A.w("only knows");
  return {
    group: S.g,
    cam: [cam(0, [7, 8, 16], [0, 1.8, 0], 30, 0), cam(4.2, [2, 9.4, 16], [0, 1.6, 0], 30, 1), cam(8.0, [-5, 8.4, 15], [-0.4, 1.6, 0], 30, 0)],
    update: (t, abs) => { S.tick(abs); ball.group.position.y = bp.y + Math.sin(t * 2) * 0.03; l1.show(pop(t, 0.5, 0.6) * (1 - ramp(t, tOnly - 0.5, tOnly))); l2.show(pop(t, tNo + 0.6, 0.6)); },
  };
};

export const rise: B = (ctx, a) => {
  const S = stageOf(ctx, { ...ENV.land, fog: ["#0b0820", 14, 44] }); const A = anch(ctx, a); const L = mkLandscape(80); S.g.add(L.group);
  const ball = mkBall(0.22, PAL.purple); const bp = P3(W2[0], W2[1], 1, 0.22); ball.group.position.copy(bp); S.g.add(ball.group);
  const R = mkRig(); R.g.scale.setScalar(0.4); R.g.position.set(0, 5.2, 0); S.g.add(R.g); baseRig(R, false); R.d1.scale(0); R.d2.scale(0);
  const tMagic = A.w("not magic"), tHabit = A.w("steady habit");
  return {
    group: S.g,
    cam: [cam(0, [-7, 2.8, 11], [0, 1.0, 0], 30, 0), cam(5, [-6, 6, 15], [0, 1.8, 0], 30, 1), cam(8.8, [-3, 10.5, 19], [0, 1.8, 0], 32, 0)],
    update: (t, abs) => { S.tick(abs); ball.group.position.y = bp.y + Math.sin(t * 1.6) * 0.02; ball.halo.material.opacity = 0.6 + 0.2 * Math.sin(t * 2); R.nodes.forEach((n) => n.glow(0.55 + 0.15 * Math.sin(t * 1.5))); R.c1.glow(0.4); R.c2.glow(0.4); void tMagic; void tHabit; },
  };
};

export const wordmark: B = (ctx) => {
  const S = stageOf(ctx, ENV.scale); const net = mkLayered([3, 5, 5, 3], 3.8, 1.6, 0.32, PAL.purple, 41); S.g.add(net.g);
  const halo = glowSprite(PAL.purple, 22, 0.25); halo.position.z = -3; S.g.add(halo);
  return {
    group: S.g,
    cam: [cam(0, [-3, 1.2, 20], [0, 0.6, 0], 30, 0), cam(7.2, [3, 1.8, 18], [0, 0.6, 0], 30, 0)],
    update: (t, abs) => { S.tick(abs); net.sweep(((t * 0.3) % 1) * 3, 0.6); net.g.rotation.y = Math.sin(t * 0.25) * 0.25; },
  };
};

export const finale: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.void); const A = anch(ctx, a); const R = mkRig(); S.g.add(R.g); baseRig(R); R.d1.scale(1); R.d2.scale(1); R.d1.angle(dAng(descend(60)[0])); R.d2.angle(dAng(descend(60)[1])); R.d1.glow(0.5); R.d2.glow(0.5);
  const tg = new Label("3", { h: 3.2, aspect: 1, color: OR, glow: 40 }).at(7.6, 1.1, 0), ou = new Label(`\u2248 ${fmt(fwd(...descend(60)).o, 0)}`, { h: 3.2, aspect: 1.5, color: PAL.cream, glow: 40 }).at(5.0, 1.8, 0.4), tl = new Label("target", { h: 0.55, aspect: 3, color: OR, weight: 700, glow: 0 }).at(7.6, -0.9, 0), ol = new Label("output", { h: 0.55, aspect: 3, color: PAL.lav, weight: 700, glow: 0 }).at(5.0, -0.2, 0.4); S.g.add(tg.sprite, ou.sprite, tl.sprite, ol.sprite);
  const tLoop = A.w("one loop");
  return {
    group: S.g,
    cam: [cam(0, [1.5, 1.8, 15], [1.8, 0.6, 0], 30, 0), cam(5.4, [3.4, 1.4, 12], [3.4, 0.8, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); R.nodes.forEach((n, i) => { n.glow(0.45 + 0.1 * Math.sin(t * 1.4 + i)); R.names[i].show(i === 2 ? 0 : 0.5); }); R.c1.glow(0.4); R.c2.glow(0.4); for (let i = 0; i < 2; i++) { R.c1.pulse(i, ((t * 0.3 + i / 2) % 1), 0.7); R.c2.pulse(i, ((t * 0.3 + i / 2 + 0.2) % 1), 0.7); }
      tg.show(pop(t, tLoop - 0.4, 0.8)); ou.show(pop(t, tLoop - 0.2, 0.8)); tl.show(ramp(t, tLoop + 0.4, tLoop + 0.9)); ol.show(ramp(t, tLoop + 0.4, tLoop + 0.9));
    },
  };
};
void clamp; void hingeCurve; void LR; void F2; void mkCable; void mkDial; void inv; void easeOutBack; void glowSprite; void ((n: NodeP) => n);
