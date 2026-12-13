import * as THREE from "three";
import { cue, sceneInfo } from "../config";
import { clamp, smooth } from "../../../../components/core/math";
import { makeEarth } from "../kit/earth";
import { addRig } from "../kit/light";
import { shot } from "../kit/shots";
import type { Ctx, SceneModule, Shot, Vec3 } from "../kit/types";
import { buildDataCenter, UPLINK_CUT } from "./net_dc";
import { buildSea, seaCableZ, seaH } from "./net_sea";
import { buildDevices, buildSpace } from "./net_space";

type Env = "space" | "under" | "beach" | "dc" | "dev";
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** s5 — The Global Network: Earth → seabed cable → landing station → data centre → Earth links die → devices go quiet. */
export function buildS5(ctx: Ctx): SceneModule {
  const si = sceneInfo("s5");
  const group = new THREE.Group();
  const rig = addRig(group, { key: 0xfff0dc, keyI: 2.4, dir: [-6, 2.5, -3.5], sky: 0x35568f, ground: 0x04060c, fillI: 0.3, amb: 0.05, quality: ctx.quality, extent: 10 });

  // ---------- cues (global seconds) ----------
  const T_UNDERSEA = cue("s5", "Undersea");
  const T_NETWORK = cue("s5", "enormous");
  const T_INFRA = cue("s5", "communication");
  const T_INFO = cue("s5", "information");
  const T_WITHOUT = cue("s5", "Without");
  const T_COMPUTERS = cue("s5", "computers");
  const T_BILLIONS = cue("s5", "billions");
  const T_CUTOFF = cue("s5", "cut");
  const T_END = si.b;

  // ---------- world offsets (each environment lives far from the others) ----------
  const O_SEA: Vec3 = [200, 0, 0], O_DC: Vec3 = [0, 0, -150], O_DEV: Vec3 = [0, 0, 150];

  // space / Earth
  const space = buildSpace();
  const earth = makeEarth({ arcs: 100, seed: 7 });
  const earthWrap = new THREE.Group();
  earthWrap.rotation.z = 0.32;
  earthWrap.add(earth.group);
  const spaceG = new THREE.Group();
  spaceG.add(space.group, earthWrap);
  group.add(spaceG);

  const sea = buildSea(); sea.group.position.set(...O_SEA); group.add(sea.group);
  const dc = buildDataCenter(); dc.group.position.set(...O_DC); group.add(dc.group);
  const devT0 = T_BILLIONS + 1.0, devT1 = T_END - 0.7;
  const dev = buildDevices(devT0, devT1); dev.group.position.set(...O_DEV); group.add(dev.group);

  // ---------- shots ----------
  const earthOrbit = (a: number, b: number, az0: number, az1: number, r0: number, r1: number, y0: number, y1: number, fov: number, n = 4): Shot => ({
    name: `earth-${a.toFixed(1)}`, a, b, focus: r0, aperture: 0,
    keys: Array.from({ length: n }, (_, i) => {
      const u = i / (n - 1), az = az0 + (az1 - az0) * u, r = r0 + (r1 - r0) * u, y = y0 + (y1 - y0) * u;
      return { t: a + (b - a) * u, p: [Math.sin(az) * r, y, Math.cos(az) * r] as Vec3, l: [0, 0, 0] as Vec3, fov, v: 0.7 };
    }),
  });
  const T = [si.a, T_NETWORK - 0.3, T_UNDERSEA, T_INFRA, 127.5, T_WITHOUT, 132.78, T_BILLIONS - 0.2, T_END];
  const shots: Shot[] = [
    { ...earthOrbit(T[0], T[1], -0.75, -0.2, 6.4, 5.4, 1.0, 0.6, 28), name: "earth-wide" },
    { ...earthOrbit(T[1], T[2], 0.25, 0.7, 3.9, 3.2, 0.35, 0.1, 30), name: "earth-network" },
    {
      name: "seabed-cable", a: T[2], b: T[3], aperture: 0.03, focus: add(O_SEA, [-9.5, seaH(-9.5, seaCableZ(-9.5)) + 0.1, seaCableZ(-9.5)]), focusB: add(O_SEA, [2, seaH(2, seaCableZ(2)) + 0.1, seaCableZ(2)]),
      keys: [
        { t: T[2], p: add(O_SEA, [-4.2, seaH(-4.2, 1.6) + 0.9, 1.9]), l: add(O_SEA, [-12.0, -1.2, 2.8]), fov: 44, v: 0.5 },
        { t: T[3], p: add(O_SEA, [-1.5, seaH(-1.5, 0.9) + 0.7, 0.9]), l: add(O_SEA, [5.5, seaH(5.5, 0) + 0.2, 0.3]), fov: 44, v: 0.5 },
      ],
    },
    {
      name: "landing-station", a: T[3], b: T[4], aperture: 0.025, focus: add(O_SEA, [17.5, 1.2, 0.2]),
      keys: [
        { t: T[3], p: add(O_SEA, [6.2, 1.2, 6.2]), l: add(O_SEA, [15.5, 1.0, 0.3]), fov: 36, v: 0.5 },
        { t: T[4], p: add(O_SEA, [9.4, 1.0, 5.2]), l: add(O_SEA, [16.2, 1.0, 0.2]), fov: 36, v: 0.5 },
      ],
    },
    {
      name: "datacenter-dolly", a: T[4], b: T[5], aperture: 0.03, focus: add(O_DC, [0, 0.9, -6]), focusB: add(O_DC, [-0.3, 0.95, -7.0]),
      keys: [
        { t: T[4], p: add(O_DC, [0.38, 0.95, 2.4]), l: add(O_DC, [0, 0.85, -9]), fov: 40, v: 0.9 },
        { t: (T[4] + T[5]) / 2, p: add(O_DC, [0.4, 0.9, -1.8]), l: add(O_DC, [0, 0.9, -9.5]), fov: 40, v: 0.9 },
        { t: T[5], p: add(O_DC, [0.4, 0.9, -4.8]), l: add(O_DC, [0, 1.0, -11.5]), fov: 40, v: 0.5 },
      ],
    },
    { ...earthOrbit(T[5], T[6], -0.15, 0.35, 4.0, 3.5, 0.2, 0.35, 30), name: "links-fade" },
    {
      name: "racks-keep-running", a: T[6], b: T[7], aperture: 0.045, focus: add(O_DC, [-0.3, 1.0, -7.0]),
      keys: [
        { t: T[6], p: add(O_DC, [0.42, 0.75, -3.5]), l: add(O_DC, [-0.3, 1.0, -7.0]), fov: 38, v: 0.5 },
        { t: T[7], p: add(O_DC, [0.46, 0.8, -4.3]), l: add(O_DC, [-0.3, 1.0, -7.1]), fov: 38, v: 0.5 },
      ],
    },
    {
      name: "devices-quiet", a: T[7], b: T[8], aperture: 0, grade: { bloom: 0.55 },
      keys: [
        { t: T[7], p: add(O_DEV, [0, 15, 14]), l: add(O_DEV, [0, 0, -1]), fov: 40, v: 0.6 },
        { t: T[8], p: add(O_DEV, [0, 27, 21]), l: add(O_DEV, [0, 0, -1.5]), fov: 40, v: 0.6 },
      ],
    },
  ];
  void shot;

  // ---------- per-environment lighting ----------
  const envOf = (t: number): Env => { const s = shots.filter((x) => t >= x.a - 1e-6).pop() ?? shots[0]; return ({ "earth-wide": "space", "earth-network": "space", "seabed-cable": "under", "landing-station": "beach", "datacenter-dolly": "dc", "links-fade": "space", "racks-keep-running": "dc", "devices-quiet": "dev" } as Record<string, Env>)[s.name]; };
  const L: Record<Env, { key: number; ki: number; tgt: Vec3; dir: Vec3; sky: number; gnd: number; fi: number; amb: number; ptc: number }> = {
    space: { key: 0xfff0dc, ki: 2.6, tgt: [0, 0, 0], dir: [-6, 2.5, -3.5], sky: 0x35568f, gnd: 0x04060c, fi: 0.3, amb: 0.05, ptc: 0 },
    under: { key: 0x86cfe8, ki: 2.6, tgt: add(O_SEA, [-2, -3, 0]), dir: [-3, 12, 3], sky: 0x2a7a96, gnd: 0x0b2535, fi: 1.25, amb: 0.2, ptc: 1 },
    beach: { key: 0x8fa8e6, ki: 1.7, tgt: add(O_SEA, [13, 0, 0]), dir: [-8, 8, 6], sky: 0x40548f, gnd: 0x2a2a30, fi: 0.8, amb: 0.1, ptc: 2 },
    dc: { key: 0xbfd4ff, ki: 0.9, tgt: add(O_DC, [0, 0, -4]), dir: [1.5, 9, 2], sky: 0x5a80c8, gnd: 0x1b2230, fi: 1.05, amb: 0.14, ptc: 3 },
    dev: { key: 0x000000, ki: 0, tgt: add(O_DEV, [0, 0, 0]), dir: [0, 8, 2], sky: 0x000000, gnd: 0x000000, fi: 0, amb: 0, ptc: 0 },
  };
  const spaceKey = new THREE.Color(), tmp = new THREE.Color();
  void spaceKey; void tmp;

  const alive = (t: number) => {
    const grow = 0.1 + 0.9 * smooth(clamp((t - (si.a + 0.6)) / 3.8));
    const kill = smooth(clamp((t - (T_WITHOUT + 0.1)) / 1.9));
    return grow * (1 - kill);
  };

  return {
    id: "s5", a: si.a, b: si.b, group, background: 0x03060d,
    shots,
    grade(t, g) {
      g.vignette = 0.34; g.bloom = envOf(t) === "dc" ? 0.3 : envOf(t) === "space" ? 0.4 : 0.3;
      g.exposure = envOf(t) === "under" ? 1.05 : 1;
    },
    update(t: number) {
      const env = envOf(t);
      // keep neighbouring environments visible a hair past their cut so a motion-blur sub-sample never sees an empty world
      const near = (e: Env) => env === e;
      spaceG.visible = near("space");
      sea.group.visible = near("under") || near("beach");
      sea.under.visible = near("under");
      sea.above.visible = near("beach");
      dc.group.visible = near("dc");
      dev.group.visible = near("dev");
      // lighting
      const l = L[env];
      rig.key.color.setHex(l.key); rig.key.intensity = l.ki;
      rig.key.target.position.set(...l.tgt);
      rig.key.position.set(l.tgt[0] + l.dir[0], l.tgt[1] + l.dir[1], l.tgt[2] + l.dir[2]);
      rig.fill.color.setHex(l.sky); rig.fill.groundColor.setHex(l.gnd); rig.fill.intensity = l.fi; rig.amb.intensity = l.amb;
      dc.lights.forEach((p) => (p.intensity = env === "dc" ? 3.0 : 0));
      sea.lights[0].intensity = env === "beach" ? 2.6 : 0;
      sea.lights[1].intensity = env === "under" ? 2.4 : 0;
      // Earth
      if (spaceG.visible) {
        space.update(t);
        earth.update(t, { alive: alive(t), glow: 1.7, spin: 0, tilt: 0 });
        earth.group.rotation.y = -0.5 + 0.045 * (t - si.a);
      }
      if (sea.group.visible) sea.update(t);
      if (dc.group.visible) { dc.update(t); dc.poseTech(t); }
      if (dev.group.visible) dev.update(t);
      void T_INFO; void T_COMPUTERS; void T_CUTOFF; void UPLINK_CUT;
    },
    dispose() { earth.dispose(); },
  };
}
