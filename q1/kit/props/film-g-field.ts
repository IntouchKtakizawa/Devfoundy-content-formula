// Film-G s016 props: iron-filing field aligning to a dipole, magnet, field lines.
import * as THREE from "three";
import { mulberry32, smooth, inv } from "../../../components/core/math";
import { backdrop, beam, col, drift, ground, halo, label, lights, pbr, TAU } from "./film-g-kit";

const GOLD = "#f2c36b";
export type FieldState = { alpha: (r: number, abs: number) => number; mag: number; flash?: (x: number, z: number, abs: number) => number; polish?: number; sheen?: number };

function dip(x: number, z: number) { const r2 = x * x + z * z + 1e-4; return Math.atan2((3 * x * z) / r2, 3 * x * x / r2 - 1); }
const ang = (a: number, b: number) => { let d = (b - a) % Math.PI; if (d > Math.PI / 2) d -= Math.PI; if (d < -Math.PI / 2) d += Math.PI; return d; };

export function dipoleLines(L: number[], pts = 90) {
  const out: THREE.Vector3[][] = [];
  L.forEach((l) => [1, -1].forEach((sgn) => { const arr: THREE.Vector3[] = []; for (let i = 0; i <= pts; i++) { const th = 0.12 + ((Math.PI - 0.24) * i) / pts; const r = l * Math.sin(th) ** 2; arr.push(new THREE.Vector3(r * Math.cos(th), 0.03, sgn * r * Math.sin(th))); } out.push(arr); }));
  return out;
}

export function ironField(env: THREE.Texture, N = 1500) {
  const g = new THREE.Group(); const rnd = mulberry32(16);
  const px: number[] = [], pz: number[] = [], th0: number[] = [], rr: number[] = [], ph: number[] = [];
  for (let i = 0; i < N; i++) { const x = (rnd() - 0.5) * 9, z = (rnd() - 0.5) * 12; const r = Math.hypot(x, z); if (r < 1.0 || Math.hypot(x + 2.3, z - 1.9) < 0.6 || Math.hypot(x - 2.3, z - 1.9) < 0.6) { i--; continue; } px.push(x); pz.push(z); th0.push(rnd() * Math.PI); rr.push(r); ph.push(rnd() * TAU); }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.035, 0.035), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), N); mesh.frustumCulled = false; g.add(mesh);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Cc = new THREE.Color();
  const dim = col("#4a3a1c"), bright = col(GOLD), white = col("#fff6dd");
  const polished = [3, 40, 77, 120, 160, 201, 233, 270];
  const set = (s: FieldState, abs: number) => {
    for (let i = 0; i < N; i++) {
      const a = Math.max(0, Math.min(1, s.alpha(rr[i], abs)));
      const jit = Math.sin(abs * 0.8 + ph[i]) * 0.08 * (1 - a);
      const target = dip(px[i], pz[i]); const th = th0[i] + ang(th0[i], target) * a + jit;
      Q.setFromAxisAngle(Y, -th); const isP = (s.polish ?? 0) > 0 && polished.includes(i);
      const fl = s.flash ? s.flash(px[i], pz[i], abs) : 0; const sh = s.sheen !== undefined ? Math.exp(-Math.pow((px[i] * 0.6 + pz[i] * 0.8 - s.sheen) / 0.9, 2)) : 0;
      P.set(px[i], 0.02 + fl * 0.1, pz[i]); S.set((isP ? 2 : 1) * (0.9 + 0.3 * a + fl * 0.4), isP ? 2.4 : 1, isP ? 2.4 : 1); M.compose(P, Q, S); mesh.setMatrixAt(i, M);
      Cc.copy(dim).lerp(bright, 0.25 + 0.75 * a); Cc.multiplyScalar(0.7 + 0.9 * a); if (isP) Cc.copy(white).multiplyScalar(2.2 * (s.polish ?? 0) + 0.4); if (fl > 0) Cc.copy(white).multiplyScalar(1 + fl * 1.5); if (sh > 0) Cc.lerp(white, sh * 0.8).multiplyScalar(1 + sh);
      mesh.setColorAt(i, Cc);
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true;
  };
  const polishPos = () => polished.map((i) => new THREE.Vector3(px[i], 0.25, pz[i]));
  void env; void smooth; void inv;
  return { group: g, set, polishPos };
}

/** Bar magnet with a flat "market" label. */
export function magnet(env: THREE.Texture) {
  const g = new THREE.Group();
  const a = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.32, 0.55), pbr(env, "#cfcac0", { m: 0.9, r: 0.22, cc: 1 })), b = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.32, 0.55), pbr(env, GOLD, { m: 0.8, r: 0.25, e: "#ffb43a", ei: 0.9, cc: 1 }));
  a.position.x = -0.43; b.position.x = 0.43; g.add(a, b);
  const h = halo("#ffcf70", 6, 0.55); h.position.y = 0.2; g.add(h);
  return g;
}

export function flatLabel(text: string, h: number, o: Parameters<typeof label>[2], x: number, y: number, z: number) {
  const m = label(text, h, o); m.rotation.x = -Math.PI / 2 + 0.35; m.position.set(x, y, z); return m;
}

export function fieldStage(ctx: { env: THREE.Texture }, g: THREE.Group, pool = 0.5) {
  g.add(backdrop(["#04030a", "#0d0a14", "#1f1608"], { x: 0.5, y: 0.8, hex: "#c89a3c", a: 0.28 }));
  lights(g, { rim: GOLD, fill: "#7a6cff", keyI: 1.6, amb: 0.25 });
  g.add(ground(ctx.env, -0.35, "#0a0810", GOLD));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.03, 8, 128), beam(GOLD, 0.5)); ring.rotation.x = Math.PI / 2; ring.position.y = -0.3; g.add(ring);
  void pool;
}
export { drift, GOLD };
