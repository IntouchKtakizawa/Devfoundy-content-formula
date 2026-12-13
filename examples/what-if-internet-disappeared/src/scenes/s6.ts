import * as THREE from "three";
import { cue, sceneInfo } from "../config";
import { addRig } from "../kit/light";
import { box } from "../kit/materials";
import { mat } from "../kit/materials";
import { textPlane } from "../kit/props";
import { RD, gradPlane } from "./svc_kit";
import { shot } from "../kit/shots";
import type { Ctx, SceneModule, Shot } from "../kit/types";
import { buildAirport, buildComms, buildHospital } from "./svc_rooms_a";
import { buildBank, buildWarehouse } from "./svc_rooms_b";
import type { Anim, Cast, Room } from "./svc_kit";

/** s6 "Critical Services": five open-front dioramas in a row, one hard cut per narration cue, closing on a pull-back across all five. */
export function buildS6(ctx: Ctx): SceneModule {
  const si = sceneInfo("s6");
  const group = new THREE.Group();
  const rig = addRig(group, { key: 0xf3f6ff, keyI: 2.3, dir: [-2.5, 9, 6.5], sky: 0xd6e2f5, ground: 0x6b7080, fillI: 1.0, amb: 0.12, quality: ctx.quality, extent: 4.2, target: [0, 0.5, 0] });
  const CX = { hosp: -12.6, air: -6.3, comms: 0, wh: 6.3, bank: 12.6 };
  const rooms: Room[] = [buildHospital(CX.hosp), buildAirport(CX.air), buildComms(CX.comms), buildWarehouse(CX.wh), buildBank(CX.bank)];
  const anims: Anim[] = [], cast: Cast[] = [];
  rooms.forEach((r) => { group.add(r.group); anims.push(...r.anim); cast.push(...r.cast); });
  cast.forEach((c) => group.add(c.a.root));

  // dark table the dioramas stand on
  const table = box([80, 0.3, 40], mat("#364253", { rough: 0.45, metal: 0.2, env: 0.6 }), [0, -0.5, 4]); table.castShadow = false; group.add(table);
  group.add(gradPlane(160, 50, "#0b1018", "#2c3b52", [0, 14, -34]));
  // engraved plates on each plinth
  const names: [number, string][] = [[CX.hosp, "HOSPITAL"], [CX.air, "AIRPORT"], [CX.comms, "EMERGENCY RADIO"], [CX.wh, "LOGISTICS"], [CX.bank, "BANK"]];
  names.forEach(([x, n]) => { const p = textPlane(n, 2.0, 0.2, { color: "#dfe6ee", bg: "#222a35", px: 200 }); p.position.set(x, -0.17, RD / 2 + 0.305); group.add(p); });
  // practical lights (4, no shadows): ward desk, airport console, radio desk, bank counter
  const pl = (x: number, y: number, z: number, col: number, i: number) => { const l = new THREE.PointLight(col, i, 5.5, 2); l.position.set(x, y, z); group.add(l); };
  pl(CX.hosp - 0.6, 2.0, 0.6, 0xe8f6ff, 3); pl(CX.air + 1.0, 1.7, 1.2, 0xb4d2ff, 1.6); pl(CX.comms - 1.0, 1.7, 0.9, 0xffd9a0, 3); pl(CX.bank + 0.2, 2.2, 0.9, 0xffe2b0, 1.6);

  // narration cues (scene s6)
  const T = {
    a: si.a, hospitals: cue("s6", "Hospitals"), airports: cue("s6", "airports"), often: cue("s6", "often"), radios: cue("s6", "Radios"),
    paper: cue("s6", "Paper"), networks: cue("s6", "networks"), every: cue("s6", "Every"), not: cue("s6", "Not"), just: cue("s6", "Just"), b: si.b,
  };
  const P = (cx: number, x: number, y: number, z: number): [number, number, number] => [cx + x, y, z];
  const shots: Shot[] = [
    shot("hospital-ward", T.a, T.airports, { p: P(CX.hosp, 0.6, 1.5, 6.4), l: P(CX.hosp, 0.0, 0.95, 0), fov: 34 }, { p: P(CX.hosp, -0.5, 1.2, 3.7), l: P(CX.hosp, -0.9, 1.0, 0.0), fov: 30 }, { focus: P(CX.hosp, -0.9, 1.0, -0.25), focusB: P(CX.hosp, -0.95, 1.1, -0.25), aperture: 0.025 }),
    shot("airport-ops", T.airports, T.often, { p: P(CX.air, 0.2, 1.4, 6.0), l: P(CX.air, 0.8, 1.0, -0.2), fov: 34 }, { p: P(CX.air, 0.8, 1.15, 4.3), l: P(CX.air, 1.6, 0.95, 0.0), fov: 31 }, { focus: P(CX.air, 1.1, 0.95, 0.2), aperture: 0.02 }),
    shot("radio-room", T.often, T.radios, { p: P(CX.comms, 1.0, 1.55, 6.3), l: P(CX.comms, -0.4, 1.0, -0.3), fov: 34 }, { p: P(CX.comms, 0.1, 1.3, 4.2), l: P(CX.comms, -1.0, 1.0, 0.0), fov: 31 }, { focus: P(CX.comms, -1.4, 1.0, 0.0), aperture: 0.02 }),
    {
      name: "radio-phone-closeup", a: T.radios, b: T.paper,
      keys: [{ t: T.radios, p: P(CX.comms, -0.9, 1.15, 2.6), l: P(CX.comms, -1.85, 0.88, 0.3), fov: 28, v: 0.5 }, { t: T.paper, p: P(CX.comms, -0.2, 1.15, 2.9), l: P(CX.comms, -1.95, 0.8, 1.25), fov: 28, v: 0.5 }],
      focus: P(CX.comms, -1.9, 0.85, 0.3), focusB: P(CX.comms, -1.95, 0.75, 1.25), aperture: 0.05,
    },
    shot("checklist", T.paper, T.networks, { p: P(CX.air, 0.1, 1.2, 2.9), l: P(CX.air, 1.5, 0.9, 0.2), fov: 28 }, { p: P(CX.air, 0.4, 1.15, 2.6), l: P(CX.air, 1.6, 0.9, 0.2), fov: 27 }, { focus: P(CX.air, 1.2, 0.9, 0.3), aperture: 0.035 }),
    shot("warehouse-whiteboard", T.networks, T.every, { p: P(CX.wh, 0.6, 1.5, 6.2), l: P(CX.wh, -0.3, 1.0, -0.5), fov: 34 }, { p: P(CX.wh, -0.1, 1.3, 4.0), l: P(CX.wh, -0.8, 1.15, -0.8), fov: 30 }, { focus: P(CX.wh, -0.3, 1.1, -1.3), aperture: 0.02 }),
    shot("bank-queue", T.every, T.not, { p: P(CX.bank, -1.9, 1.5, 6.0), l: P(CX.bank, 0.2, 0.95, 0.0), fov: 34 }, { p: P(CX.bank, -1.0, 1.15, 3.7), l: P(CX.bank, 0.4, 0.95, -0.2), fov: 31 }, { focus: P(CX.bank, 0.9, 1.0, 0.0), aperture: 0.02 }),
    shot("ward-calm", T.not, T.just, { p: P(CX.hosp, -0.1, 1.2, 3.7), l: P(CX.hosp, 1.5, 0.7, -0.9), fov: 28 }, { p: P(CX.hosp, 0.3, 1.1, 3.3), l: P(CX.hosp, 1.5, 0.75, -1.0), fov: 28 }, { focus: P(CX.hosp, 1.6, 0.8, -1.0), aperture: 0.03 }),
    {
      name: "pull-back-five-rooms", a: T.just, b: T.b,
      keys: [{ t: T.just, p: [8.4, 1.6, 7.6], l: [9.6, 1.0, 0.0], fov: 34, v: 0.4 }, { t: T.b, p: [0, 4.4, 23.0], l: [0, 1.0, 0.0], fov: 34, v: 0 }],
      focus: 10, focusB: 20, aperture: 0,
    },
  ];

  // key light follows the active room (pure function of t); wide pull-back widens the shadow frustum
  const sc = rig.key.shadow.camera;
  const setKey = (cx: number, ext: number, y: number) => {
    rig.key.target.position.set(cx, y, 0);
    rig.key.position.set(cx - 2.5, y + 9, 6.5);
    sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.updateProjectionMatrix();
    rig.key.target.updateMatrixWorld();
  };
  const roomAt = (t: number) => (t < T.airports ? CX.hosp : t < T.often ? CX.air : t < T.radios ? CX.comms : t < T.paper ? CX.comms : t < T.networks ? CX.air : t < T.every ? CX.wh : t < T.not ? CX.bank : t < T.just ? CX.hosp : null);

  return {
    id: "s6", a: si.a, b: si.b, group, background: 0x10151d,
    shots,
    update(t) {
      anims.forEach((f) => f(t));
      cast.forEach((c) => c.a.update(t, c.st(t)));
      const cx = roomAt(t);
      if (cx === null) setKey(0, 18, 0.5); else setKey(cx, 4.3, 0.5);
    },
    dispose() {},
  };
}
