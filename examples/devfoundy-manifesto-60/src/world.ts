import * as THREE from "three";
import type { SceneWorld } from "../../../components/core/engine";
import type { GradeParams } from "../../../components/core/pipeline";
import { buildEnvironment, glowTexture } from "../../../components/core/common";
import { setGlowTexture } from "../../../components/scene/panels";
import { globalFade, PUNCHES, worldTime } from "./config";
import type { Chapter, Ctx } from "./chapters/shared";
import { buildC1 } from "./chapters/c1";
import { buildC2 } from "./chapters/c2";
import { buildC3 } from "./chapters/c3";
import { buildC4 } from "./chapters/c4";
import { buildC5 } from "./chapters/c5";
import { buildC6 } from "./chapters/c6";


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

  /** camera kick from the nearest punches: a brief fov push-in + roll shake, deterministic */
  private kick(t: number) {
    let k = 0, s = 0;
    for (const [pt, amp] of PUNCHES) {
      const d = t - pt;
      if (d >= -0.01 && d < 0.7) { k += amp * Math.exp(-d * 8); s += amp * Math.exp(-d * 11) * Math.sin(d * 70); }
    }
    if (k > 0.002) {
      const cam = this.camera;
      cam.fov = cam.fov * (1 + 0.075 * Math.min(k, 1.6));
      cam.updateProjectionMatrix();
      cam.rotateZ(0.012 * s);
      cam.rotateX(0.006 * s);
    }
  }

  update = (t: number) => {
    const w = worldTime(t);
    if (w < 0) {
      for (const c of this.chapters) c.group.visible = false;
      return;
    }
    const on = this.active(w);
    for (const c of this.chapters) c.group.visible = c === on;
    this.scene.fog = null;
    on.update(w);
    this.kick(t);
  };

  grade = (t: number): GradeParams => {
    const w = worldTime(t);
    const g: GradeParams = { fade: globalFade(t), flash: 0, exposure: 1, aberr: 0.008, vignette: 0.4, grain: 0.014, focus: 10, aperture: 0, bloom: 0.45 };
    if (w < 0) {
      g.fade = 0;
      return g;
    }
    this.active(w).grade?.(w, g);
    for (const [ti, a] of PUNCHES) {
      const d = t - ti;
      if (d > -0.03 && d < 1.0) g.flash += 0.95 * Math.min(a, 1.8) * (d < 0 ? 1 + d / 0.03 : Math.exp(-d * 7.5));
      if (d >= 0 && d < 0.5) g.aberr += 0.012 * a * Math.exp(-d * 9);
    }
    g.flash = Math.min(g.flash, 2.2);
    return g;
  };

  dispose() {
    for (const c of this.chapters) c.dispose();
  }
}
