import * as THREE from "three";
import { staticFile } from "remotion";
import { CameraRig, CamKey, viewDepth } from "../../../components/core/camera";
import { buildEnvironment, glowTexture, makeDust, roundedPlane, RoundedBoxGeometry } from "../../../components/core/common";
import type { SceneWorld } from "../../../components/core/engine";
import type { GradeParams } from "../../../components/core/pipeline";
import { clamp, easeInCubic, easeInOutCubic, easeOutBack, easeOutCubic, easeOutExpo, inv, mulberry32, smooth, win, wobble } from "../../../components/core/math";
import { loadImage, setGlowTexture, UIPanel } from "../../../components/scene/panels";
import { BEAT, FPS, H, SW } from "./config";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type V3 = [number, number, number];
const pulse = (t: number, c: number, w: number) => Math.exp(-Math.pow((t - c) / w, 2));

/* ───────────────────────────────────────────── film geography (world units, camera FOV is vertical, 16:9 base) ──
   R1 notation + piano roll   x -10..16, z 4..-8        0–16 s
   R2 chord-card tunnel       axis x=10, y=.5, z -10..-112   16–25 s
   R3 logo reveal → window    z -150 / -170          25–32 s
   R4 feature clusters        A z-190, B x24 z-205, C z-232, ring z-262   32–45 s
   R5 hero (the drop)         z -320                 45–52.8 s
   R6 finale logo             z -400                 52.8–60 s                                                      */
const AX = 10; // tunnel / reveal axis x
const LOGO1: V3 = [AX, 0.5, -150];
const WIN1: V3 = [AX, 0.3, -170];
const CA: V3 = [AX, 0.4, -190];
const CB: V3 = [24, 0.4, -205];
const CC: V3 = [8, 0.4, -232];
const RING: V3 = [AX, 0.4, -262];
const HERO: V3 = [AX, 0.3, -320];
const LOGO2: V3 = [AX, 0.75, -400];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** Camera path. Times are on the 120 BPM grid / VO cues from cues.json (H.*). */
function camKeys(): CamKey[][] {
  const k: CamKey[] = [
    // R1 — darkness, along the staff
    { t: 0, p: [-9.4, 0.25, 2.6], l: [-4.5, 0.05, -0.4], fov: 30, roll: 0.05 },
    { t: 4, p: [-7.6, 0.35, 2.9], l: [-2.4, 0.1, -0.4], fov: 30, roll: 0.035 },
    { t: H.idea - 0.4, p: [-5.2, 0.4, 3.0], l: [-0.6, 0.15, -0.4], fov: 31, roll: 0.02 },
    // R1 — crane up and back to reveal the workspace
    { t: 10.5, p: [-1.5, 2.9, 11.0], l: [4.8, 1.1, -4], fov: 34, roll: -0.01 },
    { t: 13.4, p: [5.6, 1.9, 9.6], l: [7.6, 1.1, -5], fov: 33, roll: -0.025 },
    { t: 15.6, p: [9.0, 0.6, 1.0], l: [10, 0.5, -6], fov: 36, roll: 0 },
    // R2 — accelerate down the tunnel
    { t: 16.6, p: [AX, 0.5, -6], l: [AX, 0.5, -20], fov: 40, roll: 0.0 },
    { t: 18.4, p: [AX + 0.6, 0.7, -20], l: [AX, 0.4, -36], fov: 42, roll: -0.06 },
    { t: 20.2, p: [AX - 0.5, 0.3, -40], l: [AX, 0.5, -58], fov: 46, roll: 0.08 },
    { t: 22.0, p: [AX + 0.3, 0.6, -66], l: [AX, 0.5, -86], fov: 52, roll: -0.05 },
    { t: 23.6, p: [AX, 0.5, -100], l: [AX, 0.5, -125], fov: 56, roll: 0.02 },
    // R3 — glide into darkness, the logo waits
    { t: 25.0, p: [AX, 0.55, -132], l: [AX, 0.5, -150], fov: 34, roll: 0 },
    { t: H.reveal, p: [AX, 0.55, -138.5], l: LOGO1, fov: 30, roll: 0, v: 0.6 },
    { t: 28.3, p: [AX - 3.0, 1.3, -137.6], l: [AX - 0.4, 0.5, -150], fov: 31, roll: 0.02 },
    { t: 30.3, p: [AX + 3.4, 0.9, -146.5], l: [AX + 0.5, 0.35, -170], fov: 32, roll: -0.02 },
    { t: 32.0, p: [AX + 0.3, 0.35, -157.8], l: WIN1, fov: 32, roll: 0 },
  ];
  const segs: CamKey[][] = [k];
  // R4 — features: each shot is its own rig, cut on the beat
  segs.push([
    { t: 32.0, p: add(CA, [-3.8, 1.2, 10.2]), l: add(CA, [0.2, -0.3, 0]), fov: 32, roll: 0.02 },
    { t: 35.0, p: add(CA, [2.8, 0.2, 9.8]), l: add(CA, [1.0, -0.1, 0]), fov: 32, roll: -0.015 },
  ]);
  segs.push([
    { t: 35.0, p: add(CB, [-5.6, 0.9, 12.6]), l: add(CB, [-0.8, -0.3, 0]), fov: 32, roll: 0.03 },
    { t: 38.5, p: add(CB, [3.6, -0.3, 12.2]), l: add(CB, [1.6, -0.5, 0]), fov: 32, roll: -0.02 },
  ]);
  segs.push([
    { t: 38.5, p: add(CC, [0, 4.4, 14.5]), l: add(CC, [0, -0.4, 0]), fov: 33, roll: 0 },
    { t: 41.5, p: add(CC, [0.4, 0.5, 12.0]), l: add(CC, [0, 0.2, 0]), fov: 33, roll: 0.01 },
  ]);
  const ring: CamKey[] = [];
  // ring montage: camera at the centre turns to face panel i on each beat word (Imagine / Compose / Create)
  const words = [41.5, 42.5, 43.5];
  words.forEach((w, i) => {
    const a = (i * 2 * Math.PI) / 3;
    const dir: V3 = [Math.sin(a), 0, -Math.cos(a)];
    const back = (d: number): V3 => add(RING, [-dir[0] * d, 0.1, -dir[2] * d]);
    ring.push({ t: w, p: back(1.5), l: add(RING, [dir[0] * 7, 0.2, dir[2] * 7]), fov: 34, roll: 0.04 * (i - 1) });
    ring.push({ t: w + 0.62, p: back(0.4), l: add(RING, [dir[0] * 7, 0.25, dir[2] * 7]), fov: 33, roll: 0.02 * (i - 1) });
  });
  const a2 = (2 * 2 * Math.PI) / 3;
  ring.push({ t: 45.0, p: add(RING, [Math.sin(a2) * 3.6, 0.3, -Math.cos(a2) * 3.6]), l: add(RING, [Math.sin(a2) * 7, 0.3, -Math.cos(a2) * 7]), fov: 30, roll: 0 });
  segs.push(ring);
  // R5 — hero, after the drop
  segs.push([
    { t: 45.0, p: add(HERO, [-7.5, 2.0, 19.5]), l: add(HERO, [0, 0.2, 0]), fov: 30, roll: 0.02 },
    { t: 49.0, p: add(HERO, [-2.0, 1.1, 17.6]), l: add(HERO, [0.2, 0.25, 0]), fov: 30, roll: 0 },
    { t: 52.8, p: add(HERO, [4.6, 0.6, 16.4]), l: add(HERO, [0.6, 0.3, 0]), fov: 30, roll: -0.015 },
  ]);
  // R6 — finale
  segs.push([
    { t: 52.8, p: add(LOGO2, [0, 0.5, 21]), l: add(LOGO2, [0, -0.1, 0]), fov: 30, roll: 0 },
    { t: H.final, p: add(LOGO2, [0, 0.3, 13.2]), l: add(LOGO2, [0, -0.05, 0]), fov: 30, roll: 0 },
    { t: 60, p: add(LOGO2, [0, 0.5, 14.6]), l: add(LOGO2, [0, -0.45, 0]), fov: 30, roll: 0, v: 0 },
  ]);
  return segs;
}

/* ─────────────────────────────────────────────────────────────────── helpers ── */
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** StageWrite's own mark (public/favicon.svg): staff lines + a quarter note on a vermilion tile. */
const NOTE_PATH = "M15.2 21V7.5c3 .6 5.6 2.6 6.4 5.6";
function drawSWMarkFace(g: CanvasRenderingContext2D, size: number) {
  const k = size / 32;
  g.save();
  g.scale(k, k);
  g.strokeStyle = "rgba(255,248,238,0.38)";
  g.lineWidth = 1;
  for (const y of [12.5, 16.5, 20.5]) {
    g.beginPath();
    g.moveTo(4, y);
    g.lineTo(28, y);
    g.stroke();
  }
  g.fillStyle = "#fff8ee";
  g.save();
  g.translate(12.2, 21.6);
  g.rotate((-22 * Math.PI) / 180);
  g.beginPath();
  g.ellipse(0, 0, 3.6, 2.7, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.strokeStyle = "#fff8ee";
  g.lineWidth = 2.2;
  g.lineCap = "round";
  g.stroke(new Path2D(NOTE_PATH));
  g.restore();
}

type Logo = { group: THREE.Group; body: THREE.Mesh; face: THREE.MeshBasicMaterial; bodyMat: THREE.MeshPhysicalMaterial; mirror: THREE.Group };
function buildSWLogo(env: THREE.Texture, withMirror: boolean): Logo {
  const group = new THREE.Group();
  const S = 2.6;
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(SW.vermilion), roughness: 0.32, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.12, envMap: env, envMapIntensity: 1.4, emissive: new THREE.Color(SW.vermilion), emissiveIntensity: 0 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(S, S, 0.46, 5, 0.42), bodyMat);
  group.add(body);
  const tex = canvasTex(1024, 1024, (g) => drawSWMarkFace(g, 1024));
  const face = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false });
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(S, S), face);
  fm.position.z = 0.236;
  group.add(fm);
  const mirror = new THREE.Group();
  if (withMirror) {
    const mb = new THREE.Mesh(body.geometry, bodyMat.clone());
    (mb.material as THREE.MeshPhysicalMaterial).transparent = true;
    (mb.material as THREE.MeshPhysicalMaterial).opacity = 0.22;
    const mf = new THREE.Mesh(fm.geometry, face.clone());
    (mf.material as THREE.MeshBasicMaterial).opacity = 0.18;
    mf.position.z = 0.236;
    mirror.add(mb, mf);
    mirror.scale.y = -1;
  }
  return { group, body, face, bodyMat, mirror };
}

function noteGlyphTex(kind: "quarter" | "eighth" | "half") {
  return canvasTex(256, 512, (g) => {
    g.fillStyle = "#fff6e6";
    g.strokeStyle = "#fff6e6";
    g.save();
    g.translate(96, 430);
    g.rotate(-0.38);
    g.beginPath();
    g.ellipse(0, 0, 54, 38, 0, 0, Math.PI * 2);
    if (kind === "half") {
      g.lineWidth = 14;
      g.stroke();
    } else g.fill();
    g.restore();
    g.lineWidth = 13;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(144, 414);
    g.lineTo(144, 70);
    g.stroke();
    if (kind === "eighth") {
      g.lineWidth = 12;
      g.beginPath();
      g.moveTo(144, 74);
      g.bezierCurveTo(176, 120, 236, 150, 216, 250);
      g.stroke();
    }
  });
}

type Shown = { panel: UIPanel; base: THREE.Vector3; rot: V3; win: [number, number, number, number]; key: (t: number) => string; bob: number; enter?: V3 };

/* ─────────────────────────────────────────────────────────────────── world ── */
export class TrailerWorld implements SceneWorld {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private rigs = camKeys().map((k) => ({ t0: k[0].t, rig: new CameraRig(k) }));
  private env: THREE.Texture;
  private glowTex: THREE.Texture;
  private imgs = new Map<string, HTMLImageElement>();
  private shown: Shown[] = [];
  private notes: { mesh: THREE.Mesh; flare: THREE.Sprite; at: number; base: THREE.Vector3 }[] = [];
  private staff: THREE.Mesh[] = [];
  private glyphs: { m: THREE.Mesh; base: THREE.Vector3; ph: number }[] = [];
  private blocks: { m: THREE.Mesh; mat: THREE.MeshStandardMaterial; at: number; x: number; base: THREE.Vector3 }[] = [];
  private playhead!: THREE.Mesh;
  private rollGrid!: THREE.Mesh;
  private cards: { panel: UIPanel; base: THREE.Vector3; ph: number }[] = [];
  private logo1!: Logo;
  private logo2!: Logo;
  private halo1!: THREE.Sprite;
  private halo2!: THREE.Sprite;
  private floor2!: THREE.Mesh;
  private key2!: THREE.SpotLight;
  private heroKey!: THREE.SpotLight;
  private cursor!: THREE.Mesh;
  private cursorParent: UIPanel | null = null;
  private dust: THREE.ShaderMaterial[] = [];
  private burst!: THREE.Points;
  private burstMat!: THREE.ShaderMaterial;
  private lastPaint = -1;
  private fovScale: (f: number) => number;

  constructor(renderer: THREE.WebGLRenderer, private w: number, private h: number) {
    this.portrait = h > w;
    this.camera = new THREE.PerspectiveCamera(30, w / h, 0.05, 900);
    const aspL = 16 / 9;
    // portrait: keep ~66% of the landscape horizontal field, so the subject fills the narrow frame
    this.fovScale = this.portrait
      ? (f) => {
          const hL = 2 * Math.atan(Math.tan((f * Math.PI) / 360) * aspL);
          const hP = hL * 0.66;
          return (2 * Math.atan(Math.tan(hP / 2) / (w / h)) * 180) / Math.PI;
        }
      : (f) => f;
    const bg = new THREE.Color("#070608");
    this.scene.background = bg;
    this.scene.fog = new THREE.FogExp2(bg.clone(), 0.012);
    this.env = buildEnvironment(renderer);
    this.glowTex = glowTexture();
    setGlowTexture(this.glowTex);
    this.scene.environment = this.env;
    this.scene.environmentIntensity = 0.3;
    this.scene.add(new THREE.HemisphereLight(0xffe4d0, 0x140f12, 0.45));
  }
  readonly portrait: boolean;

  private img(name: string) {
    const i = this.imgs.get(name);
    if (!i) throw new Error("image not loaded " + name);
    return i;
  }

  /** A floating window showing real StageWrite captures. `frames` picks the capture at time t (deterministic). */
  private panel(o: { imgs: string[]; w: number; pos: V3; rot?: V3; win: [number, number, number, number]; frame?: (t: number) => number; extra?: (g: CanvasRenderingContext2D, t: number, pw: number, ph: number) => string | void; glow?: string; enter?: V3; maxPx?: number; radius?: number }) {
    const first = this.img(o.imgs[0]);
    const maxPx = o.maxPx ?? 1600;
    const s = Math.min(1, maxPx / Math.max(first.naturalWidth, first.naturalHeight));
    const pw = Math.round(first.naturalWidth * s);
    const ph = Math.round(first.naturalHeight * s);
    const frame = o.frame ?? (() => 0);
    let extraKey = "";
    const panel = new UIPanel({
      w: o.w,
      px: [pw, ph],
      radius: o.radius ?? 18,
      env: this.env,
      glow: o.glow,
      thick: 0.06,
      draw: (g, t) => {
        g.save();
        const rr = o.radius ?? 18;
        g.beginPath();
        g.roundRect(0, 0, pw, ph, rr);
        g.clip();
        g.drawImage(this.img(o.imgs[Math.min(o.imgs.length - 1, frame(t))]), 0, 0, pw, ph);
        extraKey = (o.extra?.(g, t, pw, ph) as string) ?? "";
        g.restore();
      },
    });
    this.scene.add(panel.group);
    const sh: Shown = {
      panel,
      base: V(...o.pos),
      rot: o.rot ?? [0, 0, 0],
      win: o.win,
      bob: (o.pos[0] * 7.13 + o.pos[2] * 3.1) % 6.28,
      enter: o.enter,
      key: (t) => String(frame(t)) + "|" + (o.extra ? probeKey(o.extra, t) : ""),
    };
    void extraKey;
    this.shown.push(sh);
    return panel;
  }

  async load() {
    // fonts are loaded by the host (Main.tsx); images: real StageWrite captures (see scripts/capture-stagewrite.mjs)
    const names = new Set<string>([
      ...Array.from({ length: 7 }, (_, i) => Array.from({ length: 4 }, (_, j) => `cc_${i}_${j}`)).flat(),
      ...["card_chords_2", "card_chords_3", "card_chords_4", "card_chords_5", "card_locked_0", "card_locked_1", "card_vibe"],
      ...["learn_tension", "learn_chordbychord", "learn_stats", "learn_sheet", "editor", "band_drums", "band_instrument", "band_mixer", "band_tempo"],
      ...Array.from({ length: 12 }, (_, i) => `play_drums_${String(i).padStart(2, "0")}`),
      ...Array.from({ length: 16 }, (_, i) => `play_write_${String(i).padStart(2, "0")}`),
      ...["win_write_1", "light_write_1", "light_learn", "light_band", "m_write_1", "m_band", "m_learn", "m_editor"],
    ]);
    await Promise.all([...names].map(async (n) => this.imgs.set(n, await loadImage(staticFile(`img/${n}.png`)))));
    this.buildNotation();
    this.buildTunnel();
    this.buildReveal();
    this.buildFeatures();
    this.buildHero();
    this.buildFinale();
    const d1 = makeDust({ count: 900, box: [-14, 30, -4, 6, -60, 8], size: 5, seed: 3, color: "#ffd2b8", drift: 0.5 });
    const d2 = makeDust({ count: 1600, box: [-4, 30, -5, 6, -420, -130], size: 6, seed: 9, color: "#ffcfb0", drift: 0.6 });
    for (const d of [d1, d2]) {
      const m = d.material as THREE.ShaderMaterial;
      m.uniforms.uRes.value = Math.min(this.w, this.h);
      this.dust.push(m);
      this.scene.add(d);
    }
  }

  /* R1 ───────────────────────────────────────────────────────────── notation → workspace */
  private buildNotation() {
    const lineMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#f3e6d2").multiplyScalar(1.15), transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 0.016), lineMat);
      m.position.set(14, -0.5 + i * 0.26, 0);
      this.staff.push(m);
      this.scene.add(m);
    }
    // the four piano notes (D, A, F, D — times from the score's PIANO_NOTES); pitch -> staff position
    const glyphs = [noteGlyphTex("quarter"), noteGlyphTex("half"), noteGlyphTex("eighth"), noteGlyphTex("quarter")];
    const spec: [number, number, number][] = [
      [0.25, -6.6, -0.37],
      [2.25, -4.6, 0.02],
      [4.25, -2.6, 0.15],
      [6.25, -0.6, 0.28],
    ];
    spec.forEach(([at, x, y], i) => {
      const mat = new THREE.MeshBasicMaterial({ map: glyphs[i], transparent: true, toneMapped: false, depthWrite: false, opacity: 0 });
      mat.color.setScalar(1.25);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.0), mat);
      const base = V(x, y + 0.36, 0.01);
      mesh.position.copy(base);
      const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: new THREE.Color(SW.amber), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
      flare.position.set(x - 0.06, y + 0.0, 0.05);
      this.scene.add(mesh, flare);
      this.notes.push({ mesh, flare, at, base });
    });
    // drifting notation glyphs far away (very faint) for depth
    const rnd = mulberry32(17);
    const kinds: ("quarter" | "eighth" | "half")[] = ["quarter", "eighth", "half"];
    const texs = kinds.map((k) => noteGlyphTex(k));
    for (let i = 0; i < 26; i++) {
      const mat = new THREE.MeshBasicMaterial({ map: texs[i % 3], transparent: true, toneMapped: false, depthWrite: false, opacity: 0 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.84), mat);
      const base = V(-10 + rnd() * 26, -2.5 + rnd() * 5.5, -3 - rnd() * 14);
      m.position.copy(base);
      m.rotation.z = (rnd() - 0.5) * 0.6;
      this.scene.add(m);
      this.glyphs.push({ m, base, ph: rnd() * 6.28 });
    }
    // piano-roll wall: a chord progression C – Am – F – G (StageWrite colours: tonic / tonic / subdominant / dominant)
    const gridTex = canvasTex(1024, 512, (g) => {
      g.strokeStyle = "rgba(246,239,224,0.10)";
      g.lineWidth = 2;
      for (let y = 0; y <= 512; y += 512 / 24) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(1024, y);
        g.stroke();
      }
      g.strokeStyle = "rgba(246,239,224,0.22)";
      for (let x = 0; x <= 1024; x += 1024 / 4) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, 512);
        g.stroke();
      }
      g.strokeStyle = "rgba(246,239,224,0.07)";
      for (let x = 0; x <= 1024; x += 1024 / 16) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, 512);
        g.stroke();
      }
    });
    const ROLL_X0 = 2.0, ROLL_W = 12.8, ROLL_Z = -5.2, ROLL_Y0 = -1.6;
    this.rollGrid = new THREE.Mesh(new THREE.PlaneGeometry(ROLL_W, 6.4), new THREE.MeshBasicMaterial({ map: gridTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    this.rollGrid.position.set(ROLL_X0 + ROLL_W / 2, ROLL_Y0 + 3.2, ROLL_Z - 0.05);
    this.scene.add(this.rollGrid);
    const chords: [number[], string][] = [
      [[0, 4, 7, 12], SW.tonic],
      [[-3, 0, 4, 9], SW.tonic],
      [[-7, -3, 0, 5], SW.sub],
      [[-5, -1, 2, 7], SW.dom],
    ];
    const geo = new RoundedBoxGeometry(1, 0.22, 0.22, 2, 0.06);
    chords.forEach(([notes, col], ci) => {
      notes.forEach((n, ni) => {
        const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(col), emissive: new THREE.Color(col), emissiveIntensity: 0.25, roughness: 0.35, metalness: 0.2, transparent: true, opacity: 0, envMap: this.env });
        const m = new THREE.Mesh(geo, mat);
        const x = ROLL_X0 + ci * 3.2 + 1.55;
        m.scale.x = 2.9;
        const base = V(x, ROLL_Y0 + 1.2 + (n + 7) * 0.2133, ROLL_Z + 0.12);
        m.position.copy(base);
        this.scene.add(m);
        // blocks land on the beat grid from the idea hit: one chord per bar, notes on successive beats
        this.blocks.push({ m, mat, at: H.idea + 0.5 + ci * 4 * BEAT + ni * BEAT * 0.5, x: x - 1.45, base });
      });
    });
    this.playhead = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 6.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(SW.vermilionDark).multiplyScalar(2.2), transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
    this.playhead.position.set(ROLL_X0, ROLL_Y0 + 3.2, ROLL_Z + 0.3);
    this.scene.add(this.playhead);
    // idea burst: particles exploding from the last note at H.idea
    const N = 700;
    const pos = new Float32Array(N * 3);
    const dir = new Float32Array(N * 4);
    const r = mulberry32(99);
    for (let i = 0; i < N; i++) {
      pos.set([-0.6, 0.6, 0.02], i * 3);
      const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1);
      dir.set([Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th) * 0.7, Math.cos(ph) * 0.6, 0.4 + r() * 1.2], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aDir", new THREE.BufferAttribute(dir, 4));
    this.burstMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uK: { value: 0 }, uO: { value: 0 }, uRes: { value: Math.min(this.w, this.h) } },
      vertexShader: `attribute vec4 aDir; uniform float uK, uRes; varying float vA;
        void main(){ vec3 p = position + aDir.xyz * aDir.w * uK * 7.0; vec4 mv = modelViewMatrix * vec4(p,1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(16.0 * aDir.w / max(-mv.z, 1.0) * (uRes/1080.0), 1.0, 14.0); vA = aDir.w; }`,
      fragmentShader: `uniform float uO; varying float vA; void main(){ float d = length(gl_PointCoord-0.5)*2.0; float a = smoothstep(1.0,0.0,d); gl_FragColor = vec4(vec3(1.0,0.72,0.45)*a*a*uO*1.6, 1.0); }`,
    });
    this.burst = new THREE.Points(g, this.burstMat);
    this.burst.frustumCulled = false;
    this.scene.add(this.burst);
  }

  /* R2 ───────────────────────────────────────────────────────────── real chord cards in a helix */
  private buildTunnel() {
    const r = mulberry32(5);
    let n = 0;
    for (let i = 1; i <= 6; i++)
      for (let j = 0; j < 4; j++) {
        const z = -12 - n * 3.9;
        const a = n * 2.39996 + 0.6;
        const rad = 1.9 + r() * 1.1;
        const base = V(AX + Math.cos(a) * rad * (this.portrait ? 0.62 : 1), 0.5 + Math.sin(a) * rad * (this.portrait ? 1.25 : 0.75), z);
        const panel = new UIPanel({
          w: 2.9,
          px: [526, 364],
          radius: 14,
          env: this.env,
          thick: 0.05,
          glow: n % 3 === 0 ? SW.vermilion : undefined,
          draw: (g) => {
            g.save();
            g.beginPath();
            g.roundRect(0, 0, 526, 364, 14);
            g.clip();
            g.drawImage(this.img(`cc_${i}_${j}`), 0, 0, 526, 364);
            g.restore();
          },
        });
        this.scene.add(panel.group);
        this.cards.push({ panel, base, ph: r() * 6.28 });
        n++;
      }
  }

  /* R3 ───────────────────────────────────────────────────────────── logo + app window */
  private buildReveal() {
    this.logo1 = buildSWLogo(this.env, false);
    this.logo1.group.position.set(...LOGO1);
    this.scene.add(this.logo1.group);
    this.halo1 = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: new THREE.Color(SW.vermilionDark), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
    this.halo1.position.set(LOGO1[0], LOGO1[1], LOGO1[2] - 1.2);
    this.scene.add(this.halo1);
    const kl = new THREE.SpotLight(0xffe2cc, 0, 30, 0.6, 0.6, 1.2);
    kl.position.set(LOGO1[0] + 4, LOGO1[1] + 5, LOGO1[2] + 7);
    kl.target = this.logo1.group;
    this.scene.add(kl);
    (this as unknown as { key1: THREE.SpotLight }).key1 = kl;
    this.panel({ imgs: ["win_write_1"], w: 12.5, pos: WIN1, win: [27.6, 29.2, 32.0, 32.02], glow: SW.vermilion });
  }

  /* R4 ───────────────────────────────────────────────────────────── features */
  private buildFeatures() {
    const P = this.portrait;
    const sec = (a: number, b: number) => (t: number) => t;
    void sec;
    // Shot A — Write: genre/mood → Generate on the beat, lock, regenerate
    const seq = ["card_chords_2", "card_chords_3", "card_chords_4", "card_chords_5", "card_locked_0", "card_locked_1"];
    const swaps = [32.0, 32.5, 33.0, 33.5, 34.0, 34.5];
    const idx = (t: number) => {
      let i = 0;
      for (let k = 0; k < swaps.length; k++) if (t >= swaps[k]) i = k;
      return i;
    };
    const clickAt = (t: number) => {
      for (let k = swaps.length - 1; k >= 1; k--) if (t >= swaps[k] - 0.1) return t - (swaps[k] - 0.1);
      return 99;
    };
    const cardA = this.panel({
      imgs: seq,
      w: P ? 6.2 : 7.0,
      pos: add(CA, [0, 0, 0]),
      rot: [0, 0.05, 0],
      win: [31.9, 32.0, 34.95, 35.0],
      frame: idx,
      glow: SW.vermilion,
      extra: (g, t, pw, ph) => {
        // click ripple where the user taps (Generate button, or the lock on chord 2 at 34.0)
        const c = clickAt(t);
        if (c > 0.45) return "";
        const isLock = t >= 33.9 && t < 34.45;
        const x = isLock ? pw * 0.47 : pw * 0.468, y = isLock ? ph * 0.18 : ph * 0.784;
        const e = easeOutCubic(clamp(c / 0.45));
        g.strokeStyle = `rgba(255,248,238,${0.85 * (1 - e)})`;
        g.lineWidth = 6;
        g.beginPath();
        g.arc(x, y, 20 + e * 90, 0, Math.PI * 2);
        g.stroke();
        return "r" + Math.round(c * 60);
      },
    });
    this.cursorParent = cardA;
    this.panel({ imgs: ["learn_tension"], w: 5.6, pos: add(CA, P ? [0.6, 3.6, -2.2] : [5.6, 1.9, -3.2]), rot: [0, P ? -0.1 : -0.42, 0], win: [31.9, 32.6, 34.95, 35.0], glow: SW.dom, enter: [3, 0, -6], extra: (g, t, pw, ph) => {
      // the curve "draws" left to right: mask the unrevealed part
      const k = easeInOutCubic(inv(32.3, 34.2, t));
      g.fillStyle = "#1b1814";
      g.fillRect(pw * (0.02 + 0.97 * k), ph * 0.2, pw, ph * 0.66);
      return k < 1 ? String(Math.round(k * 120)) : "done";
    } });
    this.panel({ imgs: ["learn_chordbychord"], w: 3.6, pos: add(CA, P ? [-1.0, -3.9, -1.5] : [-5.6, 0.6, -2.6]), rot: [0, P ? 0.08 : 0.42, 0], win: [31.9, 32.8, 34.95, 35.0], enter: [-3, 0, -6] });
    this.panel({ imgs: ["card_vibe"], w: 5.2, pos: add(CA, P ? [0.4, -1.4, 3.2] : [0.6, -3.5, -1.2]), rot: [-0.32, 0, 0], win: [31.9, 33.0, 34.95, 35.0], enter: [0, -3, -4] });
    // Shot B — the chord editor sheet + band: drum grid playing, instruments, mixer
    this.panel({ imgs: ["editor"], w: P ? 3.0 : 3.3, pos: add(CB, P ? [-1.8, 1.4, 1.0] : [-3.4, 0.1, 0]), rot: [0, 0.28, 0], win: [34.9, 35.0, 38.45, 38.5], glow: SW.vermilion });
    const dr = (t: number) => Math.floor(((t - 35) / (BEAT / 2)) % 12 + 12) % 12; // eighth-note steps on the grid
    this.panel({ imgs: Array.from({ length: 12 }, (_, i) => `play_drums_${String(i).padStart(2, "0")}`), w: P ? 5.6 : 7.2, pos: add(CB, P ? [0.6, -2.4, 0] : [3.0, 0.4, -1.4]), rot: [0, -0.2, 0], win: [34.9, 35.6, 38.45, 38.5], frame: dr, glow: SW.vermilion, enter: [4, 0, -5] });
    this.panel({ imgs: ["band_instrument"], w: 3.6, pos: add(CB, P ? [1.6, 3.6, -2.5] : [6.9, -2.7, -4]), rot: [0, -0.35, 0], win: [34.9, 36.2, 38.45, 38.5], enter: [3, -2, -6] });
    this.panel({ imgs: ["band_mixer"], w: 6.0, pos: add(CB, P ? [0.2, -5.6, -1.2] : [2.6, -4.0, -0.8]), rot: [-0.25, -0.1, 0], win: [34.9, 36.6, 38.45, 38.5], enter: [0, -3, -4] });
    // Shot C — hear it: the transport playing through the progression, on desktop and phone
    const pw = (t: number) => clamp(Math.floor((t - 38.5) / 0.19), 0, 15);
    this.panel({ imgs: Array.from({ length: 16 }, (_, i) => `play_write_${String(i).padStart(2, "0")}`), w: P ? 7.6 : 11.2, pos: CC, win: [38.45, 38.6, 41.45, 41.5], frame: pw, glow: SW.vermilion, maxPx: 1800 });
    this.panel({ imgs: ["m_write_1"], w: 2.25, pos: add(CC, P ? [-1.9, -4.9, 2.6] : [-6.6, 0.0, 1.6]), rot: [0, 0.42, 0], win: [38.45, 39.3, 41.45, 41.5], radius: 40, enter: [-2, -1, -4] });
    this.panel({ imgs: ["m_learn"], w: 2.25, pos: add(CC, P ? [1.9, -4.9, 2.6] : [6.6, 0.0, 1.6]), rot: [0, -0.42, 0], win: [38.45, 39.7, 41.45, 41.5], radius: 40, enter: [2, -1, -4] });
    // Ring montage — Imagine (vibe) / Compose (chord editor) / Create (band)
    const ring: [string[], number, (t: number) => number][] = [
      [["card_vibe"], 7.2, () => 0],
      [["card_chords_5"], 7.2, () => 0],
      [Array.from({ length: 12 }, (_, i) => `play_drums_${String(i).padStart(2, "0")}`), 6.6, dr],
    ];
    ring.forEach(([imgs, w, fr], i) => {
      const a = (i * 2 * Math.PI) / 3;
      const pos = add(RING, [Math.sin(a) * 7, 0.2, -Math.cos(a) * 7]);
      this.panel({ imgs, w: P ? w * 0.72 : w, pos, rot: [0, -a, 0], win: [41.45, 41.5, 44.98, 45.0], frame: fr, glow: SW.vermilion });
    });
    // animated cursor (pointer) that clicks Generate on the beat
    const cur = canvasTex(128, 128, (g) => {
      g.fillStyle = "#fff8ee";
      g.strokeStyle = "#1c1814";
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(20, 10);
      g.lineTo(20, 104);
      g.lineTo(44, 82);
      g.lineTo(60, 118);
      g.lineTo(78, 110);
      g.lineTo(62, 74);
      g.lineTo(96, 74);
      g.closePath();
      g.stroke();
      g.fill();
    });
    this.cursor = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: cur, transparent: true, toneMapped: false, depthWrite: false }));
    this.cursor.visible = false;
    cardA.group.add(this.cursor);
  }

  /* R5 ───────────────────────────────────────────────────────────── hero (light "manuscript" theme) */
  private buildHero() {
    const P = this.portrait;
    if (P) {
      this.panel({ imgs: ["m_write_1"], w: 3.9, pos: HERO, win: [45.0, 45.4, 52.7, 52.8], radius: 60, maxPx: 1800 });
      this.panel({ imgs: ["light_learn"], w: 7.5, pos: add(HERO, [-1.4, 4.6, -7]), rot: [0, 0.25, 0], win: [45.0, 46.6, 52.7, 52.8] });
      this.panel({ imgs: ["light_band"], w: 7.5, pos: add(HERO, [1.6, -4.8, -8]), rot: [0, -0.25, 0], win: [45.0, 47.0, 52.7, 52.8] });
    } else {
      this.panel({ imgs: ["light_write_1"], w: 12.4, pos: HERO, rot: [0, 0.06, 0], win: [45.0, 45.4, 52.7, 52.8], maxPx: 2000 });
      this.panel({ imgs: ["light_learn"], w: 8.2, pos: add(HERO, [-9.6, 1.4, -8]), rot: [0, 0.42, 0], win: [45.0, 46.6, 52.7, 52.8] });
      this.panel({ imgs: ["light_band"], w: 8.2, pos: add(HERO, [9.8, -0.8, -9]), rot: [0, -0.42, 0], win: [45.0, 47.0, 52.7, 52.8] });
    }
    const k = new THREE.SpotLight(0xffe7cf, 0, 40, 0.7, 0.8, 1.0);
    k.position.set(HERO[0] - 6, HERO[1] + 7, HERO[2] + 9);
    k.target.position.set(...HERO);
    this.scene.add(k, k.target);
    this.heroKey = k;
  }

  /* R6 ───────────────────────────────────────────────────────────── finale */
  private buildFinale() {
    this.logo2 = buildSWLogo(this.env, true);
    this.logo2.group.position.set(...LOGO2);
    this.scene.add(this.logo2.group);
    this.logo2.mirror.position.set(LOGO2[0], LOGO2[1] - 2 * (LOGO2[1] + 1.25), LOGO2[2]);
    this.scene.add(this.logo2.mirror);
    const fc = canvasTex(256, 256, (g) => {
      const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      grd.addColorStop(0, "rgba(255,255,255,0.0)");
      grd.addColorStop(0.35, "rgba(255,255,255,0.35)");
      grd.addColorStop(1, "rgba(255,255,255,1)");
      g.fillStyle = grd;
      g.fillRect(0, 0, 256, 256);
    });
    this.floor2 = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: 0x070608, transparent: true, alphaMap: fc, opacity: 0.0, depthWrite: false }));
    this.floor2.rotation.x = -Math.PI / 2;
    this.floor2.position.set(LOGO2[0], -1.25 + 0.0, LOGO2[2]);
    this.floor2.renderOrder = 2;
    this.scene.add(this.floor2);
    // a soft pool of light on the floor under the logo
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshBasicMaterial({ map: this.glowTex, color: new THREE.Color(SW.vermilionDark), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(LOGO2[0], -1.24, LOGO2[2] + 0.4);
    this.scene.add(pool);
    (this as unknown as { pool: THREE.Mesh }).pool = pool;
    this.halo2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: new THREE.Color(SW.vermilionDark), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
    this.halo2.position.set(LOGO2[0], LOGO2[1], LOGO2[2] - 1.5);
    this.scene.add(this.halo2);
    const k = new THREE.SpotLight(0xffe2cc, 0, 30, 0.55, 0.7, 1.1);
    k.position.set(LOGO2[0] + 3.5, LOGO2[1] + 6, LOGO2[2] + 6);
    k.target = this.logo2.group;
    this.scene.add(k);
    this.key2 = k;
  }

  /* ─────────────────────────────────────────────────────────────── per-frame update ── */
  update = (t: number) => {
    let rig = this.rigs[0].rig;
    for (const r of this.rigs) if (t >= r.t0) rig = r.rig;
    rig.apply(this.camera, t);
    const f = this.fovScale(this.camera.fov);
    if (Math.abs(this.camera.fov - f) > 1e-4) {
      this.camera.fov = f;
      this.camera.updateProjectionMatrix();
    }
    const fk = Math.round(t * FPS);
    const newFrame = fk !== this.lastPaint;

    // R1 staff + notes
    // gone by 15.5 s: the camera passes through the staff plane (z = 0, top line at y 0.54) at ~15.75 s
    const staffO = smooth(inv(0.0, 1.6, t)) * (1 - smooth(inv(14.4, 15.5, t)));
    this.staff.forEach((m, i) => {
      (m.material as THREE.MeshBasicMaterial).opacity = staffO * 0.55;
      m.visible = staffO > 0.003;
      m.position.y = -0.5 + i * 0.26 + Math.sin(t * 0.5 + i) * 0.004;
    });
    this.notes.forEach((n) => {
      const k = inv(n.at - 0.05, n.at + 0.55, t);
      const fade = 1 - smooth(inv(14.4, 15.5, t));
      const mat = n.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = smooth(clamp(k * 3)) * fade;
      n.mesh.visible = mat.opacity > 0.003;
      const s = easeOutBack(k, 2.2);
      n.mesh.scale.setScalar(Math.max(0.001, s));
      n.mesh.position.set(n.base.x, n.base.y + (1 - easeOutExpo(k)) * 0.35 + Math.sin(t * 0.7 + n.at) * 0.02, n.base.z);
      const fl = pulse(t, n.at + 0.05, 0.22) * 0.9 + 0.12 * smooth(inv(n.at, n.at + 0.5, t)) * fade;
      const flm = n.flare.material as THREE.SpriteMaterial;
      flm.opacity = fl;
      n.flare.visible = fl > 0.003;
      n.flare.scale.setScalar(0.9 + pulse(t, n.at + 0.05, 0.3) * 1.8);
    });
    this.glyphs.forEach((g, i) => {
      const o = win(t, 0.8 + (i % 6) * 0.9, 3.5 + (i % 6) * 0.9, 14.0, 16.0) * 0.22;
      (g.m.material as THREE.MeshBasicMaterial).opacity = o;
      g.m.visible = o > 0.003;
      g.m.position.set(g.base.x + wobble(t * 0.2, g.ph) * 0.3, g.base.y + t * 0.03 + wobble(t * 0.25, g.ph + 3) * 0.2, g.base.z);
    });
    const bk = inv(H.idea, H.idea + 2.2, t);
    this.burstMat.uniforms.uK.value = easeOutCubic(bk);
    this.burstMat.uniforms.uO.value = (1 - bk) * (t >= H.idea ? 1 : 0);
    this.burst.visible = t >= H.idea && bk < 1;
    const rollO = smooth(inv(H.idea + 0.2, 10.0, t)) * (1 - smooth(inv(15.4, 16.1, t)));
    (this.rollGrid.material as THREE.MeshBasicMaterial).opacity = rollO * 0.9;
    this.rollGrid.visible = rollO > 0.003;
    const phx = 2.0 + 12.8 * clamp((t - (H.idea + 0.5)) / (16 * BEAT));
    this.playhead.position.x = phx;
    (this.playhead.material as THREE.MeshBasicMaterial).opacity = rollO * (t > H.idea + 0.4 ? 1 : 0);
    this.playhead.visible = rollO > 0.01 && t > H.idea + 0.4;
    this.blocks.forEach((b) => {
      const k = inv(b.at, b.at + 0.45, t);
      const e = easeOutBack(k, 1.6);
      b.mat.opacity = smooth(clamp(k * 2.5)) * (1 - smooth(inv(15.4, 16.1, t)));
      b.m.visible = b.mat.opacity > 0.003;
      b.m.position.set(b.base.x, b.base.y + (1 - e) * -0.6, b.base.z + (1 - e) * 1.5);
      const hit = phx >= b.x && phx <= b.x + 2.9;
      b.mat.emissiveIntensity = 0.16 + (hit ? 0.75 : 0) + 0.8 * pulse(t, b.at + 0.05, 0.12);
    });

    // R2 tunnel cards
    this.cards.forEach((c, i) => {
      const z = c.base.z;
      const camZ = this.camera.position.z;
      const ahead = camZ - z; // >0 while the card is in front of the camera
      const o = smooth(inv(-2, 10, ahead)) * smooth(inv(70, 40, ahead)) * win(t, 15.4, 16.6, 24.2, 25.0);
      const spin = Math.sin(t * 0.9 + c.ph) * 0.25;
      c.panel.group.position.set(c.base.x + wobble(t * 0.4, c.ph) * 0.15, c.base.y + wobble(t * 0.35, c.ph + 2) * 0.15, z);
      const tow = Math.atan2(AX - c.base.x, 6) * 0.9;
      c.panel.group.rotation.set(wobble(t * 0.3, c.ph + 4) * 0.1, tow + spin, (i % 2 ? 1 : -1) * 0.12);
      if (o > 0.003) c.panel.paint(t);
      c.panel.setOpacity(o);
    });

    // R3 logo reveal
    const rv = H.reveal;
    const lk = easeOutExpo(inv(rv - 0.05, rv + 1.4, t));
    const lvis = t > 24.0 && t < 31.6;
    this.logo1.group.visible = lvis;
    this.logo1.group.rotation.set(0.12 * (1 - lk), -1.1 * (1 - lk) + Math.sin(t * 0.6) * 0.04, -0.15 * (1 - lk));
    this.logo1.group.scale.setScalar(0.75 + 0.25 * lk);
    this.logo1.bodyMat.emissiveIntensity = 0.05 + 0.9 * pulse(t, rv + 0.05, 0.25) + 0.12 * lk;
    this.logo1.face.color.setScalar(0.08 + 1.25 * lk + 1.2 * pulse(t, rv + 0.05, 0.2));
    const key1 = (this as unknown as { key1: THREE.SpotLight }).key1;
    key1.intensity = 180 * smooth(inv(rv - 0.1, rv + 0.6, t)) * (t < 31.6 ? 1 : 0) + 15 * smooth(inv(24.5, 26, t));
    const h1 = (0.12 * smooth(inv(25.0, rv, t)) + 0.9 * pulse(t, rv + 0.08, 0.35) + 0.25 * lk) * (1 - smooth(inv(29.8, 31.0, t)));
    (this.halo1.material as THREE.SpriteMaterial).opacity = h1;
    this.halo1.visible = h1 > 0.003 && lvis;
    this.halo1.scale.setScalar(9 + 8 * pulse(t, rv + 0.1, 0.5));

    // R4 cursor: glides to the Generate button and taps on each swap beat
    if (this.cursorParent) {
      const p = this.cursorParent;
      const on = t > 32.2 && t < 34.9;
      this.cursor.visible = on;
      if (on) {
        const W = p.w, Hh = p.h;
        const tgtLock = t >= 33.62 && t < 34.25;
        const tx = tgtLock ? -W / 2 + W * 0.47 : -W / 2 + W * 0.468;
        const ty = tgtLock ? Hh / 2 - Hh * 0.18 : Hh / 2 - Hh * 0.784;
        const k2 = easeOutCubic(inv(32.2, 32.6, t));
        const x = tx + (1 - k2) * 1.6 + 0.16 + wobble(t * 1.3, 8) * 0.03;
        const y = ty - (1 - k2) * 1.0 - 0.14 + wobble(t * 1.1, 9) * 0.03;
        let press = 0;
        for (const s of [32.5, 33.0, 33.5, 34.0, 34.5]) press = Math.max(press, pulse(t, s - 0.1, 0.06));
        this.cursor.position.set(x, y, 0.08);
        this.cursor.scale.setScalar(1 - press * 0.18);
        (this.cursor.material as THREE.MeshBasicMaterial).opacity = smooth(inv(32.2, 32.4, t)) * (1 - smooth(inv(34.75, 34.9, t)));
      }
    }

    // all floating panels
    for (const s of this.shown) {
      const [a, b, c, d] = s.win;
      const o = win(t, a, b, c, d);
      const k = easeOutExpo(inv(a, b + 0.6, t));
      const e = s.enter ?? [0, 0, 0];
      const out = 1 - k;
      s.panel.group.position.set(s.base.x + e[0] * out, s.base.y + e[1] * out + Math.sin(t * 0.8 + s.bob) * 0.06, s.base.z + e[2] * out);
      s.panel.group.rotation.set(s.rot[0] + Math.sin(t * 0.55 + s.bob) * 0.012, s.rot[1] + Math.sin(t * 0.45 + s.bob) * 0.018 + (e[0] ? -Math.sign(e[0]) * out * 0.5 : 0), s.rot[2]);
      if (o > 0.003) {
        const key = s.key(t);
        const sk = (s as Shown & { lastKey?: string }).lastKey;
        if (newFrame && key !== sk) {
          s.panel.paint(t, true);
          (s as Shown & { lastKey?: string }).lastKey = key;
        }
      }
      s.panel.setOpacity(o);
    }

    // R5 hero key light
    this.heroKey.intensity = 220 * smooth(inv(45.3, 46.6, t)) * (t < 52.8 ? 1 : 0);

    // R6 finale
    const fn = H.final;
    const vis2 = t > 52.6;
    this.logo2.group.visible = vis2;
    this.logo2.mirror.visible = vis2;
    const fk2 = easeOutExpo(inv(fn - 0.02, fn + 1.2, t));
    const lift = easeInOutCubic(inv(fn + 0.6, fn + 1.8, t)) * 0.55;
    this.logo2.group.position.set(LOGO2[0], LOGO2[1] + lift, LOGO2[2]);
    this.logo2.mirror.position.set(LOGO2[0], -1.25 - (LOGO2[1] + lift + 1.25), LOGO2[2]);
    const yaw = -0.5 * (1 - smooth(inv(52.8, fn, t))) + 0.5 * pulse(t, fn, 0.0001) + Math.sin(t * 0.5) * 0.03 * fk2;
    this.logo2.group.rotation.set(0, yaw, 0);
    this.logo2.mirror.rotation.set(0, yaw, 0);
    const kick = pulse(t, fn + 0.08, 0.1);
    this.logo2.group.scale.setScalar(1 + 0.06 * kick);
    this.logo2.bodyMat.emissiveIntensity = 0.02 + 1.1 * pulse(t, fn + 0.05, 0.22) + 0.1 * fk2;
    this.logo2.face.color.setScalar(0.05 + 0.25 * smooth(inv(52.8, fn, t)) + 1.1 * fk2 + 1.4 * pulse(t, fn + 0.05, 0.2));
    this.key2.intensity = 25 * smooth(inv(52.8, 54.5, t)) + 190 * smooth(inv(fn - 0.05, fn + 0.3, t));
    (this.floor2.material as THREE.MeshBasicMaterial).opacity = vis2 ? 0.94 : 0;
    this.floor2.visible = vis2;
    const pool = (this as unknown as { pool: THREE.Mesh }).pool;
    (pool.material as THREE.MeshBasicMaterial).opacity = (0.06 * smooth(inv(52.8, 55, t)) + 0.5 * fk2 + 0.6 * pulse(t, fn + 0.1, 0.3)) * (vis2 ? 1 : 0);
    pool.visible = vis2;
    const h2 = 0.05 * smooth(inv(52.8, 55, t)) + 1.0 * pulse(t, fn + 0.08, 0.32) + 0.2 * fk2;
    (this.halo2.material as THREE.SpriteMaterial).opacity = h2 * (vis2 ? 1 : 0);
    this.halo2.visible = vis2;
    this.halo2.position.y = LOGO2[1] + lift;
    this.halo2.scale.setScalar(8 + 10 * pulse(t, fn + 0.1, 0.5));

    for (const m of this.dust) m.uniforms.uTime.value = t;
    this.lastPaint = fk;
  };

  /* ─────────────────────────────────────────────────────────────── grade ── */
  grade = (t: number): GradeParams => {
    const P = (c: number, w: number) => pulse(t, c, w);
    // hard drop to black at the music cut, fade up on the hero; short dip between hero and finale
    const fade =
      smooth(inv(0.0, 0.9, t)) *
      (t >= H.drop && t < H.drop + 0.35 ? 0 : 1) *
      (t >= H.drop + 0.35 && t < 47 ? smooth(inv(H.drop + 0.35, 46.6, t)) : 1) *
      (1 - win(t, 52.45, 52.75, 52.8, 53.4)) *
      (1 - smooth(inv(59.75, 60.0, t)));
    // depth of field: focus follows the hero subject per region
    let focusPt: THREE.Vector3 | null = null;
    let ap = 0;
    if (t > 32 && t < 41.5) {
      focusPt = V(...(t < 35 ? CA : t < 38.5 ? add(CB, this.portrait ? [0, 0, 0] : [-1.0, 0, 0]) : CC));
      ap = 9;
    } else if (t > 45 && t < 52.8) {
      focusPt = V(...HERO);
      ap = 16;
    } else if (t >= 52.8) {
      focusPt = V(...LOGO2);
      ap = 7;
    }
    const focus = focusPt ? viewDepth(this.camera, focusPt) : 10;
    return {
      fade,
      flash: 1.1 * P(H.idea + 0.02, 0.05) + 1.5 * P(H.reveal + 0.02, 0.06) + 0.5 * P(32.0, 0.04) + 0.35 * (P(41.5, 0.04) + P(42.5, 0.04) + P(43.5, 0.04)) + 1.8 * P(H.final + 0.02, 0.07),
      exposure: (1 + 0.1 * smooth(inv(16, 24, t)) * (t < 25 ? 1 : 0)) * (1 - 0.62 * win(t, 50.2, 50.8, 52.4, 52.8)),
      aberr: 0.008 + 0.045 * (P(H.idea, 0.15) + P(H.reveal, 0.2) + P(H.final, 0.22)) + 0.03 * smooth(inv(20, 23.6, t)) * (t < 25 ? 1 : 0),
      vignette: 0.45,
      grain: 0.016,
      focus,
      aperture: ap,
      bloom: 0.5 + 0.25 * P(H.reveal, 0.6) + 0.3 * smooth(inv(H.final - 0.2, H.final + 0.5, t)),
    };
  };

  dispose() {
    this.scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose?.());
  }
}

/** Run a panel's `extra` painter against a throwaway context to get its state key (cheap: it only draws a ring/mask). */
const probeCanvas = typeof document !== "undefined" ? document.createElement("canvas").getContext("2d") : null;
function probeKey(fn: (g: CanvasRenderingContext2D, t: number, pw: number, ph: number) => string | void, t: number) {
  if (!probeCanvas) return "";
  return (fn(probeCanvas, t, 1, 1) as string) ?? "";
}
void easeInCubic;
