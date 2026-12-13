import * as THREE from "three";
import { cue, FPS, sceneInfo } from "../config";
import { Actor, ALEX, makeNPC, Walk, turnTo } from "../kit/character";
import { addRig } from "../kit/light";
import { box, cyl, mat } from "../kit/materials";
import { shot } from "../kit/shots";
import type { Ctx, SceneModule, Shot } from "../kit/types";
import { clamp, lerp, smooth } from "../../../../components/core/math";
import { buildStreet, DAY, FACE, makeBike, PV } from "./city_street";
import { Person, kid, phoneWalker } from "./city_people";
import type { PhoneScreen } from "../kit/props";

type V3 = [number, number, number];

/** s3 — The Disconnected City: dead phones, frozen calls, a stuck rider, and traffic lights that keep cycling. */
export function buildS3(ctx: Ctx): SceneModule {
  const si = sceneInfo("s3");
  const group = new THREE.Group();
  const rig = addRig(group, { key: 0xe9eef5, keyI: 1.9, dir: [-8, 14, 9], sky: 0xbfcbda, ground: 0x6e6a66, fillI: 1.2, amb: 0.1, quality: ctx.quality, extent: 15 });
  // EW lights go green at t=85.4 ("keep changing"); red for the whole GPS beat
  const street = buildStreet(group, DAY, { seed: 3, phase: 16 - (85.4 % 16), heroT: 80.5 });

  // ---------------------------------------------------------------- crowd
  const updaters: ((t: number) => void)[] = [];
  const add = (p: Person) => { group.add(p.a.root); return p; };
  const glance = (t: number, seed: number) => smooth(clamp(Math.sin(t * 0.55 + seed * 5.1) * 2.2 - 0.9));
  type RO = { ear?: boolean; hips?: boolean; shrug?: boolean; expr?: Parameters<Actor["update"]>[1] extends infer S ? S extends { expr?: infer E } ? E : never : never };
  const reader = (seed: number, x: number, z: number, yaw: number, screen: PhoneScreen, o: RO = {}, look: Partial<Parameters<typeof makeNPC>[1]> = {}) => {
    const p = add(new Person(makeNPC(seed, look), o.ear ? null : screen));
    const sx = Math.sin(yaw), cz = Math.cos(yaw);
    const away: V3 = [x + sx * 3 + Math.cos(yaw) * (seed % 2 ? 2 : -2), 1.4, z + cz * 3];
    updaters.push((t) => {
      const u = glance(t, seed);
      const down: V3 = [x + sx * 0.26, 0.72, z + cz * 0.26];
      const look2: V3 = [lerp(down[0], away[0], u), lerp(down[1], away[1], u), lerp(down[2], away[2], u)];
      p.pose(t, { pos: [x, PV, z], yaw: yaw + Math.sin(t * 0.35 + seed) * 0.1, armR: { pose: o.ear ? "ear" : "phoneRead" }, armL: { pose: o.shrug ? "shrug" : o.hips ? "hips" : "rest" }, look: look2, expr: o.expr ?? { confused: 0.65, worry: 0.2 }, headTilt: Math.sin(t * 0.5 + seed) * 0.05 });
    });
    return p;
  };
  // far pavement (z<0) and near pavement (z>0)
  reader(101, -18.2, -3.0, 0.4, "nosignal");
  reader(102, -11.6, -3.3, -0.3, "error", { hips: true });
  reader(103, -10.6, -3.1, 0.25, "loading");
  reader(104, 5.2, -3.2, 0.0, "maps-blank", { shrug: true });
  reader(105, 10.4, -3.0, -0.4, "chat-failed", { expr: { frustrated: 0.5, worry: 0.2 } });
  reader(106, 13.0, -3.3, 0.35, "nosignal", { ear: true, expr: { frown: 0.5, worry: 0.3 } });
  reader(107, 21.5, -3.1, 0.1, "error");
  reader(108, -15.7, 3.1, Math.PI + 0.3, "nosignal");
  reader(109, -10.8, 3.3, Math.PI - 0.4, "chat-failed", { hips: true });
  reader(110, -4.2, 3.4, Math.PI + 0.2, "loading");
  reader(111, 4.9, 3.2, Math.PI - 0.2, "error", { shrug: true });
  reader(112, 11.0, 3.4, Math.PI + 0.5, "nosignal", { ear: true, expr: { frown: 0.5 } });
  reader(113, 17.5, 3.0, Math.PI - 0.1, "maps-blank");
  reader(114, 3.4, -9.0, 0.2, "nosignal"); // cross street, far
  reader(115, -3.3, -14.0, -0.3, "error");
  // two friends comparing dead phones
  {
    const a = add(new Person(makeNPC(120, { hair: "bun" }), "nosignal")), b = add(new Person(makeNPC(121, { hair: "short" }), "error", "L"));
    const x = -21.5, z = -3.1;
    updaters.push((t) => {
      const k = Math.sin(t * 2.4) * 0.5 + 0.5;
      a.pose(t, { pos: [x, PV, z], yaw: 1.1, armR: { pose: "phone" }, armL: { pose: "rest" }, look: [x + 0.7, 0.9, z + 0.05], expr: { confused: 0.6 }, talk: 0.7 * k });
      b.pose(t, { pos: [x + 0.8, PV, z + 0.05], yaw: -1.1, armL: { pose: "phone" }, armR: { pose: "shrug" }, look: [x + 0.2, 0.9, z], expr: { worry: 0.5, confused: 0.4 }, talk: 0.5 * (1 - k) });
    });
  }
  // walkers
  const walkers: [number, Walk][] = [
    [131, new Walk([[-25.5, -3.0], [-16.5, -3.0]], 58, 0.62, 0.4)],
    [132, new Walk([[23, 3.2], [8, 3.2]], 60, 0.68, 0.4)],
    [133, new Walk([[15, -3.3], [6.5, -3.3]], 63, 0.6, 0.4)],
    [134, new Walk([[-24, 3.2], [-13.5, 3.2]], 59, 0.6, 0.4)],
  ];
  walkers.forEach(([seed, w], i) => { const p = add(new Person(makeNPC(seed), (["nosignal", "error", "loading", "maps-blank"] as PhoneScreen[])[i])); updaters.push(phoneWalker(p, w)); });
  // people waiting to cross (light is red for them) at the near-left corner
  [[3.4, 2.7, Math.PI], [4.1, 3.0, Math.PI - 0.4]].forEach(([x, z, yaw], i) => reader(140 + i, x, z, yaw, i ? "nosignal" : "error", { hips: !!i }));

  // ---------------------------------------------------------------- Alex
  const alexP = add(new Person(new Actor(ALEX, 1), "nosignal"));
  const alexWalk = new Walk([[-19, -3.3], [-8.9, -3.3]], 61, 0.7, 0.5);
  const tSat = cue("s3", "Satellite");
  updaters.push((t) => {
    const w = alexWalk.at(t), pos: V3 = [w.pos[0], PV, w.pos[2]];
    const arrived = w.speed < 0.05 && t > alexWalk.t1 - 1;
    const down: V3 = [pos[0] + Math.sin(w.yaw) * 0.26, 0.72, pos[2] + Math.cos(w.yaw) * 0.26];
    const yaw = arrived ? turnTo(w.yaw, 0.35, (t - alexWalk.t1 + 1) / 1.2) : w.yaw;
    alexP.setScreen(t >= tSat ? "offline-map" : "nosignal");
    const happy = smooth(clamp((t - tSat - 0.3) / 0.8));
    alexP.pose(t, { ...w, pos, yaw, armL: { pose: arrived ? "hips" : "swing" }, armR: { pose: "phoneRead" }, look: down, expr: { confused: 0.6 * (1 - happy), smile: 0.8 * happy }, headYaw: Math.sin(t * 0.7) * 0.08 * (1 - happy) });
  });

  // ---------------------------------------------------------------- delivery rider at the library corner
  const rider = add(new Person(makeNPC(150, { top: "hoodie", topColor: "#e8423a", accessory: ["backpack"], hair: "short", skin: "#d29a6a" }), "maps-blank"));
  const bike = makeBike("#2a2d33"); bike.scale.setScalar(1.2); bike.position.set(-4.7, PV, -3.7); bike.rotation.y = 0.12; group.add(bike);
  const bag = box([0.34, 0.3, 0.32], mat("#e8423a", { rough: 0.5 }), [-0.44, 0.78, 0]); bike.add(bag);
  bike.add(box([0.3, 0.03, 0.3], mat("#2a2d33"), [-0.44, 0.61, 0], false));
  updaters.push((t) => {
    const x = -5.7, z = -3.0, g1 = glance(t, 3.3), g2 = Math.sin(t * 0.6 + 1.0);
    const down: V3 = [x + 0.05, 0.75, z + 0.27], around: V3 = [x + 2.5 * g2, 1.2, z + 3.5];
    rider.pose(t, { pos: [x, PV, z], yaw: 0.25, armR: { pose: "phoneRead" }, armL: { pose: "headScratch" }, look: [lerp(down[0], around[0], g1), lerp(down[1], around[1], g1), lerp(down[2], around[2], g1)], expr: { confused: 0.6, frustrated: 0.4 }, headTilt: 0.06 });
  });

  // ---------------------------------------------------------------- parent + kid on the bench with a dead lesson tab
  {
    const pa = add(new Person(makeNPC(160, { hair: "long", top: "coat", topColor: "#5d6f8f" }), null));
    const ch = new Person(kid(161, { hair: "pony", top: "hoodie", topColor: "#3f9a6b" }), "loading");
    group.add(ch.a.root);
    ch.phone!.group.scale.setScalar(2.6);
    const bx = -14, bz = -3.2;
    updaters.push((t) => {
      pa.pose(t, { pos: [bx - 0.42, PV, bz], yaw: 0.25, sit: 1, seatH: 0.3, armL: { pose: "cross" }, armR: { pose: "hold" }, look: [bx + 0.2, 0.55, bz + 0.3], expr: { worry: 0.4 }, talk: 0 });
      ch.pose(t, { pos: [bx + 0.3, PV, bz], yaw: -0.2, sit: 1, seatH: 0.3 / 0.82, armR: { pose: "phoneRead" }, armL: { pose: "hold" }, look: [bx + 0.25, 0.45, bz + 0.35], expr: { sad: 0.6 }, headPitch: 0.1 });
    });
  }

  // ---------------------------------------------------------------- inside the facades: classroom + two offices
  {
    const cls = street.rooms["F3-classroom"], doc = street.rooms["F4-officeDoc"], call = street.rooms["F4-officeCall"];
    const kids: Person[] = [0, 1, 2].map((i) => { const k = new Person(kid(170 + i, { hair: (["bun", "short", "curly"] as const)[i], topColor: ["#d9a431", "#c9473e", "#3b6ea5"][i] }), null); group.add(k.a.root); return k; });
    const teacher = add(new Person(makeNPC(175, { hair: "bun", top: "shirt", topColor: "#7a4f8a" }), null));
    updaters.push((t) => {
      cls.seat.forEach((s, i) => {
        const w = cls.toWorld(s[0] + 0.07, 0, s[2]);
        kids[i].pose(t, { pos: w, yaw: cls.yawFor(-Math.PI / 2), sit: 1, seatH: 0.3 / 0.82, armL: { pose: "hold" }, armR: { pose: "hold" }, look: cls.toWorld(-1.6, 0.9, s[2]), expr: { confused: 0.5, sad: 0.2 }, headPitch: 0.05, talk: 0 });
      });
      teacher.pose(t, { pos: cls.toWorld(-1.1, 0, -2.9), yaw: cls.yawFor(Math.PI / 2 - 0.3), armL: { pose: "hips" }, armR: { pose: "shrug" }, look: cls.toWorld(-1.6, 0.9, -1.9), expr: { worry: 0.5 }, talk: 0 });
    });
    const clerk = add(new Person(makeNPC(180, { hair: "short", top: "shirt", topColor: "#4a6fa5", accessory: ["glasses"] }), null));
    const boss = add(new Person(makeNPC(181, { hair: "side", top: "blazer", topColor: "#3a3f4f" }), null));
    updaters.push((t) => {
      const s = doc.seat[0];
      clerk.pose(t, { pos: doc.toWorld(s[0] + 0.07, 0, s[2]), yaw: doc.yawFor(-Math.PI / 2), sit: 1, seatH: 0.3, armL: { pose: "headScratch" }, armR: { pose: "type" }, look: doc.toWorld(-1.6, 0.9, -1.1), expr: { frustrated: 0.6 }, lean: 0.05 });
      const s2 = call.seat[0];
      boss.pose(t, { pos: call.toWorld(s2[0] + 0.07, 0, s2[2]), yaw: call.yawFor(-Math.PI / 2), sit: 1, seatH: 0.3, armL: { pose: "hold" }, armR: { pose: "shrug" }, look: call.toWorld(-1.6, 0.9, -1.1), expr: { worry: 0.4, confused: 0.4 }, talk: 0.3 * (Math.sin(t * 3) * 0.5 + 0.5) });
    });
  }

  // ---------------------------------------------------------------- driver in the open cab (GPS dash works)
  const driver = add(new Person(makeNPC(190, { hair: "curly", top: "tee", topColor: "#2f8f9d", accessory: ["glasses"] }), null));
  updaters.push((t) => {
    const h = street.hero.position;
    driver.pose(t, { pos: [h.x - 0.1, 0.13, h.z + 0.22], yaw: Math.PI / 2, sit: 1, seatH: 0.3, armL: { pose: "hold" }, armR: { pose: "hold" }, look: [h.x + 0.55, 0.95, h.z - 0.1], expr: { smile: 0.5 }, headYaw: 0 });
  });

  // ---------------------------------------------------------------- shots
  const T = { a: si.a, b: si.b, s2: cue("s3", "routine") - 0.7, s3: cue("s3", "Online") - 0.2, s4: cue("s3", "classrooms"), s5: cue("s3", "delivery"), s6: cue("s3", "Satellite") - 0.2, s7: cue("s3", "traffic") - 0.2, s8: cue("s3", "internet") - 0.8 };
  const kx = (p: V3, l: V3, t: number, fov = 32, v = 0.6) => ({ t, p, l, fov, v });
  const shots: Shot[] = [
    { name: "city-wide", a: T.a, b: T.s2, keys: [kx([2.6, 5.4, 17.5], [-0.8, 1.6, -2.5], T.a, 34), kx([1.0, 3.1, 12.5], [-1.2, 1.2, -2.5], T.s2, 34)], focus: [0, 1, -2], aperture: 0.012 },
    { name: "crowd-track", a: T.s2, b: T.s3, keys: [kx([-22, 1.8, 2.6], [-17.5, 0.9, -3.2], T.s2, 36), kx([-14, 1.8, 2.6], [-11.5, 0.9, -3.2], T.s3, 36)], focus: 6.3, aperture: 0.03 },
    { name: "rider-maps-tilt", a: T.s3, b: T.s4, keys: [kx([-2.4, 1.7, 2.3], [-5.7, 0.95, -3.1], T.s3, 28), kx([-2.4, 1.8, 2.3], [-5.7, 1.0, -3.1], T.s3 + 1.4, 28, 0.1), kx([-1.8, 2.6, 2.6], [-6.4, 5.2, -5.8], T.s3 + 2.55, 34, 0.3), kx([-1.8, 2.7, 2.6], [-6.4, 5.25, -5.8], T.s4, 34, 0)], focus: [-5.7, 1, -3.1], focusB: [-6.4, 5.2, -5.8], aperture: 0.03 },
    { name: "classroom-then-call", a: T.s4, b: T.s5, keys: [kx([-6.5, 3.7, 2.2], [-11.6, 3.5, -5.8], T.s4, 32), kx([-6.5, 3.8, 2.2], [-11.2, 3.7, -5.8], T.s4 + 1.0, 32, 0.2), kx([-3.2, 5.4, 2.4], [-6.65, 6.9, -5.8], T.s5, 32)], focus: [-11.6, 3.5, -5.8], focusB: [-6.65, 6.9, -5.8], aperture: 0.01 },
    { name: "rider-bench-slide", a: T.s5, b: T.s6, keys: [kx([-1.4, 1.6, 2.4], [-5.6, 1.0, -3.1], T.s5, 36), kx([-6.5, 1.6, 2.4], [-10.5, 0.9, -3.2], T.s5 + 2.4, 36), kx([-10.3, 1.6, 2.4], [-13.9, 0.8, -3.2], T.s6, 34)], focus: 6.5, aperture: 0.03 },
    { name: "gps-then-alex", a: T.s6, b: T.s7, keys: [kx([-2.4, 1.4, 3.3], [-4.9, 1.0, 1.1], T.s6, 28), kx([-3.2, 1.35, 3.0], [-4.9, 1.0, 1.1], T.s6 + 2.0, 24, 0.2), kx([-5.0, 1.5, 2.2], [-8.9, 0.95, -3.3], T.s7, 32)], focus: [-4.9, 1.0, 1.1], focusB: [-8.9, 0.95, -3.3], aperture: 0.035 },
    { name: "traffic-light", a: T.s7, b: T.s8, keys: [kx([-8.2, 2.7, 1.2], [-2.7, 1.75, 2.7], T.s7, 22), kx([-7.0, 2.4, 1.4], [-2.7, 1.75, 2.7], T.s8, 18)], focus: [-2.7, 1.7, 2.7], aperture: 0.03 },
    { name: "city-quiet-pullup", a: T.s8, b: T.b, keys: [kx([-24, 2.0, 1.4], [8, 2.4, -1.5], T.s8, 30), kx([-24, 5.2, 2.6], [8, 2.2, -1.5], T.b, 30)], focus: 22, aperture: 0.008 },
  ];
  const kfocus = (tc: number) => (tc < T.s2 ? [1, 15] : tc < T.s3 ? [-14, 15] : tc < T.s6 ? [-8, 15] : tc < T.s8 ? [-4, 15] : [-6, 17]);

  let lastTc = -1;
  const update = (t: number) => {
    street.update(t);
    for (const u of updaters) u(t);
    const tc = Math.round(t * FPS) / FPS;
    if (tc !== lastTc) { void 0; }
    lastTc = tc;
    const [fx, ext] = kfocus(tc);
    void ext;
    rig.key.target.position.set(fx, 0, 0);
    rig.key.position.set(fx - 8, 14, 9);
  };
  void cyl; void FACE;
  return {
    id: "s3", a: si.a, b: si.b, group, background: 0xb2bfcd, fog: { color: 0xb2bfcd, near: 34, far: 100 },
    shots, update, grade: (_t, g) => { g.exposure = 1.0; g.vignette = 0.3; },
    dispose() {},
  };
}
