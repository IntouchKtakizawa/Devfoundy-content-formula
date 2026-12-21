import * as THREE from "three";
import { FONT_SANS } from "../../../components/brand/tokens";

export type Run = [string, string];
const tex = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/** Crisp text on a plane. `widest` sizes the canvas; call setRuns to (re)paint coloured runs. */
export function textPlane(widest: string, o: { h: number; font?: string; weight?: number; px?: number; glow?: string }) {
  const px = o.px ?? 120, font = o.font ?? FONT_SANS, weight = o.weight ?? 800;
  const cv = document.createElement("canvas"); const g = cv.getContext("2d")!;
  g.font = `${weight} ${px}px ${font}`;
  const wpx = Math.ceil(g.measureText(widest).width + px), hpx = Math.ceil(px * 1.5);
  cv.width = wpx; cv.height = hpx;
  const t = tex(cv);
  const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry((o.h * wpx) / hpx, o.h), mat);
  let last = "";
  const setRuns = (runs: Run[]) => {
    const key = JSON.stringify(runs); if (key === last) return; last = key;
    g.clearRect(0, 0, wpx, hpx); g.font = `${weight} ${px}px ${font}`; g.textBaseline = "middle"; g.textAlign = "left";
    const total = runs.reduce((a, [s]) => a + g.measureText(s).width, 0); let x = (wpx - total) / 2;
    runs.forEach(([s, c]) => { g.shadowColor = o.glow ?? "transparent"; g.shadowBlur = o.glow ? px * 0.3 : 0; g.fillStyle = c; g.fillText(s, x, hpx / 2); x += g.measureText(s).width; });
    t.needsUpdate = true;
  };
  const setText = (s: string, c = "#ffffff") => setRuns([[s, c]]);
  setText(widest);
  return { mesh, setRuns, setText, width: (o.h * wpx) / hpx };
}

/** Set opacity of every material under root (materials must be created transparent:true). */
export function fade(root: THREE.Object3D, k: number) {
  root.visible = k > 0.004;
  if (!root.visible) return;
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; if (!m) return;
    (Array.isArray(m) ? m : [m]).forEach((x) => { if (x.userData.b === undefined) x.userData.b = x.opacity; x.opacity = x.userData.b * k; });
  });
}

export const glassMat = (hex: string, opacity = 0.5, emissive = 0.35) =>
  new THREE.MeshPhysicalMaterial({ color: hex, metalness: 0.05, roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity, emissive: new THREE.Color(hex), emissiveIntensity: emissive, envMapIntensity: 1.6 });
export const glowMat = (hex: string, intensity = 2.2, opacity = 1) =>
  new THREE.MeshStandardMaterial({ color: hex, emissive: new THREE.Color(hex), emissiveIntensity: intensity, roughness: 0.4, metalness: 0, transparent: true, opacity });
export const solidMat = (hex: string, rough = 0.35, metal = 0.1, opacity = 1) =>
  new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal, transparent: true, opacity, envMapIntensity: 1.2 });

/** Big inverted sphere with a vertical gradient: a cyclorama / void. */
export function backdrop(top: string, mid: string, bottom: string, radius = 90) {
  const cv = document.createElement("canvas"); cv.width = 8; cv.height = 512; const g = cv.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(0.5, mid); gr.addColorStop(1, bottom);
  g.fillStyle = gr; g.fillRect(0, 0, 8, 512);
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), new THREE.MeshBasicMaterial({ map: tex(cv), side: THREE.BackSide, toneMapped: false, depthWrite: false }));
  m.renderOrder = -10; return m;
}

export function glossFloor(env: THREE.Texture, y: number, hex: string, rough = 0.18, metal = 0.2, size = 200) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal, envMap: env, envMapIntensity: 1.1 }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; return m;
}

export function lights(g: THREE.Object3D, o: { key?: string; rim: string; fill: string; amb?: number; keyI?: number }) {
  g.add(new THREE.AmbientLight(0xffffff, o.amb ?? 0.5));
  const key = new THREE.DirectionalLight(o.key ?? "#ffffff", o.keyI ?? 2.4); key.position.set(4, 9, 6); g.add(key);
  const rim = new THREE.PointLight(new THREE.Color(o.rim), 70, 50, 1.5); rim.position.set(-6, 4, -5); g.add(rim);
  const fill = new THREE.PointLight(new THREE.Color(o.fill), 50, 50, 1.5); fill.position.set(7, 3, 4); g.add(fill);
}

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix3 = (a: number[], b: number[], t: number): [number, number, number] => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
