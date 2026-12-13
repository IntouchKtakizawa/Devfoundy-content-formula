import * as THREE from "three";
import { clamp, lerp, smooth } from "../../../../components/core/math";
import { cue, cueEnd, sceneInfo } from "../config";
import { ALEX, Actor, Walk, turnTo } from "../kit/character";
import { addRig } from "../kit/light";
import { shot } from "../kit/shots";
import type { Ctx, SceneModule, Shot, Vec3 } from "../kit/types";
import { makePhone, type PhoneScreen } from "../kit/props";
import { makeCity } from "./bed_city";
import { BED, DESK, makeRoom } from "./bed_room";
import { makePhoneBars } from "./bed_phone";

/**
 * s1 — "The Morning Everything Stopped". Warm morning in Alex's bedroom; every cut sits on a narration cue:
 *  not#0 (6.0) · entire (9.3) · phone (12.4) · chat (15.8) · nowhere (19.1) · glitch (23.0).
 */
const ph = (t: number, a: number, b: number) => smooth(clamp((t - a) / (b - a)));
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
/** local (x = actor right, z = actor forward) → world for an actor at pos with yaw */
const W = (pos: Vec3, yaw: number, lx: number, y: number, lz: number): Vec3 => [pos[0] + lx * Math.cos(yaw) + lz * Math.sin(yaw), y, pos[2] - lx * Math.sin(yaw) + lz * Math.cos(yaw)];

export function buildS1(ctx: Ctx): SceneModule {
  const si = sceneInfo("s1");
  const group = new THREE.Group();
  const rig = addRig(group, { key: 0xffe2b4, keyI: 3.4, dir: [4.5, 5.5, -6.5], sky: 0xeaf1ff, ground: 0xd9c0a0, fillI: 1.35, amb: 0.3, quality: ctx.quality, extent: 3.6, target: [0, 0.3, -0.2] });
  void rig;
  const room = makeRoom({ mood: "morning", corridor: true });
  const city = makeCity("day", 11);
  group.add(room.group, city.group);
  // the ceiling must block the sun, otherwise it floods the room from above
  const alex = new Actor(ALEX, 1);
  group.add(alex.root);
  const phone = makePhone("off");
  const bars = makePhoneBars();
  phone.group.add(bars.mesh);
  group.add(phone.group);
  let curScreen: PhoneScreen = "off";
  const setScreen = (k: PhoneScreen) => { if (k !== curScreen) { phone.set(k); curScreen = k; } };

  // ------------------------------------------------------------ cues
  const T = {
    a: si.a, b: si.b,
    imagine: cue("s1", "imagine"), waking: cue("s1", "waking"), disc: cue("s1", "discovering"),
    internet: cue("s1", "internet"), disappeared: cue("s1", "disappeared"), disappearedEnd: cueEnd("s1", "disappeared"),
    not: cue("s1", "not", 0), wifi: cue("s1", "wifi"), mobile: cue("s1", "mobile"), entire: cue("s1", "entire"), global: cue("s1", "global"),
    phone: cue("s1", "phone"), turns: cue("s1", "turns"), lights: cue("s1", "lights"), chat: cue("s1", "chat"), search: cue("s1", "search"),
    nowhere: cue("s1", "nowhere"), mistake: cue("s1", "mistake"), glitch: cue("s1", "glitch"), breakfast: cue("s1", "breakfast"),
  };
  const lampOnAt = T.lights + 0.28;

  // ------------------------------------------------------------ geometry anchors
  const BEDP: Vec3 = [-1.28, 0, -1.65], BEDY = 1.3;
  const STAND_PHONE: Vec3 = [-0.97, 0.416, -1.8]; // phone lying on the nightstand
  const holdR = W(BEDP, BEDY, 0.12, 0.82, 0.27), holdL = W(BEDP, BEDY, -0.12, 0.8, 0.27), lapL = W(BEDP, BEDY, -0.1, 0.5, 0.2);
  const restR = W(BEDP, BEDY, 0.225, 0.37, 0.16), restL = W(BEDP, BEDY, -0.225, 0.37, 0.16);
  const lampSwitch: Vec3 = [-0.84, 0.44, -1.96];
  const DESKP: Vec3 = [DESK.chair[0], 0, DESK.chair[1]];
  const deskPhoneSpot: Vec3 = [0.95, 0.58, -1.5];
  const walkToRouter = new Walk([[0.45, -0.82], [0.12, -0.95], [-0.05, -1.52]], 21.55, 1.0, 0.25);
  const walkOut = new Walk([[1.5, 0.75], [4.9, 0.75]], T.glitch, 0.95, 0.4);

  // ------------------------------------------------------------ shots
  const shots: Shot[] = [
    // 1 wake + phone (0 → not)
    { ...shot("wake", T.a, T.not, { p: [2.1, 1.3, 2.3], l: [-0.8, 0.72, -1.2], fov: 36 }, { p: [0.95, 1.05, 0.25], l: [-1.1, 0.8, -1.6], fov: 30 }, { focus: [-1.28, 0.9, -1.65], aperture: 0.012 }) },
    // 2 router close-up (not → mobile)
    shot("router", T.not, T.mobile, { p: [0.55, 0.78, -0.35], l: [-0.46, 0.58, -1.9], fov: 27 }, { p: [0.12, 0.72, -0.78], l: [-0.46, 0.57, -1.9], fov: 24 }, { focus: [-0.45, 0.55, -1.9], aperture: 0.045 }),
    // 3 phone bars (mobile → entire)
    shot("phone-bars", T.mobile, T.entire, { p: [-0.5, 0.92, -1.3], l: [-0.99, 0.86, -1.7], fov: 25 }, { p: [-0.62, 0.9, -1.4], l: [-0.99, 0.86, -1.7], fov: 22 }, { focus: [-0.99, 0.86, -1.7], aperture: 0.06 }),
    // 4 pull through the window to the skyline (entire → phone)
    {
      name: "window-pull", a: T.entire, b: T.phone, aperture: 0.0, focus: 9,
      keys: [
        { t: T.entire, p: [0.3, 1.25, -0.2], l: [0.35, 1.45, -2.6], fov: 28, v: 0.3 },
        { t: lerp(T.entire, T.phone, 0.42), p: [0.34, 1.5, -2.0], l: [0.4, 1.85, -8], fov: 34, v: 1 },
        { t: T.phone, p: [0.4, 4.3, -6.6], l: [0.5, 8.8, -34], fov: 46, v: 0.2 },
      ],
    },
    // 5 phone wakes, lamp (phone → chat)
    shot("lamp", T.phone, T.chat, { p: [0.6, 1.0, 0.1], l: [-1.1, 0.78, -1.7], fov: 32 }, { p: [0.3, 0.98, -0.35], l: [-1.1, 0.78, -1.7], fov: 29 }, { focus: [-1.25, 0.9, -1.65], aperture: 0.02 }),
    // 6 desk (chat → nowhere)
    shot("desk", T.chat, T.nowhere, { p: [1.7, 1.25, -0.15], l: [0.5, 0.8, -1.6], fov: 34 }, { p: [1.45, 1.12, -0.3], l: [0.5, 0.82, -1.6], fov: 30 }, { focus: [0.6, 0.9, -1.3], aperture: 0.02 }),
    // 7 mistake → replug (nowhere → glitch)
    {
      name: "mistake", a: T.nowhere, b: T.glitch, focus: [0.5, 0.9, -1.1], aperture: 0.012,
      keys: [
        { t: T.nowhere, p: [-0.95, 1.1, 0.6], l: [0.5, 0.8, -1.2], fov: 36, v: 0.4 },
        { t: 21.5, p: [-0.85, 1.05, 0.3], l: [0.15, 0.8, -1.4], fov: 34, v: 0.8 },
        { t: T.glitch, p: [-1.0, 1.15, 0.3], l: [0.1, 0.85, -1.6], fov: 34, v: 0.2 },
      ],
    },
    // 8 corridor walk-out (glitch → end)
    shot("corridor", T.glitch, T.b, { p: [6.1, 0.98, 0.75], l: [2.4, 0.74, 0.75], fov: 33 }, { p: [6.3, 0.95, 0.77], l: [2.6, 0.76, 0.75], fov: 34 }, { focus: 3.4, focusB: 2.6, aperture: 0.025 }),
  ];
  // tiling check (build-time assert)
  shots.forEach((s, i) => { if (!(s.b > s.a) || (i && Math.abs(s.a - shots[i - 1].b) > 1e-9)) throw new Error("s1 shots must tile"); });
  if (shots[0].a !== si.a || shots[shots.length - 1].b !== si.b) throw new Error("s1 shots must span the scene window");

  // ------------------------------------------------------------ per-frame
  const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpV3 = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), flatQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  const lookM = new THREE.Matrix4();

  const camStart = (t: number) => { let sh = shots[0]; for (const x of shots) if (t >= x.a) sh = x; return new THREE.Vector3(...sh.keys[0].p); };

  function update(t: number) {
    // ---- room animation
    const lampK = ph(t, lampOnAt, lampOnAt + 0.12);
    room.setLamp(lampK);
    room.setStrings(ph(t, lampOnAt + 0.15, lampOnAt + 0.6));
    room.setRouter(t, t < T.wifi - 0.02 ? "ok" : t < T.glitch - 0.45 ? "dead" : t < T.glitch - 0.15 ? "off" : "boot");
    room.setSpinner(t, true);
    room.animateDust(t);
    city.update(t);
    room.doorG.rotation.y = -1.38;

    // ---- Alex
    const onBed = t < T.chat, atDesk = t >= T.chat && t < T.nowhere + 0.6, walking = t >= T.glitch;
    let pos: Vec3 = BEDP, yaw = BEDY, sit = 1, seatH = BED.seatH, lean = 0, headPitch = 0, headTilt = 0, talk = 0;
    let armR: { pose: "rest" | "reach" | "headScratch" | "shrug" | "swing" | "type" | "hips"; target?: Vec3; w?: number } = { pose: "rest" };
    let armL: typeof armR = { pose: "rest" };
    const expr: Record<string, number> = {};
    let lookAt: Vec3 | undefined = undefined, lookW = 1;
    let dist = 0, speed = 0, chairYaw = 0;
    let holdHand: "R" | "L" | null = null, phoneKind: PhoneScreen = "off", phoneAt: Vec3 | null = null, phoneFlat = 0;

    if (onBed) {
      // slump → stretch/yawn → reach for the phone → read it
      const slump = 1 - ph(t, 1.0, 1.5);
      lean = 0.28 * slump; headPitch = 0.4 * slump; expr.worry = 0.2 * slump;
      const st = ph(t, 1.3, 2.0) * (1 - ph(t, 2.7, 3.2)); // stretch envelope
      if (st > 0.01) {
        const up: Vec3 = W(BEDP, BEDY, 0.18, 1.02, 0.1), upL: Vec3 = W(BEDP, BEDY, -0.18, 1.02, 0.1);
        armR = { pose: "reach", target: mix(restR, up, st) }; armL = { pose: "reach", target: mix(restL, upL, st) };
        lean = lerp(lean, -0.22, st); headPitch = lerp(headPitch, -0.3, st); expr.surprise = 0.85 * st; talk = 0.0;
      }
      const reachA = ph(t, 3.0, 3.45), toFace = ph(t, 3.45, 4.3);
      if (t >= 3.0) {
        let tgt: Vec3 = mix(restR, [STAND_PHONE[0], STAND_PHONE[1] + 0.045, STAND_PHONE[2]], reachA);
        tgt = mix(tgt, holdR, toFace);
        armR = { pose: "reach", target: tgt }; lean = lerp(lean, 0.36 * (1 - toFace) + 0.05, reachA);
      }
      if (t >= 3.45) holdHand = "R";
      headPitch = lerp(headPitch, 0.15, ph(t, 3.2, 3.8));
      lookAt = t < 3.45 ? [STAND_PHONE[0], 0.5, STAND_PHONE[2]] : [holdR[0], holdR[1], holdR[2]];
      // phone content timeline
      phoneKind = t < 3.45 ? "off" : t < T.internet + 0.35 ? "lock" : t < T.disappearedEnd ? "loading" : "nosignal";
      if (t >= T.disappeared) { expr.confused = 0.8 * ph(t, T.disappeared, T.disappearedEnd); }
      if (t >= T.mobile) { expr.confused = 0.4; expr.worry = 0.7 * ph(t, T.mobile, T.mobile + 0.8); }
      if (t >= T.entire) {
        // phone drops to the lap (left hand), pull-out shot is looking away
        holdHand = "L"; armR = { pose: "rest" };
        const lift = ph(t, T.phone + 0.1, T.turns);
        armL = { pose: "reach", target: mix(lapL, holdL, lift) };
        phoneKind = t < T.turns ? "off" : "lock";
        lean = 0.12 * (1 - lift); headPitch = lerp(0.3, 0.12, lift);
        lookAt = [holdL[0], holdL[1], holdL[2]];
        expr.worry = 0.5; expr.confused = 0.3;
        // lamp: right arm reaches the switch on "lights"
        const reachLamp = ph(t, T.lights - 0.25, T.lights + 0.2) * (1 - ph(t, T.lights + 0.45, T.lights + 0.95));
        if (reachLamp > 0.005) { armR = { pose: "reach", target: mix(restR, lampSwitch, reachLamp) }; lean = Math.max(lean, 0.3 * reachLamp); lookAt = [holdL[0], holdL[1], holdL[2]]; }
        if (t >= lampOnAt) { lookAt = mix([holdL[0], holdL[1], holdL[2]], [0.6, 1.0, 0.1], ph(t, lampOnAt + 0.1, lampOnAt + 0.5)); expr.surprise = 0.0; expr.smile = 0.55 * ph(t, lampOnAt, lampOnAt + 0.4) * (1 - ph(t, T.chat - 0.5, T.chat)); expr.worry = lerp(0.5, 0.15, ph(t, lampOnAt, lampOnAt + 0.4)); }
      }
      phoneAt = null;
      if (t < 3.45) { phoneAt = STAND_PHONE; phoneFlat = 1; }
    } else if (atDesk) {
      // at the desk: phone in the right hand shows the chat error, left hand on the mouse
      pos = DESKP; yaw = Math.PI; seatH = DESK.seatH; sit = 1;
      const rise = ph(t, T.chat, T.chat + 0.5);
      holdHand = "L";
      const holdD = W(pos, yaw, -0.1, 0.84, 0.27);
      const restD = W(pos, yaw, -0.225, 0.4, 0.18);
      const down = ph(t, T.nowhere - 0.5, T.nowhere + 0.4);
      armL = { pose: "reach", target: mix(mix(restD, holdD, rise), deskPhoneSpot, down) };
      armR = { pose: "reach", target: [0.27, 0.605 + Math.sin(t * 2.1) * 0.003, -1.57] };
      lean = 0.1 + 0.05 * Math.sin(t * 0.9);
      lookAt = down > 0.6 ? [0.62, 0.9, -1.85] : [holdD[0], holdD[1] + 0.05, holdD[2]];
      if (t > T.search - 0.6 && t < T.search + 0.6) lookAt = [0.62, 0.95, -1.85];
      phoneKind = "chat-failed";
      expr.frown = 0.5 * ph(t, T.chat, T.chat + 0.8); expr.worry = 0.5 * ph(t, T.search, T.nowhere); expr.confused = 0.4;
      if (down > 0.995) { holdHand = null; phoneAt = deskPhoneSpot; phoneFlat = 1; }
    } else if (!walking) {
      // desk → swivel to face the room → stand → walk to the router and re-plug it (nowhere+0.6 → glitch)
      const swivel = ph(t, 19.7, 20.6), stand = ph(t, 21.1, 21.55);
      phoneAt = deskPhoneSpot; phoneFlat = 1; phoneKind = "chat-failed";
      chairYaw = lerp(0, Math.PI, swivel);
      seatH = DESK.seatH; sit = 1 - stand;
      const w = walkToRouter.at(t), moving = t >= walkToRouter.t0;
      const faceRouter = Math.atan2(-0.4 - -0.05, -1.9 - -1.52);
      if (!moving) {
        pos = mix(DESKP, [0.45, 0, -0.82], stand); yaw = lerp(Math.PI, 2 * Math.PI, swivel);
      } else {
        pos = w.pos; dist = w.dist; speed = w.speed;
        yaw = turnTo(turnTo(2 * Math.PI, w.yaw, (t - walkToRouter.t0) / 0.3), faceRouter, (t - (walkToRouter.t1 - 0.3)) / 0.3);
      }
      const scratch = ph(t, 20.5, 20.9) * (1 - ph(t, 21.05, 21.3));
      const shrug = ph(t, 21.35, 21.7) * (1 - ph(t, 21.85, 22.1));
      lean = lerp(0.1, 0.0, swivel);
      if (scratch > 0.02) armR = { pose: "headScratch" };
      if (shrug > 0.01) { armL = { pose: "shrug", w: shrug }; armR = { pose: "shrug", w: shrug }; }
      if (speed > 0.05) { armL = { pose: "swing" }; armR = { pose: "swing" }; }
      const plug = ph(t, walkToRouter.t1 - 0.1, T.glitch - 0.35);
      if (plug > 0.01) { armR = { pose: "reach", target: mix(W(pos, yaw, 0.2, 0.4, 0.1), [-0.33, 0.56, -1.88], plug) }; lean = 0.12 * plug; }
      lookAt = moving && t > walkToRouter.t1 - 0.3 ? [-0.45, 0.62, -1.95] : [0.4, 0.9, 3];
      lookW = moving && t > walkToRouter.t1 - 0.3 ? 1 : 0.6 * ph(t, 20.1, 20.6);
      expr.worry = lerp(0.9, 0.2, ph(t, 21.6, 22.6)) * (t > 20.0 ? 1 : 0.5); expr.confused = 0.5 * swivel * (1 - ph(t, 21.6, 22.6)); expr.frown = 0.3 * (1 - ph(t, 21.6, 22.4)); expr.smile = 0.55 * ph(t, 22.6, 23.0);
      headTilt = 0.12 * swivel * (1 - stand);
    } else {
      // corridor walk-out
      const w = walkOut.at(t);
      pos = w.pos; yaw = w.yaw; dist = w.dist; speed = w.speed; sit = 0;
      armL = { pose: "swing" }; armR = { pose: "swing" };
      expr.smile = 0.75 * ph(t, T.glitch + 0.3, T.glitch + 1.3); expr.worry = 0.2 * (1 - ph(t, T.glitch, T.glitch + 1));
      lookAt = [6.1, 1.0, 0.75]; lookW = 0.7 * ph(t, T.glitch + 0.6, T.glitch + 1.4);
    }
    room.chair.rotation.y = chairYaw;
    alex.update(t, { pos, yaw, sit, seatH, dist, speed, armL, armR, look: lookAt, lookW, expr, lean, headPitch, headTilt, talk });
    alex.root.updateMatrixWorld(true);

    // ---- phone follows the hand / rests on a surface
    setScreen(phoneKind);
    const barsNone = t >= T.mobile + 0.3;
    bars.set(barsNone ? "none" : "bars");
    if (phoneAt) {
      phone.group.position.set(...phoneAt);
      phone.group.quaternion.copy(flatQ);
      phone.group.position.y += 0.008;
      phone.group.visible = true;
    } else if (holdHand) {
      const hand = holdHand === "R" ? alex.handR : alex.handL;
      hand.getWorldPosition(tmpV);
      const head = new THREE.Vector3(pos[0], 0.97, pos[2]).lerp(camStart(t), 0.5);
      const pick = holdHand === "R" && t < 4.3 ? ph(t, 3.45, 4.1) : 1;
      const down = atDesk ? ph(t, T.nowhere - 0.5, T.nowhere + 0.4) : 0;
      tmpV3.copy(head).sub(tmpV).normalize().multiplyScalar(0.045 * pick * (1 - down));
      phone.group.position.copy(tmpV).add(tmpV3).add(tmpV2.set(0, lerp(lerp(-0.04, 0.05, pick), -0.004, down), 0));
      lookM.lookAt(head, phone.group.position, new THREE.Vector3(0, 1, 0));
      tmpQ.setFromRotationMatrix(lookM);
      phone.group.quaternion.slerpQuaternions(flatQ, tmpQ, pick * (1 - down));
      phone.group.visible = true;
    }
    phone.group.visible = !walking;
  }

  return {
    id: "s1", a: si.a, b: si.b, group, shots, update,
    background: 0xd9c8ae, fog: { color: 0xf0dfc6, near: 8, far: 150 },
    grade(t, g) { g.exposure = 1.1; g.bloom = 0.34; g.vignette = 0.3; void t; },
    dispose() { room.dispose(); city.dispose(); },
  };
}
