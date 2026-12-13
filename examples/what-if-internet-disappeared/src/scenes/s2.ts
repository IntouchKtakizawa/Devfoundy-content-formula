import * as THREE from "three";
import { clamp, lerp, smooth } from "../../../../components/core/math";
import { cue, sceneInfo } from "../config";
import { Actor, ALEX, makeNPC, SKIN, Walk, turnTo, type ArmPose, type ArmPoseName } from "../kit/character";
import { addRig } from "../kit/light";
import { box, roundBox, mat } from "../kit/materials";
import { makePhone, type PhoneScreen } from "../kit/props";
import { shot } from "../kit/shots";
import type { Ctx, SceneModule, Vec3 } from "../kit/types";
import { buildCafeRoom, L, type ReaderState } from "./cafe_room";

const ramp = (t: number, a: number, b: number) => smooth(clamp((t - a) / (b - a)));
const pulse = (t: number, a: number, b: number, f = 0.4) => ramp(t, a, a + f) * (1 - ramp(t, b - f, b));
const lerp3 = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
/** talking envelope: 0..1 inside any of the windows */
const talkIn = (t: number, wins: [number, number][]) => (wins.some(([a, b]) => t >= a && t <= b) ? 1 : 0);

type Seg = { a: number; b: number; pose: ArmPoseName; target?: Vec3 | ((t: number) => Vec3) };
/** pose a hand from timed segments; every segment eases through "rest" so poses never pop. `reach` is blended by hand in world space. */
function arm(t: number, segs: Seg[], rest: Vec3, def: ArmPoseName = "rest", f = 0.24): ArmPose {
  let best: Seg | null = null, bw = 0;
  for (const s of segs) { const w = smooth(clamp((t - s.a) / f)) * smooth(clamp((s.b - t) / f)); if (w > bw) { bw = w; best = s; } }
  if (!best || bw < 0.002) return { pose: def, target: rest };
  const tg = typeof best.target === "function" ? best.target(t) : best.target;
  if (best.pose === "reach" && tg) return { pose: "reach", target: lerp3(rest, tg, bw) };
  return { pose: best.pose, w: bw };
}
/** world position of an actor's resting hand (matches the rig's `rest` pose) */
const restHand = (pos: Vec3, yaw: number, side: -1 | 1): Vec3 => {
  const lx = side * 0.225, lz = 0.02, c = Math.cos(yaw), s = Math.sin(yaw);
  return [pos[0] + lx * c + lz * s, pos[1] + 0.355, pos[2] - lx * s + lz * c];
};
/** orient `obj` (child of `parent`) so its +Z faces world dir `n` and +Y roughly world `up`; pure function of the parent's current pose */
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _pq = new THREE.Quaternion();
function orient(parent: THREE.Object3D, obj: THREE.Object3D, n: Vec3, up: Vec3) {
  _z.set(...n).normalize(); _x.set(...up).cross(_z).normalize(); _y.copy(_z).cross(_x);
  _m.makeBasis(_x, _y, _z); _q.setFromRotationMatrix(_m);
  parent.getWorldQuaternion(_pq);
  obj.quaternion.copy(_pq.invert().multiply(_q));
}

/** kit bug workaround: Actor.update writes eyelid scale.y = lid (0..1) over the lid's own 0.078*hs base height, so any smile/squint/blink grows a giant skin-coloured ellipse. Re-apply the intended scale after every update (pure function of the state, so order-independent). */

export function buildS2(ctx: Ctx): SceneModule {
  const si = sceneInfo("s2");
  const group = new THREE.Group();
  addRig(group, { key: 0xfff0dc, keyI: 2.7, dir: [-2.5, 8, 6.5], sky: 0xdfe8f0, ground: 0x8a7660, fillI: 1.05, amb: 0.14, quality: ctx.quality, extent: 6.8, target: [-1.0, 0.4, -1.0] });
  const room = buildCafeRoom();
  group.add(room.group);

  /* ---------------- narration cues ---------------- */
  const cBut = cue("s2", "But"), cMany = cue("s2", "Many"), cPay = cue("s2", "payment"), cSud = cue("s2", "Suddenly"), cSome = cue("s2", "Some"), cCash = cue("s2", "cash"), cOffl = cue("s2", "offline");
  const cOth = cue("s2", "Others"), cFix = cue("s2", "fix"), cBecause = cue("s2", "because"), cOther = cue("s2", "other");

  /* ---------------- cast ---------------- */
  const alex = new Actor(ALEX, 1);
  const maya = makeNPC(21, { name: "Maya", skin: SKIN.tan, hair: "bun", hairColor: "#2e1b12", top: "apron", topColor: "#5a7a8f", accent: "#2f4f4a", bottom: "trousers", bottomColor: "#2a2d3a", accessory: ["earrings"] });
  const okafor = makeNPC(22, { name: "Mr Okafor", skin: SKIN.deep, hair: "short", hairColor: "#d6d2c8", top: "coat", topColor: "#7a6548", bottom: "trousers", bottomColor: "#3a3f4a", accessory: ["glasses", "beanie", "beard"], capColor: "#a24b2a" });
  const c1 = makeNPC(101, { skin: SKIN.light, hair: "short", hairColor: "#5a3a22", top: "shirt", topColor: "#3d4f7a", accessory: ["glasses"] });
  const c2 = makeNPC(102, { skin: SKIN.brown, hair: "curly", hairColor: "#1c1512", top: "tee", topColor: "#4a9a6b", accessory: ["earrings"] });
  const c3 = makeNPC(103, { skin: SKIN.fair, hair: "long", hairColor: "#8a5a2b", top: "hoodie", topColor: "#8f5fb0", accessory: [] });
  for (const a of [alex, maya, okafor, c1, c2, c3]) group.add(a.root);

  const phone = makePhone("lock");
  alex.handL.add(phone.group); phone.group.position.set(0, 0.05, 0);
  const phone2 = makePhone("nosignal", "#2a2f3a");
  c2.handR.add(phone2.group); phone2.group.position.set(0, 0.05, 0);
  const card = new THREE.Group();
  card.add(roundBox([0.056, 0.004, 0.036], 0.004, mat("#2f5aa8", { rough: 0.4 })), box([0.05, 0.0045, 0.008], mat("#e8e2d4"), [0, 0, 0.006], false));
  card.rotation.x = 0; okafor.handL.add(card); card.position.set(0, 0.04, 0);
  const watch = new THREE.Group();
  watch.add(roundBox([0.05, 0.016, 0.05], 0.01, mat("#2a2a2e", { metal: 0.6, rough: 0.3 })), box([0.038, 0.004, 0.038], mat("#f2ece0"), [0, 0.009, 0], false));
  okafor.handR.add(watch); watch.position.set(0, -0.06, 0);

  /* ---------------- choreography (global-t pure functions) ---------------- */
  const POS_A: Vec3 = [L.readerX, 0, -2.22];
  const POS_O: Vec3 = [L.readerX, 0, -1.4];
  const POS_M: Vec3 = [-2.6, 0, -3.12];
  const alexWalk = new Walk([[POS_A[0], POS_A[2]], [-3.0, -2.12]], 50.3, 0.85, 0.35);
  const okaWalk = new Walk([[POS_O[0], POS_O[2]], [L.readerX, -2.22]], 50.9, 0.9, 0.3);
  const TAP_Y = 0.65;
  const readerTap = (dz = 0): Vec3 => [L.readerX + 0.06, TAP_Y, L.readerZ + 0.13 + dz];
  const head = (p: Vec3): Vec3 => [p[0], 1.02, p[2]];

  const tAlexPull = cPay - 1.8, tAlexTap1 = cPay - 0.35, tFail1 = cSud - 1.1, tTap2 = cSud + 0.55, tFail2 = tTap2 + 1.1;
  const tPocket = cSome - 0.3, tCoins = cSome + 1.3, tCoinsEnd = cSome + 2.7;
  const tOkaTap = 52.45;

  const readerState = (t: number): ReaderState => {
    if (t < cPay) return "ready";
    if (t < tFail1) return "connecting";
    if (t < tTap2 + 0.1) return "noconn";
    if (t < tFail2) return "connecting";
    if (t < 45.4) return "noconn";
    if (t < tOkaTap + 0.2) return "cash";
    if (t < tOkaTap + 1.2) return "connecting";
    return "noconn";
  };
  const phoneKind = (t: number): PhoneScreen => (t < cPay ? "lock" : t < tFail1 ? "loading" : t < tTap2 + 0.1 ? "error" : t < tFail2 ? "loading" : "error");

  function poseAlex(t: number) {
    const w = alexWalk.at(t);
    const t0 = alexWalk.t0, t1 = alexWalk.t1;
    const yaw0 = alexWalk.at(t0 + 0.4).yaw;
    const walking = t >= t0 - 0.6 && t < t1 + 0.15;
    const pos = w.pos as Vec3;
    const yawF = t < t0 - 0.6 ? Math.PI : t < t0 ? turnTo(Math.PI, yaw0, (t - (t0 - 0.6)) / 0.6) : t < t1 + 0.15 ? w.yaw : turnTo(w.yaw, Math.PI, (t - t1 - 0.15) / 0.6);
    const resL = restHand(pos, yawF, -1), resR = restHand(pos, yawF, 1);
    const reach = (a: number, b: number, dz = 0): Seg => ({ a, b, pose: "reach", target: readerTap(dz) });
    const armL = arm(t, [
      { a: tAlexPull, b: tAlexTap1 + 0.3, pose: "phoneRead" },
      reach(tAlexTap1, tFail1 + 0.5),
      { a: tFail1 + 0.4, b: tTap2 - 0.05, pose: "phoneRead" },
      reach(tTap2 - 0.2, tFail2 + 0.5),
      { a: tFail2 + 0.4, b: tPocket + 0.2, pose: "phoneRead" },
      { a: tCoins, b: tCoinsEnd, pose: "reach", target: [L.readerX - 0.1, 0.585, -2.66] },
    ], resL);
    const armR = arm(t, [
      { a: tFail1 + 0.9, b: tTap2 - 0.2, pose: "shrug" },
      { a: tPocket, b: tCoins - 0.2, pose: "hips" },
      { a: tCoinsEnd + 0.3, b: alexWalk.t0 + 0.2, pose: "hips" },
    ], resR);
    const smile = 0.85 * (1 - ramp(t, tTap2 - 1.0, tFail1 + 0.6)) + 0.9 * ramp(t, tCoins, tCoins + 0.5) * 0.8;
    const conf = pulse(t, tFail1, tTap2 + 0.8, 0.5) * 0.7 + pulse(t, tFail2 + 0.2, tPocket + 0.6, 0.5) * 0.4;
    const frustrated = pulse(t, tFail2, tPocket + 0.4, 0.5) * 0.65;
    const worry = pulse(t, tPocket - 0.2, tCoins, 0.3) * 0.5;
    const atReader = t > tAlexTap1 - 0.3 && t < tFail1 + 0.3 || t > tTap2 - 0.4 && t < tFail2 + 0.3;
    const lookAt: Vec3 = atReader ? [L.readerX, 0.62, L.readerZ] : t > tFail1 + 0.4 && t < tPocket + 0.3 && !atReader ? [L.readerX + 0.05, 0.85, -2.1] : t >= tCoins && t < alexWalk.t0 ? head(POS_M) : head(POS_M);
    alex.update(t, {
      pos, yaw: yawF, dist: w.dist, speed: w.speed, armL, armR, look: walking ? undefined : t >= t1 + 0.15 ? head(POS_M) : lookAt, lean: t > tAlexTap1 - 0.3 && t < tCoinsEnd ? 0.1 : 0.04,
      expr: { smile: smile * (1 - conf * 0.7), confused: conf, frustrated, worry }, talk: talkIn(t, [[31.0, 32.4], [33.2, 34.3], [36.0, 36.9], [49.2, 50.0]]),
      headTilt: conf * 0.08,
    });
    const showPhone = t > tAlexPull - 0.2 && t < tPocket + 0.5;
    phone.group.visible = showPhone;
    if (showPhone) {
      const near = armL.pose === "reach";
      orient(alex.handL, phone.group, near ? [0.55, 0.6, 0.55] : [0, 0.32, 0.95], near ? [0, 0.35, -1] : [0, 1, -0.15]);
      phone.set(phoneKind(t));
    }
  }

  function poseOkafor(t: number) {
    const w = okaWalk.at(t);
    const pos = w.pos as Vec3, yaw = w.yaw;
    const resL = restHand(pos, yaw, -1), resR = restHand(pos, yaw, 1);
    const armR = arm(t, [
      { a: 33.0, b: 35.0, pose: "phoneRead" }, { a: 40.6, b: 42.4, pose: "phoneRead" }, { a: 45.8, b: 47.6, pose: "phoneRead" },
      { a: 48.2, b: 50.6, pose: "cross" },
    ], resR);
    const armL = arm(t, [
      { a: 48.2, b: 50.6, pose: "cross" },
      { a: 51.7, b: tOkaTap - 0.3, pose: "phoneRead" },
      { a: tOkaTap - 0.3, b: tOkaTap + 1.3, pose: "reach", target: readerTap(0.0) },
      { a: tOkaTap + 1.7, b: 55.0, pose: "shrug" },
    ], resL);
    const checking = armR.pose === "phoneRead";
    const frustrated = ramp(t, 40, 47) * 0.4 + pulse(t, tOkaTap + 0.9, 55.5, 0.5) * 0.35;
    const worry = pulse(t, 33, 36, 0.6) * 0.3 + ramp(t, 38, 44) * 0.2;
    const lookAt: Vec3 = checking ? [pos[0] - 0.2, 0.62, pos[2] - 0.2] : t >= 51.5 ? [L.readerX, 0.7, L.readerZ] : [L.readerX + 0.1, 0.9, -2.3];
    okafor.update(t, {
      pos, yaw, dist: w.dist, speed: w.speed, armL, armR, look: lookAt, lean: 0.03, headTilt: 0.07 * Math.sin(t * 0.5) + (t > 43 && t < 47 ? 0.12 : 0),
      expr: { frustrated, worry, confused: pulse(t, tOkaTap + 0.9, 55.2, 0.4) * 0.5 }, talk: 0,
    });
    const showCard = t > 51.6 && t < 55.2;
    card.visible = showCard;
    if (showCard) orient(okafor.handL, card, [0, 0.7, 0.7], [0, 0.3, -1]);
  }

  function poseMaya(t: number) {
    const turnA = 56.0, turnB = 56.9;
    const turned = ramp(t, turnA, turnB);
    const yaw = turnTo(0, Math.atan2(-1.15 - POS_M[0], -4.08 - POS_M[2]), turned);
    const resL = restHand(POS_M, yaw, -1), resR = restHand(POS_M, yaw, 1);
    const drawerOpen = pulse(t, cOffl - 1.2, cOffl + 0.9, 0.35);
    const coinAt: Vec3 = [L.readerX - 0.08, 0.585, -2.7], regAt: Vec3 = [-3.05, 0.6, -2.76];
    const tabAt: Vec3 = [-2.62, 0.575, -2.74];
    const armR = arm(t, [
      { a: cCash - 0.2, b: cCash + 1.5, pose: "reach", target: coinAt },
      { a: 44.2, b: 45.9, pose: "shrug" }, { a: 53.5, b: 54.9, pose: "shrug" },
      { a: 54.6, b: 56.1, pose: "reach", target: tabAt },
      { a: 56.6, b: 58.5, pose: "hips" },
    ], resR, "hold");
    const armL = arm(t, [
      { a: cCash + 0.6, b: cCash + 2.4, pose: "reach", target: regAt },
      { a: 44.2, b: 45.9, pose: "shrug" }, { a: 53.5, b: 54.9, pose: "shrug" },
      { a: 56.6, b: 58.5, pose: "hips" },
    ], resL, "hold");
    const looks: Vec3 = t < 37 ? head(POS_A) : t < 42 ? [L.readerX, 0.6, L.readerZ] : t < 46.4 ? head(POS_A) : t < 48.6 ? [L.readerX, 0.6, -2.7] : t < 51 ? head(POS_A) : t < tOkaTap + 0.4 ? head(POS_O) : t < 54.5 ? [L.readerX, 0.65, L.readerZ] : t < 56.0 ? [tabAt[0], 0.58, tabAt[2]] : [-1.15, 1.62, -4.08];
    const apolog = pulse(t, tFail1 + 0.3, 46.2, 0.5) + pulse(t, tOkaTap + 1.0, 55.0, 0.5);
    maya.update(t, {
      pos: POS_M, yaw, armL, armR, look: looks, lean: 0.05 + (t > 54.4 && t < 56.1 ? 0.12 : 0),
      expr: { smile: 0.75 * (1 - Math.min(1, apolog * 0.6)) + 0.35 * apolog, worry: 0.55 * Math.min(1, apolog), confused: pulse(t, 54.4, 57.5, 0.5) * 0.45 },
      talk: talkIn(t, [[31.2, 32.8], [34.0, 35.0], [43.0, 44.1], [48.0, 49.2], [53.6, 54.5]]), headTilt: apolog * 0.1 * Math.sin(Math.min(1, apolog) * 1.5),
    });
    room.drawer.position.z = -0.15 * drawerOpen;
    room.coins.visible = t >= cCash + 0.35 && t < cCash + 1.7;
  }

  const S = room.SEAT;
  function poseSeated(t: number) {
    const base = { sit: 1, seatH: 0.31, yaw: Math.PI, lean: 0.12 };
    c1.update(t, { ...base, pos: [S.t1.tx, 0, S.t1.cz + 0.02], armL: { pose: "type" }, armR: { pose: "type" }, look: [S.t1.tx, 0.72, S.t1.tz - 0.5], expr: { worry: 0.4 + 0.2 * Math.sin(t * 0.6), confused: 0.3 } });
    c3.update(t, { ...base, pos: [S.t3.tx, 0, S.t3.cz + 0.02], armL: { pose: "type" }, armR: { pose: "type" }, look: [S.t3.tx, 0.72, S.t3.tz - 0.5], expr: { frustrated: 0.35, confused: 0.3 } });
    c2.update(t, { ...base, lean: 0.06, pos: [S.t2.tx, 0, S.t2.cz + 0.02], armL: { pose: "rest" }, armR: { pose: "phoneRead" }, look: [S.t2.tx + 0.05, 0.62, S.t2.cz - 0.2], expr: { sad: 0.2, worry: 0.3 } });
    orient(c2.handR, phone2.group, [0, 0.5, 0.86], [0, 1, -0.3]);
  }

  /* ---------------- shots (tile [a,b] exactly, cut on narration cues) ---------------- */
  const A = si.a, B = si.b;
  const shots = [
    shot("wide-queue", A, cBut, { p: [4.3, 1.45, 2.0], l: [-1.4, 0.7, -2.4], fov: 38 }, { p: [3.4, 1.3, 1.2], l: [-1.7, 0.72, -2.4], fov: 38 }, { focus: 7.5, aperture: 0.012 }),
    shot("laptops", cBut, cMany, { p: [0.1, 1.0, 0.9], l: [1.9, 0.62, -1.7], fov: 34 }, { p: [0.9, 0.95, 0.5], l: [2.3, 0.6, -1.8], fov: 34 }, { focus: 3, aperture: 0.03 }),
    shot("reader-closeup", cMany, cSud, { p: [-1.0, 0.95, -2.05], l: [-2.2, 0.62, -2.62], fov: 26 }, { p: [-1.25, 0.82, -2.15], l: [-2.2, 0.63, -2.6], fov: 22 }, { focus: 1.35, focusB: 1.05, aperture: 0.03 }),
    shot("two-shot-fail", cSud, cSome, { p: [-0.3, 1.0, -1.9], l: [-2.3, 0.82, -2.75], fov: 30 }, { p: [-0.75, 1.0, -1.95], l: [-2.3, 0.82, -2.75], fov: 30 }, { focus: 2.2, aperture: 0.02 }),
    shot("cash-track", cSome, cOth, { p: [-0.2, 1.2, -2.15], l: [-2.0, 0.78, -2.65], fov: 32 }, { p: [-0.5, 0.85, -2.0], l: [-1.2, 0.62, -2.65], fov: 26 }, { focus: 2.0, focusB: 0.95, aperture: 0.03 }),
    shot("okafor-fail", cOth, cFix, { p: [0.2, 1.05, -1.2], l: [-2.4, 0.75, -2.55], fov: 34 }, { p: [-0.1, 1.0, -1.45], l: [-2.4, 0.75, -2.55], fov: 34 }, { focus: 2.0, aperture: 0.02 }),
    shot("maya-router", cFix, cOther, { p: [0.0, 1.35, -1.0], l: [-2.0, 0.95, -3.4], fov: 40 }, { p: [-0.3, 1.3, -1.3], l: [-1.9, 1.0, -3.5], fov: 40 }, { focus: 3.1, aperture: 0.025 }),
    shot("window-horizon", cOther, B, { p: [1.6, 0.98, -1.0], l: [2.4, 1.05, -30], fov: 30 }, { p: [2.2, 0.98, -2.6], l: [2.6, 1.1, -40], fov: 30 }, { focus: 30, aperture: 0.015 }),
  ];
  void cBecause;

  return {
    id: "s2", a: A, b: B, group, shots,
    background: room.sky, fog: { color: 0xc9d8e3, near: 20, far: 130 },
    grade(_t, g) { g.exposure = 1.0; g.vignette = 0.3; g.bloom = 0.3; },
    update(t) {
      room.update(t);
      room.reader1.set(readerState(t));
      room.reader2.set("offlineok");
      poseAlex(t); poseOkafor(t); poseMaya(t); poseSeated(t);
    },
    dispose() { room.dispose(); },
  };
}
