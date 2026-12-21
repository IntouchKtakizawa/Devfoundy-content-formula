import * as THREE from "three";
import type { SceneWorld } from "../../components/core/engine";
import type { GradeParams } from "../../components/core/pipeline";
import { CameraRig } from "../../components/core/camera";
import { buildEnvironment } from "../../components/core/common";
import { clamp } from "../../components/core/math";
import { ensureFonts } from "../../components/scene/panels";
import { FORMATS, FilmDef, FormatInfo, ShotDef, ShotInstance, Timeline } from "./types";

/** Generic multi-shot world: one active shot at a time, per-shot camera rig, transitions through the grade pass. */
export class FilmWorld implements SceneWorld {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly fmt: FormatInfo;
  readonly T: Timeline;
  private defs: ShotDef[];
  private inst: (ShotInstance | null)[] = [];
  private rigs: (CameraRig | null)[] = [];
  private env!: THREE.Texture;
  private active = -1;

  constructor(private renderer: THREE.WebGLRenderer, private film: FilmDef) {
    const f = FORMATS[film.format];
    this.fmt = { id: film.format, w: f.w, h: f.h, fps: f.fps, aspect: f.w / f.h, portrait: f.h > f.w };
    this.T = new Timeline(film.timing);
    this.camera = new THREE.PerspectiveCamera(30, this.fmt.aspect, 0.1, 600);
    this.defs = film.shots(this.T);
    this.scene.background = new THREE.Color("#0d0c11");
  }

  async load() {
    await ensureFonts();
    this.env = buildEnvironment(this.renderer);
    this.scene.environment = this.env;
    // Build every shot once. Authors: keep shots light (geometry/material count) - they are all resident.
    this.defs.forEach((d, i) => {
      const inst = d.build({ renderer: this.renderer, env: this.env, fmt: this.fmt, T: this.T, accent: this.film.accent });
      inst.group.visible = false;
      this.scene.add(inst.group);
      this.inst[i] = inst;
      this.rigs[i] = new CameraRig(inst.cam);
    });
  }

  private indexAt(t: number) {
    let k = 0;
    for (let i = 0; i < this.defs.length; i++) if (t >= this.defs[i].start - 1e-6) k = i;
    return k;
  }

  update = (t: number) => {
    const k = this.indexAt(t);
    if (k !== this.active) {
      if (this.active >= 0 && this.inst[this.active]) this.inst[this.active]!.group.visible = false;
      this.active = k;
    }
    const inst = this.inst[k]!;
    inst.group.visible = true;
    const local = t - this.defs[k].start;
    this.rigs[k]!.apply(this.camera, Math.max(0, local));
    inst.update?.(Math.max(0, local), t);
  }

  grade = (t: number): GradeParams => {
    const g = this.film.grade ?? {};
    const out: GradeParams = {
      fade: 1, flash: 0, exposure: g.exposure ?? 1, aberr: 0.008, vignette: g.vignette ?? 0.4,
      grain: g.grain ?? 0.014, focus: 0, aperture: 0, bloom: g.bloom ?? 0.45,
    };
    // intro fade-in and outro fade-out
    // NOTE: pipeline `fade` is a brightness multiplier (1 = visible, 0 = black)
    let vis = Math.min(clamp(t / 0.35), 1 - clamp((t - (this.T.total - 0.6)) / 0.6));
    for (let i = 1; i < this.defs.length; i++) {
      const d = this.defs[i];
      const b = d.start;
      const kind = d.trans ?? "cut";
      if (kind === "cut") continue;
      const w = kind === "dip" ? 0.28 : kind === "pulse" ? 0.3 : 0.2;
      const u = 1 - Math.abs(t - b) / w;
      if (u <= 0) continue;
      const k = u * u * (3 - 2 * u);
      if (kind === "flash") { out.flash = Math.max(out.flash, 0.85 * k); out.aberr += 0.02 * k; }
      if (kind === "dip") vis = Math.min(vis, 1 - k);
      if (kind === "whip") { out.aberr += 0.07 * k; out.flash = Math.max(out.flash, 0.25 * k); out.exposure += 0.25 * k; }
      if (kind === "pulse") { out.bloom += 0.5 * k; out.aberr += 0.03 * k; out.exposure += 0.18 * k; }
    }
    out.fade = vis;
    return out;
  }

  dispose() {
    this.inst.forEach((i) => i?.dispose?.());
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
    });
  }
}
