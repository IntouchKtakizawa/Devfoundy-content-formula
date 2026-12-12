import * as THREE from "three";
import type { SceneWorld } from "../../../components/core/engine";
import type { GradeParams } from "../../../components/core/pipeline";
import { buildEnvironment, glowTexture } from "../../../components/core/common";
import { setGlowTexture } from "../../../components/scene/panels";
import { globalFade, IMPACTS } from "./config";
import type { Chapter, Ctx } from "./chapters/shared";
import { buildC1 } from "./chapters/c1";
import { buildC2 } from "./chapters/c2";
import { buildC3 } from "./chapters/c3";
import { buildC4 } from "./chapters/c4";
import { buildC5 } from "./chapters/c5";
import { buildC6 } from "./chapters/c6";

/** Radial flash strength per impact (kept <= ~1.8: bigger values wash the frame to grey, see docs/LESSONS_LEARNED.md). */
const FLASH: Record<number, number> = { 25: 0.55, 50: 1.2, 80: 1.0, 100: 1.5, 110: 1.2, 122.5: 0.9, 140: 0.6, 152.5: 1.7 };

/**
 * One world, six chapter modules. Each chapter owns a group that is visible only inside its own window, so a
 * hidden chapter costs nothing and cannot write depth (the opacity-0 hole bug in LESSONS_LEARNED). Chapters
 * hand over on bar lines, on in-world events (collapse, shockwave, assembly), not on cross-fades.
 */
export class ManifestoWorld implements SceneWorld {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private chapters: Chapter[] = [];
  private ctx: Ctx;

  constructor(renderer: THREE.WebGLRenderer, W: number, H: number) {
    this.camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 1500);
    const glow = glowTexture();
    setGlowTexture(glow);
    this.ctx = { env: buildEnvironment(renderer), glow, Q: H / 1080, W, H, scene: this.scene, camera: this.camera };
    this.scene.background = null;
    this.chapters = [buildC1, buildC2, buildC3, buildC4, buildC5, buildC6].map((b) => b(this.ctx));
    for (const c of this.chapters) {
      c.group.visible = false;
      this.scene.add(c.group);
    }
  }

  async load() {
    await Promise.all(this.chapters.map((c) => c.load?.()));
  }

  private active(t: number) {
    return this.chapters.find((c) => t >= c.a && t < c.b) ?? this.chapters[this.chapters.length - 1];
  }

  update = (t: number) => {
    const on = this.active(t);
    for (const c of this.chapters) c.group.visible = c === on;
    this.scene.fog = null;
    on.update(t);
  };

  grade = (t: number): GradeParams => {
    const g: GradeParams = { fade: globalFade(t), flash: 0, exposure: 1, aberr: 0.008, vignette: 0.4, grain: 0.014, focus: 10, aperture: 0, bloom: 0.45 };
    this.active(t).grade?.(t, g);
    for (const ti of IMPACTS) {
      const amp = FLASH[ti] ?? 1;
      const d = t - ti;
      if (d > -0.04 && d < 1.2) g.flash += amp * (d < 0 ? 1 + d / 0.04 : Math.exp(-d * 6.5));
    }
    return g;
  };

  dispose() {
    for (const c of this.chapters) c.dispose();
  }
}
