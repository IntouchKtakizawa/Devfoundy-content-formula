import * as THREE from "three";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
/** Pixel size LineMaterial needs to size screen-space lines. Defaults to 1920x1080 (the original video). */
export const DEFAULT_RESOLUTION: [number, number] = [1920, 1080];

export type Net = {
  group: THREE.Group;
  lines: LineSegments2;
  lineMat: LineMaterial;
  pulses: THREE.Points;
  pulseMat: THREE.ShaderMaterial;
  count: number;
  setReveal: (p: number) => void;
  setOpacity: (o: number) => void;
  setTime: (t: number) => void;
};

/** Glowing fat-line graph with travelling pulses. Edges are pairs of world-space points. */
export function makeNet(edges: [THREE.Vector3, THREE.Vector3][], opts: { color: string; width: number; opacity: number; pulseColor: string; pulseSize: number; pulseEvery?: number; seed?: number; resolution?: [number, number] }): Net {
  const group = new THREE.Group();
  const pos = new Float32Array(edges.length * 6);
  edges.forEach(([a, b], i) => {
    pos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
  });
  const geo = new LineSegmentsGeometry();
  geo.setPositions(pos);
  const lineMat = new LineMaterial({
    color: new THREE.Color(opts.color).getHex(),
    linewidth: opts.width,
    transparent: true,
    opacity: opts.opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    worldUnits: false,
  });
  lineMat.resolution.set(...(opts.resolution ?? DEFAULT_RESOLUTION));
  const lines = new LineSegments2(geo, lineMat);
  lines.frustumCulled = false;
  group.add(lines);

  // pulses
  const every = opts.pulseEvery ?? 2;
  const pc = Math.max(1, Math.floor(edges.length / every));
  const pg = new THREE.BufferGeometry();
  const A = new Float32Array(pc * 3), B = new Float32Array(pc * 3), R = new Float32Array(pc * 2);
  let s = (opts.seed ?? 5) >>> 0;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < pc; i++) {
    const [a, b] = edges[Math.floor(rnd() * edges.length)];
    A.set([a.x, a.y, a.z], i * 3);
    B.set([b.x, b.y, b.z], i * 3);
    R[i * 2] = rnd();
    R[i * 2 + 1] = 0.25 + rnd() * 0.5;
  }
  pg.setAttribute("position", new THREE.BufferAttribute(A, 3));
  pg.setAttribute("aB", new THREE.BufferAttribute(B, 3));
  pg.setAttribute("aR", new THREE.BufferAttribute(R, 2));
  const pulseMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(opts.pulseColor) }, uSize: { value: opts.pulseSize }, uOpacity: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec3 aB; attribute vec2 aR;
      uniform float uTime, uSize; varying float vA;
      void main(){
        float f = fract(uTime * aR.y + aR.x);
        vec3 p = mix(position, aB, f);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uSize * 70.0 / max(-mv.z, 1.5), 2.0, 26.0);
        vA = sin(3.14159 * f);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.0, d); a *= a;
        gl_FragColor = vec4(uColor * a * vA * uOpacity * 2.2, 1.0);
      }`,
  });
  const pulses = new THREE.Points(pg, pulseMat);
  pulses.frustumCulled = false;
  group.add(pulses);

  const total = edges.length;
  return {
    group,
    lines,
    lineMat,
    pulses,
    pulseMat,
    count: total,
    setReveal: (p) => {
      (geo as unknown as { instanceCount: number }).instanceCount = Math.floor(total * Math.min(1, Math.max(0, p)));
      pulses.visible = p > 0.6;
    },
    setOpacity: (o) => {
      lineMat.opacity = opts.opacity * o;
      pulseMat.uniforms.uOpacity.value = o;
      group.visible = o > 0.003;
    },
    setTime: (t) => {
      pulseMat.uniforms.uTime.value = t;
    },
  };
}
