import { launch } from "../launch.config";
import type { CamKey } from "../../../components/core/camera";
import { lerp } from "../../../components/core/math";

const HOOK_END = 4;
export const T = {
  hookEnd: HOOK_END,
  featEnd: HOOK_END + launch.featureSeconds,
  end: HOOK_END + launch.featureSeconds + 5,
};
export const DURATION = Math.round(T.end * launch.fps);

const N = launch.panels.length;
const Z0 = -10; // camera z at start of the feature section
export const PANEL_DZ = 7; // depth between consecutive panels; panel i sits at z = -11 - PANEL_DZ * i
/** Camera travel in the feature section. It stops 13 units short of the last panel so something is always ahead of the lens. */
export const Z_SPAN = Math.max(8, PANEL_DZ * (N - 1) - 12);
export const MARK2_Z = Z0 - Z_SPAN - 38; // finale mark sits 38 units beyond the camera's feature-end position

/** Hook keys are the original film's first five keys (verified shot); features and finale are generated. */
export function buildCamKeys(): CamKey[] {
  const keys: CamKey[] = [
    { t: 0.0, p: [6.2, 1.3, 23], l: [0, -0.4, 0], fov: 30, roll: 0.03 },
    { t: 1.6, p: [3.2, 0.9, 18.5], l: [0, -0.4, 0], fov: 30, roll: 0.012 },
    { t: 3.0, p: [0.8, 0.5, 14.2], l: [0, -0.3, 0], fov: 30, roll: 0 },
    { t: 3.6, p: [0.0, 0.35, 7.2], l: [0, 0.2, -2], fov: 33, roll: 0 },
    { t: 4.0, p: [0, 0.3, -0.8], l: [0, 0.3, -10], fov: 40, roll: 0 },
  ];
  const m = Math.max(2, N); // weave keys across the feature section
  for (let j = 0; j <= m; j++) {
    const u = j / m;
    const z = Z0 - u * Z_SPAN;
    const s = j % 2 === 0 ? -1 : 1;
    keys.push({ t: lerp(HOOK_END + 1, T.featEnd, u), p: [s * 1.6, 0.2 + 0.7 * (j % 2), z], l: [s * 0.6, 0.1, z - 12], fov: 34, roll: -s * 0.025 });
  }
  const zc = Z0 - Z_SPAN;
  keys.push({ t: T.featEnd + 0.01, p: [0.2, 0.7, MARK2_Z + 38], l: [0, 0, MARK2_Z + 16], fov: 34, roll: 0 });
  keys.push({ t: T.featEnd + 2.0, p: [0, 0.9, MARK2_Z + 28], l: [0, -0.2, MARK2_Z], fov: 31, roll: 0 });
  keys.push({ t: T.end, p: [0, 0.95, MARK2_Z + 19.5], l: [0, -0.4, MARK2_Z], fov: 30, roll: 0, v: 0 });
  void zc;
  return keys;
}
