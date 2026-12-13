import * as THREE from "three";
import { mulberry32 } from "../../../../components/core/math";
import { Batch, GEO, box, cyl, glowMat, gondola, makeCart, mat, mountStock, newStock, orb, paintTexture, pottedPlant, roundBox, screen, stockFace, textPlane, type Spin } from "./shop_parts";
import { texMat } from "../kit/materials";

export type Anim = (t: number) => void;
export type Built = { spin: Spin[]; anims: Anim[] };

const LEVELS = [0.17, 0.37, 0.57, 0.77, 0.97];
const GREEN = "#2f7d5a";

/** The supermarket sales floor: x -9..9, z -3..17, ceiling 2.75. Checkouts at z 11..13, aisles z 0.4..7.6. */
export function buildStore(group: THREE.Group): Built {
  const spin: Spin[] = [], anims: Anim[] = [];
  const wall = mat("#ebe7dc", { rough: 0.9 }), trim = mat("#d6d0c1", { rough: 0.8 }), band = mat(GREEN, { rough: 0.7 });

  // ---- floor / ceiling / walls
  const tile = paintTexture(256, 256, (g, W, H) => {
    const r = mulberry32(5);
    g.fillStyle = "#dad7cd"; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,115,100" : "255,255,255"},${0.03 + r() * 0.04})`; g.fillRect(r() * W, r() * H, 2 + r() * 5, 2 + r() * 5); }
    g.strokeStyle = "#b9b5a8"; g.lineWidth = 4; g.strokeRect(0, 0, W, H);
    g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
  });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(9, 10);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 20), texMat(tile, { rough: 0.38 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 7); floor.receiveShadow = true;
  group.add(floor);
  const lane = mat("#c9c4b4", { rough: 0.5 });
  for (const x of [-3.9, -1.3, 1.3, 3.9, 6.9, -6.9]) { const l = box([1.5, 0.004, 7.4], lane, [x, 0.003, 4], false); l.receiveShadow = true; group.add(l); }

  const ceil = box([18.4, 0.1, 20.4], mat("#cdd0d5", { rough: 0.9 }), [0, 2.8, 7], false);
  group.add(ceil);
  group.add(box([0.2, 2.8, 20.4], wall, [-9.1, 1.4, 7], false), box([0.2, 2.8, 20.4], wall, [9.1, 1.4, 7], false));
  group.add(box([18.4, 2.8, 0.2], wall, [0, 1.4, -3.1], false));
  // skirting + upper band
  for (const sx of [-1, 1]) {
    group.add(box([0.06, 0.1, 20], mat("#8d877a"), [sx * 8.97, 0.05, 7], false), box([0.05, 0.16, 20], band, [sx * 8.98, 2.5, 7], false));
  }
  group.add(box([18, 0.1, 0.06], mat("#8d877a"), [0, 0.05, -2.97], false), box([18, 0.16, 0.05], band, [0, 2.55, -2.98], false));

  // ---- storefront (z = 17): low wall, mullioned glazing, sliding doors, bright street backdrop
  group.add(box([18.4, 0.45, 0.2], wall, [0, 0.225, 17.1], false), box([18.4, 0.85, 0.2], wall, [0, 2.38, 17.1], false));
  const mul = mat("#2c3036", { rough: 0.5, metal: 0.3 });
  for (let x = -9; x <= 9.01; x += 1.5) group.add(box([0.07, 1.5, 0.1], mul, [x, 1.2, 17.0], false));
  group.add(box([18, 0.06, 0.1], mul, [0, 1.95, 17.0], false), box([18, 0.06, 0.1], mul, [0, 0.46, 17.0], false));
  for (const x of [-0.75, 0.75]) group.add(box([1.4, 0.04, 0.06], mul, [x, 1.88, 16.9], false));
  group.add(textPlane(["GREENBASKET  MARKET"], 5.2, 0.5, { bg: GREEN, color: "#f6f3e6", emissive: true, ei: 0.55, px: 200, radius: 0.04 }).translateX(0).translateY(2.4).translateZ(16.96));
  (group.children[group.children.length - 1] as THREE.Mesh).rotation.y = Math.PI; // faces the shop interior
  const sky = paintTexture(1024, 256, (g, W, H) => {
    const r = mulberry32(21);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#c9d8ea"); gr.addColorStop(0.6, "#e3ebf3"); gr.addColorStop(1, "#d3d9de");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const w = 30 + r() * 60, h = 50 + r() * 110, x = i * 40 + r() * 20; g.fillStyle = `hsl(${205 + r() * 20},${8 + r() * 10}%,${66 + r() * 12}%)`; g.fillRect(x, H - 40 - h, w, h + 40); g.fillStyle = "rgba(255,255,255,0.45)"; for (let k = 0; k < 6; k++) g.fillRect(x + 4 + r() * (w - 12), H - 38 - h + k * 18, 6, 8); }
    g.fillStyle = "#b8bec3"; g.fillRect(0, H - 40, W, 40);
    for (let i = 0; i < 12; i++) { g.fillStyle = "#6f8f78"; g.beginPath(); g.arc(30 + i * 90 + r() * 30, H - 50, 18 + r() * 14, 0, 7); g.fill(); }
  });
  const skyM = new THREE.MeshBasicMaterial({ map: sky, toneMapped: false, color: new THREE.Color(0.78, 0.8, 0.84) });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(60, 9), skyM); backdrop.position.set(0, 2.2, 25); backdrop.rotation.y = Math.PI; group.add(backdrop);
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(40, 9), mat("#a9acb0", { rough: 0.95 })); pave.rotation.x = -Math.PI / 2; pave.position.set(0, -0.01, 21.5); group.add(pave);

  // ---- ceiling: ducts, trays, strip lights (instanced)
  const duct = mat("#aab0b8", { metal: 0.5, rough: 0.5 });
  for (const z of [-1.2, 8.6, 14.4]) { const d = cyl(0.13, 18, duct, [0, 2.6, z], false); d.rotation.z = Math.PI / 2; group.add(d); }
  group.add(box([18, 0.04, 0.3], mat("#3b4047"), [0, 2.72, 4.0], false));
  const hous = new Batch(), glo = new Batch();
  const strip = (x: number, z: number, alongZ: boolean) => {
    hous.add([x, 2.7, z], alongZ ? [0.18, 0.05, 1.22] : [1.22, 0.05, 0.18], "#dfe3e8");
    glo.add([x, 2.672, z], alongZ ? [0.13, 0.012, 1.1] : [1.1, 0.012, 0.13], "#ffffff");
  };
  for (const x of [-6.9, -3.9, -1.3, 1.3, 3.9, 6.9]) for (let z = 0.9; z < 7.8; z += 1.55) strip(x, z, true);
  for (let x = -8; x <= 8; x += 2) { strip(x, 9.4, false); strip(x, 12.1, false); strip(x, 14.8, false); strip(x, -1.2, false); }
  const stripM = glowMat("#f4f8ff", 0.8);
  group.add(hous.build(GEO.box, mat("#e4e7ea", { rough: 0.6 })), glo.build(GEO.box, stripM));

  // ---- shelving (gondolas) + stock
  const st = newStock();
  const gz0 = 0.4, gz1 = 7.6;
  const gxs = [-5.2, -2.6, 0, 2.6, 5.2];
  const accents = ["#2f7d5a", "#d9892b", "#2f7fc4", "#a8402f", "#6a4aa0"];
  gxs.forEach((gx, i) => gondola(group, gx, gz0, gz1, LEVELS, accents[i]));
  // [west face (dir -1), east face (dir +1)] per gondola: shot 5 gap on gondola 0 east; shot 6 thin on gondola 2.6 east + 5.2 west
  const faces: { gx: number; dir: 1 | -1; thin?: number; gap?: { a0: number; a1: number; l0: number; l1: number } }[] = [
    { gx: -5.2, dir: -1 }, { gx: -5.2, dir: 1 }, { gx: -2.6, dir: -1 }, { gx: -2.6, dir: 1 },
    { gx: 0, dir: -1 }, { gx: 0, dir: 1, gap: { a0: 5.1, a1: 7.1, l0: 0, l1: 3 } },
    { gx: 2.6, dir: -1 }, { gx: 2.6, dir: 1, thin: 0.88 },
    { gx: 5.2, dir: -1, thin: 0.84 }, { gx: 5.2, dir: 1 },
  ];
  faces.forEach((f, i) => stockFace(st, { axis: "z", at: f.gx, dir: f.dir, a0: gz0, a1: gz1, levels: LEVELS, seed: 100 + i * 17, thin: f.thin, gap: f.gap, mix: i === 9 ? 1 : 0 }));

  // wall bay (left wall, faces +x) and end-cap stacks
  group.add(box([0.5, 0.09, 7.2], mat("#4a5560"), [-8.72, 0.045, 4], false), box([0.06, 1.2, 7.2], mat("#dde1e4"), [-8.95, 0.6, 4]));
  LEVELS.forEach((ly) => group.add(box([0.54, 0.03, 7.2], mat("#dde1e4"), [-8.7, ly - 0.015, 4])));
  stockFace(st, { axis: "z", at: -8.95, dir: 1, a0: gz0, a1: gz1, levels: LEVELS, seed: 777 });
  // promo pyramids on end caps (z+ ends) + floor displays
  const r = mulberry32(31);
  for (const [x, c] of [[-5.2, "#d94a3a"], [-2.6, "#f2b632"], [0, "#2f7fc4"], [2.6, "#3d9a5b"], [5.2, "#f07d2c"]] as const) {
    for (let row = 0; row < 3; row++) for (let k = 0; k < 4 - row; k++) st.bx.add([x - (3 - row) * 0.07 + k * 0.14, 0.09 + row * 0.18, 7.95], [0.13, 0.17, 0.12], row % 2 ? "#f4f1ea" : c);
  }
  void r;

  // ---- back wall refrigerated cases (z = -3), facing +z, glow interior; right wall cases facing -x
  const glass = mat("#bfe4ff", { opacity: 0.16, rough: 0.1, env: 0.8 });
  const fr = mat("#e9edf0", { rough: 0.4 }), inner = glowMat("#cfe9ff", 0.55);
  const fridgeH = 1.75;
  const FL = [0.22, 0.52, 0.82, 1.12, 1.42];
  group.add(box([14.2, fridgeH, 0.5], fr, [1.7, fridgeH / 2, -2.75]), box([14.2, 0.05, 0.62], mat("#2f7d5a"), [1.7, fridgeH + 0.03, -2.72], false));
  const bk = box([14.0, fridgeH - 0.1, 0.02], inner, [1.7, fridgeH / 2, -2.99], false); group.add(bk);
  FL.forEach((ly) => group.add(box([14.0, 0.02, 0.44], mat("#b9d2e4", { rough: 0.3 }), [1.7, ly - 0.01, -2.76], false)));
  stockFace(st, { axis: "x", at: -2.78, dir: 1, a0: -5.3, a1: 8.7, levels: FL, seed: 901, mix: 0 });
  for (let x = -5.2; x <= 8.7; x += 1.2) { group.add(box([0.04, fridgeH - 0.05, 0.05], fr, [x, fridgeH / 2, -2.48], false)); }
  group.add(box([14.0, fridgeH - 0.08, 0.012], glass, [1.7, fridgeH / 2, -2.46], false));
  group.add(textPlane(["DAIRY  &  CHILLED"], 3.2, 0.34, { bg: "#1f5f88", color: "#fff", emissive: true, ei: 0.5, px: 220, radius: 0.03 }).translateX(-1.6).translateY(2.2).translateZ(-2.9));
  group.add(textPlane(["BAKERY  ·  FRESH  EVERY  MORNING"], 4.4, 0.34, { bg: "#a8402f", color: "#fff6e6", emissive: true, ei: 0.5, px: 200, radius: 0.03 }).translateX(5.2).translateY(2.2).translateZ(-2.9));

  group.add(box([0.5, fridgeH, 7.2], fr, [8.75, fridgeH / 2, 4]), box([0.62, 0.05, 7.2], mat("#2f7d5a"), [8.72, fridgeH + 0.03, 4], false));
  group.add(box([0.02, fridgeH - 0.1, 7.0], inner, [8.99, fridgeH / 2, 4], false));
  FL.forEach((ly) => group.add(box([0.44, 0.02, 7.0], mat("#b9d2e4", { rough: 0.3 }), [8.74, ly - 0.01, 4], false)));
  stockFace(st, { axis: "z", at: 8.74, dir: -1, a0: 0.5, a1: 7.5, levels: FL, seed: 902, mix: 1 });
  for (let z = 0.5; z <= 7.6; z += 1.0) group.add(box([0.05, fridgeH - 0.05, 0.04], fr, [8.45, fridgeH / 2, z], false));
  group.add(box([0.012, fridgeH - 0.08, 7.0], glass, [8.44, fridgeH / 2, 4], false));
  mountStock(st, group);

  // ---- hanging aisle signs
  const aisleNames: [number, string, string][] = [[-6.9, "AISLE 1", "Fruit · Veg · Salads"], [-3.9, "AISLE 2", "Pasta · Rice · Sauces"], [-1.3, "AISLE 3", "Tins · Soups · Beans"], [1.3, "AISLE 4", "Tea · Coffee · Biscuits"], [3.9, "AISLE 5", "Snacks · Cereal"], [6.9, "AISLE 6", "Drinks · Water"]];
  const rod = mat("#303439", { metal: 0.5 });
  aisleNames.forEach(([x, a, b]) => {
    const s = textPlane([a, b], 1.5, 0.4, { bg: GREEN, color: "#ffffff", emissive: true, ei: 0.55, px: 240, radius: 0.025 });
    s.position.set(x, 2.12, 8.1); group.add(s);
    group.add(box([0.012, 0.55, 0.012], rod, [x - 0.6, 2.47, 8.1], false), box([0.012, 0.55, 0.012], rod, [x + 0.6, 2.47, 8.1], false));
  });

  // ---- produce (left-front): tilted bins with fruit
  const fruit = new Batch();
  const rf = mulberry32(55);
  const cols = [["#c93f3a", "#d8514a"], ["#e8872e", "#f09a3c"], ["#79b648", "#5ea23b"], ["#f2d04a", "#e8c53a"], ["#a63a3a", "#b84a3a"], ["#4f9d5c", "#3d8a4b"]];
  for (let i = 0; i < 6; i++) {
    const z = 8.9 + (i % 3) * 1.05, x = i < 3 ? -7.6 : -6.4;
    group.add(box([0.95, 0.3, 0.95], mat("#a77b4d", { rough: 0.8 }), [x, 0.15, z]));
    const bin = box([0.85, 0.05, 0.85], mat("#7a5632", { rough: 0.85 }), [x, 0.32, z], false); bin.rotation.x = -0.12; group.add(bin);
    for (let k = 0; k < 46; k++) {
      const a = rf() * Math.PI * 2, d = Math.sqrt(rf()) * 0.38, rr = 0.04 + rf() * 0.016;
      fruit.add([x + Math.cos(a) * d, 0.36 + rr * 0.6 + (rf() * 0.02), z + Math.sin(a) * d - 0.04], [rr, rr * (i === 5 ? 1.2 : 0.95), rr], cols[i][k % 2]);
    }
    group.add(textPlane(["", ["APPLES", "ORANGES", "PEARS", "LEMONS", "TOMATOES", "SALAD"][i]], 0.46, 0.15, { bg: "#fffbe8", color: "#2b2b2b", px: 260, radius: 0.015 }).translateX(x).translateY(0.2).translateZ(z + 0.485));
  }
  group.add(fruit.build(GEO.sph, mat("#ffffff", { rough: 0.45 })));
  const prodSign = textPlane(["FRESH  PRODUCE"], 2.4, 0.4, { bg: "#4f9d5c", color: "#fff", emissive: true, ei: 0.5, px: 220, radius: 0.03 }); prodSign.position.set(-7.0, 2.0, 10.0); group.add(prodSign);

  // ---- checkouts
  const co = new THREE.Group(); co.position.z = 1.0; group.add(co);
  buildCheckouts(co, spin, anims);

  // ---- entrance: carts, plants, wet-floor sign, posters, bins, sanitiser
  for (let i = 0; i < 4; i++) { const c = makeCart(); c.position.set(7.9, i * 0.0, 15.6 - i * 0.2); c.rotation.y = Math.PI / 2; c.scale.setScalar(1); c.position.y = 0; group.add(c); }
  for (let i = 0; i < 3; i++) { const c = makeCart(); c.position.set(7.2 + i * 0.01, 0, 14.4 - i * 0.12); c.rotation.y = Math.PI / 2; group.add(c); }
  pottedPlant(group, -8.2, 16.2, 1.5); pottedPlant(group, 8.3, 16.4, 1.4, "#2e7d4a");
  const wet = new THREE.Group();
  const yel = mat("#f2c230", { rough: 0.5 });
  const a1 = box([0.2, 0.34, 0.012], yel, [0, 0.17, 0.05]); a1.rotation.x = 0.28; const a2 = box([0.2, 0.34, 0.012], yel, [0, 0.17, -0.05]); a2.rotation.x = -0.28; wet.add(a1, a2);
  wet.position.set(1.0, 0, 9.7); wet.rotation.y = 0.5; group.add(wet);
  const bin = cyl(0.1, 0.3, mat("#4a5560", { rough: 0.6 }), [-4.4, 0.15, 14.5]); group.add(bin, cyl(0.105, 0.03, mat("#2f3439"), [-4.4, 0.31, 14.5]));
  group.add(cyl(0.05, 0.18, mat("#c9302c", { rough: 0.4 }), [-8.6, 0.09, 12.6]), cyl(0.012, 0.03, mat("#222"), [-8.6, 0.2, 12.6]));
  group.add(textPlane(["WEEKLY OFFERS", "2 for 1 on bakery", "Soups from 0.89"], 1.1, 0.7, { bg: "#f2c230", color: "#2a2a2a", px: 240, radius: 0.02 }).translateX(-8.93).translateY(1.5).translateZ(5.0).rotateY(Math.PI / 2));
  group.add(textPlane(["FRESH BREAD", "baked daily"], 0.8, 0.55, { bg: "#a8402f", color: "#fff6e6", px: 240, radius: 0.02 }).translateX(-8.93).translateY(1.5).translateZ(2.4).rotateY(Math.PI / 2));
  group.add(textPlane(["PRICE MATCH", "promise"], 0.8, 0.55, { bg: "#1f5f88", color: "#fff", px: 240, radius: 0.02 }).translateX(-8.93).translateY(1.5).translateZ(7.0).rotateY(Math.PI / 2));
  // door to the warehouse in the back wall
  group.add(box([1.1, 1.5, 0.05], mat("#8a8f96", { rough: 0.5 }), [-7.0, 0.75, -2.96], false), box([0.9, 0.3, 0.02], glowMat("#d8ecff", 0.35), [-7.0, 1.1, -2.93], false));
  group.add(textPlane(["STAFF ONLY"], 0.6, 0.12, { bg: "#c9302c", color: "#fff", px: 260 }).translateX(-7.0).translateY(1.62).translateZ(-2.93));
  return { spin, anims };
}

function buildCheckouts(group: THREE.Group, spin: Spin[], anims: Anim[]) {
  const counter = mat("#cfd6dc", { rough: 0.45 }), belt = mat("#25282d", { rough: 0.8 }), steel = mat("#aeb5bd", { metal: 0.6, rough: 0.35 });
  const hang = mat("#303439", { metal: 0.5 });
  const sign = (x: number, lines: string[], w: number, bg = GREEN) => {
    const s = textPlane(lines, w, 0.3, { bg, color: "#fff", emissive: true, ei: 0.6, px: 240, radius: 0.025 });
    s.position.set(x, 1.95, 10.1); s.rotation.y = Math.PI; group.add(s); // faces -z, towards shoppers coming from the aisles
    group.add(box([0.012, 0.55, 0.012], hang, [x - w / 2 + 0.08, 2.47, 10.1], false), box([0.012, 0.55, 0.012], hang, [x + w / 2 - 0.08, 2.47, 10.1], false));
  };
  sign(3.2, ["1"], 0.4); sign(5.4, ["2  CLOSED"], 0.9, "#7a2f2f"); sign(-1.5, ["SELF  CHECKOUT"], 1.9, "#1f5f88");

  // lane builder
  const lane = (x: number, open: boolean) => {
    group.add(box([0.62, 0.34, 1.7], steel, [x, 0.17, 10.65]), box([0.5, 0.012, 1.7], belt, [x, 0.346, 10.65], false));
    group.add(box([0.95, 0.5, 0.75], counter, [x, 0.25, 11.9]));
    group.add(box([0.55, 0.04, 0.4], mat("#2a2e34", { rough: 0.5 }), [x, 0.52, 11.55], false));
    group.add(box([0.5, 0.012, 0.05], glowMat("#ff3b30", 0.9), [x, 0.545, 11.55], false)); // scanner slot
    group.add(box([0.62, 0.32, 0.5], counter, [x + 0.0, 0.16, 12.55]), box([0.5, 0.3, 0.4], mat("#b6bec6"), [x, 0.15, 13.0]));
    group.add(box([0.05, 0.4, 1.7], mat("#8c949c", { metal: 0.4 }), [x + 0.38, 0.2, 10.65]));
    if (open) {
      // register: screen facing the cashier (+z)
      const reg = roundBox([0.34, 0.2, 0.16], 0.02, mat("#23272d", { rough: 0.5 }), [x + 0.1, 0.62, 11.95]); group.add(reg);
      const sc = screen(0.28, 0.14, ["TOTAL", "18.40"], { bg: "#0f2a1f", color: "#7dffb0" }); sc.position.set(x + 0.1, 0.64, 12.032); group.add(sc);
      const rd = roundBox([0.12, 0.05, 0.1], 0.01, mat("#2b2f36"), [x - 0.18, 0.55, 12.0]); group.add(rd);
      const rs = screen(0.09, 0.03, ["LIMITED MODE"], { bg: "#1b2430", color: "#ffd479", px: 900 }); rs.rotation.order = "YXZ"; rs.rotation.set(-0.9, Math.PI, 0); rs.position.set(x - 0.18, 0.577, 11.97); group.add(rs);
      const tent = textPlane(["Cash welcome", "Card: limited mode"], 0.42, 0.2, { bg: "#fffbe8", color: "#2b2b2b", px: 260, radius: 0.015 });
      tent.position.set(x - 0.34, 0.63, 11.7); tent.rotation.y = Math.PI; group.add(tent, box([0.4, 0.03, 0.05], steel, [x - 0.34, 0.52, 11.72], false));
      const tr = box([0.2, 0.04, 0.16], mat("#e8e3d4"), [x + 0.33, 0.52, 12.0], false); group.add(tr);
      for (let i = 0; i < 4; i++) group.add(box([0.05, 0.1, 0.012], mat("#fafafa"), [x - 0.14 + i * 0.09, 0.2 + 0.0, 12.82], false));
      group.add(box([0.1, 0.01, 0.08], mat("#f6f2e6"), [x + 0.33, 0.545, 12.1], false));
    } else {
      group.add(box([0.62, 0.012, 0.012], mat("#c9302c"), [x, 0.5, 9.7], false), cyl(0.012, 0.5, steel, [x - 0.31, 0.25, 9.7], false), cyl(0.012, 0.5, steel, [x + 0.31, 0.25, 9.7], false));
    }
  };
  lane(3.2, true); lane(5.4, false);
  // items on lane 1 belt
  const rr = mulberry32(8);
  for (let i = 0; i < 6; i++) {
    const pc = ["#d94a3a", "#f2b632", "#2f7fc4", "#3d9a5b", "#e8e2d2", "#8e4fa8"][i];
    group.add(box([0.09 + rr() * 0.04, 0.12 + rr() * 0.06, 0.07], mat(pc, { rough: 0.5 }), [3.2 + (rr() - 0.5) * 0.2, 0.41, 10.1 + i * 0.22], false));
  }
  // queue rope posts
  for (const [x, z] of [[1.9, 8.7], [1.9, 10.7], [4.5, 8.7]]) group.add(cyl(0.02, 0.38, steel, [x, 0.19, z], false), cyl(0.05, 0.015, steel, [x, 0.01, z], false));

  // self-checkout kiosks (screens face -z)
  const kiosks: { x: number; lines: string[]; bg: string; col: string; light: string; blink: number }[] = [
    { x: -0.2, lines: ["PRICE LOOKUP", "UNAVAILABLE", "Please wait for", "assistance"], bg: "#3a1f12", col: "#ffd9a0", light: "#ffb02e", blink: 1 },
    { x: -1.5, lines: ["CARD PAYMENT", "OFFLINE", "Cash or staffed", "lane only"], bg: "#1c2a3f", col: "#cfe4ff", light: "#ffb02e", blink: 0.6 },
    { x: -2.8, lines: ["OUT OF SERVICE"], bg: "#14161a", col: "#6c7684", light: "#000000", blink: 0 },
  ];
  kiosks.forEach((k, i) => {
    const body = roundBox([0.54, 0.86, 0.4], 0.035, mat("#e9ecef", { rough: 0.4 }), [k.x, 0.43, 12.2]); group.add(body);
    group.add(box([0.5, 0.05, 0.1], mat("#7e8791"), [k.x, 0.02, 12.0], false));
    const sc = screen(0.36, 0.25, k.lines, { bg: k.bg, color: k.col, ei: i === 2 ? 0.25 : 0.85, px: 560 });
    sc.rotation.order = "YXZ"; sc.rotation.set(-0.28, Math.PI, 0); sc.position.set(k.x, 0.62, 11.985); group.add(sc);
    group.add(box([0.5, 0.04, 0.34], mat("#2a2e34", { rough: 0.5 }), [k.x, 0.46, 11.85], false), box([0.4, 0.012, 0.28], glowMat(i === 2 ? "#444a52" : "#ffffff", i === 2 ? 0.2 : 0.35), [k.x, 0.482, 11.85], false));
    group.add(box([0.3, 0.04, 0.3], mat("#2a2e34"), [k.x + 0.42, 0.28, 11.95], false), box([0.32, 0.22, 0.012], mat("#d9d4c4", { opacity: 0.5 }), [k.x + 0.42, 0.4, 11.82], false));
    const lm = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: new THREE.Color(k.light), emissiveIntensity: 1.2, roughness: 0.6 });
    const lamp = cyl(0.05, 0.1, lm, [k.x, 0.93, 12.2], false); group.add(lamp);
    anims.push((t) => { lm.emissiveIntensity = k.blink === 0 ? 0 : (Math.sin(t * 5 * k.blink) > -0.2 ? 1.5 : 0.05); });
  });
  group.add(box([4.4, 0.02, 0.06], mat("#f2c230"), [-1.5, 0.012, 10.05], false));
}
