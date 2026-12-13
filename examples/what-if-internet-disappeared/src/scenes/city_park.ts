import * as THREE from "three";
import { clamp, lerp, mulberry32, smooth } from "../../../../components/core/math";
import { box, cyl, glowMat, mat, paintTexture, roundBox, sph } from "../kit/materials";
import type { Vec3 } from "../kit/types";

/**
 * Hilltop park at golden hour (s8). The plateau (r<7) sits at H0; everything else falls away to a lawn at y=0.
 * Every animated thing (sun, sky, lamps, kite, birds) is a closed-form function of t.
 */
export const H0 = 2.0;
export const hf = (x: number, z: number) => {
  const r = Math.hypot(x, z);
  const lump = Math.sin(x * 0.21) * Math.cos(z * 0.17) * 0.12 + Math.sin(x * 0.07 + 1) * 0.1;
  const k = smooth(clamp((r - 7) / 19));
  return (H0 * (1 - k)) + lump * k * (1 - smooth(clamp((r - 40) / 30))) * 1.4;
};
const col = (h: string) => new THREE.Color(h);
const mixC = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, clamp(k));

export type Park = {
  update: (t: number, tA: number) => { sunDir: THREE.Vector3; dusk: number; sunI: number };
  lampMats: THREE.MeshStandardMaterial[];
  kiteAt: (t: number) => Vec3;
  setKiteString: (handWorld: Vec3, t: number) => void;
  pondY: number;
};

export function buildPark(group: THREE.Group, glow: THREE.Texture, o: { skyline?: boolean } = {}): Park {
  const rnd = mulberry32(81);
  // ---------------------------------------------------------------- terrain
  const N = 150, SZ = 300;
  const tg = new THREE.PlaneGeometry(SZ, SZ, N, N); tg.rotateX(-Math.PI / 2);
  const pos = tg.attributes.position, cols = new Float32Array(pos.count * 3);
  const g1 = col("#7d9a3f"), g2 = col("#b5b24d"), g3 = col("#5f7d36");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = hf(x, z);
    pos.setY(i, h);
    const n = (Math.sin(x * 1.7) * Math.sin(z * 1.3) + Math.sin(x * 0.4 + z * 0.6)) * 0.5;
    const c = mixC(mixC(g3, g1, 0.5 + n * 0.3), g2, smooth(clamp(h / H0)) * 0.65 + n * 0.08);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  tg.setAttribute("color", new THREE.BufferAttribute(cols, 3)); tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
  terrain.receiveShadow = true; group.add(terrain);

  // ---------------------------------------------------------------- sky dome (vertex colours rewritten each frame)
  const skyG = new THREE.SphereGeometry(450, 40, 24);
  skyG.setAttribute("color", new THREE.BufferAttribute(new Float32Array(skyG.attributes.position.count * 3), 3));
  const sky = new THREE.Mesh(skyG, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10; group.add(sky);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff0c0, fog: false });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), sunMat); group.add(sun);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffa860, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  halo.scale.set(240, 240, 1); group.add(halo);

  // ---------------------------------------------------------------- skyline (silhouettes + lit windows)
  const hazeMat = new THREE.MeshBasicMaterial({ color: 0x9a8f9a, fog: false }), hazeMat2 = new THREE.MeshBasicMaterial({ color: 0x8a8394, fog: false });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  if (o.skyline !== false) {
    const sr = mulberry32(5);
    const unit = new THREE.BoxGeometry(1, 1, 1);
    const layer = (n: number, zc: number, spread: number, hmin: number, hmax: number, m: THREE.Material, wins: boolean) => {
      const im = new THREE.InstancedMesh(unit, m, n);
      const wl: THREE.Matrix4[] = [], wcs: THREE.Color[] = [];
      for (let i = 0; i < n; i++) {
        const x = (i / n - 0.5) * spread + (sr() - 0.5) * 6, w = 5 + sr() * 9, hh = hmin + Math.pow(sr(), 1.8) * (hmax - hmin), z = zc + (sr() - 0.5) * 18;
        im.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, hh / 2 - 6, z), new THREE.Quaternion(), new THREE.Vector3(w, hh, w * 0.8)));
        if (wins) for (let k = 0; k < 6; k++) { wl.push(new THREE.Matrix4().compose(new THREE.Vector3(x + (sr() - 0.5) * w * 0.8, sr() * hh - 5, z + w * 0.4 + 0.1), new THREE.Quaternion(), new THREE.Vector3(0.9, 0.7, 0.1))); wcs.push(new THREE.Color().setHSL(0.09 + sr() * 0.03, 0.9, 0.55 + sr() * 0.2)); }
      }
      im.frustumCulled = false; group.add(im);
      if (wins) { const iw = new THREE.InstancedMesh(unit, winMat, wl.length); wl.forEach((m2, i) => { iw.setMatrixAt(i, m2); iw.setColorAt(i, wcs[i]); }); iw.frustumCulled = false; group.add(iw); }
    };
    layer(46, -210, 420, 14, 70, hazeMat2, false);
    layer(34, -160, 300, 12, 46, hazeMat, true);
  }

  // ---------------------------------------------------------------- trees, flowers, tufts (instanced)
  const sphG = new THREE.SphereGeometry(1, 14, 10), cylG = new THREE.CylinderGeometry(0.6, 1, 1, 8);
  const leafPal = ["#6f8a3a", "#7e9440", "#5d7d33", "#8f9a3e", "#a58a3a", "#6a8a4a"].map(col);
  const trunkM = mat("#5a4030", { rough: 0.95 });
  const treeSpots: [number, number, number][] = [];
  const placed = (x: number, z: number) => Math.hypot(x, z) > 9 && !(Math.abs(x - 3) < 5 && z > 3) && Math.hypot(x + 22, z - 17) > 8;
  let guard = 0;
  while (treeSpots.length < 52 && guard++ < 800) {
    const a = rnd() * Math.PI * 2, r = 9 + Math.pow(rnd(), 0.7) * 60;
    const x = Math.cos(a) * r * 1.2, z = Math.sin(a) * r * 1.0 - 4;
    if (placed(x, z)) treeSpots.push([x, z, 0.9 + rnd() * 0.9]);
  }
  const canopies = new THREE.InstancedMesh(sphG, new THREE.MeshStandardMaterial({ roughness: 0.9, color: 0xffffff }), treeSpots.length * 3);
  const trunks = new THREE.InstancedMesh(cylG, trunkM, treeSpots.length);
  treeSpots.forEach(([x, z, s], i) => {
    const y = hf(x, z);
    trunks.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, y + 0.9 * s, z), new THREE.Quaternion(), new THREE.Vector3(0.14 * s, 1.8 * s, 0.14 * s)));
    for (let k = 0; k < 3; k++) {
      const r = (0.95 - k * 0.15) * s * 1.1, p = new THREE.Vector3(x + (k - 1) * 0.35 * s, y + (2.2 + k * 0.45) * s, z + (rnd() - 0.5) * 0.5 * s);
      canopies.setMatrixAt(i * 3 + k, new THREE.Matrix4().compose(p, new THREE.Quaternion(), new THREE.Vector3(r, r * 0.85, r)));
      canopies.setColorAt(i * 3 + k, leafPal[Math.floor(rnd() * leafPal.length)]);
    }
  });
  canopies.castShadow = true; canopies.receiveShadow = true; trunks.castShadow = true; canopies.frustumCulled = false; trunks.frustumCulled = false;
  group.add(canopies, trunks);
  // a few hero trees on the plateau rim for framing
  const heroTree = (x: number, z: number, s: number) => { const y = hf(x, z); group.add(cyl(0.16 * s, 2.0 * s, trunkM, [x, y + 1.0 * s, z])); for (const [dx, dy, dz, r, c] of [[0, 2.5, 0, 1.1, 0], [0.7, 2.1, 0.3, 0.8, 1], [-0.7, 2.2, -0.2, 0.85, 2], [0.1, 3.2, 0.1, 0.7, 3]] as const) group.add(sph([r * s, r * 0.85 * s, r * s], mat(leafPal[c as number].getStyle(), { rough: 0.9 }), [x + dx * s, y + dy * s, z + dz * s])); };
  heroTree(-8.5, -3.5, 1.15); heroTree(8.8, -5.2, 1.0); heroTree(-7.0, 6.2, 0.9);
  const tuftG = new THREE.ConeGeometry(0.05, 0.28, 4), nT = 700;
  const tufts = new THREE.InstancedMesh(tuftG, new THREE.MeshStandardMaterial({ roughness: 1, color: 0xffffff }), nT);
  for (let i = 0; i < nT; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 28, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const sc = 0.7 + rnd() * 1.1;
    tufts.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, hf(x, z) + 0.1 * sc, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.4, rnd() * 6, (rnd() - 0.5) * 0.4)), new THREE.Vector3(sc, sc * (0.8 + rnd() * 0.8), sc)));
    tufts.setColorAt(i, mixC(col("#8aa23f"), col("#d2c25a"), rnd()));
  }
  tufts.castShadow = false; tufts.frustumCulled = false; group.add(tufts);
  const nF = 160, flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 5), new THREE.MeshStandardMaterial({ roughness: 0.7, color: 0xffffff }), nF);
  const fp = ["#f6f1e0", "#f2c94c", "#e86a8a", "#a78bd9", "#f08a3a"].map(col);
  for (let i = 0; i < nF; i++) { const a = rnd() * Math.PI * 2, r = 3 + Math.sqrt(rnd()) * 22, x = Math.cos(a) * r, z = Math.sin(a) * r; flowers.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, hf(x, z) + 0.17, z)); flowers.setColorAt(i, fp[Math.floor(rnd() * fp.length)]); }
  flowers.frustumCulled = false; group.add(flowers);

  // ---------------------------------------------------------------- path, pond, lamps, benches, picnic
  const pathPts: [number, number][] = []; for (let i = 0; i <= 44; i++) { const u = i / 44; pathPts.push([3.0 + Math.sin(u * 5.2) * 2.6 + u * 3, 6 + u * 34]); }
  const pathM = mat("#d8c79a", { rough: 1 });
  for (let i = 0; i < pathPts.length - 1; i++) { const [x0, z0] = pathPts[i], [x1, z1] = pathPts[i + 1]; const L = Math.hypot(x1 - x0, z1 - z0) + 0.08; const m = box([1.3, 0.05, L], pathM, [(x0 + x1) / 2, (hf(x0, z0) + hf(x1, z1)) / 2 + 0.02, (z0 + z1) / 2], false); m.rotation.y = Math.atan2(x1 - x0, z1 - z0); group.add(m); }
  // plateau path ring stones
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + 0.2, r = 6.7; group.add(sph([0.2, 0.08, 0.2], mat("#b9b3a2", { rough: 0.9 }), [Math.cos(a) * r, H0 + 0.02, Math.sin(a) * r], false)); }
  const pondY = 0.06;
  const water = new THREE.Mesh(new THREE.CircleGeometry(5.2, 40), new THREE.MeshStandardMaterial({ color: 0x5f8fa8, roughness: 0.04, metalness: 0.25, envMapIntensity: 1.2 }));
  water.rotation.x = -Math.PI / 2; water.position.set(-22, pondY, 17); water.receiveShadow = true; group.add(water);
  const glint = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 12), new THREE.MeshBasicMaterial({ map: glow, color: 0xffa860, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  glint.rotation.x = -Math.PI / 2; glint.position.set(-21, pondY + 0.02, 12); group.add(glint);
  for (let i = 0; i < 26; i++) { const a = rnd() * Math.PI * 2, r = 5.3 + rnd() * 0.5; group.add(sph([0.28 + rnd() * 0.2, 0.15, 0.28], mat("#8a8a84", { rough: 0.95 }), [-22 + Math.cos(a) * r, 0.1, 17 + Math.sin(a) * r], false)); if (i % 3 === 0) for (let k = 0; k < 4; k++) group.add(cyl(0.015, 0.7 + rnd() * 0.4, mat("#6a7a3a"), [-22 + Math.cos(a) * (r + 0.2) + k * 0.05, 0.4, 17 + Math.sin(a) * (r + 0.2)], false));
  }
  const lampMats: THREE.MeshStandardMaterial[] = [];
  const lamp = (x: number, z: number, y?: number) => {
    const yy = y ?? hf(x, z), metal = mat("#2c2f36", { rough: 0.5, metal: 0.5 });
    group.add(cyl(0.05, 2.5, metal, [x, yy + 1.25, z]), cyl(0.1, 0.18, metal, [x, yy + 0.09, z]));
    const gm = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: new THREE.Color(0xffc878), emissiveIntensity: 0, roughness: 0.4 }); lampMats.push(gm);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), gm); head.position.set(x, yy + 2.6, z); head.castShadow = false; group.add(head);
    group.add(cyl(0.12, 0.05, metal, [x, yy + 2.43, z], false), cyl(0.08, 0.05, metal, [x, yy + 2.76, z], false));
    const hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffb860, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); hl.scale.set(2.2, 2.2, 1); hl.position.copy(head.position); hl.userData.lamp = true; group.add(hl); lampMats.push(hl.material as unknown as THREE.MeshStandardMaterial);
  };
  lamp(5.9, 5.4, H0); lamp(-6.3, 4.6, H0); lamp(6.0, -3.2, H0); lamp(-5.6, -4.8, H0);
  for (const i of [6, 14, 22, 31]) lamp(pathPts[i][0] + 1.1, pathPts[i][1] + 0.2);
  const bench = (x: number, z: number, ry: number) => {
    const g = new THREE.Group(); g.position.set(x, hf(x, z), z); g.rotation.y = ry; group.add(g);
    const wood = mat("#8a5a3a", { rough: 0.75 }), metal = mat("#2c2f36", { rough: 0.5, metal: 0.5 });
    for (let i = 0; i < 4; i++) g.add(box([1.4, 0.03, 0.08], wood, [0, 0.31, -0.14 + i * 0.09]));
    for (let i = 0; i < 3; i++) { const b = box([1.4, 0.03, 0.08], wood, [0, 0.5 + i * 0.1, -0.2 - i * 0.015]); b.rotation.x = -0.14; g.add(b); }
    for (const sx of [-0.62, 0.62]) { g.add(box([0.05, 0.3, 0.38], metal, [sx, 0.15, 0])); g.add(box([0.05, 0.55, 0.05], metal, [sx, 0.4, -0.22])); }
  };
  bench(-3.6, 4.9, 0.25); bench(-6.5, 0.5, Math.PI / 2 + 0.1); bench(pathPts[10][0] - 1.6, pathPts[10][1], -Math.PI / 2);
  // picnic blanket, basket, bottles, cups, a ball
  {
    const bt = paintTexture(128, 128, (c, W) => { c.fillStyle = "#e9e1cf"; c.fillRect(0, 0, W, W); c.fillStyle = "#c9473e"; for (let i = 0; i < 8; i++) { if (i % 2 === 0) c.fillRect(i * W / 8, 0, W / 8, W); } c.globalCompositeOperation = "multiply"; c.fillStyle = "#d9a8a0"; for (let i = 0; i < 8; i++) { if (i % 2 === 0) c.fillRect(0, i * W / 8, W, W / 8); } });
    bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(3, 2.4);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.025, 2.2), new THREE.MeshStandardMaterial({ map: bt, roughness: 1 })); blanket.position.set(0, H0 + 0.013, 0); blanket.receiveShadow = true; group.add(blanket);
    const basket = roundBox([0.5, 0.26, 0.34], 0.06, mat("#a3753c", { rough: 0.9 }), [0.2, H0 + 0.15, 0.1]); group.add(basket);
    const lid = box([0.46, 0.04, 0.3], mat("#b88848", { rough: 0.9 }), [0.2, H0 + 0.3, 0.1]); lid.rotation.z = 0.08; group.add(lid);
    group.add(cyl(0.05, 0.3, mat("#3a6a4a", { rough: 0.2 }), [-0.1, H0 + 0.17, 0.35]), cyl(0.04, 0.26, mat("#c9a14a", { rough: 0.3 }), [0.0, H0 + 0.15, 0.4]));
    for (let i = 0; i < 4; i++) group.add(cyl(0.035, 0.06, mat(["#f2eee4", "#d9a431", "#3a7a8a", "#c9473e"][i], { rough: 0.4 }), [-0.5 + i * 0.18, H0 + 0.05, 0.05 + (i % 2) * 0.1], false));
    group.add(sph(0.12, mat("#e86a4a", { rough: 0.5 }), [1.0, H0 + 0.14, 0.6]));
    group.add(box([0.5, 0.04, 0.34], mat("#2c3a5a", { rough: 0.8 }), [-0.9, H0 + 0.05, -0.5], false));
  }

  // ---------------------------------------------------------------- kite + birds
  const kite = new THREE.Group(); group.add(kite);
  const kiteBody = box([0.9, 0.9, 0.02], mat("#e8433a", { rough: 0.6 }), [0, 0, 0], false); kiteBody.rotation.z = Math.PI / 4; kite.add(kiteBody);
  const kiteStripe = box([0.9, 0.09, 0.024], mat("#f2e6b0", { rough: 0.6 }), [0, 0, 0.002], false); kiteStripe.rotation.z = Math.PI / 4; kite.add(kiteStripe);
  const kiteStripe2 = box([0.9, 0.09, 0.024], mat("#f2e6b0", { rough: 0.6 }), [0, 0, 0.002], false); kiteStripe2.rotation.z = -Math.PI / 4; kite.add(kiteStripe2);
  const tail: THREE.Mesh[] = []; for (let i = 0; i < 9; i++) { const b = box([0.14, 0.08, 0.01], mat(["#f2c94c", "#3a7a8a", "#e86a8a"][i % 3], { rough: 0.7 }), [0, 0, 0], false); tail.push(b); group.add(b); }
  const stringM = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 1), new THREE.MeshBasicMaterial({ color: 0xf0e6d0 })); group.add(stringM);
  const kiteAt = (t: number): Vec3 => [10 + Math.sin(t * 0.55) * 1.0, 8.2 + Math.sin(t * 0.8) * 0.5, -2.5 + Math.sin(t * 0.43 + 1) * 1.0];
  const birds: { g: THREE.Group; l: THREE.Mesh; r: THREE.Mesh; s: number }[] = [];
  for (let i = 0; i < 12; i++) { const g = new THREE.Group(); const l = box([0.5, 0.02, 0.14], mat("#2a2830"), [-0.25, 0, 0], false), r = box([0.5, 0.02, 0.14], mat("#2a2830"), [0.25, 0, 0], false); g.add(l, r); group.add(g); birds.push({ g, l, r, s: i }); }

  // ---------------------------------------------------------------- update
  const skyPos = skyG.attributes.position, skyCol = skyG.attributes.color as THREE.BufferAttribute;
  const zen0 = col("#4f86c2"), zen1 = col("#1c2650"), hor0 = col("#ffc983"), hor1 = col("#e87a56"), hor2 = col("#6a5a86");
  const sunDirV = new THREE.Vector3(), tmpV = new THREE.Vector3(), tmpC = new THREE.Color();
  return {
    lampMats, kiteAt, pondY,
    setKiteString(hand, t) {
      const k = kiteAt(t), a = new THREE.Vector3(...hand), b = new THREE.Vector3(...k);
      stringM.position.copy(a).lerp(b, 0.5); stringM.lookAt(b); stringM.scale.z = a.distanceTo(b);
    },
    update(t, tA) {
      const p = smooth(clamp((t - tA) / 14)), dusk = smooth(clamp((t - tA - 8) / 14));
      const el = lerp(0.2, -0.045, p); // radians, sun drops to the horizon around 216-217
      sunDirV.set(0.26, Math.sin(el) / Math.cos(el), -0.965).normalize();
      const hor = mixC(mixC(hor0, hor1, p * 1.2), hor2, dusk), zen = mixC(zen0, zen1, Math.min(1, p * 0.6 + dusk * 0.9));
      for (let i = 0; i < skyPos.count; i++) {
        tmpV.set(skyPos.getX(i), skyPos.getY(i), skyPos.getZ(i)).normalize();
        const e = Math.asin(clamp(tmpV.y, -1, 1));
        tmpC.copy(hor).lerp(zen, smooth(clamp(Math.pow(Math.max(e, 0) / 1.15, 0.7))));
        if (e < 0) tmpC.multiplyScalar(1 - clamp(-e * 2));
        const sg = Math.pow(Math.max(0, tmpV.dot(sunDirV)), 18) * (1 - dusk * 0.7) * 0.9 + Math.pow(Math.max(0, tmpV.dot(sunDirV)), 200) * 1.2 * (1 - dusk);
        skyCol.setXYZ(i, tmpC.r + sg * 1.0, tmpC.g + sg * 0.55, tmpC.b + sg * 0.22);
      }
      skyCol.needsUpdate = true;
      sun.position.copy(sunDirV).multiplyScalar(400); halo.position.copy(sun.position);
      sunMat.color.set(0xfff0c0).lerp(col("#ff9a5a"), p); sun.visible = el > -0.06; (halo.material as THREE.SpriteMaterial).opacity = (1 - dusk * 0.8) * 0.9;
      hazeMat.color.copy(mixC(mixC(col("#7a6a6a"), col("#4a3a54"), p), col("#1c1b30"), dusk));
      hazeMat2.color.copy(mixC(mixC(col("#8a7a7e"), col("#5a4a68"), p), col("#26243e"), dusk));
      winMat.color.setScalar(0.15 + dusk * 1.4);
      const lampOn = smooth(clamp((t - 211.2) / 4.2));
      lampMats.forEach((m) => { if ((m as unknown as THREE.SpriteMaterial).isSpriteMaterial) (m as unknown as THREE.SpriteMaterial).opacity = lampOn * 0.8; else m.emissiveIntensity = lampOn * 3.2; });
      // kite + tail
      const k = kiteAt(t); kite.position.set(...k); kite.rotation.set(0.5 + Math.sin(t * 0.9) * 0.15, 0.3 + Math.sin(t * 0.5) * 0.3, Math.sin(t * 0.7) * 0.25);
      tail.forEach((b, i) => b.position.set(k[0] + Math.sin(t * 2.4 - i * 0.7) * 0.07 * (i + 1), k[1] - 0.7 - i * 0.17, k[2] + Math.sin(t * 1.9 - i * 0.6) * 0.06 * (i + 1)));
      tail.forEach((b, i) => { b.rotation.z = Math.sin(t * 2.4 - i * 0.7) * 0.4; });
      // birds
      birds.forEach((b) => {
        const x = ((b.s * 13 + 4.5 * t + 80) % 160) - 80, y = 12 + (b.s % 4) * 2.2 + Math.sin(t * 0.7 + b.s) * 0.6, z = -30 - (b.s % 5) * 6;
        b.g.position.set(x, y, z); b.g.rotation.y = -Math.PI / 2 + Math.sin(b.s) * 0.2; const f = Math.sin(t * 8 + b.s * 1.7) * 0.6; b.l.rotation.z = f; b.r.rotation.z = -f;
      });
      return { sunDir: sunDirV.clone(), dusk, sunI: 1 - p * 0.55 };
    },
  };
}
void glowMat;
