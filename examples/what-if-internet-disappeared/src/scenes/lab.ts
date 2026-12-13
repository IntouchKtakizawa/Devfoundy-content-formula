import * as THREE from "three";
import { Actor, ALEX, makeNPC, Walk, SKIN } from "../kit/character";
import { box, cyl, mat, roundBox } from "../kit/materials";
import { addRig } from "../kit/light";
import { shot } from "../kit/shots";
import type { Ctx, SceneModule } from "../kit/types";

/** Character lab: rig verification scene (not part of the film). */
export function buildLab(ctx: Ctx): SceneModule {
  const group = new THREE.Group();
  addRig(group, { key: 0xfff1dc, keyI: 2.4, dir: [5, 9, 6], sky: 0xcfe0ff, ground: 0x6a5a4a, fillI: 0.9, quality: ctx.quality, extent: 7 });
  group.add(box([40, 0.1, 40], mat("#8a8f9a"), [0, -0.05, 0]));
  const alex = new Actor(ALEX, 1);
  const walkers = [new Actor({ ...ALEX, topColor: "#3b6ea5", hair: "bun", hairColor: "#2b1a14", top: "tee" }, 2), makeNPC(5), makeNPC(9, { accessory: ["glasses", "beard"] }), makeNPC(12, { top: "vest", accent: "#d4ff3a", accessory: ["hardhat"] })];
  const sitter = new Actor(ALEX, 3);
  const chair = roundBox([0.34, 0.04, 0.34], 0.015, mat("#7a5a3a"), [-2.4, 0.3, 0.0]);
  group.add(chair, cyl(0.02, 0.28, mat("#555"), [-2.4, 0.15, 0]));
  const faces = ["smile", "frown", "surprise", "confused", "frustrated", "sad", "worry", "laugh"] as const;
  const faceActors = faces.map((_, i) => makeNPC(30 + i, { hair: i % 2 ? "short" : "bun" }));
  [alex, ...walkers, sitter, ...faceActors].forEach((a) => group.add(a.root));
  const walk = new Walk([[-3, 2.6], [3, 2.6]], 1.0, 0.7);
  const run = new Walk([[3, 1.4], [-3, 1.4]], 1.0, 1.5, 0.3);
  const loop = (t: number) => ((t % 12) + 12) % 12;
  const faceRow = faceActors.map((a, i) => { a.root.position.set(-3.5 + i * 1.0, 0, -1.6); a.root.rotation.y = 0; return a; });
  return {
    id: "lab", a: 0, b: 40, group, background: 0x20232b,
    shots: [
      shot("walk-side", 0, 6, { p: [0, 0.8, 7.5], l: [0, 0.6, 2.5], fov: 34 }, { p: [1.5, 0.8, 7.5], l: [0.5, 0.6, 2.5], fov: 34 }, { focus: 5, aperture: 0 }),
      shot("alex-closeup", 6, 12, { p: [0.0, 0.95, 2.0], l: [0, 0.95, 0], fov: 28 }, undefined, { focus: 2.0, aperture: 0 }),
      shot("faces", 12, 20, { p: [0, 0.9, 1.0], l: [0, 0.9, -1.6], fov: 40 }, undefined, { focus: 2.6 }),
      shot("wide", 20, 40, { p: [0, 2.2, 8.5], l: [0, 0.5, 0], fov: 38 }),
    ],
    update(t) {
      const w = walk.at(t), r = run.at(t);
      walkers[0].update(t, { ...w, armL: { pose: "swing" }, armR: { pose: "swing" } });
      walkers[1].update(t, { ...r, run: 1 });
      walkers[2].update(t, { pos: [1.2, 0, 0.2], yaw: -0.5, armL: { pose: "wave" }, expr: { smile: 1 } });
      walkers[3].update(t, { pos: [2.2, 0, 0.2], yaw: 0.6, armL: { pose: "hips" }, armR: { pose: "point" }, headTilt: 0.1 });
      const u = loop(t);
      const phonePose = u < 6 ? "phone" : "phoneRead";
      alex.update(t, { pos: [0, 0, 0], yaw: 0, armL: { pose: "rest" }, armR: { pose: phonePose }, look: [0, 0.9, 5], expr: { confused: Math.min(1, u / 3), worry: 0.3 }, talk: 0 });
      sitter.update(t, { pos: [-2.4, 0, -0.04], yaw: 0.3, sit: 1, seatH: 0.32, armL: { pose: "type" }, armR: { pose: "type" }, lean: 0.12, look: [0, 0.9, 5], expr: { smile: 0.3 } });
      faceActors.forEach((a, i) => a.update(t, { pos: a.root.position.toArray() as [number, number, number], yaw: 0, expr: { [faces[i]]: 1 }, talk: faces[i] === "laugh" ? 0 : 0, armL: { pose: i % 3 === 0 ? "shrug" : "rest" }, armR: { pose: i % 3 === 0 ? "shrug" : "rest" }, look: [0, 0.9, 6] }));
    },
    dispose() {},
  };
}
void SKIN;
