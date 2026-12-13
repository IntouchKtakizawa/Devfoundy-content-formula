import * as THREE from "three";
import { Actor, actorHead, makeNPC, Walk, type ActorState, type ExprName, type Look } from "../kit/character";
import { makePhone, type PhoneScreen } from "../kit/props";
import { mulberry32 } from "../../../../components/core/math";
import { PV } from "./city_street";

/** an actor plus (optionally) a phone that follows the right (or left) hand and faces the head. Pure in t. */
export class Person {
  readonly phone: ReturnType<typeof makePhone> | null;
  private kind: PhoneScreen;
  private holder: THREE.Object3D | null = null;
  constructor(readonly a: Actor, screen: PhoneScreen | null, private hand: "R" | "L" = "R", prop?: THREE.Object3D, private face = true) {
    this.phone = screen ? makePhone(screen) : null;
    this.kind = screen ?? "off";
    if (this.phone) this.phone.group.scale.setScalar(1.35);
    this.holder = this.phone?.group ?? prop ?? null;
    if (this.holder) a.root.add(this.holder);
  }
  setScreen(k: PhoneScreen) { if (this.phone && k !== this.kind) { this.phone.set(k); this.kind = k; } }
  pose(t: number, s: ActorState) {
    this.a.update(t, s);
    if (!this.holder) return;
    this.holder.visible = this.a.root.visible;
    const h = (this.hand === "R" ? this.a.handR : this.a.handL).position;
    this.holder.position.set(h.x, h.y + 0.03, h.z + 0.03);
    if (this.face) { const hd = actorHead(this.a); this.holder.lookAt(hd[0], hd[1] - 0.05, hd[2]); }
  }
}

export const kid = (seed: number, o: Partial<Look> = {}) => makeNPC(seed, { height: 0.82, headScale: 1.08, accessory: [], ...o });

/** a pedestrian that walks a path (planted feet) looking at a dead phone, and keeps looking at it after arriving */
export function phoneWalker(p: Person, walk: Walk, o: { y?: number; expr?: Partial<Record<ExprName, number>>; lookAhead?: boolean } = {}) {
  return (t: number) => {
    const w = walk.at(t);
    const pos: [number, number, number] = [w.pos[0], o.y ?? PV, w.pos[2]];
    const fwd: [number, number, number] = [pos[0] + Math.sin(w.yaw) * 0.3, 0.72, pos[2] + Math.cos(w.yaw) * 0.3];
    p.pose(t, { ...w, pos, armL: { pose: "swing" }, armR: { pose: "phoneRead" }, look: fwd, expr: o.expr ?? { confused: 0.7 }, headYaw: Math.sin(t * 0.8 + walk.pts[0][0]) * 0.1 });
  };
}

/** deterministic idle fidget amount in [0,1] */
export const fidget = (t: number, seed: number) => Math.max(0, Math.sin(t * 0.9 + seed * 2.3) * Math.sin(t * 0.37 + seed)) ;

export { makeNPC, Walk, PV, mulberry32, THREE };
