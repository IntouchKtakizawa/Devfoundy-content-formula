import type { Ctx, SceneModule } from "../kit/types";
import { buildLab } from "./lab";
import { buildS1 } from "./s1";
import { buildS2 } from "./s2";
import { buildS3 } from "./s3";
import { buildS4 } from "./s4";
import { buildS5 } from "./s5";
import { buildS6 } from "./s6";
import { buildS7 } from "./s7";
import { buildS8 } from "./s8";
import { buildS9 } from "./s9";

export type SceneBuilder = { id: string; build: (ctx: Ctx) => SceneModule };
/** Scene registry in film order. Each sN.ts exports buildSN(ctx). `lab` is the rig test scene (only built when asked via `only`). */
export const SCENE_BUILDERS: SceneBuilder[] = [
  { id: "s1", build: buildS1 },
  { id: "s2", build: buildS2 },
  { id: "s3", build: buildS3 },
  { id: "s4", build: buildS4 },
  { id: "s5", build: buildS5 },
  { id: "s6", build: buildS6 },
  { id: "s7", build: buildS7 },
  { id: "s8", build: buildS8 },
  { id: "s9", build: buildS9 },
];
export const LAB: SceneBuilder = { id: "lab", build: buildLab };
