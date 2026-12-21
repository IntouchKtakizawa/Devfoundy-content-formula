import * as THREE from "three";
import { clamp, easeOutBack, easeOutCubic, inv, smooth } from "../../components/core/math";
import { col, glowSprite } from "../kit/stage";
import { KW, Label, PAL, V, arc, cam, mkArrow, mkBall, mkDial, mkLandscape, mkNode, mkCable, P3, pulseAt, ramp, stageOf, hAt, wx } from "../kit/props/film-l03-kit";
import { F0, F1, F2, G0, LR, TARGET, W0, W1, W2, X, fmt, grads } from "../kit/props/film-l03-math";
import { B, ENV, anch, mkRig } from "./l03.parts.common";
import { axes, hingeCurve, pop } from "./l03.parts.a";

const dAng = (w: number) => w * 1.15;
const SZ = (a: number, b: number) => Math.hypot(a, b);

/* ---------------------------------------------------------------- chapter 3: forward pass */
export const dialsDim: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.paper); const A = anch(ctx, a); const R = mkRig(); S.g.add(R.g);
  const t1 = A.w("the first at"), t2 = A.w("the second at"), tBack = A.w("back to");
  const mk = (txt: string, c: string) => new Label(txt, { h: 0.85, aspect: 4, color: c, glow: 14 });
  const l1 = mk(`w\u2081 = ${fmt(W0[0])}`, PAL.lav).at(-2.5, 2.9, 0.3), l2 = mk(`w\u2082 = ${fmt(W0[1])}`, PAL.lav).at(2.5, 2.9, 0.3); S.g.add(l1.sprite, l2.sprite);
  return {
    group: S.g,
    cam: [cam(0, [-6, 3.2, 14], [0, 0.4, 0], 30, 0), cam(3.6, [-1.0, 2.4, 13], [0, 0.6, 0], 30, 1), cam(7.2, [3.5, 1.6, 12], [0.5, 0.6, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); const dim = 0.3 + 0.12 * Math.sin(t * 2);
      R.nodes.forEach((n, i) => { n.scale(ramp(t, tBack - 0.2 + i * 0.2, tBack + 0.4 + i * 0.2)); n.glow(dim); R.names[i].show(0.7); R.vals[i].show(0); });
      R.c1.glow(0.25); R.c2.glow(0.25); R.c1.show(1); R.c2.show(1); R.wl.forEach((l) => l.show(0));
      R.d1.scale(pop(t, t1 - 0.3, 0.5)); R.d2.scale(pop(t, t2 - 0.3, 0.5));
      R.d1.angle(dAng(W0[0]) * easeOutCubic(inv(t1, t1 + 0.8, t))); R.d2.angle(dAng(W0[1]) * easeOutCubic(inv(t2, t2 + 0.8, t))); R.d1.glow(0.4); R.d2.glow(0.4);
      l1.show(pop(t, t1 + 0.2, 0.5)); l2.show(pop(t, t2 + 0.2, 0.5));
    },
  };
};

export const biasFade: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.paper); const A = anch(ctx, a); const R = mkRig(); S.g.add(R.g);
  const bd = [0, 5].map((x) => { const d = mkDial(0.55, PAL.orange); d.group.position.set(x, -1.8, 0.2); S.g.add(d.group); return d; });
  const bl = [0, 5].map((x) => { const l = new Label("b = 0", { h: 0.65, aspect: 3, color: PAL.orange, glow: 10 }).at(x, -2.8, 0.2); S.g.add(l.sprite); return l; });
  const tZero = A.w("at zero"), tRead = A.w("readable");
  return {
    group: S.g,
    cam: [cam(0, [2.5, 0.2, 14], [2.5, -0.4, 0], 30, 0), cam(4.2, [1.5, 0.0, 12.2], [2.5, -0.6, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); R.nodes.forEach((n, i) => { n.scale(1); n.glow(0.3); R.names[i].show(0); R.vals[i].show(0); }); R.c1.glow(0.25); R.c2.glow(0.25); R.wl.forEach((l) => l.show(0));
      R.d1.angle(dAng(W0[0])); R.d2.angle(dAng(W0[1])); R.d1.glow(0.3); R.d2.glow(0.3); R.d1.scale(1); R.d2.scale(1);
      bd.forEach((d, i) => { const k = ramp(t, 0.1 + i * 0.2, 0.7 + i * 0.2) * (1 - ramp(t, tRead - 0.2, tRead + 0.6)); d.scale(k); d.angle(0.9 * (1 - ramp(t, tZero - 0.3, tZero + 0.6))); d.glow(0.5); bl[i].show(ramp(t, tZero, tZero + 0.4) * (1 - ramp(t, tRead - 0.2, tRead + 0.6))); });
    },
  };
};

export const hiddenBloom: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.paper); const A = anch(ctx, a); const R = mkRig(); S.g.add(R.g);
  const tFeed = A.w("feed in"), tMul = A.w("multiplies by"), tGet = A.w("gets one"), tPos = A.w("one is positive");
  const mini = new THREE.Group(); mini.position.set(0.4, 2.5, 0); mini.scale.setScalar(0.5); S.g.add(mini); axes(mini, 2.6, 2.4, PAL.lav);
  mini.add(hingeCurve([-2.4, -1, 0, 1, 2.4], (x) => Math.max(0, x), 0.09, PAL.orange)); const mb = mkNode(0.25, PAL.cream); mb.place(F0.z, F0.h, 0.1); mini.add(mb.group);
  const lx = new Label("2", { h: 1.6, aspect: 1.5, color: PAL.cream, glow: 30 }).at(-5, 1.35, 0.5), lh = new Label(`${fmt(X)} \u00d7 ${fmt(W0[0])} = ${fmt(F0.z)}`, { h: 0.85, aspect: 5, color: PAL.lav, glow: 14 }).at(0, -1.05, 0.5), lh2 = new Label(fmt(F0.h), { h: 2.0, aspect: 1.5, color: PAL.cream, glow: 36 }).at(0, 1.4, 0.5);
  S.g.add(lx.sprite, lh.sprite, lh2.sprite);
  return {
    group: S.g,
    cam: [cam(0, [-6.5, 2.0, 10], [-3, 0.6, 0], 30, 0), cam(3.4, [-1.5, 2.2, 9.5], [-0.4, 1.0, 0], 30, 1), cam(7.0, [1.2, 2.4, 8.2], [0.2, 1.4, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); R.nodes.forEach((n, i) => { n.scale(1); R.names[i].show(0); R.vals[i].show(0); }); R.d1.scale(1); R.d2.scale(1); R.d1.angle(dAng(W0[0])); R.d2.angle(dAng(W0[1])); R.d1.glow(0.3); R.d2.glow(0.3); R.wl.forEach((l) => l.show(0)); R.c2.show(1); R.c2.glow(0.2);
      const fin = pop(t, tFeed, 0.5); lx.show(fin); R.nodes[0].glow(0.2 + 0.8 * fin);
      const u = inv(tMul - 0.2, tMul + 1.1, t); R.c1.glow(0.3 + 0.7 * pulseAt(t, tMul + 0.4, 0.5)); for (let i = 0; i < 3; i++) R.c1.pulse(i, (u + i * 0.12) % 1.2 - 0.1, u > 0 && u < 1.2 ? 0.9 : 0);
      R.c1.show(1); lh.show(pop(t, tGet - 0.4, 0.5));
      const bl = ramp(t, tGet, tGet + 0.5); R.nodes[1].glow(0.25 + 0.9 * bl + 0.9 * pulseAt(t, tPos + 0.6, 0.35)); lh2.show(pop(t, tGet, 0.6) * (1 - 0.0), 1 + 0.25 * pulseAt(t, tPos + 0.6, 0.4));
      mini.scale.setScalar(0.5 * ramp(t, tPos - 0.3, tPos + 0.5) + 0.0001); mini.visible = t > tPos - 0.3; mb.glow(0.9);
    },
  };
};

export const outputPulse: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.paper); const A = anch(ctx, a); const R = mkRig(); S.g.add(R.g);
  const tOut = A.w("answers"), tMul = A.w("multiplies that");
  const lo = new Label("1", { h: 2.4, aspect: 1.2, color: PAL.cream, glow: 40 }).at(5, 1.55, 0.6), le = new Label(`${fmt(F0.h)} \u00d7 ${fmt(W0[1])} = ${fmt(F0.o)}`, { h: 0.85, aspect: 5, color: PAL.lav, glow: 14 }).at(2.5, -1.4, 0.5); S.g.add(lo.sprite, le.sprite);
  return {
    group: S.g,
    cam: [cam(0, [-0.5, 0.9, 8.6], [1.2, 0.2, 0], 30, 0.5), cam(2.4, [2.8, 0.8, 8.2], [3.4, 0.3, 0], 30, 1), cam(5.4, [5.4, 1.0, 10], [4.4, 0.8, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); R.nodes.forEach((n, i) => { n.scale(1); n.glow(i === 2 ? 0.2 + 0.9 * ramp(t, tOut - 0.2, tOut + 0.4) : 0.3 + 0.3 * (i === 1 ? 1 : 0)); R.names[i].show(0); R.vals[i].show(0); });
      R.d1.scale(1); R.d2.scale(1); R.d1.angle(dAng(W0[0])); R.d2.angle(dAng(W0[1])); R.d1.glow(0.3); R.d2.glow(0.5); R.wl.forEach((l) => l.show(0)); R.c1.show(1); R.c1.glow(0.2); R.c2.show(1);
      const u = inv(tMul - 0.4, tMul + 1.6, t); R.c2.glow(0.3 + 0.8 * pulseAt(t, tMul + 0.8, 0.8)); for (let i = 0; i < 3; i++) R.c2.pulse(i, u * 1.15 - i * 0.12, u > 0 && u < 1.05 ? 1.1 - i * 0.25 : 0, 1.4);
      lo.show(pop(t, tOut, 0.6)); le.show(pop(t, tMul + 1.0, 0.5));
    },
  };
};

/** vertical number line: purple ball at `val(t)`, orange target at 3, bar between */
const numberLine = (S: ReturnType<typeof stageOf>, opt: { top: number }) => {
  const g = new THREE.Group(); S.g.add(g); const k = 1.0;
  const line = new THREE.Mesh(new THREE.BoxGeometry(0.05, 4.6 * k, 0.05), new THREE.MeshBasicMaterial({ color: col(PAL.lav), transparent: true, opacity: 0.6 })); line.position.y = 2.2 * k; g.add(line);
  for (let i = 0; i <= 4; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.04), line.material); t.position.set(0.0, i * k, 0); g.add(t); const l = new Label(String(i), { h: 0.5, aspect: 1.5, color: PAL.cream, weight: 600, glow: 0 }).at(-0.7, i * k, 0); g.add(l.sprite); }
  const got = mkNode(0.32, PAL.purple), want = mkNode(0.32, PAL.orange); g.add(got.group, want.group);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1, 0.16), new THREE.MeshBasicMaterial({ color: col(PAL.orange).multiplyScalar(1.5), transparent: true, opacity: 0.85 })); bar.position.x = 0.0; g.add(bar);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.02, 8, 64), new THREE.MeshBasicMaterial({ color: col(PAL.orange).multiplyScalar(1.8) })); g.add(ring);
  const lg = new Label("", { h: 0.8, aspect: 3.5, color: PAL.cream, glow: 14 }), lw = new Label("", { h: 0.8, aspect: 3.5, color: PAL.orange, glow: 14 }), lgap = new Label("", { h: 0.8, aspect: 3.5, color: PAL.soft, glow: 14 });
  g.add(lg.sprite, lw.sprite, lgap.sprite);
  void opt;
  return {
    g,
    set(val: number, wantK: number, barK: number, gapTxt: string, gotTxt: string, gk: number, wk: number) {
      got.place(0, val * k, 0.1); want.place(0, TARGET * k, 0.1); got.scale(gk); want.scale(wk); got.glow(0.9); want.glow(0.9);
      ring.position.set(0, TARGET * k, 0.1); ring.scale.setScalar(wantK); ring.visible = wantK > 0.01; ring.rotation.x = Math.sin(wantK * 3) * 0.2;
      const lo = Math.min(val, TARGET), hi = Math.max(val, TARGET); bar.scale.y = Math.max(0.0001, (hi - lo) * k * barK); bar.position.y = (lo + (hi - lo) * barK / 2) * k; bar.visible = barK > 0.01;
      lg.at(2.3, val * k, 0.1).set(gotTxt).show(gk); lw.at(2.2, TARGET * k, 0.1).set("target 3").show(wk); lgap.at(2.4, (lo + hi) / 2 * k, 0.1).set(gapTxt).show(barK);
    },
  };
};

export const gap: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.loss); const A = anch(ctx, a); const NL = numberLine(S, { top: 4 });
  const tW = A.w("we wanted"), tG = A.w("we got"), tN = A.w("now we can");
  return {
    group: S.g,
    cam: [cam(0, [-5.5, 0.4, 9], [0.3, 1.8, 0], 30, 0), cam(3.2, [-1.2, 2.2, 10], [0.9, 2.0, 0], 30, 1), cam(6.2, [3.0, 3.2, 9.4], [0.8, 2.1, 0], 30, 0)],
    update: (t, abs) => { S.tick(abs); NL.set(F0.o, ramp(t, tW, tW + 0.6), ramp(t, tN - 0.6, tN + 0.8), `gap = ${fmt(Math.abs(F0.err))}`, `answer ${fmt(F0.o)}`, pop(t, tG - 0.3, 0.5), pop(t, tW - 0.2, 0.5)); },
  };
};

/* ---------------------------------------------------------------- chapter 4: measuring wrong */
const tiles = (g: THREE.Group, side: number, hex: string, cells: number) => {
  const sq = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.12), new THREE.MeshStandardMaterial({ color: "#2a1210", emissive: col(hex), emissiveIntensity: 0.9, metalness: 0.3, roughness: 0.35, transparent: true, opacity: 0.92 }));
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 0.12)), new THREE.LineBasicMaterial({ color: col(hex).multiplyScalar(1.6) }));
  const grid = new THREE.Group();
  for (let i = 1; i < cells; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1, 0.14), new THREE.MeshBasicMaterial({ color: col("#ffd2c0") })), l2 = new THREE.Mesh(new THREE.BoxGeometry(1, 0.012, 0.14), l.material); l.position.x = -0.5 + i / cells; l2.position.y = -0.5 + i / cells; grid.add(l, l2); }
  const grp = new THREE.Group(); grp.add(sq, edge, grid); g.add(grp); void side;
  return { grp, sq, setSide(s: number) { grp.scale.set(Math.max(0.0001, s), Math.max(0.0001, s), 1); grp.visible = s > 0.004; }, glow(k: number) { (sq.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.3 + 1.6 * k; } };
};

export const ribbon: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.loss); const A = anch(ctx, a); const g = new THREE.Group(); S.g.add(g);
  const err = Math.abs(F0.err);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.2, err, 0.12), new THREE.MeshBasicMaterial({ color: col(PAL.orange).multiplyScalar(1.6) })); bar.position.set(-1.0, 1.0 + err / 2 - 0.0, 0); g.add(bar);
  const t = tiles(g, err, PAL.orange, 2); t.grp.position.set(0, 1 + err / 2, -0.1);
  const lab = new Label(`(${fmt(F0.o)} \u2212 ${fmt(TARGET)})\u00b2`, { h: 0.95, aspect: 4, color: PAL.cream, glow: 18 }).at(0, 4.3, 0.2), lab2 = new Label("squared difference", { h: 0.6, aspect: 6, color: PAL.soft, weight: 600, glow: 6 }).at(0, 3.5, 0.2); g.add(lab.sprite, lab2.sprite);
  const tSq = A.w("squared difference"), tAns = A.w("answer and the target");
  return {
    group: S.g,
    cam: [cam(0, [-4.5, 2.2, 9.5], [0, 2.0, 0], 30, 0), cam(4.0, [0.8, 2.6, 9.2], [0.6, 2.1, 0], 30, 1), cam(7.8, [4.8, 3.6, 8], [0.4, 2.0, 0], 30, 0)],
    update: (u, abs) => {
      S.tick(abs); g.rotation.y = 0; bar.visible = true; const fold = ramp(u, tSq - 0.2, tSq + 1.8); bar.position.x = -1.0 + fold * 1.0 - 0.0; (bar.material as THREE.MeshBasicMaterial).opacity = 1 - fold;
      t.setSide(0.001 + fold * err * 0.5); t.grp.scale.set(Math.max(0.0001, fold * err), err, 1); t.grp.position.x = fold * err / 2 - 0.0; t.glow(0.5 + 0.4 * Math.sin(u * 3));
      bar.scale.x = 1; lab.show(pop(u, tSq + 0.8, 0.6)); lab2.show(pop(u, tSq - 0.2, 0.5) * (1 - ramp(u, tAns + 2, tAns + 2.6)));
    },
  };
};

export const squareFour: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.loss); const A = anch(ctx, a); const g = new THREE.Group(); S.g.add(g);
  const err = Math.abs(F0.err); const t = tiles(g, err, PAL.orange, 2); t.setSide(err * 1.1);
  const big = new Label(fmt(F0.loss), { h: 3.4, aspect: 1, color: "#fff4ee", glow: 50 }).at(0, 0, 0.5);
  const lw = new Label("loss = 4", { h: 0.9, aspect: 3, color: PAL.orange, glow: 16 }).at(0, -1.9, 0.3);
  const e1 = new Label(fmt(err), { h: 0.7, aspect: 1.5, color: PAL.cream, glow: 0 }).at(0, 1.55, 0.2), e2 = new Label(fmt(err), { h: 0.7, aspect: 1.5, color: PAL.cream, glow: 0 }).at(-1.55, 0, 0.2); g.add(big.sprite, lw.sprite, e1.sprite, e2.sprite);
  lw.set(`loss = ${fmt(F0.loss)}`);
  const tSq = A.w("two squared"), tRN = A.w("loss right now");
  return {
    group: S.g,
    cam: [cam(0, [0, 6, 7], [0, 0, 0], 30, 0), cam(2.4, [2.2, 2.6, 7.4], [0, 0, 0], 30, 1), cam(4.0, [0, 0.6, 6.3], [0, -0.2, 0], 30, 0)],
    update: (u, abs) => { S.tick(abs); t.setSide(err * 1.1 * ramp(u, 0, 0.5)); t.glow(0.5 + 0.7 * pulseAt(u, tRN + 0.2, 0.5)); big.show(pop(u, tSq + 0.6, 0.6)); lw.show(pop(u, tRN + 0.3, 0.5)); e1.show(ramp(u, 0.3, 0.7)); e2.show(ramp(u, 0.4, 0.8)); g.rotation.y = Math.sin(u * 0.7) * 0.15; },
  };
};

export const squares: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.loss); const A = anch(ctx, a); const g = new THREE.Group(); S.g.add(g);
  const L = new THREE.Group(), Rg = new THREE.Group(); L.position.x = -7; Rg.position.x = 7; g.add(L, Rg);
  const sa = tiles(L, 2, PAL.purple, 2), sb = tiles(L, 2, PAL.orange, 2); sa.grp.position.set(-1.8, 0, 0); sb.grp.position.set(1.8, 0, 0);
  const small = tiles(Rg, 1, PAL.purple, 1), big = tiles(Rg, 3, PAL.orange, 3); small.grp.position.set(-2.2, -0.9, 0); big.grp.position.set(1.4, 0.0, 0);
  const lab = (s: string, c: string, x: number, y: number, p: THREE.Object3D, h = 0.8) => { const l = new Label(s, { h, aspect: 3.5, color: c, glow: 14 }).at(x, y, 0.3); p.add(l.sprite); return l; };
  const la = lab(`${fmt(-2)} \u2192 ${fmt(4)}`, PAL.purple, -1.8, 1.8, L), lb = lab(`+${fmt(2)} \u2192 ${fmt(4)}`, PAL.orange, 1.8, 1.8, L), lp = lab("always positive", PAL.cream, 0, -2.0, L, 0.7);
  const ls = lab(`${fmt(1)} \u2192 ${fmt(1)}`, PAL.purple, -2.2, 0.2, Rg), lbg = lab(`${fmt(3)} \u2192 ${fmt(9)}`, PAL.orange, 1.4, 2.2, Rg), lpn = lab("big mistakes hurt more", PAL.soft, 0, -2.4, Rg, 0.7);
  const tPos = A.w("every error"), tBig = A.w("punishes"), t0 = ctx.T.sentence(24).s - a + 0.5;
  return {
    group: S.g,
    cam: [cam(0, [-7, 1.2, 11.5], [-7, 0, 0], 30, 0), cam(tBig - 1.2, [-6.4, 1.0, 10.4], [-7, 0, 0], 30, 1), cam(tBig + 0.4, [6.2, 1.4, 11.8], [6.5, 0.2, 0], 30, 1), cam(9.4, [7.4, 1.0, 10.4], [7, 0, 0], 30, 0)],
    update: (u, abs) => {
      S.tick(abs); sa.setSide(2 * pop(u, t0, 0.6)); sb.setSide(2 * pop(u, t0 + 0.4, 0.6)); sa.glow(0.4); sb.glow(0.5); la.show(pop(u, tPos + 0.4, 0.5)); lb.show(pop(u, tPos + 0.9, 0.5)); lp.show(pop(u, tPos + 1.6, 0.5));
      small.setSide(pop(u, tBig, 0.6)); big.setSide(3 * pop(u, tBig + 0.6, 0.7)); small.glow(0.2); big.glow(0.8 + 0.6 * Math.sin(u * 4)); ls.show(pop(u, tBig + 0.3, 0.5)); lbg.show(pop(u, tBig + 1.2, 0.5)); lpn.show(pop(u, tBig + 2.2, 0.5));
    },
  };
};

/* ---------------------------------------------------------------- chapter 5: landscape */
export const landscape: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.land); const A = anch(ctx, a); const L = mkLandscape(80); S.g.add(L.group);
  const lw1 = new Label("w\u2081", { h: 0.9, aspect: 2, color: PAL.lav, glow: 12 }).at(0, 0.2, 4.8), lw2 = new Label("w\u2082", { h: 0.9, aspect: 2, color: PAL.lav, glow: 12 }).at(-4.8, 0.2, 0), ll = new Label("loss", { h: 0.9, aspect: 2, color: PAL.orange, glow: 16 }).at(4.0, 3.6, -4.0); S.g.add(lw1.sprite, lw2.sprite, ll.sprite);
  const tPair = A.w("pair of weights"), tH = A.w("height above");
  return {
    group: S.g,
    cam: [cam(0, [0, 3.5, 17], [0, 0.5, 0], 30, 0), cam(3.6, [-8, 4.2, 12.5], [0, 0.6, 0], 30, 1), cam(7.4, [-10, 8.5, 9], [0, 0.8, 0], 32, 0)],
    update: (t, abs) => {
      S.tick(abs); const k = ramp(t, tH - 1.4, tH + 1.4) * 0.999 + 0.001; L.group.scale.set(1, k, 1); L.group.rotation.y = 0;
      const lk = pop(t, tPair, 0.6); lw1.show(lk); lw2.show(lk); ll.show(pop(t, tH, 0.6)); ll.sprite.position.y = 0.4 + 3.4 * k;
    },
  };
};

const gradXZ = (w1: number, w2: number) => { const e = 1e-4; return { gx: (hAt(w1 + e, w2) - hAt(w1 - e, w2)) / (2 * e) / KW, gz: (hAt(w1, w2 + e) - hAt(w1, w2 - e)) / (2 * e) / KW }; };

export const hill: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.land); const A = anch(ctx, a); const L = mkLandscape(80); S.g.add(L.group);
  const ball = mkBall(0.32); const p0 = P3(W0[0], W0[1], 1, 0.3); ball.group.position.copy(p0); S.g.add(ball.group);
  const vall = P3(1.22, 1.22, 1, 0.9);
  const lw = new Label("wrong", { h: 0.65, aspect: 3, color: PAL.orange, glow: 18 }).at(p0.x - 1.4, p0.y + 1.6, p0.z + 0.8), lr = new Label("right", { h: 0.65, aspect: 3, color: PAL.purple, glow: 18 }).at(vall.x + 0.2, vall.y + 0.6, vall.z - 0.0), ls = new Label("start", { h: 0.6, aspect: 3, color: PAL.cream, weight: 700, glow: 8 }).at(p0.x, p0.y + 0.75, p0.z); S.g.add(lw.sprite, lr.sprite, ls.sprite);
  const tHigh = A.w("high ground"), tLow = A.w("low ground"), tHill = A.w("on a hill");
  return {
    group: S.g,
    cam: [cam(0, [-6, 9, 13], [0, 0.5, 0], 32, 0), cam(3.2, [-7.5, 4.8, 7], [p0.x + 0.5, p0.y, p0.z], 30, 1), cam(6.0, [-5, 3.8, 4.6], [p0.x + 0.9, p0.y - 0.5, p0.z], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); ball.group.position.y = p0.y + Math.sin(t * 2) * 0.03; lw.show(pop(t, tHigh, 0.6)); lr.show(pop(t, tLow, 0.6)); ls.show(pop(t, tHill, 0.5)); ball.halo.material.opacity = 0.5 + 0.2 * Math.sin(t * 3);
    },
  };
};

export const feelSlope: B = (ctx, a) => {
  const S = stageOf(ctx, { ...ENV.land, fog: ["#0b0820", 3.5, 11] }); const A = anch(ctx, a); const L = mkLandscape(80); S.g.add(L.group);
  const ball = mkBall(0.24); const p0 = P3(W0[0], W0[1], 1, 0.26); ball.group.position.copy(p0); S.g.add(ball.group);
  const { gx, gz } = gradXZ(W0[0], W0[1]); const down = V(-gx, -(gx * gx + gz * gz), -gz).normalize();
  const ar = mkArrow(PAL.purple, 0.035); S.g.add(ar.group);
  const tFeel = A.w("feel");
  return {
    group: S.g,
    cam: [cam(0, [-3, 5.5, 6.5], [p0.x, p0.y, p0.z], 30, 0), cam(2.4, [p0.x - 3.6, p0.y + 1.6, p0.z + 3.2], [p0.x + 0.4, p0.y - 0.2, p0.z], 30, 1), cam(5.6, [p0.x - 3.0, p0.y + 1.3, p0.z + 2.6], [p0.x + 0.6, p0.y - 0.3, p0.z], 28, 0)],
    update: (t, abs) => { S.tick(abs); ar.set(p0.clone().add(V(0, 0.1, 0)), down, 1.3 * pop(t, tFeel, 0.7)); ball.halo.material.opacity = 0.5; },
  };
};

export const gradientArrows: B = (ctx, a) => {
  const S = stageOf(ctx, { ...ENV.land, fog: ["#0b0820", 5, 20] }); const A = anch(ctx, a); const L = mkLandscape(80); S.g.add(L.group);
  const ball = mkBall(0.2); const p0 = P3(W0[0], W0[1], 1, 0.22); ball.group.position.copy(p0); S.g.add(ball.group);
  const { gx, gz } = gradXZ(W0[0], W0[1]);
  const mk = (hex: string) => mkArrow(hex, 0.04);
  const a1 = mk(PAL.green), a1n = mk(PAL.orange), a2 = mk(PAL.green), a2n = mk(PAL.orange); S.g.add(a1.group, a1n.group, a2.group, a2n.group);
  const d1 = V(1, gx, 0).normalize(), d2 = V(0, gz, 1).normalize(); const o = p0.clone().add(V(0, 0.05, 0));
  const l1 = new Label("w\u2081 up: loss falls", { h: 0.42, aspect: 6, color: PAL.green, weight: 700, glow: 8 }), l2 = new Label("w\u2082 up: loss falls", { h: 0.42, aspect: 6, color: PAL.green, weight: 700, glow: 8 }), l3 = new Label("the other way: loss rises", { h: 0.42, aspect: 7, color: PAL.orange, weight: 700, glow: 8 });
  [l1, l2, l3].forEach((l) => S.g.add(l.sprite));
  const tGrad = A.w("gradient"), tUp = A.w("raise the loss") ;
  return {
    group: S.g,
    cam: [...arc([p0.x, p0.y, p0.z], 6.0, p0.y + 2.2, -0.9, 0.2, 0, 7.2, 30, [p0.x, p0.y + 0.2, p0.z], 4)],
    update: (t, abs) => {
      S.tick(abs); const k = pop(t, tGrad, 0.8), k2 = pop(t, tGrad + 1.3, 0.8);
      a1.set(o, d1, 1.6 * k); a1n.set(o, d1.clone().multiplyScalar(-1), 1.2 * k2); a2.set(o, d2, 1.6 * k); a2n.set(o, d2.clone().multiplyScalar(-1), 1.2 * k2);
      l1.at(o.x + d1.x * 1.6 + 1.4, o.y + d1.y * 1.6 + 0.5, o.z).show(k); l2.at(o.x + d2.x * 1.6 - 1.6, o.y + d2.y * 1.6 + 0.7, o.z + d2.z * 1.6).show(k); l3.at(o.x - 0.2, o.y + 1.4, o.z).show(k2); void tUp;
    },
  };
};

export const stepDown: B = (ctx, a) => {
  const S = stageOf(ctx, { ...ENV.land, fog: ["#0b0820", 8, 28] }); const A = anch(ctx, a); const L = mkLandscape(80); S.g.add(L.group);
  const ball = mkBall(0.24); S.g.add(ball.group);
  const p0 = P3(W0[0], W0[1], 1, 0.26); const { gx, gz } = gradXZ(W0[0], W0[1]); const up = V(gx, gx * gx + gz * gz, gz).normalize();
  const aUp = mkArrow(PAL.orange, 0.04), aDn = mkArrow(PAL.purple, 0.04); S.g.add(aUp.group, aDn.group);
  const trail = Array.from({ length: 6 }, () => glowSprite(PAL.purple, 0.5, 0.7)); trail.forEach((s) => S.g.add(s));
  const tOpp = A.w("opposite way"), tUphill = A.w("uphill"), tLittle = A.w("a little");
  const pathAt = (u: number) => P3(W0[0] + (W1[0] - W0[0]) * u, W0[1] + (W1[1] - W0[1]) * u, 1, 0.26);
  return {
    group: S.g,
    cam: [cam(0, [-6.2, 4.6, 7.4], [p0.x + 0.6, p0.y - 0.5, p0.z], 30, 0), cam(3.4, [-5.4, 3.8, 5.2], [p0.x + 1.1, p0.y - 0.6, p0.z + 0.4], 30, 1), cam(6.2, [-3.0, 3.6, 6.4], [p0.x + 1.5, p0.y - 0.8, p0.z + 0.6], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); const u = easeOutCubic(inv(tOpp + 0.2, tOpp + 3.4, t)); const p = pathAt(u); ball.group.position.copy(p);
      aUp.set(p0.clone().add(V(0, 0.1, 0)), up, 1.4 * pop(t, tUphill, 0.6) * (1 - ramp(t, tOpp + 2.5, tOpp + 3.2)));
      const dn = up.clone().multiplyScalar(-1); aDn.set(p0.clone().add(V(0, 0.1, 0)), dn, 1.4 * pop(t, tOpp - 0.2, 0.6) * (1 - ramp(t, tOpp + 2.5, tOpp + 3.2)));
      trail.forEach((s, i) => { const k = (i + 1) / (trail.length + 1) * u; s.position.copy(pathAt(Math.max(0, k))); s.material.opacity = 0.7 * ramp(u, 0.05, 0.3) * (1 - i / 8); }); void tLittle;
    },
  };
};

export const learningRate: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.task); const A = anch(ctx, a);
  const bowl = (cx: number) => { const pts = Array.from({ length: 41 }, (_, i) => { const x = -3.2 + (6.4 * i) / 40; return V(x, 0.42 * x * x - 1.5, 0); }); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.06, 8, false), new THREE.MeshStandardMaterial({ color: "#241f4d", emissive: col(PAL.lav), emissiveIntensity: 1.2, metalness: 0.4, roughness: 0.3 })); m.position.x = cx; S.g.add(m); return m; };
  bowl(-4.4); bowl(4.4);
  const b1 = mkBall(0.22, PAL.orange), b2 = mkBall(0.22, PAL.purple); S.g.add(b1.group, b2.group);
  const lA = new Label("learning rate too large", { h: 0.7, aspect: 6, color: PAL.orange, glow: 12 }).at(-4.4, 4.2, 0), lB = new Label("learning rate too small", { h: 0.7, aspect: 6, color: PAL.purple, glow: 12 }).at(4.4, 4.2, 0), lm = new Label("valley", { h: 0.5, aspect: 3, color: PAL.cream, weight: 600, glow: 0 }).at(0, -2.4, 0); S.g.add(lA.sprite, lB.sprite);
  void lm;
  const tL = A.w("too large"), tS = A.w("too small");
  const xs = (f: number, n: number) => { let x = 0.9; const out = [x]; for (let i = 0; i < n; i++) { x = x * f; out.push(Math.max(-3.1, Math.min(3.1, x))); } return out; };
  const big = xs(-1.18, 14), small = xs(0.92, 30);
  const at = (arr: number[], s: number) => { const i = Math.min(arr.length - 2, Math.floor(s)), f = smooth(s - i); return arr[i] + (arr[i + 1] - arr[i]) * (s >= arr.length - 1 ? 0 : f); };
  return {
    group: S.g,
    cam: [cam(0, [0, 2.0, 16], [0, 1.0, 0], 30, 0), cam(4.4, [-1.4, 1.6, 14.5], [0, 1.2, 0], 30, 1), cam(8, [1.4, 1.8, 14], [0, 1.2, 0], 30, 0)],
    update: (t, abs) => {
      S.tick(abs); const sA = Math.max(0, (t - tL + 0.2) / 0.55), sB = Math.max(0, (t - tS - 0.2) / 0.28);
      const xa = at(big, Math.min(sA, big.length - 1)), xb = at(small, Math.min(sB, small.length - 1));
      b1.group.position.set(-4.4 + xa, 0.42 * xa * xa - 1.5 + 0.28, 0.1); b2.group.position.set(4.4 + xb, 0.42 * xb * xb - 1.5 + 0.28, 0.1);
      lA.show(pop(t, tL - 0.1, 0.5)); lB.show(pop(t, tS, 0.5));
    },
  };
};

export const dial005: B = (ctx, a) => {
  const S = stageOf(ctx, ENV.task); const A = anch(ctx, a);
  const d = mkDial(1.9, PAL.orange); d.group.position.set(1.2, -0.2, 0); S.g.add(d.group);
  const lv = new Label(fmt(LR, 2), { h: 3.0, aspect: 1.8, color: PAL.cream, glow: 40 }).at(1.2, 3.1, 0.3), ln = new Label("learning rate", { h: 0.7, aspect: 4, color: PAL.orange, glow: 14 }).at(1.2, 4.3, 0.3); S.g.add(lv.sprite, ln.sprite);
  const tR = A.w("five hundredths");
  return {
    group: S.g,
    cam: [cam(0, [-0.5, 1.2, 13.5], [0, 1.0, 0], 30, 0), cam(3.9, [0.4, 1.0, 11.8], [0.2, 1.0, 0], 30, 0)],
    update: (t, abs) => { S.tick(abs); const k = easeOutBack(inv(0.2, 1.6, t), 2.4); d.angle(0.04 + (2.6 - 0.04) * (1 - Math.min(1, k)) * (1 - ramp(t, 1.6, 1.7)) + 0.3 * LR); d.glow(0.5 + 0.7 * pulseAt(t, tR + 0.4, 0.4)); lv.show(pop(t, tR + 0.1, 0.6)); ln.show(pop(t, 0.5, 0.6)); },
  };
};
void clamp; void SZ; void grads; void G0; void W2; void F1; void F2; void mkNode; void mkCable; void wx; void easeOutBack;
