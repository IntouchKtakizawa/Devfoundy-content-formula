import * as THREE from "three";
import type { SceneWorld } from "../../../components/core/engine";
import type { GradeParams } from "../../../components/core/pipeline";
import { glowTexture } from "../../../components/core/common";
import { clamp } from "../../../components/core/math";
import { FPS, globalFade, TITLE, OUTRO } from "./config";
import { disposeKit, setKitEnv } from "./kit/materials";
import { ShotCam } from "./kit/shots";
import type { Ctx, SceneModule } from "./kit/types";
import { buildNeutralEnv } from "./kit/light";
import { LAB, SCENE_BUILDERS } from "./scenes";

/**
 * One world; every scene is a module owning a group + its own shot list. Only the active scene is visible, so hidden
 * scenes cost nothing. The ACTIVE scene/shot is chosen from the FRAME-CENTRE time (round(t*fps)/fps), never per
 * motion-blur sub-sample, so a cut can't blend two shots into a double exposure; poses inside the shot use the sub-sample time.
 */
export class FilmWorld implements SceneWorld {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.05, 600);
  private mods: SceneModule[] = [];
  private cams = new Map<SceneModule, ShotCam>();
  private ctx: Ctx;
  private focus = { focus: 8, aperture: 0, grade: undefined as Partial<GradeParams> | undefined };
  private lastMod: SceneModule | null = null;

  constructor(renderer: THREE.WebGLRenderer, W: number, H: number, quality: "preview" | "final", only?: string[]) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    this.camera.aspect = W / H;
    const env = buildNeutralEnv(renderer);
    setKitEnv(env);
    this.ctx = { renderer, glow: glowTexture(), env, W, H, quality };
    const builders = only ? [...SCENE_BUILDERS, LAB].filter((b) => only.includes(b.id)) : SCENE_BUILDERS;
    for (const b of builders) {
      const m = b.build(this.ctx);
      m.group.visible = false;
      this.scene.add(m.group);
      this.mods.push(m);
      this.cams.set(m, new ShotCam(m.shots));
    }
  }
  async load() { await Promise.all(this.mods.map((m) => m.load?.())); }

  private modAt(tc: number) {
    let best: SceneModule | null = null;
    for (const m of this.mods) if (tc >= m.a && tc < m.b) best = m;
    return best;
  }
  update = (t: number) => {
    const tc = Math.round(t * FPS) / FPS;
    const m = this.modAt(tc);
    for (const x of this.mods) x.group.visible = x === m;
    this.lastMod = m;
    if (!m) { this.scene.background = new THREE.Color(0x050507); this.scene.fog = null; return; }
    this.scene.background = new THREE.Color(m.background ?? 0x08080b);
    this.scene.fog = m.fog ? new THREE.Fog(m.fog.color, m.fog.near, m.fog.far) : null;
    const tt = clamp(t, m.a, m.b - 1e-3);
    m.update(tt);
    const r = this.cams.get(m)!.apply(this.camera, tt, tc);
    this.focus = { focus: r.focus, aperture: r.aperture, grade: r.shot.grade };
  };
  grade = (t: number): GradeParams => {
    const g: GradeParams = { fade: globalFade(t), flash: 0, exposure: 1, aberr: 0.003, vignette: 0.28, grain: 0.01, focus: this.focus.focus, aperture: this.focus.aperture, bloom: 0.28 };
    const tc = Math.round(t * FPS) / FPS;
    const m = this.lastMod;
    if (!m) { g.fade = 0; return g; }
    m.grade?.(t, g);
    if (this.focus.grade) Object.assign(g, this.focus.grade);
    // scene 1 fades out into the title card; the title card + outro sit on black (overlay draws them)
    if (tc >= TITLE.a - 0.5 && tc < TITLE.a) g.fade *= clamp((TITLE.a - tc) / 0.5);
    if (tc >= OUTRO.a - 0.01) g.fade = 0;
    return g;
  };
  dispose() { for (const m of this.mods) m.dispose(); disposeKit(); }
}
