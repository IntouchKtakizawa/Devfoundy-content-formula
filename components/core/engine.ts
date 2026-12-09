import type * as THREE from "three";
import { GradeParams, Pipeline } from "./pipeline";

/** What the engine needs from a scene. The original video's World (examples/original-devfoundy-promo/src/world.ts) implements it. */
export interface SceneWorld {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  /** Pose scene + camera for time t (seconds). Called once per motion-blur sub-sample. Must be a pure function of t. */
  update: (t: number) => void;
  /** Colour grade / fade / flash for time t. Called once per frame. */
  grade: (t: number) => GradeParams;
  load: () => Promise<void>;
  dispose: () => void;
}

export type EngineConfig = {
  width: number;
  height: number;
  fps: number;
  /** motion-blur sub-samples per frame (1 = no blur; the final render of the original used 8) */
  subsamples: number;
  /** shutter angle in degrees (original: 180) */
  shutterAngle?: number;
};

/** Owns the WebGL pipeline + world. renderFrame(frame) is synchronous and deterministic. */
export class Engine<W extends SceneWorld = SceneWorld> {
  private constructor(
    readonly pipeline: Pipeline,
    readonly world: W,
    private cfg: EngineConfig,
  ) {}

  static async create<W extends SceneWorld>(canvas: HTMLCanvasElement, cfg: EngineConfig, makeWorld: (renderer: THREE.WebGLRenderer) => W) {
    canvas.width = cfg.width;
    canvas.height = cfg.height;
    const pipeline = new Pipeline(canvas, cfg.width, cfg.height);
    const world = makeWorld(pipeline.renderer);
    await world.load();
    return new Engine<W>(pipeline, world, cfg);
  }

  renderFrame(frame: number) {
    const { fps, subsamples: K, shutterAngle = 180 } = this.cfg;
    const t0 = frame / fps;
    const shutter = (shutterAngle / 360) / fps; // 180 deg -> 0.5 / fps
    const times: number[] = [];
    for (let i = 0; i < K; i++) {
      const u = K === 1 ? 0 : i / (K - 1) - 0.5;
      times.push(t0 + u * shutter);
    }
    this.pipeline.render(this.world.scene, this.world.camera, this.world.update, times, frame, () => this.world.grade(t0));
  }

  dispose() {
    this.world.dispose();
    this.pipeline.dispose();
  }
}
