import * as THREE from "three";
import { clamp, mulberry32, smooth } from "../../../../components/core/math";
import { paintTexture } from "./materials";

/**
 * Stylised planet Earth with city lights and a network of great-circle links that can fade out (`links(v)`).
 * Original, procedurally painted continents (rough lon/lat polygons) — not satellite imagery, nothing to license.
 * Radius 1 at the origin. `update(t, o)` is a pure function of its inputs.
 */
const CONT: Record<string, [number, number][]> = {
  na: [[-168, 66], [-140, 70], [-110, 72], [-82, 68], [-62, 58], [-55, 48], [-70, 42], [-80, 30], [-82, 24], [-97, 18], [-105, 22], [-118, 32], [-125, 42], [-125, 50], [-140, 58], [-160, 58]],
  gl: [[-52, 82], [-30, 83], [-20, 72], [-42, 60], [-55, 68]],
  sa: [[-80, 8], [-62, 11], [-50, 0], [-35, -6], [-40, -22], [-55, -35], [-66, -54], [-74, -48], [-72, -30], [-78, -12], [-81, -2]],
  eu: [[-10, 36], [-9, 44], [-2, 48], [4, 52], [10, 56], [20, 60], [28, 70], [40, 68], [50, 62], [40, 50], [30, 44], [24, 36], [14, 38], [4, 40]],
  af: [[-17, 21], [-10, 33], [10, 36], [32, 31], [43, 12], [51, 11], [40, -4], [40, -16], [33, -27], [20, -35], [14, -24], [10, -4], [8, 4], [-8, 5], [-16, 12]],
  as: [[40, 68], [70, 74], [110, 76], [140, 72], [170, 66], [160, 52], [140, 44], [128, 36], [122, 28], [108, 18], [104, 8], [98, 14], [90, 22], [78, 8], [70, 22], [58, 24], [50, 30], [40, 38], [30, 44], [50, 56]],
  au: [[114, -22], [122, -17], [136, -12], [146, -18], [153, -28], [148, -38], [135, -35], [116, -34]],
  uk: [[-6, 50], [2, 51], [-2, 58], [-6, 56]],
  jp: [[130, 32], [135, 34], [141, 39], [141, 44], [137, 37]],
  id: [[96, 4], [106, -6], [115, -8], [124, -9], [118, -2], [108, 2]],
  nz: [[172, -35], [178, -38], [172, -46], [167, -45]],
};
export const CITIES: [string, number, number][] = [
  ["nyc", 40.7, -74], ["sf", 37.8, -122.4], ["chi", 41.9, -87.6], ["mex", 19.4, -99.1], ["bog", 4.7, -74], ["lim", -12, -77], ["sao", -23.5, -46.6], ["bue", -34.6, -58.4],
  ["lon", 51.5, -0.1], ["par", 48.9, 2.3], ["ber", 52.5, 13.4], ["mad", 40.4, -3.7], ["mos", 55.7, 37.6], ["ist", 41, 29], ["cai", 30, 31.2], ["lag", 6.5, 3.4], ["nai", -1.3, 36.8], ["jnb", -26.2, 28],
  ["dub", 25.2, 55.3], ["del", 28.6, 77.2], ["mum", 19.1, 72.9], ["bkk", 13.7, 100.5], ["sin", 1.35, 103.8], ["hkg", 22.3, 114.2], ["sha", 31.2, 121.5], ["pek", 39.9, 116.4], ["sel", 37.6, 127], ["tok", 35.7, 139.7],
  ["syd", -33.9, 151.2], ["jak", -6.2, 106.8], ["akl", -36.8, 174.8], ["van", 49.3, -123.1], ["tor", 43.7, -79.4], ["lax", 34, -118.2], ["mia", 25.8, -80.2], ["sto", 59.3, 18], ["rey", 64.1, -21.9],
];
const ll = (lat: number, lon: number, r = 1) => { const la = (lat * Math.PI) / 180, lo = (lon * Math.PI) / 180; return new THREE.Vector3(r * Math.cos(la) * Math.sin(lo), r * Math.sin(la), r * Math.cos(la) * Math.cos(lo)); };

function paintEarth(oceanA: string, oceanB: string, land: string, landHi: string) {
  return paintTexture(2048, 1024, (g, W, H) => {
    const X = (lon: number) => ((lon + 180) / 360) * W, Y = (lat: number) => ((90 - lat) / 180) * H;
    const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, oceanB); grd.addColorStop(0.5, oceanA); grd.addColorStop(1, oceanB);
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    const rnd = mulberry32(5);
    for (const k in CONT) {
      const pts = CONT[k];
      g.beginPath(); pts.forEach(([lo, la], i) => (i ? g.lineTo(X(lo), Y(la)) : g.moveTo(X(lo), Y(la)))); g.closePath();
      g.fillStyle = land; g.fill(); g.lineJoin = "round"; g.lineWidth = 7; g.strokeStyle = land; g.stroke();
      // soft highlands
      g.save(); g.clip(); for (let i = 0; i < 70; i++) { const p = pts[Math.floor(rnd() * pts.length)], q = pts[Math.floor(rnd() * pts.length)]; const f = rnd(); g.fillStyle = landHi; g.globalAlpha = 0.14; g.beginPath(); g.arc(X(p[0] + (q[0] - p[0]) * f), Y(p[1] + (q[1] - p[1]) * f), 14 + rnd() * 30, 0, 7); g.fill(); } g.restore();
    }
    g.globalAlpha = 1;
  });
}
const lightsTex = () => paintTexture(2048, 1024, (g, W, H) => {
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  const X = (lon: number) => ((lon + 180) / 360) * W, Y = (lat: number) => ((90 - lat) / 180) * H;
  const rnd = mulberry32(11);
  for (const [, la, lo] of CITIES) {
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = rnd() * rnd() * 34; const x = X(lo) + Math.cos(a) * d * 1.3, y = Y(la) + Math.sin(a) * d; g.fillStyle = `rgba(255,${190 + rnd() * 50 | 0},${110 + rnd() * 60 | 0},${0.5 + rnd() * 0.5})`; g.beginPath(); g.arc(x, y, 1.2 + rnd() * 2.2, 0, 7); g.fill(); }
    const gl = g.createRadialGradient(X(lo), Y(la), 0, X(lo), Y(la), 26); gl.addColorStop(0, "rgba(255,200,120,0.55)"); gl.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = gl; g.fillRect(X(lo) - 30, Y(la) - 30, 60, 60);
  }
});

export type EarthOpts = { daylight?: number };
export function makeEarth(o: { arcs?: number; seed?: number } = {}) {
  const group = new THREE.Group();
  const day = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.MeshStandardMaterial({ map: paintEarth("#1d4b7a", "#16395f", "#4f8a63", "#7aa86d"), roughness: 0.85, emissiveMap: lightsTex(), emissive: 0xffffff, emissiveIntensity: 1.1 }));
  group.add(day);
  const atmoMat = new THREE.ShaderMaterial({
    transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { c: { value: new THREE.Color("#6fb0ff") }, k: { value: 0.9 } },
    vertexShader: "varying vec3 n; varying vec3 v; void main(){ n=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); v=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }",
    fragmentShader: "uniform vec3 c; uniform float k; varying vec3 n; varying vec3 v; void main(){ float f=pow(clamp(0.72-dot(-n,v),0.,1.),2.2); gl_FragColor=vec4(c*f*k,f*k); }",
  });
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.14, 64, 48), atmoMat);
  group.add(atmo);
  // links: great-circle arcs lifted above the surface, each with a random fade-out rank
  const rnd = mulberry32(o.seed ?? 3);
  const nArcs = o.arcs ?? 70;
  const arcs: { line: THREE.Line; pulse: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; rank: number; speed: number; off: number }[] = [];
  const lineMat = new THREE.LineBasicMaterial({ color: 0x7fd6ff, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
  const pulseGeo = new THREE.SphereGeometry(0.012, 8, 6);
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  for (let i = 0; i < nArcs; i++) {
    const a = CITIES[Math.floor(rnd() * CITIES.length)], b = CITIES[Math.floor(rnd() * CITIES.length)];
    if (a === b) { i--; continue; }
    const pa = ll(a[1], a[2]), pb = ll(b[1], b[2]);
    const mid = pa.clone().add(pb).multiplyScalar(0.5).normalize().multiplyScalar(1 + 0.12 + pa.angleTo(pb) * 0.28);
    const curve = new THREE.QuadraticBezierCurve3(pa.clone().multiplyScalar(1.004), mid, pb.clone().multiplyScalar(1.004));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)), lineMat.clone());
    const pulse = new THREE.Mesh(pulseGeo, pulseMat.clone());
    group.add(line, pulse);
    arcs.push({ line, pulse, curve, rank: rnd(), speed: 0.12 + rnd() * 0.2, off: rnd() });
  }
  return {
    group,
    atmo: atmoMat,
    /** t seconds; `alive` 1 = full network, 0 = all links gone (links vanish in a hashed order); `glow` city-light multiplier */
    update(t: number, p: { alive?: number; glow?: number; spin?: number; tilt?: number } = {}) {
      const alive = p.alive ?? 1;
      (day.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.1 * (p.glow ?? 1);
      day.rotation.y = p.spin ?? 0;
      group.rotation.z = p.tilt ?? 0.38;
      arcs.forEach((a) => {
        const k = 1 - smooth(clamp((a.rank - (alive * 1.2 - 0.1)) * 8 + 1)); // 1 while alive>rank
        const vis = alive >= 1 ? 1 : clamp(alive * 1.25 - a.rank * 0.25 > a.rank ? 1 : k);
        const on = a.rank < alive * 1.05 ? 1 : 0;
        void vis;
        const fade = clamp((alive * 1.1 - a.rank) * 6);
        (a.line.material as THREE.LineBasicMaterial).opacity = 0.75 * fade * on;
        a.line.visible = fade * on > 0.01;
        const u = (t * a.speed + a.off) % 1;
        a.pulse.position.copy(a.curve.getPoint(u));
        (a.pulse.material as THREE.MeshBasicMaterial).opacity = fade * on;
        a.pulse.visible = fade * on > 0.01;
        // arcs ride the planet's spin
        a.line.rotation.y = a.pulse.rotation.y = 0;
      });
    },
    dispose() { day.geometry.dispose(); },
  };
}
