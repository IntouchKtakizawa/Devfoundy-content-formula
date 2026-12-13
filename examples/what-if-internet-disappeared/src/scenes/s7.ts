import * as THREE from "three";
import { cue, FPS, sceneInfo } from "../config";
import { Actor, ALEX, makeNPC, Walk } from "../kit/character";
import { addRig } from "../kit/light";
import { box, cyl, glowMat, mat, sph } from "../kit/materials";
import { makeMug, textPlane } from "../kit/props";
import type { Ctx, SceneModule, Shot } from "../kit/types";
import { clamp, lerp, mulberry32, smooth } from "../../../../components/core/math";
import { buildStreet, busStop, clockPost, marketStall, noticeBoard, paperNote, PV, WARM } from "./city_street";
import { kid, Person } from "./city_people";

type V3 = [number, number, number];
const PI = Math.PI;

/** s7 — One Week Later: the same street, adapted. Paper, cash, voices, a library full of people, and friends who simply turn up. */
export function buildS7(ctx: Ctx): SceneModule {
  const si = sceneInfo("s7");
  const group = new THREE.Group();
  const rig = addRig(group, { key: 0xffe3c0, keyI: 2.0, dir: [-6, 13, 9], sky: 0xdfe0dc, ground: 0x7a6c5c, fillI: 1.15, amb: 0.12, quality: ctx.quality, extent: 15 });
  const street = buildStreet(group, WARM, { seed: 9, phase: 3 });
  const ups: ((t: number, tc: number) => void)[] = [];
  const add = <T extends Person>(p: T) => { group.add(p.a.root); return p; };
  const yRoad = (x: number) => PV * smooth(clamp((Math.abs(x) - 2.1) / 0.25)); // dips onto the road across the cross street

  // ---------------------------------------------------------------- timings (all from narration cues)
  const T = {
    a: si.a, b: si.b, s2: cue("s7", "Cash") - 0.1, s3: cue("s7", "Businesses") - 0.1, s4: cue("s7", "communication") + 1.0, s5: cue("s7", "then") - 0.1,
    s6: cue("s7", "because") + 0.5, s7: cue("s7", "Libraries") - 0.1, s8: cue("s7", "Radios") - 0.2,
  };
  const inShot = (tc: number, a: number, b: number) => tc >= a && tc < b;

  // ---------------------------------------------------------------- bunting + noticeboards + paper everywhere
  {
    const tri = new THREE.Shape(); tri.moveTo(-0.1, 0); tri.lineTo(0.1, 0); tri.lineTo(0, -0.24); tri.closePath();
    const geo = new THREE.ShapeGeometry(tri);
    const cols = ["#d0573a", "#e8b030", "#3a7a8a", "#6a9a4a", "#f1ece0", "#a04a7a"];
    const flags: THREE.Matrix4[] = [], fc: THREE.Color[] = [];
    for (const x of [-20, -13, -6, 7, 14, 21]) {
      const n = 15;
      for (let i = 0; i <= n; i++) {
        const u = i / n, z = lerp(-4.15, 4.15, u), y = 4.9 - 0.45 * Math.sin(u * PI);
        if (i > 0) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0)); flags.push(new THREE.Matrix4().compose(new THREE.Vector3(x + 0.1, y - 0.02, z), q, new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeRotationY(PI / 2))); fc.push(new THREE.Color(cols[(i + Math.abs(x)) % cols.length | 0])); }
      }
      const pts: THREE.Vector3[] = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(new THREE.Vector3(x + 0.1, 4.9 - 0.45 * Math.sin(u * PI) + 0.02, lerp(-4.15, 4.15, u))); }
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x4a3a2a })));
    }
    const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), flags.length);
    flags.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, fc[i]); }); im.frustumCulled = false; im.castShadow = false; group.add(im);
  }
  const noteTexts = [["BACK AT", "2 O'CLOCK"], ["CASH", "WELCOME"], ["BAKE SALE", "Sat 10am"], ["LOST CAT", "ginger, shy"], ["SWAP", "BOOKS"], ["CHESS", "CLUB Weds"], ["OPEN", "come in!"], ["FRESH", "TODAY"]];
  {
    let n = 0; const r = mulberry32(8);
    for (const sh of Object.values(street.shops)) {
      if (sh.kind === "stoop") continue;
      const cnt = 2 + Math.floor(r() * 2);
      for (let i = 0; i < cnt; i++) {
        const lx = -sh.w / 2 + 0.7 + r() * (sh.w - 1.4), ly = 0.95 + r() * 0.9;
        const note = paperNote(noteTexts[(n++) % noteTexts.length], 0.34, 0.26, (r() - 0.5) * 0.2, ["#f3ecd0", "#fbe4c8", "#e8f0d8", "#e0ecf4"][n % 4]);
        const w = sh.toWorld(lx, ly, -0.085); note.position.set(w[0], w[1], w[2]); note.rotation.y = sh.yawFor(0); group.add(note);
      }
    }
  }
  const nb1 = noticeBoard("COMMUNITY BOARD", [["LOST CAT", "ginger, answers", "to Biscuit"], ["BAKE SALE", "Sat 10am", "town hall"], ["SWAP", "BOOKS", "library hall"], ["PIANO", "LESSONS", "ask inside"], ["FOUND", "blue scarf", "at the cafe"], ["CHESS", "CLUB", "Weds 6pm"], ["BUS 14", "moved to", "Elm St stop"], ["HELP", "wanted to", "carry shopping"]], 4);
  nb1.position.set(-3.2, PV, -3.5); group.add(nb1);
  const nb2 = noticeBoard("NEIGHBOURS", [["TOOLS", "to lend", "ask No. 42"], ["CHOIR", "tonight", "7pm"], ["FREE", "kittens", "ask at No. 7"], ["GARDEN", "SWAP", "Sunday"]], 11);
  nb2.position.set(5.6, PV, 3.5); nb2.rotation.y = PI; group.add(nb2);

  // ---------------------------------------------------------------- clock, stall, bus stop, radio
  const clock = clockPost(); clock.group.position.set(4.5, PV, -3.6); group.add(clock.group);
  const stall = marketStall(5, "#d0573a"); stall.position.set(18.5, PV, 3.5); stall.rotation.y = PI; group.add(stall);
  const stall2 = marketStall(6, "#3a7a8a"); stall2.position.set(21.4, PV, 3.5); stall2.rotation.y = PI; group.add(stall2);
  const bus = busStop(["BUS 14", "07:10  07:40", "08:10  08:40", "09:10  09:40", "10:10  10:40", "printed daily"]); bus.position.set(12.0, PV, 3.5); bus.rotation.y = PI; group.add(bus);
  const radio = new THREE.Group(); {
    radio.add(box([0.36, 0.22, 0.14], mat("#9a5a30", { rough: 0.5 }), [0, 0.11, 0]), box([0.38, 0.03, 0.15], mat("#2a2a2e"), [0, 0.235, 0], false));
    radio.add(cyl(0.055, 0.02, mat("#1a1a1c"), [-0.1, 0.11, 0.075]).rotateX(PI / 2));
    radio.add(box([0.12, 0.05, 0.01], glowMat("#ffcf80", 1.6), [0.09, 0.14, 0.073], false), cyl(0.006, 0.4, mat("#aaa"), [0.12, 0.42, -0.03], false));
    radio.position.set(14.0, PV + 0.14, -3.78); group.add(radio);
  }
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.008, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.4, depthWrite: false })); m.position.set(14.0, PV + 0.45, -3.76); group.add(m); rings.push(m); }
  ups.push((t) => { rings.forEach((m, i) => { const u = ((t * 0.5 + i / 3) % 1 + 1) % 1; m.scale.setScalar(0.4 + u * 2.2); (m.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - u); }); });
  // bench in front of the bus stop's neighbour + a stool by the stoop
  group.add(cyl(0.14, 0.03, mat("#8a5a3a"), [13.2, PV + 0.34, -3.0]), cyl(0.02, 0.32, mat("#444"), [13.2, PV + 0.17, -3.0]));

  // ---------------------------------------------------------------- people
  const chat = (sa: number, sb: number, x: number, z: number, yaw: number, o: { la?: Partial<Parameters<typeof makeNPC>[1]>; lb?: Partial<Parameters<typeof makeNPC>[1]>; mug?: boolean } = {}) => {
    const a = add(new Person(makeNPC(sa, { accessory: [], ...o.la }), null, "R", o.mug ? makeMug("#d9a431") : undefined, false));
    const b = add(new Person(makeNPC(sb, { accessory: [], ...o.lb }), null));
    const nx = Math.cos(yaw), nz = -Math.sin(yaw); // lateral axis
    const pa: V3 = [x - nx * 0.42, PV, z - nz * 0.42], pb: V3 = [x + nx * 0.42, PV, z + nz * 0.42];
    ups.push((t) => {
      const k = Math.sin(t * 1.3 + sa) > 0 ? 1 : 0, s = smooth(clamp(Math.sin(t * 1.3 + sa) * 0.5 + 0.5));
      a.pose(t, { pos: pa, yaw: yaw + PI / 2 + 0.15, armL: { pose: k ? "point" : "hips" }, armR: { pose: o.mug ? "hold" : k ? "hold" : "rest" }, look: [pb[0], 0.95, pb[2]], expr: { smile: 0.7, laugh: 0.2 * (1 - s) }, talk: k ? 0.9 : 0, headTilt: 0.05 });
      b.pose(t, { pos: pb, yaw: yaw - PI / 2 - 0.15, armL: { pose: k ? "rest" : "hold" }, armR: { pose: k ? "cross" : "shrug" }, look: [pa[0], 0.95, pa[2]], expr: { smile: 0.6, laugh: 0.3 * s }, talk: k ? 0 : 0.9, headTilt: -0.05 });
    });
  };
  chat(301, 302, -11.8, -3.2, 0, { mug: true });
  chat(303, 304, -20.0, 3.2, 0);
  chat(305, 306, 8.5, -3.3, 0.1);
  chat(307, 308, -14.8, 3.1, 0);
  chat(309, 310, 20.4, -3.1, 0);
  // walkers with shopping, a bike, a pram-free morning stroll
  const stroll = (seed: number, path: [number, number][], t0: number, speed: number, o: Partial<Parameters<typeof makeNPC>[1]> = {}, carry = false) => {
    const p = add(new Person(makeNPC(seed, { accessory: [], ...o }), null)); const w = new Walk(path, t0, speed, 0.4);
    ups.push((t) => { const s = w.at(t); p.pose(t, { ...s, pos: [s.pos[0], PV, s.pos[2]], armL: { pose: carry ? "carry" : "swing" }, armR: { pose: "swing" }, look: [s.pos[0] + Math.sin(s.yaw) * 2, 1.0, s.pos[2] + Math.cos(s.yaw) * 2], expr: { smile: 0.5 } }); });
  };
  stroll(311, [[-27, -3.1], [-12.5, -3.1]], 164, 0.62, {}, true);
  stroll(312, [[24, 3.2], [8, 3.2]], 170, 0.64);
  stroll(313, [[-8.5, 3.2], [-26, 3.2]], 168, 0.6, {}, true);
  stroll(314, [[10, -3.1], [26, -3.1]], 172, 0.66);
  stroll(315, [[-2.5, 3.3], [-8, 3.3]], 172, 0.5);
  // market: vendor, customer paying with coins, queue
  {
    const vend = add(new Person(makeNPC(320, { top: "apron", topColor: "#7a4f2a", accent: "#e8e0c8", hair: "bun" }), null));
    const cust = add(new Person(makeNPC(321, { hair: "short", top: "coat", topColor: "#4a6f5a" }), null));
    const cust2 = add(new Person(makeNPC(322, { hair: "long", top: "tee", topColor: "#c9674a" }), null));
    const coin = sph(0.025, mat("#d9b24a", { metal: 0.8, rough: 0.3 }), [0, 0, 0], false);
    const hold = new Person(makeNPC(323, { hair: "curly", top: "hoodie", topColor: "#3a7a8a", accessory: [] }), null, "R", coin, false); add(hold);
    ups.push((t) => {
      const x = 18.5, k = Math.sin(t * 1.6) * 0.5 + 0.5;
      vend.pose(t, { pos: [x, PV, 4.05], yaw: PI, armR: { pose: "reach", target: [x + 0.15 - 0.1 * k, PV + 0.9, 3.35] }, armL: { pose: "hips" }, look: [x + 0.8, 1.0, 2.5], expr: { smile: 0.9 }, talk: 0.5 });
      cust.pose(t, { pos: [x + 0.2, PV, 2.7], yaw: 0, armR: { pose: "reach", target: [x + 0.05, PV + 0.92, 3.4 - 0.2 * k] }, armL: { pose: "hold" }, look: [x, 1.0, 4.0], expr: { smile: 0.6 }, talk: 0.3 });
      cust2.pose(t, { pos: [x + 1.1, PV, 2.6], yaw: 0.2, armL: { pose: "carry" }, armR: { pose: "rest" }, look: [x + 0.4, 1.0, 3.6], expr: { smile: 0.5 } });
      hold.pose(t, { pos: [x + 2.9, PV, 2.7], yaw: -0.1, armR: { pose: "hold" }, armL: { pose: "point", target: [x + 3.1, 1.0, 3.6] }, look: [x + 3.0, 1.0, 3.7], expr: { smile: 0.5 } });
    });
    group.add(new THREE.Group());
  }
  // bus stop: a person reading the printed timetable, a couple waiting
  {
    const rd = add(new Person(makeNPC(330, { hair: "short", top: "coat", topColor: "#7a5f3a" }), null));
    const np = new THREE.Group(); np.add(box([0.26, 0.34, 0.012], mat("#efe9d8", { rough: 0.9 }), [0, 0, 0], false)); const hd = textPlane(["DAILY", "LANTERN"], 0.22, 0.12, { color: "#222", bg: null, weight: "800" }); hd.position.set(0, 0.11, 0.008); np.add(hd);
    const wt = add(new Person(makeNPC(331, { hair: "buzz", top: "tee", topColor: "#6a7a8f" }), null, "R", np, true));
    const wt2 = add(new Person(makeNPC(332, { hair: "pony", top: "shirt", topColor: "#d9a431" }), null));
    ups.push((t) => {
      rd.pose(t, { pos: [11.4, PV, 2.75], yaw: PI, armR: { pose: "point", target: [11.9, PV + 0.9, 3.25] }, armL: { pose: "rest" }, look: [11.9, 0.9, 3.3], expr: { smile: 0.4 }, headPitch: 0.05 });
      wt.pose(t, { pos: [12.9, PV, 3.0], yaw: PI - 0.4, armR: { pose: "hold" }, armL: { pose: "hold" }, look: [12.8, 0.7, 2.7], expr: { smile: 0.3 }, lean: 0.04 });
      wt2.pose(t, { pos: [13.8, PV, 2.6], yaw: PI + 0.5, armL: { pose: "cross" }, armR: { pose: "rest" }, look: [13.0, 1.0, 1.0], expr: { smile: 0.4 }, sway: Math.sin(t * 0.7) });
    });
  }
  // bakery: shopkeeper writing in a ledger, a calm queue holding paper slips
  {
    const sh = street.shops["F2"];
    const keeper = add(new Person(makeNPC(340, { top: "apron", topColor: "#c9a06a", accent: "#7a4a2a", hair: "bun" }), null));
    ups.push((t) => {
      const w = sh.toWorld(-0.25, 0.36, -3.55);
      keeper.pose(t, { pos: w, yaw: PI * 0 + 0.0, armR: { pose: "type" }, armL: { pose: "hold" }, look: sh.toWorld(-0.25, 0.9, -2.95), expr: { smile: 0.6 }, headPitch: 0.15 });
    });
    const ledger = box([0.3, 0.02, 0.22], mat("#efe6cc", { rough: 0.9 }), [0, 0, 0], false); const lw = street.shops["F2"].toWorld(-0.25, 0.93, -3.0); ledger.position.set(lw[0], lw[1], lw[2]); group.add(ledger);
    [[341, -18.0], [342, -16.8], [343, -15.7]].forEach(([seed, x], i) => {
      const p = add(new Person(makeNPC(seed, { accessory: [] }), null, "R", box([0.1, 0.14, 0.01], mat("#f2ecd8"), [0, 0, 0], false), true));
      ups.push((t) => p.pose(t, { pos: [x, PV, -2.9 - i * 0.0], yaw: -0.15 + i * 0.1, armR: { pose: "hold" }, armL: { pose: i === 1 ? "hips" : "rest" }, look: [x + 0.4, 1.0, -4], expr: { smile: 0.6 }, headTilt: Math.sin(t * 0.6 + i) * 0.05 }));
    });
  }
  // library: readers at tables (seen through the glass), people with books on the pavement
  {
    const lib = street.shops["F4"];
    const iw = lib.w - 0.8, x0 = -lib.w / 2 + 0.4;
    const spots: [number, number, number, number][] = []; // [local x, local z, yaw, seed]
    for (let i = 0; i < 2; i++) { const tx = x0 + iw * (0.27 + i * 0.46); spots.push([tx - 0.4, -2.08, 0, 350 + i * 4], [tx + 0.4, -2.08, 0, 351 + i * 4], [tx - 0.4, -0.92, PI, 352 + i * 4], [tx + 0.4, -0.92, PI, 353 + i * 4]); }
    spots.forEach(([lx, lz, yaw, seed], i) => {
      if (i === 7) return;
      const book = new THREE.Group(); book.add(box([0.2, 0.03, 0.15], mat(["#8a2a2a", "#2a4f6a", "#3f6a3a", "#c9a14a"][i % 4], { rough: 0.6 }), [0, 0, 0], false));
      const p = add(new Person(makeNPC(seed, { accessory: i % 3 === 0 ? ["glasses"] : [], hair: (["short", "bun", "curly", "long", "side", "pony"] as const)[i % 6] }), null, "R", book, false));
      ups.push((t) => {
        const w = lib.toWorld(lx, 0.36, lz + (yaw === 0 ? -0.06 : 0.06));
        p.pose(t, { pos: w, yaw: lib.yawFor(yaw), sit: 1, seatH: 0.3, armL: { pose: "type" }, armR: { pose: "type" }, look: lib.toWorld(lx, 0.92, lz + (yaw === 0 ? 0.5 : -0.5)), expr: { smile: 0.25 + 0.2 * (i % 2) }, headPitch: 0.25, lean: 0.12 });
      });
    });
    [[360, -7.2], [361, -5.9], [362, -4.9]].forEach(([seed, x], i) => {
      const bk = box([0.16, 0.2, 0.04], mat(["#2a4f6a", "#8a2a2a", "#3f6a3a"][i], { rough: 0.6 }), [0, 0, 0], false);
      const p = add(new Person(makeNPC(seed, { accessory: [] }), null, "R", bk, false));
      const w = new Walk([[x - 3 - i, -3.1], [x, -3.1]], 170 + i * 3, 0.55, 0.4);
      ups.push((t) => { const s = w.at(t); p.pose(t, { ...s, pos: [s.pos[0], PV, s.pos[2]], armR: { pose: "carry" }, armL: { pose: "swing" }, look: [s.pos[0] + 2, 1.0, s.pos[2]], expr: { smile: 0.5 } }); });
    });
  }
  // noticeboard readers (one pinning a note)
  [[370, -3.9, -2.45, 0.25, false], [371, -2.8, -2.45, -0.2, false], [372, -2.2, -2.9, -0.5, true]].forEach(([seed, x, z, yaw, pin]) => {
    const p = add(new Person(makeNPC(seed as number, { accessory: [] }), null));
    ups.push((t) => p.pose(t, { pos: [x as number, PV, z as number], yaw: PI + (yaw as number), armR: pin ? { pose: "reach", target: [-3.1 + Math.sin(t * 2) * 0.03, PV + 1.45, -3.42] } : { pose: "point", target: [-3.2 + (x as number) * 0.1, 1.35, -3.4] }, armL: { pose: pin ? "hold" : "hips" }, look: [-3.2, 1.45, -3.45], expr: { smile: 0.4 }, headPitch: -0.1 }));
  });
  // radio group around the stoop
  {
    const listeners: [number, number, number, number, number, string, boolean][] = [
      // seed, x, y, z, yaw, topColor, mug
      [380, 13.3, PV + 0.42, -4.12, 0.2, "#a65a2a", true], [381, 14.8, PV + 0.28, -3.95, -0.25, "#3b6ea5", false],
      [22, 12.5, PV, -3.3, PI / 2 + 0.5, "#4a9a6b", true], [382, 15.5, PV, -3.4, -PI / 2 - 0.4, "#c24d4d", false],
    ];
    listeners.forEach(([seed, x, y, z, yaw, c, mug], i) => {
      const look = seed === 22 ? { hair: "bald" as const, accessory: ["glasses", "beanie"] as ("glasses" | "beanie")[], topColor: "#6a5a3a", top: "coat" as const } : { accessory: [] as [], topColor: c };
      const p = add(new Person(makeNPC(seed, look), null, "R", mug ? makeMug(["#d9a431", "#3a7a8a"][i % 2]) : undefined, false));
      ups.push((t) => p.pose(t, { pos: [x, y, z], yaw, armR: { pose: mug ? "hold" : "cross" }, armL: { pose: mug ? "cross" : "hips" }, look: [14.0, PV + 0.4, -3.78], expr: { smile: 0.4 + 0.2 * Math.sin(t * 0.8 + i) }, headTilt: 0.12 * (i % 2 ? -1 : 1), sway: Math.sin(t * 0.9 + i) * 0.4 }));
    });
    const kd = new Person(kid(383, { hair: "pony", top: "hoodie", topColor: "#d9a431" }), null); add(kd);
    ups.push((t) => kd.pose(t, { pos: [14.05, PV, -3.1], yaw: PI, crouch: 0.9, armL: { pose: "rest" }, armR: { pose: "rest" }, look: [14.0, PV + 0.35, -3.78], expr: { smile: 0.7 }, headPitch: 0.15 }));
  }

  // ---------------------------------------------------------------- Alex + Sam
  const alex = add(new Person(new Actor(ALEX, 1), null));
  const sam = add(new Person(makeNPC(23, { top: "tee", topColor: "#3b6ea5", hair: "short", accessory: [] }), null));
  const watch = new THREE.Group(); watch.add(cyl(0.05, 0.035, mat("#2a2a2e", { rough: 0.5 }), [0, -0.07, 0], false), box([0.045, 0.012, 0.045], glowMat("#f4f1e6", 0.8), [0, -0.07, 0.05], false));
  sam.a.handL.add(watch);
  const aWalk = new Walk([[-0.4, -2.65], [2.2, -2.9], [3.4, -3.0]], T.s5 - 0.2, 0.8, 0.3);
  const SAM_UNDER: V3 = [4.4, PV, -3.05];
  ups.push((t, tc) => {
    // ---- Sam
    if (tc < T.s4 || tc >= T.s7) sam.pose(t, { hide: true });
    else if (tc < T.s5) {
      const k = Math.sin(t * 1.5) > 0 ? 1 : 0;
      sam.pose(t, { pos: [4.7, PV, -3.15], yaw: PI / 2 - 0.1, armL: { pose: k ? "hold" : "rest" }, armR: { pose: "hips" }, look: [5.6, 1.0, -3.15], expr: { smile: 0.7 }, talk: k ? 0 : 0.8, headTilt: 0.05 });
    } else if (tc < T.s6) {
      const wave = smooth(clamp((t - (T.s5 + 2.3)) / 0.4));
      sam.pose(t, { pos: SAM_UNDER, yaw: -0.5, armL: { pose: wave > 0.5 ? "wave" : "hold" }, armR: { pose: "hips" }, look: wave > 0.5 ? [3.4, 1.0, -2.95] : [-3.0, 1.1, -2.6], expr: { smile: 0.5 + 0.4 * wave }, sway: Math.sin(t * 0.8) * 0.3 });
    } else {
      const chk = smooth(clamp(Math.sin(t * 0.7) * 1.6));
      sam.pose(t, { pos: SAM_UNDER, yaw: 0.2 + Math.sin(t * 0.3) * 0.15, armL: { pose: "hold", w: 0.4 + 0.6 * chk }, armR: { pose: "cross" }, look: chk > 0.5 ? [3.0, 1.0, -2.9] : [-5, 1.3, -1.0], expr: { smile: 0.35 }, headPitch: 0.1 * chk, sway: Math.sin(t * 0.8) * 0.4 });
    }
    // ---- Alex
    if (tc < T.s4 || tc >= T.s6) alex.pose(t, { hide: true });
    else if (tc < T.s5) {
      const k = Math.sin(t * 1.5) > 0 ? 1 : 0;
      alex.pose(t, { pos: [5.7, PV, -3.15], yaw: -PI / 2 + 0.1, armR: { pose: k ? "point" : "hold", target: [3.6, 2.4, -3.4] }, armL: { pose: "rest" }, look: [4.7, 1.0, -3.15], expr: { smile: 0.8 }, talk: k ? 0.8 : 0 });
    } else {
      const s = aWalk.at(t), arrived = t > aWalk.t1 - 0.2;
      const yaw = arrived ? lerp(s.yaw, -0.9, smooth(clamp((t - aWalk.t1 + 0.2) / 0.5))) : s.yaw;
      alex.pose(t, { ...s, pos: [s.pos[0], yRoad(s.pos[0]) + (s.pos[0] > 2.1 ? 0 : 0), s.pos[2]], yaw, armL: { pose: arrived ? "wave" : "swing" }, armR: { pose: "swing" }, look: [4.2, 1.0, -3.0], expr: { smile: 0.9 }, talk: arrived ? 0.5 : 0 });
    }
    // ---- the clock agrees with the story
    if (tc < T.s6) { const mm = 58 + 0.72 * (t - T.s5); clock.setTime(mm >= 60 ? 3 : 2, mm >= 60 ? mm - 60 : mm); }
    else clock.setTime(4, 12 + 0.12 * (t - T.s6));
  });

  // ---------------------------------------------------------------- shots
  const kx = (p: V3, l: V3, t: number, fov = 32, v = 0.6) => ({ t, p, l, fov, v });
  const shots: Shot[] = [
    { name: "street-adapted", a: T.a, b: T.s2, keys: [kx([-25, 2.0, 1.6], [6, 2.5, -1.2], T.a, 30), kx([-19, 1.9, 1.5], [8, 2.5, -1.2], T.s2, 30)], focus: 24, aperture: 0.008 },
    { name: "cash-stall-to-timetable", a: T.s2, b: T.s3, keys: [kx([20.5, 1.45, -0.6], [18.7, 1.0, 3.5], T.s2, 34), kx([19.0, 1.4, -0.6], [18.3, 1.0, 3.5], T.s2 + 1.5, 32, 0.3), kx([14.0, 1.45, -0.6], [12.4, 1.1, 3.3], T.s3 - 1.2, 34, 0.3), kx([13.4, 1.45, -0.6], [12.2, 1.1, 3.3], T.s3, 32, 0.1)], focus: 5.0, aperture: 0.03 },
    { name: "paper-procedures-neighbours", a: T.s3, b: T.s4, keys: [kx([-16.2, 1.5, 0.3], [-17.0, 1.0, -6.9], T.s3, 32), kx([-16.0, 1.5, 0.2], [-17.0, 1.0, -6.9], T.s3 + 2.1, 30, 0.2), kx([-10.6, 1.5, 1.4], [-11.8, 1.0, -3.3], T.s4, 32)], focus: 7.5, focusB: 5.5, aperture: 0.03 },
    { name: "arranging-to-meet", a: T.s4, b: T.s5, keys: [kx([2.6, 1.25, 0.6], [5.3, 1.05, -3.15], T.s4, 30), kx([3.0, 1.25, 0.4], [5.2, 1.05, -3.15], T.s5, 28)], focus: 4.1, aperture: 0.035 },
    { name: "under-the-clock-arrival", a: T.s5, b: T.s6, keys: [kx([0.2, 1.3, 1.3], [2.9, 1.2, -3.2], T.s5, 36), kx([1.6, 1.3, 0.9], [3.6, 1.2, -3.2], T.s6, 34)], focus: 5.0, aperture: 0.02 },
    { name: "sam-checks-watch", a: T.s6, b: T.s7, keys: [kx([4.0, 1.3, -0.1], [4.4, 1.1, -3.3], T.s6, 30), kx([4.3, 1.35, -0.3], [4.4, 1.15, -3.3], T.s7, 26)], focus: 3.7, aperture: 0.04 },
    { name: "library-to-noticeboard", a: T.s7, b: T.s8, keys: [kx([-4.8, 1.4, 1.0], [-7.2, 1.0, -4.6], T.s7, 32), kx([-4.5, 1.4, 0.9], [-7.0, 1.0, -4.6], cue("s7", "Noticeboards") - 0.8, 32, 0.3), kx([-1.9, 1.5, 0.8], [-3.2, 1.3, -3.5], cue("s7", "Noticeboards") + 0.6, 34, 0.3), kx([-1.4, 1.5, 0.7], [-3.2, 1.3, -3.5], T.s8, 32)], focus: 5.5, focusB: 3.4, aperture: 0.03 },
    { name: "radio-on-the-stoop", a: T.s8, b: T.b, keys: [kx([16.4, 1.2, -0.2], [13.9, 0.95, -3.6], T.s8, 32), kx([15.4, 1.15, -0.5], [13.9, 0.9, -3.6], T.b, 28)], focus: 4.5, aperture: 0.04 },
  ];
  const keyFor = (tc: number): [number, number, number] => (tc < T.s2 ? [-4, 1, 15] : tc < T.s3 ? [12, -1, 15] : tc < T.s4 ? [-15, 1, 15] : tc < T.s7 ? [3, 1, 15] : tc < T.s8 ? [-5, 1, 15] : [13, 1, 15]);

  const update = (t: number) => {
    const tc = Math.round(t * FPS) / FPS;
    street.update(t);
    for (const u of ups) u(t, tc);
    const [fx, side] = keyFor(tc);
    rig.key.target.position.set(fx, 0, 0);
    rig.key.position.set(fx - 7, 14, side > 0 ? 9 : -9);
    void inShot;
  };
  return {
    id: "s7", a: si.a, b: si.b, group, background: 0xd5d3cc, fog: { color: 0xd5d3cc, near: 34, far: 100 },
    shots, update, grade: (_t, g) => { g.exposure = 1.05; g.vignette = 0.28; },
    dispose() {},
  };
}
