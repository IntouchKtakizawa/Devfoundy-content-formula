import * as THREE from "three";

/**
 * Shared material + geometry cache. Everything in the film is built from these so scenes stay light:
 * `mat('#ff8800')` returns the SAME material for the same colour/params, `box()`/`cyl()`/`sph()` return meshes that
 * share geometries. Dispose via `disposeKit()` once at world teardown.
 */
const mats = new Map<string, THREE.MeshStandardMaterial>();
let ENV: THREE.Texture | null = null;
export const setKitEnv = (t: THREE.Texture) => { ENV = t; mats.forEach((m) => { m.envMap = t; m.needsUpdate = true; }); };

export function mat(color: string | number, o: { rough?: number; metal?: number; emissive?: string | number; ei?: number; env?: number; side?: THREE.Side; opacity?: number; flat?: boolean } = {}) {
  const key = [color, o.rough, o.metal, o.emissive, o.ei, o.env, o.side, o.opacity, o.flat].join("|");
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color as THREE.ColorRepresentation),
      roughness: o.rough ?? 0.72,
      metalness: o.metal ?? 0,
      emissive: new THREE.Color((o.emissive ?? 0) as THREE.ColorRepresentation),
      emissiveIntensity: o.ei ?? 1,
      envMap: ENV,
      envMapIntensity: o.env ?? 0.35,
      side: o.side ?? THREE.FrontSide,
      transparent: o.opacity !== undefined && o.opacity < 1,
      opacity: o.opacity ?? 1,
      flatShading: o.flat ?? false,
    });
    mats.set(key, m);
  }
  return m;
}
/** self-lit (windows, screens, signs). Bloom picks these up. */
export function glowMat(color: string | number, intensity = 1.2) {
  return mat("#000000", { emissive: color, ei: intensity, rough: 1, env: 0 });
}

const geos = new Map<string, THREE.BufferGeometry>();
const G = <T extends THREE.BufferGeometry>(k: string, f: () => T) => (geos.get(k) as T) ?? (geos.set(k, f()), geos.get(k) as T);
const unitBox = () => G("box", () => new THREE.BoxGeometry(1, 1, 1));
const unitCyl = () => G("cyl", () => new THREE.CylinderGeometry(1, 1, 1, 24));
const unitSph = () => G("sph", () => new THREE.SphereGeometry(1, 28, 20));
const unitRBox = () => G("rbox", () => new THREE.BoxGeometry(1, 1, 1)); // placeholder name; bevel via roundBox()

function put(m: THREE.Mesh, p?: [number, number, number], shadow = true) {
  if (p) m.position.set(...p);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}
/** box centred at p, size [w,h,d] */
export const box = (size: [number, number, number], material: THREE.Material, p?: [number, number, number], shadow = true) => {
  const m = new THREE.Mesh(unitBox(), material);
  m.scale.set(...size);
  return put(m, p, shadow);
};
/** upright cylinder, radius r, height h, centred at p */
export const cyl = (r: number, h: number, material: THREE.Material, p?: [number, number, number], shadow = true) => {
  const m = new THREE.Mesh(unitCyl(), material);
  m.scale.set(r, h, r);
  return put(m, p, shadow);
};
export const sph = (r: number | [number, number, number], material: THREE.Material, p?: [number, number, number], shadow = true) => {
  const m = new THREE.Mesh(unitSph(), material);
  if (typeof r === "number") m.scale.setScalar(r);
  else m.scale.set(...r);
  return put(m, p, shadow);
};
/** bevelled box (soft toy-like edges). Cached per size so repeated props share geometry. */
export function roundBox(size: [number, number, number], radius: number, material: THREE.Material, p?: [number, number, number], shadow = true) {
  const k = `rb${size.join(",")}|${radius}`;
  const g = G(k, () => {
    const [w, h, d] = size;
    const r = Math.min(radius, w / 2, h / 2, d / 2);
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2);
    s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    const e = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: r > 0.0001, bevelThickness: r, bevelSize: r * 0.999, bevelSegments: 3, curveSegments: 6 });
    e.translate(0, 0, -(d - 2 * r) / 2);
    return e;
  });
  const m = new THREE.Mesh(g, material);
  return put(m, p, shadow);
}
export { unitRBox };

/** soft radial blob used as a cheap contact shadow / AO under characters and props */
let blobTex: THREE.Texture | null = null;
export function blobShadow(w: number, d: number, opacity = 0.4) {
  if (!blobTex) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(0.55, "rgba(0,0,0,0.45)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    blobTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    G("blobplane", () => new THREE.PlaneGeometry(1, 1)),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity, depthWrite: false, color: 0x000000 }),
  );
  m.rotation.x = -Math.PI / 2;
  m.scale.set(w, d, 1);
  m.position.y = 0.003;
  m.renderOrder = 1;
  m.userData.blob = true;
  return m;
}

/** CanvasTexture from a painter run ONCE at build time (never per frame). */
export function paintTexture(w: number, h: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export const texMat = (t: THREE.Texture, o: { emissive?: boolean; rough?: number; ei?: number } = {}) =>
  o.emissive
    ? new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: o.ei ?? 1, color: 0x000000, roughness: 1 })
    : new THREE.MeshStandardMaterial({ map: t, roughness: o.rough ?? 0.8, envMap: ENV, envMapIntensity: 0.3 });

export function disposeKit() {
  mats.forEach((m) => m.dispose());
  mats.clear();
  geos.forEach((g) => g.dispose());
  geos.clear();
  blobTex?.dispose();
  blobTex = null;
}
