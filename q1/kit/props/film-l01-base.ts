// Shared scaffolding for film l01 scenes: shot info, chapter themes, stage builder, camera key helper, narration anchors.
import * as THREE from "three";
import type { CamKey } from "../../../components/core/camera";
import { clamp, inv, smooth } from "../../../components/core/math";
import { motes } from "../stage";
import type { ShotCtx, ShotInstance, Timeline } from "../types";
import { PAL, backdrop, glassFloor, rig } from "./film-l01-chess";

export type Info = { T: Timeline; start: number; end: number; dur: number; o: Record<string, number | string | boolean | number[] | undefined> };
export type Fac = (ctx: ShotCtx, S: Info) => ShotInstance;
export type V3 = [number, number, number];

export const THEMES = {
  void: { top: "#04040a", mid: "#0e1020", bot: "#1b1226", rim: PAL.ember, fill: PAL.periwinkle, ring: PAL.ember, mote: "#8e92ff", mote2: PAL.ember },
  crystal: { top: "#03100f", mid: "#0a2a2c", bot: "#0b171b", rim: PAL.ember, fill: PAL.teal, ring: PAL.teal, mote: PAL.teal, mote2: PAL.gold },
  prune: { top: "#070620", mid: "#0f0f3a", bot: "#0a0a22", rim: PAL.periwinkle, fill: "#6fa0ff", ring: PAL.periwinkle, mote: "#b0b8ff", mote2: PAL.red },
  study: { top: "#120a04", mid: "#2b1a0c", bot: "#100804", rim: PAL.gold, fill: "#ffdca0", ring: PAL.gold, mote: PAL.gold, mote2: PAL.ember },
  lab: { top: "#050918", mid: "#0f1a40", bot: "#070a1a", rim: "#6f7cff", fill: PAL.teal, ring: "#6f7cff", mote: "#9fb4ff", mote2: PAL.gold },
  dawn: { top: "#0f0d24", mid: "#33223d", bot: "#52301f", rim: PAL.gold, fill: "#c9b8ff", ring: PAL.cream, mote: PAL.cream, mote2: PAL.gold },
} as const;
export type ThemeId = keyof typeof THEMES;

/** group + backdrop + glossy floor + lights + drifting motes. Returns the group and a tick(abs) for motes. */
export function stage(ctx: ShotCtx, th: ThemeId, o: { floorY?: number | null; motes?: number; spread?: V3; key?: number; amb?: number; floorR?: number } = {}) {
  const T = THEMES[th]; const g = new THREE.Group();
  g.add(backdrop(T.top, T.mid, T.bot));
  rig(g, { rim: T.rim, fill: T.fill, key: o.key, amb: o.amb });
  if (o.floorY !== null) g.add(glassFloor(ctx.env, o.floorY ?? -0.45, T.ring, o.floorR ?? 70));
  const m = motes(o.motes ?? 140, o.spread ?? [34, 16, 34], T.mote, 11 + th.length, 0.09); m.points.position.y = 4; g.add(m.points);
  const m2 = motes(Math.round((o.motes ?? 140) * 0.35), o.spread ?? [26, 12, 26], T.mote2, 5 + th.length, 0.07); m2.points.position.y = 3; g.add(m2.points);
  return { g, tick: (abs: number) => { m.update(abs); m2.update(abs + 3); }, T };
}

/** camera keys from fractions of the shot duration: [frac, pos, look, fov?, v?] */
export function ck(dur: number, ks: [number, V3, V3, number?, number?][], roll?: (u: number) => number): CamKey[] {
  return ks.map(([u, p, l, fov, v], i) => ({ t: u * dur + (i === ks.length - 1 ? 0.05 : 0), p, l, fov: fov ?? 32, v: v ?? (i === 0 || i === ks.length - 1 ? 0.5 : 1), roll: roll ? roll(u) : 0 }));
}
/** local time (in shot) of sentence i start + off seconds */
export const sAt = (S: Info, i: number, off = 0) => S.T.sentence(i).s - S.start + off;
export const sEnd = (S: Info, i: number) => S.T.sentence(i).e - S.start;
/** local time of a phrase in the narration, falling back to a time inside sentence i */
export function wAt(S: Info, phrase: string, nth: number, fbSentence: number, fbOff: number) {
  try { return S.T.find(phrase, nth).s - S.start; } catch { return sAt(S, fbSentence, fbOff); }
}
/** 0..1 window ramp between local times a and b */
export const ramp = (t: number, a: number, b: number) => smooth(inv(a, b, t));
export const lerpV = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
export { clamp };
export const num = (v: unknown, d: number) => (typeof v === "number" ? v : d);
