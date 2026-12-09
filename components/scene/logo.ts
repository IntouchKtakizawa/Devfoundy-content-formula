import * as THREE from "three";
import { C } from "../brand/tokens";
import { RoundedBoxGeometry } from "../core/common";
import { clamp, easeOutExpo, easeInOutCubic, easeOutCubic, inv, mulberry32, smooth } from "../core/math";

/**
 * The DevFoundy mark, built from the official SVG numbers (48x48 tile #fb633e,
 * four 6x36 bars #201f22 at 0/45/90/135 deg) scaled by S.
 * Tile = four quadrant slabs (so the camera can fly "through" it), bars = lacquered black blocks.
 */
export const S = 0.075; // svg unit -> world
export const TILE = 48 * S; // 3.6
export const BAR_W = 6 * S;
export const BAR_L = 36 * S;

export type LogoParts = {
  group: THREE.Group;
  /** pose for assembly progress a in [0,1] (assemble) and open in [0,1] (iris split), plus spin */
  pose: (assemble: number, open: number, t: number, opts?: { shimmer?: number }) => void;
  mats: { tile: THREE.MeshPhysicalMaterial; bar: THREE.MeshPhysicalMaterial };
};

export function buildLogo(envMap: THREE.Texture | null): LogoParts {
  const group = new THREE.Group();

  const tileMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(C.orange),
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.5,
    clearcoatRoughness: 0.18,
    envMap,
    envMapIntensity: 0.3,
    emissive: new THREE.Color(C.orange),
    emissiveIntensity: 0.6,
  });
  const barMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#161517"),
    roughness: 0.3,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMap,
    envMapIntensity: 0.9,
  });

  // four quadrant slabs
  const half = TILE / 2;
  const depth = 0.34;
  const quads: THREE.Mesh[] = [];
  const qGeo = new THREE.BoxGeometry(half + 0.004, half + 0.004, depth);
  const qDir: [number, number][] = [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ];
  qDir.forEach(([sx, sy]) => {
    const m = new THREE.Mesh(qGeo, tileMat);
    m.userData.dir = [sx, sy];
    group.add(m);
    quads.push(m);
  });

  // bars
  const bars: THREE.Mesh[] = [];
  const bGeo = new RoundedBoxGeometry(BAR_W, BAR_L, 0.22, 3, 0.03);
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(bGeo, barMat);
    m.userData.angle = (i * Math.PI) / 4;
    group.add(m);
    bars.push(m);
  }

  const rnd = mulberry32(4242);
  const scatter = bars.map(() => ({
    pos: new THREE.Vector3((rnd() - 0.5) * 9, (rnd() - 0.5) * 6, 4 + rnd() * 9),
    rot: new THREE.Euler((rnd() - 0.5) * 2.4, (rnd() - 0.5) * 2.4, (rnd() - 0.5) * 3),
    delay: i2d(rnd),
  }));
  function i2d(r: () => number) {
    return r() * 0.18;
  }
  const tmpQ = new THREE.Quaternion();
  const tmpQ2 = new THREE.Quaternion();
  const tmpE = new THREE.Euler();

  function pose(assemble: number, open: number, t: number, opts: { shimmer?: number } = {}) {
    // tile quadrants: converge from offset, then iris open
    const a = clamp(assemble);
    const tileA = easeOutExpo(clamp(a * 1.15));
    qDir.forEach(([sx, sy], i) => {
      const m = quads[i];
      const spread = (1 - tileA) * 6.5 + easeInOutCubic(open) * 14;
      m.position.set(sx * (half / 2 + spread * 0.5), sy * (half / 2 + spread * 0.5), (1 - tileA) * -9 - open * 4);
      tmpE.set(sy * (1 - tileA) * 1.2 + sy * open * 0.6, -sx * (1 - tileA) * 1.4 - sx * open * 0.8, sx * sy * (1 - tileA) * 0.9);
      m.quaternion.setFromEuler(tmpE);
      m.visible = tileA > 0.001;
    });
    bars.forEach((m, i) => {
      const sc = scatter[i];
      const k = easeOutExpo(clamp((a - 0.12 - sc.delay) / 0.78));
      const target = new THREE.Vector3(0, 0, depth / 2 + 0.07);
      // iris: bars rotate about the centre and slide apart as they pass the camera
      const o = easeInOutCubic(open);
      const baseAngle = m.userData.angle as number;
      m.position.lerpVectors(sc.pos, target, k);
      m.position.z += o * 3.5;
      m.position.x += Math.cos(baseAngle + Math.PI / 2) * o * 12;
      m.position.y += Math.sin(baseAngle + Math.PI / 2) * o * 12;
      tmpQ.setFromEuler(tmpE.set(sc.rot.x * (1 - k), sc.rot.y * (1 - k), sc.rot.z * (1 - k)));
      tmpQ2.setFromAxisAngle(new THREE.Vector3(0, 0, 1), baseAngle - o * 1.6);
      m.quaternion.copy(tmpQ).multiply(tmpQ2);
      m.visible = k > 0.001;
    });
    const shimmer = opts.shimmer ?? 0;
    // slow living idle: the whole mark breathes in yaw/pitch for specular play
    group.rotation.y = Math.sin(t * 0.9) * 0.1 * shimmer;
    group.rotation.x = Math.cos(t * 0.7) * 0.05 * shimmer;
  }

  return { group, pose, mats: { tile: tileMat, bar: barMat } };
}

export { inv, smooth, easeOutCubic };
