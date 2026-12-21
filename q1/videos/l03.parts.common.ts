import * as THREE from "three";
import type { ShotCtx, ShotInstance } from "../kit/types";
import { Env, Label, PAL, V, mkCable, mkDial, mkNode } from "../kit/props/film-l03-kit";

export type B = (ctx: ShotCtx, a: number, b: number) => ShotInstance;
/** word anchors relative to shot start `a` (shot-local seconds) */
export const anch = (ctx: ShotCtx, a: number) => ({
  w: (p: string, n = 0) => ctx.T.find(p, n).s - a,
  e: (p: string, n = 0) => ctx.T.find(p, n).e - a,
});

export const ENV: Record<string, Env> = {
  void: { bg: "#07060d", fog: ["#07060d", 12, 46], motes: [110, PAL.purple, 4, 0.045], moteSpread: [30, 16, 30], accent: PAL.purple },
  task: { bg: "#0a0820", fog: ["#0a0820", 14, 48], floorY: -2.3, line: "#5148a8", motes: [90, PAL.lav, 8, 0.05], accent: PAL.purple },
  lab: { bg: "#0b0a18", fog: ["#0b0a18", 16, 50], floorY: -2.6, line: "#8e92ff", motes: [80, PAL.lav, 12, 0.045], accent: PAL.purple },
  paper: { bg: "#0e0d12", fog: ["#0e0d12", 16, 52], floorY: -2.6, line: "#b9b199", motes: [60, PAL.cream, 14, 0.04], accent: PAL.orange },
  loss: { bg: "#140a10", fog: ["#140a10", 14, 46], floorY: -2.4, line: "#ff9a7a", motes: [70, PAL.soft, 16, 0.05], accent: PAL.orange },
  land: { dim: 0.55, bg: "#0b0820", fog: ["#0b0820", 9, 30], motes: [90, PAL.lav, 18, 0.05], moteSpread: [24, 8, 24], accent: PAL.orange },
  blame: { bg: "#120807", fog: ["#120807", 14, 44], floorY: -2.6, line: "#b8452a", motes: [90, PAL.orange, 20, 0.05], accent: PAL.orange },
  scale: { bg: "#06050c", fog: ["#06050c", 18, 70], motes: [160, PAL.lav, 22, 0.05], moteSpread: [40, 22, 40], accent: PAL.purple },
};

/** the tiny network: input -> hidden -> output with two weights */
export function mkRig(hex = PAL.purple) {
  const g = new THREE.Group();
  const P = [V(-5, 0, 0), V(0, 0, 0), V(5, 0, 0)];
  const nodes = P.map((p) => { const n = mkNode(0.55, hex); n.place(p.x, p.y, p.z); g.add(n.group); return n; });
  const c1 = mkCable(P[0], P[1], 0.09, hex, 3), c2 = mkCable(P[1], P[2], 0.09, hex, 3); g.add(c1.group, c2.group);
  const d1 = mkDial(0.62, hex), d2 = mkDial(0.62, hex); d1.group.position.set(-2.5, 1.55, 0); d2.group.position.set(2.5, 1.55, 0); g.add(d1.group, d2.group);
  const names = ["input", "hidden", "output"].map((s, i) => { const l = new Label(s, { h: 0.5, color: PAL.lav, weight: 700, glow: 8 }); l.at(P[i].x, -1.15, 0); g.add(l.sprite); return l; });
  const vals = P.map((p) => { const l = new Label("", { h: 0.8, aspect: 3, color: PAL.cream }); l.at(p.x, 1.25, 0); g.add(l.sprite); return l; });
  const wl = [c1, c2].map((c, i) => { const l = new Label(i ? "w\u2082" : "w\u2081", { h: 0.7, aspect: 3, color: PAL.lav }); l.at(c.at(0.5).x, 0.55, 0.2); g.add(l.sprite); return l; });
  return { g, nodes, c1, c2, d1, d2, names, vals, wl, P };
}
export type Rig = ReturnType<typeof mkRig>;
