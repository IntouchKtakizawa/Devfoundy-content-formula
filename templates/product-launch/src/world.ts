import * as THREE from "three";
import { C, SCHOOL } from "../../../components/brand/tokens";
import { CameraRig, CamKey } from "../../../components/core/camera";
import { buildEnvironment, glowTexture, makeDust } from "../../../components/core/common";
import type { SceneWorld } from "../../../components/core/engine";
import type { GradeParams } from "../../../components/core/pipeline";
import { clamp, easeOutExpo, hashString, inv, smooth } from "../../../components/core/math";
import { buildMarkStage, MarkStage } from "../../../components/scene/markStage";
import { ensureFonts, setGlowTexture, UIPanel } from "../../../components/scene/panels";
import { drawComponents, drawEditor, drawGraphPanel, drawTerminal, drawTokens, rr, txt } from "../../../components/scene/ui";
import { launch } from "../launch.config";
import { buildCamKeys, MARK2_Z, PANEL_DZ, T } from "./timeline";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

type Placed = { panel: UIPanel; base: THREE.Vector3; yaw: number; dir: number; phase: number; appear: number };

/** Generic launch-film world: mark reveal -> flight past floating panels -> mark finale. Built only from shared components. */
export class LaunchWorld implements SceneWorld {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, launch.width / launch.height, 0.1, 600);
  private keys = buildCamKeys();
  private rig = new CameraRig(this.keys);
  private env: THREE.Texture;
  private glowTex: THREE.Texture;
  private mark1!: MarkStage;
  private mark2!: MarkStage;
  private dustMats: THREE.ShaderMaterial[] = [];
  private placed: Placed[] = [];
  private paintedFrame = -1;
  private bg = new THREE.Color(C.night);

  constructor(renderer: THREE.WebGLRenderer) {
    this.scene.background = this.bg;
    this.scene.fog = new THREE.FogExp2(this.bg.clone(), 0.016);
    this.env = buildEnvironment(renderer);
    this.glowTex = glowTexture();
    setGlowTexture(this.glowTex);
    this.scene.environment = this.env;
    this.scene.environmentIntensity = 0.35;
    this.scene.add(new THREE.HemisphereLight(0x8e92ff, 0x201820, 0.35));
  }

  private camZAt(t: number) {
    const k = this.keys;
    for (let i = 0; i < k.length - 1; i++) if (t >= k[i].t && t <= k[i + 1].t) return k[i].p[2] + (k[i + 1].p[2] - k[i].p[2]) * ((t - k[i].t) / (k[i + 1].t - k[i].t));
    return k[k.length - 1].p[2];
  }
  private arrivalOf(z: number) {
    for (let t = T.hookEnd - 0.1; t < T.end; t += 0.02) if (this.camZAt(t) <= z + 9) return t;
    return T.end;
  }

  async load() {
    await ensureFonts();
    this.mark1 = buildMarkStage({ env: this.env, glow: this.glowTex, z: 0, floorLen: 400, seed: 11 });
    this.mark2 = buildMarkStage({ env: this.env, glow: this.glowTex, z: MARK2_Z, floorLen: 90, seed: 77 });
    this.scene.add(this.mark1.group, this.mark2.group);
    this.dustMats.push(...this.mark1.dustMats, ...this.mark2.dustMats);
    this.scene.add(makeDustTracked(this.dustMats, [-14, 14, -3, 6, MARK2_Z + 60, -2], 1500, 31));

    launch.panels.forEach((spec, i) => {
      const side = i % 2 === 0 ? 1 : -1;
      const base = V(side * (5.2 + (i % 3) * 0.5), (i % 2 ? -0.6 : 0.9) + (i % 3) * 0.3, -11 - i * PANEL_DZ);
      const hl = i % 2 ? "#8e92ff" : C.orange;
      const typed = (dur: number) => (t: number, a: number) => clamp((t - a - 0.3) / dur);
      const px: [number, number] = [1600, 1000];
      const common = { w: 5.4, px, animated: true, glow: hl, env: this.env };
      const idx = i;
      const appear = Math.max(T.hookEnd - 0.35, this.arrivalOf(base.z) - 2.1);
      let panel: UIPanel;
      if (spec.kind === "editor") panel = new UIPanel({ ...common, draw: (g, t) => drawEditor(g, 1600, 1000, spec.code, spec.file, typed(2.4)(t, this.placed[idx].appear)) });
      else if (spec.kind === "tokens") panel = new UIPanel({ ...common, draw: (g, t) => drawTokens(g, 1600, 1000, clamp((t - this.placed[idx].appear - 0.3) / 1.8)) });
      else if (spec.kind === "terminal") panel = new UIPanel({ ...common, draw: (g, t) => drawTerminal(g, 1600, 1000, clamp((t - this.placed[idx].appear - 0.3) / 2.4)) });
      else if (spec.kind === "components") panel = new UIPanel({ ...common, draw: (g, t) => drawComponents(g, 1600, 1000, clamp((t - this.placed[idx].appear - 0.2) / 1.7)) });
      else panel = new UIPanel({ ...common, draw: (g, t) => drawGraphPanel(g, 1600, 1000, t) });
      this.placed.push({ panel, base, yaw: -side * 0.36, dir: side, phase: (hashString(base.toArray().join(",")) % 1000) / 160, appear });
      this.scene.add(panel.group);
    });

    // little UI chips for scale + depth (same recipe as the original)
    const chips: [string, string, [number, number, number], number][] = [
      ["</>", C.orange, [3.0, 2.4, -14], 0.2],
      ["{ }", "#c0bbff", [-3.0, -1.6, -20], -0.2],
      ["AI", SCHOOL.ai, [-3.0, 2.2, -27], -0.25],
      ["=>", SCHOOL.programming, [2.6, -2.0, -34], 0.3],
    ];
    chips.forEach(([label, hex, p, yaw]) => {
      const chip = new UIPanel({
        w: 1.5,
        px: [400, 200],
        radius: 40,
        basic: true,
        draw: (g) => {
          g.fillStyle = hex;
          rr(g, 0, 0, 400, 200, 40);
          g.fill();
          txt(g, label, 200, 128, `700 84px ${'ui-monospace, Menlo, monospace'}`, C.ink, "center", -2);
        },
      });
      const base = V(...p);
      this.placed.push({ panel: chip, base, yaw, dir: p[0] >= 0 ? 1 : -1, phase: (hashString(p.join(",")) % 1000) / 160, appear: Math.max(T.hookEnd - 0.35, this.arrivalOf(p[2]) - 1.6) });
      this.scene.add(chip.group);
    });
  }

  update = (t: number) => {
    this.rig.apply(this.camera, t);
    const f = T.featEnd; // finale start
    this.mark1.set(t, {
      visible: t < 4.8,
      assemble: inv(0.25, 2.3, t),
      open: inv(3.45, 4.1, t),
      shimmer: smooth(inv(1.8, 2.6, t)),
      sweep: inv(1.7, 3.3, t),
      halo: (0.22 * smooth(inv(0.9, 2.3, t)) + 0.05 * Math.sin(t * 2)) * (1 - smooth(inv(3.5, 4.0, t))),
      haloScale: 11 + 3 * smooth(inv(0, 3.6, t)),
      shafts: smooth(inv(0, 1.2, t)) * (1 - smooth(inv(3.2, 3.9, t))),
      floor: 1,
    });
    this.mark2.set(t, {
      visible: t > f - 1.5,
      assemble: inv(f + 0.4, f + 1.4, t),
      open: 0,
      shimmer: smooth(inv(f + 1.9, f + 3.1, t)),
      sweep: inv(f + 1.7, f + 3.7, t),
      halo: 0.12 * smooth(inv(f + 0.6, f + 1.4, t)) + 0.5 * Math.exp(-Math.pow((t - (f + 1.4)) * 3, 2)) + 0.1 * smooth(inv(f + 2.0, f + 3.0, t)),
      haloScale: 13 + 3 * smooth(inv(f - 0.1, f + 1.4, t)),
      shafts: smooth(inv(f + 1.3, f + 2.5, t)),
      floor: 1,
    });
    for (const p of this.placed) {
      const k = easeOutExpo(inv(p.appear, p.appear + 1.2, t));
      const out = 1 - k;
      const fadeOut = 1 - smooth(inv(T.featEnd - 1.2, T.featEnd - 0.2, t));
      p.panel.group.position.set(p.base.x + p.dir * out * 4.2, p.base.y + Math.sin(t * 0.8 + p.phase) * 0.12 - out * 1.5, p.base.z - out * 14);
      p.panel.group.rotation.set(Math.sin(t * 0.6 + p.phase) * 0.015, p.yaw + p.dir * out * 0.9 + Math.sin(t * 0.45 + p.phase) * 0.02, Math.sin(t * 0.35 + p.phase) * 0.012);
      // paint only while visible, once per frame (sub-samples share the frame)
      const fk = Math.round(t * launch.fps);
      if (t >= p.appear - 0.2 && t <= T.featEnd) {
        if (fk !== this.paintedFrame || !p.panel.group.visible) p.panel.paint(t);
      }
      p.panel.setOpacity(smooth(inv(p.appear, p.appear + 0.55, t)) * fadeOut);
    }
    this.paintedFrame = Math.round(t * launch.fps);
    for (const m of this.dustMats) m.uniforms.uTime.value = t;
  };

  grade = (t: number): GradeParams => {
    const pulse = (c: number, w: number) => Math.exp(-Math.pow((t - c) / w, 2));
    const fin = T.featEnd + 1.4; // flash lands the moment the mark assembles
    return {
      fade: smooth(inv(0, 0.5, t)) * (1 - smooth(inv(T.end - 0.4, T.end, t))),
      flash: 1.6 * pulse(4.0, 0.06) + 1.8 * pulse(fin, 0.07),
      exposure: 1,
      aberr: 0.008 + 0.05 * (pulse(4.0, 0.18) + pulse(fin, 0.25)),
      vignette: 0.4,
      grain: 0.014,
      focus: 10,
      aperture: 0,
      bloom: 0.45,
    };
  };

  dispose() {
    this.scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose?.());
  }
}

function makeDustTracked(reg: THREE.ShaderMaterial[], box: [number, number, number, number, number, number], count: number, seed: number) {
  const d = makeDust({ count, box, size: 6, seed, color: "#ffd9c4", drift: 0.6 });
  reg.push(d.material as THREE.ShaderMaterial);
  return d;
}
