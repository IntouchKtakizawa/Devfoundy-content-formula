import * as THREE from "three";
import type { GradeParams } from "../../../../components/core/pipeline";
import { mulberry32 } from "../../../../components/core/math";

/** Everything a chapter needs from the world. */
export type Ctx = {
  env: THREE.Texture;
  glow: THREE.Texture;
  /** output height / 1080: scales every pixel-sized quantity so 4K matches 1080p composition */
  Q: number;
  W: number;
  H: number;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
};

export interface Chapter {
  /** inclusive start, exclusive end (seconds) */
  a: number;
  b: number;
  group: THREE.Group;
  /** pose the chapter AND the camera for global time t. Pure function of t. */
  update(t: number): void;
  /** optional grade contribution (mutates the base grade) */
  grade?(t: number, g: GradeParams): void;
  load?(): Promise<void>;
  dispose(): void;
}

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ───────────────────────────────────────────────────────── additive point clouds (shader driven)

export type CloudUniforms = {
  uTime: { value: number };
  uMix: { value: number };
  uSize: { value: number };
  uScale: { value: number };
  uOpacity: { value: number };
  uGain: { value: number };
  uPull: { value: number };
  uSwirl: { value: number };
  uReveal: { value: number };
  uRevealEdge: { value: number };
  uFog: { value: number };
  uCenter: { value: THREE.Vector3 };
  uColA: { value: THREE.Color };
  uColB: { value: THREE.Color };
  uMinPx: { value: number };
  uMaxPx: { value: number };
};

/**
 * One draw call, tens of thousands of points, all motion in the vertex shader (uniforms only), so a frame costs
 * the same however many sub-samples are rendered. A -> B morph with per-point stagger, swirl while in transit,
 * radial reveal, and a spiral collapse toward a centre.
 */
export function makeCloud(o: {
  pos: Float32Array;
  target?: Float32Array;
  seed: number;
  size: number;
  colA: string;
  colB: string;
  Q: number;
  fog?: number;
  reveal?: number;
}) {
  const n = o.pos.length / 3;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(o.pos, 3));
  geo.setAttribute("aB", new THREE.BufferAttribute(o.target ?? o.pos, 3));
  const rnd = mulberry32(o.seed);
  const R = new Float32Array(n * 4);
  for (let i = 0; i < R.length; i++) R[i] = rnd();
  geo.setAttribute("aR", new THREE.BufferAttribute(R, 4));
  const uniforms: CloudUniforms = {
    uTime: { value: 0 },
    uMix: { value: 0 },
    uSize: { value: o.size },
    uScale: { value: o.Q },
    uOpacity: { value: 1 },
    uGain: { value: 3.2 },
    uPull: { value: 0 },
    uSwirl: { value: 0 },
    uReveal: { value: o.reveal ?? 1e6 },
    uRevealEdge: { value: 8 },
    uFog: { value: o.fog ?? 0 },
    uCenter: { value: new THREE.Vector3() },
    uColA: { value: new THREE.Color(o.colA) },
    uColB: { value: new THREE.Color(o.colB) },
    uMinPx: { value: 1.9 * o.Q },
    uMaxPx: { value: 22 * o.Q },
  };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: uniforms as unknown as Record<string, THREE.IUniform>,
    vertexShader: /* glsl */ `
      attribute vec3 aB; attribute vec4 aR;
      uniform float uTime, uMix, uSize, uScale, uPull, uSwirl, uReveal, uRevealEdge, uFog, uMinPx, uMaxPx;
      uniform vec3 uCenter, uColA, uColB;
      varying vec3 vC; varying float vA;
      void main(){
        float m = clamp((uMix - aR.x * 0.4) / 0.6, 0.0, 1.0);
        m = m * m * (3.0 - 2.0 * m);
        vec3 p = mix(position, aB, m);
        float tr = sin(m * 3.14159265);
        p += vec3(sin(aR.y * 37.0 + uTime * 1.3), cos(aR.z * 41.0 + uTime * 1.1), sin(aR.w * 29.0 + uTime * 0.9)) * tr * uSwirl;
        float rv = smoothstep(uReveal, uReveal - uRevealEdge, length(position - uCenter));
        vec3 d = p - uCenter;
        float k = clamp(uPull * (0.7 + 0.3 * aR.x), 0.0, 1.0);
        float ang = k * k * 7.0 * (0.5 + aR.y);
        float cs = cos(ang), sn = sin(ang);
        d.xz = vec2(d.x * cs - d.z * sn, d.x * sn + d.z * cs);
        d *= 1.0 - pow(k, 1.5);
        p = uCenter + d;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float dist = max(-mv.z, 0.5);
        float tw = 0.55 + 0.45 * sin(uTime * (1.0 + aR.w * 2.5) + aR.x * 60.0);
        gl_PointSize = clamp(uSize * (0.4 + aR.z) * 14.0 / max(dist, 2.0) * uScale * (0.35 + 0.65 * rv), uMinPx, uMaxPx);
        vA = tw * (0.25 + aR.y * 0.75) * rv * exp(-dist * uFog) * smoothstep(0.2, 2.0, dist);
        vC = mix(uColA, uColB, aR.w);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacity, uGain; varying vec3 vC; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.0, d); a *= a;
        gl_FragColor = vec4(vC * a * vA * uOpacity * uGain, 1.0);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, mat, u: uniforms, count: n };
}

// ───────────────────────────────────────────────────────── ballistic spark bursts

export function makeBurst(o: { count: number; speed: number; size: number; colA: string; colB: string; seed: number; Q: number; drag?: number; grav?: number; life?: number }) {
  const rnd = mulberry32(o.seed);
  const V3 = new Float32Array(o.count * 3);
  const P = new Float32Array(o.count * 3);
  const R = new Float32Array(o.count * 4);
  for (let i = 0; i < o.count; i++) {
    const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const sp = o.speed * (0.15 + Math.pow(rnd(), 0.6) * 0.85);
    V3.set([s * Math.cos(th) * sp, u * sp, s * Math.sin(th) * sp], i * 3);
    R.set([rnd(), rnd(), rnd(), rnd()], i * 4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(P, 3));
  geo.setAttribute("aV", new THREE.BufferAttribute(V3, 3));
  geo.setAttribute("aR", new THREE.BufferAttribute(R, 4));
  const uniforms = {
    uT: { value: -1 },
    uSize: { value: o.size },
    uScale: { value: o.Q },
    uOpacity: { value: 1 },
    uDrag: { value: o.drag ?? 1.4 },
    uGrav: { value: o.grav ?? 0 },
    uLife: { value: o.life ?? 3.5 },
    uOrigin: { value: new THREE.Vector3() },
    uColA: { value: new THREE.Color(o.colA) },
    uColB: { value: new THREE.Color(o.colB) },
  };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec3 aV; attribute vec4 aR;
      uniform float uT, uSize, uScale, uDrag, uGrav, uLife; uniform vec3 uOrigin, uColA, uColB;
      varying vec3 vC; varying float vA;
      void main(){
        float tau = max(uT, 0.0);
        float life = uLife * (0.5 + aR.x * 0.5);
        float f = clamp(tau / life, 0.0, 1.0);
        vec3 p = uOrigin + aV * (1.0 - exp(-uDrag * tau)) / uDrag + vec3(0.0, -uGrav * tau * tau * 0.5, 0.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uSize * (0.5 + aR.y) * 40.0 / max(-mv.z, 1.5) * uScale * (1.0 - f * 0.7), 1.2 * uScale, 26.0 * uScale);
        vA = (uT > 0.0 ? 1.0 : 0.0) * (1.0 - f) * (1.0 - f) * smoothstep(0.0, 0.03, tau);
        vC = mix(uColA, uColB, aR.z);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacity; varying vec3 vC; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.0, d); a *= a;
        gl_FragColor = vec4(vC * a * vA * uOpacity * 2.0, 1.0);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, mat, u: uniforms };
}

// ───────────────────────────────────────────────────────── sampling helpers

/** Points sampled from rendered text (deterministic), centred on the origin, `worldW` units wide. */
export function sampleText(text: string, font: (px: number) => string, count: number, worldW: number, seed: number, cw = 2048, ch = 512): Float32Array {
  const c = document.createElement("canvas");
  c.width = cw;
  c.height = ch;
  const g = c.getContext("2d")!;
  let px = ch * 0.7;
  g.font = font(px);
  const w = g.measureText(text).width;
  if (w > cw * 0.94) px *= (cw * 0.94) / w;
  g.font = font(px);
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, cw / 2, ch / 2);
  const data = g.getImageData(0, 0, cw, ch).data;
  const hits: number[] = [];
  for (let y = 0; y < ch; y += 2) for (let x = 0; x < cw; x += 2) if (data[(y * cw + x) * 4 + 3] > 128) hits.push(x, y);
  const rnd = mulberry32(seed);
  const out = new Float32Array(count * 3);
  const m = hits.length / 2;
  for (let i = 0; i < count; i++) {
    const k = Math.floor(rnd() * m) * 2;
    out[i * 3] = (hits[k] / cw - 0.5) * worldW;
    out[i * 3 + 1] = -(hits[k + 1] / ch - 0.5) * worldW * (ch / cw);
    out[i * 3 + 2] = (rnd() - 0.5) * 0.5;
  }
  return out;
}

export function fibSphere(count: number, radius: number, jitter = 0, seed = 1): Float32Array {
  const rnd = mulberry32(seed);
  const out = new Float32Array(count * 3);
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = ga * i;
    const rr = radius * (1 + (rnd() - 0.5) * jitter);
    out.set([Math.cos(th) * r * rr, y * rr, Math.sin(th) * r * rr], i * 3);
  }
  return out;
}

/** Random point in a ball (uniform), deterministic. */
export function ballPoint(rnd: () => number, radius: number): [number, number, number] {
  const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u), r = radius * Math.cbrt(rnd());
  return [s * Math.cos(th) * r, u * r, s * Math.sin(th) * r];
}

/** Canvas-rendered text sprite (additive, unlit): faint "mathematical" annotations etc. */
export function makeTextSprite(text: string, font: string, color: string, scale: number, opacity: number) {
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 40;
  c.width = w;
  c.height = 120;
  g.font = font;
  g.fillStyle = color;
  g.textBaseline = "middle";
  g.fillText(text, 20, 62);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sp.scale.set((w / 120) * scale, scale, 1);
  return sp;
}

/** Soft ring sprite texture for shockwaves. */
export function ringTexture(size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(size / 2, size / 2, size * 0.3, size / 2, size / 2, size / 2);
  gr.addColorStop(0, "rgba(255,255,255,0)");
  gr.addColorStop(0.78, "rgba(255,255,255,0.0)");
  gr.addColorStop(0.9, "rgba(255,255,255,1)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function disposeGroup(g: THREE.Object3D) {
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else mat?.dispose();
  });
}
