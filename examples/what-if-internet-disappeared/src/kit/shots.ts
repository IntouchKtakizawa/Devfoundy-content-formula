import * as THREE from "three";
import { CameraRig } from "../../../../components/core/camera";
import { viewDepth } from "../../../../components/core/camera";
import { lerp, smooth, clamp } from "../../../../components/core/math";
import type { Shot } from "./types";

/**
 * Shot sequencer. Hard cuts only happen BETWEEN shots; inside a shot the keys are spline-interpolated.
 * `pick(tc)` is called with the frame-centre time so a motion-blur sub-sample can never straddle a cut.
 */
export class ShotCam {
  private rigs = new Map<Shot, CameraRig>();
  constructor(readonly shots: Shot[]) {
    for (const s of shots) {
      if (!(s.b > s.a)) throw new Error(`shot ${s.name}: b must be > a`);
      this.rigs.set(s, new CameraRig(s.keys));
    }
  }
  pick(tc: number): Shot {
    let best = this.shots[0];
    for (const s of this.shots) if (tc >= s.a) best = s;
    return best;
  }
  /** pose `cam` for sub-sample time t, using the shot picked at frame-centre tc. Returns {focus distance, aperture} */
  apply(cam: THREE.PerspectiveCamera, t: number, tc: number) {
    const shot = this.pick(tc);
    const tt = clamp(t, shot.a, shot.b - 1e-3);
    this.rigs.get(shot)!.apply(cam, tt);
    const u = smooth(clamp((tt - shot.a) / (shot.b - shot.a)));
    const depthOf = (f: Shot["focus"]) => (f === undefined ? 8 : typeof f === "number" ? f : viewDepth(cam, new THREE.Vector3(f[0], f[1], f[2])));
    const f0 = depthOf(shot.focus), f1 = shot.focusB === undefined ? f0 : depthOf(shot.focusB);
    return { focus: lerp(f0, f1, u), aperture: shot.aperture ?? 0, shot };
  }
}
/** convenience: static or slowly moving shot from two keys */
export const shot = (name: string, a: number, b: number, from: { p: [number, number, number]; l: [number, number, number]; fov?: number }, to?: { p: [number, number, number]; l: [number, number, number]; fov?: number }, extra: Partial<Shot> = {}): Shot => ({
  name, a, b,
  keys: to
    ? [{ t: a, p: from.p, l: from.l, fov: from.fov ?? 32, v: 0.6 }, { t: b, p: to.p, l: to.l, fov: to.fov ?? from.fov ?? 32, v: 0.6 }]
    : [{ t: a, p: from.p, l: from.l, fov: from.fov ?? 32, v: 0 }, { t: b, p: from.p, l: from.l, fov: from.fov ?? 32, v: 0 }],
  ...extra,
});
