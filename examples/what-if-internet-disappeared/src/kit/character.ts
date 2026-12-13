import * as THREE from "three";
import { clamp, lerp, mulberry32, smooth } from "../../../../components/core/math";
import { blobShadow, box, cyl, mat, roundBox, sph } from "./materials";
import type { Vec3 } from "./types";

/**
 * DevFoundy Originals character rig — "Alex" and every supporting cast member.
 * Units: character is ~1.25 tall (head Ø0.56). 1 unit ≈ 1.4 m, so a door is ~1.6 high, a table top ~0.55.
 * Local frame: +Z is the way the character faces, +Y up, feet on y=0.
 *
 * Everything is a pure function of the state you pass to `update(t, state)`: walk phase comes from DISTANCE travelled
 * (feet are planted by construction, no sliding), blinks come from a seeded schedule, two-bone analytic IK drives legs
 * and arms. No hidden state, so frames can render in any order.
 */
export type SkinTone = string;
export const SKIN = { light: "#f4cfa8", fair: "#eab98f", tan: "#d29a6a", brown: "#a8714a", deep: "#7a4b2f", dark: "#573322" };

export type Look = {
  name?: string;
  skin: string;
  hair: "floppy" | "short" | "bun" | "long" | "curly" | "bald" | "buzz" | "pony" | "side";
  hairColor: string;
  top: "hoodie" | "tee" | "shirt" | "apron" | "vest" | "coat" | "scrubs" | "blazer";
  topColor: string;
  accent?: string; // vest stripes, apron trim, tie, pocket
  bottom: "trousers" | "skirt" | "shorts";
  bottomColor: string;
  shoes: string;
  accessory?: ("glasses" | "beard" | "cap" | "beanie" | "headset" | "lanyard" | "tie" | "backpack" | "scarf" | "hardhat" | "mustache" | "earrings")[];
  capColor?: string;
  headScale?: number; // 1 default
  height?: number; // body scale (kids .85)
  eye?: "round" | "dot" | "sleepy";
};

export const ALEX: Look = {
  name: "Alex", skin: SKIN.fair, hair: "floppy", hairColor: "#3b2417",
  top: "hoodie", topColor: "#f2711c", accent: "#ff9a4d", bottom: "trousers", bottomColor: "#2a2d3a", shoes: "#f5f5f2", eye: "round",
};

export type ArmPoseName = "rest" | "swing" | "phone" | "phoneRead" | "type" | "hold" | "shrug" | "wave" | "hips" | "point" | "cross" | "carry" | "ear" | "headScratch" | "reach";
export type ArmPose = { pose: ArmPoseName; w?: number; target?: Vec3; /** world-space hand target for pose 'reach' */ };
export type ExprName = "smile" | "frown" | "surprise" | "confused" | "frustrated" | "sad" | "worry" | "laugh";

export type ActorState = {
  pos?: Vec3; yaw?: number;
  /** cumulative distance walked (units). Feet plant to the ground because phase = dist / stride. */
  dist?: number; speed?: number; run?: number;
  sit?: number; seatH?: number; /** seat height of the chair the actor sits on */
  armL?: ArmPose; armR?: ArmPose;
  look?: Vec3; lookW?: number; /** world-space look target + weight */
  expr?: Partial<Record<ExprName, number>>;
  talk?: number;
  lean?: number; /** torso pitch (rad, + = forward) */
  headTilt?: number; headYaw?: number; headPitch?: number;
  crouch?: number; bounce?: number; sway?: number;
  /** extra forward offset of the sitting feet */
  hide?: boolean;
};

const UP = new THREE.Vector3(0, 1, 0);
const v3 = (a: Vec3) => new THREE.Vector3(a[0], a[1], a[2]);

/** two-bone IK → mid joint (knee/elbow) and clamped end position, in one frame */
function twoBone(a: THREE.Vector3, t: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3, outMid: THREE.Vector3, outEnd: THREE.Vector3) {
  const to = new THREE.Vector3().subVectors(t, a);
  let d = to.length();
  const dir = d > 1e-5 ? to.clone().multiplyScalar(1 / d) : new THREE.Vector3(0, -1, 0);
  d = clamp(d, Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
  const pd = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir)));
  if (pd.lengthSq() < 1e-6) pd.set(0, 0, 1);
  pd.normalize();
  outMid.copy(a).addScaledVector(dir, x).addScaledVector(pd, h);
  outEnd.copy(a).addScaledVector(dir, d);
}
const tmpQ = new THREE.Quaternion();
function stretch(m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, radius?: number) {
  const d = new THREE.Vector3().subVectors(b, a);
  const L = Math.max(d.length(), 1e-4);
  m.position.copy(a).addScaledVector(d, 0.5);
  tmpQ.setFromUnitVectors(UP, d.multiplyScalar(1 / L));
  m.quaternion.copy(tmpQ);
  m.scale.set(radius ?? m.scale.x, L, radius ?? m.scale.z);
}

const LEG1 = 0.2, LEG2 = 0.2, ARM1 = 0.17, ARM2 = 0.17;
const HIP_H = 0.375;

export class Actor {
  readonly root = new THREE.Group();
  readonly look: Look;
  private body = new THREE.Group(); // pelvis-level group (bobs, leans)
  private torso = new THREE.Group();
  private head = new THREE.Group();
  private eyeL = new THREE.Group(); private eyeR = new THREE.Group();
  private pupL: THREE.Mesh; private pupR: THREE.Mesh;
  private lidL: THREE.Mesh; private lidR: THREE.Mesh;
  private browL = new THREE.Mesh(); private browR = new THREE.Mesh();
  private lip: THREE.Mesh; private mouthOpen: THREE.Mesh; private tongue: THREE.Mesh;
  private cheekL: THREE.Mesh; private cheekR: THREE.Mesh;
  private legMeshes: { thigh: THREE.Mesh; shin: THREE.Mesh; knee: THREE.Mesh; foot: THREE.Group }[] = [];
  private armMeshes: { upper: THREE.Mesh; fore: THREE.Mesh; elbow: THREE.Mesh; hand: THREE.Group }[] = [];
  readonly handL: THREE.Object3D; readonly handR: THREE.Object3D;
  private blinkTimes: number[] = [];
  private shadow: THREE.Mesh;
  private headBase = new THREE.Vector3();
  private seed: number;
  private S: number; // body scale
  private shoulderY = 0;
  private torsoH = 0.34;

  constructor(look: Look, seed = 1) {
    this.look = look;
    this.seed = seed;
    const rnd = mulberry32(seed * 7919 + 13);
    this.S = look.height ?? 1;
    // seeded blink schedule: 3–5 s apart, looped far beyond the film length
    let tt = rnd() * 2;
    while (tt < 400) { this.blinkTimes.push(tt); tt += 2.6 + rnd() * 2.6; }
    const skin = mat(look.skin, { rough: 0.62, env: 0.2 });
    const topM = mat(look.topColor, { rough: 0.85 });
    const botM = mat(look.bottomColor, { rough: 0.8 });
    const shoeM = mat(look.shoes, { rough: 0.55 });
    const sole = mat("#e9e6df", { rough: 0.6 });
    const dark = mat("#17151a", { rough: 0.5, env: 0.1 });

    this.root.add(this.body);
    this.body.add(this.torso);
    this.shadow = blobShadow(0.62, 0.5, 0.42);
    this.root.add(this.shadow);

    // ---- torso ----
    const th = this.torsoH;
    this.shoulderY = th - 0.045;
    const torsoMesh = sph([0.19, th / 2 + 0.05, 0.155], topM, [0, th / 2, 0]);
    this.torso.add(torsoMesh);
    // top-type details
    const acc = mat(look.accent ?? "#ffffff", { rough: 0.8 });
    if (look.top === "hoodie") {
      const hood = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.045, 10, 20), topM);
      hood.position.set(0, th - 0.015, -0.06); hood.rotation.x = Math.PI / 2 - 0.5; hood.castShadow = true;
      this.torso.add(hood);
      this.torso.add(roundBox([0.22, 0.09, 0.05], 0.025, topM, [0, 0.1, 0.135]));
      this.torso.add(cyl(0.006, 0.09, mat("#f3ead8"), [-0.04, th - 0.1, 0.14]));
      this.torso.add(cyl(0.006, 0.09, mat("#f3ead8"), [0.04, th - 0.1, 0.14]));
    } else if (look.top === "apron") {
      this.torso.add(roundBox([0.27, 0.3, 0.06], 0.03, acc, [0, 0.14, 0.11]));
      this.torso.add(box([0.012, 0.1, 0.012], acc, [-0.1, th - 0.02, 0.1]));
    } else if (look.top === "vest") {
      this.torso.add(roundBox([0.28, 0.3, 0.06], 0.02, mat(look.accent ?? "#d4ff3a", { rough: 0.7, emissive: "#3b4a00", ei: 0.4 }), [0, 0.15, 0.1]));
      this.torso.add(box([0.285, 0.035, 0.065], mat("#e8e8e8"), [0, 0.13, 0.1]));
      this.torso.add(box([0.285, 0.035, 0.065], mat("#e8e8e8"), [0, 0.22, 0.1]));
    } else if (look.top === "shirt" || look.top === "blazer") {
      const colr = mat("#f3f1ea");
      this.torso.add(roundBox([0.1, 0.18, 0.04], 0.015, colr, [0, th - 0.1, 0.14]));
      if (look.top === "blazer") this.torso.add(roundBox([0.04, 0.3, 0.05], 0.015, topM, [0.04, 0.15, 0.135]));
    } else if (look.top === "coat") {
      this.torso.add(sph([0.215, 0.1, 0.18], topM, [0, 0.07, 0]));
      this.torso.add(box([0.01, 0.3, 0.01], mat("#111"), [0, 0.15, 0.158]));
    } else if (look.top === "scrubs") {
      this.torso.add(roundBox([0.07, 0.07, 0.035], 0.012, mat(look.accent ?? "#cfeff0"), [0.07, 0.13, 0.15]));
    }
    // neck + head
    this.torso.add(cyl(0.05, 0.08, skin, [0, th + 0.02, 0]));
    const hs = look.headScale ?? 1;
    this.head.position.set(0, th + 0.25 * hs, 0.005);
    this.torso.add(this.head);
    this.headBase.copy(this.head.position);
    const R = 0.285 * hs;
    this.head.add(sph([R, R * 0.97, R * 0.98], skin, [0, 0, 0]));
    // ears
    this.head.add(sph(0.05 * hs, skin, [-R * 0.97, -0.01, 0]), sph(0.05 * hs, skin, [R * 0.97, -0.01, 0]));
    // nose
    this.head.add(sph([0.03 * hs, 0.034 * hs, 0.03 * hs], mat(look.skin, { rough: 0.6, env: 0.15 }), [0, -0.035 * hs, R * 0.96]));
    // eyes
    const eyeKind = look.eye ?? "round";
    const ex = 0.105 * hs, ey = 0.035 * hs, ez = R * 0.86;
    const sclera = mat("#fbfbf8", { rough: 0.3, env: 0.3 });
    const makeEye = (g: THREE.Group, x: number) => {
      g.position.set(x, ey, ez);
      if (eyeKind === "dot") {
        const pup = sph(0.027 * hs, dark, [0, 0, 0.02]);
        g.add(pup);
        return pup;
      }
      g.add(sph([0.053 * hs, eyeKind === "sleepy" ? 0.038 * hs : 0.062 * hs, 0.03 * hs], sclera, [0, 0, 0]));
      const pup = sph([0.029 * hs, 0.034 * hs, 0.018 * hs], dark, [0, 0, 0.022 * hs]);
      g.add(pup);
      const glint = sph(0.01 * hs, mat("#ffffff", { emissive: "#ffffff", ei: 1 }), [0.012 * hs, 0.014 * hs, 0.02 * hs], false);
      pup.add(glint);
      glint.scale.setScalar(0.3);
      return pup;
    };
    this.pupL = makeEye(this.eyeL, -ex); this.pupR = makeEye(this.eyeR, ex);
    this.head.add(this.eyeL, this.eyeR);
    // eyelids (skin-coloured cap that scales down over the eye to blink)
    const lid = () => { const m = sph([0.068 * hs, 0.078 * hs, 0.04 * hs], skin, [0, 0.0, 0.006], false); m.visible = true; m.scale.y = 0.001; return m; };
    this.lidL = lid(); this.lidR = lid();
    this.eyeL.add(this.lidL); this.eyeR.add(this.lidR);
    // brows
    const browM = mat(look.hairColor === "#e8e8e8" ? "#999" : look.hairColor, { rough: 0.8 });
    for (const [b, x] of [[this.browL, -ex], [this.browR, ex]] as const) {
      b.geometry = new THREE.BoxGeometry(0.095 * hs, 0.03 * hs, 0.02 * hs);
      b.material = look.hairColor === "#d8d4cc" ? mat("#8a8680") : browM; b.position.set(x, ey + 0.088 * hs, ez + 0.01);
      this.head.add(b);
    }
    // mouth
    const lipM = mat("#5b2a24", { rough: 0.6, env: 0.1 });
    this.lip = new THREE.Mesh(new THREE.TorusGeometry(0.055 * hs, 0.012 * hs, 6, 24, Math.PI), lipM);
    this.lip.rotation.z = Math.PI; // arc is the lower half = a smile "U"
    this.lip.position.set(0, -0.1 * hs, R * 0.9);
    this.head.add(this.lip);
    this.mouthOpen = sph([0.05 * hs, 0.04 * hs, 0.02 * hs], mat("#3a1612", { rough: 0.7, env: 0 }), [0, -0.115 * hs, R * 0.9], false);
    this.tongue = sph([0.032 * hs, 0.016 * hs, 0.012 * hs], mat("#c9606a", { rough: 0.7, env: 0 }), [0, -0.13 * hs, R * 0.915], false);
    this.head.add(this.mouthOpen, this.tongue);
    const blush = mat("#e98a7e", { rough: 0.9, env: 0, opacity: 0.55 });
    this.cheekL = sph([0.03 * hs, 0.02 * hs, 0.01 * hs], blush, [-0.17 * hs, -0.07 * hs, R * 0.82], false);
    this.cheekR = sph([0.03 * hs, 0.02 * hs, 0.01 * hs], blush, [0.17 * hs, -0.07 * hs, R * 0.82], false);
    this.head.add(this.cheekL, this.cheekR);
    this.buildHair(look, R, hs);
    this.buildAccessories(look, R, hs);

    // ---- legs ----
    const legM = look.bottom === "shorts" ? skin : botM;
    for (let i = 0; i < 2; i++) {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 14), look.bottom === "skirt" ? skin : botM);
      thigh.scale.set(0.072, 1, 0.072); thigh.castShadow = true;
      const shin = new THREE.Mesh(thigh.geometry, legM); shin.scale.set(0.064, 1, 0.064); shin.castShadow = true;
      const knee = sph(0.069, look.bottom === "skirt" ? skin : botM, undefined);
      const foot = new THREE.Group();
      foot.add(roundBox([0.12, 0.075, 0.2], 0.035, shoeM, [0, 0.0375, 0.045]));
      foot.add(roundBox([0.122, 0.022, 0.205], 0.01, sole, [0, 0.011, 0.045]));
      this.root.add(thigh, shin, knee, foot);
      this.legMeshes.push({ thigh, shin, knee, foot });
    }
    if (look.bottom === "skirt") this.body.add(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.2, 18, 1, true), mat(look.bottomColor, { side: THREE.DoubleSide })), );
    // pelvis cap so legs join the torso
    this.body.add(sph([0.18, 0.1, 0.14], look.bottom === "skirt" ? botM : botM, [0, 0.01, 0]));

    // ---- arms ----
    const sleeveM = look.top === "tee" || look.top === "scrubs" ? skin : topM;
    for (let i = 0; i < 2; i++) {
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12), topM); upper.scale.set(0.058, 1, 0.058); upper.castShadow = true;
      const fore = new THREE.Mesh(upper.geometry, look.top === "tee" || look.top === "apron" || look.top === "vest" || look.top === "scrubs" ? skin : sleeveM); fore.scale.set(0.05, 1, 0.05); fore.castShadow = true;
      const elbow = sph(0.056, topM);
      const hand = new THREE.Group();
      hand.add(sph(0.056, skin, [0, 0, 0]));
      hand.add(sph([0.02, 0.035, 0.02], skin, [i ? 0.045 : -0.045, 0.01, 0.015], false)); // thumb nub
      this.root.add(upper, fore, elbow, hand);
      this.armMeshes.push({ upper, fore, elbow, hand });
    }
    this.handL = this.armMeshes[0].hand; this.handR = this.armMeshes[1].hand;
    if (look.height) this.root.scale.setScalar(look.height);
  }

  private buildHair(look: Look, R: number, hs: number) {
    const hm = mat(look.hairColor, { rough: 0.75, env: 0.15 });
    const H = this.head;
    const cap = (sx: number, sy: number, sz: number, y: number, z: number) => H.add(sph([sx, sy, sz], hm, [0, y, z]));
    switch (look.hair) {
      case "floppy": // Alex: swept fringe + tufts
        cap(R * 1.03, R * 0.78, R * 1.03, R * 0.3, -R * 0.1);
        H.add(sph([R * 0.55, R * 0.22, R * 0.3], hm, [R * 0.12, R * 0.68, R * 0.62]));
        H.add(sph([R * 0.38, R * 0.2, R * 0.28], hm, [-R * 0.42, R * 0.62, R * 0.55]));
        H.add(sph([R * 0.24, R * 0.3, R * 0.24], hm, [R * 0.78, R * 0.3, R * 0.2]));
        H.add(sph([R * 0.24, R * 0.3, R * 0.24], hm, [-R * 0.78, R * 0.3, R * 0.2]));
        H.add(sph([R * 0.18, R * 0.26, R * 0.16], hm, [R * 0.05, R * 0.98, R * 0.1]));
        break;
      case "short": cap(R * 1.02, R * 0.72, R * 1.02, R * 0.34, -R * 0.12); break;
      case "buzz": cap(R * 1.005, R * 0.7, R * 1.005, R * 0.36, -R * 0.08); break;
      case "bald": break;
      case "bun": cap(R * 1.03, R * 0.74, R * 1.03, R * 0.32, -R * 0.1); H.add(sph(R * 0.3, hm, [0, R * 1.05, -R * 0.2])); break;
      case "pony": cap(R * 1.03, R * 0.74, R * 1.03, R * 0.32, -R * 0.1); H.add(sph([R * 0.2, R * 0.34, R * 0.2], hm, [0, R * 0.25, -R * 1.02])); break;
      case "long": cap(R * 1.05, R * 0.8, R * 1.06, R * 0.28, -R * 0.12); H.add(sph([R * 0.96, R * 0.78, R * 0.6], hm, [0, -R * 0.3, -R * 0.5])); break;
      case "side": cap(R * 1.03, R * 0.74, R * 1.03, R * 0.32, -R * 0.1); H.add(sph([R * 0.9, R * 0.3, R * 0.5], hm, [R * 0.15, R * 0.78, R * 0.25])); break;
      case "curly": {
        const r = mulberry32(this.seed * 31 + 5);
        cap(R * 1.0, R * 0.7, R * 1.0, R * 0.34, -R * 0.12);
        for (let i = 0; i < 16; i++) { const a = r() * Math.PI * 2, e = r() * 0.9 + 0.1; H.add(sph(R * 0.22, hm, [Math.cos(a) * R * 0.9 * (1 - e * 0.3), R * (0.45 + e * 0.6), Math.sin(a) * R * 0.85 - R * 0.1])); }
        break;
      }
    }
  }
  private buildAccessories(look: Look, R: number, hs: number) {
    const H = this.head;
    for (const a of look.accessory ?? []) {
      if (a === "glasses") {
        const gm = mat("#16151a", { rough: 0.4 });
        for (const x of [-1, 1]) {
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.075 * hs, 0.009 * hs, 8, 24), gm);
          rim.position.set(x * 0.105 * hs, 0.035 * hs, R * 0.93); rim.castShadow = true; H.add(rim);
        }
        H.add(box([0.05 * hs, 0.01, 0.01], gm, [0, 0.045 * hs, R * 0.95]));
      } else if (a === "beard") {
        H.add(sph([R * 0.78, R * 0.5, R * 0.62], mat(look.hairColor), [0, -R * 0.52, R * 0.3]));
      } else if (a === "mustache") {
        H.add(sph([0.075 * hs, 0.02 * hs, 0.025 * hs], mat(look.hairColor), [0, -0.068 * hs, R * 0.93]));
      } else if (a === "cap") {
        const cm = mat(look.capColor ?? "#2b4a8c");
        H.add(sph([R * 1.04, R * 0.62, R * 1.04], cm, [0, R * 0.42, -R * 0.06]));
        H.add(roundBox([R * 1.0, 0.02, R * 0.8], 0.01, cm, [0, R * 0.22, R * 0.82]));
      } else if (a === "beanie") {
        const cm = mat(look.capColor ?? "#8c2b3a");
        H.add(sph([R * 1.06, R * 0.7, R * 1.06], cm, [0, R * 0.38, -R * 0.06]));
        H.add(sph(R * 0.17, cm, [0, R * 1.05, -R * 0.06]));
      } else if (a === "hardhat") {
        const cm = mat(look.capColor ?? "#f4c20d", { rough: 0.35 });
        H.add(sph([R * 1.08, R * 0.7, R * 1.08], cm, [0, R * 0.4, -R * 0.04]));
        H.add(roundBox([R * 1.5, 0.02, R * 1.1], 0.01, cm, [0, R * 0.2, R * 0.12]));
      } else if (a === "headset") {
        const hm = mat("#202124", { rough: 0.4 });
        const arc = new THREE.Mesh(new THREE.TorusGeometry(R * 1.02, 0.014, 6, 24, Math.PI), hm); arc.rotation.z = 0; arc.position.set(0, 0, 0); arc.rotation.y = Math.PI / 2; H.add(arc);
        H.add(sph([0.03, 0.07, 0.06], hm, [-R * 1.02, -0.01, 0]), sph([0.03, 0.07, 0.06], hm, [R * 1.02, -0.01, 0]));
        H.add(cyl(0.006, 0.17, hm, [R * 0.92, -0.1, R * 0.45]).rotateX(0.9));
      } else if (a === "earrings") {
        const em = mat("#ffd26a", { rough: 0.25, metal: 0.7 });
        H.add(sph(0.014, em, [-R * 0.99, -0.07, 0]), sph(0.014, em, [R * 0.99, -0.07, 0]));
      } else if (a === "lanyard") {
        this.torso.add(roundBox([0.05, 0.07, 0.01], 0.006, mat("#f6f6f0"), [0, 0.17, 0.17]));
        this.torso.add(box([0.012, 0.18, 0.006], mat(look.accent ?? "#e84a4a"), [0, 0.26, 0.165]));
      } else if (a === "tie") {
        this.torso.add(box([0.04, 0.17, 0.012], mat(look.accent ?? "#a8202b"), [0, 0.2, 0.158]));
      } else if (a === "scarf") {
        this.torso.add(sph([0.14, 0.05, 0.13], mat(look.accent ?? "#c43a3a"), [0, this.torsoH - 0.01, 0]));
      } else if (a === "backpack") {
        this.torso.add(roundBox([0.2, 0.26, 0.1], 0.04, mat(look.accent ?? "#3c6e8f"), [0, 0.17, -0.19]));
      }
    }
  }

  // ---------- pose evaluation ----------
  private blinkAmt(t: number) {
    // find the nearest scheduled blink; blink lasts 0.16 s (closing .06, opening .1)
    let lo = 0, hi = this.blinkTimes.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.blinkTimes[m] <= t) lo = m; else hi = m - 1; }
    const d = t - this.blinkTimes[lo];
    if (d < 0 || d > 0.16) return 0;
    return d < 0.06 ? d / 0.06 : 1 - (d - 0.06) / 0.1;
  }

  /** Pose the actor for time t with the given state. Pure. */
  update(t: number, s: ActorState = {}) {
    const R = this.root;
    R.visible = !s.hide;
    if (s.hide) return;
    if (s.pos) R.position.set(...s.pos);
    R.rotation.y = s.yaw ?? R.rotation.y;
    R.updateMatrixWorld(true);
    const sc = this.look.height ?? 1;
    const speed = s.speed ?? 0, run = s.run ?? 0;
    const g = smooth(clamp(speed / 0.25));
    const sit = s.sit ?? 0;
    const crouch = s.crouch ?? 0;
    const dist = s.dist ?? 0;
    // ---- gait: phase from distance so planted feet never slide ----
    const cyc = lerp(0.62, 1.15, run); // distance per full cycle (left+right)
    const duty = lerp(0.62, 0.38, run);
    const ph = dist / cyc;
    const legPhase = [ph, ph + 0.5];
    const standX = 0.095;
    const seatH = s.seatH ?? 0.3;
    const hipDrop = lerp(0, 0.045, g) * 0 + crouch * 0.14;
    // body bob: two bounces per cycle
    const bob = g * lerp(0.012, 0.045, run) * Math.abs(Math.sin(ph * Math.PI * 2 + 0.6)) - g * 0.005;
    const hipY = lerp(HIP_H - hipDrop + bob, seatH + 0.075, smooth(sit));
    this.body.position.set(0, hipY, lerp(0, -0.02, sit));
    this.body.rotation.set((s.lean ?? 0) * 0 + g * lerp(0.03, 0.2, run) * 0.0, 0, g * Math.sin(ph * Math.PI * 2) * lerp(0.02, 0.05, run) + (s.sway ?? 0) * 0.04);
    this.torso.rotation.set((s.lean ?? 0) + g * lerp(0.0, 0.2, run) + sit * 0.05, g * Math.sin(ph * Math.PI * 2 + Math.PI) * lerp(0.05, 0.16, run), 0);
    this.torso.position.set(0, 0, 0);
    // legs
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const p = ((legPhase[i] % 1) + 1) % 1;
      const reach = cyc * duty * 0.5;
      let fz: number, fy: number;
      if (p < duty) { fz = reach * (1 - (2 * p) / duty); fy = 0; }
      else { const u = (p - duty) / (1 - duty); fz = lerp(-reach, reach, smooth(u)); fy = Math.sin(u * Math.PI) * lerp(0.07, 0.15, run); }
      fz += 0.02;
      const walkFoot = new THREE.Vector3(side * standX, fy, fz);
      const idleFoot = new THREE.Vector3(side * (standX + 0.012), 0, 0.02);
      const sitFoot = new THREE.Vector3(side * 0.1, 0, 0.3);
      const target = idleFoot.clone().lerp(walkFoot, g).lerp(sitFoot, smooth(sit));
      // crouch pulls feet slightly out
      const hip = new THREE.Vector3(side * 0.085, hipY - 0.01, lerp(0, -0.02, sit));
      const knee = new THREE.Vector3(), end = new THREE.Vector3();
      twoBone(hip, new THREE.Vector3(target.x, target.y + 0.045, target.z - 0.02), LEG1, LEG2, new THREE.Vector3(0, 0.15, 1), knee, end);
      const L = this.legMeshes[i];
      stretch(L.thigh, hip, knee); stretch(L.shin, knee, end);
      L.knee.position.copy(knee); L.knee.scale.setScalar(0.069);
      L.foot.position.set(target.x, target.y, target.z);
      // toes follow shin direction a bit during swing
      L.foot.rotation.set(-g * 0.25 * Math.max(0, Math.sin(Math.max(0, (p - duty) / (1 - duty)) * Math.PI)) * (p > duty ? 1 : 0) + (p < duty ? 0 : 0) + sit * 0.0, side * 0.04 * (1 - g), 0);
    }
    // arms
    this.torso.updateMatrix();
    const poseL = s.armL ?? { pose: speed > 0.05 ? "swing" : "rest" };
    const poseR = s.armR ?? { pose: speed > 0.05 ? "swing" : "rest" };
    const swingL = Math.sin(ph * Math.PI * 2) * g, swingR = -swingL;
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const ap = i === 0 ? poseL : poseR;
      const sw = i === 0 ? swingL : swingR;
      const local = this.armTarget(ap, side, sw, g, run, t, sit);
      // shoulder in root space
      const sh = new THREE.Vector3(side * 0.2, this.shoulderY, 0.0);
      sh.applyEuler(this.torso.rotation).add(this.body.position);
      let tgt: THREE.Vector3;
      if (ap.pose === "reach" && ap.target) {
        tgt = R.worldToLocal(new THREE.Vector3(...ap.target));
        R.updateMatrixWorld();
      } else tgt = local;
      // torso lean moves target hand targets in torso space → convert
      if (ap.pose !== "reach") tgt = tgt.clone().applyEuler(this.torso.rotation).add(this.body.position);
      const elbow = new THREE.Vector3(), end = new THREE.Vector3();
      twoBone(sh, tgt, ARM1, ARM2, new THREE.Vector3(side * 0.7, -0.5, -0.8), elbow, end);
      const A = this.armMeshes[i];
      stretch(A.upper, sh, elbow); stretch(A.fore, elbow, end);
      A.elbow.position.copy(elbow); A.elbow.scale.setScalar(0.056);
      A.hand.position.copy(end);
      // orient hand along forearm
      const fd = new THREE.Vector3().subVectors(end, elbow).normalize();
      A.hand.quaternion.setFromUnitVectors(UP, fd);
    }
    // ---- head & face ----
    const hy = (s.headYaw ?? 0), hp = (s.headPitch ?? 0), ht = (s.headTilt ?? 0);
    let lookYaw = 0, lookPitch = 0;
    if (s.look && (s.lookW ?? 1) > 0) {
      const w = s.lookW ?? 1;
      const lp = R.worldToLocal(new THREE.Vector3(...s.look));
      const hp3 = this.head.getWorldPosition(new THREE.Vector3());
      const hl = R.worldToLocal(hp3);
      const d = lp.sub(hl);
      lookYaw = clamp(Math.atan2(d.x, d.z), -1.1, 1.1) * w;
      lookPitch = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.7, 0.7) * w;
    }
    const idle = Math.sin(t * 0.9 + this.seed) * 0.012;
    this.head.rotation.set(hp + lookPitch * 0.7 + idle, hy + lookYaw * 0.65, ht);
    // eyes follow the rest of the look direction
    const eyeYaw = clamp((lookYaw * 0.35), -0.4, 0.4), eyePitch = clamp(lookPitch * 0.3, -0.25, 0.25);
    for (const [pup, base] of [[this.pupL, 1], [this.pupR, 1]] as const) {
      const hs = this.look.headScale ?? 1;
      pup.position.x = Math.sin(eyeYaw) * 0.032 * hs * base;
      pup.position.y = -Math.sin(eyePitch) * 0.03 * hs;
    }
    this.expressions(t, s);
    // breathing
    this.torso.scale.set(1 + Math.sin(t * 1.7 + this.seed) * 0.006, 1 + Math.sin(t * 1.7 + this.seed) * 0.012, 1);
    this.shadow.scale.set(0.62 * (1 - hipDrop), 0.5, 1);
    this.shadow.position.set(0, 0.003, lerp(0, 0.04, sit));
    this.shadow.rotation.set(-Math.PI / 2, 0, 0);
    void sc;
  }

  private armTarget(ap: ArmPose, side: number, sw: number, g: number, run: number, t: number, sit: number): THREE.Vector3 {
    const rest = new THREE.Vector3(side * 0.235, 0.12 + (this.shoulderY - 0.3) * 0, 0.05);
    const swing = new THREE.Vector3(side * 0.225, 0.0 + Math.abs(sw) * 0.03 + run * 0.12, 0.02 + sw * lerp(0.17, 0.3, run));
    const P: Record<string, THREE.Vector3> = {
      rest: new THREE.Vector3(side * 0.225, -0.02, 0.02 + sit * 0.16),
      swing,
      phone: new THREE.Vector3(side * (side < 0 ? 0.08 : 0.1), this.shoulderY - 0.02, 0.27),
      phoneRead: new THREE.Vector3(side * 0.07, this.shoulderY - 0.06, 0.27),
      type: new THREE.Vector3(side * 0.11, 0.2 + Math.sin(t * 17 + side * 2) * 0.012, 0.3 + Math.sin(t * 21 + side) * 0.012),
      hold: new THREE.Vector3(side * 0.13, 0.22, 0.3),
      shrug: new THREE.Vector3(side * 0.31, this.shoulderY - 0.02, 0.15),
      wave: new THREE.Vector3(side * 0.3, this.shoulderY + 0.17, 0.1 + Math.sin(t * 9) * 0.05),
      hips: new THREE.Vector3(side * 0.27, 0.12, 0.0),
      point: new THREE.Vector3(side * 0.14, this.shoulderY - 0.03, 0.34),
      cross: new THREE.Vector3(side * -0.05, 0.19, 0.21),
      carry: new THREE.Vector3(side * 0.12, 0.18, 0.24),
      ear: new THREE.Vector3(side * 0.2, this.shoulderY + 0.2, 0.06),
      headScratch: new THREE.Vector3(side * 0.18, this.shoulderY + 0.25 + Math.sin(t * 8) * 0.012, 0.04),
      reach: new THREE.Vector3(side * 0.15, 0.2, 0.3),
    };
    const base = P[ap.pose] ?? P.rest;
    const w = ap.w ?? 1;
    // `swing` pose blends with walking amount; others override
    const out = P.rest.clone().lerp(base, w);
    if (ap.pose === "rest" && g > 0.01) out.lerp(swing, g);
    return out;
  }

  private expressions(t: number, s: ActorState) {
    const e = s.expr ?? {};
    const smile = (e.smile ?? 0) + (e.laugh ?? 0), frown = (e.frown ?? 0) + (e.sad ?? 0) * 0.8 + (e.frustrated ?? 0) * 0.7;
    const sur = e.surprise ?? 0, conf = e.confused ?? 0, fru = e.frustrated ?? 0, sad = e.sad ?? 0, worry = e.worry ?? 0;
    const talk = clamp((s.talk ?? 0) * (0.35 + 0.65 * Math.abs(Math.sin(t * 13.3 + this.seed))), 0, 1) + (e.laugh ?? 0) * 0.6 * Math.abs(Math.sin(t * 11));
    const open = clamp(sur * 0.9 + talk, 0, 1);
    const hs = this.look.headScale ?? 1;
    // lip curve: +1 smile U, -1 frown ∩
    const curve = clamp(smile * 1.0 - frown * 1.0 - conf * 0.15 - worry * 0.3 + 0.12, -1, 1);
    const flat = Math.abs(curve) < 0.06 ? (curve < 0 ? -0.06 : 0.06) : curve;
    this.lip.scale.set(1 + (conf * 0.0), flat * (1 - open * 0.6), 1);
    this.lip.position.y = (-0.1 + (curve < 0 ? -0.014 : 0)) * hs;
    this.lip.position.x = conf * 0.025;
    this.lip.rotation.z = Math.PI + conf * 0.3;
    this.lip.visible = open < 0.5;
    this.mouthOpen.visible = open > 0.08; this.tongue.visible = open > 0.4;
    this.mouthOpen.scale.set((0.045 + open * 0.015 + smile * 0.02) * hs, (0.012 + open * 0.045) * hs, 0.02 * hs);
    this.mouthOpen.position.y = (-0.105 - open * 0.018) * hs;
    this.tongue.position.y = (-0.118 - open * 0.03) * hs;
    // brows
    const base = 0.088 * hs;
    const raise = sur * 0.05 + worry * 0.03 - fru * 0.03 + smile * 0.008;
    const inner = fru * 0.5 + (e.frown ?? 0) * 0.2 - worry * 0.45 - sad * 0.4 - sur * 0.08;
    const confL = conf * 0.5, confR = -conf * 0.3;
    this.browL.position.y = 0.035 * hs + base + raise + conf * 0.025;
    this.browR.position.y = 0.035 * hs + base + raise - conf * 0.012;
    this.browL.rotation.z = -inner + confL * 0.4;   // left brow inner end is on its right side
    this.browR.rotation.z = inner + confR;
    // eyes: surprise widens, smile squints a touch, blink
    const blink = this.blinkAmt(t);
    const squint = smile * 0.25 + fru * 0.3 + sad * 0.15;
    const lid = clamp(Math.max(blink, squint), 0, 1);
    this.lidL.scale.y = Math.max(0.001, lid * 0.078 * hs * (this.look.eye === "dot" ? 0.0 : 1)); // sph() bakes its radii into scale, so scale.y IS the lid height
    this.lidR.scale.y = this.lidL.scale.y;
    this.lidL.position.y = (1 - lid) * 0.06 * hs; this.lidR.position.y = this.lidL.position.y;
    const wide = 1 + sur * 0.22;
    this.eyeL.scale.setScalar(wide); this.eyeR.scale.setScalar(wide);
    this.cheekL.visible = this.cheekR.visible = smile > 0.2;
    if (this.look.eye === "dot") { const b = 1 - blink * 0.9; this.eyeL.scale.y = b; this.eyeR.scale.y = b; }
  }
}

/** world-space shoulder-high anchor, handy for look targets and props */
export const actorHead = (a: Actor): Vec3 => { const p = a.root.localToWorld(new THREE.Vector3(0, 0.95, 0.05)); return [p.x, p.y, p.z]; };

// ---------------- walking along a path ----------------
export type Pt = [number, number];
export class Walk {
  readonly pts: Pt[]; private cum: number[] = []; readonly length: number;
  constructor(pts: Pt[], readonly t0: number, readonly speed = 0.6, readonly ramp = 0.35) {
    this.pts = pts;
    let c = 0; this.cum.push(0);
    for (let i = 1; i < pts.length; i++) { c += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); this.cum.push(c); }
    this.length = c;
  }
  /** seconds to finish */
  get duration() { return this.length / this.speed + this.ramp; }
  get t1() { return this.t0 + this.duration; }
  distAt(t: number) {
    const u = t - this.t0;
    if (u <= 0) return 0;
    const v = this.speed, r = this.ramp, L = this.length;
    const C = Math.max(0, (L - v * r) / v); // cruise seconds
    if (u < r) return Math.min(L, (v * u * u) / (2 * r));
    if (u < r + C) return Math.min(L, (v * r) / 2 + v * (u - r));
    const e = Math.min(u - r - C, r);
    return Math.min(L, (v * r) / 2 + v * C + v * e - (v * e * e) / (2 * r));
  }
  speedAt(t: number) {
    const u = t - this.t0; if (u <= 0 || t >= this.t1) return 0;
    const d0 = this.distAt(t - 0.02), d1 = this.distAt(t + 0.02);
    return Math.max(0, (d1 - d0) / 0.04);
  }
  /** position + yaw (facing direction of travel) + distance walked + speed, ready to spread into ActorState */
  at(t: number): { pos: Vec3; yaw: number; dist: number; speed: number } {
    const d = clamp(this.distAt(t), 0, this.length);
    let i = 1; while (i < this.pts.length - 1 && this.cum[i] < d) i++;
    const a = this.pts[i - 1], b = this.pts[i], seg = this.cum[i] - this.cum[i - 1] || 1;
    const u = clamp((d - this.cum[i - 1]) / seg);
    const x = lerp(a[0], b[0], u), z = lerp(a[1], b[1], u);
    // smoothed heading: look 0.15 ahead along the path
    const look = (dd: number) => { let j = 1; while (j < this.pts.length - 1 && this.cum[j] < dd) j++; const p = this.pts[j - 1], q = this.pts[j], s2 = this.cum[j] - this.cum[j - 1] || 1; const uu = clamp((dd - this.cum[j - 1]) / s2); return [lerp(p[0], q[0], uu), lerp(p[1], q[1], uu)]; };
    const ahead = look(Math.min(this.length, d + 0.12)), back = look(Math.max(0, d - 0.12));
    let yaw = Math.atan2(ahead[0] - back[0], ahead[1] - back[1]);
    if (Math.hypot(ahead[0] - back[0], ahead[1] - back[1]) < 1e-5) yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    return { pos: [x, 0, z], yaw, dist: d, speed: this.speedAt(t) };
  }
}
/** shortest-angle lerp for turning in place */
export const turnTo = (a: number, b: number, u: number) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * smooth(clamp(u)); };

// ---------------- supporting cast generator ----------------
const HAIRS: Look["hair"][] = ["short", "bun", "long", "curly", "pony", "side", "buzz", "bald", "floppy"];
const HCOL = ["#1c1512", "#3b2417", "#5a3a22", "#8a5a2b", "#c9a15a", "#7a2e1f", "#2b2b30", "#d8d4cc", "#b4452c"];
const TOPCOL = ["#3b6ea5", "#c24d4d", "#4a9a6b", "#8f5fb0", "#e0a82e", "#2f8f9d", "#d86a9a", "#6b7a8f", "#e8e2d4", "#a65a2a", "#3d4f7a", "#7ba05b"];
const BOTCOL = ["#2a2d3a", "#4b3f33", "#3a4a5c", "#222", "#5c4a6a", "#6b6b72", "#2f4a3c"];
export function randomLook(seed: number, o: Partial<Look> = {}): Look {
  const r = mulberry32(seed * 1013 + 77);
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const skins = Object.values(SKIN);
  const acc: NonNullable<Look["accessory"]> = [];
  if (r() < 0.25) acc.push("glasses");
  if (r() < 0.12) acc.push("beard");
  if (r() < 0.12) acc.push("beanie");
  else if (r() < 0.1) acc.push("cap");
  if (r() < 0.12) acc.push("earrings");
  if (r() < 0.1) acc.push("scarf");
  const topC = pick(TOPCOL);
  return {
    skin: pick(skins), hair: pick(HAIRS), hairColor: pick(HCOL),
    top: pick(["tee", "hoodie", "shirt", "coat", "tee"] as const), topColor: topC, accent: pick(TOPCOL),
    bottom: r() < 0.2 ? "skirt" : "trousers", bottomColor: pick(BOTCOL), shoes: pick(["#2b2b2f", "#f0f0ec", "#7a3b2a", "#2f5a8a", "#c8c2b6"]),
    accessory: acc, capColor: pick(TOPCOL), headScale: 0.93 + r() * 0.14, height: 0.92 + r() * 0.16, eye: pick(["round", "round", "dot", "sleepy"] as const),
    ...o,
  };
}
export const makeNPC = (seed: number, o: Partial<Look> = {}) => new Actor(randomLook(seed, o), seed);
