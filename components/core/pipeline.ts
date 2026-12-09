import * as THREE from "three";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

/**
 * Deterministic render pipeline:
 *   N sub-frame scene renders (MSAA, half-float, linear) -> accumulated (true shutter motion blur)
 *   -> bloom -> grade (neutral tonemap, chromatic aberration, vignette, grain, dither) -> sRGB canvas.
 * Everything is a pure function of (frame, subsample times); nothing reads a wall clock.
 */

const FS_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const COPY_FRAG = /* glsl */ `
uniform sampler2D tMap; uniform float uWeight; varying vec2 vUv;
void main(){ gl_FragColor = vec4(texture2D(tMap, vUv).rgb * uWeight, 1.0); }
`;

const FINAL_FRAG = /* glsl */ `
uniform sampler2D tMap;
uniform sampler2D tDepth;
uniform vec2 uRes;
uniform float uSeed;
uniform float uFade;
uniform float uAberr;
uniform float uVignette;
uniform float uGrain;
uniform float uExposure;
uniform float uFlash;
uniform float uFocus;      // focal distance (world units)
uniform float uAperture;   // CoC scale; 0 disables DOF
uniform float uNear; uniform float uFar;
varying vec2 vUv;

float hash12(vec2 p){
  vec3 p3 = fract(vec3(p.xyx) * .1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec3 neutral(vec3 color){
  const float startCompression = 0.8 - 0.04;
  const float desaturation = 0.15;
  float x = min(color.r, min(color.g, color.b));
  float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
  color -= offset;
  float peak = max(color.r, max(color.g, color.b));
  if (peak < startCompression) return color;
  float d = 1. - startCompression;
  float newPeak = 1. - d * d / (peak + d - startCompression);
  color *= newPeak / peak;
  float g = 1. - 1. / (desaturation * (peak - newPeak) + 1.);
  return mix(color, newPeak * vec3(1.0), g);
}
vec3 toSRGB(vec3 c){
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c));
}
float linDepth(float d){
  float z = d * 2.0 - 1.0;
  return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
}
vec3 sampleColor(vec2 uv){
  vec2 c = uv - 0.5;
  float r2 = dot(c, c);
  vec2 off = c * r2 * uAberr;
  return vec3(
    texture2D(tMap, uv + off).r,
    texture2D(tMap, uv).g,
    texture2D(tMap, uv - off).b
  );
}
void main(){
  vec3 col;
  if (uAperture > 0.0) {
    float depth = linDepth(texture2D(tDepth, vUv).r);
    float coc = clamp(abs(depth - uFocus) / max(depth, 0.001) * uAperture, 0.0, 14.0);
    // golden-angle disc blur, radius in pixels
    vec3 acc = sampleColor(vUv); float wsum = 1.0;
    float rot = hash12(gl_FragCoord.xy + uSeed) * 6.2831;
    const int N = 22;
    for (int i = 1; i <= N; i++) {
      float fi = float(i);
      float r = sqrt(fi / float(N)) * coc;
      float a = fi * 2.39996323 + rot;
      vec2 uv = vUv + vec2(cos(a), sin(a)) * r / uRes;
      // reject samples much sharper (nearer) than us to avoid halos
      float sd = linDepth(texture2D(tDepth, uv).r);
      float scoc = clamp(abs(sd - uFocus) / max(sd, 0.001) * uAperture, 0.0, 14.0);
      float w = smoothstep(0.0, 1.0, scoc - r * 0.6 + 0.5);
      acc += sampleColor(uv) * w; wsum += w;
    }
    col = acc / wsum;
  } else {
    col = sampleColor(vUv);
  }
  col *= uExposure;
  { vec2 fq = vUv - 0.5; fq.x *= uRes.x / uRes.y; float fr = 1.0 - smoothstep(0.0, 0.55, length(fq)); col += uFlash * vec3(1.0, 0.9, 0.78) * fr * fr * fr; }
  col = neutral(col);
  // gentle contrast
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.22);
  vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y;
  float vig = smoothstep(1.05, 0.28, length(q));
  col *= mix(1.0 - uVignette, 1.0, vig);
  col *= uFade;
  vec3 s = toSRGB(col);
  float n = hash12(gl_FragCoord.xy + uSeed * 17.0) + hash12(gl_FragCoord.xy * 1.37 + uSeed * 31.0) - 1.0;
  float lum = dot(s, vec3(0.299, 0.587, 0.114));
  s += n * (uGrain * (1.0 - lum * 0.6) + 1.0 / 255.0);
  gl_FragColor = vec4(s, 1.0);
}
`;

export type GradeParams = {
  fade: number;
  flash: number;
  exposure: number;
  aberr: number;
  vignette: number;
  grain: number;
  focus: number;
  aperture: number;
  bloom: number;
};

export class Pipeline {
  readonly renderer: THREE.WebGLRenderer;
  private rtScene: THREE.WebGLRenderTarget;
  private rtAcc: THREE.WebGLRenderTarget;
  private bloom: UnrealBloomPass;
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private copyMat: THREE.ShaderMaterial;
  private finalMat: THREE.ShaderMaterial;
  private quad: THREE.Mesh;

  constructor(
    canvas: HTMLCanvasElement,
    readonly width: number,
    readonly height: number,
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.autoClear = true;

    const depthTexture = new THREE.DepthTexture(width, height);
    depthTexture.type = THREE.UnsignedIntType;
    this.rtScene = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      samples: 4,
      depthBuffer: true,
      depthTexture,
    });
    this.rtAcc = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      depthBuffer: false,
    });

    this.bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.5, 0.6, 1.1);

    this.copyMat = new THREE.ShaderMaterial({
      vertexShader: FS_VERT,
      fragmentShader: COPY_FRAG,
      uniforms: { tMap: { value: null }, uWeight: { value: 1 } },
      depthTest: false,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
    });
    this.finalMat = new THREE.ShaderMaterial({
      vertexShader: FS_VERT,
      fragmentShader: FINAL_FRAG,
      uniforms: {
        tMap: { value: null },
        tDepth: { value: depthTexture },
        uRes: { value: new THREE.Vector2(width, height) },
        uSeed: { value: 0 },
        uFade: { value: 1 },
        uAberr: { value: 0.012 },
        uVignette: { value: 0.35 },
        uGrain: { value: 0.012 },
        uExposure: { value: 1 },
        uFlash: { value: 0 },
        uFocus: { value: 10 },
        uAperture: { value: 0 },
        uNear: { value: 0.1 },
        uFar: { value: 500 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.copyMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  /**
   * @param update  poses the scene+camera for a given time in seconds (called once per sub-sample)
   * @param times   sub-sample times (seconds) spanning the shutter interval
   */
  render(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    update: (t: number) => void,
    times: number[],
    frame: number,
    grade: () => GradeParams,
  ) {
    const r = this.renderer;
    const K = times.length;
    this.copyMat.uniforms.uWeight.value = 1 / K;
    this.quad.material = this.copyMat;

    r.setRenderTarget(this.rtAcc);
    r.setClearColor(0x000000, 1);
    r.clear(true, false, false);

    for (let i = 0; i < K; i++) {
      update(times[i]);
      r.setRenderTarget(this.rtScene);
      r.setClearColor(0x000000, 1);
      r.clear(true, true, true);
      r.render(scene, camera);

      this.copyMat.uniforms.tMap.value = this.rtScene.texture;
      r.setRenderTarget(this.rtAcc);
      r.autoClear = false;
      r.render(this.quadScene, this.quadCam);
      r.autoClear = true;
    }

    const g = grade();
    this.bloom.strength = g.bloom;
    // bloom blends onto rtAcc in place
    this.bloom.render(r, this.rtAcc, this.rtAcc, 0, false);

    const u = this.finalMat.uniforms;
    u.tMap.value = this.rtAcc.texture;
    u.uSeed.value = (frame % 997) * 0.731;
    u.uFade.value = g.fade;
    u.uFlash.value = g.flash;
    u.uExposure.value = g.exposure;
    u.uAberr.value = g.aberr;
    u.uVignette.value = g.vignette;
    u.uGrain.value = g.grain;
    u.uFocus.value = g.focus;
    u.uAperture.value = g.aperture;
    u.uNear.value = camera.near;
    u.uFar.value = camera.far;
    this.quad.material = this.finalMat;
    r.setRenderTarget(null);
    r.render(this.quadScene, this.quadCam);
  }

  dispose() {
    this.rtScene.dispose();
    this.rtAcc.dispose();
    this.bloom.dispose();
    this.renderer.dispose();
  }
}
