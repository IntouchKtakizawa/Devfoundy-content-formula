import * as THREE from "three";
import { clamp, wobble } from "./math";

export type CamKey = {
  t: number;
  p: [number, number, number];
  l: [number, number, number];
  fov?: number;
  roll?: number; // radians
  /** tangent scale at this key, 0 = come to rest here, 1 = natural */
  v?: number;
};

/** Non-uniform Catmull-Rom through keys (C1-continuous velocity), per-key tangent scaling. */
function sample(keys: CamKey[], t: number, pick: (k: CamKey) => number[]) {
  const n = keys.length;
  if (t <= keys[0].t) return pick(keys[0]).slice();
  if (t >= keys[n - 1].t) return pick(keys[n - 1]).slice();
  let i = 0;
  while (i < n - 2 && t > keys[i + 1].t) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)];
  const p0 = pick(k0), p1 = pick(k1), p2 = pick(k2), p3 = pick(k3);
  const h = k2.t - k1.t;
  const u = (t - k1.t) / h;
  const u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const s1 = k1.v ?? 1, s2 = k2.v ?? 1;
  return p1.map((_, d) => {
    const m1 = ((p2[d] - p0[d]) / (k2.t - k0.t || 1)) * s1;
    const m2 = ((p3[d] - p1[d]) / (k3.t - k1.t || 1)) * s2;
    return h00 * p1[d] + h10 * h * m1 + h01 * p2[d] + h11 * h * m2;
  });
}

export class CameraRig {
  constructor(private keys: CamKey[]) {}
  apply(cam: THREE.PerspectiveCamera, t: number) {
    const p = sample(this.keys, t, (k) => k.p);
    const l = sample(this.keys, t, (k) => k.l);
    const fov = sample(this.keys, t, (k) => [k.fov ?? 30])[0];
    const roll = sample(this.keys, t, (k) => [k.roll ?? 0])[0];
    // handheld-ish drift: tiny, slow, deterministic
    const hs = 0.035;
    cam.position.set(p[0] + wobble(t * 0.9, 1) * hs, p[1] + wobble(t * 0.8, 2) * hs, p[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(l[0] + wobble(t * 0.7, 3) * hs, l[1] + wobble(t * 0.6, 4) * hs, l[2]);
    cam.rotateZ(roll + wobble(t * 0.5, 5) * 0.0035);
    if (Math.abs(cam.fov - fov) > 1e-4) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
  }
}

/** distance along the view axis from camera to a world point (used for focus pulls) */
export function viewDepth(cam: THREE.PerspectiveCamera, p: THREE.Vector3) {
  const d = new THREE.Vector3().subVectors(p, cam.position);
  const f = new THREE.Vector3();
  cam.getWorldDirection(f);
  return clamp(d.dot(f), 0.1, 1000);
}
