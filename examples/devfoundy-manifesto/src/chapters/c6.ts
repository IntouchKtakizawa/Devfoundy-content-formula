import * as THREE from "three";
import { C, FONT_SANS } from "../../../../components/brand/tokens";
import { CameraRig, CamKey } from "../../../../components/core/camera";
import { buildMarkStage } from "../../../../components/scene/markStage";
import { easeOutCubic, easeOutExpo, inv, smooth } from "../../../../components/core/math";
import { CH } from "../config";
import { Chapter, Ctx, disposeGroup, makeBurst, makeCloud, ringTexture, sampleText } from "./shared";

/**
 * 06 · THE MANIFESTO (140–160 s).
 * One orange point (the end of chapter 5) opens into a dark stage. Two lines are burned into the space in-world,
 * dissolve into particles that spiral to the centre, and those particles assemble the real procedural DevFoundy
 * mark, which lands on the bar line at 152.5 s. The last 7 s are a held, resolved hero shot.
 */
const T0 = 140;
const T_L1 = 142.5; // THE FUTURE IS BUILT.
const T_L2 = 146.25; // NOT PREDICTED.
const T_DISS = 149.0; // text -> particles
const T_PULL = 149.4; // particles spiral in
const T_PULL_END = 152.3;
const T_LOGO = 150.2; // logo assembly starts
const T_HIT = 152.5; // impact

const TEXT_W = 22;
const Y1 = 1.9;
const Y2 = -1.7;

const BURN_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const BURN_FRAG = /* glsl */ `
uniform sampler2D uMap; uniform vec3 uColor, uEdge; uniform float uBurn, uOpacity, uGlow;
varying vec2 vUv;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
void main(){
  float a = texture2D(uMap, vUv).a;
  // reveal front sweeps left to right with a noisy edge; uBurn 0..1
  float field = vUv.x * 0.78 + n(vUv * vec2(9.0, 3.0)) * 0.22 + n(vUv * vec2(40.0, 12.0)) * 0.04;
  float k = uBurn * 1.12 - field;
  float shown = smoothstep(0.0, 0.05, k);
  float edge = smoothstep(0.0, 0.02, k) * (1.0 - smoothstep(0.02, 0.12, k));
  vec3 col = uColor * shown + uEdge * edge * 2.6 + uColor * uGlow * 0.35;
  gl_FragColor = vec4(col * a * uOpacity, 1.0);
}`;

function textTexture(text: string) {
  const cw = 2048, ch = 512;
  const c = document.createElement("canvas");
  c.width = cw;
  c.height = ch;
  const g = c.getContext("2d")!;
  let px = ch * 0.7;
  g.font = `800 ${px}px ${FONT_SANS}`;
  const w = g.measureText(text).width;
  if (w > cw * 0.94) px *= (cw * 0.94) / w;
  g.font = `800 ${px}px ${FONT_SANS}`;
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, cw / 2, ch / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  return tex;
}

export function buildC6(ctx: Ctx): Chapter {
  const { Q } = ctx;
  const a = CH[5].a, b = CH[5].b;
  const group = new THREE.Group();

  // ── the stage (real brand mark, floor, dust, light shafts)
  const stage = buildMarkStage({ env: ctx.env, glow: ctx.glow, z: 0, floorLen: 90, seed: 606 });
  group.add(stage.group);
  const dustQ = [...stage.dustMats];

  // ── the point that opens the film
  const seed = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.glow, color: new THREE.Color(C.orange), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  seed.position.set(0, 0.3, 0);
  group.add(seed);
  const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTexture(), color: new THREE.Color(C.cream), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  ring.position.set(0, 0.3, 0);
  group.add(ring);
  const ring2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTexture(), color: new THREE.Color(C.orange), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  ring2.position.set(0, 0.3, 0);
  group.add(ring2);

  // ── in-world text (burn reveal), then the same glyphs as particles
  const mkLine = (text: string, y: number, color: string, edge: string) => {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: BURN_VERT,
      fragmentShader: BURN_FRAG,
      uniforms: {
        uMap: { value: textTexture(text) },
        uColor: { value: new THREE.Color(color) },
        uEdge: { value: new THREE.Color(edge) },
        uBurn: { value: 0 },
        uOpacity: { value: 1 },
        uGlow: { value: 0 },
      },
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(TEXT_W, TEXT_W / 4), mat);
    m.position.set(0, y, 0);
    group.add(m);
    return mat;
  };
  const m1 = mkLine("THE FUTURE IS BUILT.", Y1, C.cream, C.orange);
  const m2 = mkLine("NOT PREDICTED.", Y2, C.orange, C.cream);
  m2.uniforms.uColor.value.multiplyScalar(1.7);

  const font = (px: number) => `800 ${px}px ${FONT_SANS}`;
  const p1 = sampleText("THE FUTURE IS BUILT.", font, 26000, TEXT_W, 61);
  const p2 = sampleText("NOT PREDICTED.", font, 22000, TEXT_W, 62);
  for (let i = 0; i < p1.length; i += 3) p1[i + 1] += Y1;
  for (let i = 0; i < p2.length; i += 3) p2[i + 1] += Y2;
  const tp = new Float32Array(p1.length + p2.length);
  tp.set(p1, 0);
  tp.set(p2, p1.length);
  const cloud = makeCloud({ pos: tp, seed: 63, size: 2.6, colA: C.cream, colB: C.orange, Q });
  cloud.u.uGain.value = 2.4;
  cloud.u.uCenter.value.set(0, 0.3, 0);
  cloud.u.uOpacity.value = 0;
  cloud.u.uSwirl.value = 0;
  cloud.u.uMinPx.value = 1.6 * Q;
  group.add(cloud.points);

  // ── logo impact
  const burst = makeBurst({ count: 2600, speed: 15, size: 2.4, colA: C.orange, colB: C.cream, seed: 64, Q, drag: 1.6, life: 3.2 });
  burst.u.uOrigin.value.set(0, 0.3, 0.5);
  group.add(burst.points);
  const hitLight = new THREE.PointLight(0xffb89a, 0, 40, 1.4);
  hitLight.position.set(0, 1.2, 6);
  group.add(hitLight);
  const wave = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTexture(), color: new THREE.Color(C.cream), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  wave.position.set(0, 0.3, 0.6);
  group.add(wave);
  const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.glow, color: new THREE.Color(C.orange), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  flare.position.set(0, 0.3, 0.4);
  group.add(flare);

  // ── camera: starts exactly where chapter 5 ends, holds for the text, then pushes in onto the mark
  const keys: CamKey[] = [
    { t: T0, p: [0, 0.3, 30], l: [0, 0.3, 0], fov: 30, roll: 0, v: 0 },
    { t: 144, p: [0.6, 0.5, 29], l: [0, 0.5, 0], fov: 30, roll: 0.004 },
    { t: 148.5, p: [-0.5, 0.7, 26.5], l: [0, 0.4, 0], fov: 30, roll: -0.004 },
    { t: 151.2, p: [0, 0.8, 19], l: [0, 0.3, 0], fov: 29 },
    { t: 153.2, p: [0.5, 0.9, 15.5], l: [0, 0.3, 0], fov: 30, roll: 0.006 },
    { t: 156.5, p: [-0.4, 1.0, 14], l: [0, 0.3, 0], fov: 30, roll: -0.004 },
    { t: 160, p: [0, 0.9, 13], l: [0, 0.3, 0], fov: 30, roll: 0, v: 0 },
  ];
  const rig = new CameraRig(keys);

  const update = (t: number) => {
    rig.apply(ctx.camera, t);
    for (const m of dustQ) {
      m.uniforms.uTime.value = t;
      m.uniforms.uRes.value = ctx.H;
    }
    // the orange point: appears hot, relaxes, then a first ring opens the stage
    const s0 = t - T0;
    const pointA = 1 - smooth(inv(T0 + 0.1, T0 + 1.8, t));
    seed.material.opacity = 0.95 * pointA;
    seed.scale.setScalar(0.6 + 1.5 * easeOutCubic(inv(T0, T0 + 1.8, t)));
    const rr = inv(T0 + 0.05, T0 + 2.2, t);
    ring.visible = rr > 0 && rr < 1;
    ring.material.opacity = 0.7 * (1 - rr);
    ring.scale.setScalar(2 + 34 * easeOutExpo(rr));
    ring2.visible = false;

    // text lines
    const b1 = smooth(inv(T_L1, T_L1 + 2.2, t));
    const b2 = smooth(inv(T_L2, T_L2 + 1.9, t));
    const diss = smooth(inv(T_DISS, T_DISS + 0.45, t));
    m1.uniforms.uBurn.value = b1;
    m2.uniforms.uBurn.value = b2;
    m1.uniforms.uOpacity.value = 1 - diss;
    m2.uniforms.uOpacity.value = 1 - diss;
    // a soft breathing swell once a line has landed
    m1.uniforms.uGlow.value = smooth(inv(T_L1 + 2, T_L1 + 3, t)) * (0.7 + 0.3 * Math.sin(t * 2.2));
    m2.uniforms.uGlow.value = smooth(inv(T_L2 + 1.8, T_L2 + 2.8, t)) * (0.7 + 0.3 * Math.sin(t * 2.2 + 1));
    (m1 as unknown as THREE.Material).visible = t >= T_L1 - 0.05 && t < T_DISS + 0.6;
    (m2 as unknown as THREE.Material).visible = t >= T_L2 - 0.05 && t < T_DISS + 0.6;

    // particles take over from the glyphs, spiral to the centre
    cloud.u.uTime.value = t;
    cloud.u.uOpacity.value = diss * (1 - smooth(inv(T_PULL_END - 0.5, T_PULL_END + 0.15, t)));
    cloud.u.uPull.value = Math.pow(inv(T_PULL, T_PULL_END, t), 1.35);
    cloud.points.visible = t >= T_DISS - 0.05 && t < T_PULL_END + 0.3;

    // the mark
    const asm = inv(T_LOGO, T_HIT - 0.04, t);
    const open = 0;
    const sw = inv(T_HIT + 0.3, T_HIT + 3.4, t);
    const hitD = t - T_HIT;
    const halo = (0.18 * smooth(inv(T_LOGO, T_HIT, t)) + (hitD >= 0 ? 0.55 * Math.exp(-hitD * 0.9) : 0)) * (t < T_LOGO ? 0 : 1) + 0.12 * smooth(inv(T_HIT + 1, T_HIT + 3, t));
    stage.set(t, {
      visible: true,
      assemble: asm,
      open,
      shimmer: smooth(inv(T_HIT + 0.5, T_HIT + 2.5, t)),
      sweep: sw > 0 && sw < 1 ? sw : -1,
      halo,
      haloScale: 14 + 4 * Math.sin(t * 0.7),
      shafts: smooth(inv(T_HIT, T_HIT + 2.5, t)) * (0.7 + 0.3 * smooth(inv(T_HIT + 3, T_HIT + 6, t))),
      floor: smooth(inv(T0 + 1.5, T0 + 4, t)),
    });

    // impact
    const bt = Math.max(0, hitD);
    burst.u.uT.value = hitD >= 0 ? hitD : -1;
    burst.points.visible = hitD >= -0.02 && hitD < 3.4;
    hitLight.intensity = hitD >= -0.04 ? 260 * Math.exp(-bt * 2.6) * (hitD < 0 ? 1 + hitD / 0.04 : 1) : 0;
    const wv = inv(T_HIT, T_HIT + 1.6, t);
    wave.visible = wv > 0 && wv < 1;
    wave.material.opacity = 0.8 * (1 - wv);
    wave.scale.setScalar(2 + 30 * easeOutExpo(wv));
    const fl = hitD >= 0 ? Math.exp(-hitD * 3.2) : 0;
    flare.visible = fl > 0.003;
    flare.material.opacity = 0.9 * fl;
    flare.scale.setScalar(5 + 11 * easeOutCubic(inv(T_HIT, T_HIT + 0.9, t)));
    void s0;
  };

  return {
    a,
    b,
    group,
    update,
    grade(t, g) {
      g.bloom = 0.42 + 0.14 * smooth(inv(T_HIT - 0.2, T_HIT + 0.4, t)) * Math.exp(-Math.max(0, t - T_HIT - 0.6) * 0.5);
      g.vignette = 0.46;
      g.aberr = 0.008 + 0.01 * Math.exp(-Math.max(0, t - T_HIT) * 3.5) * (t >= T_HIT ? 1 : 0);
      g.exposure = 1.0;
    },
    dispose() {
      disposeGroup(group);
    },
  };
}
