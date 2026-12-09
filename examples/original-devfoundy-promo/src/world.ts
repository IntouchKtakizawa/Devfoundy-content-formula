import * as THREE from "three";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { C, FONT_MONO, FONT_SANS, SCHOOL, SchoolId } from "../../../components/brand/tokens";
import { FPS, HEIGHT, T, WIDTH } from "./config";
import { CameraRig, CamKey, viewDepth } from "../../../components/core/camera";
import { buildEnvironment, glowTexture, RoundedBoxGeometry } from "../../../components/core/common";
import { buildMarkStage, FLOOR_Y, LOGO_Y, MarkStage } from "../../../components/scene/markStage";
import { makeNet, Net } from "../../../components/core/network";
import { makeCardMesh, setGlowTexture, UIPanel } from "../../../components/scene/panels";
import { Assets, loadAssets } from "./assets";
import type { SceneWorld } from "../../../components/core/engine";
import type { GradeParams } from "../../../components/core/pipeline";
import {
  CARD_H,
  CARD_W,
  drawAcademy,
  drawBrowser,
  drawComponents,
  drawCourseCard,
  drawEditor,
  drawGraphPanel,
  drawPhone,
  drawTerminal,
  drawTokens,
  rr,
  txt,
} from "../../../components/scene/ui";
import { clamp, easeInOutCubic, easeInOutQuart, easeOutCubic, easeOutExpo, hashString, inv, lerp, mulberry32, smooth, wobble } from "../../../components/core/math";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const CAM_KEYS: CamKey[] = [
  // ── S1 · the mark
  { t: 0.0, p: [6.2, 1.3, 23], l: [0, -0.4, 0], fov: 30, roll: 0.03 },
  { t: 1.6, p: [3.2, 0.9, 18.5], l: [0, -0.4, 0], fov: 30, roll: 0.012 },
  { t: 3.0, p: [0.8, 0.5, 14.2], l: [0, -0.3, 0], fov: 30, roll: 0 },
  { t: 3.6, p: [0.0, 0.35, 7.2], l: [0, 0.2, -2], fov: 33, roll: 0 },
  { t: 4.0, p: [0, 0.3, -0.8], l: [0, 0.3, -10], fov: 40, roll: 0 },
  // ── S2 · floating software
  { t: 5.0, p: [-1.4, 0.2, -10], l: [-0.6, 0, -22], fov: 34, roll: -0.025 },
  { t: 6.5, p: [1.8, 0.9, -21], l: [1.0, 0.3, -33], fov: 34, roll: 0.03 },
  { t: 8.0, p: [-1.5, -0.2, -33], l: [-0.6, 0.0, -45], fov: 34, roll: -0.02 },
  { t: 9.4, p: [0.4, 0.15, -44], l: [0, 0, -58], fov: 32, roll: 0 },
  // ── S3 · the Academy
  { t: 10.0, p: [0, 0.1, -50.5], l: [0, 0, -66], fov: 30, roll: 0 },
  { t: 11.2, p: [-0.5, 0.2, -54.5], l: [0.3, 0, -66], fov: 30, roll: 0.01 },
  { t: 11.9, p: [0, 0, -61], l: [0, 0, -72], fov: 34, roll: 0 },
  { t: 12.5, p: [0, 0, -70], l: [0.5, 0.1, -86], fov: 42, roll: 0 },
  { t: 13.5, p: [0.3, 0.1, -80], l: [-2, 0.4, -92], fov: 38, roll: -0.02 },
  { t: 14.7, p: [1.4, 0.5, -91], l: [-3, 0.0, -98], fov: 36, roll: 0.03 },
  { t: 15.8, p: [2.2, 0.7, -105], l: [0, 0, -90], fov: 36, roll: -0.02 },
  { t: 17.0, p: [4, 1.2, -113], l: [0, 0, -90], fov: 36, roll: 0.02 },
  { t: 17.65, p: [2.5, 0.6, -117], l: [0, 0, -100], fov: 36, roll: 0 },
  // ── S4 · the vision
  { t: 18.0, p: [0, 0, -121], l: [0, 0, -135], fov: 34, roll: 0 },
  { t: 20.0, p: [0.8, 0.6, -135], l: [0.4, 0.2, -150], fov: 34, roll: 0.03 },
  { t: 22.0, p: [-0.8, -0.2, -152], l: [-0.3, 0, -168], fov: 34, roll: -0.03 },
  { t: 24.0, p: [0.4, 0.4, -170], l: [0.1, 0.2, -188], fov: 34, roll: 0.01 },
  // ── S5 · finale
  { t: 25.0, p: [0.2, 0.7, -178], l: [0, 0.0, -200], fov: 34, roll: 0 },
  { t: 27.0, p: [0, 0.9, -188], l: [0, -0.2, -216], fov: 31, roll: 0 },
  { t: 30.0, p: [0, 0.95, -196.5], l: [0, -0.4, -216], fov: 30, roll: 0, v: 0 },
];

const MARK1 = 0;
const MARK2 = -216;

function camZAt(t: number) {
  for (let i = 0; i < CAM_KEYS.length - 1; i++) {
    const a = CAM_KEYS[i], b = CAM_KEYS[i + 1];
    if (t >= a.t && t <= b.t) return lerp(a.p[2], b.p[2], (t - a.t) / (b.t - a.t));
  }
  return CAM_KEYS[CAM_KEYS.length - 1].p[2];
}
function arrivalOf(z: number) {
  // earliest t at which the camera reaches z
  for (let t = 3.9; t < 30; t += 0.02) if (camZAt(t) <= z + 9) return t;
  return 30;
}

type Panel3 = {
  panel: UIPanel;
  base: THREE.Vector3;
  yaw: number;
  pitch: number;
  appear: number;
  dir: number;
  phase: number;
  prog: (t: number) => number;
  life?: [number, number];
};

export class World implements SceneWorld {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 600);
  private rig = new CameraRig(CAM_KEYS);
  private env: THREE.Texture;
  private glowTex: THREE.Texture;
  private updaters: ((t: number) => void)[] = [];
  private dustMats: THREE.ShaderMaterial[] = [];
  private lineMats: LineMaterial[] = [];
  private assets!: Assets;
  private mark1!: MarkStage;
  private mark2!: MarkStage;
  private panels: Panel3[] = [];
  private paintedFrame = -1;
  private tmpV = new THREE.Vector3();
  private fwd = new THREE.Vector3();
  private focusTarget = new THREE.Vector3(0, LOGO_Y, 0);
  private bg = new THREE.Color(C.night);

  constructor(private renderer: THREE.WebGLRenderer) {
    this.scene.background = this.bg;
    this.scene.fog = new THREE.FogExp2(this.bg.clone(), 0.016);
    this.env = buildEnvironment(renderer);
    this.glowTex = glowTexture();
    setGlowTexture(this.glowTex);
    this.scene.environment = this.env;
    this.scene.environmentIntensity = 0.35;
    const hemi = new THREE.HemisphereLight(0x8e92ff, 0x201820, 0.35);
    this.scene.add(hemi);
  }

  async load() {
    this.assets = await loadAssets();
    this.mark1 = buildMarkStage({ env: this.env, glow: this.glowTex, z: MARK1, floorLen: 400, seed: 11 });
    this.scene.add(this.mark1.group);
    this.mark2 = buildMarkStage({ env: this.env, glow: this.glowTex, z: MARK2, floorLen: 90, seed: 77 });
    this.scene.add(this.mark2.group);
    this.dustMats.push(...this.mark1.dustMats, ...this.mark2.dustMats);
    this.buildS1S5Logic();
    this.buildFloating();
    this.buildAcademy();
    this.buildTunnel();
    this.buildFinale();
  }

  // ═════════════════════════════════════════ S1 + S5 mark timelines
  private buildS1S5Logic() {
    this.updaters.push((t) => {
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
      const f = inv(25.4, 27.0, t);
      this.mark2.set(t, {
        visible: t > 23.5,
        assemble: inv(26.0, 26.95, t),
        open: 0,
        shimmer: smooth(inv(27.4, 28.6, t)),
        sweep: inv(27.2, 29.2, t),
        halo: 0.12 * smooth(inv(26.2, 27, t)) + 0.5 * Math.exp(-Math.pow((t - 27.0) * 3, 2)) + 0.1 * smooth(inv(27.5, 28.5, t)),
        haloScale: 13 + 3 * smooth(f),
        shafts: smooth(inv(26.8, 28.0, t)),
        floor: 1,
      });
    });
  }

  // ═════════════════════════════════════════ S2 · floating software
  private mkPanel(opts: ConstructorParameters<typeof UIPanel>[0]) {
    return new UIPanel({ env: this.env, ...opts });
  }

  private place(spec: { panel: UIPanel; p: [number, number, number]; yaw: number; pitch?: number; appearLead?: number; prog?: (t: number, a: number) => number; life?: [number, number] }) {
    const dir = spec.p[0] >= 0 ? 1 : -1;
    const appear = Math.max(3.65, arrivalOf(spec.p[2]) - (spec.appearLead ?? 2.1));
    const p3: Panel3 = {
      panel: spec.panel,
      base: V(...spec.p),
      yaw: spec.yaw,
      pitch: spec.pitch ?? 0,
      appear,
      dir,
      phase: (hashString(spec.p.join(",")) % 1000) / 160,
      prog: (t) => (spec.prog ? spec.prog(t, appear) : 1),
      life: spec.life,
    };
    this.panels.push(p3);
    this.scene.add(spec.panel.group);
    return p3;
  }

  private buildFloating() {
    const A = this.assets;
    const editorA = `export function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}`;
    const editorB = `type School = "ai" | "programming" | "cs"
  | "creative" | "professional" | "education";

export interface Course {
  id: string;
  title: string;
  school: School;
  status: "published" | "draft";
}

const live = catalog.filter(
  (c) => c.status === "published"
);
console.log(live.length); // 54`;
    const typed = (dur: number, lag = 0.4) => (t: number, a: number) => clamp((t - a - lag) / dur);

    const P = (w: number, o: Partial<ConstructorParameters<typeof UIPanel>[0]> & { draw: (g: CanvasRenderingContext2D, t: number) => void }) => this.mkPanel({ w, px: [1600, 1000], ...o });
    this.place({ panel: P(5.6, { animated: true, glow: C.orange, draw: (g, t) => drawEditor(g, 1600, 1000, editorA, "scoring.js", typed(2.2)(t, this.appearOf(0))) }), p: [5.2, 0.9, -11], yaw: -0.38 });
    this.place({ panel: P(5.2, { animated: true, glow: "#8e92ff", draw: (g, t) => drawTokens(g, 1600, 1000, clamp((t - this.appearOf(1) - 0.3) / 1.8)) }), p: [-5.6, -0.6, -14.5], yaw: 0.4 });
    this.place({ panel: P(5.0, { animated: true, draw: (g, t) => drawTerminal(g, 1600, 1000, clamp((t - this.appearOf(2) - 0.3) / 2.4)) }), p: [6.0, -1.9, -22], yaw: -0.34 });
    this.place({ panel: P(5.2, { animated: true, glow: C.orange, draw: (g, t) => drawComponents(g, 1600, 1000, clamp((t - this.appearOf(3) - 0.2) / 1.7)) }), p: [-6.0, 1.8, -26], yaw: 0.34 });
    const phone = this.mkPanel({ w: 2.7, px: [740, 1480], radius: 70, draw: (g) => drawPhone(g, 740, 1480, A.img.kinetic, [366, 0, 708, 900]) });
    this.place({ panel: phone, p: [4.4, 0.3, -33], yaw: -0.4, pitch: 0.04 });
    this.place({ panel: P(5.2, { animated: true, draw: (g, t) => drawGraphPanel(g, 1600, 1000, t) }), p: [-6.2, -1.2, -36], yaw: 0.36 });
    this.place({ panel: P(6.2, { draw: (g) => drawBrowser(g, 1600, 1000, A.img.openbridge, "openbridge", [0, 0, 1440, 900], 0) }), p: [7.0, 1.5, -42], yaw: -0.34 });
    this.place({ panel: P(5.8, { animated: true, glow: "#8e92ff", draw: (g, t) => drawEditor(g, 1600, 1000, editorB, "catalog.ts", typed(3.0)(t, this.appearOf(7))) }), p: [-6.6, 0.5, -45], yaw: 0.36 });
    this.place({ panel: P(5.8, { draw: (g) => drawBrowser(g, 1600, 1000, A.img.stagewrite, "stagewrite", [0, 0, 1440, 900], 0) }), p: [6.4, -0.9, -50], yaw: -0.3 });

    // little UI chips for scale + depth
    const chip = (label: string, hex: string, dark = false) =>
      this.mkPanel({
        w: 1.5,
        px: [400, 200],
        radius: 40,
        basic: true,
        draw: (g) => {
          g.fillStyle = dark ? "#1d1c22" : hex;
          rr(g, 0, 0, 400, 200, 40);
          g.fill();
          if (dark) {
            g.strokeStyle = hex;
            g.lineWidth = 6;
            rr(g, 3, 3, 394, 194, 38);
            g.stroke();
          }
          txt(g, label, 200, 128, `700 84px ${FONT_MONO}`, dark ? hex : C.ink, "center", -2);
        },
      });
    const chips: [string, string, boolean, [number, number, number], number][] = [
      ["</>", C.orange, false, [3.0, 2.4, -14], 0.2],
      ["{ }", "#c0bbff", false, [-3.0, -1.6, -17], -0.2],
      ["=>", SCHOOL.programming, false, [2.6, -2.0, -23], 0.3],
      ["AI", SCHOOL.ai, false, [-3.0, 2.2, -24], -0.25],
      ["npm", C.orangeSoft, true, [3.2, 1.9, -31], 0.15],
      ["git", "#8fb7ef", true, [-3.2, -1.3, -33], -0.2],
      ["UX", SCHOOL.creative, false, [3.0, -1.8, -40], 0.25],
      ["SQL", SCHOOL.cs, false, [-3.0, 1.8, -42], -0.1],
      ["TS", "#c0bbff", true, [3.2, 1.4, -46], 0.2],
    ];
    chips.forEach(([l, hex, dk, p, yaw]) => {
      const pp = chip(l, hex, dk);
      this.place({ panel: pp, p, yaw, appearLead: 1.6 });
    });

    // free-floating primitives in brand colours
    const rnd = mulberry32(99);
    const mats: THREE.MeshStandardMaterial[] = [C.orange, "#8e92ff", C.cream, SCHOOL.ai, SCHOOL.programming, SCHOOL.cs].map(
      (c) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: 0.28, metalness: 0.2, envMap: this.env, envMapIntensity: 1, emissive: new THREE.Color(c), emissiveIntensity: 0.16 }),
    );
    const darkMatUnused = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(C.ink), roughness: 0.2, metalness: 0.4, clearcoat: 1, envMap: this.env, envMapIntensity: 1.3 });
    void darkMatUnused;
    const geos = [new RoundedBoxGeometry(0.5, 0.5, 0.5, 3, 0.06), new THREE.TorusGeometry(0.34, 0.07, 14, 36), new THREE.OctahedronGeometry(0.34), new RoundedBoxGeometry(0.14, 0.9, 0.14, 2, 0.03), new THREE.IcosahedronGeometry(0.3, 0)];
    const bits: { m: THREE.Mesh; base: THREE.Vector3; spin: THREE.Vector3; ph: number }[] = [];
    for (let i = 0; i < 46; i++) {
      const z = -4 - rnd() * 54;
      const side = rnd() < 0.5 ? -1 : 1;
      const x = side * (1.8 + rnd() * 6.5);
      const y = -2.2 + rnd() * 5.6;
      const m = new THREE.Mesh(geos[i % geos.length], mats[i % mats.length]);
      const sc = 0.5 + rnd() * 1.1;
      m.scale.setScalar(sc);
      m.position.set(x, y, z);
      bits.push({ m, base: m.position.clone(), spin: V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.4), ph: rnd() * 10 });
      this.scene.add(m);
    }
    // fog-friendly dust along the flight path
    const dust = makeDustForPath(this.dustMats, this.scene, [-14, 14, -3, 6, -62, -2], 1500, 31, "#ffd9c4");
    void dust;

    this.updaters.push((t) => {
      const vis = t > 3.4 && t < 11.0;
      bits.forEach((b) => {
        b.m.visible = vis;
        if (!vis) return;
        const k = smooth(inv(3.8, 5.2, t)) * (1 - smooth(inv(8.8, 9.6, t)));
        b.m.position.set(b.base.x, b.base.y + Math.sin(t * 0.7 + b.ph) * 0.25, b.base.z);
        b.m.rotation.set(t * b.spin.x + b.ph, t * b.spin.y, t * b.spin.z);
        b.m.scale.setScalar(Math.max(0.0001, k) * (0.5 + ((b.ph * 7) % 1.1)));
      });
    });
  }

  private appearOf(i: number) {
    return this.panels[i]?.appear ?? arrivalOf(-10 - i * 4) - 2;
  }

  // ═════════════════════════════════════════ S3 · Academy
  private cardTex: THREE.CanvasTexture[] = [];
  private buildAcademy() {
    const A = this.assets;
    const CENTER = V(0, 0, -92);
    // — the window
    const win = this.mkPanel({
      w: 11,
      px: [1920, 1200],
      radius: 30,
      animated: true,
      glow: "#8e92ff",
      draw: (g, t) =>
        drawAcademy(g, 1920, 1200, {
          head: inv(9.35, 10.4, t),
          sub: inv(9.7, 10.8, t),
          count: inv(10.1, 11.9, t),
          cover: inv(9.55, 10.6, t),
        }),
    });
    const WZ = -66;
    win.group.position.set(0, 0, WZ);
    this.scene.add(win.group);
    this.cardTex = A.courses.map((c) => {
      const cv = document.createElement("canvas");
      cv.width = CARD_W;
      cv.height = CARD_H;
      drawCourseCard(cv.getContext("2d")!, c, false);
      const tx = new THREE.CanvasTexture(cv);
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.anisotropy = 8;
      tx.minFilter = THREE.LinearMipmapLinearFilter;
      return tx;
    });

    // — sphere formation
    const cw = 3.7, ch = (3.7 * CARD_H) / CARD_W;
    const N = A.courses.length;
    // directions: Fibonacci sphere, with entry/exit gaps
    const dirs: THREE.Vector3[] = [];
    for (let M = N; dirs.length < N && M < 120; M++) {
      dirs.length = 0;
      for (let i = 0; i < M; i++) {
        const y = 1 - (2 * (i + 0.5)) / M;
        const r = Math.sqrt(1 - y * y);
        const phi = i * 2.399963;
        const d = V(Math.cos(phi) * r, y, Math.sin(phi) * r);
        if (Math.abs(d.z) > Math.cos(0.5) && d.x * d.x + d.y * d.y < 0.5) continue; // keep corridor along z
        dirs.push(d);
      }
    }
    dirs.length = N;
    const group = new THREE.Group();
    group.position.copy(CENTER);
    this.scene.add(group);
    const cards: {
      g: THREE.Group;
      mats: THREE.MeshBasicMaterial[];
      bodyMat: THREE.MeshStandardMaterial;
      end: THREE.Vector3;
      start: THREE.Vector3;
      endQ: THREE.Quaternion;
      startQ: THREE.Quaternion;
      launch: number;
      sc: number;
      ph: number;
    }[] = [];
    const rr0 = mulberry32(2024);
    const order = A.courses.map((_, i) => i);
    // deterministic stagger by distance from entry
    const launches = dirs.map((d) => 11.72 + (1 - (d.z + 1) / 2) * 0.55 + rr0() * 0.35);
    dirs.forEach((d, i) => {
      const radius = 12 + rr0() * 4.5;
      const end = d.clone().multiplyScalar(radius);
      const { group: cg, mat, bodyMat } = makeCardMesh(this.cardTex[order[i]], cw, ch, this.env);
      // face the centre
      const m = new THREE.Matrix4().lookAt(V(0, 0, 0), end, V(0, 1, 0));
      const endQ = new THREE.Quaternion().setFromRotationMatrix(m);
      // start: tucked behind the window face
      const start = V((rr0() - 0.5) * 8, (rr0() - 0.5) * 4.5, WZ - CENTER.z + 0.6 + rr0() * 1.2);
      const startQ = new THREE.Quaternion().setFromEuler(new THREE.Euler((rr0() - 0.5) * 0.6, (rr0() - 0.5) * 0.8, (rr0() - 0.5) * 0.5));
      group.add(cg);
      cards.push({ g: cg, mats: [mat], bodyMat, end, start, endQ, startQ, launch: launches[i], sc: 0.9 + rr0() * 0.3, ph: rr0() * 6 });
    });

    // featured cover floating in front of the window (parallax layer)
    const feat = makeCardMesh(this.cardTex[A.courses.findIndex((c) => c.id === "ai-assisted-development")], 4.2, (4.2 * CARD_H) / CARD_W, this.env);
    const featPos = V(3.1, -0.15, WZ + 1.15);
    this.scene.add(feat.group);

    // small satellite cards in front of the window
    const sat: { g: THREE.Group; mat: THREE.MeshBasicMaterial; bodyMat: THREE.MeshStandardMaterial; p: THREE.Vector3; ph: number; yaw: number }[] = [];
    const satSpec: [number, number, number, number][] = [
      [-5.4, 2.7, 2.3, 0.35],
      [-5.6, -2.5, 1.2, 0.3],
      [5.5, 3.1, 1.8, -0.3],
      [5.7, -3.1, 2.8, -0.35],
      [-2.4, -3.6, 3.2, 0.1],
      [1.2, 3.8, 3.6, -0.1],
    ];
    satSpec.forEach(([x, y, z, yaw], i) => {
      const ci = (i * 9 + 3) % N;
      const { group: sg, mat, bodyMat } = makeCardMesh(this.cardTex[ci], 2.2, (2.2 * CARD_H) / CARD_W, this.env);
      this.scene.add(sg);
      sat.push({ g: sg, mat, bodyMat, p: V(x, y, WZ + z), ph: i * 1.7, yaw });
    });

    // — connections: each card to its 3 nearest neighbours (+ a few long links)
    const edges: [THREE.Vector3, THREE.Vector3][] = [];
    const seen = new Set<string>();
    cards.forEach((a, i) => {
      const ds = cards.map((b, j) => ({ j, d: a.end.distanceTo(b.end) })).filter((o) => o.j !== i).sort((p, q) => p.d - q.d);
      ds.slice(0, 3).forEach(({ j }) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (seen.has(key)) return;
        seen.add(key);
        edges.push([a.end.clone(), cards[j].end.clone()]);
      });
    });
    // order edges by distance from entry so reveal sweeps outward
    edges.sort((p, q) => p[0].z - q[0].z);
    const net = makeNet(edges, { color: "#9ea2ff", width: 1.6, opacity: 0.75, pulseColor: "#ffb482", pulseSize: 1.1, pulseEvery: 1.4, seed: 71 });
    group.add(net.group);

    // glints at nodes (tiny glow sprites)
    const sprites: THREE.Sprite[] = cards.map((c, i) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: new THREE.Color(SCHOOL[A.courses[i].school as SchoolId]), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false }));
      sp.scale.setScalar(2.4);
      sp.position.copy(c.end).multiplyScalar(0.985);
      group.add(sp);
      return sp;
    });

    const tmpQ = new THREE.Quaternion();
    this.updaters.push((t) => {
      const inS3 = t > 8.3 && t < 19;
      win.group.visible = inS3 && t < 12.6;
      group.visible = inS3;
      if (!inS3) {
        feat.group.visible = false;
        sat.forEach((s) => (s.g.visible = false));
        return;
      }
      // window
      const wk = easeOutExpo(inv(8.7, 10.2, t));
      win.group.position.set(0, wobble(t * 0.5, 7) * 0.05, WZ - (1 - wk) * 3);
      win.group.rotation.set(wobble(t * 0.4, 1) * 0.012, (1 - wk) * 0.22 + wobble(t * 0.35, 2) * 0.012, 0);
      win.setOpacity(smooth(inv(8.7, 9.7, t)) * (1 - smooth(inv(12.1, 12.55, t))));
      win.setTint(1 - 0.92 * smooth(inv(11.55, 12.15, t)));
      // featured cover + satellites ride in front of the window on separate depth layers
      const fk = easeOutExpo(inv(10.5, 11.5, t));
      const out = easeInOutCubic(inv(11.55, 12.5, t));
      feat.group.position.set(featPos.x + out * 3, featPos.y + wobble(t * 0.6, 3) * 0.06, featPos.z + 0.4 - (1 - fk) * 3.5 + out * 6);
      feat.group.rotation.set(0.03 * Math.sin(t * 0.7), -0.14 + (1 - fk) * 0.5 - out * 0.5, 0);
      const fo = smooth(inv(10.4, 10.9, t)) * (1 - smooth(inv(12.0, 12.6, t)));
      feat.mat.opacity = fo;
      feat.bodyMat.opacity = fo;
      feat.group.visible = fo > 0.003; // a transparent body at opacity 0 still writes depth and punches holes in the window
      sat.forEach((s, i) => {
        const k = easeOutExpo(inv(10.6 + i * 0.07, 11.7 + i * 0.07, t));
        const o2 = easeInOutCubic(inv(11.5, 12.6, t));
        s.g.position.set(s.p.x * (1 + o2 * 1.2), s.p.y * (1 + o2 * 0.6) + Math.sin(t * 0.8 + s.ph) * 0.12, s.p.z + (1 - k) * -4 + o2 * 10);
        s.g.rotation.set(0.04 * Math.sin(t * 0.6 + s.ph), s.yaw + (1 - k) * (s.yaw > 0 ? 0.7 : -0.7) - o2 * s.yaw, 0.02 * Math.sin(t + s.ph));
        const o = smooth(inv(10.5 + i * 0.07, 11.0 + i * 0.07, t)) * (1 - smooth(inv(12.1, 12.6, t)));
        s.mat.opacity = o;
        s.bodyMat.opacity = o;
        s.g.visible = o > 0.003;
      });
      // sphere group slow turn
      group.rotation.y = 0.075 * Math.max(0, t - 12.2) - 0.35 * (1 - smooth(inv(11.7, 14, t)));
      group.rotation.x = 0.018 * Math.sin(t * 0.3);
      cards.forEach((c, i) => {
        const k = inv(c.launch, c.launch + 1.25, t);
        const e = easeOutExpo(k);
        c.g.visible = k > 0;
        // curve the flight path sideways for a swirl
        const swirl = Math.sin(Math.PI * e) * 3.2;
        c.g.position.lerpVectors(c.start, c.end, e);
        c.g.position.x += swirl * (c.end.x > 0 ? 1 : -1) * 0.4;
        c.g.position.y += swirl * 0.3;
        c.g.position.y += Math.sin(t * 0.5 + c.ph) * 0.12 * e;
        tmpQ.slerpQuaternions(c.startQ, c.endQ, e);
        c.g.quaternion.copy(tmpQ);
        c.g.scale.setScalar(lerp(0.35, 1, e) * c.sc * 0.95);
        const o = smooth(clamp(k * 5));
        c.mats[0].opacity = o;
        c.bodyMat.opacity = o;
        sprites[i].material.opacity = 0.35 * smooth(inv(c.launch + 0.6, c.launch + 1.6, t)) * (1 - smooth(inv(17.2, 18.4, t)));
      });
      const reveal = inv(12.6, 15.0, t);
      net.setReveal(easeInOutCubic(reveal));
      net.setOpacity(smooth(inv(12.4, 13.2, t)) * (1 - smooth(inv(17.4, 18.4, t))));
      net.setTime(t);
      // exit fade for cards as we leave
      const fadeOut = 1 - smooth(inv(17.6, 18.5, t));
      if (t > 17.6) cards.forEach((c) => ((c.mats[0].opacity = fadeOut), (c.bodyMat.opacity = fadeOut)));
    });
    this.updaters.push(() => {
      /* paint window every frame */
    });
    // exposed for painting loop
    this.panels.push({ panel: win, base: V(0, 0, WZ), yaw: 0, pitch: 0, appear: 8.4, dir: 1, phase: 0, prog: () => 1, life: [8.4, 12.7] });
    this.windowPanel = win;
  }
  private windowPanel!: UIPanel;

  // ═════════════════════════════════════════ S4 · tunnel of projects
  private tunnelNodes?: THREE.InstancedMesh;
  private buildTunnel() {
    const A = this.assets;
    const rnd = mulberry32(555);
    const z0 = -112, z1 = -206;
    const root = new THREE.Group();
    this.scene.add(root);

    // frames (square outlines, nod to the mark) + circle gates
    const frameMats = [C.orange, "#8e92ff", C.cream].map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6), toneMapped: false, transparent: true, fog: true }));
    const gates: { g: THREE.Group; ph: number; spin: number }[] = [];
    for (let i = 0; i < 12; i++) {
      const z = z0 - 6 - i * 8;
      const g = new THREE.Group();
      g.position.set(0, 0, z);
      const mat = frameMats[i % 3];
      const size = 26 + (i % 2) * 4;
      if (i % 2 === 0) {
        const bar = new RoundedBoxGeometry(size, 0.05, 0.05, 1, 0.02);
        for (let s = 0; s < 4; s++) {
          const m = new THREE.Mesh(bar, mat);
          m.rotation.z = (s * Math.PI) / 2 + Math.PI / 2;
          m.position.set(Math.cos((s * Math.PI) / 2) * size * 0.5, Math.sin((s * Math.PI) / 2) * size * 0.5, 0);
          g.add(m);
        }
      } else {
        const m = new THREE.Mesh(new THREE.TorusGeometry(size * 0.28, 0.035, 8, 140), mat);
        g.add(m);
      }
      root.add(g);
      gates.push({ g, ph: rnd() * 6, spin: (rnd() - 0.5) * 0.25 });
    }

    // project screens alongside the path
    const shots: [HTMLImageElement, string, [number, number, number, number]][] = [
      [A.img.openbridge, "openbridge", [0, 0, 1440, 900]],
      [A.img.stagewrite, "stagewrite", [0, 0, 1440, 900]],
      [A.img.debateai, "debateai", [0, 0, 1440, 900]],
      [A.img.jarvis, "jarvis", [0, 0, 1280, 720]],
      [A.img.kinetic, "kineticform", [0, 0, 1440, 900]],
    ];
    const screens: Panel3[] = [];
    for (let i = 0; i < 10; i++) {
      const [im, name, crop] = shots[i % shots.length];
      const side = i % 2 === 0 ? 1 : -1;
      const p = this.mkPanel({
        w: 6.4,
        px: [1440, 900],
        glow: i % 2 ? "#8e92ff" : C.orange,
        draw: (g) => drawBrowser(g, 1440, 900, im, name, crop, 0),
      });
      const z = z0 - 5 - i * 8.6;
      const p3: Panel3 = {
        panel: p,
        base: V(side * (5.4 + rnd() * 1.4), -0.6 + rnd() * 2.8, z),
        yaw: -side * (0.32 + rnd() * 0.18),
        pitch: (rnd() - 0.5) * 0.1,
        appear: 0,
        dir: side,
        phase: rnd() * 6,
        prog: () => 1,
        life: [17.2, 25.8],
      };
      screens.push(p3);
      this.panels.push(p3);
      this.scene.add(p.group);
    }

    // node network around the flight path
    const nodes: THREE.Vector3[] = [];
    for (let i = 0; i < 190; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 4.5 + rnd() * 9;
      nodes.push(V(Math.cos(a) * r, Math.sin(a) * r * 0.75, z0 + 2 - rnd() * (z0 - z1 + 8) * -1 * -1));
    }
    nodes.forEach((n) => (n.z = lerp(z0 + 4, z1 - 8, rnd())));
    const geo = new THREE.SphereGeometry(0.1, 12, 8);
    const nm = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, fog: true }), nodes.length);
    const palette = [C.orange, "#8e92ff", C.cream, SCHOOL.ai, SCHOOL.cs, SCHOOL.education].map((c) => new THREE.Color(c).multiplyScalar(2.4));
    const m4 = new THREE.Matrix4();
    nodes.forEach((n, i) => {
      m4.compose(n, new THREE.Quaternion(), V(1, 1, 1).multiplyScalar(0.6 + rnd() * 1.3));
      nm.setMatrixAt(i, m4);
      nm.setColorAt(i, palette[i % palette.length]);
    });
    root.add(nm);
    this.tunnelNodes = nm;
    const edges: [THREE.Vector3, THREE.Vector3][] = [];
    nodes.forEach((a, i) => {
      const near = nodes
        .map((b, j) => ({ j, d: a.distanceTo(b) }))
        .filter((o) => o.j > i && o.d < 11)
        .sort((p, q) => p.d - q.d)
        .slice(0, 2);
      near.forEach(({ j }) => edges.push([a.clone(), nodes[j].clone()]));
    });
    edges.sort((p, q) => p[0].z - q[0].z).reverse();
    const net = makeNet(edges, { color: "#8e92ff", width: 1.3, opacity: 0.55, pulseColor: "#ffb482", pulseSize: 1.0, pulseEvery: 1.3, seed: 31 });
    root.add(net.group);

    // wireframe terrain valley below
    const gx = 64, gz = 56, sx = 150, sz = 140;
    const hgt = (x: number, z: number) => {
      const edgeK = smooth(clamp((Math.abs(x) - 10) / 40));
      return -9 + edgeK * (6 + 5 * Math.sin(x * 0.13 + z * 0.09) + 3 * Math.sin(x * 0.31 - z * 0.17) + 2 * Math.cos(z * 0.23));
    };
    const tpos: number[] = [];
    const P = (i: number, j: number) => V(-sx / 2 + (i / gx) * sx, 0, z0 - 20 - (j / gz) * sz);
    for (let j = 0; j <= gz; j++)
      for (let i = 0; i <= gx; i++) {
        const p = P(i, j);
        p.y = hgt(p.x, p.z);
        if (i < gx) {
          const q = P(i + 1, j);
          q.y = hgt(q.x, q.z);
          tpos.push(p.x, p.y, p.z, q.x, q.y, q.z);
        }
        if (j < gz) {
          const q = P(i, j + 1);
          q.y = hgt(q.x, q.z);
          tpos.push(p.x, p.y, p.z, q.x, q.y, q.z);
        }
      }
    const tg = new LineSegmentsGeometry();
    tg.setPositions(new Float32Array(tpos));
    const tm = new LineMaterial({ color: 0x6f73f0, linewidth: 1.1, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
    tm.resolution.set(WIDTH, HEIGHT);
    const terrain = new LineSegments2(tg, tm);
    terrain.frustumCulled = false;
    root.add(terrain);

    // streaming particles
    const dust = makeDustForPath(this.dustMats, root, [-16, 16, -12, 12, z1 - 10, z0 + 8], 1800, 63, "#c8caff");
    void dust;

    this.updaters.push((t) => {
      const on = t > 16.6 && t < 27.2;
      root.visible = on;
      if (!on) return;
      const ap = smooth(inv(17.0, 18.6, t));
      const fadeEnd = 1 - smooth(inv(25.0, 26.6, t));
      gates.forEach((gt, i) => {
        gt.g.rotation.z = gt.ph + t * gt.spin;
        const k = smooth(inv(17.4 + i * 0.05, 18.4 + i * 0.05, t));
        gt.g.scale.setScalar(Math.max(0.001, lerp(0.4, 1, k)));
        gt.g.visible = k > 0.001;
      });
      frameMats.forEach((m) => (m.opacity = ap * fadeEnd));
      screens.forEach((s, i) => {
        const arrive = arrivalOf(s.base.z);
        const k = easeOutExpo(inv(arrive - 2.4, arrive - 1.0, t));
        s.appear = arrive - 2.4;
        s.panel.setOpacity(smooth(inv(arrive - 2.6, arrive - 1.8, t)) * fadeEnd);
        void k;
      });
      nm.visible = true;
      (nm.material as THREE.MeshBasicMaterial).opacity = ap * fadeEnd;
      net.setReveal(easeInOutCubic(inv(17.6, 20.4, t)));
      net.setOpacity(ap * fadeEnd);
      net.setTime(t);
      tm.opacity = 0.42 * ap * fadeEnd;
    });
    this.screens = screens;
  }
  private screens: Panel3[] = [];

  // ═════════════════════════════════════════ S5 · convergence
  private ghosts: { g: THREE.Group; mat: THREE.MeshBasicMaterial; bodyMat: THREE.MeshStandardMaterial; a0: number; r0: number; z0: number; y0: number; k0: number; sc: number; spin: number }[] = [];
  private buildFinale() {
    const A = this.assets;
    const rnd = mulberry32(8080);
    const texPool: THREE.Texture[] = [...this.cardTex.filter((_, i) => i % 3 === 0).slice(0, 14)];
    const aspects: number[] = texPool.map(() => CARD_H / CARD_W);
    [A.img.openbridge, A.img.stagewrite, A.img.debateai, A.img.kinetic, A.img.jarvis].forEach((im, i) => {
      const cv = document.createElement("canvas");
      cv.width = 960;
      cv.height = 600;
      drawBrowser(cv.getContext("2d")!, 960, 600, im, "", i === 3 ? [0, 0, 1440, 900] : null, 0);
      const tx = new THREE.CanvasTexture(cv);
      tx.colorSpace = THREE.SRGBColorSpace;
      texPool.push(tx);
      aspects.push(600 / 960);
    });
    const stage = new THREE.Group();
    stage.position.set(0, LOGO_Y, MARK2);
    this.scene.add(stage);
    texPool.forEach((tx, i) => {
      const w = 2.4 + rnd() * 1.6;
      const { group, mat, bodyMat } = makeCardMesh(tx, w, w * aspects[i], this.env);
      stage.add(group);
      this.ghosts.push({
        g: group,
        mat,
        bodyMat,
        a0: rnd() * Math.PI * 2,
        r0: 7 + rnd() * 9,
        z0: 8 + rnd() * 24,
        y0: (rnd() - 0.5) * 8,
        k0: 25.0 + rnd() * 0.9,
        sc: 0.7 + rnd() * 0.6,
        spin: (rnd() - 0.5) * 2.4,
      });
    });
    this.updaters.push((t) => {
      stage.visible = t > 24.4 && t < 27.4;
      if (!stage.visible) return;
      this.ghosts.forEach((gh) => {
        const k = inv(gh.k0, 26.95, t);
        const e = easeInOutQuart(k);
        // spiral inward along a logarithmic path, ending exactly on the mark
        const ang = gh.a0 + e * 5.2 * (gh.spin > 0 ? 1 : -1);
        const rad = gh.r0 * (1 - e);
        const x = Math.cos(ang) * rad;
        const y = Math.sin(ang) * rad * 0.7 + gh.y0 * (1 - e);
        const z = gh.z0 * (1 - e) * (1 - e) - (1 - e) * 1.5;
        gh.g.position.set(x, y, z);
        gh.g.rotation.set(Math.sin(ang) * 0.5 * (1 - e), -Math.cos(ang) * 0.7 * (1 - e) + gh.spin * (1 - e), gh.spin * 0.25 * (1 - e));
        gh.g.scale.setScalar(gh.sc * (1 - 0.82 * e) * smooth(inv(gh.k0 - 0.4, gh.k0 + 0.2, t)));
        const o = smooth(inv(gh.k0 - 0.4, gh.k0 + 0.15, t)) * (1 - smooth(inv(26.45, 26.95, t)));
        gh.mat.opacity = o;
        gh.bodyMat.opacity = o;
        gh.g.visible = o > 0.003;
      });
    });
  }

  // ═════════════════════════════════════════ frame update
  private paintPanels(t: number) {
    const fk = Math.round(t * FPS);
    if (fk === this.paintedFrame) return;
    this.paintedFrame = fk;
    this.camera.getWorldDirection(this.fwd);
    const cp = this.camera.position;
    const all = [...this.panels];
    for (const p of all) {
      const d = this.tmpV.copy(p.base).sub(cp).dot(this.fwd);
      const inLife = !p.life || (t >= p.life[0] - 0.2 && t <= p.life[1] + 0.2);
      if (!inLife || d < -6 || d > 62) continue;
      p.panel.paint(t);
    }
  }

  update = (t: number) => {
    this.rig.apply(this.camera, t);
    // background mood by scene
    const indigo = smooth(inv(17.3, 19.0, t)) * (1 - smooth(inv(25.0, 26.5, t)));
    this.bg.set(C.night).lerp(new THREE.Color("#0b0c26"), indigo * 0.9);
    (this.scene.fog as THREE.FogExp2).color.copy(this.bg);
    (this.scene.fog as THREE.FogExp2).density = 0.016 - 0.005 * smooth(inv(12.3, 13.0, t)) * (1 - smooth(inv(17, 18, t))) + 0.002 * indigo;
    for (const u of this.updaters) u(t);
    this.paintPanels(t);
    // transform float panels
    this.floatPanels(t);
    for (const m of this.dustMats) m.uniforms.uTime.value = t;
    // focus target: nearest hero by scene
    this.focusTarget.set(0, 0, camZAt(t) - 14);
  };

  private floatPanels(t: number) {
    for (const p of this.panels) {
      if (p.panel === this.windowPanel) continue;
      const isScreen = this.screens.includes(p);
      if (isScreen) {
        const k = easeOutExpo(inv(p.appear, p.appear + 1.3, t));
        const out = (1 - k);
        p.panel.group.position.set(p.base.x + p.dir * out * 4.5, p.base.y + Math.sin(t * 0.7 + p.phase) * 0.14 - out * 1.2, p.base.z - out * 12);
        p.panel.group.rotation.set(p.pitch + Math.sin(t * 0.5 + p.phase) * 0.012, p.yaw + p.dir * out * 0.9, Math.sin(t * 0.4 + p.phase) * 0.012);
        continue;
      }
      const k = easeOutExpo(inv(p.appear, p.appear + 1.2, t));
      const out = 1 - k;
      const fadeOut = 1 - smooth(inv(10.0, 11.0, t));
      p.panel.group.position.set(p.base.x + p.dir * out * 4.2, p.base.y + Math.sin(t * 0.8 + p.phase) * 0.12 - out * 1.5, p.base.z - out * 14);
      p.panel.group.rotation.set(p.pitch + Math.sin(t * 0.6 + p.phase) * 0.015, p.yaw + p.dir * out * 0.9 + Math.sin(t * 0.45 + p.phase) * 0.02, Math.sin(t * 0.35 + p.phase) * 0.012);
      p.panel.setOpacity(smooth(inv(p.appear, p.appear + 0.55, t)) * fadeOut);
    }
  }

  grade = (t: number): GradeParams => {
    const fadeIn = smooth(inv(0, 0.5, t));
    const fadeOut = 1 - smooth(inv(T.end - 0.4, T.end, t));
    const pulse = (c: number, w: number) => Math.exp(-Math.pow((t - c) / w, 2));
    const flash = 1.6 * pulse(4.0, 0.06) + 1.1 * pulse(12.1, 0.06) + 1.2 * pulse(18.0, 0.05) + 1.8 * pulse(26.95, 0.07);
    return {
      fade: fadeIn * fadeOut,
      flash,
      exposure: 1,
      aberr: 0.008 + 0.05 * (pulse(4.0, 0.18) + pulse(12.2, 0.2) + pulse(18.0, 0.2) + pulse(26.95, 0.25)),
      vignette: 0.4,
      grain: 0.014,
      focus: viewDepth(this.camera, this.focusTarget),
      aperture: 0,
      bloom: 0.45,
    };
  };

  dispose() {
    this.scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose?.());
  }
}

// Dust field helper that registers its material for time updates.
import { makeDust } from "../../../components/core/common";
function makeDustForPath(reg: THREE.ShaderMaterial[], parent: THREE.Object3D, box: [number, number, number, number, number, number], count: number, seed: number, color: string) {
  const d = makeDust({ count, box, size: 6, seed, color, drift: 0.6 });
  parent.add(d);
  reg.push(d.material as THREE.ShaderMaterial);
  return d;
}
void FONT_SANS;
void FONT_MONO;
void easeOutCubic;
void FLOOR_Y;
