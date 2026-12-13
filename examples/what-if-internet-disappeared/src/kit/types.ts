import type * as THREE from "three";
import type { CamKey } from "../../../../components/core/camera";
import type { GradeParams } from "../../../../components/core/pipeline";

/** Shared context handed to every scene builder. */
export type Ctx = {
  renderer: THREE.WebGLRenderer;
  glow: THREE.Texture;
  /** neutral studio environment for subtle reflections (NOT the brand orange/indigo one) */
  env: THREE.Texture;
  W: number;
  H: number;
  /** quality: 'preview' (smaller shadow maps) | 'final' */
  quality: "preview" | "final";
};

/** One camera shot. Times are GLOBAL film seconds. Hard cut at `a`. Keys are Catmull-Rom'd inside the shot only. */
export type Shot = {
  name: string;
  a: number;
  b: number;
  keys: CamKey[];
  /** world point (or fixed distance) the lens focuses on; aperture 0 = everything sharp. Pulls are keyed with focusB. */
  focus?: [number, number, number] | number;
  focusB?: [number, number, number] | number;
  aperture?: number;
  /** optional per-shot grade tweak (exposure, bloom...) applied on top of the scene grade */
  grade?: Partial<GradeParams>;
};

export type SceneModule = {
  id: string;
  /** visible window, global seconds. Scenes tile the film with no gaps (the world picks by frame-centre time) */
  a: number;
  b: number;
  group: THREE.Group;
  shots: Shot[];
  /** pose everything for time t (global seconds, already clamped into [a,b]). Must be a pure function of t. */
  update: (t: number) => void;
  /** scene-level grade (fog colour is in `background`) */
  grade?: (t: number, g: GradeParams) => void;
  /** scene.background colour (hex) — sky/room tone behind geometry. default near-black */
  background?: number;
  fog?: { color: number; near: number; far: number };
  load?: () => Promise<void>;
  dispose: () => void;
};

export type Vec3 = [number, number, number];
