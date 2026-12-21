import * as THREE from "three";
import { mulberry32 } from "../../../components/core/math";
import { glowSprite, col } from "../stage";

export const SIG = 0.75;
export const AMP = 1.9;
export const DEPTH = 1.1;

export const gauss = (x: number, sigma = SIG, amp = AMP) => amp * Math.exp(-(x * x) / (2 * sigma * sigma));

/** Translucent bell-curve mountain (extruded profile) with an emissive crest line. Group origin = the mean. */
export function mountain(hex: string, opacity = 0.55) {
  const g = new THREE.Group();
  const N = 110, X = 3.6 * SIG;
  const sh = new THREE.Shape(); sh.moveTo(-X, 0);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= N; i++) { const x = -X + (2 * X * i) / N; sh.lineTo(x, gauss(x)); pts.push(new THREE.Vector3(x, gauss(x), DEPTH / 2)); }
  sh.lineTo(X, 0); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: DEPTH, bevelEnabled: false, curveSegments: 4 }); geo.translate(0, 0, -DEPTH / 2);
  const body = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: col(hex), transparent: true, opacity, roughness: 0.12, metalness: 0.1, clearcoat: 1, emissive: col(hex), emissiveIntensity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
  body.renderOrder = 2; g.add(body);
  const crest = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.035, 8), new THREE.MeshBasicMaterial({ color: col(hex), toneMapped: false }));
  crest.renderOrder = 3; g.add(crest);
  const base = new THREE.Mesh(new THREE.BoxGeometry(2 * X, 0.03, DEPTH + 0.1), new THREE.MeshBasicMaterial({ color: col(hex), transparent: true, opacity: 0.5, toneMapped: false })); base.position.y = 0.015; g.add(base);
  return { group: g, body };
}

/** Sweep-fillable shaded area under a mountain from -3.6 sigma up to x = to (in local units), in K slices. */
export function shadeSlices(hex: string, to: number, K = 36) {
  const g = new THREE.Group(); const X = 3.6 * SIG; const ms: THREE.Mesh[] = [];
  const mat = new THREE.MeshBasicMaterial({ color: col(hex), transparent: true, opacity: 0.75, toneMapped: false, depthWrite: false });
  for (let k = 0; k < K; k++) {
    const x0 = -X + ((to + X) * k) / K, x1 = -X + ((to + X) * (k + 1)) / K;
    const s = new THREE.Shape(); s.moveTo(x0, 0); s.lineTo(x0, gauss(x0)); s.lineTo(x1, gauss(x1)); s.lineTo(x1, 0); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: DEPTH * 0.98, bevelEnabled: false }); geo.translate(0, 0, -DEPTH * 0.49);
    const m = new THREE.Mesh(geo, mat); m.visible = false; m.renderOrder = 1; g.add(m); ms.push(m);
  }
  return { group: g, setProgress: (p: number) => ms.forEach((m, i) => (m.visible = i < Math.round(p * ms.length))) };
}

/** Stylised person: capsule body + head. */
export function person(h: number, hex: string, emissive = 0.2) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: col(hex), emissive: col(hex), emissiveIntensity: emissive, roughness: 0.35, metalness: 0.1 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(h * 0.17, h * 0.45, 6, 14), mat); body.position.y = h * 0.4; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(h * 0.17, 20, 16), mat); head.position.y = h * 0.86; g.add(head);
  return g;
}

/** Crowd of small people (instanced), normally distributed around x=0 on a front strip. */
export function crowd(n: number, hex: string, seed: number, h = 0.2) {
  const rnd = mulberry32(seed); const mat = new THREE.MeshStandardMaterial({ color: col(hex), emissive: col(hex), emissiveIntensity: 0.25, roughness: 0.4 });
  const bodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(h * 0.17, h * 0.45, 4, 10), mat, n);
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(h * 0.17, 14, 12), mat, n);
  const d = new THREE.Object3D(); const pos: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const u = Math.max(1e-4, rnd()), v = rnd(); const gx = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * SIG * 0.8;
    const x = Math.max(-2.6 * SIG, Math.min(2.6 * SIG, gx)); const z = DEPTH / 2 + 0.22 + rnd() * 0.9; pos.push([x, z]);
    d.rotation.set(0, 0, 0); d.scale.setScalar(0.85 + rnd() * 0.3);
    d.position.set(x, h * 0.4 * d.scale.x, z); d.updateMatrix(); bodies.setMatrixAt(i, d.matrix);
    d.position.set(x, h * 0.86 * d.scale.x, z); d.updateMatrix(); heads.setMatrixAt(i, d.matrix);
  }
  const g = new THREE.Group(); g.add(bodies, heads); return { group: g, glow: (v: number) => (mat.emissiveIntensity = v) };
}

export { glowSprite };
