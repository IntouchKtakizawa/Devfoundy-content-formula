import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { C } from "../brand/tokens";

export const col = (hex: string) => new THREE.Color(hex);

/** Soft radial glow sprite texture (additive blending). */
export function glowTexture(size = 128) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.25, "rgba(255,255,255,0.45)");
  grd.addColorStop(0.6, "rgba(255,255,255,0.1)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Studio environment for glossy reflections: dark room, brand-coloured softboxes. */
export function buildEnvironment(renderer: THREE.WebGLRenderer) {
  const env = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.BoxGeometry(40, 24, 40),
    new THREE.MeshBasicMaterial({ color: 0x050508, side: THREE.BackSide }),
  );
  env.add(room);
  const box = (hex: string, intensity: number, w: number, h: number, pos: [number, number, number], look: [number, number, number]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(intensity), side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(...look);
    env.add(m);
  };
  box("#ffffff", 9, 18, 3, [0, 11, 4], [0, 0, 0]); // top strip
  box(C.orange, 14, 3, 14, [-15, 2, 6], [0, 0, 0]); // orange side
  box("#8e92ff", 12, 3, 14, [15, 1, 4], [0, 0, 0]); // indigo side
  box("#ffffff", 4, 14, 2.5, [0, -3, -14], [0, 0, 0]);
  box(C.orangeSoft, 5, 10, 2, [0, 4, 15], [0, 0, 0]);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.02);
  pm.dispose();
  return rt.texture;
}

export function roundedRectShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Plane geometry with rounded corners and standard 0..1 UVs. */
export function roundedPlane(w: number, h: number, r: number, seg = 6) {
  const shape = roundedRectShape(w, h, r);
  const g = new THREE.ShapeGeometry(shape, seg);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  return g;
}

export { RoundedBoxGeometry };

/** Dust / star field with size attenuation, depth twinkle and deterministic drift (shader-driven). */
export function makeDust(opts: {
  count: number;
  box: [number, number, number, number, number, number]; // minx,maxx,miny,maxy,minz,maxz
  size: number;
  seed: number;
  color: string;
  drift?: number;
}) {
  const { count, box, size, seed, color, drift = 0.25 } = opts;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const rnd = new Float32Array(count * 4);
  let s = seed >>> 0;
  const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = box[0] + r() * (box[1] - box[0]);
    pos[i * 3 + 1] = box[2] + r() * (box[3] - box[2]);
    pos[i * 3 + 2] = box[4] + r() * (box[5] - box[4]);
    rnd[i * 4] = r();
    rnd[i * 4 + 1] = r();
    rnd[i * 4 + 2] = r();
    rnd[i * 4 + 3] = r();
  }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aRnd", new THREE.BufferAttribute(rnd, 4));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: size },
      uColor: { value: new THREE.Color(color) },
      uDrift: { value: drift },
      uOpacity: { value: 1 },
      uRes: { value: 1080 },
      uFogDensity: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aRnd;
      uniform float uTime, uSize, uDrift, uRes;
      varying float vA;
      void main(){
        vec3 p = position;
        p.x += sin(uTime * 0.31 * (0.4 + aRnd.x) + aRnd.y * 40.0) * uDrift;
        p.y += cos(uTime * 0.27 * (0.4 + aRnd.z) + aRnd.w * 40.0) * uDrift + uTime * 0.05 * aRnd.x;
        p.z += sin(uTime * 0.23 * (0.4 + aRnd.y) + aRnd.z * 40.0) * uDrift;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.55 + 0.45 * sin(uTime * (1.0 + aRnd.w * 2.5) + aRnd.x * 60.0);
        float d = -mv.z;
        gl_PointSize = clamp(uSize * (0.4 + aRnd.z) * 14.0 / max(d, 2.0) * (uRes / 1080.0), 1.2, 22.0);
        vA = tw * (0.25 + aRnd.y * 0.75) * smoothstep(0.5, 4.0, d);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity;
      varying float vA;
      void main(){
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c) * 2.0;
        float a = smoothstep(1.0, 0.0, d);
        a *= a;
        gl_FragColor = vec4(uColor * a * vA * uOpacity, 1.0);
      }
    `,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}
