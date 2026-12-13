import * as THREE from "three";
import { cue, FPS, sceneInfo } from "../config";
import { Actor, ALEX, makeNPC } from "../kit/character";
import { box, cyl, glowMat, mat, paintTexture, roundBox, sph } from "../kit/materials";
import { makeMug, textPlane } from "../kit/props";
import type { Ctx, SceneModule, Shot } from "../kit/types";
import { clamp, lerp, smooth } from "../../../../components/core/math";
import { buildPark, H0, hf } from "./city_park";
import { kid, Person } from "./city_people";

type V3 = [number, number, number];
const PI = Math.PI;
const LAB: V3 = [300, 0, 0];

/** s8 — A Different World: golden hour on the hill, friends laughing, nobody filming; then the cost, and the held reflection. */
export function buildS8(ctx: Ctx): SceneModule {
  const si = sceneInfo("s8");
  const group = new THREE.Group();
  // lighting: ONE shadow-casting key (the sun, moved every frame), warm sky bounce, a camera-side fill (no shadow)
  const key = new THREE.DirectionalLight(0xffb070, 3.0); key.castShadow = true;
  { const sc = key.shadow.camera; const ext = 11; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 0.5; sc.far = 90; const res = ctx.quality === "final" ? 2048 : 1024; key.shadow.mapSize.set(res, res); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.shadow.radius = 3; }
  const hemi = new THREE.HemisphereLight(0xffd9b0, 0x8a6a4a, 1.0), amb = new THREE.AmbientLight(0xffffff, 0.1);
  const fill = new THREE.DirectionalLight(0xffc890, 0.7); fill.position.set(2, 8, 30); fill.target.position.set(0, H0, 0);
  group.add(key, key.target, hemi, amb, fill, fill.target);
  key.target.position.set(0, H0, 0);

  const park = buildPark(group, ctx.glow);
  const T = { a: si.a, b: si.b, s2: cue("s8", "Slower") + 0.3, s3: cue("s8", "But") - 0.0, s3b: cue("s8", "international") - 0.8, s4: cue("s8", "enormous") - 0.1, s5: cue("s8", "internet") - 0.3 };

  // ---------------------------------------------------------------- people on the blanket
  const ups: ((t: number, tc: number) => void)[] = [];
  const add = <P extends Person>(p: P) => { group.add(p.a.root); return p; };
  const laugh = (t: number, s: number) => smooth(clamp(Math.sin(t * 0.8 + s * 2.1) * 1.6 - 0.35));
  const talky = (t: number, s: number) => (Math.sin(t * 1.6 + s * 3.7) > 0.15 ? 0.85 : 0);
  const seatedAt = (p: Person, x: number, z: number, yaw: number, seed: number, o: { mug?: boolean; look?: V3 } = {}) => {
    ups.push((t) => {
      const l = laugh(t, seed), tk = talky(t, seed), g = Math.sin(t * 1.4 + seed) > 0.4 ? 1 : 0;
      p.pose(t, { pos: [x, H0 + 0.025, z], yaw: yaw + Math.sin(t * 0.5 + seed) * 0.06, sit: 1, seatH: 0.04, armL: { pose: g ? "point" : o.mug ? "hold" : "rest" }, armR: { pose: o.mug ? "hold" : g ? "hold" : "rest" }, look: o.look ?? [0, H0 + 0.7, 0], expr: { smile: 0.6 * (1 - l) + 0.1, laugh: l * 0.9 }, talk: tk * (1 - l), headTilt: Math.sin(t * 0.6 + seed) * 0.06 + l * 0.05, lean: l * 0.1 });
    });
  };
  const alexP = add(new Person(new Actor(ALEX, 1), null, "R", makeMug("#f2eee4"), false));
  const samP = add(new Person(makeNPC(23, { top: "tee", topColor: "#3b6ea5", hair: "short", accessory: [] }), null));
  const mayaP = add(new Person(makeNPC(21, { top: "tee", topColor: "#c9674a", hair: "bun", accessory: [] }), null, "R", makeMug("#d9a431"), false));
  const x1P = add(new Person(makeNPC(400, { hair: "curly", top: "hoodie", topColor: "#3a7a8a", accessory: [] }), null));
  const x2P = add(new Person(makeNPC(401, { hair: "long", top: "coat", topColor: "#7a5f8f", accessory: ["glasses"] }), null));
  seatedAt(samP, 0.95, 0.05, -PI / 2 + 0.25, 3); seatedAt(mayaP, -0.35, -0.75, 0.55, 5, { mug: true }); seatedAt(x1P, 0.45, -0.8, -0.45, 7); seatedAt(x2P, 0.3, 0.85, PI - 0.6, 11, { look: [0, H0 + 0.6, 0] });
  ups.push((t, tc) => {
    if (tc < T.s5) {
      const l = laugh(t, 1), tk = talky(t, 1), g = Math.sin(t * 1.4 + 1) > 0.4 ? 1 : 0;
      alexP.pose(t, { pos: [-0.95, H0 + 0.025, 0.1], yaw: PI / 2 - 0.25, sit: 1, seatH: 0.04, armL: { pose: g ? "wave" : "rest" }, armR: { pose: "hold" }, look: [0.9, H0 + 0.85, 0.05], expr: { smile: 0.5 * (1 - l) + 0.2, laugh: l }, talk: tk * (1 - l), headTilt: Math.sin(t * 0.6) * 0.06, lean: l * 0.1 });
    } else {
      const u = smooth(clamp((t - T.s5) / 4));
      alexP.pose(t, { pos: [0.4, H0, 1.9], yaw: lerp(PI, PI + 0.0, u) - PI + PI, armL: { pose: "rest" }, armR: { pose: "cross", w: 0.0 }, look: [-14, 5.2, -120], lookW: 1, expr: { smile: 0.25 }, headPitch: -0.04 - 0.04 * u, sway: Math.sin(t * 0.5) * 0.3 });
    }
  });
  // park bench pair, distant picnickers, a jogger-free slope with a few quiet groups
  const benchPair = [add(new Person(makeNPC(402, { hair: "short", top: "shirt", topColor: "#4a6f5a", accessory: ["beanie"] }), null)), add(new Person(makeNPC(22, { hair: "bald", top: "coat", topColor: "#6a5a3a", accessory: ["glasses", "beanie"] }), null))];
  const bn = [-3.6, 4.9] as const;
  ups.push((t) => {
    benchPair[0].pose(t, { pos: [bn[0] - 0.3, hf(bn[0], bn[1]), bn[1] + 0.04], yaw: 0.25 + 0.15, sit: 1, seatH: 0.31, armL: { pose: "hold" }, armR: { pose: "rest" }, look: [bn[0] + 0.6, H0 + 0.9, bn[1] + 1], expr: { smile: 0.5 }, talk: talky(t, 9) });
    benchPair[1].pose(t, { pos: [bn[0] + 0.3, hf(bn[0], bn[1]), bn[1] + 0.04], yaw: 0.25 - 0.15, sit: 1, seatH: 0.31, armL: { pose: "rest" }, armR: { pose: "hold" }, look: [bn[0] - 0.6, H0 + 0.9, bn[1] + 1], expr: { smile: 0.6, laugh: laugh(t, 4) * 0.5 }, talk: talky(t, 4) });
  });
  const far: [number, number, number, number, number][] = [[410, -14, 12, 0.6, 0], [411, -13, 12.8, -0.8, 1], [412, 12, 11, -0.4, 0], [413, 13.2, 10.8, 0.7, 1], [414, 5, 20, 0.3, 0], [415, 6.1, 20.4, -0.5, 1], [416, -9, 22, 2.8, 0], [417, 20, 4, -1.4, 0], [418, 21, 4.8, -2.0, 1]];
  far.forEach(([seed, x, z, yaw, k], i) => {
    const p = add(new Person(makeNPC(seed, { accessory: [] }), null));
    ups.push((t) => p.pose(t, { pos: [x, hf(x, z) + 0.02, z], yaw, sit: 1, seatH: 0.04, armL: { pose: i % 2 ? "hold" : "rest" }, armR: { pose: "rest" }, look: [x + (k ? -1 : 1) * 0.8, hf(x, z) + 0.8, z], expr: { smile: 0.5, laugh: laugh(t, seed) * 0.6 }, talk: talky(t, seed) * 0.7 }));
  });
  // child flying the kite
  const kidP = add(new Person(kid(390, { hair: "pony", top: "hoodie", topColor: "#f2c94c", accessory: [] }), null));
  const hv = new THREE.Vector3();
  ups.push((t) => {
    const k = park.kiteAt(t), cx = 4.9, cz = 2.6, d = Math.hypot(k[0] - cx, k[2] - cz);
    const yaw = Math.atan2(k[0] - cx, k[2] - cz);
    const tgt: V3 = [cx + Math.sin(yaw) * 0.32, H0 + 0.95 + Math.sin(t * 1.3) * 0.04, cz + Math.cos(yaw) * 0.32];
    kidP.pose(t, { pos: [cx, H0, cz], yaw, armR: { pose: "reach", target: tgt }, armL: { pose: "reach", target: [tgt[0] - 0.1, tgt[1] - 0.08, tgt[2]] }, look: k, expr: { laugh: 0.7, smile: 0.5 }, headPitch: -0.12, bounce: 0.3, talk: 0.3 * (d > 0 ? 1 : 0) });
    kidP.a.handR.getWorldPosition(hv); park.setKiteString([hv.x, hv.y, hv.z], t);
  });

  // ---------------------------------------------------------------- the lab (shot 4): a researcher, a frozen call, a frozen globe
  const lab = new THREE.Group(); lab.position.set(...LAB); group.add(lab);
  const labLights: THREE.PointLight[] = [];
  {
    const wall = mat("#c9ccd2", { rough: 0.9 }), trim = mat("#8a8f98", { rough: 0.7 });
    lab.add(box([8, 0.1, 9], paintedFloor(), [0, -0.05, 0.4], false));
    lab.add(box([6.8, 3.0, 0.2], wall, [0, 1.5, -2.7], false), box([0.2, 3.0, 6], wall, [-3.4, 1.5, 0.3], false), box([0.2, 3.0, 6], wall, [3.4, 1.5, 0.3], false), box([6.8, 3.0, 0.2], wall, [0, 1.5, 3.4], false), box([7, 0.1, 6.3], mat("#e8e8ea", { rough: 0.9 }), [0, 3.0, 0.3], false));
    for (const x of [-3.28, 3.28]) lab.add(box([0.04, 0.16, 6], trim, [x, 0.08, 0.3], false));
    lab.add(box([6.8, 0.16, 0.04], trim, [0, 0.08, -2.58], false));
    // window onto a blue-hour city
    const win = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.3), new THREE.MeshBasicMaterial({ map: paintTexture(512, 200, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#1a2548"); gr.addColorStop(0.7, "#5a4a7a"); gr.addColorStop(1, "#e08a5a"); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = "#14182c"; for (let i = 0; i < 26; i++) { const w = 14 + (i * 37) % 28, h = 30 + (i * 53) % 70; g.fillRect(i * 20 - 8, H - h, w, h); } g.fillStyle = "#ffcf80"; for (let i = 0; i < 70; i++) g.fillRect((i * 97) % W, H - 8 - ((i * 41) % 60), 3, 3); }) }));
    win.position.set(1.4, 1.75, -2.58); lab.add(win);
    for (const [x, w] of [[-0.3, 0.06], [1.4, 0.06], [3.1, 0.06]] as const) lab.add(box([w, 1.4, 0.08], trim, [x, 1.75, -2.55], false));
    lab.add(box([3.5, 0.06, 0.12], trim, [1.4, 1.08, -2.52], false), box([3.5, 0.06, 0.12], trim, [1.4, 2.42, -2.52], false));
    // desk + monitors
    const desk = mat("#b79a73", { rough: 0.6 });
    lab.add(box([2.8, 0.05, 0.8], desk, [-1.4, 0.56, -2.15]));
    for (const x of [-2.7, -0.1]) lab.add(box([0.06, 0.55, 0.7], mat("#555a62", { rough: 0.4, metal: 0.5 }), [x, 0.28, -2.15]));
    const frozenCall = paintTexture(640, 360, (g, W, H) => {
      g.fillStyle = "#12161f"; g.fillRect(0, 0, W, H);
      g.fillStyle = "#1e2533"; g.fillRect(14, 14, 420, 332);
      const tile = (x: number, y: number, w: number, h: number, skin: string, shirt: string, frozen = true) => { g.fillStyle = "#2b3345"; g.fillRect(x, y, w, h); g.fillStyle = skin; g.beginPath(); g.arc(x + w / 2, y + h * 0.4, h * 0.2, 0, 7); g.fill(); g.fillStyle = shirt; g.fillRect(x + w * 0.2, y + h * 0.65, w * 0.6, h * 0.35); if (frozen) { g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(x, y, w, h); } };
      tile(20, 20, 408, 320, "#d9a07a", "#5a6f9a");
      tile(446, 20, 180, 100, "#a8714a", "#7a4f8a"); tile(446, 130, 180, 100, "#eab98f", "#3f8a6a"); tile(446, 240, 180, 100, "#7a4b2f", "#c9674a");
      g.fillStyle = "#000000b0"; g.fillRect(0, H - 60, W, 60); g.fillStyle = "#ffd2a0"; g.font = "700 26px Helvetica"; g.textAlign = "center"; g.fillText("Reconnecting to Zurich lab…", W / 2, H - 22);
      g.strokeStyle = "#ffd2a0"; g.lineWidth = 5; g.beginPath(); g.arc(W / 2 + 230, H - 30, 11, 0.4, 5); g.stroke();
    });
    const scr = (tex: THREE.Texture, w: number, h: number, p: V3, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 1.0, color: 0x000000, roughness: 0.4 })); m.position.set(...p); m.rotation.y = ry; lab.add(m); lab.add(box([w + 0.06, h + 0.06, 0.04], mat("#15171c", { rough: 0.4 }), [p[0], p[1], p[2] - 0.025], false)); lab.add(box([0.05, 0.22, 0.05], mat("#2a2c32"), [p[0], 0.7, p[2] - 0.05], false), box([0.3, 0.02, 0.2], mat("#2a2c32"), [p[0], 0.595, p[2] - 0.03], false)); };
    scr(frozenCall, 1.1, 0.62, [-1.35, 1.12, -2.3]);
    const dataTex = paintTexture(480, 270, (g, W, H) => { g.fillStyle = "#0f1a14"; g.fillRect(0, 0, W, H); g.strokeStyle = "#2f8a5a"; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 40; i++) { const x = 20 + i * 11, y = 150 + Math.sin(i * 0.5) * 50 + Math.sin(i * 1.7) * 14; i ? g.lineTo(x, y) : g.moveTo(x, y); if (x > 330) break; } g.stroke(); g.fillStyle = "#6fe0a0"; g.font = "700 22px Helvetica"; g.fillText("SENSOR NETWORK", 20, 36); g.fillStyle = "#8aa89a"; g.font = "600 18px Helvetica"; g.fillText("sync: waiting for link…", 20, 64); g.strokeStyle = "#2f8a5a"; g.lineWidth = 2; g.strokeRect(10, 10, W - 20, H - 20); });
    scr(dataTex, 0.78, 0.44, [-2.35, 1.0, -2.3], 0.28);
    lab.add(sph(0.05, glowMat("#6fe0a0", 1.0), [-2.35, 0.64, -2.1], false));
    // desktop globe (frozen)
    const gt = paintTexture(512, 256, (g, W, H) => { g.fillStyle = "#2a5a8a"; g.fillRect(0, 0, W, H); g.fillStyle = "#6a9a5a"; for (const [x, y, rx, ry] of [[120, 90, 60, 40], [170, 170, 30, 55], [300, 80, 50, 30], [320, 150, 38, 48], [420, 90, 55, 36], [440, 190, 30, 20]] as const) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); } g.strokeStyle = "rgba(255,255,255,0.18)"; g.lineWidth = 1; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * W / 12, 0); g.lineTo(i * W / 12, H); g.stroke(); } for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * H / 6); g.lineTo(W, i * H / 6); g.stroke(); } });
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 20), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.4, metalness: 0.1, emissive: 0x16324f, emissiveIntensity: 0.55, emissiveMap: gt })); globe.position.set(0.0, 0.92, -2.05); globe.rotation.set(0.4, 2.0, 0.2); globe.castShadow = true; lab.add(globe);
    lab.add(cyl(0.015, 0.25, mat("#c8a050", { metal: 0.8, rough: 0.3 }), [0.0, 0.7, -2.05]), cyl(0.1, 0.02, mat("#c8a050", { metal: 0.8, rough: 0.3 }), [0.0, 0.595, -2.05]));
    // desk clutter: mug, notebooks, lamp, headset, sticky notes
    lab.add(...mugAt(-0.5, 0.585, -1.95), box([0.3, 0.03, 0.22], mat("#3a5a8a"), [-2.0, 0.6, -1.9]), box([0.3, 0.03, 0.22], mat("#c9473e"), [-2.0, 0.63, -1.9]), box([0.25, 0.02, 0.18], mat("#efe6cc"), [-0.8, 0.595, -1.85]));
    lab.add(cyl(0.02, 0.4, mat("#2a2c32"), [0.25, 0.8, -2.3]), box([0.3, 0.04, 0.1], mat("#2a2c32"), [0.38, 1.0, -2.3]), box([0.2, 0.01, 0.07], glowMat("#ffe0b0", 2.2), [0.4, 0.98, -2.3], false));
    for (let i = 0; i < 4; i++) lab.add(box([0.1, 0.1, 0.005], mat(["#f2e060", "#f29ab0", "#9ad8f2", "#a8e89a"][i]), [-1.85 + i * 0.12, 1.32 + (i % 2) * 0.05, -2.58], false));
    // chair + researcher
    lab.add(box([0.44, 0.05, 0.44], mat("#2a2e3a", { rough: 0.7 }), [-1.1, 0.33, -1.45]), box([0.44, 0.5, 0.05], mat("#2a2e3a", { rough: 0.7 }), [-1.1, 0.62, -1.24]), cyl(0.025, 0.3, mat("#444"), [-1.1, 0.17, -1.45]), cyl(0.2, 0.03, mat("#333"), [-1.1, 0.02, -1.45]));
    // lab bench (left wall)
    lab.add(box([0.8, 0.07, 4.4], mat("#3a4048", { rough: 0.5 }), [-3.0, 0.88, 0.7]), box([0.76, 0.84, 4.3], mat("#7e8590", { rough: 0.6 }), [-3.0, 0.42, 0.7]));
    const liquid = ["#6fe0a0", "#f2c94c", "#e86a8a", "#7aa8ff"];
    for (let i = 0; i < 7; i++) { lab.add(cyl(0.08, 0.2, new THREE.MeshStandardMaterial({ color: 0xd8ecf6, transparent: true, opacity: 0.35, roughness: 0.05 }), [-3.0, 1.02, -1.1 + i * 0.45], false), cyl(0.065, 0.1, glowMat(liquid[i % 4], 0.8), [-3.0, 0.97, -1.1 + i * 0.45], false)); }
    lab.add(box([0.22, 0.38, 0.22], mat("#e8e8ea", { rough: 0.4 }), [-2.95, 1.1, 1.6]), cyl(0.04, 0.3, mat("#2a2c32"), [-2.9, 1.2, 1.6]).rotateZ(0.5), box([0.28, 0.04, 0.28], mat("#2a2c32"), [-2.95, 0.93, 1.6]));
    for (let i = 0; i < 5; i++) lab.add(cyl(0.02, 0.18, glowMat(liquid[i % 4], 0.6), [-2.75, 1.03, 2.0 + i * 0.07], false));
    lab.add(cyl(0.2, 0.3, mat("#9aa0a8", { rough: 0.4, metal: 0.4 }), [-3.0, 1.1, 2.4]));
    // shelves + binders (left of window), whiteboard (right wall), plant, door, bin
    for (const y of [1.2, 1.7, 2.2]) { lab.add(box([1.7, 0.04, 0.3], mat("#8a6a4a"), [-2.2, y, -2.45])); for (let i = 0; i < 11; i++) lab.add(box([0.1, 0.28, 0.2], mat(["#c9473e", "#3a5a8a", "#e8c24a", "#3f6a3a", "#e8e0c8", "#7a4a8a"][(i + Math.round(y * 5)) % 6], { rough: 0.8 }), [-2.95 + i * 0.145, y + 0.16, -2.45], false)); }
    lab.add(box([0.06, 1.3, 2.4], mat("#f4f4f2", { rough: 0.3 }), [3.28, 1.5, 0.4]));
    const wbt = textPlane(["SENSOR NETWORK", "-> field stations: 14", "-> sync: WAITING", "call w/ Zurich 15:00", "(link down)"], 2.3, 1.2, { color: "#2a4f8a", bg: null, weight: "700", align: "left", pad: 0.07, font: '"Marker Felt","Comic Sans MS",cursive' }); wbt.position.set(3.24, 1.5, 0.4); wbt.rotation.y = -PI / 2; lab.add(wbt);
    lab.add(cyl(0.16, 0.3, mat("#a85a3a"), [2.7, 0.15, -2.2]));
    for (let i = 0; i < 7; i++) lab.add(sph([0.07, 0.3, 0.07], mat(["#4f7a4a", "#5e8a50", "#456f45"][i % 3], { rough: 0.8 }), [2.7 + Math.cos(i) * 0.1, 0.52, -2.2 + Math.sin(i) * 0.1], false));
    lab.add(box([0.9, 2.0, 0.06], mat("#8a8f98", { rough: 0.6 }), [3.3, 1.0, 2.7]), cyl(0.18, 0.4, mat("#3f5a4a"), [2.9, 0.2, 2.5]));
    for (let i = 0; i < 3; i++) lab.add(box([1.3, 0.05, 0.22], glowMat("#f4f8ff", 2.4), [-1 + i * 1.6, 2.97, -0.8 + (i % 2) * 0.8], false));
    lab.add(box([0.5, 0.02, 0.05], glowMat("#9ad8ff", 1.2), [-1.0, 0.02, -2.45], false));
    for (let i = 0; i < 4; i++) lab.add(box([0.012, 0.012, 0.8], mat("#1a1b20"), [-1.4 + i * 0.12, 0.012, -2.1], false));
    lab.add(box([0.4, 0.03, 0.12], mat("#e8e8ea"), [-1.0, 0.02, -2.0], false));
    lab.add(sph(0.12, mat("#e9e2d0", { rough: 0.7 }), [1.3, 0.12, 0.9]), box([1.4, 0.015, 1.0], mat("#8a4a3a", { rough: 1 }), [0.9, 0.008, 0.2], false));
    const pl = new THREE.PointLight(0xaed0ff, 7, 12, 2); pl.position.set(-0.5, 2.3, -0.2); lab.add(pl); labLights.push(pl);
    const pw = new THREE.PointLight(0xffc890, 2.4, 6, 2); pw.position.set(0.4, 1.3, -1.9); lab.add(pw); labLights.push(pw);
  }
  const researcher = add(new Person(makeNPC(410 + 50, { top: "coat", topColor: "#eceef0", hair: "side", accessory: ["glasses", "lanyard"], skin: "#c58a5f" }), null));
  ups.push((t) => researcher.pose(t, { pos: [LAB[0] - 1.1 + 0.05, 0, LAB[2] - 1.5], yaw: PI + 0.5, sit: 1, seatH: 0.33, armL: { pose: "headScratch" }, armR: { pose: "hold" }, look: [LAB[0] - 1.35, 1.1, LAB[2] - 2.3], expr: { worry: 0.55, sad: 0.25 }, headTilt: 0.08 + Math.sin(t * 0.4) * 0.03, lean: 0.12 }));

  // ---------------------------------------------------------------- shots
  const kx = (p: V3, l: V3, t: number, fov = 32, v = 0.6) => ({ t, p, l, fov, v });
  const shots: Shot[] = [
    { name: "hill-wide", a: T.a, b: T.s2, keys: [kx([-10, 3.2, 14], [1.0, 3.4, -3], T.a, 36), kx([-6.5, 3.9, 11], [1.0, 3.2, -3], T.s2, 34)], focus: [0, 2.2, 0], aperture: 0.01 },
    { name: "friends-laughing", a: T.s2, b: T.s3, keys: [kx([3.4, H0 + 0.9, 5.0], [0.1, H0 + 0.75, -0.3], T.s2, 32), kx([2.2, H0 + 0.8, 4.0], [0.0, H0 + 0.8, -0.3], T.s3, 28)], focus: [0, H0 + 0.8, 0], aperture: 0.035 },
    { name: "lamp-comes-on", a: T.s3, b: T.s3b, keys: [kx([-5.2, H0 + 1.5, -3.9], [3.2, H0 + 1.3, 3.8], T.s3, 36), kx([-4.4, H0 + 1.6, -3.2], [4.4, H0 + 1.9, 4.4], T.s3b, 34)], focus: 9.0, aperture: 0.02 },
    { name: "skyline-pan", a: T.s3b, b: T.s4, keys: [kx([-2.5, H0 + 1.3, 4.5], [-14, 6.5, -60], T.s3b, 42), kx([-1.0, H0 + 1.3, 4.5], [8, 6.5, -60], T.s4, 40)], focus: 40, aperture: 0.004 },
    { name: "lab-frozen-call", a: T.s4, b: T.s5, keys: [kx([LAB[0] + 1.0, 1.2, 1.0], [LAB[0] - 0.9, 0.95, -2.1], T.s4, 38), kx([LAB[0] + 0.5, 1.15, 0.6], [LAB[0] - 1.1, 0.98, -2.2], T.s5, 34)], focus: [LAB[0] - 1.2, 1.0, -2.3], aperture: 0.03, grade: { exposure: 1.05, vignette: 0.42 } },
    { name: "alex-horizon-pullback", a: T.s5, b: T.b, keys: [kx([1.6, H0 + 1.15, 3.9], [-0.3, H0 + 1.2, -6], T.s5, 30), kx([4.2, H0 + 2.2, 9.5], [-1.0, H0 + 1.6, -8], T.b, 36)], focus: [0.4, H0 + 0.9, 1.9], focusB: 40, aperture: 0.02 },
  ];
  const col = (h: number) => new THREE.Color(h);
  const update = (t: number) => {
    const tc = Math.round(t * FPS) / FPS;
    const r = park.update(t, T.a);
    const inLab = tc >= T.s4 && tc < T.s5;
    for (const u of ups) u(t, tc);
    // sun / sky lighting
    key.position.copy(key.target.position).addScaledVector(r.sunDir, 38);
    const warm = col(0xffb070).lerp(col(0xff8a50), smooth(clamp((t - T.a) / 14))).lerp(col(0x7a88c0), r.dusk);
    key.color.copy(warm); key.intensity = inLab ? 0 : 3.2 * r.sunI * (1 - r.dusk * 0.85);
    hemi.color.copy(col(0xffd9b0).lerp(col(0x7a86bc), Math.max(r.dusk, 1 - r.sunI)));
    hemi.groundColor.copy(col(0x8a6a4a).lerp(col(0x2a2a3a), r.dusk));
    hemi.intensity = inLab ? 0.15 : lerp(1.05, 0.75, r.dusk);
    amb.intensity = inLab ? 0.22 : 0.1;
    fill.color.copy(col(0xffc890).lerp(col(0x7a88d0), r.dusk)); fill.intensity = inLab ? 0 : lerp(0.75, 0.45, r.dusk);
    labLights[0].intensity = inLab ? 7 : 0; labLights[1].intensity = inLab ? 2.4 : 0;
  };
  update(si.a);
  return {
    id: "s8", a: si.a, b: si.b, group, background: 0x20243c,
    shots, update, grade: (t, g) => { const d = smooth(clamp((t - T.a - 8) / 14)); g.exposure = lerp(1.0, 1.12, d); g.vignette = 0.3; g.bloom = lerp(0.34, 0.42, d); },
    dispose() {},
  };
}

function paintedFloor() {
  const tex = paintTexture(256, 256, (g, W) => { g.fillStyle = "#b9bcc2"; g.fillRect(0, 0, W, W); g.fillStyle = "#a6aab2"; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) g.fillRect(i * W / 4, j * W / 4, W / 4, W / 4); });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4, 4);
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.05 });
}
function mugAt(x: number, y: number, z: number) {
  const g = makeMug("#f2eee4"); g.position.set(x, y, z);
  return [g];
}
void roundBox;
