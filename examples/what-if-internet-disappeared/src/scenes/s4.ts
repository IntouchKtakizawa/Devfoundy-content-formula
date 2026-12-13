import * as THREE from "three";
import { cue, sceneInfo } from "../config";
import { Actor, ALEX, makeNPC, SKIN, Walk } from "../kit/character";
import { addRig } from "../kit/light";
import { shot } from "../kit/shots";
import { makePhone } from "../kit/props";
import type { Ctx, SceneModule, Vec3 } from "../kit/types";
import { box, disposeGeo, makeBasket, mat, roundBox, screen, type Spin } from "./shop_parts";
import { buildDock } from "./shop_dock";
import { buildStore } from "./shop_store";

/**
 * s4 — The Supermarket. One diorama: sales floor (aisles, fridges, produce, mixed checkouts) + warehouse/loading dock behind it.
 * Cuts are on narration cues (s4): "Supermarkets," / "systems" / "food" / "places," / "Nobody".
 */
export function buildS4(ctx: Ctx): SceneModule {
  const si = sceneInfo("s4");
  const group = new THREE.Group();
  const rig = addRig(group, { key: 0xf4f6ff, keyI: 1.5, dir: [3, 9, 5], sky: 0xe4ecff, ground: 0x9a9a92, fillI: 1.15, amb: 0.22, quality: ctx.quality, extent: 8, target: [0, 0, -9] });

  const store = buildStore(group), dock = buildDock(group);
  const spin: Spin[] = [...store.spin, ...dock.spin];

  // practical lights (no shadows): truck mouth, fridges, shop window
  const bay = new THREE.PointLight(0xdfeaff, 6, 12, 2); bay.position.set(0, 1.5, -13.5); group.add(bay);
  const fridge = new THREE.PointLight(0xbfe6ff, 4, 7, 2); fridge.position.set(6.6, 1.2, 4); group.add(fridge);
  const shopfront = new THREE.PointLight(0xe8f0ff, 5, 9, 2); shopfront.position.set(0, 2.0, 14.5); group.add(shopfront);

  // ---- cast
  const alex = new Actor(ALEX, 1);
  const rosa = makeNPC(24, { top: "vest", topColor: "#2f8f9d", accent: "#f2c230", hair: "bun", hairColor: "#2b1a14" });
  const dev = makeNPC(28, { top: "vest", topColor: "#31465f", accent: "#d4ff3a", accessory: ["hardhat"], capColor: "#f2c230", hair: "bald", skin: SKIN.tan, eye: "round" });
  const manager = makeNPC(104, { top: "shirt", topColor: "#e8e2d4", accent: "#1f4f8a", accessory: ["glasses", "lanyard"] });
  const porter = makeNPC(105, { top: "vest", topColor: "#c9601f", accent: "#ffffff", accessory: ["hardhat"], capColor: "#e8b923" });
  const cust1 = makeNPC(106, { top: "coat", topColor: "#7a5c8a" });
  const cust2 = makeNPC(107, { top: "tee", topColor: "#3b6ea5" });
  const kioskA = makeNPC(108, { top: "hoodie", topColor: "#4a7a5c", hair: "curly" });
  const kioskB = makeNPC(109, { top: "shirt", topColor: "#a65a2a", hair: "short" });
  const shopper = makeNPC(110, { top: "coat", topColor: "#c24d4d", hair: "long" });
  const stocker = makeNPC(111, { top: "vest", topColor: "#2f8f9d", accent: "#f2c230", hair: "short" });
  const browser = makeNPC(112, { top: "tee", topColor: "#e0a82e", hair: "pony" });
  const actors = [alex, rosa, dev, manager, porter, cust1, cust2, kioskA, kioskB, shopper, stocker, browser];
  actors.forEach((a) => group.add(a.root));

  // props carried by actors (parented to the actor root so they follow every pose)
  const alexBasket = makeBasket("#3d9a5b", true); alex.root.add(alexBasket);
  const custBasket = makeBasket("#2f7fc4", true); cust2.root.add(custBasket); custBasket.position.set(0, 0.5, 0.3);
  const phone = makePhone("error"); cust1.handR.add(phone.group); phone.group.position.set(0, 0.06, 0.03); phone.group.rotation.set(-1.2, 0, 0);
  const scanner = new THREE.Group();
  scanner.add(roundBox([0.09, 0.19, 0.03], 0.012, mat("#25282d", { rough: 0.4 })), box([0.04, 0.03, 0.04], mat("#f2c230"), [0, 0.105, 0], false));
  const scanScr = screen(0.074, 0.105, ["", "SYNCING…", "no link"], { bg: "#0f1722", color: "#9fd0ff", spinner: spin, px: 1500 });
  scanScr.position.set(0, 0.018, 0.0165); scanner.add(scanScr);
  scanner.position.set(0, 0.63, 0.31); scanner.rotation.x = -0.85; dev.root.add(scanner);
  const clip = new THREE.Group(); clip.add(box([0.2, 0.26, 0.012], mat("#8a6a45", { rough: 0.7 })), box([0.17, 0.22, 0.004], mat("#f6f3e8"), [0, -0.005, 0.008], false), box([0.07, 0.025, 0.014], mat("#9aa3ad", { metal: 0.6 }), [0, 0.12, 0.004], false));
  clip.position.set(0, 0.58, 0.31); clip.rotation.x = -0.5; stocker.root.add(clip);
  const carton = box([0.26, 0.2, 0.26], mat("#c9a56e", { rough: 0.85 }), [0, 0.62, 0.3]); porter.root.add(carton);

  // ---- timing
  const T = { a: si.a, c1: cue("s4", "Supermarkets"), c2: cue("s4", "systems"), c3: cue("s4", "food"), c4: cue("s4", "places"), c5: cue("s4", "Nobody"), b: si.b };
  const walkAlex = new Walk([[-1.3, 1.5], [-1.3, 6.6]], T.c3 - 0.9, 0.5, 0.35);
  const walkPorter = new Walk([[-1.0, -14.3], [-1.0, -8.2]], si.a + 0.2, 0.55, 0.4);
  const shotIdx = (t: number) => (t >= T.c5 ? 5 : t >= T.c4 ? 4 : t >= T.c3 ? 3 : t >= T.c2 ? 2 : t >= T.c1 ? 1 : 0);
  const keyTargets: Vec3[] = [[0, 0, -9], [0.5, 0, 12], [0, 0, -6], [-1.3, 0, 4], [1.3, 0, 5.5], [3, 0, 6]];
  const KEY_DIR: Vec3 = [3, 9, 5];

  const shots = [
    shot("dock-wide", T.a, T.c1, { p: [1.6, 1.15, -4.2], l: [0.3, 0.7, -15.0], fov: 46 }, { p: [0.9, 1.0, -6.6], l: [0.2, 0.75, -15.0], fov: 44 }, { focus: [0, 0.8, -12.5], aperture: 0.015 }),
    shot("checkout-mixed", T.c1, T.c2, { p: [0.8, 1.55, 8.3], l: [0.6, 0.45, 13.3], fov: 46 }, { p: [1.8, 1.55, 8.3], l: [2.4, 0.45, 13.3], fov: 44 }, { focus: [1.2, 0.6, 13.0], aperture: 0.02 }),
    shot("dead-handheld-whiteboard", T.c2, T.c3, { p: [-2.5, 1.25, -8.6], l: [-1.4, 0.6, -5.4], fov: 30 }, { p: [0.2, 1.0, -7.9], l: [3.0, 0.85, -3.2], fov: 34 }, { focus: [-1.4, 0.62, -5.4], focusB: [3.0, 0.85, -3.4], aperture: 0.04 }),
    shot("aisle-full-dolly", T.c3, T.c4, { p: [-1.3, 0.8, 8.0], l: [-1.3, 0.62, 2.0], fov: 34 }, { p: [-1.3, 0.8, 9.8], l: [-1.3, 0.62, 2.6], fov: 34 }, { focus: [-1.3, 0.65, 2.7], focusB: [-1.3, 0.65, 4.4], aperture: 0.03 }),
    shot("gap-in-shelf", T.c4, T.c5, { p: [1.95, 0.8, 9.3], l: [0.4, 0.58, 5.8], fov: 40 }, { p: [1.8, 0.8, 8.7], l: [0.35, 0.58, 5.8], fov: 40 }, { focus: [0.9, 0.6, 5.2], aperture: 0.025 }),
    shot("thin-aisle-push", T.c5, T.b, { p: [3.2, 1.1, 10.2], l: [2.6, 0.6, 2.5], fov: 50 }, { p: [3.9, 0.85, 9.0], l: [3.9, 0.62, 3.4], fov: 40 }, { focus: [3.9, 0.62, 5.3], aperture: 0.02 }),
  ];

  const hold = { pose: "hold" } as const, rest = { pose: "rest" } as const, type = { pose: "type" } as const, carry = { pose: "carry" } as const;
  const talkPulse = (t: number, s: number) => (Math.sin(t * 3.1 + s) > 0.2 ? 0.5 : 0);

  return {
    id: "s4", a: si.a, b: si.b, group, background: 0x20242b,
    shots,
    update(t) {
      // shot-dependent key light placement keeps the shadow frustum tight around the action
      const k = keyTargets[shotIdx(t)];
      rig.key.target.position.set(k[0], k[1], k[2]);
      rig.key.position.set(k[0] + KEY_DIR[0], k[1] + KEY_DIR[1], k[2] + KEY_DIR[2]);
      spin.forEach((s) => { s.rotation.z = -t * 5.5; });
      store.anims.forEach((f) => f(t));

      // Alex: walks the full aisle with a basket, later studies a thinning shelf
      if (t < T.c4) {
        alex.update(t, { ...walkAlex.at(t), armL: carry, armR: carry, look: [-2.35, 0.62, 4.0], lookW: 0.55, expr: { smile: 0.35 }, headYaw: Math.sin(t * 0.7) * 0.05 });
        alexBasket.position.set(0, 0.5, 0.3); alexBasket.rotation.set(0, 0, 0);
      } else {
        alex.update(t, { pos: [3.9, 0, 5.3], yaw: -Math.PI / 2 + 0.15, armL: { pose: "headScratch" }, armR: rest, look: [2.85, 0.6, 5.0], lookW: 0.9, expr: { confused: 0.7, worry: 0.3 }, headTilt: 0.08 });
        alexBasket.position.set(0.27, 0.24, 0.02); alexBasket.rotation.set(0, Math.PI / 2, 0);
      }
      browser.update(t, { pos: [-1.0, 0, 1.0], yaw: Math.PI / 2, armL: rest, armR: { pose: "point" }, look: [-0.25, 0.6, 1.1], expr: { smile: 0.2 } });

      // checkout: staffed lane works, self-checkouts show errors
      rosa.update(t, { pos: [3.2, 0, 13.75], yaw: Math.PI, armL: type, armR: type, look: [2.55, 0.75, 11.8], lookW: 0.8, expr: { smile: 0.5 }, talk: talkPulse(t, 1), lean: 0.05 });
      cust1.update(t, { pos: [4.0, 0, 12.1], yaw: -0.75, armL: rest, armR: { pose: "phoneRead" }, look: [3.3, 0.8, 13.5], lookW: 0.8, expr: { worry: 0.5, smile: 0.2 }, headTilt: 0.06 });
      cust2.update(t, { pos: [3.7, 0, 10.0], yaw: -0.1, armL: carry, armR: carry, look: [2.9, 0.8, 12.5], lookW: 0.7, expr: { smile: 0.2 }, headYaw: Math.sin(t * 0.8) * 0.06 });
      kioskA.update(t, { pos: [-0.35, 0, 12.1], yaw: 0.85, armL: rest, armR: { pose: "headScratch" }, look: [-0.2, 0.62, 12.98], lookW: 0.85, expr: { confused: 0.9 } });
      kioskB.update(t, { pos: [-1.5, 0, 12.1], yaw: -0.8, armL: { pose: "hips" }, armR: { pose: "hips" }, look: [-1.5, 0.62, 12.98], lookW: 0.85, expr: { frustrated: 0.55, worry: 0.2 }, headTilt: -0.06 });

      // warehouse: dead handheld, hand-written routes, deliveries still moving
      dev.update(t, { pos: [-1.4, 0, -5.4], yaw: Math.PI + 0.2, armL: hold, armR: hold, look: [-1.4, 1.0, -8.0], lookW: 0, expr: { worry: 0.4, confused: 0.4 }, headYaw: Math.sin(t * 0.9) * 0.05, headTilt: 0.07, headPitch: -0.2 });
      const wx = 3.3 + 0.4 * Math.sin(t * 1.3), wy = 0.86 + 0.1 * Math.sin(t * 2.3 + 1);
      manager.update(t, { pos: [3.3, 0, -3.72], yaw: 0.0, armR: { pose: "reach", target: [wx + 0.15, wy, -3.22] }, armL: { pose: "hips" }, look: [3.6, 0.85, -3.22], lookW: 0.9, expr: { smile: 0.15 } });
      porter.update(t, { ...walkPorter.at(t), armL: carry, armR: carry, look: [-1.0, 0.6, -6], lookW: 0.5 });
      const pw = walkPorter.at(t); void pw;

      // aisle 4: the gap
      shopper.update(t, { pos: [1.0, 0, 5.2], yaw: -Math.PI / 2 + 0.45, armL: rest, armR: { pose: "headScratch" }, look: [0.3, 0.55, 6.1], lookW: 0.95, expr: { confused: 0.85 }, headTilt: 0.1 });
      stocker.update(t, { pos: [1.45, 0, 2.7], yaw: -Math.PI / 2 + 0.6, armL: hold, armR: hold, look: [1.0, 0.6, 2.4], lookW: 0.85, expr: { smile: 0.1 }, lean: 0.04 });
      void phone;
    },
    dispose() { disposeGeo(); },
  };
}
